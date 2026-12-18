// Every buy link on the site is built here. To start earning from a retailer, set its affiliate id as a
// Cloudflare build variable (no code change). Links stay plain until the id is set, and the matching
// disclosure text turns on automatically (footer, album pages, /disclosure/).
// To add a retailer (e.g. a label store or Rough Trade), add an entry to RETAILERS.
import type { Album } from './data';

const env = (k: string): string => (import.meta.env as Record<string, string | undefined>)[k] || process.env[k] || '';

export interface Retailer {
  id: string; name: string;
  /** affiliate id from the environment; '' means plain links */
  affiliateId: string;
  /** shown under the buy buttons and in the footer when affiliateId is set */
  disclosure: string;
  /** which albums get a link: new copies only make sense when the album is on vinyl */
  when: (a: Album) => boolean;
  label: (a: Album) => string;
  url: (a: Album, affiliateId: string) => string;
}
const query = (a: Album) => `${a.artistLine === 'Various' ? '' : a.artistLine + ' '}${a.title} vinyl`.trim();

export const RETAILERS: Retailer[] = [
  {
    id: 'amazon', name: 'Amazon', affiliateId: env('AMAZON_TAG'),
    disclosure: 'As an Amazon Associate we earn from qualifying purchases.',
    when: (a) => a.status !== 'no',
    label: () => 'Amazon',
    url: (a, tag) => `https://www.amazon.com/s?${new URLSearchParams({ k: query(a), i: 'popular', ...(tag ? { tag } : {}) })}`,
  },
  {
    // eBay Partner Network: good for used and out-of-print pressings
    id: 'ebay', name: 'eBay', affiliateId: env('EBAY_CAMPAIGN_ID'),
    disclosure: 'We may earn a commission from eBay purchases made through our links.',
    when: (a) => a.status === 'yes',
    label: (a) => (a.recent ? 'eBay' : 'eBay (used)'),
    url: (a, campid) => `https://www.ebay.com/sch/i.html?${new URLSearchParams({ _nkw: query(a), _sacat: '176985',
      ...(campid ? { mkcid: '1', mkrid: '711-53200-19255-0', siteid: '0', campid, toolid: '10001', mkevt: '1' } : {}) })}`,
  },
];

/**
 * Apple Music page for albums whose artwork comes from Apple (Apple's artwork guidelines ask for a link
 * back). APPLE_AFFILIATE_TOKEN (Apple Services Performance Partners) turns it into an affiliate link.
 */
export function appleMusicUrl(a: Album): string | null {
  if (!a.appleUrl) return null;
  const token = env('APPLE_AFFILIATE_TOKEN');
  return token ? `${a.appleUrl}?at=${encodeURIComponent(token)}` : a.appleUrl;
}

export interface BuyLink { retailer: Retailer; label: string; url: string; rel: string }
export function buyLinks(a: Album): BuyLink[] {
  return RETAILERS.filter((r) => r.when(a)).map((r) => ({
    retailer: r, label: r.label(a), url: r.url(a, r.affiliateId),
    rel: r.affiliateId ? 'sponsored nofollow noopener' : 'nofollow noopener',
  }));
}
export const activeAffiliates = (): { id: string; name: string; disclosure: string }[] => [
  ...RETAILERS.filter((r) => r.affiliateId),
  ...(env('APPLE_AFFILIATE_TOKEN') ? [{ id: 'apple', name: 'Apple Music', disclosure: 'Apple Music links are affiliate links; we may earn a commission.' }] : []),
];
