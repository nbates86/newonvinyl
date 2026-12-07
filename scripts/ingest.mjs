// Daily ingest: Discogs (catalog data, CC0) + MusicBrainz / Cover Art Archive (covers).
// Discogs images are NOT used: the Discogs API terms class them as Restricted Data.
// Env: DISCOGS_TOKEN (required), MAX_DETAILS, MAX_SEARCH_PAGES, MAX_COVER_LOOKUPS, START_DATE.
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const REL_DIR = path.join(DATA, 'releases');
const SEEN_FILE = path.join(DATA, 'seen.json');
const META_FILE = path.join(DATA, 'meta.json');
const PENDING_FILE = path.join(DATA, 'pending.json');
const ARTISTS_FILE = path.join(DATA, 'artists.json');

const TOKEN = process.env.DISCOGS_TOKEN;
if (!TOKEN) { console.error('DISCOGS_TOKEN is not set'); process.exit(1); }
const START_DATE = process.env.START_DATE || '2026-09-01';
const MAX_DETAILS = +(process.env.MAX_DETAILS || 7000);
const MAX_SEARCH_PAGES = +(process.env.MAX_SEARCH_PAGES || 40);
const MIN_SITELINKS = +(process.env.NOTABLE_MIN_SITELINKS || 10);
const MIN_WANTS = +(process.env.NOTABLE_MIN_WANTS || 150);
const MAX_COVER_LOOKUPS = +(process.env.MAX_COVER_LOOKUPS || 1500);
const TIME_BUDGET_MS = +(process.env.TIME_BUDGET_MIN || 300) * 60_000;
const UA = 'NewOnVinyl/1.0 (+https://newonvinyl.com/about/)';
const started = Date.now();
const outOfTime = () => Date.now() - started > TIME_BUDGET_MS;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date();
const startYear = +START_DATE.slice(0, 4);
const years = [];
for (let y = startYear; y <= today.getUTCFullYear() + 1; y++) years.push(y);

// Discogs genres (top-level). Searching per genre keeps each query under the search result cap.
const GENRES = ['Rock', 'Electronic', 'Pop', 'Hip Hop', 'Jazz', 'Funk / Soul', 'Folk, World, & Country',
  'Classical', 'Reggae', 'Latin', 'Blues', 'Stage & Screen', 'Non-Music', 'Children\'s', 'Brass & Military'];

// Genres with more than 10,000 results per year are also searched style by style,
// because Discogs only serves the first 100 pages of any search.
const BIG_GENRE_STYLES = {
  Rock: ['Indie Rock', 'Alternative Rock', 'Pop Rock', 'Hard Rock', 'Punk', 'Heavy Metal', 'Psychedelic Rock', 'Classic Rock',
    'Prog Rock', 'Blues Rock', 'Garage Rock', 'Post-Punk', 'Rock & Roll', 'Black Metal', 'Death Metal', 'Thrash', 'Doom Metal',
    'Stoner Rock', 'Shoegaze', 'Folk Rock', 'Soft Rock', 'Hardcore', 'Experimental', 'Noise', 'Grunge', 'Country Rock',
    'Southern Rock', 'Krautrock', 'Art Rock', 'New Wave', 'Lo-Fi', 'Emo', 'Power Pop', 'Rockabilly', 'Post Rock', 'Glam',
    'Goth Rock', 'Sludge Metal', 'Speed Metal', 'Progressive Metal', 'Oi', 'Ska', 'Surf', 'Space Rock', 'Math Rock', 'Indie Pop'],
  Electronic: ['House', 'Techno', 'Ambient', 'Experimental', 'Synth-pop', 'Deep House', 'Tech House', 'Minimal', 'Electro',
    'Drum n Bass', 'Downtempo', 'Trance', 'Disco', 'Breakbeat', 'Dub Techno', 'Leftfield', 'IDM', 'Industrial', 'Dubstep',
    'Acid', 'EBM', 'Darkwave', 'Minimal Techno', 'Progressive House', 'Hardcore', 'Italodisco', 'Nu-Disco', 'Jungle',
    'Bass Music', 'Electro House', 'Hard Techno', 'Trip Hop', 'Coldwave', 'Breaks', 'Garage House', 'Balearic', 'Soundtrack'],
  Pop: ['Synth-pop', 'Pop Rock', 'Ballad', 'Indie Pop', 'Vocal', 'Chanson', 'Europop', 'J-pop', 'K-pop', 'Soft Rock', 'Schlager',
    'City Pop', 'Bubblegum', 'Easy Listening', 'Dance-pop', 'Folk', 'Disco', 'Soundtrack', 'Novelty'],
  'Folk, World, & Country': ['Folk', 'Country', 'Folk Rock', 'Americana', 'Bluegrass', 'Celtic', 'African', 'Country Rock', 'Neofolk'],
};

