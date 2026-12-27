// Demos that copy can put on a page: a paragraph that is only
// `![What it shows](demo:name)` is drawn as the demo of that name, with the alt
// text as its description for screen readers. `demo:name?key=value` passes the
// demo parameters, like the letters an alphabet chart puts in red. For a demo in
// DEMOS_WITH_STEPS (render.ts), a numbered list written straight after it is its
// steps, each item's HTML in order (the card tour shows them as its explanations).
// Demos ignore what they don't use.

import type { ComponentType } from 'react';
import { AbjadSteps } from './AbjadSteps';
import { AdonayElohimDemo } from './AdonayElohimDemo';
import { AlphabetFamily } from './AlphabetFamily';
import { DageshAlphabet } from './DageshAlphabet';
import { DageshLetter } from './DageshLetter';
import { DageshNotes } from './DageshNotes';
import { DivineNameDemo } from './DivineNameDemo';
import { DoubledLetterDemo, SwallowedLetterDemo } from './DoublingSteps';
import { ItalianWords } from './ItalianWords';
import { LetterSounds } from './LetterSounds';
import { LetterCardTour } from './LetterCardTour';
import { AlphabetChart } from './LetterChart';
import { LetterTrees } from './LetterTree';
import { PhoenicianChart } from './PhoenicianChart';
import { PhraseDemo } from './PhraseDemo';
import { RaName } from './RaName';
import { ScrollTour } from './ScrollTour';
import { ShinSinDemo } from './ShinSinDemo';
import { SightReadingDemo } from './SightReadingDemo';
import { SoundChanges } from './SoundChanges';
import { SplitDemo } from './SplitDemo';
import { SyllablesDemo } from './SyllableSplit';
import { VavDemo } from './VavDemo';
import { VowelChart, VowelGroups, VowelOnLetter } from './VowelMarks';

export interface DemoProps {
  alt: string;
  params: Record<string, string>;
  steps: string[];
}

export const DEMOS: Record<string, ComponentType<DemoProps>> = {
  'sight-reading': SightReadingDemo,
  'alphabet-chart': AlphabetChart,
  'phoenician-chart': PhoenicianChart,
  'alphabet-family': AlphabetFamily,
  'letter-trees': LetterTrees,
  'letter-card': LetterCardTour,
  'scroll-tour': ScrollTour,
  'abjad-steps': AbjadSteps,
  'ra-name': RaName,
  'shin-sin': ShinSinDemo,
  'dagesh-alphabet': DageshAlphabet,
  'dagesh-letter': DageshLetter,
  'sound-changes': SoundChanges,
  'letter-sounds': LetterSounds,
  vav: VavDemo,
  'vowel-chart': VowelChart,
  'vowel-on-letter': VowelOnLetter,
  'vowel-groups': VowelGroups,
  'divine-name': DivineNameDemo,
  'adonay-elohim': AdonayElohimDemo,
  syllables: SyllablesDemo,
  split: SplitDemo,
  'doubled-letter': DoubledLetterDemo,
  'swallowed-letter': SwallowedLetterDemo,
  'dagesh-notes': DageshNotes,
  'italian-words': ItalianWords,
  phrase: PhraseDemo,
};
