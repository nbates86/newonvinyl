# newonvinyl.com

Weekly new vinyl releases (from September 2026), built with Astro as a fully static site and hosted on Cloudflare.

## How it works

1. **Daily import** – `.github/workflows/ingest.yml` runs `scripts/ingest.mjs` every day at 09:15 UTC.
   It searches Discogs for vinyl releases, fetches each new release for its exact date, looks up cover art on
   MusicBrainz / Cover Art Archive by barcode, and commits the results to `data/`.
   A big backlog is spread over several runs (see `data/pending.json` and `meta.json`).
2. **Deploy** – each commit to `main` triggers a Cloudflare build (`npm run build`, output `dist/`).
3. **Pages** – home (this week), `/week/<monday>/`, `/release/<slug>/` (one page per album, all vinyl variants),
   `/artist/`, `/label/`, `/genre/`, `/style/`, A–Z indexes, `sitemap-index.xml`, `rss.xml`, `llms.txt`, schema.org JSON-LD.

## Settings

| Where | Name | Value |
|---|---|---|
| GitHub Actions secret | `DISCOGS_TOKEN` | Discogs personal access token |
| Cloudflare build variable | `AMAZON_TAG` | Amazon Associates tag (optional; turns on affiliate links and disclosures) |
| Cloudflare build variable | `NODE_VERSION` | `22` |
| Cloudflare Worker secret | `ADMIN_PASSWORD` | Password for the stats dashboard at `/admin/` |
| Cloudflare Worker secret | `STATS_SALT` | Optional: any long random text, used to scramble visitor codes (defaults to the admin password) |
| Cloudflare Worker secret | `CONTACT_EMAIL` | Address that readers' messages are emailed to (see below) |
| Cloudflare Worker variable | `CONTACT_FROM` | Optional sender address; defaults to `forms@newonvinyl.com` |

## Messages from readers

`/request-a-guide/`, `/report-a-mistake/` and the Collector reports box on each guide post to `/api/message` (`worker/messages.js`).
Each message is saved in the D1 database, listed at `/admin/inbox/`, and emailed to `CONTACT_EMAIL`. Collector reports appear on a guide only after "Approve and show" in the inbox.
The email needs Email Routing switched on for newonvinyl.com in Cloudflare and the `CONTACT_EMAIL` address verified there under Destination Addresses. Until then, messages are still saved in the inbox.

## Visitor stats

The site counts its own traffic, with no cookies and no third-party scripts:

- `public/stats.js` sends one anonymous beacon per page view to `/api/hit`, and one per click on an outside link (shop links carry `data-shop`, `data-pressing` and `data-spot`) to `/api/click`. It respects Do Not Track and Global Privacy Control.
- `worker/index.js` stores them in the D1 database `newonvinyl-stats` (binding `DB`, created by Wrangler on first deploy; the table is created on first use). No IP addresses are stored: visitors are a daily-salted hash, so different days can't be linked. Bots are skipped. Rows older than two years are pruned.
- `/admin/` is a password-protected dashboard (visitors, views, shop clicks, click rate, pages, referrers, campaigns, countries, devices, which buy links get clicked). Range: today, 7, 30, 90 days, 12 months.
- Local test: `npm run build && npx wrangler dev --var ADMIN_PASSWORD:test`, then open `http://127.0.0.1:8787/` (the script skips `localhost`).

## Data rules

- Discogs catalog data is CC0. Discogs **images are not used** (Restricted Data under the Discogs API terms); covers come from the Cover Art Archive.
- Every release page links back to Discogs with "Data provided by Discogs", and the footer says the site isn't affiliated with Discogs.
- Amazon: no prices or Amazon images are shown (those need the Creators API). Links use `rel="sponsored nofollow"`. With `AMAZON_TAG` set, the required Associates disclosure appears in the footer, on release pages and on `/disclosure/`.

## Local development

```sh
npm install
npm run fixtures            # writes fake data to /tmp/nov-fixtures
DATA_DIR=/tmp/nov-fixtures npm run dev
DISCOGS_TOKEN=... MAX_DETAILS=50 npm run ingest   # real import, small
```

## Search and AI indexing

- `sitemap-index.xml` (with a `lastmod` per guide), `robots.txt` (every crawler allowed, search and AI bots named), `llms.txt` and `llms-full.txt` for AI assistants, `rss.xml`.
- Every page carries one schema.org graph for the site, its publisher (New On Vinyl) and its author (Neil Bates), linked by `@id`; guides add `Article`, `MusicAlbum` and `FAQPage`.
- `.github/workflows/indexnow.yml` pings IndexNow (Bing, Yandex and others) after each push to `main`, once the live site serves the new pages. The key file is `public/25a9b3e518b5a02acbd7e909b43c8a62.txt`.
- Optional Cloudflare build variables `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` add the ownership meta tags, if you'd rather not verify by DNS.
- In Cloudflare, keep "Manage robots.txt" off and allow the AI Search and Agent crawlers, or Cloudflare will block the bots this site wants.
