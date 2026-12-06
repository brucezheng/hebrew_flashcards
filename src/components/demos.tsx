// Demos that copy can put on a page: a paragraph that is only
// `![What it shows](demo:name)` is drawn as the demo of that name, with the alt
// text as its description for screen readers. `demo:name?key=value` passes the
// demo parameters, like the letters an alphabet chart puts in red.

import type { ComponentType } from 'react';
import { AlphabetChart } from './LetterChart';
import { SightReadingDemo } from './SightReadingDemo';

export const DEMOS: Record<string, ComponentType<{ alt: string; params: Record<string, string> }>> = {
  'sight-reading': SightReadingDemo,
  'alphabet-chart': AlphabetChart,
};
