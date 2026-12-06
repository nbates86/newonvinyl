import { db, weekLabel, currentWeek, longDate } from '../lib/data';
import { SITE_URL } from '../lib/site';
export function GET() {
  const { weeks, weekList, genres } = db();
  const cw = currentWeek();
  const recent = weekList.filter((w) => w <= cw).slice(-8).reverse();
  const upcoming = weekList.filter((w) => w > cw);
  const lines = [
    '# New On Vinyl',
    '',
    '> Weekly list of new vinyl record releases since September 2026: release dates, record labels, pressing variants (colour, edition, catalogue number, barcode) and tracklists. Data from Discogs, updated daily.',
    '',
    `Release weeks run Monday to Sunday. The current week starts ${longDate(cw)}.`,
    '',
    '## Release weeks',
    `- [This week: ${weekLabel(cw)}](${SITE_URL}/week/${cw}/): ${weeks.get(cw)?.length || 0} releases`,
    ...upcoming.map((w) => `- [Upcoming: ${weekLabel(w)}](${SITE_URL}/week/${w}/): ${weeks.get(w)!.length} releases`),
    ...recent.filter((w) => w !== cw).map((w) => `- [${weekLabel(w)}](${SITE_URL}/week/${w}/): ${weeks.get(w)!.length} releases`),
    `- [All weeks](${SITE_URL}/weeks/)`,
    '',
    '## Browse',
    `- [Artists A–Z](${SITE_URL}/artists/)`,
    `- [Record labels A–Z](${SITE_URL}/labels/)`,
    `- [Genres and styles](${SITE_URL}/genres/)`,
    ...[...genres.values()].sort((a, b) => b.albums.length - a.albums.length).slice(0, 15).map((g) => `- [New ${g.name} vinyl](${SITE_URL}/genre/${g.slug}/)`),
    '',
    '## Optional',
    `- [RSS feed](${SITE_URL}/rss.xml)`,
    `- [About and data sources](${SITE_URL}/about/)`,
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
