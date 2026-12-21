// New On Vinyl's own visitor stats, in the style of thedeargodproject.com:
// the pages send one anonymous beacon per view (and one per click on a shop link),
// this Worker stores it in a D1 database, and /admin/ shows the numbers behind a password.
//
// No cookies or browser storage for visitors. A visitor is counted with a hash of
// IP + browser + day + a secret salt, so the same person on two days can't be linked
// and no IP address is ever stored.
//
// Readers' messages (guide requests, mistakes, collector reports) are handled in messages.js.
//
// Everything that isn't /api/*, /admin* or a guide page is the static Astro site, served as before.

import { dashboard, inboxPage, loginPage } from './admin.js';
import { inboxAction, receive, unreadCount, withReports } from './messages.js';
import { dayOf } from './time.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY,
    ts INTEGER NOT NULL,      -- unix ms
    day TEXT NOT NULL,        -- YYYY-MM-DD, site time (America/Chicago)
    kind TEXT NOT NULL,       -- 'view' or 'click'
    path TEXT NOT NULL,       -- page the event happened on
    ref TEXT,                 -- referring site (host only), views only
    src TEXT,                 -- utm_source / ref param, views only
    country TEXT,
    device TEXT,              -- mobile, tablet, desktop
    visitor TEXT,             -- daily hash, see top of file
    shop TEXT,                -- clicks: amazon, ebay, discogs...
    pressing TEXT,            -- clicks: pressing id in the guide
    spot TEXT,                -- clicks: top-pick, other-pick, pressing-list
    dest TEXT                 -- clicks: where the link went (host + path)
  )`,
  `CREATE INDEX IF NOT EXISTS events_day ON events (day, kind)`,
];

let schemaReady = null;
const ensureSchema = (db) => (schemaReady ??= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => { schemaReady = null; throw e; }));


const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|preview|fetch|python|curl|wget|httpclient|monitor|scan|facebookexternalhit|embedly|quora link|whatsapp|vercel|go-http|java\/|okhttp/i;

const COOKIE = 'nov_admin';
// Set from the "Don't count this device" button on /admin/, so the owner's own visits and clicks
// on that browser are left out. Lasts 400 days (the most browsers allow), renewed on each dashboard visit.
const ME = 'nov_me';
const ME_COOKIE = `${ME}=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${400 * 86400}`;
const ME_CLEAR = `${ME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
const isMe = (request) => /(?:^|;\s*)nov_me=1/.test(request.headers.get('cookie') || '');
const SESSION_DAYS = 30;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === '/api/hit' || p === '/api/click') return collect(request, env, ctx, p === '/api/hit' ? 'view' : 'click');
    if (p === '/api/message') return receive(request, env, ctx, visitorHash);
    if (p.startsWith('/best-pressing/')) return withReports(request, env);
    if (p === '/admin' || p.startsWith('/admin/')) return admin(request, env, url);
    return env.ASSETS.fetch(request);
  },
};

// ---------- collecting ----------

