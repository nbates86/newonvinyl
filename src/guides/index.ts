import type { Guide } from './types';
import { rumours } from './rumours';
import { darkSide } from './dark-side-of-the-moon';
import { fallen } from './fallen';
import { thriller } from './thriller';
import { whiteAlbum } from './white-album';

export const guides: Guide[] = [rumours, darkSide, fallen, thriller, whiteAlbum];
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);

/** Newest first. Guides published the same day keep the order they were added in, newest first. */
export const latestFirst: Guide[] = guides
  .map((g, i) => ({ g, i }))
  .sort((a, b) => b.g.published.localeCompare(a.g.published) || b.i - a.i)
  .map((x) => x.g);
