// Artists with their own page at /artists/<slug>/. Only add one when it has at least three guides
// and advice that goes beyond them. Each page is its own file in src/pages/artists/.
export interface ArtistPage {
  slug: string; // same as Guide.artistSlug
  name: string;
  /** How the page is described where we link to it. */
  link: string;
  title: string;
  description: string;
  published: string; // YYYY-MM-DD
  checked: string;
}

export const artistPages: ArtistPage[] = [
  {
    slug: 'the-beatles',
    name: 'The Beatles',
    link: 'The best Beatles vinyl pressings',
    title: 'Best Beatles Vinyl Pressings: Which Copies to Buy',
    description: 'Which Beatles records should you buy on vinyl? Mono, stereo or remix for each album, which UK labels to look for, what US copies change, and what to skip.',
    published: '2026-12-23',
    checked: '2026-12-23',
  },
  {
    slug: 'pink-floyd',
    name: 'Pink Floyd',
    link: 'The best Pink Floyd vinyl pressings',
    title: 'Best Pink Floyd Vinyl Pressings: Which Copies to Buy',
    description: 'Which Pink Floyd vinyl should you buy? UK and US originals against the 2016 reissues, how to tell two editions with one barcode apart, and what to skip.',
    published: '2026-12-23',
    checked: '2026-12-23',
  },
  {
    slug: 'taylor-swift',
    name: 'Taylor Swift',
    link: 'The best Taylor Swift vinyl pressings',
    title: 'Best Taylor Swift Vinyl Pressings: Which to Buy',
    description: 'Which Taylor Swift vinyl should you buy? Original or Taylor’s Version, which colors are the same record at a higher price, and how to spot a bootleg.',
    published: '2026-12-23',
    checked: '2026-12-23',
  },
];

export const artistPage = (slug: string) => artistPages.find((a) => a.slug === slug);
export const artistUrl = (slug: string) => `/artists/${slug}/`;
