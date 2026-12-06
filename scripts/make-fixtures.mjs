// Writes fake releases for local testing only: DATA_DIR=/tmp/nov-fixtures npm run build
import fs from 'node:fs';
const dir = process.argv[2] || '/tmp/nov-fixtures';
fs.mkdirSync(dir, { recursive: true });
const genres = [['Rock', 'Indie Rock'], ['Electronic', 'House'], ['Jazz', 'Hard Bop'], ['Hip Hop', 'Boom Bap'], ['Pop', 'Synth-pop']];
const out = [];
let id = 1000;
const start = new Date('2026-09-04T00:00:00Z');
for (let w = 0; w < 18; w++) for (let i = 0; i < 6; i++) {
  const d = new Date(start); d.setUTCDate(d.getUTCDate() + w * 7 + (i % 3 === 0 ? 0 : i % 2 ? 1 : -2));
  const [g, s] = genres[(w + i) % genres.length];
  const master = i === 0 ? 9000 + w : null;
  const variants = master ? 3 : 1;
  for (let v = 0; v < variants; v++) out.push({
    id: id++, masterId: master, title: `Album ${w}-${i}`,
    artists: [{ id: 500 + ((w * 6 + i) % 40), name: `Artist ${(w * 6 + i) % 40}`, join: '' }],
    labels: [{ id: 700 + (i % 7), name: `Label ${i % 7} Records`, catno: `LBL${id}` }],
    released: d.toISOString().slice(0, 10), country: 'US', genres: [g], styles: [s],
    formats: [{ name: 'Vinyl', qty: v === 2 ? '2' : '1', descriptions: ['LP', 'Album', v === 1 ? 'Limited Edition' : 'Reissue'], text: v === 1 ? 'Red Translucent' : '' }],
    barcodes: [`0000000${id}`], tracklist: [{ p: 'A1', t: 'Song One', d: '3:21' }, { p: 'B1', t: 'Song Two', d: '' }],
    notes: '', uri: `https://www.discogs.com/release/${id}`, cover: null, coverChecked: true,
  });
}
fs.writeFileSync(`${dir}/fixtures.json`, JSON.stringify(out));
console.log(`wrote ${out.length} fixture releases to ${dir}`);
