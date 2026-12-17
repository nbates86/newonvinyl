// Discography crawl: for each well-known artist, list their albums on Discogs and record which ones
// have an official vinyl pressing. Powers the "Is it on vinyl?" album pages and artist discography pages.
//
// 1) Seed: well-known artists from Wikidata (Discogs artist id P1953, ranked by number of Wikipedia
//    language editions). Merged into data/artists.json, which the weekly feed also uses.
// 2) Crawl: artists with new releases in the weekly feed first, then the most famous artists that have
//    no discography yet, then discographies older than RECHECK_DAYS. One file per artist in
//    data/discography/<discogs artist id>.json.
// 3) Covers from the Cover Art Archive (MusicBrainz), run alongside the crawl (separate rate limits).
//
// Env: DISCOGS_TOKEN (required), TIME_BUDGET_MIN, DISCOG_MIN_SITELINKS, DISCOG_SEED_LIMIT,
//      DISCOG_MAX_MASTERS, RECHECK_DAYS, MAX_DISCOG_COVER_LOOKUPS.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA, UA, sleep, readJson, discogs, coverByTitle, clean } from './lib.mjs';

if (!process.env.DISCOGS_TOKEN) { console.error('DISCOGS_TOKEN is not set'); process.exit(1); }
const DIR = path.join(DATA, 'discography');
const ARTISTS_FILE = path.join(DATA, 'artists.json');
const SEED_META = path.join(DATA, 'seed-meta.json');
const MIN_SITELINKS = +(process.env.DISCOG_MIN_SITELINKS || 30);
const SEED_LIMIT = +(process.env.DISCOG_SEED_LIMIT || 6000);
const MAX_MASTERS = +(process.env.DISCOG_MAX_MASTERS || 60);
const MAX_LIST_PAGES = 6;
const RECHECK_DAYS = +(process.env.RECHECK_DAYS || 30);
const MAX_COVER_LOOKUPS = +(process.env.MAX_DISCOG_COVER_LOOKUPS || 2500);
const KEEP_PRESSINGS = 6; // first pressing + the 5 newest; the full count is kept in `n`
const TIME_BUDGET_MS = +(process.env.TIME_BUDGET_MIN || 120) * 60_000;
const started = Date.now();
const outOfTime = () => Date.now() - started > TIME_BUDGET_MS;
const todayIso = new Date().toISOString().slice(0, 10);
await fs.mkdir(DIR, { recursive: true });

// ---------- 1) seed well-known artists from Wikidata (weekly) ----------
const artistScores = await readJson(ARTISTS_FILE, {});
const seedMeta = await readJson(SEED_META, {});
const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
if (!seedMeta.at || seedMeta.at < weekAgo) {
  const query = `SELECT ?d (MAX(?l) AS ?links) WHERE { ?item wdt:P1953 ?d ; wikibase:sitelinks ?l . FILTER(?l >= ${MIN_SITELINKS}) }
    GROUP BY ?d ORDER BY DESC(?links) LIMIT ${SEED_LIMIT}`;
  try {
    const res = await fetch('https://query.wikidata.org/sparql', { method: 'POST',
      headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query }) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = (await res.json()).results.bindings;
    for (const b of rows) if (/^\d+$/.test(b.d.value)) artistScores[b.d.value] = { s: +b.links.value, at: todayIso };
    seedMeta.at = new Date().toISOString(); seedMeta.count = rows.length;
    console.log(`Wikidata seed: ${rows.length} artists with ${MIN_SITELINKS}+ Wikipedia editions`);
    await fs.writeFile(ARTISTS_FILE, JSON.stringify(artistScores) + '\n');
    await fs.writeFile(SEED_META, JSON.stringify(seedMeta, null, 2) + '\n');
  } catch (e) { console.log(`Wikidata seed failed (${e.message}); using existing artist scores`); }
}