// ---------- Discogs client with rate limiting ----------
let remaining = 60;
async function discogs(url, attempt = 0) {
  if (remaining <= 3) await sleep(15_000);
  else await sleep(1050); // ~57 req/min
  let res;
  try {
    res = await fetch(url, { headers: { Authorization: `Discogs token=${TOKEN}`, 'User-Agent': UA } });
  } catch (e) { // network hiccup: back off and retry
    if (attempt >= 5) { console.log(`Discogs network error, giving up on ${url}: ${e.message}`); return null; }
    await sleep(10_000 * (attempt + 1));
    return discogs(url, attempt + 1);
  }
  remaining = +(res.headers.get('x-discogs-ratelimit-remaining') ?? remaining);
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 5) throw new Error(`Discogs ${res.status} for ${url}`);
    await sleep(30_000 * (attempt + 1));
    return discogs(url, attempt + 1);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Discogs ${res.status} for ${url}: ${await res.text()}`);
  return res.json();
}

// ---------- MusicBrainz (1 req/s) ----------
async function mb(url) {
  await sleep(1100);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (res.status === 503) { await sleep(5000); return null; }
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { console.log(`MusicBrainz error: ${e.message}`); await sleep(5000); return null; }
}
async function caaHas(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } });
    return res.status >= 200 && res.status < 400;
  } catch { return false; }
}

// ---------- storage ----------
async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}
async function loadReleases() {
  const map = new Map();
  for (const f of await fs.readdir(REL_DIR).catch(() => [])) {
    if (!f.endsWith('.json')) continue;
    for (const r of await readJson(path.join(REL_DIR, f), [])) map.set(r.id, r);
  }
  return map;
}
async function saveReleases(map) {
  const byMonth = {};
  for (const r of map.values()) (byMonth[r.released.slice(0, 7)] ||= []).push(r);
  for (const f of await fs.readdir(REL_DIR).catch(() => [])) if (f.endsWith('.json')) await fs.rm(path.join(REL_DIR, f));
  for (const [m, list] of Object.entries(byMonth)) {
    list.sort((a, b) => a.released.localeCompare(b.released) || a.id - b.id);
    await fs.writeFile(path.join(REL_DIR, `${m}.json`), JSON.stringify(list, null, 0).replace(/\},\{"id"/g, '},\n{"id"') + '\n');
  }
}

// ---------- normalisation ----------
const clean = (s = '') => s.replace(/\s\(\d+\)$/, '').trim(); // "Artist (2)" -> "Artist"
function normalize(d) {
  const barcodes = (d.identifiers || []).filter((i) => i.type === 'Barcode')
    .map((i) => i.value.replace(/[^0-9]/g, '')).filter((v) => v.length >= 8);
  return {
    id: d.id,
    masterId: d.master_id || null,
    title: d.title,
    artists: (d.artists || []).map((a) => ({ id: a.id, name: clean(a.anv || a.name), join: a.join || '' })),
    labels: dedupe((d.labels || []).map((l) => ({ id: l.id, name: clean(l.name), catno: l.catno })), (l) => l.id),
    released: d.released,
    country: d.country || null,
    genres: d.genres || [],
    styles: d.styles || [],
    formats: (d.formats || []).map((f) => ({ name: f.name, qty: f.qty, descriptions: f.descriptions || [], text: f.text || '' })),
    barcodes: [...new Set(barcodes)].slice(0, 3),
    tracklist: (d.tracklist || []).filter((t) => t.type_ === 'track').map((t) => ({ p: t.position, t: t.title, d: t.duration || '' })),
    notes: (d.notes || '').slice(0, 600),
    uri: d.uri || `https://www.discogs.com/release/${d.id}`,
    want: d.community?.want || 0,
    have: d.community?.have || 0,
    cover: null,
    coverChecked: false,
  };
}
function dedupe(arr, key) { const s = new Set(); return arr.filter((x) => !s.has(key(x)) && s.add(key(x))); }
const fullDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !s.endsWith('-00') && !s.includes('-00-');

// ---------- main ----------
// Saves releases, seen ids and the pending queue so a crash later in the run loses nothing.
async function checkpoint() {
  await saveReleases(releases);
  await fs.writeFile(SEEN_FILE, JSON.stringify(seen) + '\n');
  await fs.writeFile(PENDING_FILE, JSON.stringify([...candidates].filter((id) => !(id in seen)).sort((a, b) => b - a)) + '\n');
}
const releases = await loadReleases();
const seen = await readJson(SEEN_FILE, {}); // id -> released string (or '' when unknown)
const meta = await readJson(META_FILE, {});
console.log(`Loaded ${releases.size} releases, ${Object.keys(seen).length} seen ids`);

