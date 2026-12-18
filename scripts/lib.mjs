// Shared helpers for the import scripts: rate-limited Discogs and MusicBrainz clients, JSON storage.
import fs from 'node:fs/promises';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const DATA = path.join(ROOT, 'data');
export const UA = 'NewOnVinyl/1.0 (+https://newonvinyl.com/about/)';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

// ---------- Discogs client with rate limiting (60 requests a minute with a token) ----------
let remaining = 60;
export let discogsCalls = 0;
export async function discogs(url, attempt = 0) {
  const TOKEN = process.env.DISCOGS_TOKEN;
  if (remaining <= 3) await sleep(15_000);
  else await sleep(1050); // ~57 req/min
  let res;
  try {
    discogsCalls++;
    res = await fetch(url, { headers: { Authorization: `Discogs token=${TOKEN}`, 'User-Agent': UA } });
  } catch (e) { // network hiccup: back off and retry
    if (attempt >= 5) { console.log(`Discogs network error, giving up on ${url}: ${e.message}`); return null; }
    await sleep(10_000 * (attempt + 1));
    return discogs(url, attempt + 1);
  }
  remaining = +(res.headers.get('x-discogs-ratelimit-remaining') ?? remaining);
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 5) throw new Error(`Discogs ${res.status} for ${url}`);
    await sleep(30_000 * (attempt + 1));
    return discogs(url, attempt + 1);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Discogs ${res.status} for ${url}: ${await res.text()}`);
  return res.json();
}

// ---------- MusicBrainz (1 req/s) and Cover Art Archive ----------
/** Spaces calls at least `gap` ms apart, also when several run at once. */
export function limiter(gap) {
  let next = 0;
  const wait = async () => { const now = Date.now(); const t = Math.max(now, next); next = t + gap; if (t > now) await sleep(t - now); };
  /** pause every caller for `ms` (e.g. after the service says it's busy) */
  wait.pause = (ms) => { next = Math.max(next, Date.now() + ms); };
  return wait;
}
const mbSlot = limiter(1100);
export const mbStats = { busy: 0, errors: 0 };
/** MusicBrainz JSON. Returns null when not found, undefined on a temporary failure (busy, network). */
export async function mb(url) {
  await mbSlot();
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (res.status === 503 || res.status === 429) { mbStats.busy++; mbSlot.pause(10_000); return undefined; }
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { mbStats.errors++; console.log(`MusicBrainz error: ${e.message}`); mbSlot.pause(10_000); return undefined; }
}
export async function caaHas(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } });
    return res.status >= 200 && res.status < 400;
  } catch { return false; }
}
export const luceneEsc = (t) => t.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
export const clean = (s = '') => s.replace(/\s\(\d+\)$/, '').trim(); // "Artist (2)" -> "Artist"
