// A vocab word's card, the one way the prototype shows a word outside a question.
// It comes in four sizes, and each says how well the word is known (levelOf in
// store.ts), on a chip with a color for each level:
//   VocabCard      long: the word large, and everything about it
//                  medium: the same without its verse
//   VocabCardMini  a small tile. Tapping it says the word, and in a grid of them
//                  (VocabCardGrid) opens its long card too.
//   VocabCardRow   a row in a list (VocabCardList). Tapping it opens the rest of
//                  the long one under it.
// Every state of each is at /prototype/vocab/cards.

import { Fragment, useId, useState, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { He, PlayButton, SpeakerIcon } from '../../components/Hebrew';
import { Markdown, RichText } from '../../copy/Markdown';
import { protoCopy } from './copy';
import type { Level } from './store';
import { GlossedVerse, TranslitLine, useTranslitShown } from './translit';
import { ELOHIM, type LearnedWord } from './words';

/** How well a word is known: the level's name, on its own color. */
export function LevelChip({ level }: { level: Level }) {
  return (
    <span className="vocab-level" data-level={level}>
      {protoCopy('vocab', `level-${level}`).text.trim()}
    </span>
  );
}

/** What kind of word it is, and anything else as short. */
const Facts = ({ word }: { word: LearnedWord }) => (
  <p className="vocab-facts">
    {word.facts.map((f) => (
      <span key={f} className="tag">
        {f}
      </span>
    ))}
  </p>
);

/** What the long card has under the word: its facts, its verse, and a note on it if it has one. */
function Details({ word, note = true }: { word: LearnedWord; note?: boolean }) {
  return (
    <>
      <Facts word={word} />
      <div className="card-back">
        <GlossedVerse verse={word.verse} mark={word.hebrew} />
        <RichText text={`"${word.verse.english}"`} className="vocab-verse-english" />
        {note && word === ELOHIM && <Markdown copy={protoCopy('elohim', 'Card note')} className="note" />}
      </div>
    </>
  );
}

const Also = ({ word }: { word: LearnedWord }) => (word.also ? <span className="muted vocab-card-also">also {word.also}</span> : null);

/** The long card, or the medium one, which stops before the verse. */
export function VocabCard({ word, level, size = 'long', note }: { word: LearnedWord; level: Level; size?: 'long' | 'medium'; note?: boolean }) {
  return (
    <div className="card vocab-card" data-size={size} data-testid={`vocab-${size}-card`}>
      <LevelChip level={level} />
      <div className="card-front">
        <He className="vocab-card-he">{word.hebrew}</He>
        <PlayButton text={word.hebrew} label={`Say ${word.translit}`} />
      </div>
      <TranslitLine text={word.translit} />
      <p className="vocab-card-meaning">{word.meaning}</p>
      <Also word={word} />
      {size === 'long' ? <Details word={word} note={note} /> : <Facts word={word} />}
    </div>
  );
}

/** The mini card: the word, what it means and its level. The whole tile is its play button. With `onToggle`, it opens something as well. */
export function VocabCardMini({ word, level, open, onToggle }: { word: LearnedWord; level: Level; open?: boolean; onToggle?: () => void }) {
  const playable = useSpeaker().canPlay(word.hebrew);
  return (
    <button
      type="button"
      className="vocab-mini"
      data-testid="vocab-mini-card"
      data-word={word.id}
      disabled={!playable && !onToggle}
      aria-expanded={onToggle && !!open}
      onClick={() => {
        if (!open && playable) speaker.speak(word.hebrew);
        onToggle?.();
      }}
    >
      <span className="vocab-mini-top">
        <LevelChip level={level} />
        <SpeakerIcon />
      </span>
      <He className="vocab-mini-he">{word.hebrew}</He>
      {useTranslitShown() && <span className="vocab-mini-translit">{word.translit}</span>}
      <strong>{word.meaning}</strong>
    </button>
  );
}

/** Mini cards side by side. Tapping one opens its long card right under its row, one at a time. */
export function VocabCardGrid({ cards, testId }: { cards: { word: LearnedWord; level: Level }[]; testId?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="vocab-minis" data-testid={testId}>
      {cards.map(({ word, level }) => (
        <Fragment key={word.id}>
          <VocabCardMini word={word} level={level} open={open === word.id} onToggle={() => setOpen(open === word.id ? null : word.id)} />
          {open === word.id && <VocabCard word={word} level={level} />}
        </Fragment>
      ))}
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
          <LevelChip level={level} />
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
