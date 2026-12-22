// Shared wording for how guides are titled and linked, so search engines and AI
// assistants see the same phrases people actually type.
import type { Guide } from './types';

export const slugify = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const faqId = (q: string) => 'q-' + slugify(q).slice(0, 60).replace(/-$/, '');

/** First sentence of the short answer: used as the meta description lead and in lists. */
export const firstSentence = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] || s).trim();

/** Longest title that fits in a Google result (about 65 characters), shown without the site name. */
export const guideTitle = (g: Guide) => {
  const base = `Best Pressing of ${g.album} on Vinyl`;
  return [`${base}: Original vs Reissues Compared`, `${base}: Original vs Reissues`, base].find((t) => t.length <= 65) || base;
};

export const guideDescription = (g: Guide) =>
  `Which ${g.album.includes(spoken(g.artist)) ? '' : spoken(g.artist) + ' '}${spoken(g.album)} vinyl should you buy? ${g.pressings.length} pressings compared, original vs reissues, with prices, runout codes and one clear pick.`;

/** The phrases people search for, used as Article keywords. */
export const guideKeywords = (g: Guide) => [
  `best pressing of ${g.album}`,
  `${g.album} best vinyl pressing`,
  `${g.album} vinyl original vs reissue`,
  `which ${spoken(g.album)} vinyl to buy`,
  `${g.album} first pressing how to tell`,
  `${g.album} matrix numbers`,
  `best ${g.artist} vinyl pressings`,
];

/** Album title or band name as people say it in a sentence: "Which Dark Side of the Moon vinyl…", not "Which The Dark Side…". */
export const spoken = (album: string) => album.replace(/^The /, '');
