// The `italian-words` demo, for the Doubling Dagesh lesson: the Italian words
// *nono* "ninth" and *nonno* "grandfather", each with a button to hear it and a
// bar of how long each of its sounds lasts, to scale, with the *n* that's held
// for longer in one than the other in red.

import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { ITALIAN_WORDS } from '../data/lessonSounds';
import type { DemoProps } from './demos';
import { SoundButton } from './SoundButton';

export function ItalianWords({ alt }: DemoProps) {
  const longest = Math.max(...ITALIAN_WORDS.map((w) => w.sounds.reduce((total, s) => total + s.ms, 0)));
  return (
    <div className="italian-words" role="group" aria-label={alt}>
      {ITALIAN_WORDS.map(({ word, meaning, sound, sounds }) => (
        <div key={word} className="italian-word">
          <SoundButton sound={sound} label={`Play ${word}`} />
          <div className="italian-word-text">
            <span lang="it" className="italian-word-name">
              {sounds.map((s, i) => (
                <span key={i} className={i === 2 ? 'is-red' : undefined}>
                  {s.text}
                </span>
              ))}
            </span>{' '}
            <span className="muted">"{meaning}"</span>
          </div>
          <div className="italian-word-bar" aria-hidden="true">
            {sounds.map((s, i) => (
              <span key={i} className={i === 2 ? 'is-red' : undefined} style={{ width: `${(100 * s.ms) / longest}%` }}>
                {s.text}
              </span>
            ))}
          </div>
        </div>
      ))}
      <Markdown copy={ui('italian-words.credit')} className="italian-words-credit" />
    </div>
  );
}
