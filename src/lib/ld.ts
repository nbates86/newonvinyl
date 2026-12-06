import type { Album, Release } from './data';
import { variantLabel, artistSlug, labelSlug } from './data';
import { SITE_URL, SITE_NAME } from './site';

export const itemList = (name: string, albums: Album[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name,
  numberOfItems: albums.length,
  itemListElement: albums.slice(0, 200).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/release/${a.slug}/`, name: `${a.artistLine} – ${a.title}` })),
});

const releaseLd = (r: Release) => ({
  '@type': 'MusicRelease',
  name: r.title,
  musicReleaseFormat: 'https://schema.org/VinylFormat',
  datePublished: r.released,
  ...(r.labels[0] ? { recordLabel: { '@type': 'Organization', name: r.labels[0].name, url: `${SITE_URL}/label/${labelSlug(r.labels[0])}/` }, catalogNumber: r.labels[0].catno } : {}),
  ...(r.barcodes[0] ? { gtin: r.barcodes[0] } : {}),
  ...(r.country ? { releasedEvent: { '@type': 'PublicationEvent', startDate: r.released, location: { '@type': 'Place', name: r.country } } } : {}),
  description: variantLabel(r),
  sameAs: r.uri,
});

export const albumLd = (a: Album) => ({
  '@context': 'https://schema.org', '@type': 'MusicAlbum',
  name: a.title,
  url: `${SITE_URL}/release/${a.slug}/`,
  ...(a.cover ? { image: a.cover } : {}),
  byArtist: a.artists.filter((x) => x.name !== 'Various').map((x) => ({ '@type': 'MusicGroup', name: x.name, url: `${SITE_URL}/artist/${artistSlug(x)}/` })),
  genre: [...a.genres, ...a.styles],
  datePublished: a.firstDate,
  numTracks: a.tracklist.length || undefined,
  track: a.tracklist.length ? { '@type': 'ItemList', numberOfItems: a.tracklist.length, itemListElement: a.tracklist.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'MusicRecording', name: t.t, ...(t.d ? { duration: toIsoDuration(t.d) } : {}) } })) } : undefined,
  albumRelease: a.variants.map(releaseLd),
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