// 1) Search for candidate vinyl releases.
//    Per (year, genre): scan the newest pages until nothing new turns up, then continue the
//    backfill from where the previous run stopped (meta.backfillPage) until the end is reached.
const backfillPage = meta.backfillPage || {};
const candidates = new Set((await readJson(PENDING_FILE, [])).filter((id) => !(id in seen)));
let searchCalls = 0;
async function searchPage(year, genre, page, style) {
  const q = new URLSearchParams({ type: 'release', format: 'Vinyl', year: String(year), genre, ...(style ? { style } : {}),
    sort: 'date_added', sort_order: 'desc', per_page: '100', page: String(page) });
  const res = await discogs(`https://api.discogs.com/database/search?${q}`);
  searchCalls++;
  let fresh = 0;
  for (const r of res?.results || []) if (!(r.id in seen) && !candidates.has(r.id)) { candidates.add(r.id); fresh++; }
  return { fresh, empty: !(res?.results?.length), pages: res?.pagination?.pages || 0, items: res?.pagination?.items || 0 };
}
async function scanSlice(year, genre, style) {
  const key = `${year}|${genre}${style ? `|${style}` : ''}`;
  // head scan: newest additions first, stop after two pages with nothing new
  let stale = 0, page = 1, info;
  do {
    info = await searchPage(year, genre, page, style);
    if (page === 1) console.log(`search ${key}: ${info.items} items, ${info.pages} pages`);
    stale = info.fresh ? 0 : stale + 1;
    page++;
  } while (page <= info.pages && page <= 10 && stale < 2 && !outOfTime());
  // backfill continuation from where the last run stopped
  let bp = backfillPage[key] ?? page;
  if (bp !== -1) {
    let budget = MAX_SEARCH_PAGES, ended = false;
    while (bp <= info.pages && budget-- > 0 && !outOfTime()) {
      const r = await searchPage(year, genre, bp, style); bp++;
      if (r.empty) { ended = true; break; } // Discogs stops serving results past its page cap
    }
    backfillPage[key] = ended || bp > info.pages ? -1 : bp;
  }
  return info;
}
for (const year of years) {
  for (const genre of GENRES) {
    if (outOfTime()) break;
    const info = await scanSlice(year, genre);
    if (info.items > 10_000) for (const style of BIG_GENRE_STYLES[genre] || []) {
      if (outOfTime()) break;
      await scanSlice(year, genre, style);
    }
  }
}
console.log(`Search calls: ${searchCalls}, new candidate ids: ${candidates.size}`);

// 2) Fetch details for new candidates (newest ids first) to get exact release dates.
const allPending = [...candidates].sort((a, b) => b - a);
const queue = allPending.slice(0, MAX_DETAILS);
let added = 0, fetched = 0;
for (const id of queue) {
  if (outOfTime()) break;
  const d = await discogs(`https://api.discogs.com/releases/${id}`);
  fetched++;
  seen[id] = d?.released || '';
  if (d && fullDate(d.released) && d.released >= START_DATE
      && (d.formats || []).some((f) => f.name === 'Vinyl')) {
    releases.set(d.id, normalize(d));
    added++;
  }
  if (fetched % 200 === 0) console.log(`details ${fetched}/${queue.length}, kept ${added}`);
}
console.log(`Fetched ${fetched} release details, kept ${added}`);

await checkpoint();

// 3) Re-check previously seen ids that had only a partial date (they often get an exact date later).
//    Small budget each run.
const partial = Object.entries(seen).filter(([, v]) => v && !fullDate(v) && v.slice(0, 4) >= String(startYear))
  .map(([k]) => +k).sort((a, b) => b - a).slice(0, 150);
for (const id of partial) {
  if (outOfTime()) break;
  const d = await discogs(`https://api.discogs.com/releases/${id}`);
  seen[id] = d?.released || '';
  if (d && fullDate(d.released) && d.released >= START_DATE) { releases.set(d.id, normalize(d)); added++; }
}

// 4) Artist popularity: number of Wikipedia language editions (Wikidata sitelinks) for each
//    Discogs artist id (Wikidata property P1953). The site uses it to show only well-known artists.
const artistScores = await readJson(ARTISTS_FILE, {}); // id -> { s: sitelinks, at: ISO date }
const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString();
const toScore = [...new Set([...releases.values()].flatMap((r) => r.artists.map((a) => a.id)))]
  .filter((id) => id && id !== 194 && (!artistScores[id] || (artistScores[id].s === 0 && artistScores[id].at < monthAgo)));
