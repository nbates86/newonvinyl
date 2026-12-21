// Messages from readers: guide requests, reported mistakes, and collector reports.
//
// Every message is stored in D1 first, then emailed to the owner, so a mail problem never loses one.
// Collector reports stay hidden until they are approved in /admin/inbox/; approved ones are written
// into the guide's HTML by withReports(), so search engines and AI crawlers see them too.
//
// The owner's address is the CONTACT_EMAIL secret, never in this (public) repo.

import { dayOf } from './time.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY,
    ts INTEGER NOT NULL,        -- unix ms
    day TEXT NOT NULL,          -- YYYY-MM-DD, site time
    kind TEXT NOT NULL,         -- 'request', 'mistake' or 'report'
    status TEXT NOT NULL,       -- 'new', 'approved' (reports shown on the guide) or 'done'
    guide TEXT,                 -- guide slug
    fields TEXT NOT NULL,       -- JSON, the form's own fields (see FORMS)
    email TEXT,                 -- only if the reader gave one; never published
    visitor TEXT                -- daily hash, only used to limit floods
  )`,
  `CREATE INDEX IF NOT EXISTS messages_guide ON messages (guide, kind, status)`,
  `CREATE INDEX IF NOT EXISTS messages_day ON messages (day, visitor)`,
];
let schemaReady = null;
export const ensureMessages = (db) => (schemaReady ??= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => { schemaReady = null; throw e; }));

// field: [label, longest allowed, required, more than one line]
export const FORMS = {
  request: {
    name: 'Guide request',
    fields: { album: ['Album', 150, true], artist: ['Artist', 150, true], note: ['What they want to know', 2000, false, true] },
    subject: (f) => `Guide request: ${f.album} by ${f.artist}`,
    thanks: "Thanks, your request is in. We read every one, and they help decide which album comes next.",
  },
  mistake: {
    name: 'Reported mistake',
    guide: true,
    fields: { message: ['What is wrong or missing', 4000, true, true], source: ['Source', 500, false] },
    subject: (f, guide) => `Reported mistake: ${guide ? guideName(guide) : 'the site'}`,
    thanks: "Thanks, we've got it. We'll check it against the sources and correct the guide if it's wrong.",
  },
  report: {
    name: 'Collector report',
    guide: true,
    guideRequired: true,
    fields: { pressing: ['Pressing', 200, true], runout: ['Runout', 300, false], sound: ['How it sounds', 2000, true, true], name: ['Name', 60, false] },
    subject: (f, guide) => `Collector report to approve: ${guideName(guide)}`,
    thanks: "Thanks for the report. We read each one before it appears on this page.",
  },
};

const PER_VISITOR = 8; // messages per person per day
const EMAILS_PER_DAY = 100; // beyond this, messages are only kept in the inbox

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const guideName = (slug) => String(slug || '').replace(/-/g, ' ');

function clean(v, max, multiline) {
  if (typeof v !== 'string') return '';
  let s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  s = multiline ? s.replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  return s.trim().slice(0, max);
}

// ---------- receiving ----------

export async function receive(request, env, ctx, visitorHash) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const reply = (status, message) => {
    const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
    if (wantsJson) return Response.json({ ok: status === 200, message }, { status, headers });
    return new Response(plainPage(status === 200 ? 'Thank you' : 'That did not go through', message), { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
  };
  if (request.method !== 'POST') return reply(405, 'This address only accepts the forms on the site.');

  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return reply(403, 'Please send this from the form on our site.');
  if (Number(request.headers.get('content-length') || 0) > 40000) return reply(413, 'That message is too long. Please shorten it and try again.');
  const data = await request.formData().catch(() => null);
  if (!data) return reply(400, "We couldn't read that. Please try again.");

  const kind = data.get('kind');
  const form = Object.hasOwn(FORMS, kind) ? FORMS[kind] : null;
  if (!form) return reply(400, "We couldn't read that. Please try again.");
  // Hidden field that people never see. Bots that fill it in are told it worked.
  if (data.get('website')) return reply(200, form.thanks);

  const fields = {};
  for (const [key, [label, max, required, multiline]] of Object.entries(form.fields)) {
    const v = clean(data.get(key), max, multiline);
    if (required && !v) return reply(400, `Please fill in "${label}".`);
    if (v) fields[key] = v;
  }
  const slug = clean(data.get('guide'), 120);
  const guide = form.guide && /^[a-z0-9-]+$/.test(slug) ? slug : null;
  if (form.guideRequired && !guide) return reply(400, "We couldn't tell which guide this is for. Please reload the page and try again.");
  const email = clean(data.get('email'), 200);
  if (email && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return reply(400, "That email address doesn't look right. Check it, or leave it empty.");

  const now = Date.now();
  const day = dayOf(now);
  let id, today;
  try {
    await ensureMessages(env.DB);
    const visitor = await visitorHash(env, day, request.headers.get('cf-connecting-ip') || '', request.headers.get('user-agent') || '');
    today = await env.DB.prepare(`SELECT COUNT(*) total, SUM(visitor = ?2) mine FROM messages WHERE day = ?1`).bind(day, visitor).first();
    if ((today.mine || 0) >= PER_VISITOR) return reply(429, "You've sent several messages today. Please try again tomorrow.");
    const row = await env.DB.prepare(`INSERT INTO messages (ts, day, kind, status, guide, fields, email, visitor) VALUES (?1, ?2, ?3, 'new', ?4, ?5, ?6, ?7) RETURNING id`)
      .bind(now, day, kind, guide, JSON.stringify(fields), email || null, visitor).first();
    id = row.id;
  } catch (e) {
    console.error('message not stored', e);
    return reply(500, "Something went wrong on our side and your message wasn't sent. Please try again in a minute.");
  }
  if (today.total < EMAILS_PER_DAY) ctx.waitUntil(notify(env, url.origin, { id, kind, guide, fields, email }));
  return reply(200, form.thanks);
}

async function notify(env, origin, m) {
  if (!env.EMAIL || !env.CONTACT_EMAIL) { console.warn('CONTACT_EMAIL is not set: message', m.id, 'is only in the inbox'); return; }
  const form = FORMS[m.kind];
  const lines = [];
  if (m.guide) lines.push(`Guide: ${origin}/best-pressing/${m.guide}/`, '');
  for (const [key, [label]] of Object.entries(form.fields)) if (m.fields[key]) lines.push(`${label}:`, m.fields[key], '');
  lines.push(m.email ? `From: ${m.email} (reply to this email to answer them)` : 'The reader left no email address.', '');
  lines.push(`${m.kind === 'report' ? 'Approve or delete it' : 'See it in your inbox'}: ${origin}/admin/inbox/#m${m.id}`);
  try {
    await env.EMAIL.send({
      to: env.CONTACT_EMAIL,
      from: { email: env.CONTACT_FROM || 'forms@newonvinyl.com', name: 'New On Vinyl' },
      subject: form.subject(m.fields, m.guide).slice(0, 200),
      text: lines.join('\n'),
      ...(m.email ? { replyTo: m.email } : {}),
    });
  } catch (e) { console.error('message email failed', e?.code, e?.message); }
}