async function collect(request, env, ctx, kind) {
  const done = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  if (request.method !== 'POST' || !env.DB) return done;
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT_UA.test(ua)) return done;
  if (isMe(request)) return done; // the owner's own device, see ME above
  // Only count beacons sent by our own pages.
  const origin = request.headers.get('origin');
  const self = new URL(request.url).host;
  if (origin && new URL(origin).host !== self) return done;

  let d;
  try {
    const text = await request.text();
    if (text.length > 2048) return done;
    d = JSON.parse(text);
  } catch { return done; }

  const path = cleanPath(d.p);
  if (!path) return done;
  const now = Date.now();
  const day = dayOf(now);
  const cf = request.cf || {};
  const ip = request.headers.get('cf-connecting-ip') || '';
  const row = {
    ts: now, day, kind, path,
    ref: kind === 'view' ? refHost(d.r, self) : null,
    src: kind === 'view' ? cut(d.u, 60) || null : null,
    country: typeof cf.country === 'string' ? cf.country : null,
    device: deviceOf(ua),
    visitor: await visitorHash(env, day, ip, ua),
    shop: kind === 'click' ? cut(d.s, 30) || shopOf(d.h) : null,
    pressing: kind === 'click' ? cut(d.x, 60) || null : null,
    spot: kind === 'click' ? cut(d.w, 30) || null : null,
    dest: kind === 'click' ? destOf(d.h) : null,
  };

  ctx.waitUntil((async () => {
    try {
      await ensureSchema(env.DB);
      await env.DB.prepare(
        `INSERT INTO events (ts, day, kind, path, ref, src, country, device, visitor, shop, pressing, spot, dest)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
      ).bind(row.ts, row.day, row.kind, row.path, row.ref, row.src, row.country, row.device, row.visitor, row.shop, row.pressing, row.spot, row.dest).run();
      // Keep about two years; tidy up now and then.
      if (Math.random() < 0.002) {
        await env.DB.prepare(`DELETE FROM events WHERE ts < ?1`).bind(now - 731 * 86400e3).run();
      }
    } catch (e) { console.error('stats insert failed', e); }
  })());
  return done;
}

const cut = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

function cleanPath(v) {
  if (typeof v !== 'string' || !v.startsWith('/')) return '';
  const path = v.split('?')[0].split('#')[0].slice(0, 200);
  if (path.startsWith('/admin') || path.startsWith('/api/')) return '';
  return path;
}

function refHost(r, self) {
  if (typeof r !== 'string' || !r) return null;
  try {
    const h = new URL(r).hostname.replace(/^www\./, '');
    if (!h || h === self.replace(/^www\./, '')) return null;
    // Group the big ones so "google.co.uk" and "google.com" read as one.
    if (/(^|\.)google\./.test(h)) return 'google';
    if (/(^|\.)bing\.com$/.test(h)) return 'bing';
    if (/(^|\.)duckduckgo\.com$/.test(h)) return 'duckduckgo';
    if (/(^|\.)(facebook\.com|fb\.com)$/.test(h) || h === 'l.facebook.com' || h === 'm.facebook.com') return 'facebook';
    if (/(^|\.)reddit\.com$/.test(h)) return 'reddit';
    if (h === 't.co' || /(^|\.)(x|twitter)\.com$/.test(h)) return 'x / twitter';
    if (/(^|\.)chatgpt\.com$/.test(h) || /(^|\.)openai\.com$/.test(h)) return 'chatgpt';
    if (/(^|\.)perplexity\.ai$/.test(h)) return 'perplexity';
    if (/(^|\.)claude\.ai$/.test(h)) return 'claude';
    return h.slice(0, 80);
  } catch { return null; }
}

function deviceOf(ua) {
  if (/ipad|tablet|kindle|silk|playbook/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 'tablet';
  if (/mobi|iphone|ipod|android|phone/i.test(ua)) return 'mobile';
  return 'desktop';
}

function hostOf(h) {
  try { return new URL(h).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function shopOf(h) {
  const host = hostOf(h);
  for (const [shop, re] of [['amazon', /amazon\.|amzn\./], ['ebay', /ebay\./], ['discogs', /discogs\.com/], ['acousticsounds', /acousticsounds\.com/], ['musicdirect', /musicdirect\.com/], ['turntablelab', /turntablelab\.com/], ['apple', /apple\.com/]]) {
    if (re.test(host)) return shop;
  }
  return host ? 'other' : null;
}

function destOf(h) {
  try { const u = new URL(h); return (u.hostname.replace(/^www\./, '') + u.pathname).slice(0, 200); } catch { return null; }
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function visitorHash(env, day, ip, ua) {
  const salt = env.STATS_SALT || env.ADMIN_PASSWORD || 'newonvinyl';
  return (await sha256Hex(`${salt}|${day}|${ip}|${ua}`)).slice(0, 16);
}

// ---------- admin ----------

async function admin(request, env, url) {
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' };
  if (!env.ADMIN_PASSWORD) {
    return new Response(loginPage('Stats are not switched on yet: add the ADMIN_PASSWORD secret in Cloudflare.', false), { status: 503, headers });
  }
  const p = url.pathname.replace(/\/+$/, '') || '/admin';

  if (p === '/admin/login') {
    if (request.method === 'POST') {
      const form = await request.formData().catch(() => null);
      const pw = form?.get('password');
      if (typeof pw === 'string' && await same(pw, env.ADMIN_PASSWORD)) {
        const exp = Date.now() + SESSION_DAYS * 86400e3;
        const token = `${exp}.${await sign(env, String(exp))}`;
        const h = new Headers({ location: '/admin/' });
        h.append('set-cookie', `${COOKIE}=${token}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`);
        return new Response(null, { status: 303, headers: h });
      }
      await new Promise((r) => setTimeout(r, 600)); // slow down guessing
      return new Response(loginPage('That password is not right.'), { status: 401, headers });
    }
    return new Response(loginPage(), { headers });
  }
  if (p === '/admin/logout') {
    return new Response(null, { status: 303, headers: { location: '/admin/login/', 'set-cookie': `${COOKIE}=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0` } });
  }
  if (!(await signedIn(request, env))) {
    return new Response(null, { status: 303, headers: { location: '/admin/login/' } });
  }
  if (p === '/admin/device' && request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    const off = form?.get('count') === 'off';
    return new Response(null, { status: 303, headers: { location: '/admin/#device', 'set-cookie': off ? ME_COOKIE : ME_CLEAR } });
  }
  if (p === '/admin/inbox' && env.DB) {
    if (request.method === 'POST') {
      const form = await request.formData().catch(() => null);
      await inboxAction(env.DB, form);
      return new Response(null, { status: 303, headers: { location: '/admin/inbox/' } });
    }
    return new Response(await inboxPage(env.DB, Boolean(env.EMAIL && env.CONTACT_EMAIL)), { headers });
  }
  if (p !== '/admin') return new Response(null, { status: 303, headers: { location: '/admin/' } });
  if (!env.DB) return new Response(loginPage('The stats database is missing: check the DB binding in wrangler.jsonc.', false), { status: 503, headers });
  await ensureSchema(env.DB);
  const me = isMe(request);
  return new Response(await dashboard(env.DB, url, me, await unreadCount(env.DB)), { headers: me ? { ...headers, 'set-cookie': ME_COOKIE } : headers });
}

async function sign(env, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('nov-admin|' + env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function same(a, b) {
  // Compare hashes so the time taken doesn't depend on where the strings differ.
  const [x, y] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

async function signedIn(request, env) {
  const c = (request.headers.get('cookie') || '').split(/;\s*/).find((s) => s.startsWith(COOKIE + '='));
  if (!c) return false;
  const [exp, sig] = c.slice(COOKIE.length + 1).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, await sign(env, exp));
}
