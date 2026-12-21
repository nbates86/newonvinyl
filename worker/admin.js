// The /admin/ pages: a login form and one dashboard, rendered on the server from D1.
import { dayOf } from './time.js';
import { inboxHtml } from './messages.js';

const RANGES = [[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v) => Number(v || 0).toLocaleString('en-US');
const pct = (a, b) => (!b ? '–' : !a ? '0%' : `${((a / b) * 100).toFixed(a / b < 0.1 ? 1 : 0)}%`);

let regionNames;
try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { regionNames = null; }
const countryName = (c) => { if (!c) return 'Unknown'; try { return regionNames?.of(c) || c; } catch { return c; } };

const SHOP_NAMES = { amazon: 'Amazon', ebay: 'eBay', discogs: 'Discogs', acousticsounds: 'Acoustic Sounds', musicdirect: 'Music Direct', turntablelab: 'Turntable Lab', apple: 'Apple Music', other: 'Other sites' };
const SPOT_NAMES = { 'top-pick': 'Top pick box', 'other-pick': 'Other picks', 'pressing-list': 'Pressing list' };

function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(title)} · New On Vinyl</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${CSS}</style></head><body class="admin">${body}</body></html>`;
}

export function loginPage(message = '', form = true) {
  return page('Stats sign in', `<main class="login"><p class="brand"><span class="disc"></span>New On Vinyl stats</p>
${message ? `<p class="msg">${esc(message)}</p>` : ''}
${form ? `<form method="post" action="/admin/login/"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus><button type="submit">Sign in</button></form>` : ''}
</main>`);
}

function daysBack(count) {
  const out = [];
  const now = Date.now();
  // Step back by whole days at noon so daylight saving never skips or repeats a date.
  const today = dayOf(now);
  let t = Date.parse(today + 'T12:00:00Z');
  for (let i = 0; i < count; i++) { out.unshift(new Date(t).toISOString().slice(0, 10)); t -= 86400e3; }
  return out;
}

export async function inboxPage(db, mailOn) {
  return page('Inbox', `