let scored = 0;
for (let i = 0; i < toScore.length && !outOfTime(); i += 150) {
  const batch = toScore.slice(i, i + 150);
  const query = `SELECT ?d (MAX(?l) AS ?links) WHERE { VALUES ?d { ${batch.map((id) => `"${id}"`).join(' ')} } ?item wdt:P1953 ?d . ?item wikibase:sitelinks ?l . } GROUP BY ?d`;
  try {
    await sleep(1000);
    const res = await fetch('https://query.wikidata.org/sparql', { method: 'POST',
      headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query }) });
    if (!res.ok) { console.log(`wikidata ${res.status}`); await sleep(10_000); continue; }
    const json = await res.json();
    const found = Object.fromEntries(json.results.bindings.map((b) => [b.d.value, +b.links.value]));
    const at = new Date().toISOString().slice(0, 10);
    for (const id of batch) artistScores[id] = { s: found[id] || 0, at };
    scored += batch.length;
  } catch (e) { console.log(`wikidata error: ${e.message}`); }
}
const notable = Object.values(artistScores).filter((a) => a.s >= MIN_SITELINKS).length;
console.log(`Artist scores: ${scored} looked up, ${notable} of ${Object.keys(artistScores).length} artists have ${MIN_SITELINKS}+ Wikipedia editions`);

await fs.writeFile(ARTISTS_FILE, JSON.stringify(artistScores) + '\n');
await checkpoint();

// 5) Covers from Cover Art Archive (MusicBrainz). Try the exact barcode first (with and without
//    leading zeros), then fall back to the album's release group by artist + title, which finds the
//    original album artwork for reissues and new pressings.
const luceneEsc = (t) => t.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
const baseTitle = (t) => t.replace(/\s*[\(\[][^\)\]]*(vinyl|edition|remaster|anniversary|deluxe|reissue|lp|color|colour)[^\)\]]*[\)\]]/gi, '').trim();
async function findCover(r) {
  for (const bc of [...new Set(r.barcodes.flatMap((b) => [b, b.replace(/^0+/, ''), b.length === 12 ? '0' + b : b]))].slice(0, 3)) {
    coverLookups++;
    const res = await mb(`https://musicbrainz.org/ws/2/release/?query=barcode:${bc}&fmt=json&limit=3`);
    const hit = res?.releases?.find((x) => x.score >= 90);
    if (!hit) continue;
    r.mbid = hit.id;
    if (await caaHas(`https://coverartarchive.org/release/${hit.id}/front-250`)) return `https://coverartarchive.org/release/${hit.id}/front-500`;
    const rg = hit['release-group']?.id;
    if (rg && await caaHas(`https://coverartarchive.org/release-group/${rg}/front-250`)) return `https://coverartarchive.org/release-group/${rg}/front-500`;
    break;
  }
  const artist = r.artists[0]?.name;
  if (!artist || artist === 'Various') return null;
  coverLookups++;
  const q = `releasegroup:"${luceneEsc(baseTitle(r.title))}" AND artist:"${luceneEsc(artist)}"`;
  const res = await mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(q)}&fmt=json&limit=3`);
  for (const rg of (res?.['release-groups'] || []).filter((x) => x.score >= 95).slice(0, 2)) {
    if (await caaHas(`https://coverartarchive.org/release-group/${rg.id}/front-250`)) { r.mbRg = rg.id; return `https://coverartarchive.org/release-group/${rg.id}/front-500`; }
  }
  return null;
}
const isNotable = (r) => (r.want || 0) >= MIN_WANTS
  || r.artists.some((a) => (artistScores[a.id]?.s || 0) >= MIN_SITELINKS);
let coverLookups = 0, coversFound = 0;
const recheckBefore = new Date(Date.now() - 7 * 864e5).toISOString();
for (const r of [...releases.values()].sort((a, b) => b.released.localeCompare(a.released))) {
  if (r.cover || coverLookups >= MAX_COVER_LOOKUPS || outOfTime()) continue;
  if (!isNotable(r)) continue; // only spend lookups on releases the site will show
  // retry releases without a cover once a week (MusicBrainz fills in over time)
  if (r.coverChecked && r.coverCheckedAt && r.coverCheckedAt > recheckBefore) continue;
  r.coverChecked = true; r.coverCheckedAt = new Date().toISOString();
  r.cover = await findCover(r);
  if (r.cover) coversFound++;
}
console.log(`Cover lookups: ${coverLookups}, found ${coversFound}`);

// 6) Save.
await saveReleases(releases);
await fs.writeFile(PENDING_FILE, JSON.stringify(allPending.filter((id) => !(id in seen))) + '\n');
await fs.writeFile(ARTISTS_FILE, JSON.stringify(artistScores) + '\n');
await fs.writeFile(SEEN_FILE, JSON.stringify(seen) + '\n');
await fs.writeFile(META_FILE, JSON.stringify({ ...meta, backfillPage, lastRun: new Date().toISOString(),
  releaseCount: releases.size, lastRunStats: { searchCalls, fetched, added, coverLookups, coversFound } }, null, 2) + '\n');
console.log(`Done. ${releases.size} releases stored.`);
