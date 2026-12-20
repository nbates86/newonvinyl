import { latestFirst } from '../guides';
import { SITE_URL } from '../lib/site';
import type { Guide } from '../guides/types';

// Every guide in plain text, for AI assistants that read llms-full.txt.
function guideText(g: Guide) {
  const byId = new Map(g.pressings.map((p) => [p.id, p]));
  const src = new Map(g.sources.map((s) => [s.id, s]));
  return [
    `## Best pressing of ${g.album} by ${g.artist} (${g.year})`,
    `URL: ${SITE_URL}/best-pressing/${g.slug}/`,
    `By ${g.author.name}. Last checked ${g.checked}.`,
    '',
    `Short answer: ${g.answer}`,
    '',
    '### Picks',
    ...g.picks.map((pk) => {
      const p = byId.get(pk.pressing)!;
      return `- ${pk.title}: ${pk.oneLine}. Price: ${p.price}. Confidence: ${pk.confidence}. ${pk.why.join(' ')}`;
    }),
    '',
    '### Every pressing',
    ...g.pressings.map((p) => `- ${p.name} (${p.year}, ${p.country}; ${p.label} ${p.catno}). Mastered by ${p.mastering}. Source: ${p.source}. Price: ${p.price}. Verdict: ${p.verdictText}. How to identify: ${p.identify.join('; ')}${p.runout ? `; runout: ${p.runout.join(' / ')}` : ''}.`),
    '',
    '### Questions',
    ...g.faq.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`]),
    '',
    '### Sources',
    ...g.sources.map((s) => `- ${s.title}, ${s.publisher}${s.date ? `, ${s.date}` : ''}: ${s.url}`),
  ].join('\n');
}

export function GET() {
  const body = [
    '# New On Vinyl: best vinyl pressing guides, full text',
    '',
    '> Each guide compares the pressings of one classic album and recommends which to buy. Every claim cites a source. Written by Neil Bates.',
  ].join('\n') + '\n\n' + latestFirst.map(guideText).join('\n\n');
  return new Response(body + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
