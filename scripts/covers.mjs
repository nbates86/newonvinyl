// Album covers, one per album (Discogs master, or release when there is no master), saved to data/covers.json.
//
// Sources, in order, and each match is verified before it is used:
// 1) Apple iTunes Search API artwork, kept only when the artist and title match. Pages that show it link
//    to the album on Apple Music, as Apple's artwork guidelines ask. Apple first because MusicBrainz turns
//    away most requests from GitHub's shared servers (503), while Apple answers reliably at ~15/min.
// 2) Cover Art Archive via MusicBrainz's own link to the Discogs master/release (exact match, no guessing).
// 3) Cover Art Archive via a MusicBrainz release-group search, kept only when the artist and title match.
// Discogs images are NOT used: the Discogs API terms class them as Restricted Data (no commercial use).
//
// Runs alongside the import and discography crawl (separate rate limits).
// Env: TIME_BUDGET_MIN, MAX_COVER_LOOKUPS, COVER_RECHECK_DAYS.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA, UA, sleep, readJson, mb, mbStats, caaHas, luceneEsc, limiter } from './lib.mjs';

const COVERS_FILE = path.join(DATA, 'covers.json');
const TIME_BUDGET_MS = +(process.env.TIME_BUDGET_MIN || 290) * 60_000;
const MAX_LOOKUPS = +(process.env.MAX_COVER_LOOKUPS || 6000);
const RECHECK_DAYS = +(process.env.COVER_RECHECK_DAYS || 30);
const MIN_SITELINKS = +(process.env.NOTABLE_MIN_SITELINKS || 10);
const MIN_WANTS = +(process.env.NOTABLE_MIN_WANTS || 150);
const started = Date.now();
const outOfTime = () => Date.now() - started > TIME_BUDGET_MS;
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Thrown when a service is busy or unreachable: the album is retried later instead of saved as "no cover". */
class Busy extends Error {}
// MusicBrainz circuit breaker: after 5 busy answers in a row, stop asking for 15 minutes
let mbBusyRun = 0, mbDownUntil = 0;
const mbUp = () => { if (Date.now() < mbDownUntil) throw new Busy(); };
const ok = (res) => {
  if (res === undefined) { if (++mbBusyRun >= 5) { mbDownUntil = Date.now() + 15 * 60_000; mbBusyRun = 0; } throw new Busy(); }
  mbBusyRun = 0; return res;
};
const WORKERS = 2; // albums looked up at once; each service keeps its own rate limit

// ---------- matching ----------
const EDITION = /\s*[\(\[][^\)\]]*(edition|remaster|anniversary|deluxe|expanded|reissue|vinyl|mono|stereo|bonus|version|lp|color|colour|explicit|clean)[^\)\]]*[\)\]]|\s*[-–:]?\s*(\d+(st|nd|rd|th)\s+anniversary|deluxe|remastered|super deluxe)(\s+(edition|version))?\s*$/gi;
/** Normalises a title or artist name for comparison: "The Beatles" ~ "beatles", "Live! (Deluxe Edition)" ~ "live". */
export function norm(s = '') {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(EDITION, '').replace(/\s+-\s+(single|ep)$/i, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '');
}
const sameArtist = (a, b) => !!norm(a) && norm(a) === norm(b);
// Discogs writes bilingual titles as "Original = Translation"; either side may match
const sides = (t) => [t, ...t.split(/\s+=\s+/).filter((x, i, all) => all.length > 1)];
const sameTitle = (theirs, ours) => sides(ours).some((o) => !!norm(o) && norm(o) === norm(theirs));

// ---------- 1) MusicBrainz link to the Discogs page ----------
async function viaDiscogsLink(key) {
  mbUp();
  const isMaster = key[0] === 'm';
  const resource = `https://www.discogs.com/${isMaster ? 'master' : 'release'}/${key.slice(1)}`;
  const res = ok(await mb(`https://musicbrainz.org/ws/2/url?resource=${encodeURIComponent(resource)}&inc=${isMaster ? 'release-group-rels' : 'release-rels'}&fmt=json`));
  for (const rel of res?.relations || []) {
    if (isMaster && rel['release-group']?.id) {
      const u = `https://coverartarchive.org/release-group/${rel['release-group'].id}/front-500`;
      if (await caaHas(u.replace('front-500', 'front-250'))) return u;
    }
    if (!isMaster && rel.release?.id) {
      const u = `https://coverartarchive.org/release/${rel.release.id}/front-500`;
      if (await caaHas(u.replace('front-500', 'front-250'))) return u;
      const r = ok(await mb(`https://musicbrainz.org/ws/2/release/${rel.release.id}?inc=release-groups&fmt=json`));
      const rg = r?.['release-group']?.id;
      if (rg && await caaHas(`https://coverartarchive.org/release-group/${rg}/front-250`)) return `https://coverartarchive.org/release-group/${rg}/front-500`;
    }
  }
  return null;
}

