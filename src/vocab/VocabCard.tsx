// A vocab word's card, the one way Vocab shows a word outside a question.
// It comes in four sizes, and each says how well the word is known (levelOf in
// store.ts) as a plant at that stage of growing, except a card that's given no level:
//   VocabCard        the whole card: the word large, then everything about it,
//                    like a lexicon entry
//          medium   the same without its verse
//   WordTile         a tile in a grid (WordGrid). Tapping it opens the whole
//                    card over the page.
// Every state of them is at /vocab/cards.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { He } from '../components/Hebrew';
import { Markdown } from '../copy/Markdown';
import { vocabCopy, vocabCopyIf } from './copy';
import type { Level } from './store';
import { GlossedVerse, SayPill, useTranslitShown } from './translit';
import { formsInVerse, type LearnedWord } from './words';

const vocab = (key: string) => vocabCopy('vocab', key).text.trim();

/** One of New's three seeds, in the middle of 0 0, with its thinner line down the middle. */
const seed = (place: string) => (
  <g transform={`${place} scale(0.64)`}>
    <path strokeWidth="2" d="M0-7.7C2.8-5.2 4.9-1.6 4.9 1.9C4.9 5.5 2.8 7.9 0 7.9S-4.9 5.5-4.9 1.9C-4.9-1.6-2.8-5.2 0-7.7Z" />
    <path strokeWidth="1.6" d="M0-1.8V3.6" />
  </g>
);

/**
 * How well a word is known, as a plant growing: three seeds (New), a sprout
 * (Learning), a young plant (Familiar), a tree (Known). The Vocab tab's own
 * icon is the sprout. Drawn like the app's other icons: lines, no fill. The
 * seeds' lines are a little thinner, as there are more of them close together.
 */
const PLANTS: Record<Level, ReactNode> = {
  new: (
    <>
      {seed('translate(12 7) rotate(8)')}
      {seed('translate(7.3 16.3) rotate(-22)')}
      {seed('translate(16.9 16.5) rotate(30)')}
    </>
  ),
  // In the middle of its square, as the taller plants are, so it lines up with the text beside it.
  learning: (
    <g transform="translate(0 -3.75)">
      <path d="M4 21h16M12 21v-6" />
      <path d="M12 15c0-3-2.5-4.5-5.5-4.5 0 3 2.5 4.5 5.5 4.5Z" />
      <path d="M12 15c0-3 2.5-4.5 5.5-4.5 0 3-2.5 4.5-5.5 4.5Z" />
    </g>
  ),
  familiar: (
    <>
      <path d="M4 21h16M12 21V7" />
      <path d="M12 16c0-2.5-2-4-5-4 0 2.5 2 4 5 4Z" />
      <path d="M12 13c0-2.5 2-4 5-4 0 2.5-2 4-5 4Z" />
      <path d="M12 7c0-2 1.5-3.5 3.5-3.5 0 2-1.5 3.5-3.5 3.5Z" />
    </>
  ),
  known: (
    <>
      <path d="M4 21h16M12 21v-6" />
      <path d="M12 15a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z" />
      <path d="M12 15l-2.5-2.5M12 13l2.5-2.5" />
    </>
  ),
};

/** A graduation cap: a word ready to learn, where a learned word's tile has its plant. Drawn like the plants. */
export const CapIcon = () => (
  <svg className="vocab-plant" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 4.5 1.8 9.5 12 14.5l10.2-5Z" />
    <path d="M6 11.6v4.6c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9v-4.6" />
    <path d="M22.2 9.5v6" />
  </svg>
);

export function LevelPlant({ level }: { level: Level }) {
  return (
    <svg className="vocab-plant" data-level={level} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PLANTS[level]}
    </svg>
  );
}

/** How well a word is known: the plant for its level (LevelPlant), and the level's name. `quiet` leaves the name to screen readers. */
export function LevelMeter({ level, quiet = false }: { level: Level; quiet?: boolean }) {
  return (
    <span className="vocab-meter" data-level={level}>
      <LevelPlant level={level} />
      <span className={quiet ? 'visually-hidden' : 'vocab-meter-name'}>{vocab(`level-${level}`)}</span>
    </span>
  );
}

/** When a word is back (whenDue in store.ts), as its card says it: "Back tomorrow". */
const dueText = (when: string): string => (when === 'now' ? vocab('ready-now') : vocab('back').replace('{when}', when));

/** How well the word is known, and when it's back, if it's coming back. Over the page, it stays at the top with the way to close the card. */
function CardStatus({ level, due, onClose }: { level: Level; due?: string; onClose?: () => void }) {
  return (
    <div className="vocab-card-status">
      <LevelMeter level={level} />
      {due && <span className="vocab-card-due">{dueText(due)}</span>}
      {onClose && (
        <button type="button" className="vocab-card-close" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      )}
    </div>
  );
}

