import { latestFirst } from '../guides';
import { guideTitle } from '../guides/seo';
import { SITE_URL, SITE_NAME } from '../lib/site';

// RSS 2.0 feed of every best-pressing guide, newest first. Linked from the page head and the footer.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (d: string) => new Date(d + 'T12:00:00Z').toUTCString();
const fmt = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function GET() {
  const newest = latestFirst.map((g) => (g.checked > g.published ? g.checked : g.published)).sort().at(-1) || '2026-09-01';
  const items = latestFirst.map((g) => {
    const url = `${SITE_URL}/best-pressing/${g.slug}/`;
    const html = `<p><img src="${esc(g.cover.url)}" alt="${esc(`${g.album} by ${g.artist}`)}" width="300" height="300"></p><p>${esc(g.answer)}</p><p>Last checked ${fmt(g.checked)}. <a href="${url}">Read the full guide</a>.</p>`;
    return `  <item>
    <title>${esc(guideTitle(g))}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    <pubDate>${rfc822(g.published)}</pubDate>
    <dc:creator>${esc(g.author.name)}</dc:creator>
    <category>${esc(g.artist)}</category>
    <description>${esc(g.answer)}</description>
    <content:encoded><![CDATA[${html.replace(/]]>/g, ']]&gt;')}]]></content:encoded>
    <media:thumbnail url="${esc(g.cover.url)}" />
  </item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>${SITE_NAME}: best pressing guides</title>
  <link>${SITE_URL}/</link>
  <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
  <description>Which pressing of a classic album to buy on vinyl, with the sources behind each pick.</description>
  <language>en-us</language>
  <lastBuildDate>${rfc822(newest)}</lastBuildDate>
  <ttl>720</ttl>
  <image><url>${SITE_URL}/images/logo.png</url><title>${SITE_NAME}: best pressing guides</title><link>${SITE_URL}/</link></image>
${items}
</channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
