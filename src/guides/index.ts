import type { Guide } from './types';
import { rumours } from './rumours';
import { darkSide } from './dark-side-of-the-moon';
import { fallen } from './fallen';

export const guides: Guide[] = [rumours, darkSide, fallen];
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
