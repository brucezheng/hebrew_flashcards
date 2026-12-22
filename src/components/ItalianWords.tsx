// The `italian-words` demo, for the Doubling Dagesh lesson: the Italian words
// *nono* "ninth" and *nonno* "grandfather", each with a button to hear it.

import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { ITALIAN_WORDS } from '../data/lessonSounds';
import type { DemoProps } from './demos';
import { SoundButton } from './SoundButton';

export function ItalianWords({ alt }: DemoProps) {
  return (
    <div className="italian-words" role="group" aria-label={alt}>
      {ITALIAN_WORDS.map(({ word, meaning, sound }) => (
        <div key={word} className="italian-word">
          <SoundButton sound={sound} label={`Play ${word}`} />
          <div>
            <span lang="it" className="italian-word-name">
              {word}
            </span>{' '}
            <span className="muted">"{meaning}"</span>
          </div>
        </div>
      ))}
      <Markdown copy={ui('italian-words.credit')} className="italian-words-credit" />
    </div>
  );
}