const plainPage = (title, message) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | New On Vinyl</title><link rel="stylesheet" href="/styles.css"></head><body><main class="wrap"><div class="doc"><h1>${esc(title)}</h1><p class="deck">${esc(message)}</p><p><a href="/best-pressing/">All pressing guides</a></p></div></main></body></html>`;

// ---------- approved reports on the guide pages ----------

const GUIDE_PATH = /^\/best-pressing\/([a-z0-9-]+)\/$/;

export async function withReports(request, env) {
  const slug = GUIDE_PATH.exec(new URL(request.url).pathname)?.[1];
  if (!slug || !env.DB || request.method !== 'GET') return env.ASSETS.fetch(request);
  let rows = [];
  try {
    // The guide matters more than the reports: if the database is slow or down, serve the page without them.
    rows = await Promise.race([approved(env.DB, slug), new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 800))]);
  } catch (e) { console.error('reports not loaded', e); }
  if (!rows.length) return env.ASSETS.fetch(request);

  // The page now differs from the static file, so its ETag must not be used in either direction.
  const plain = new Request(request);
  plain.headers.delete('if-none-match');
  plain.headers.delete('if-modified-since');
  const res = await env.ASSETS.fetch(plain);
  if (res.status !== 200) return res;
  const out = new HTMLRewriter().on('[data-reports]', { element(e) { e.setInnerContent(reportsHtml(rows), { html: true }); } }).transform(res);
  const page = new Response(out.body, out);
  page.headers.delete('etag');
  page.headers.delete('last-modified');
  return page;
}

async function approved(db, slug) {
  await ensureMessages(db);
  const { results } = await db.prepare(`SELECT id, day, fields FROM messages WHERE guide = ?1 AND kind = 'report' AND status = 'approved' ORDER BY ts DESC LIMIT 50`).bind(slug).all();
  return results;
}

function reportsHtml(rows) {
  return `<ul class="reports">${rows.map((r) => {
    const f = JSON.parse(r.fields);
    const date = new Date(r.day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return `<li><h3>${esc(f.pressing)}</h3>${f.runout ? `<p class="r-run"><span>Runout</span> ${esc(f.runout)}</p>` : ''}${f.sound.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}<p class="r-by">${esc(f.name || 'A reader')}, <time datetime="${r.day}">${date}</time></p></li>`;
  }).join('')}</ul>`;
}

// ---------- inbox ----------

export async function inboxAction(db, form) {
  const id = Number(form?.get('id'));
  if (!Number.isInteger(id)) return;
  await ensureMessages(db);
  const act = form.get('do');
  if (act === 'delete') await db.prepare(`DELETE FROM messages WHERE id = ?1`).bind(id).run();
  else if (act === 'approve') await db.prepare(`UPDATE messages SET status = 'approved' WHERE id = ?1 AND kind = 'report'`).bind(id).run();
  else if (act === 'done' || act === 'new') await db.prepare(`UPDATE messages SET status = ?2 WHERE id = ?1`).bind(id, act).run();
}

export async function unreadCount(db) {
  await ensureMessages(db);
  return (await db.prepare(`SELECT COUNT(*) c FROM messages WHERE status = 'new'`).first()).c;
}

export async function inboxHtml(db, mailOn) {
  await ensureMessages(db);
  const { results } = await db.prepare(`SELECT * FROM messages ORDER BY status = 'new' DESC, ts DESC LIMIT 200`).all();
  const btn = (id, act, label, cls = '') => `<button name="do" value="${act}" class="${cls}"${act === 'delete' ? ` onclick="return confirm('Delete this message for good?')"` : ''}>${label}</button>`;
  const item = (m) => {
    const form = FORMS[m.kind];
    const f = JSON.parse(m.fields);
    const when = new Date(m.ts).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' });
    const state = m.status === 'approved' ? 'On the site' : m.status === 'done' ? (m.kind === 'report' ? 'Not shown' : 'Done') : 'New';
    const actions = m.kind === 'report'
      ? (m.status === 'approved' ? btn(m.id, 'done', 'Take off the site') : btn(m.id, 'approve', 'Approve and show', 'main') + (m.status === 'new' ? btn(m.id, 'done', "Don't show") : ''))
      : (m.status === 'new' ? btn(m.id, 'done', 'Mark as done', 'main') : btn(m.id, 'new', 'Mark as new'));
    return `<li id="m${m.id}" class="${m.status}"><p class="m-top"><strong>${esc(form.name)}</strong><span class="st">${state}</span><time>${esc(when)}</time></p>
${m.guide ? `<p><a href="/best-pressing/${esc(m.guide)}/" target="_blank" rel="noopener">${esc(guideName(m.guide))}</a></p>` : ''}
<dl>${Object.entries(form.fields).filter(([k]) => f[k]).map(([k, [label]]) => `<dt>${esc(label)}</dt><dd>${esc(f[k])}</dd>`).join('')}${m.email ? `<dt>Email (never shown on the site)</dt><dd><a href="mailto:${esc(encodeURIComponent(m.email).replace('%40', '@'))}">${esc(m.email)}</a></dd>` : ''}</dl>
<form method="post" action="/admin/inbox/"><input type="hidden" name="id" value="${m.id}">${actions}${btn(m.id, 'delete', 'Delete', 'quiet')}</form></li>`;
  };
  return `${mailOn ? '' : '<p class="msg">Messages are saved here but not emailed yet: add the CONTACT_EMAIL secret in Cloudflare.</p>'}
${results.length ? `<ul class="inbox">${results.map(item).join('')}</ul>` : '<p class="empty">No messages yet. Guide requests, reported mistakes and collector reports will show up here.</p>'}`;
}