<header class="bar"><div class="wrap"><p class="brand"><span class="disc"></span>New On Vinyl inbox</p>
<nav aria-label="Admin"><a href="/admin/">Stats</a><a href="/admin/inbox/" aria-current="page">Inbox</a></nav><a class="out" href="/admin/logout/">Sign out</a></div></header>
<main class="wrap">${await inboxHtml(db, mailOn)}</main>`);
}

export async function dashboard(db, url, me = false, unread = 0) {
  const d = RANGES.some(([k]) => String(k) === url.searchParams.get('d')) ? Number(url.searchParams.get('d')) : 30;
  const days = daysBack(d * 2);
  const prevFrom = days[0];
  const from = days[d];
  const to = days.at(-1);
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const VIEW = `kind = 'view' AND day >= ?1 AND day <= ?2`;
  const CLICK = `kind = 'click' AND day >= ?1 AND day <= ?2`;

  const [tot, prev, daily, pages, refs, srcs, countries, devices, shops, pressings, live] = await db.batch([
    q(`SELECT SUM(kind='view') views, COUNT(DISTINCT CASE WHEN kind='view' THEN day||visitor END) visitors, SUM(kind='click') clicks
       FROM events WHERE day >= ?1 AND day <= ?2`, from, to),
    q(`SELECT SUM(kind='view') views, COUNT(DISTINCT CASE WHEN kind='view' THEN day||visitor END) visitors, SUM(kind='click') clicks
       FROM events WHERE day >= ?1 AND day < ?2`, prevFrom, from),
    q(`SELECT day, SUM(kind='view') views, COUNT(DISTINCT CASE WHEN kind='view' THEN visitor END) visitors, SUM(kind='click') clicks
       FROM events WHERE day >= ?1 AND day <= ?2 GROUP BY day`, from, to),
    q(`SELECT path, SUM(kind='view') views, COUNT(DISTINCT CASE WHEN kind='view' THEN day||visitor END) visitors, SUM(kind='click') clicks
       FROM events WHERE day >= ?1 AND day <= ?2 GROUP BY path ORDER BY views DESC, clicks DESC LIMIT 40`, from, to),
    q(`SELECT COALESCE(ref, '') k, COUNT(*) v, COUNT(DISTINCT day||visitor) u FROM events WHERE ${VIEW} GROUP BY k ORDER BY v DESC LIMIT 20`, from, to),
    q(`SELECT src k, COUNT(*) v, COUNT(DISTINCT day||visitor) u FROM events WHERE ${VIEW} AND src IS NOT NULL GROUP BY k ORDER BY v DESC LIMIT 15`, from, to),
    q(`SELECT country k, COUNT(*) v, COUNT(DISTINCT day||visitor) u FROM events WHERE ${VIEW} GROUP BY k ORDER BY v DESC LIMIT 15`, from, to),
    q(`SELECT device k, COUNT(*) v, COUNT(DISTINCT day||visitor) u FROM events WHERE ${VIEW} GROUP BY k ORDER BY v DESC`, from, to),
    q(`SELECT shop k, COUNT(*) v, COUNT(DISTINCT day||visitor) u FROM events WHERE ${CLICK} GROUP BY k ORDER BY v DESC`, from, to),
    q(`SELECT path, pressing, shop, spot, COUNT(*) v FROM events WHERE ${CLICK} GROUP BY path, pressing, shop, spot ORDER BY v DESC LIMIT 40`, from, to),
    q(`SELECT COUNT(*) views, COUNT(DISTINCT visitor) visitors FROM events WHERE kind='view' AND ts >= ?1`, Date.now() - 30 * 60e3),
  ]);

  const T = tot.results[0] || {};
  const P = prev.results[0] || {};
  const L = live.results[0] || {};
  const byDay = new Map(daily.results.map((r) => [r.day, r]));
  const series = days.slice(d).map((day) => ({ day, views: byDay.get(day)?.views || 0, visitors: byDay.get(day)?.visitors || 0, clicks: byDay.get(day)?.clicks || 0 }));

  const tile = (label, value, before, fmt = n, hint = '') => {
    let change = '';
    if (d > 0 && before != null) {
      if (!before) change = value ? '<span class="chg">new</span>' : '';
      else {
        const c = Math.round(((value - before) / before) * 100);
        change = `<span class="chg ${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '▲' : '▼'} ${Math.abs(c)}%</span>`;
      }
    }
    return `<div class="tile"><p class="tl">${esc(label)}</p><p class="tv">${fmt(value)}</p><p class="tc">${change}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</p></div>`;
  };
  const rate = T.views ? T.clicks / T.views : 0;
  const prevRate = P.views ? P.clicks / P.views : null;

  const nav = RANGES.map(([k, label]) => `<a href="?d=${k}"${k === d ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const rangeText = d === 1 ? `Today, ${fmtDay(to)}` : `${fmtDay(from)} – ${fmtDay(to)}`;

  const body = `
<header class="bar"><div class="wrap"><p class="brand"><span class="disc"></span>New On Vinyl stats</p>
<nav aria-label="Date range">${nav}</nav><a class="out" href="/admin/inbox/">Inbox${unread ? ` (${n(unread)} new)` : ''}</a><a class="out" href="/admin/logout/">Sign out</a></div></header>
<main class="wrap">
  <form class="device${me ? ' off' : ''}" id="device" method="post" action="/admin/device/">
    <p>${me ? '<strong>This device is not counted.</strong> Your visits and clicks from this browser are left out of the stats.' : '<strong>This device is counted.</strong> Your own visits from this browser show up in the stats.'}</p>
    <input type="hidden" name="count" value="${me ? 'on' : 'off'}">
    <button type="submit">${me ? 'Count this device again' : "Don't count this device"}</button>
  </form>
  <p class="range">${esc(rangeText)} · times in Central time · <span class="live">${n(L.visitors)} ${L.visitors === 1 ? 'visitor' : 'visitors'} in the last 30 minutes</span></p>
  <section class="tiles">
    ${tile('Visitors', T.visitors || 0, P.visitors || 0, n, 'Unique per day, added up')}
    ${tile('Page views', T.views || 0, P.views || 0)}
    ${tile('Shop clicks', T.clicks || 0, P.clicks || 0, n, 'Clicks on buy links')}
    ${tile('Click rate', rate, prevRate, (v) => (T.views ? `${(v * 100).toFixed(1)}%` : '–'), 'Shop clicks per page view')}
  </section>
  ${d > 1 ? `
  <section class="card"><h2>Visitors per day</h2>${barChart(series, 'visitors', 'visitor', 'var(--fg)')}</section>
  <section class="card"><h2>Shop clicks per day</h2>${barChart(series, 'clicks', 'shop click', 'var(--accent)')}</section>
  <details class="card"><summary>Show the days as a table</summary>
    ${table(['Day', 'Visitors', 'Page views', 'Shop clicks'], [...series].reverse().map((r) => [fmtDay(r.day), n(r.visitors), n(r.views), n(r.clicks)]), [1, 2, 3])}
  </details>` : ''}
  <section class="card wide"><h2>Pages</h2>
    ${pages.results.length ? table(['Page', 'Visitors', 'Views', 'Shop clicks', 'Click rate'], pages.results.map((r) => [`<a href="${esc(r.path)}" target="_blank" rel="noopener">${esc(r.path)}</a>`, n(r.visitors), n(r.views), n(r.clicks), pct(r.clicks, r.views)]), [1, 2, 3, 4], true) : empty()}
  </section>
  <div class="grid">
    <section class="card"><h2>Where visitors came from</h2>${list(refs.results, (k) => k || 'Direct or unknown', 'Visitors')}</section>
    <section class="card"><h2>Campaigns <small>utm_source or ?ref=</small></h2>${list(srcs.results, (k) => k, 'Visitors')}</section>
    <section class="card"><h2>Countries</h2>${list(countries.results, countryName, 'Visitors')}</section>
    <section class="card"><h2>Devices</h2>${list(devices.results, (k) => (k ? k[0].toUpperCase() + k.slice(1) : 'Unknown'), 'Visitors')}</section>
    <section class="card"><h2>Shop clicks by shop</h2>${list(shops.results, (k) => SHOP_NAMES[k] || k || 'Unknown', 'Clicks', 'v')}</section>
  </div>
  <section class="card wide"><h2>Which buy links get clicked</h2>
    ${pressings.results.length ? table(['Guide', 'Pressing', 'Shop', 'Where on the page', 'Clicks'], pressings.results.map((r) => [esc(guideName(r.path)), esc(r.pressing || '–'), esc(SHOP_NAMES[r.shop] || r.shop || '–'), esc(SPOT_NAMES[r.spot] || r.spot || '–'), n(r.v)]), [4], true) : empty('No shop clicks in this range yet.')}
  </section>
  <p class="fine">Counted by the site itself: no cookies, no IP addresses stored, bots and crawlers left out. Ad blockers can hide some visits, and Cloudflare's own dashboard will show higher numbers because it also counts bots.</p>
</main>
<div class="tip" role="status" hidden></div>
<script>${TIP_JS}</script>`;
  return page('Stats', body);
}

const fmtDay = (day) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const guideName = (path) => {
  const m = /^\/best-pressing\/([^/]+)\/?$/.exec(path || '');
  return m ? m[1].replace(/-/g, ' ') : path;
};
const empty = (t = 'Nothing in this range yet.') => `<p class="empty">${esc(t)}</p>`;

function table(head, rows, numCols = [], scroll = false) {
  const th = head.map((h, i) => `<th${numCols.includes(i) ? ' class="num"' : ''} scope="col">${esc(h)}</th>`).join('');
  const tr = rows.map((r) => `<tr>${r.map((c, i) => `<td${numCols.includes(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('');
  return `<div class="${scroll ? 'tscroll' : ''}"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

// A ranked list with a thin bar behind each row, sized to the top row.
function list(rows, label, unit, key = 'u') {
  if (!rows.length) return empty();
  const max = Math.max(...rows.map((r) => r[key])) || 1;
  return `<ol class="list" aria-label="${esc(unit)}">${rows.map((r) => `<li><span class="lb" style="width:${((r[key] / max) * 100).toFixed(1)}%"></span><span class="lk">${esc(label(r.k))}</span><span class="lv">${n(r[key])}</span></li>`).join('')}</ol>`;
}

// One series of bars, one per day, baseline at zero. Hovering a day shows its numbers.
function barChart(series, key, unit, color) {
  const W = Math.max(1140, series.length * 12), H = 200, top = 12, bottom = 24, left = 40, right = 24;
  const max = Math.max(...series.map((s) => s[key]), 1);
  const step = niceStep(max);
  const yMax = Math.ceil(max / step) * step;
  const plotH = H - top - bottom;
  const colW = (W - left - right) / series.length;
  const barW = Math.max(2, Math.min(28, colW - 2));
  const y = (v) => top + plotH - (v / yMax) * plotH;
  const grid = [];
  for (let v = 0; v <= yMax; v += step) grid.push(`<line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? 'base' : 'gl'}"/><text x="${left - 6}" y="${y(v) + 4}" class="ax" text-anchor="end">${n(v)}</text>`);
  const labelEvery = Math.ceil(series.length / 8);
  const cols = series.map((s, i) => {
    const x = left + i * colW;
    const v = s[key];
    const h = Math.max(0, y(0) - y(v));
    const r = Math.min(4, barW / 2, h);
    const bx = x + (colW - barW) / 2;
    // Rounded top, square base sitting on the baseline.
    const bar = v > 0 ? `<path d="M${bx},${y(0)} V${y(v) + r} Q${bx},${y(v)} ${bx + r},${y(v)} H${bx + barW - r} Q${bx + barW},${y(v)} ${bx + barW},${y(v) + r} V${y(0)} Z" fill="${color}"/>` : '';
    const tick = (series.length - 1 - i) % labelEvery === 0 && x + colW / 2 > left + 18 ? `<text x="${x + colW / 2}" y="${H - 6}" class="ax" text-anchor="middle">${esc(shortDay(s.day))}</text>` : '';
    const tipText = `${fmtDay(s.day)}: ${n(v)} ${unit}${v === 1 ? '' : 's'}${key !== 'views' ? ` · ${n(s.views)} page views` : ''}`;
    return `<g class="col" data-tip="${esc(tipText)}"><rect x="${x}" y="${top}" width="${colW}" height="${plotH}" class="hit"/>${bar}${tick}</g>`;
  }).join('');
  return `<div class="chart-scroll"><svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(unit)}s per day">${grid.join('')}${cols}</svg></div>`;
}

const shortDay = (day) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
function niceStep(max) {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const s = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw) || 10 * mag;
  return Math.max(1, s);
}

const TIP_JS = `(()=>{const tip=document.querySelector('.tip');
document.querySelectorAll('.chart-scroll').forEach(s=>s.scrollLeft=s.scrollWidth);
document.querySelectorAll('.chart .col').forEach(g=>{
 const show=e=>{tip.textContent=g.dataset.tip;tip.hidden=false;const r=g.getBoundingClientRect();
  tip.style.left=Math.min(window.innerWidth-tip.offsetWidth-8,Math.max(8,r.left+r.width/2-tip.offsetWidth/2))+'px';
  tip.style.top=(r.top+window.scrollY-tip.offsetHeight-6)+'px';g.classList.add('on')};
 const hide=()=>{tip.hidden=true;g.classList.remove('on')};
 g.addEventListener('pointerenter',show);g.addEventListener('pointerleave',hide);g.addEventListener('click',show)});})();`;

const CSS = `
:root{--bg:#FFFDF2;--fg:#000;--accent:#B83A26;--muted:#5E584F;--paper:#F3EEDC;--line:#E6DFC9;--moss:#2F6B4F;color-scheme:light}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 "DM Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.brand{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:1.2rem;display:flex;align-items:center;gap:10px;margin:0}
.disc{width:20px;height:20px;border-radius:50%;background:radial-gradient(circle,var(--accent) 0 28%,#000 30% 100%);display:inline-block}
.bar{border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:2}
.bar .wrap{display:flex;align-items:center;gap:20px;min-height:58px;flex-wrap:wrap}
.bar nav{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto}
.bar nav a{padding:6px 10px;border-radius:2px;text-decoration:none;color:var(--muted);font-weight:500}
.bar nav a[aria-current]{background:var(--fg);color:var(--bg)}
.out{color:var(--muted);font-size:.9rem}
.range{color:var(--muted);margin:20px 0}
.device{scroll-margin-top:80px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:20px 0 0;padding:12px 16px;border:1px solid var(--accent);border-radius:2px}
.device.off{border-color:var(--moss)}.device p{margin:0}
.device button{font:inherit;font-weight:600;padding:8px 14px;border:0;border-radius:2px;background:var(--fg);color:var(--bg);cursor:pointer}.live{color:var(--moss);font-weight:600}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}
.tile{background:var(--paper);padding:16px 18px;border-radius:2px}
.tl{margin:0;font-size:.75rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.tv{margin:4px 0 2px;font-family:Fraunces,Georgia,serif;font-size:2.2rem;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums}
.tc{margin:0;font-size:.82rem;color:var(--muted);display:flex;gap:8px;flex-wrap:wrap}
.chg{font-weight:700}.chg.up{color:var(--moss)}.chg.down{color:var(--accent)}
.card{border-top:1px solid var(--fg);padding:12px 0 20px;margin:0 0 12px}
.card h2{font-size:.78rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 12px}
.card h2 small{font-weight:500;letter-spacing:0;text-transform:none;color:var(--muted);margin-left:6px}
details.card summary{cursor:pointer;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:0 28px}
.chart-scroll{overflow-x:auto}.chart{display:block;font:11px "DM Sans",system-ui,sans-serif}
.chart .ax{fill:var(--muted)}.chart .gl{stroke:var(--line);stroke-width:1}.chart .base{stroke:var(--fg);stroke-width:1}
.chart .hit{fill:transparent}.chart .col.on .hit{fill:var(--paper)}
.tip{position:absolute;background:var(--fg);color:var(--bg);font-size:.82rem;padding:5px 9px;border-radius:2px;pointer-events:none;white-space:nowrap;z-index:3}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:7px 10px 7px 0;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700}
.num{text-align:right}td a{color:inherit}.tscroll{overflow-x:auto}
.list{list-style:none;margin:0;padding:0}
.list li{position:relative;display:flex;justify-content:space-between;gap:12px;padding:6px 8px;margin-bottom:3px}
.list .lb{position:absolute;left:0;top:0;bottom:0;background:var(--paper);border-radius:0 4px 4px 0;z-index:-1}
.list li{z-index:0}.lk{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lv{font-variant-numeric:tabular-nums;font-weight:600}
.empty{color:var(--muted)}.fine{color:var(--muted);font-size:.85rem;margin:28px 0 60px;max-width:70ch}
.login{max-width:360px;margin:12vh auto;padding:0 20px}
.login form{display:grid;gap:10px;margin-top:24px}.login label{font-weight:600}
.login input{font:inherit;padding:10px 12px;border:1px solid var(--fg);border-radius:2px;background:#fff}
.login button{font:inherit;font-weight:600;padding:10px;border:0;border-radius:2px;background:var(--fg);color:var(--bg);cursor:pointer}
.msg{background:var(--paper);padding:10px 12px;margin-top:20px}
.inbox{list-style:none;margin:20px 0 60px;padding:0;max-width:760px}
.inbox li{border-top:1px solid var(--fg);padding:14px 0 22px;scroll-margin-top:80px}
.inbox li:target{background:var(--paper)}
.inbox p{margin:0 0 8px}.m-top{display:flex;gap:12px;flex-wrap:wrap;align-items:baseline}.m-top time{color:var(--muted);font-size:.85rem;margin-left:auto}
.st{font-size:.78rem;font-weight:700;color:var(--muted)}.new .st{color:var(--accent)}.approved .st{color:var(--moss)}
.inbox dl{margin:0 0 12px}.inbox dt{font-size:.8rem;color:var(--muted)}.inbox dd{margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}
.inbox form{display:flex;gap:8px;flex-wrap:wrap}
.inbox button{font:inherit;font-weight:600;padding:8px 14px;border:1px solid var(--fg);border-radius:2px;background:transparent;color:var(--fg);cursor:pointer}
.inbox button.main{background:var(--fg);color:var(--bg)}.inbox button.quiet{border-color:transparent;color:var(--accent)}
@media (max-width:760px){.tiles{grid-template-columns:repeat(2,1fr)}.tv{font-size:1.7rem}.bar nav{margin-left:0;order:3;width:100%}}
`;

