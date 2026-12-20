// Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver, Yep) that pages changed,
// so they recrawl within hours instead of weeks. ChatGPT search and Copilot draw on Bing's index.
//
// Usage: npm run build && npm run indexnow
// Reads the URLs from dist/sitemap-*.xml, waits until the live site serves every one of them
// (Cloudflare deploys a minute or two after a push), then submits them in one request.
import { readFileSync, readdirSync } from 'node:fs';

const SITE = (process.env.SITE_URL || 'https://newonvinyl.com').replace(/\/$/, '');
const KEY = '25a9b3e518b5a02acbd7e909b43c8a62'; // public by design: served at /<key>.txt
const WAIT_MINUTES = Number(process.env.INDEXNOW_WAIT_MINUTES ?? 15);

const urls = readdirSync('dist')
  .filter((f) => /^sitemap-\d+\.xml$/.test(f))
  .flatMap((f) => [...readFileSync(`dist/${f}`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
if (!urls.length) throw new Error('No URLs found in dist/sitemap-*.xml. Run npm run build first.');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function live() {
  try {
    const key = await fetch(`${SITE}/${KEY}.txt`).then((r) => (r.ok ? r.text() : ''));
    if (key.trim() !== KEY) return false;
    const map = await fetch(`${SITE}/sitemap-0.xml`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
    return urls.every((u) => map.includes(`<loc>${u}</loc>`));
  } catch { return false; }
}

const deadline = Date.now() + WAIT_MINUTES * 60_000;
while (!(await live())) {
  if (Date.now() > deadline) {
    console.log(`The live site doesn't serve the key file or every sitemap URL after ${WAIT_MINUTES} min. Not submitting.`);
    process.exit(0);
  }
  console.log('Waiting for the deploy…');
  await sleep(30_000);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: HTTP ${res.status} for ${urls.length} URLs`);
if (res.status >= 400) { console.log(await res.text()); process.exit(1); }
