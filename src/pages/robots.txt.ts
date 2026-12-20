import { SITE_URL } from '../lib/site';

// Everyone may crawl everything. Search engines and AI assistants are named on purpose:
// we want the guides in Google, Bing and Apple search results, and quoted (with a link) by
// ChatGPT, Claude, Perplexity, Gemini and Copilot. If a crawler is missing here it is still
// allowed by the "*" group.
// Note: Cloudflare can add its own Disallow lines for AI bots in front of this file
// ("Manage robots.txt" / AI bot traffic in the Cloudflare dashboard). Keep those off.
const named = [
  // Search engines
  'Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot', 'YandexBot',
  // AI search and answer engines (they fetch pages to cite them)
  'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User',
  // AI model training (helps assistants know the site exists and what it covers)
  'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent',
];

export function GET() {
  const lines = [
    '# New On Vinyl: guides to the best vinyl pressing of classic albums.',
    `# A plain-text summary for AI assistants: ${SITE_URL}/llms.txt`,
    '',
    ...named.map((ua) => `User-agent: ${ua}`),
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
  ];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
