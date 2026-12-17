import { db, weekLabel, currentWeek, longDate, answer } from '../lib/data';
import { firstTimeList, comingList, neverList } from '../lib/lists';
import { SITE_URL } from '../lib/site';
export function GET() {
  const { weeks, artists } = db();
  const cw = currentWeek();
  const top = [...artists.values()].filter((e) => e.discography?.length).sort((a, b) => b.sitelinks - a.sitelinks).slice(0, 50);
  const lines = [
    '# New On Vinyl',
    '',
    '> Answers "is this album on vinyl?" for albums by well-known artists: every official vinyl pressing (from Discogs), first and latest pressing year, whether it is likely still in print, upcoming pressings with dates, and albums that have never been released on vinyl (with the date last checked). Updated daily.',
    '',
    'Each album page opens with a one-paragraph answer that can be quoted directly. "In print" is an estimate based on whether the album was pressed in the last three years.',
    '',
    '## Lists',
    `- [First time on vinyl](${SITE_URL}/first-time-on-vinyl/): ${firstTimeList().length} albums getting their first vinyl pressing`,
    `- [Coming to vinyl](${SITE_URL}/coming-to-vinyl/): ${comingList().length} upcoming pressings with dates`,
    `- [Not on vinyl](${SITE_URL}/not-on-vinyl/): ${neverList().length} well-known albums never released on vinyl`,
    `- [Artists A–Z](${SITE_URL}/artists/): every album by each artist, with vinyl status`,
    '',
    '## Artist discographies on vinyl',
    ...top.map((e) => `- [${e.name} on vinyl](${SITE_URL}/artist/${e.slug}/)`),
    '',
    '## Example answers',
    ...firstTimeList().slice(0, 5).map((a) => `- [${a.artistLine} – ${a.title}](${SITE_URL}/album/${a.slug}/): ${answer(a)}`),
    '',
    '## New vinyl releases by week',
    `- [This week: ${weekLabel(cw)}](${SITE_URL}/week/${cw}/): ${weeks.get(cw)?.length || 0} releases`,
    `- [All weeks](${SITE_URL}/weeks/) (release weeks run Monday to Sunday; the current week starts ${longDate(cw)})`,
    '',
    '## Optional',
    `- [RSS feed of new pressings](${SITE_URL}/rss.xml)`,
    `- [About and data sources](${SITE_URL}/about/)`,
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
