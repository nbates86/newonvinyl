import { latestFirst } from '../guides';
import { SITE_URL, SITE_NAME } from '../lib/site';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function GET() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}/</link><description>Which pressing of a classic album to buy on vinyl</description>
${latestFirst.map((g) => `<item><title>${esc(`Best pressing of ${g.album} by ${g.artist}`)}</title><link>${SITE_URL}/best-pressing/${g.slug}/</link><guid>${SITE_URL}/best-pressing/${g.slug}/</guid><pubDate>${new Date(g.published + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(g.answer)}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
