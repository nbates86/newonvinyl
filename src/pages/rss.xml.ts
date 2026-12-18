import { db, longDate } from '../lib/data';
import { SITE_URL, SITE_NAME } from '../lib/site';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const items = db().feedAlbums.filter((a) => a.firstDate <= today).sort((a, b) => b.firstDate.localeCompare(a.firstDate)).slice(0, 100);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}/</link><description>New vinyl pressings of albums by well-known artists</description>
${items.map((a) => `<item><title>${esc(`${a.artistLine} – ${a.title}`)}</title><link>${SITE_URL}/album/${a.slug}/</link><guid>${SITE_URL}/album/${a.slug}/</guid><pubDate>${new Date(a.firstDate + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(`${a.firstTime ? 'First time on vinyl! ' : ''}Out on vinyl ${longDate(a.firstDate)}${a.labels[0] ? ` on ${a.labels[0].name}` : ''}.`)}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
