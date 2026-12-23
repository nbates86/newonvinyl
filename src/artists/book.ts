// Names, prices and picks for artist pages come from the guides, so the two can't disagree.
// A guide, pressing or price that goes missing there fails the build here.
import { guides } from '../guides';

export const guide = (slug: string) => {
  const g = guides.find((x) => x.slug === slug);
  if (!g) throw new Error(`Artist page: no guide ${slug}`);
  return g;
};
export const pressing = (slug: string, id: string) => {
  const p = guide(slug).pressings.find((x) => x.id === id);
  if (!p) throw new Error(`Artist page: no pressing ${slug}#${id}`);
  return p;
};
export const to = (slug: string, id: string) => { pressing(slug, id); return `/best-pressing/${slug}/#p-${id}`; };
/** The first US dollar figure in a guide's price line: the typical price, not the range. */
export const usd = (slug: string, id: string) => {
  const m = pressing(slug, id).price.match(/(?<![A-Z])\$[\d,]+/);
  if (!m) throw new Error(`Artist page: no US price for ${slug}#${id}`);
  return m[0];
};
export const total = (...copies: [string, string][]) => copies.reduce((n, [slug, id]) => n + Number(usd(slug, id).replace(/[$,]/g, '')), 0);
export const bestPick = (slug: string, id: string) => guide(slug).picks.find((p) => p.kind === 'best' && p.pressing === id);

export interface Copy { id: string; name: string; how?: 'new' | 'used'; price?: string }
export interface Row { slug: string; short: string; say: string; /** Copies for each column, or a line of text when there are none. */ cells: Record<string, Copy[] | string> }
export interface PageSource { id: string; title: string; publisher: string; url: string }

/** Footnote numbers for a page's source list. */
export const citer = (sources: PageSource[]) => {
  const num = new Map(sources.map((s, i) => [s.id, i + 1]));
  return (...ids: string[]) => ids.map((id) => {
    if (!num.has(id)) throw new Error(`Artist page: unknown source ${id}`);
    return { id, n: num.get(id)! };
  }).sort((a, b) => a.n - b.n);
};
