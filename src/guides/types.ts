import type { BuyLink } from '../lib/buy';

export type Confidence = 'high' | 'medium' | 'low';
export type Verdict = 'best' | 'great' | 'good' | 'mixed' | 'unknown' | 'avoid';

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** expert = magazine or reviewer, community = forum or collector site, data = catalog facts, dealer = sells records. */
  kind: 'expert' | 'community' | 'data' | 'dealer';
  date?: string;
}

export interface Pressing {
  id: string;
  name: string;
  year: string;
  label: string;
  catno: string;
  country: string;
  /** Who cut it and from what. */
  mastering: string;
  source: string;
  plant?: string;
  format: string;
  price: string;
  verdict: Verdict;
  verdictText: string;
  /** How to spot it: stickers, label and cover details. */
  identify: string[];
  /** Text etched or stamped in the dead wax, shown in monospace. */
  runout?: string[];
  /** Which mastering this pressing comes from (Guide.families id). */
  family: string;
  notes?: string;
  sources: string[];
  discogs?: string;
  buy: BuyLink[];
}

export interface Pick {
  kind: 'best' | 'value' | 'original' | 'avoid';
  title: string;
  pressing: string;
  oneLine: string;
  why: string[];
  confidence: Confidence;
  sources: string[];
}

export interface Family {
  id: string;
  year: string;
  name: string;
  who: string;
  text: string;
}

export interface Guide {
  slug: string;
  artist: string;
  artistSlug: string;
  album: string;
  year: number;
  label: string;
  cover: { url: string; credit: string; link: string };
  author: { name: string; bio: string; photo?: string; photoAlt?: string };
  families: Family[];
  checked: string; // YYYY-MM-DD
  published: string;
  answer: string;
  intro: string[];
  picks: Pick[];
  pressings: Pressing[];
  faq: { q: string; a: string; sources?: string[] }[];
  sources: Source[];
  changelog: { date: string; text: string }[];
  /** Albums to link from the related section, as plain titles until their guides exist. */
  related: string[];
}
