import type { Album, Pressing } from './data';
import { artistSlug } from './data';
import { SITE_URL, SITE_NAME } from './site';

export const itemList = (name: string, albums: Album[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name,
  numberOfItems: albums.length,
  itemListElement: albums.slice(0, 200).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/album/${a.slug}/`, name: `${a.artistLine} – ${a.title}` })),
});

const pressingLd = (p: Pressing, a: Album) => {
  const feed = a.variants.find((v) => v.id === p.id);
  return {
    '@type': 'MusicRelease',
    name: a.title,
    musicReleaseFormat: 'https://schema.org/VinylFormat',
    ...(p.date ? { datePublished: p.date } : {}),
    ...(p.label ? { recordLabel: { '@type': 'Organization', name: p.label }, ...(p.catno ? { catalogNumber: p.catno } : {}) } : {}),
    ...(feed?.barcodes[0] ? { gtin: feed.barcodes[0] } : {}),
    description: p.format,
    sameAs: p.uri,
  };
};

export const albumLd = (a: Album) => ({
  '@context': 'https://schema.org', '@type': 'MusicAlbum',
  name: a.title,
  url: `${SITE_URL}/album/${a.slug}/`,
  ...(a.cover ? { image: a.cover } : {}),
  byArtist: a.artists.filter((x) => x.name !== 'Various').map((x) => ({ '@type': 'MusicGroup', name: x.name, url: `${SITE_URL}/artist/${artistSlug(x)}/` })),
  ...(a.genres.length ? { genre: [...a.genres, ...a.styles] } : {}),
  ...(a.year ? { datePublished: String(a.year) } : a.firstDate ? { datePublished: a.firstDate } : {}),
  numTracks: a.tracklist.length || undefined,
  track: a.tracklist.length ? { '@type': 'ItemList', numberOfItems: a.tracklist.length, itemListElement: a.tracklist.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'MusicRecording', name: t.t, ...(t.d ? { duration: toIsoDuration(t.d) } : {}) } })) } : undefined,
  ...(a.pressings.length ? { albumRelease: a.pressings.map((p) => pressingLd(p, a)) } : {}),
});

export const faqLd = (qa: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: qa.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })),
});

export const websiteLd = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/' });

function toIsoDuration(d: string) {
  const [m, s] = d.split(':').map(Number);
  return Number.isFinite(m) && Number.isFinite(s) ? `PT${m}M${s}S` : undefined;
}
