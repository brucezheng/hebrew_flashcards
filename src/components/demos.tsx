// Animated demos that copy can put on a page: a paragraph that is only
// `![What it shows](demo:name)` is drawn as the demo of that name, with the alt
// text as its description for screen readers.

import type { ComponentType } from 'react';
import { SightReadingDemo } from './SightReadingDemo';

export const DEMOS: Record<string, ComponentType<{ alt: string }>> = {
  'sight-reading': SightReadingDemo,
};
