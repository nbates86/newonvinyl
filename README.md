# newonvinyl.com

**Is it on vinyl?** For albums by well-known artists: every official vinyl pressing, whether it's likely in print, what's coming to vinyl, and which albums have never been pressed. Plus a weekly feed of new vinyl releases (from September 2026). Astro static site, hosted on Cloudflare.

## How it works

1. **Daily import** – `.github/workflows/ingest.yml` runs `scripts/ingest.mjs` every day at 09:15 UTC.
   It searches Discogs for vinyl releases, fetches each new release for its exact date, looks up cover art on
   MusicBrainz / Cover Art Archive by barcode, and commits the results to `data/`.
   A big backlog is spread over several runs (see `data/pending.json` and `meta.json`).
   Then `scripts/discography.mjs` crawls artist discographies: well-known artists come from Wikidata (Discogs artist id,
   ranked by number of Wikipedia languages), one file per artist in `data/discography/`. Artists with new releases
   are crawled first, then the most famous, then anything older than 30 days.
   Alongside both, `scripts/covers.mjs` finds one verified cover per album (`data/covers.json`): Cover Art Archive via
   MusicBrainz's link to the Discogs master, then a MusicBrainz search, then Apple's iTunes Search API. A cover is only
   used when artist and title match. Run the workflow by hand with mode `quick` on any branch to fill covers and
   discographies there (e.g. for a PR preview).
2. **Deploy** – each commit to `main` triggers a Cloudflare build (`npm run build`, output `dist/`).
3. **Pages** – home ("Is it on vinyl?" search, first time on vinyl, coming soon, never on vinyl), `/album/<slug>/` (one answer page per album),
   `/artist/<slug>/` (every album with its vinyl status), `/first-time-on-vinyl/`, `/coming-to-vinyl/`, `/not-on-vinyl/`, `/week/<monday>/`,
   `/artist/`, `/label/`, `/genre/`, `/style/`, A–Z indexes, `sitemap-index.xml`, `rss.xml`, `llms.txt`, schema.org JSON-LD.

## Settings

| Where | Name | Value |
|---|---|---|
| GitHub Actions secret | `DISCOGS_TOKEN` | Discogs personal access token |
| Cloudflare build variable | `AMAZON_TAG` | Amazon Associates tag (optional; turns on affiliate links and disclosures) |
| Cloudflare build variable | `EBAY_CAMPAIGN_ID` | eBay Partner Network campaign id (optional) |
| Cloudflare build variable | `APPLE_AFFILIATE_TOKEN` | Apple Services Performance Partners token for Apple Music links (optional) |
| Cloudflare build variable | `MAX_DISCOG_ALBUMS` | Cap on discography album pages (default 10000; Cloudflare free plan serves 20,000 files) |
| Cloudflare build variable | `NODE_VERSION` | `22` |

## Data rules

- Discogs catalog data is CC0. Discogs **images are not used** (Restricted Data under the Discogs API terms); covers come from the Cover Art Archive or Apple (pages with Apple artwork link to the album on Apple Music).
- Every release page links back to Discogs with "Data provided by Discogs", and the footer says the site isn't affiliated with Discogs.
- Buy links are all built in `src/lib/retailers.ts`; add a retailer there.
- Amazon: no prices or Amazon images are shown (those need the Creators API). Links use `rel="sponsored nofollow"`. With `AMAZON_TAG` set, the required Associates disclosure appears in the footer, on release pages and on `/disclosure/`.

## Local development

```sh
npm install
npm run fixtures -- /tmp/nov   # writes fake feed + discography data
DATA_ROOT=/tmp/nov npm run dev
DISCOGS_TOKEN=... MAX_DETAILS=50 npm run ingest   # real import, small
```