/** An open book. */
const LessonIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2z" />
    <path d="M12 6.5v13" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** "Noun · about 2,600 times in the Hebrew Bible". */
function factsOf(word: LearnedWord): string {
  const facts = word.facts.join(' · ');
  return facts[0].toUpperCase() + facts.slice(1);
}

/** The word something ended with, as wide as the streak's card there: the word, what it means, and the button that says it. `level`: how well it's known, instead of its facts. */
export function WordRow({ word, level, testId }: { word: LearnedWord; level?: Level; testId?: string }) {
  return (
    <div className="vocab-word-row" data-testid={testId} data-word={word.id}>
      <He className="vocab-word-row-he">{word.hebrew}</He>
      <div className="vocab-word-row-means">
        <p className="vocab-card-meaning">{word.meaning}</p>
        {level ? <LevelMeter level={level} /> : <p className="vocab-card-facts">{factsOf(word)}</p>}
      </div>
      <SayPill word={word} />
    </div>
  );
}

interface CardProps {
  word: LearnedWord;
  /** How well it's known. Without it, as when it's just been collected, the card doesn't say. */
  level?: Level;
  /** When it's back (whenDue in store.ts), for a word that's learned. */
  due?: string;
  /** 'long' has everything, 'medium' all but the verse. */
  size?: 'long' | 'medium';
  /** Whether to show the note on the word, if it has one. */
  note?: boolean;
  /** Goes to the word's lesson: a button beside the one that says it, for a word that has one. */
  onLesson?: () => void;
  /** Closes the card, when it's open over the page: a button in its top corner. */
  onClose?: () => void;
}

export function VocabCard({ word, level, due, size = 'long', note = true, onLesson, onClose }: CardProps) {
  const cardNote = note ? vocabCopyIf(word.id, 'Card note') : undefined;
  return (
    <article className={`vocab-card ${size}`} data-testid={`vocab-${size}-card`}>
      {level && <CardStatus level={level} due={due} onClose={onClose} />}
      <div className="vocab-card-hero">
        <He className="vocab-card-he">{word.hebrew}</He>
        <div className="vocab-card-buttons">
          <SayPill word={word} />
          {onLesson && (
            <button type="button" className="vocab-say" onClick={onLesson}>
              <LessonIcon />
              {vocab('lesson')}
            </button>
          )}
        </div>
      </div>
      <div className="vocab-card-means">
        <p className="vocab-card-meaning">{word.meaning}</p>
        {word.also && <p className="vocab-card-also">also {word.also}</p>}
        <p className="vocab-card-facts">{factsOf(word)}</p>
      </div>
      {size === 'long' && (
        <div className="vocab-card-verse">
          <GlossedVerse verse={word.verse} marks={formsInVerse(word)} />
          {cardNote && (
            <div className="vocab-card-note">
              <h3>{vocab('good-to-know')}</h3>
              <Markdown copy={cardNote} />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** The whole card over the page, until it's closed: its button, Esc, or a click beside it. `children` gets what closes it. */
function CardDialog({ label, onClose, children }: { label: string; onClose: () => void; children: (close: () => void) => ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el || el.open) return;
    el.showModal();
    // Rather than its first button, which would open with a ring around it.
    el.focus();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="vocab-dialog"
      tabIndex={-1}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      {children(() => dialog.current?.close())}
    </dialog>
  );
}

export const WordGrid = ({ children, testId }: { children: ReactNode; testId?: string }) => (
  <ul className="vocab-tiles" data-testid={testId}>
    {children}
  </ul>
);

interface TileProps {
  word: LearnedWord;
  level: Level;
  /** When it's back (whenDue in store.ts), for the card it opens. The tile doesn't say. */
  due?: string;
  /**
   * Show what the word means, as after a review, when it's just been asked.
   * Without it, looking at the tile is a small try at remembering.
   */
  meaning?: boolean;
  /** Goes to the word's lesson, from the card it opens. */
  onLesson?: () => void;
}

export function WordTile({ word, level, due, meaning = false, onLesson }: TileProps) {
  const [open, setOpen] = useState(false);
  const translit = useTranslitShown();
  return (
    <li data-word={word.id}>
      <button type="button" className="vocab-tile" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="vocab-tile-top">
          <He className="vocab-tile-he">{word.hebrew}</He>
          <LevelMeter level={level} quiet />
        </span>
        {meaning && <strong className="vocab-tile-meaning">{word.meaning}</strong>}
        {translit && <span className="vocab-tile-translit">{word.translit}</span>}
      </button>
      {open && (
        <CardDialog label={word.hebrew} onClose={() => setOpen(false)}>
          {(close) => <VocabCard word={word} level={level} due={due} onLesson={onLesson} onClose={close} />}
        </CardDialog>
      )}
    </li>
  );
}
