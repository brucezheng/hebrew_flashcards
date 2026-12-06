// Demos that copy can put on a page: a paragraph that is only
// `![What it shows](demo:name)` is drawn as the demo of that name, with the alt
// text as its description for screen readers. A numbered list written straight
// after it is the demo's steps, each item's HTML in order (the card tour shows
// them as its explanations); demos that don't take steps ignore them.

import type { ComponentType } from 'react';
import { LetterCardTour } from './LetterCardTour';
import { SightReadingDemo } from './SightReadingDemo';

export const DEMOS: Record<string, ComponentType<{ alt: string; steps: string[] }>> = {
  'sight-reading': SightReadingDemo,
  'letter-card': LetterCardTour,
};
