import { latestFirst } from '../guides';
import { artistPages, artistUrl } from '../artists';
import { SITE_URL } from '../lib/site';
export function GET() {
  const lines = [
    '# New On Vinyl',
    '',
    '> Guides to the best vinyl pressing of classic albums. Each guide compares the original pressing, reissues and audiophile editions of one album, picks the best overall, the best budget copy and the best original to buy used, and cites a source for every claim. Written by Neil Bates.',
    '',
    '## Pressing guides',
    ...latestFirst.map((g) => `- [Best pressing of ${g.album} by ${g.artist}](${SITE_URL}/best-pressing/${g.slug}/): ${g.answer}`),
    '',
    '## Artists',
    ...artistPages.map((a) => `- [${a.link}](${SITE_URL}${artistUrl(a.slug)}): ${a.description}`),
    '',
    '## Identifying a pressing',
    `- [How to identify your vinyl pressing](${SITE_URL}/identify-vinyl-pressing/): where to look on the record and sleeve, and what runout marks such as RL, STERLING, TML and a circled U mean`,
    '',
    '## Method',
    `- [How we pick the best pressing](${SITE_URL}/best-pressing/how-we-pick/): sources, weights and confidence rules`,
    `- [About New On Vinyl](${SITE_URL}/about/)`,
    '',
    '## Optional',
    `- [All guides](${SITE_URL}/best-pressing/)`,
    `- [Full text of every guide](${SITE_URL}/llms-full.txt)`,
    `- [RSS feed](${SITE_URL}/rss.xml)`,
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