// ---------- 2) MusicBrainz release-group search, verified ----------
async function viaSearch(artist, title) {
  mbUp();
  const q = `releasegroup:"${luceneEsc(title.replace(EDITION, ''))}" AND artist:"${luceneEsc(artist)}"`;
  const res = ok(await mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(q)}&fmt=json&limit=5`));
  const hits = (res?.['release-groups'] || []).filter((rg) => sameTitle(rg.title, title)
    && (rg['artist-credit'] || []).some((c) => sameArtist(c.name, artist) || sameArtist(c.artist?.name, artist)));
  // prefer albums over singles/EPs with the same name
  hits.sort((x, y) => (y['primary-type'] === 'Album') - (x['primary-type'] === 'Album'));
  for (const rg of hits.slice(0, 2)) {
    if (await caaHas(`https://coverartarchive.org/release-group/${rg.id}/front-250`)) return `https://coverartarchive.org/release-group/${rg.id}/front-500`;
  }
  return null;
}

// ---------- 3) iTunes Search API, verified (about 20 requests a minute) ----------
// Apple allows roughly 20 searches a minute and blocks for a while when that's exceeded
const itunesSlot = limiter(3500);
const itunesStats = { busy: 0, errors: 0 };
async function viaItunes(artist, title, kind) {
  await itunesSlot();
  const q = new URLSearchParams({ term: `${artist} ${title.split(/\s+=\s+/)[0].replace(EDITION, '')}`, media: 'music', entity: 'album', limit: '25', country: 'US' });
  let json;
  try {
    const res = await fetch(`https://itunes.apple.com/search?${q}`, { headers: { 'User-Agent': UA } });
    if (res.status === 403 || res.status === 429 || res.status >= 500) { itunesStats.busy++; itunesSlot.pause(180_000); throw new Busy(); }
    if (!res.ok) return null;
    json = await res.json();
  } catch (e) { if (e instanceof Busy) throw e; itunesStats.errors++; console.log(`iTunes error: ${e.message}`); itunesSlot.pause(10_000); throw new Busy(); }
  const hits = (json.results || []).filter((r) => r.artworkUrl100 && sameArtist(r.artistName, artist) && sameTitle(r.collectionName, title));
  // prefer albums over singles/EPs with the same name (unless we're looking for an EP), then the plain
  // album over deluxe/remastered variants, then the earliest
  const single = (r) => (/\s-\s(single|ep)$/i.test(r.collectionName) && kind !== 'ep' ? 1 : 0);
  const plain = (r) => (/[\(\[]/.test(r.collectionName) ? 1 : 0);
  hits.sort((x, y) => single(x) - single(y) || plain(x) - plain(y) || (x.releaseDate || '').localeCompare(y.releaseDate || ''));
  const h = hits[0];
  if (!h) return null;
  return { u: h.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.'), l: h.collectionViewUrl?.split('?')[0] || null };
}

// ---------- work list: every album the site shows ----------
async function albumsToCover() {
  const scores = await readJson(path.join(DATA, 'artists.json'), {});
  const notable = (r) => (r.want || 0) >= MIN_WANTS || r.artists.some((a) => (scores[a.id]?.s || 0) >= MIN_SITELINKS);
  const list = new Map(); // key -> { artist, title, kind, prio }
  const today = todayIso();
  for (const f of (await fs.readdir(path.join(DATA, 'releases')).catch(() => [])).filter((f) => f.endsWith('.json'))) {
    for (const r of await readJson(path.join(DATA, 'releases', f), [])) {
      if (!notable(r)) continue;
      const key = r.masterId ? `m${r.masterId}` : `r${r.id}`;
      const artist = r.artists[0]?.name;
      if (!artist || artist === 'Various') continue;
      // feed albums near today first (this week's and upcoming releases are on the homepage)
      const days = Math.abs((Date.parse(r.released) - Date.parse(today)) / 864e5);
      // this fortnight's releases (homepage) first, then the rest of the feed below famous artists' albums
      const prio = (days <= 14 ? 1e6 : 0) + (scores[r.artists[0].id]?.s || 0) * 100 - days;
      const cur = list.get(key);
      if (!cur || cur.prio < prio) list.set(key, { artist, title: r.title, kind: 'album', prio });
    }
  }
  const dir = path.join(DATA, 'discography');
  for (const f of (await fs.readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json'))) {
    const d = await readJson(path.join(dir, f), null);
    if (!d?.name) continue;
    const s = scores[d.id]?.s || 0;
    for (const al of d.albums) {
      const prio = s * 1000 + Math.min(al.pop, 999);
      const cur = list.get(al.k);
      if (!cur) list.set(al.k, { artist: d.name, title: al.t, kind: al.kind, prio });
      else if (cur.prio < prio) cur.prio = prio;
    }
  }
  return list;
}

// ---------- main ----------
const covers = await readJson(COVERS_FILE, {}); // key -> { u: url|null, s: 'caa'|'itunes', l?: apple url, at: date }
const staleBefore = new Date(Date.now() - RECHECK_DAYS * 864e5).toISOString().slice(0, 10);
const soonBefore = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
let lookups = 0, found = 0, itunes = 0;
const save = async () => { // keys sorted, one per line, for small diffs
  const sorted = Object.fromEntries(Object.keys(covers).sort().map((k) => [k, covers[k]]));
  await fs.writeFile(COVERS_FILE, JSON.stringify(sorted).replace(/\},"/g, '},\n"') + '\n');
};
let busy = 0;
const busyTries = new Map(); // key -> temporary failures this run; give up on a key for this run after 3
async function lookUp(key, a) {
  try {
    let u = null, s = 'itunes', l = null;
    const it = await viaItunes(a.artist, a.title, a.kind);
    if (it) { u = it.u; l = it.l; itunes++; }
    let mbTried = true;
    try {
      if (!u) { s = 'caa'; u = await viaDiscogsLink(key); }
      if (!u) u = await viaSearch(a.artist, a.title);
    } catch (e) { if (!(e instanceof Busy)) throw e; mbTried = false; busy++; }
    // when MusicBrainz was unavailable, save the miss anyway (so the queue moves on) and retry in 3 days
    covers[key] = u ? { u, s, ...(l ? { l } : {}), at: todayIso() } : { u: null, at: todayIso(), ...(mbTried ? {} : { mb: 0 }) };
    if (u) found++;
  } catch (e) {
    if (!(e instanceof Busy)) throw e;
    busy++; // leave it for the next pass
    busyTries.set(key, (busyTries.get(key) || 0) + 1);
  }
}
while (!outOfTime() && lookups < MAX_LOOKUPS) {
  const list = await albumsToCover(); // re-read: the import and crawl add albums while this runs
  const due = (c) => !c || (!c.u && c.at < (c.mb === 0 ? soonBefore : staleBefore));
  const todo = [...list.entries()].filter(([k]) => (busyTries.get(k) || 0) < 3 && due(covers[k]))
    .sort((a, b) => b[1].prio - a[1].prio).slice(0, 300);
  if (!todo.length) {
    if (Date.now() - started > 20 * 60_000) break; // nothing left; give the crawl a chance to add albums first
    await sleep(60_000); continue;
  }
  const busyBefore = busy;
  const queue = [...todo];
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (queue.length && !outOfTime() && lookups < MAX_LOOKUPS) {
      const [key, a] = queue.shift();
      lookups++;
      await lookUp(key, a);
      if (lookups % 100 === 0) { await save(); console.log(`covers: ${lookups} looked up, ${found} found (${itunes} from Apple), ${busy} retried later (MusicBrainz busy ${mbStats.busy}, Apple busy ${itunesStats.busy})`); }
    }
  }));
  await save();
  if (busy - busyBefore > todo.length / 2) await sleep(5 * 60_000); // services are struggling: slow down
}
await save();
console.log(`Done. Cover lookups ${lookups}, found ${found} (${itunes} from Apple), ${busy} to retry. ${Object.values(covers).filter((c) => c.u).length} albums have covers.`);
