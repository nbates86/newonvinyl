import fs from 'node:fs';
import path from 'node:path';
import { START_DATE } from './site';

export interface Artist { id: number; name: string; join: string }
export interface Label { id: number; name: string; catno: string }
export interface Release {
  id: number; masterId: number | null; title: string; artists: Artist[]; labels: Label[];
  released: string; country: string | null; genres: string[]; styles: string[];
  formats: { name: string; qty: string; descriptions: string[]; text: string }[];
  barcodes: string[]; tracklist: { p: string; t: string; d: string }[]; notes: string; uri: string;
  cover: string | null; mbid?: string; want?: number; have?: number;
}
/** One vinyl pressing of an album, from the discography crawl or the weekly feed. */
export interface Pressing {
  id: number; date: string; country: string; label: string; catno: string; format: string;
  uri: string; upcoming: boolean;
}
export type Status = 'yes' | 'coming' | 'no';
/**
 * An album = one Discogs master (or a single release without a master). It carries the answer to
 * "is it on vinyl?" from the discography crawl, merged with any new pressings from the weekly feed.
 */
export interface Album {
  key: string; slug: string; title: string; artists: Artist[]; artistLine: string;
  /** feed releases (new pressings since START_DATE) with full details */
  variants: Release[]; firstDate: string; labels: Label[]; genres: string[]; styles: string[];
  cover: string | null; tracklist: Release['tracklist'];
  /** where the cover came from ('caa' Cover Art Archive, 'itunes' Apple) and the Apple Music page for Apple art */
  coverSource: string | null; appleUrl: string | null;
  /** original release year of the album */
  year: number | null; kind: string;
  status: Status; vinylCount: number; pressings: Pressing[];
  firstVinylYear: number | null; latestVinylYear: number | null; comingDate: string | null;
  recent: boolean; firstTime: boolean; otherFormats: string[];
  /** date the discography was last checked (null for albums only known from the weekly feed) */
  checkedAt: string | null; pop: number; sitelinks: number;
}
export interface Entity { slug: string; name: string; albums: Album[]; id?: number }
export interface ArtistEntity extends Entity { discography: Album[] | null; checkedAt: string | null; sitelinks: number }

export function slugify(s: string) {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'untitled';
}
export const artistLine = (artists: Artist[]) =>
  artists.map((a, i) => a.name + (i < artists.length - 1 ? (a.join && a.join !== ',' ? ` ${a.join} ` : ', ') : '')).join('');

// ---------- dates / weeks (Monday to Sunday, UTC) ----------
export const toDate = (s: string) => new Date(s + 'T00:00:00Z');
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export function weekStart(s: string) {
  const d = toDate(s); const dow = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dow); return iso(d);
}
export const addDays = (s: string, n: number) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const fmt = (s: string, o: Intl.DateTimeFormatOptions) => toDate(s).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
export const longDate = (s: string) => fmt(s, { month: 'long', day: 'numeric', year: 'numeric' });
export const shortDate = (s: string) => fmt(s, { month: 'short', day: 'numeric' });
export const weekLabel = (w: string) => {
  const end = addDays(w, 6);
  return w.slice(0, 4) === end.slice(0, 4) ? `${shortDate(w)} – ${shortDate(end)}, ${end.slice(0, 4)}` : `${longDate(w)} – ${longDate(end)}`;
};
export const today = () => iso(new Date());
export const currentWeek = () => weekStart(today());

// ---------- loading ----------
let cache: ReturnType<typeof build> | null = null;
export function db() { return (cache ||= build()); }

function load(): Release[] {
  const dir = process.env.DATA_DIR || path.join(dataRoot(), 'releases');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Release[])
    .filter((r) => r.released >= START_DATE);
}

