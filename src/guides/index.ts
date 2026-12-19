import type { Guide } from './types';
import { rumours } from './rumours';

export const guides: Guide[] = [rumours];
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
