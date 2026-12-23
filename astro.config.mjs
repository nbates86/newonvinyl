import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { guides } from './src/guides/index.ts';
import { artistPages, artistUrl } from './src/artists/index.ts';
import { IDENTIFY_CHECKED } from './src/lib/marks.ts';

const checked = new Map(guides.map((g) => [`/best-pressing/${g.slug}/`, g.checked]));
for (const a of artistPages) checked.set(artistUrl(a.slug), a.checked);
checked.set('/identify-vinyl-pressing/', IDENTIFY_CHECKED);
const newest = guides.map((g) => g.checked).sort().at(-1);

export default defineConfig({
  site: process.env.SITE_URL || 'https://newonvinyl.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({
    filter: (page) => !page.includes('/404') && !page.includes('/report-a-mistake'),
    entryLimit: 10000,
    // Tell search engines when each guide was last checked.
    serialize(item) {
      const path = new URL(item.url).pathname;
      const date = checked.get(path) || (path === '/' || path === '/best-pressing/' ? newest : undefined);
      if (date) item.lastmod = new Date(date + 'T12:00:00Z').toISOString();
      return item;
    },
  })],
});
