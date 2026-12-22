// Buy links for the best pressing guides. Affiliate ids are optional build variables:
// without them the links still work, they just earn nothing.
import { AMAZON_TAG } from './site';

const EBAY_CAMPAIGN_ID: string = import.meta.env.EBAY_CAMPAIGN_ID || process.env.EBAY_CAMPAIGN_ID || '';

export type Shop = 'amazon' | 'ebay' | 'discogs' | 'acousticsounds' | 'musicdirect' | 'turntablelab';

export interface BuyLink {
  shop: Shop;
  /** Search words (amazon, ebay) or a full product url (the others). */
  query?: string;
  url?: string;
  note?: string;
}

export const SHOP_NAMES: Record<Shop, string> = {
  amazon: 'Amazon',
  ebay: 'eBay',
  discogs: 'Discogs',
  acousticsounds: 'Acoustic Sounds',
  musicdirect: 'Music Direct',
  turntablelab: 'Turntable Lab',
};

/** Shops where a link can earn a commission once its id is set. */
export const isAffiliate = (shop: Shop) => (shop === 'amazon' && !!AMAZON_TAG) || (shop === 'ebay' && !!EBAY_CAMPAIGN_ID);

export function buyUrl(link: BuyLink): string {
  if (link.url) return link.url;
  const q = link.query ?? '';
  if (link.shop === 'amazon') {
    const p = new URLSearchParams({ k: q, i: 'popular' });
    if (AMAZON_TAG) p.set('tag', AMAZON_TAG);
    return `https://www.amazon.com/s?${p}`;
  }
  if (link.shop === 'ebay') {
    const p = new URLSearchParams({ _nkw: q, _sacat: '176985' }); // Music > Vinyl Records
    if (EBAY_CAMPAIGN_ID) {
      p.set('mkcid', '1'); p.set('mkrid', '711-53200-19255-0'); p.set('siteid', '0');
      p.set('campid', EBAY_CAMPAIGN_ID); p.set('toolid', '10001'); p.set('mkevt', '1');
    }
    return `https://www.ebay.com/sch/i.html?${p}`;
  }
  if (link.shop === 'discogs') return `https://www.discogs.com/search/?${new URLSearchParams({ q, type: 'release', format_exact: 'Vinyl' })}`;
  // These shops have no search link, so a missing url would give readers a dead button. Fail the build instead.
  throw new Error(`Buy link for ${link.shop} needs a full product url (query: ${q || 'none'})`);
}
