// Writes fake data for local testing only:
//   node scripts/make-fixtures.mjs /tmp/nov && DATA_ROOT=/tmp/nov npm run build
import fs from 'node:fs';
const root = process.argv[2] || '/tmp/nov-fixtures';
for (const d of ['releases', 'discography']) fs.mkdirSync(`${root}/${d}`, { recursive: true });
const genres = [['Rock', 'Indie Rock'], ['Electronic', 'House'], ['Jazz', 'Hard Bop'], ['Hip Hop', 'Boom Bap'], ['Pop', 'Synth-pop']];
const iso = (d) => d.toISOString().slice(0, 10);
const now = new Date();
const out = [];
let id = 1000;
const start = new Date('2026-09-04T00:00:00Z');
// weekly feed: 6 releases a week until ~10 weeks from now; artist 500-539, masters 9000+
for (let w = 0; w < 26; w++) for (let i = 0; i < 6; i++) {
  const d = new Date(start); d.setUTCDate(d.getUTCDate() + w * 7 + (i % 3 === 0 ? 0 : i % 2 ? 1 : -2));
  const [g, s] = genres[(w + i) % genres.length];
  const master = i === 0 ? 9000 + w : null;
  const variants = master ? 3 : 1;
  for (let v = 0; v < variants; v++) out.push({
    id: id++, masterId: master, title: `Album ${w}-${i}`,
    artists: [{ id: 500 + ((w * 6 + i) % 40), name: `Artist ${(w * 6 + i) % 40}`, join: '' }],
    labels: [{ id: 700 + (i % 7), name: `Label ${i % 7} Records`, catno: `LBL${id}` }],
    released: iso(d), country: 'US', genres: [g], styles: [s],
    formats: [{ name: 'Vinyl', qty: v === 2 ? '2' : '1', descriptions: ['LP', 'Album', v === 1 ? 'Limited Edition' : 'Reissue'], text: v === 1 ? 'Red Translucent' : '' }],
    barcodes: [`0000000${id}`], tracklist: [{ p: 'A1', t: 'Song One', d: '3:21' }, { p: 'B1', t: 'Song Two', d: '' }],
    notes: '', uri: `https://www.discogs.com/release/${id}`, cover: null, coverChecked: true,
  });
}
fs.writeFileSync(`${root}/releases/fixtures.json`, JSON.stringify(out));
// discographies for 10 artists; each artist's first album master matches a feed master (first time on vinyl)
const scores = {};
for (let a = 0; a < 40; a++) scores[500 + a] = { s: a < 10 ? 80 - a : 12, at: '2026-12-01' };
for (let a = 0; a < 10; a++) {
  const albums = [];
  for (let k = 0; k < 8; k++) {
    const y = 1985 + a + k * 4;
    const kind = k === 7 ? 'compilation' : k === 6 ? 'ep' : 'album';
    const n = k % 4 === 3 ? 0 : k % 4 === 2 ? 2 : 14 + k;
    const p = n ? [[50000 + a * 100 + k * 3, k % 4 === 1 ? '2025' : '2012', 'UK', `Big Label`, `BL${k}`, 'LP, Album, RE'],
      [50001 + a * 100 + k * 3, String(y), 'US', 'Original Records', `OR${k}`, 'LP, Album']] : [];
    albums.push({ k: `m${8000 + a * 10 + k}`, t: `Classic Record ${a}-${k}`, y, kind, n, p, ...(n ? {} : { of: ['CD', 'File'] }), pop: 50000 - k * 1000 - a * 100, cv: null, cvAt: '2026-12-01' });
  }
  // the feed album for this artist (master 9000+w where w*6 % 40 == a) -> first time on vinyl
  const w = [...Array(26).keys()].find((w) => (w * 6) % 40 === a);
  if (w !== undefined) albums.push({ k: `m${9000 + w}`, t: `Album ${w}-0`, y: 1999, kind: 'album', n: 0, p: [], pop: 40000, cv: null, cvAt: '2026-12-01' });
  fs.writeFileSync(`${root}/discography/${500 + a}.json`, JSON.stringify({ id: 500 + a, name: `Artist ${a}`, checkedAt: '2026-12-15', albums }));
}
fs.writeFileSync(`${root}/artists.json`, JSON.stringify(scores));
// a couple of covers, one from each source (external test images; only for local layout checks)
fs.writeFileSync(`${root}/covers.json`, JSON.stringify({
  m9000: { u: 'https://is1-ssl.mzstatic.com/image/thumb/Music/v4/00/00/00/test/600x600bb.jpg', s: 'itunes', l: 'https://music.apple.com/us/album/test/1', at: '2026-12-18' },
  m8000: { u: 'https://coverartarchive.org/release-group/00000000-0000-0000-0000-000000000000/front-500', s: 'caa', at: '2026-12-18' },
}));
console.log(`wrote ${out.length} feed releases and 10 discographies to ${root}`);
