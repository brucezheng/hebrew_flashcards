// A vocab word's card, the one way the prototype shows a word outside a question.
// It comes in two lengths, and both say how well the word is known (levelOf in
// store.ts), with a word and a meter that fills:
//   VocabCard      the long one: the word large, and everything about it
//   VocabCardRow   the short one, a row in a list (VocabCardList). Tapping it
//                  opens the rest of the long one under it.
// Every state of both is at /prototype/vocab/cards.

import { useId, useState, type ReactNode } from 'react';
import { He, PlayButton } from '../../components/Hebrew';
import { Markdown, RichText } from '../../copy/Markdown';
import { protoCopy } from './copy';
import { LEVELS, type Level } from './store';
import { GlossedVerse, TranslitLine, useTranslitShown } from './translit';
import { ELOHIM, verseText, type LearnedWord } from './words';

/** How well a word is known: its name, and a bar filled for each level past "new". */
export function LevelMeter({ level }: { level: Level }) {
  const filled = LEVELS.indexOf(level);
  return (
    <span className="vocab-level" data-level={level}>
      <span className="vocab-level-bars" aria-hidden="true">
        {LEVELS.slice(1).map((l, i) => (
          <span key={l} className={i < filled ? 'filled' : undefined} />
        ))}
      </span>
      {protoCopy('vocab', `level-${level}`).text.trim()}
    </span>
  );
}

/** What the long card has under the word: what kind of word it is, its verse, and a note on it if it has one. */
function Details({ word, note = true }: { word: LearnedWord; note?: boolean }) {
  return (
    <>
      <p className="vocab-facts">
        {word.facts.map((f) => (
          <span key={f} className="tag">
            {f}
          </span>
        ))}
      </p>
      <div className="card-back">
        <p className="vocab-verse-ref">
          {word.verse.reference} <PlayButton text={verseText(word.verse)} label={`Play ${word.verse.reference}`} />
        </p>
        <GlossedVerse verse={word.verse} mark={word.hebrew} />
        <RichText text={`"${word.verse.english}"`} className="vocab-verse-english" />
        {note && word === ELOHIM && <Markdown copy={protoCopy('elohim', 'Card note')} className="note" />}
      </div>
    </>
  );
}

const Also = ({ word }: { word: LearnedWord }) => (word.also ? <span className="muted vocab-card-also">also {word.also}</span> : null);

/** The long card. */
export function VocabCard({ word, level, note }: { word: LearnedWord; level: Level; note?: boolean }) {
  return (
    <div className="card vocab-card" data-testid="vocab-long-card">
      <LevelMeter level={level} />
      <div className="card-front">
        <He className="vocab-card-he">{word.hebrew}</He>
        <PlayButton text={word.hebrew} label={`Say ${word.translit}`} />
      </div>
      <TranslitLine text={word.translit} />
      <p className="vocab-card-meaning">{word.meaning}</p>
      <Also word={word} />
      <Details word={word} note={note} />
    </div>
  );
}

export const VocabCardList = ({ children, testId }: { children: ReactNode; testId?: string }) => (
  <ul className="vocab-words" data-testid={testId}>
    {children}
  </ul>
);

/** The short card. `aside`: a line under its level, like when it's back. */
export function VocabCardRow({ word, level, aside }: { word: LearnedWord; level: Level; aside?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const details = useId();
  const translit = useTranslitShown();
  return (
    <li data-word={word.id}>
      <button type="button" className="vocab-row" aria-expanded={open} aria-controls={details} onClick={() => setOpen(!open)}>
        <He className="vocab-words-he">{word.hebrew}</He>
        <span className="vocab-words-text">
          <strong>{word.meaning}</strong>
          {translit && <span className="translit">{word.translit}</span>}
        </span>
        <span className="vocab-row-level">
          <LevelMeter level={level} />
          {aside && <span className="vocab-words-due">{aside}</span>}
        </span>
        <svg className="vocab-row-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <PlayButton text={word.hebrew} label={`Say ${word.translit}`} />
      <div id={details} className="vocab-row-details" hidden={!open}>
        {open && (
          <>
            <Also word={word} />
            <Details word={word} />
          </>
        )}
      </div>
    </li>
  );
}
