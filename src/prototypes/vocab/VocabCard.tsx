// A vocab word's card, the one way the prototype shows a word outside a question.
// It comes in four sizes, and each says how well the word is known (levelOf in
// store.ts) on a meter of three steps:
//   VocabCard        the whole card: the word large, then everything about it,
//                    like a lexicon entry. With `flip` it starts on its front,
//                    the word alone, and a tap shows the rest: every look at
//                    it is a small try at remembering.
//          medium   the same without its verse
//          brief    only the word and what it means, at the end of its lesson
//   WordTile         a tile in a grid (WordGrid). Tapping it opens the whole
//                    card over the page.
// Every state of them is at /prototype/vocab/cards.

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { He } from '../../components/Hebrew';
import { Markdown } from '../../copy/Markdown';
import { protoCopy } from './copy';
import { LEVELS, type Level } from './store';
import { GlossedVerse, SayPill, useTranslitShown } from './translit';
import { ELOHIM, type LearnedWord } from './words';

const vocab = (key: string) => protoCopy('vocab', key).text.trim();

/** How well a word is known: a step of the meter for each level past new, and the level's name. `quiet` leaves the name to screen readers. */
export function LevelMeter({ level, quiet = false }: { level: Level; quiet?: boolean }) {
  const filled = LEVELS.indexOf(level);
  return (
    <span className="vocab-meter" data-level={level}>
      <span className="vocab-meter-steps" aria-hidden="true">
        {LEVELS.slice(1).map((l, i) => (
          <i key={l} className={i < filled ? 'on' : ''} />
        ))}
      </span>
      <span className={quiet ? 'visually-hidden' : 'vocab-meter-name'}>{vocab(`level-${level}`)}</span>
    </span>
  );
}

/** When a word is back (whenDue in store.ts), as a tile says it ("Tomorrow") or as a card does ("Back tomorrow"). */
export function dueText(when: string, form: 'tile' | 'card'): string {
  if (when === 'now') return vocab('ready-now');
  return form === 'card' ? vocab('back').replace('{when}', when) : when[0].toUpperCase() + when.slice(1);
}

/** How well the word is known, and when it's back, if it's coming back. */
function CardStatus({ level, due }: { level: Level; due?: string }) {
  return (
    <div className="vocab-card-status">
      <LevelMeter level={level} />
      {due && <span className="vocab-card-due">{dueText(due, 'card')}</span>}
    </div>
  );
}

const FlipIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    <path d="M3 21v-5h5" />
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

/** The verse in English, with the card's word in color, where the English has a word for it. */
function VerseEnglish({ word }: { word: LearnedWord }) {
  const said = word.verse.words.find((w) => w.hebrew === word.hebrew)?.meaning || word.meaning;
  const parts = word.verse.english.split(new RegExp(`\\b(${said.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i'));
  return (
    <p className="vocab-verse-english">
      "{parts.map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}"
    </p>
  );
}

interface CardProps {
  word: LearnedWord;
  level: Level;
  /** When it's back (whenDue in store.ts), for a word that's learned. */
  due?: string;
  /** Start on the front: the word alone, until a tap shows what it means. */
  flip?: boolean;
  /** 'long' has everything, 'medium' all but the verse, and 'brief' only the word and what it means. */
  size?: 'long' | 'medium' | 'brief';
  /** Whether to show the note on the word, if it has one. */
  note?: boolean;
  /** Goes to the word's lesson: a button at the card's foot, for a word that has one. */
  onLesson?: () => void;
}

export function VocabCard({ word, level, due, flip = false, size = 'long', note = true, onLesson }: CardProps) {
  const [open, setOpen] = useState(!flip);
  const entry = useId();
  const facts = word.facts.join(' · ');
  const brief = size === 'brief';
  return (
    <article className={`vocab-card ${size}`} data-testid={`vocab-${size}-card`}>
      {!brief && <CardStatus level={level} due={due} />}
      <div className="vocab-card-hero">
        <He className="vocab-card-he">{word.hebrew}</He>
        <SayPill word={word} />
      </div>
      {flip && (
        <button type="button" className="vocab-card-flip" aria-expanded={open} aria-controls={entry} onClick={() => setOpen(!open)}>
          <FlipIcon />
          {vocab(open ? 'hide-meaning' : 'show-meaning')}
        </button>
      )}
      <div id={entry} className="vocab-card-entry" hidden={!open}>
        {open && (
          <>
            <div className="vocab-card-means">
              <p className="vocab-card-meaning">{word.meaning}</p>
              {word.also && <p className="vocab-card-also">also {word.also}</p>}
              {!brief && <p className="vocab-card-facts">{facts[0].toUpperCase() + facts.slice(1)}</p>}
            </div>
            {size === 'long' && (
              <div className="vocab-card-verse">
                <GlossedVerse verse={word.verse} mark={word.hebrew} />
                <VerseEnglish word={word} />
                {note && word === ELOHIM && (
                  <div className="vocab-card-note">
                    <h3>{vocab('good-to-know')}</h3>
                    <Markdown copy={protoCopy('elohim', 'Card note')} />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {onLesson && (
        <button type="button" className="vocab-card-foot" onClick={onLesson}>
          {/* New is a word that's collected but not learned yet. */}
          {vocab(level === 'new' ? 'start-lesson' : 'see-lesson')}
        </button>
      )}
      {brief && <CardStatus level={level} due={due} />}
    </article>
  );
}

/** The whole card over the page, until it's closed: its button, Esc, or a click beside it. */
function CardDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="vocab-dialog"
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="vocab-dialog-box">
        <button type="button" className="vocab-dialog-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <CloseIcon />
        </button>
        {children}
      </div>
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
  /** When it's back (whenDue in store.ts). */
  due?: string;
  /**
   * Show what the word means, as after a review, when it's just been asked.
   * Without it the tile is the card's front, and so is the card it opens.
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
        <He className="vocab-tile-he">{word.hebrew}</He>
        {meaning && <strong className="vocab-tile-meaning">{word.meaning}</strong>}
        {translit && <span className="vocab-tile-translit">{word.translit}</span>}
        <span className="vocab-tile-foot">
          <LevelMeter level={level} quiet />
          {due && <span className={`vocab-tile-due ${due === 'now' ? 'ready' : ''}`}>{dueText(due, 'tile')}</span>}
        </span>
      </button>
      {open && (
        <CardDialog label={word.hebrew} onClose={() => setOpen(false)}>
          <VocabCard word={word} level={level} due={due} flip={!meaning} onLesson={onLesson} />
        </CardDialog>
      )}
    </li>
  );
}
