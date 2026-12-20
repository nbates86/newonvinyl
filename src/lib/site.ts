export const SITE_NAME = 'New On Vinyl';
export const SITE_URL = (import.meta.env.SITE_URL || 'https://newonvinyl.com').replace(/\/$/, '');
// Amazon Associates tag. Leave unset until the Associates account is approved; links still work without it.
export const AMAZON_TAG: string = import.meta.env.AMAZON_TAG || process.env.AMAZON_TAG || '';
export const START_DATE = '2026-09-01';
// Search console ownership tags (optional: DNS verification through Cloudflare works too). Set as Cloudflare build variables.
export const GOOGLE_SITE_VERIFICATION: string = import.meta.env.GOOGLE_SITE_VERIFICATION || process.env.GOOGLE_SITE_VERIFICATION || '';
export const BING_SITE_VERIFICATION: string = import.meta.env.BING_SITE_VERIFICATION || process.env.BING_SITE_VERIFICATION || '';
