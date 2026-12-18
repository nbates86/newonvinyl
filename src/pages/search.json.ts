import { db } from '../lib/data';
// Compact index for the homepage search box: albums [title, artist, slug, status, year] and artists [name, slug].
export function GET() {
  const { albums, artists } = db();
  const code = (a: (typeof albums)[number]) => (a.status === 'no' ? 'n' : a.status === 'coming' || a.comingDate ? 'c' : a.recent ? 'y' : 'o');
  const body = {
    a: [...albums].sort((x, y) => y.pop - x.pop || y.sitelinks - x.sitelinks).map((a) => [a.title, a.artistLine, a.slug, code(a), a.year || 0]),
    r: [...artists.values()].sort((x, y) => y.sitelinks - x.sitelinks).map((e) => [e.name, e.slug]),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
}