// Only well-known artists: an artist counts as well known when their Wikipedia article exists in at
// least NOTABLE_MIN_SITELINKS languages (from Wikidata), or a release has NOTABLE_MIN_WANTS Discogs wants.
const MIN_SITELINKS = +(process.env.NOTABLE_MIN_SITELINKS || 10);
const MIN_WANTS = +(process.env.NOTABLE_MIN_WANTS || 150);
// Cloudflare's free plan serves at most 20,000 files, so discography album pages are capped.
// Artists are added most famous first until the cap is reached.
const MAX_DISCOG_ALBUMS = +(process.env.MAX_DISCOG_ALBUMS || 10000);
const dataRoot = () => process.env.DATA_ROOT || path.join(process.cwd(), 'data');
function loadScores(): Record<string, { s: number }> {
  const file = path.join(dataRoot(), 'artists.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}
function notableFilter(scores: Record<string, { s: number }>): (r: Release) => boolean {
  if (process.env.SHOW_ALL || !Object.keys(scores).length) return () => true; // not scored yet: show everything
  return (r) => (r.want || 0) >= MIN_WANTS || r.artists.some((a) => (scores[a.id]?.s || 0) >= MIN_SITELINKS);
}

/** Compact discography file written by scripts/discography.mjs */
interface DiscogFile {
  id: number; name?: string; missing?: boolean; checkedAt: string;
  albums: { k: string; t: string; y: number | null; kind: string; n: number; p: [number, string, string, string, string, string][]; of?: string[]; pop: number }[];
}
function loadDiscographies(): DiscogFile[] {
  const dir = process.env.DISCOG_DIR || path.join(dataRoot(), 'discography');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as DiscogFile)
    .filter((d) => d.name && !d.missing);
}

function loadCovers(): Record<string, { u: string | null; s?: string; l?: string }> {
  const file = path.join(dataRoot(), 'covers.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

const yearOf = (s: string) => (/^\d{4}/.test(s || '') ? +s.slice(0, 4) : null);
const sortPressings = (ps: Pressing[]) => ps.sort((a, b) => (b.date || '0').localeCompare(a.date || '0') || b.id - a.id);

/** Works out the answer (yes / coming / no) and the facts behind it from the pressings. */
function settle(a: Album) {
  const t = today();
  const cy = +t.slice(0, 4);
  for (const p of a.pressings) p.upcoming = p.date.length === 10 ? p.date > t : (yearOf(p.date) || 0) > cy;
  sortPressings(a.pressings);
  const out = a.pressings.filter((p) => !p.upcoming);
  const up = a.pressings.filter((p) => p.upcoming);
  const years = a.pressings.map((p) => yearOf(p.date)).filter((y): y is number => !!y);
  const outYears = out.map((p) => yearOf(p.date)).filter((y): y is number => !!y);
  a.vinylCount = Math.max(a.vinylCount, a.pressings.length);
  a.status = !a.vinylCount ? 'no' : out.length ? 'yes' : 'coming';
  a.firstVinylYear = years.length ? Math.min(...years) : null;
  a.latestVinylYear = outYears.length ? Math.max(...outYears) : null;
  a.comingDate = up.map((p) => p.date).sort()[0] || null;
  a.recent = !!a.latestVinylYear && a.latestVinylYear >= cy - 2;
  // first time on vinyl: the album is older than its first vinyl pressing, and that pressing is new
  a.firstTime = !!(a.year && a.firstVinylYear && a.firstVinylYear > a.year && a.firstVinylYear >= cy - 1 && a.checkedAt);
}

const feedPressing = (r: Release): Pressing => {
  const f = r.formats.find((x) => x.name === 'Vinyl') || r.formats[0];
  return {
    id: r.id, date: r.released, country: r.country || '', label: r.labels[0]?.name || '', catno: r.labels[0]?.catno || '',
    format: variantLabel(r), uri: r.uri, upcoming: false,
  };
};

function build() {
  const scores = loadScores();
  const releases = load().filter(notableFilter(scores));
  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  const byKey = new Map<string, Album>();
  const blank = (key: string, title: string, artists: Artist[]): Album => {
    const line = artistLine(artists);
    return {
      key, slug: `${slugify(`${line} ${title}`)}-${key}`, title, artists, artistLine: line,
      variants: [], firstDate: '', labels: [], genres: [], styles: [], cover: null, coverSource: null, appleUrl: null, tracklist: [],
      year: null, kind: 'album', status: 'no', vinylCount: 0, pressings: [], firstVinylYear: null, latestVinylYear: null,
      comingDate: null, recent: false, firstTime: false, otherFormats: [], checkedAt: null, pop: 0,
      sitelinks: Math.max(0, ...artists.map((x) => scores[x.id]?.s || 0)),
    };
  };

  // 1) discographies, most famous artists first, up to the page cap
  const discogs = loadDiscographies().map((d) => ({ d, s: scores[d.id]?.s || 0 })).sort((x, y) => y.s - x.s);
  const discogByArtist = new Map<number, { file: DiscogFile; albums: Album[] }>();
  let budget = MAX_DISCOG_ALBUMS;
  for (const { d } of discogs) {
    if (budget <= 0) break;
    const artist: Artist = { id: d.id, name: d.name!, join: '' };
    const list: Album[] = [];
    for (const x of d.albums) {
      if (byKey.has(x.k)) { list.push(byKey.get(x.k)!); continue; } // shared album (e.g. collaboration)
      const a = blank(x.k, x.t, [artist]);
      Object.assign(a, { year: x.y, kind: x.kind, vinylCount: x.n, otherFormats: x.of || [], checkedAt: d.checkedAt, pop: x.pop });
      a.pressings = x.p.map(([id, date, country, label, catno, format]) => ({
        id, date, country, label, catno, format, upcoming: false, uri: `https://www.discogs.com/release/${id}`,
      }));
      byKey.set(x.k, a); list.push(a);
    }
    budget -= list.length;
    discogByArtist.set(d.id, { file: d, albums: list });
  }

  // 2) weekly feed: group variants by master and merge into the discography albums
  const groups = new Map<string, Release[]>();
  for (const r of releases) {
    const key = r.masterId ? `m${r.masterId}` : `r${r.id}`;
    (groups.get(key) || groups.set(key, []).get(key)!).push(r);
  }
  for (const [key, variants] of groups) {
    variants.sort((a, b) => a.released.localeCompare(b.released) || a.id - b.id);
    const lead = variants[0];
    const a = byKey.get(key) || blank(key, lead.title, lead.artists);
    if (!byKey.has(key)) { a.artists = lead.artists; byKey.set(key, a); }
    a.variants = variants;
    a.firstDate = lead.released;
    a.labels = [...new Map(variants.flatMap((v) => v.labels).map((l) => [l.id, l])).values()];
    a.genres = uniq(variants.flatMap((v) => v.genres)); a.styles = uniq(variants.flatMap((v) => v.styles));
    a.tracklist = variants.reduce((best, v) => (v.tracklist.length > best.length ? v.tracklist : best), [] as Release['tracklist']);
    const have = new Map(a.pressings.map((p) => [p.id, p]));
    for (const v of variants) {
      const fp = feedPressing(v);
      if (have.has(v.id)) Object.assign(have.get(v.id)!, { date: fp.date, format: fp.format, country: fp.country || have.get(v.id)!.country });
      else { a.pressings.push(fp); a.vinylCount++; }
    }
  }
  const albums = [...byKey.values()];
  // covers: one verified cover per album from scripts/covers.mjs
  const covers = loadCovers();
  for (const a of albums) {
    const c = covers[a.key];
    if (c?.u) Object.assign(a, { cover: c.u, coverSource: c.s || null, appleUrl: c.l || null });
    settle(a);
  }
  albums.sort((a, b) => a.firstDate.localeCompare(b.firstDate) || a.artistLine.localeCompare(b.artistLine));
  const bySlug = new Map(albums.map((a) => [a.slug, a]));
  const feedAlbums = albums.filter((a) => a.variants.length);

  // weeks: every week from START_DATE to the current week, plus future weeks that have releases
  const weeks = new Map<string, Album[]>();
  for (let w = weekStart(START_DATE); w <= currentWeek(); w = addDays(w, 7)) weeks.set(w, []);
  for (const a of feedAlbums) {
    const seenWeeks = new Set(a.variants.map((v) => weekStart(v.released)));
    for (const w of seenWeeks) (weeks.get(w) || weeks.set(w, []).get(w)!).push(a);
  }
  const weekList = [...weeks.keys()].sort();

  const index = (pick: (a: Album) => { key: string; name: string; id?: number }[]) => {
    const m = new Map<string, Entity>();
    for (const a of feedAlbums) for (const e of pick(a)) {
      const slug = e.id ? `${slugify(e.name)}-${e.id}` : slugify(e.name);
      const ent = m.get(slug) || m.set(slug, { slug, name: e.name, id: e.id, albums: [] }).get(slug)!;
      if (!ent.albums.includes(a)) ent.albums.push(a);
    }
    return m;
  };
  // artists: everyone with a discography, plus artists with new releases in the feed
  const artists = new Map<string, ArtistEntity>();
  for (const { file, albums: list } of discogByArtist.values()) {
    const slug = artistSlug({ id: file.id, name: file.name! });
    artists.set(slug, { slug, name: file.name!, id: file.id, albums: [], discography: list, checkedAt: file.checkedAt, sitelinks: scores[file.id]?.s || 0 });
  }
  const byArtistId = new Map([...artists.values()].map((e) => [e.id!, e]));
  for (const a of feedAlbums) for (const x of a.variants.flatMap((v) => v.artists)) {
    if (!x.id || x.name === 'Various') continue;
    const ent = byArtistId.get(x.id) || (() => {
      const e: ArtistEntity = { slug: artistSlug(x), name: x.name, id: x.id, albums: [], discography: null, checkedAt: null, sitelinks: scores[x.id]?.s || 0 };
      artists.set(e.slug, e); byArtistId.set(x.id, e); return e;
    })();
    if (!ent.albums.includes(a)) ent.albums.push(a);
    // a new album not yet in the crawled discography still belongs on the artist's page
    if (ent.discography && !ent.discography.includes(a)) ent.discography.push(a);
  }
  const labels = index((a) => a.labels.filter((l) => l.id && !/^Not On Label/i.test(l.name))
    .map((l) => ({ key: String(l.id), name: l.name, id: l.id })));
  const genres = index((a) => a.genres.map((g) => ({ key: g, name: g })));
  const styles = index((a) => a.styles.map((g) => ({ key: g, name: g })));

  return { releases, albums, feedAlbums, bySlug, weeks, weekList, artists, byArtistId, labels, genres, styles };
}

// ---------- helpers ----------
export const artistSlug = (a: { id: number; name: string }) => `${slugify(a.name)}-${a.id}`;
export const labelSlug = artistSlug;

export function variantLabel(r: Release) {
  const f = r.formats.find((x) => x.name === 'Vinyl') || r.formats[0];
  if (!f) return 'Vinyl';
  const qty = +f.qty > 1 ? `${f.qty}×` : '';
  const desc = f.descriptions.filter((d) => !['Album', 'Stereo'].includes(d)).join(', ');
  return [`${qty}Vinyl${desc ? ` (${desc})` : ''}`, f.text].filter(Boolean).join(' · ');
}

export const kindName = (k: string) => (k === 'ep' ? 'EP' : k === 'compilation' ? 'compilation' : 'album');
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pressingRef = (p?: Pressing) => (p ? [p.label, p.catno && p.catno !== 'none' ? p.catno : ''].filter(Boolean).join(' ') : '');

/** Short status label for tables and cards. */
export function statusLabel(a: Album) {
  if (a.status === 'no') return 'Not on vinyl';
  if (a.status === 'coming') return `Coming ${a.comingDate && a.comingDate.length === 10 ? shortDate(a.comingDate) : a.comingDate || 'soon'}`;
  if (a.comingDate) return `New pressing ${a.comingDate.length === 10 ? shortDate(a.comingDate) : a.comingDate}`;
  return a.recent ? `On vinyl · pressed ${a.latestVinylYear}` : `On vinyl · last pressed ${a.latestVinylYear ?? '?'}`;
}

/** The one-paragraph answer to "Is <album> on vinyl?", written to be quoted as-is. */
export function answer(a: Album) {
  const by = a.artistLine === 'Various' ? '' : ` by ${a.artistLine}`;
  const yr = a.year ? ` (${a.year})` : '';
  if (a.status === 'no') {
    const other = a.otherFormats.length ? ` It was released on ${a.otherFormats.join(', ').replace(/File/g, 'digital').replace(/, ([^,]*)$/, ' and $1')}, but` : ' It';
    return `No. ${a.title}${by}${yr} has never had an official vinyl release.${other} has no vinyl pressing listed on Discogs${a.checkedAt ? ` as of ${longDate(a.checkedAt)}` : ''}.`;
  }
  if (a.status === 'coming') {
    const when = a.comingDate?.length === 10 ? `on ${longDate(a.comingDate)}` : `in ${a.comingDate}`;
    return `Coming soon. ${a.title}${by}${yr} is due out on vinyl ${when}${a.firstTime ? ', the first time it has ever been pressed on vinyl' : ''}.`
      + (a.pressings.length > 1 ? ` ${plural(a.pressings.length, 'vinyl edition')} ${a.pressings.length === 1 ? 'is' : 'are'} announced.` : '');
  }
  const latest = a.pressings.find((p) => !p.upcoming);
  const ref = pressingRef(latest);
  let s = `Yes. ${a.title}${by}${yr} is on vinyl.`;
  s += a.vinylCount > 1
    ? ` Discogs lists ${plural(a.vinylCount, 'official vinyl pressing')}, the first in ${a.firstVinylYear} and the most recent in ${a.latestVinylYear}${ref ? ` (${ref})` : ''}.`
    : ` There is one official vinyl pressing, from ${a.latestVinylYear}${ref ? ` (${ref})` : ''}.`;
  if (a.comingDate) s += ` A new pressing is due ${a.comingDate.length === 10 ? `on ${longDate(a.comingDate)}` : `in ${a.comingDate}`}.`;
  else if (a.recent) s += ` It was pressed within the last three years, so new copies are likely still in stores.`;
  else if (a.latestVinylYear) s += ` It hasn't been pressed since ${a.latestVinylYear}, so it is probably out of print; look for used copies.`;
  if (a.firstTime && a.year) s += ` ${a.firstVinylYear} was its first time on vinyl, ${a.firstVinylYear! - a.year} years after release.`;
  return s;
}

export function albumSummary(a: Album) {
  return answer(a);
}
