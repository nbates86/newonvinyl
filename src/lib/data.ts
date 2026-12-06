import fs from 'node:fs';
import path from 'node:path';
import { AMAZON_TAG, START_DATE } from './site';

export interface Artist { id: number; name: string; join: string }
export interface Label { id: number; name: string; catno: string }
export interface Release {
  id: number; masterId: number | null; title: string; artists: Artist[]; labels: Label[];
  released: string; country: string | null; genres: string[]; styles: string[];
  formats: { name: string; qty: string; descriptions: string[]; text: string }[];
  barcodes: string[]; tracklist: { p: string; t: string; d: string }[]; notes: string; uri: string;
  cover: string | null; mbid?: string; want?: number; have?: number;
}
/** An album groups the vinyl variants of one Discogs master (or a single release without a master). */
export interface Album {
  key: string; slug: string; title: string; artists: Artist[]; artistLine: string;
  variants: Release[]; firstDate: string; labels: Label[]; genres: string[]; styles: string[];
  cover: string | null; tracklist: Release['tracklist'];
}
export interface Entity { slug: string; name: string; albums: Album[]; id?: number }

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
  const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data', 'releases');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Release[])
    .filter((r) => r.released >= START_DATE);
}

// Only well-known artists: an artist counts as well known when their Wikipedia article exists in at
// least NOTABLE_MIN_SITELINKS languages (from Wikidata), or a release has NOTABLE_MIN_WANTS Discogs wants.
const MIN_SITELINKS = +(process.env.NOTABLE_MIN_SITELINKS || 10);
const MIN_WANTS = +(process.env.NOTABLE_MIN_WANTS || 150);
function notableFilter(): (r: Release) => boolean {
  const file = path.join(process.cwd(), 'data', 'artists.json');
  const scores: Record<string, { s: number }> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  if (process.env.SHOW_ALL || !Object.keys(scores).length) return () => true; // not scored yet: show everything
  return (r) => (r.want || 0) >= MIN_WANTS || r.artists.some((a) => (scores[a.id]?.s || 0) >= MIN_SITELINKS);
}

function build() {
  const releases = load().filter(notableFilter());
  // group variants into albums
  const groups = new Map<string, Release[]>();
  for (const r of releases) {
    const key = r.masterId ? `m${r.masterId}` : `r${r.id}`;
    (groups.get(key) || groups.set(key, []).get(key)!).push(r);
  }
  const albums: Album[] = [];
  for (const [key, variants] of groups) {
    variants.sort((a, b) => a.released.localeCompare(b.released) || a.id - b.id);
    const lead = variants[0];
    const line = artistLine(lead.artists);
    const uniq = <T,>(xs: T[]) => [...new Set(xs)];
    albums.push({
      key, slug: `${slugify(`${line} ${lead.title}`)}-${key}`, title: lead.title, artists: lead.artists, artistLine: line,
      variants, firstDate: lead.released,
      labels: [...new Map(variants.flatMap((v) => v.labels).map((l) => [l.id, l])).values()],
      genres: uniq(variants.flatMap((v) => v.genres)), styles: uniq(variants.flatMap((v) => v.styles)),
      cover: variants.find((v) => v.cover)?.cover || null,
      tracklist: variants.reduce((best, v) => (v.tracklist.length > best.length ? v.tracklist : best), [] as Release['tracklist']),
    });
  }
  albums.sort((a, b) => a.firstDate.localeCompare(b.firstDate) || a.artistLine.localeCompare(b.artistLine));
  const bySlug = new Map(albums.map((a) => [a.slug, a]));

  // weeks: every week from START_DATE to the current week, plus future weeks that have releases
  const weeks = new Map<string, Album[]>();
  for (let w = weekStart(START_DATE); w <= currentWeek(); w = addDays(w, 7)) weeks.set(w, []);
  for (const a of albums) {
    const seenWeeks = new Set(a.variants.map((v) => weekStart(v.released)));
    for (const w of seenWeeks) (weeks.get(w) || weeks.set(w, []).get(w)!).push(a);
  }
  const weekList = [...weeks.keys()].sort();

  const index = (pick: (a: Album) => { key: string; name: string; id?: number }[]) => {
    const m = new Map<string, Entity>();
    for (const a of albums) for (const e of pick(a)) {
      const slug = e.id ? `${slugify(e.name)}-${e.id}` : slugify(e.name);
      const ent = m.get(slug) || m.set(slug, { slug, name: e.name, id: e.id, albums: [] }).get(slug)!;
      if (!ent.albums.includes(a)) ent.albums.push(a);
    }
    return m;
  };
  const artists = index((a) => a.variants.flatMap((v) => v.artists)
    .filter((x) => x.id && x.name !== 'Various').map((x) => ({ key: String(x.id), name: x.name, id: x.id })));
  const labels = index((a) => a.labels.filter((l) => l.id && !/^Not On Label/i.test(l.name))
    .map((l) => ({ key: String(l.id), name: l.name, id: l.id })));
  const genres = index((a) => a.genres.map((g) => ({ key: g, name: g })));
  const styles = index((a) => a.styles.map((g) => ({ key: g, name: g })));

  return { releases, albums, bySlug, weeks, weekList, artists, labels, genres, styles };
}

// ---------- helpers ----------
export const artistSlug = (a: { id: number; name: string }) => `${slugify(a.name)}-${a.id}`;
export const labelSlug = artistSlug;

export function amazonUrl(album: Album) {
  const q = `${album.artistLine} ${album.title} vinyl`;
  const p = new URLSearchParams({ k: q, i: 'popular' });
  if (AMAZON_TAG) p.set('tag', AMAZON_TAG);
  return `https://www.amazon.com/s?${p}`;
}

export function variantLabel(r: Release) {
  const f = r.formats.find((x) => x.name === 'Vinyl') || r.formats[0];
  if (!f) return 'Vinyl';
  const qty = +f.qty > 1 ? `${f.qty}×` : '';
  const desc = f.descriptions.filter((d) => !['Album', 'Stereo'].includes(d)).join(', ');
  return [`${qty}Vinyl${desc ? ` (${desc})` : ''}`, f.text].filter(Boolean).join(' · ');
}

export function albumSummary(a: Album) {
  const labels = a.labels.slice(0, 3).map((l) => l.name).join(', ');
  const n = a.variants.length;
  const genre = [...a.genres, ...a.styles].slice(0, 3).join(', ');
  return `${a.title} by ${a.artistLine} is ${n > 1 ? `out on vinyl in ${n} variants` : 'out on vinyl'}`
    + ` from ${longDate(a.firstDate)}${labels ? `, released on ${labels}` : ''}.`
    + (genre ? ` Genre: ${genre}.` : '');
}
