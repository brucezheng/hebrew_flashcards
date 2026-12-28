// The letters in an explanation (Question.tsx has the sheet they're in): the
// ones to look at again, a row each, and a letter read as its look-alike.

import type { ReactNode } from 'react';
import { findCopy } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { lookAlikeKey, shownReadings, type MixUp, type WordLetter } from '../engine/words';
import { He, PlayButton } from './Hebrew';
import { CompareTiles, TileFigure } from './Question';
import { isVariantMixUp, LetterRef, VariantNote } from './TranslitAnswer';
import { Translits } from './Translit';

/** Several letters (or vowel marks) to look at again: one list, a row each. */
export function LetterRows({ label = 'Letters to look at again', testId = 'letter-notes', children }: { label?: string; testId?: string; children: ReactNode }) {
  return (
    <ul className="letter-rows" aria-label={label} data-testid={testId}>
      {children}
    </ul>
  );
}

/**
 * One of them: the letter, its name, its transliterations and how it sounds,
 * and a button to hear it. `children`: anything more there is to say about it
 * (why it was missed), under all of that.
 */
export function LetterRow({
  glyph,
  name,
  readings,
  sound,
  audio,
  audioLabel = `Say ${typeof name === 'string' ? name : 'it'}`,
  id,
  children,
}: {
  /** The letter, drawn: a string is set as Hebrew. */
  glyph: ReactNode;
  name: ReactNode;
  /** Its transliterations, each on a chip. */
  readings?: string[];
  sound?: ReactNode;
  /** What the button plays; no button without it. */
  audio?: string | null;
  audioLabel?: string;
  /** The letter itself, for tests (`data-letter`). */
  id?: string;
  children?: ReactNode;
}) {
  return (
    <li className="letter-row" data-letter={id}>
      <span className="letter-row-glyph">{typeof glyph === 'string' ? <He>{glyph}</He> : glyph}</span>
      <div className="letter-row-body">
        <strong className="letter-row-name">{name}</strong>
        {(readings || sound) && (
          <span className="letter-row-sound">
            {readings && <Translits boxed readings={readings} />} {sound}
          </span>
        )}
      </div>
      {audio && <PlayButton text={audio} label={audioLabel} />}
      {children && <div className="letter-row-why">{children}</div>}
    </li>
  );
}

/** A LetterRow for a letter as Sight Reading knows it. */
export const WordLetterRow = ({ letter, children }: { letter: WordLetter; children?: ReactNode }) => (
  <LetterRow id={letter.letter} glyph={letter.letter} name={letter.name} readings={shownReadings(letter)} sound={letter.sound} audio={letter.hebrewName}>
    {children}
  </LetterRow>
);

/** How a letter in a comparison reads: `b` or `v`. */
const Reads = ({ letter }: { letter: WordLetter }) => <Translits readings={shownReadings(letter)} />;

/**
 * One letter read as its look-alike: which, the two side by side, and the hint
 * that tells them apart (src/content/look-alikes.md). `said`: the sentence over
 * them, if not "You read ד (Dalet d) as ר (Resh r)." `teach`: the letter has no
 * row of its own, so how it sounds is on its tile, with a button to hear it.
 */
export function LookAlikeNote({ mixUp, said, teach = false }: { mixUp: MixUp; said?: ReactNode; teach?: boolean }) {
  const { letter, readAs } = mixUp;
  const hint = findCopy('look-alikes.md', lookAlikeKey(letter.letter, readAs.letter));
  return (
    <div className="look-alike-note" data-testid="word-mixup">
      <div className="look-alike-said">
        {said ?? (
          <p>
            You read <LetterRef letter={letter} /> as <LetterRef letter={readAs} />.
          </p>
        )}
        {teach && letter.hebrewName && <PlayButton text={letter.hebrewName} label={`Say ${letter.name}`} />}
      </div>
      <CompareTiles
        right={<TileFigure glyph={<He>{letter.letter}</He>} name={letter.name} reads={<><Reads letter={letter} />{teach && letter.sound && <span className="compare-sound">{letter.sound}</span>}</>} />}
        yours={<TileFigure glyph={<He>{readAs.letter}</He>} name={readAs.name} reads={<Reads letter={readAs} />} />}
      />
      {isVariantMixUp(mixUp) && <VariantNote mixUp={mixUp} />}
      {hint && <Markdown copy={hint} className="look-alike-hint" />}
    </div>
  );
}