// ---------- helpers ----------
const fileOf = (id) => path.join(DIR, `${id}.json`);
const VINYL_RE = /(^|, )(Vinyl|LP|12"|10"|7")(,|$)/;
const isUnofficial = (fmt) => /Unofficial/i.test(fmt || '');
/** Album, EP or compilation, judged from Discogs format strings. Singles and promos are skipped. */
function kindOf(formats) {
  const all = formats.join(' | ');
  if (/\bComp\b|Compilation/.test(all) && !/\bAlbum\b/.test(all)) return 'compilation';
  if (/\bAlbum\b|Mini-Album|\bLP\b/.test(all)) return 'album';
  if (/\bEP\b/.test(all)) return 'ep';
  return null;
}
const yearOf = (s) => (/^\d{4}/.test(s || '') ? +s.slice(0, 4) : null);
const pressing = (v) => [v.id, v.released || '', v.country || '', clean(v.label || ''), v.catno || '', v.format || ''];
function pickPressings(list) {
  // list is newest first; keep the newest few plus the oldest (first pressing)
  const dated = list.filter((v) => yearOf(v.released));
  const oldest = dated[dated.length - 1];
  const keep = list.slice(0, KEEP_PRESSINGS - 1);
  if (oldest && !keep.includes(oldest)) keep.push(oldest);
  return keep.map(pressing);
}

async function crawlArtist(id) {
  const a = await discogs(`https://api.discogs.com/artists/${id}`);
  if (!a) return { id: +id, missing: true, checkedAt: todayIso, albums: [] };
  const old = await readJson(fileOf(id), null);
  const oldByKey = new Map((old?.albums || []).map((x) => [x.k, x]));

  // all releases where this artist is the main credit
  const items = [];
  for (let page = 1; page <= MAX_LIST_PAGES; page++) {
    const res = await discogs(`https://api.discogs.com/artists/${id}/releases?sort=year&sort_order=asc&per_page=100&page=${page}`);
    items.push(...(res?.releases || []).filter((r) => r.role === 'Main'));
    if (!res || page >= (res.pagination?.pages || 0)) break;
  }
  const masters = items.filter((r) => r.type === 'master')
    .sort((x, y) => (y.stats?.community?.in_collection || 0) - (x.stats?.community?.in_collection || 0))
    .slice(0, MAX_MASTERS);
  // single releases with no master: their format tells us everything (only one version exists)
  const loose = items.filter((r) => r.type === 'release' && !isUnofficial(r.format) && kindOf([r.format || '']));

  const albums = [];
  for (const m of masters) {
    if (outOfTime()) break;
    const vres = await discogs(`https://api.discogs.com/masters/${m.id}/versions?format=Vinyl&sort=released&sort_order=desc&per_page=100`);
    let vinyl = (vres?.versions || []).filter((v) => !isUnofficial(v.format));
    let kind = kindOf(vinyl.map((v) => v.format || ''));
    let otherFormats = [];
    if (!vinyl.length) {
      // never on vinyl? check the other formats to see whether it's an album and what it came out on
      const all = await discogs(`https://api.discogs.com/masters/${m.id}/versions?per_page=50`);
      const official = (all?.versions || []).filter((v) => !isUnofficial(v.format));
      kind = kindOf(official.map((v) => v.format || ''));
      otherFormats = [...new Set(official.flatMap((v) => v.major_formats || []))].filter((f) => f !== 'Vinyl');
    }
    if (!kind) continue;
    const prev = oldByKey.get(`m${m.id}`);
    albums.push({
      k: `m${m.id}`, t: m.title, y: m.year || null, kind,
      n: vinyl.length < 100 ? vinyl.length : (vres?.pagination?.items || vinyl.length),
      p: pickPressings(vinyl),
      ...(otherFormats.length ? { of: otherFormats } : {}),
      pop: m.stats?.community?.in_collection || 0,
      ...(prev?.cv !== undefined ? { cv: prev.cv, cvAt: prev.cvAt } : {}),
    });
  }
  for (const r of loose) {
    const isVinyl = VINYL_RE.test(r.format || '');
    const prev = oldByKey.get(`r${r.id}`);
    albums.push({
      k: `r${r.id}`, t: r.title, y: r.year || null, kind: kindOf([r.format || '']),
      n: isVinyl ? 1 : 0,
      p: isVinyl ? [[r.id, String(r.year || ''), '', clean(r.label || ''), '', r.format || '']] : [],
      ...(!isVinyl ? { of: [r.format?.split(',')[0]?.trim() || 'CD'] } : {}),
      pop: r.stats?.community?.in_collection || 0,
      ...(prev?.cv !== undefined ? { cv: prev.cv, cvAt: prev.cvAt } : {}),
    });
  }
  return { id: +id, name: clean(a.name), checkedAt: todayIso, albums };
}

// ---------- 2) crawl queue ----------
const existing = new Map();
for (const f of await fs.readdir(DIR)) if (f.endsWith('.json')) {
  const d = await readJson(path.join(DIR, f), null);
  if (d) existing.set(String(d.id), d);
}
// artists with releases in the weekly feed come first, so new pressings get their album pages fast
const feedArtists = new Map();
for (const f of await fs.readdir(path.join(DATA, 'releases')).catch(() => [])) {
  for (const r of await readJson(path.join(DATA, 'releases', f), [])) for (const a of r.artists) if (a.id && a.id !== 194) feedArtists.set(String(a.id), r.released);
}
const notable = (id) => (artistScores[id]?.s || 0) >= MIN_SITELINKS;
const staleBefore = new Date(Date.now() - RECHECK_DAYS * 864e5).toISOString().slice(0, 10);
const bySitelinks = (x, y) => (artistScores[y]?.s || 0) - (artistScores[x]?.s || 0);
const queue = [
  ...[...feedArtists.keys()].filter((id) => notable(id) && !existing.has(id)).sort(bySitelinks),
  ...Object.keys(artistScores).filter((id) => notable(id) && !existing.has(id) && !feedArtists.has(id)).sort(bySitelinks),
  ...[...existing.values()].filter((d) => d.checkedAt < staleBefore).sort((x, y) => x.checkedAt.localeCompare(y.checkedAt)).map((d) => String(d.id)),
];
console.log(`Discography queue: ${queue.length} artists (${existing.size} crawled so far)`);

let crawled = 0, albumsSeen = 0;
let crawlDone = false;
async function crawl() {
  for (const id of queue) {
    if (outOfTime()) break;
    try {
      const d = await crawlArtist(id);
      if (outOfTime() && existing.has(id)) break; // ran out mid-artist: keep the older complete file
      existing.set(id, d);
      await fs.writeFile(fileOf(id), JSON.stringify(d) + '\n');
      crawled++; albumsSeen += d.albums.length;
      if (crawled % 10 === 0) console.log(`crawled ${crawled} artists, ${albumsSeen} albums`);
    } catch (e) { console.log(`artist ${id} failed: ${e.message}`); }
  }
  crawlDone = true;
}

// ---------- 3) covers (Cover Art Archive), alongside the crawl ----------
let coverLookups = 0, coversFound = 0;
const recheckCoversBefore = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
async function covers() {
  const done = new Set();
  while (coverLookups < MAX_COVER_LOOKUPS && !outOfTime()) {
    // most famous artists and most collected albums first
    const todo = [...existing.values()].filter((d) => d.name).sort((x, y) => bySitelinks(String(x.id), String(y.id)))
      .flatMap((d) => d.albums.filter((al) => !done.has(`${d.id}/${al.k}`) && (al.cv === undefined || (al.cv === null && al.cvAt < recheckCoversBefore)))
        .sort((x, y) => y.pop - x.pop).map((al) => [d, al]));
    if (!todo.length) { if (crawlDone) break; await sleep(20_000); continue; }
    for (const [d, al] of todo.slice(0, 50)) {
      done.add(`${d.id}/${al.k}`);
      coverLookups++;
      al.cv = await coverByTitle(d.name, al.t);
      al.cvAt = todayIso;
      if (al.cv) coversFound++;
      if (coverLookups >= MAX_COVER_LOOKUPS || outOfTime()) break;
    }
    // save the artists touched by this batch
    for (const d of new Set(todo.slice(0, 50).map(([d]) => d))) await fs.writeFile(fileOf(d.id), JSON.stringify(d) + '\n');
  }
}

await Promise.all([crawl(), covers()]);
console.log(`Done. Crawled ${crawled} artists (${albumsSeen} albums). Cover lookups ${coverLookups}, found ${coversFound}.`);
