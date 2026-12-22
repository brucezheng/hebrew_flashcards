// The `italian-words` demo, for the Doubling Dagesh lesson: the Italian words
// *nono* "ninth" and *nonno* "grandfather", each with a button to hear it. Under
// each is the word without its first *n*, so the *n* that's held for longer in one
// than the other is the only one to listen for: a button to hear it, and a bar of
// how long each of its sounds lasts, to scale, with that *n* in red.

import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { ITALIAN_WORDS, type ItalianWord } from '../data/lessonSounds';
import type { DemoProps } from './demos';
import { SoundButton } from './SoundButton';

const length = ({ sounds }: ItalianWord) => sounds.reduce((total, s) => total + s.ms, 0);
const LONGEST = Math.max(...ITALIAN_WORDS.map(length));

export function ItalianWords({ alt }: DemoProps) {
  return (
    <div className="italian-words" role="group" aria-label={alt}>
      {ITALIAN_WORDS.map((item) => {
        const { word, meaning, sound, rest, sounds } = item;
        return (
          <div key={word} className="italian-word">
            <SoundButton sound={sound} label={`Play ${word}`} />
            <div>
              <span lang="it" className="italian-word-name">
                {word}
              </span>{' '}
              <span className="muted">"{meaning}"</span>
            </div>
            <SoundButton sound={rest} label={`Play ${word} without its first n`} />
            <div className="italian-word-bar" aria-hidden="true">
              {sounds.map((s, i) => (
                <span key={i} className={s.text.startsWith('n') ? 'is-red' : undefined} style={{ width: `${(100 * s.ms) / LONGEST}%` }}>
                  {s.text}
                </span>
              ))}
            </div>
          </div>
        );
      })}
      <Markdown copy={ui('italian-words.credit')} className="italian-words-credit" />
    </div>
  );
}
