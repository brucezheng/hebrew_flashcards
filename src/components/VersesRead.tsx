// The end of a Reading Practice: Genesis 1 round, under its speed: the passage the
// verses are from, how much of it has been read, and the verses this round
// read, a row each. A row opens to the whole verse, its English and a speaker
// button that says it, each word lit as it's said along with its English (as
// the verse's own page does in the practice). Last, the verses the next round reads.

import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { sayVerse } from '../audio/verseTimes';
import { ui } from '../copy/content';
import { MAQAF, type Phrase, type PhraseVerse } from '../engine/phraseReading';
import type { PhrasePassage } from '../engine/types';
import { SpeakerIcon } from './Hebrew';

/** "Genesis 1:3" → 1:3, beside a verse under its passage's name. */
const shortRef = (ref: string) => ref.replace(/^.*\s/, '');

/** A verse as the text writes it: a maqaf keeps its two words together. */
function VerseHebrew({ verse, saying }: { verse: Phrase; saying?: number | null }) {
  return (
    <>
      {verse.words.map((w, i, all) => (
        <Fragment key={i}>
          <span className={saying === i ? 'saying' : undefined}>
            {w.item.word}
            {w.joined && MAQAF}
          </span>
          {!w.joined && i < all.length - 1 && ' '}
        </Fragment>
      ))}
    </>
  );
}

export function VersesRead({
  passage,
  verses,
  read,
  next,
  share,
  map,
}: {
  passage: PhrasePassage;
  /** The verses this round read, in the order of the text. */
  verses: PhraseVerse[];
  /** How many of the passage's verses have been read at least once. */
  read: number;
  /** The verses the next round reads, while it reads ones not read yet; none after that. */
  next: PhraseVerse[];
  /** How much has been read, in place of the percent. */
  share?: string;
  /** Under the bar, over the verses: the Bible reader shows its book here. */
  map?: ReactNode;
}) {
  useSpeaker();
  const [open, setOpen] = useState<string | null>(null);
  const [saying, setSaying] = useState<number | null>(null);
  // Leaving stops whatever is being said.
  useEffect(() => () => void speaker.stop(), []);

  const percent = Math.min(100, Math.round((100 * read) / passage.verses));
  const text = (key: Parameters<typeof ui>[0]) => ui(key).text.trim();
  const toggle = (ref: string) => {
    speaker.stop();
    setSaying(null);
    setOpen(open === ref ? null : ref);
  };
  /** The open verse, start to end, each word lit as it's said (sayVerse). A second press while it plays stops it. */
  const play = (verse: Phrase) => {
    if (saying !== null) return void speaker.stop();
    sayVerse(verse, setSaying);
  };

  return (
    <section className="verses-read" data-testid="verses-read" aria-label={passage.name}>
      <div className="verses-read-head">
        <h3>{passage.name}</h3>
        <span data-testid="verses-read-share">{share ?? text('phrases.done-share').replaceAll('{percent}', String(percent))}</span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${percent}%` }} />
      </div>
      {map}
      {verses.length > 0 && <p className="verse-next-label verses-read-label">{text('phrases.you-read')}</p>}
      <ul className="verses-read-rows">
        {verses.map(({ ref, verse }) => {
          const isOpen = open === ref;
          return (
            <li key={ref} className={isOpen ? 'open' : undefined} data-testid="verse-row" data-ref={ref}>
              <button type="button" className="verse-row-toggle" aria-expanded={isOpen} aria-label={ref} onClick={() => toggle(ref)}>
                <span className="verse-row-ref">{shortRef(ref)}</span>
                {/* Closed, the row is the start of the verse, cut off where the row ends. */}
                {!isOpen && (
                  <span className="he verse-row-he" lang="he" dir="rtl">
                    <VerseHebrew verse={verse} />
                  </span>
                )}
                <RowChevron />
              </button>
              {isOpen && (
                <div className="verse-row-body">
                  <p className="he phrase-verse-he" lang="he" dir="rtl">
                    <VerseHebrew verse={verse} saying={saying} />
                  </p>
                  <p className="phrase-verse-en" lang="en">
                    {verse.english.map((piece, i) => (
                      <Fragment key={i}>
                        {i > 0 && ' '}
                        <span className={saying !== null && piece.word === saying ? 'saying' : undefined}>{piece.text}</span>
                      </Fragment>
                    ))}
                  </p>
                  <button
                    type="button"
                    className="play-verse"
                    data-testid="verse-row-play"
                    aria-pressed={saying !== null}
                    disabled={!verse.words.some((w) => speaker.canPlay(w.item.word))}
                    onClick={() => play(verse)}
                  >
                    <SpeakerIcon />
                    {text('phrases.verse-play')}
                  </button>
                </div>
              )}
            </li>
          );
        })}
        {next.length > 0 && (
          <li className="verse-next" data-testid="verse-next" data-ref={next[0].ref}>
            <p className="verse-next-label">{text('phrases.next-up')}</p>
            {next.map(({ ref, verse }) => (
              <div key={ref} className="verse-next-row" data-testid="verse-next-row" data-ref={ref}>
                <span className="verse-row-ref">{shortRef(ref)}</span>
                <span className="he verse-row-he" lang="he" dir="rtl">
                  <VerseHebrew verse={verse} />
                </span>
                {/* Where a row above has its chevron, so the verses line up. */}
                <span className="verse-row-chevron" aria-hidden="true" />
              </div>
            ))}
          </li>
        )}
      </ul>
    </section>
  );
}

const RowChevron = () => (
  <svg className="verse-row-chevron" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
