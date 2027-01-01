// What comes up from the foot of a section's page: the player, playing or paused,
// or a small pill in its place, and a verse's own sheet, for one that's tapped
// while nothing is playing. None of them covers the text with anything, so a verse can still be tapped.

import { Fragment, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Phrase } from '../../engine/phraseReading';
import { useMatches, usePinned } from '../usePinned';
import { ReaderFoot, say } from './parts';

/** A verse's English, the words for the Hebrew one being said lit. */
function English({ verse, saying = null }: { verse: Phrase; saying?: number | null }) {
  return verse.english.map((piece, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className={saying !== null && piece.word === saying ? 'saying' : undefined}>{piece.text}</span>
    </Fragment>
  ));
}

function Icon({ d, line = false }: { d: string; line?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={line ? 'line' : undefined}>
      <path d={d} />
    </svg>
  );
}
const PLAY = 'M7 4.5v15l12.5-7.5Z';
const PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z';

export const PlayIcon = () => <Icon d={PLAY} />;
export const StopIcon = () => <Icon d="M6 6h12v12H6z" />;

/** Pinned to the foot of the screen. `onHide`: what Escape does, and pulling it down by its handle if it has one. */
function Sheet({ label, handle = false, focus, onHide, children }: { label: string; handle?: boolean; /** Goes to it when this changes. */ focus: unknown; onHide: () => void; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  const [pulled, setPulled] = useState(0);
  const from = useRef<number | null>(null);
  usePinned(sheet);
  useEffect(() => {
    // Not from something still on the page, like the button that says Stop.
    const on = document.activeElement;
    if (!on || on === document.body || on.closest('.reader-text')) sheet.current?.focus({ preventScroll: true });
  }, [focus]);
  const hide = useRef(onHide);
  hide.current = onHide;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      e.stopPropagation(); // caught on the way down, before the app's Esc = up a page
      hide.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const pull = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      from.current = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => from.current !== null && setPulled(Math.max(0, e.clientY - from.current)),
    onPointerUp: () => {
      from.current = null;
      setPulled(0);
      if (pulled > 40) onHide();
    },
    onPointerCancel: () => {
      from.current = null;
      setPulled(0);
    },
  };
  return (
    <div
      ref={sheet}
      className="reader-sheet pinned"
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={pulled ? { transform: `translateY(${pulled}px)` } : undefined}
    >
      {handle && <div className="reader-sheet-handle" {...pull} />}
      {children}
    </div>
  );
}

/** What can be done with a verse, when nothing is playing. */
export function VerseSheet({
  verse,
  reads,
  canPlay,
  english,
  onEnglish,
  onPlay,
  onClose,
}: {
  verse: Phrase;
  /** How often it's been read, in words. */
  reads: string;
  canPlay: boolean;
  /** Whether its English is shown. */
  english: boolean;
  onEnglish: () => void;
  onPlay: (only: boolean) => void;
  onClose: () => void;
}) {
  return (
    <Sheet label={`${verse.ref} · ${reads}`} focus={verse} onHide={onClose}>
      <div className="reader-sheet-head" data-testid="reader-verse-sheet">
        <strong>{verse.ref}</strong>
        <span className="muted small" data-testid="reader-verse-reads">
          {reads}
        </span>
        <button type="button" className="reader-icon quiet" aria-label={say('reader.close')} onClick={onClose}>
          <Icon line d="M6 6l12 12M18 6L6 18" />
        </button>
      </div>
      <button type="button" className="reader-sheet-row" disabled={!canPlay} data-testid="reader-play-here" onClick={() => onPlay(false)}>
        <PlayIcon />
        {say('reader.play-here')}
      </button>
      <button type="button" className="reader-sheet-row" disabled={!canPlay} data-testid="reader-play-verse" onClick={() => onPlay(true)}>
        <PlayIcon />
        {say('reader.play-verse')}
      </button>
      <button type="button" className="reader-sheet-row" aria-expanded={english} data-testid="reader-verse-english" onClick={onEnglish}>
        <Icon line d={TRANSLATE} />
        {say(english ? 'reader.hide-verse-english' : 'reader.show-verse-english')}
      </button>
      {english && (
        <p className="reader-sheet-english" lang="en">
          <English verse={verse} />
        </p>
      )}
    </Sheet>
  );
}

/** Room enough for the player to float over the page rather than stand on its foot (reader.css). */
const FLOATS = '(min-width: 761px) and (min-height: 501px)';

const TRANSLATE = 'M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6';

/** While verses play, and once they're paused or over: the English of the one it's on, and what can be done about it. */
export function Player({
  verse,
  place,
  word,
  playing,
  caption,
  onCaption,
  onBack,
  onOn,
  onToggle,
  onHide,
}: {
  verse: Phrase;
  /** Its chapter and verse. */
  place: string;
  /** Which of its words is being said, or it's paused on. */
  word: number | null;
  playing: boolean;
  caption: boolean;
  onCaption: () => void;
  /** To the verse before it, and the one after; nothing at either end. */
  onBack?: () => void;
  onOn?: () => void;
  /** Pauses it, or plays it again. */
  onToggle: () => void;
  onHide: () => void;
}) {
  const floats = useMatches(FLOATS);
  return (
    <Sheet label={say(playing ? 'reader.playing' : 'reader.paused', { ref: verse.ref })} handle focus={null} onHide={onHide}>
      {caption && (
        <p className="reader-caption" lang="en" data-testid="reader-caption">
          <English verse={verse} saying={word} />
        </p>
      )}
      <div className="reader-player" data-testid="reader-player">
        <button type="button" className="reader-icon" aria-label={say('reader.verse-back')} disabled={!onBack} onClick={onBack}>
          <Icon d="M6 5h2v14H6zM20 5v14l-10-7z" />
        </button>
        <button type="button" className="reader-icon big" aria-label={say(playing ? 'reader.pause' : 'reader.play')} data-testid="reader-toggle" onClick={onToggle}>
          <Icon d={playing ? PAUSE : PLAY} />
        </button>
        <button type="button" className="reader-icon" aria-label={say('reader.verse-on')} disabled={!onOn} onClick={onOn}>
          <Icon d="M16 5h2v14h-2zM4 5l10 7-10 7z" />
        </button>
        <span className="reader-player-where">
          <strong>{say(playing ? 'reader.playing' : 'reader.paused', { ref: floats ? verse.ref : place })}</strong>
          <span>{say(floats ? (playing ? 'reader.jump-hint-click' : 'reader.tap-hint-click') : playing ? 'reader.jump-hint' : 'reader.tap-hint')}</span>
        </span>
        <button type="button" className="reader-icon toggle" aria-label={say('reader.caption')} aria-pressed={caption} data-testid="reader-caption-toggle" onClick={onCaption}>
          <Icon line d={TRANSLATE} />
        </button>
        <button type="button" className="reader-icon quiet" aria-label={say('reader.hide-player')} data-testid="reader-hide-player" onClick={onHide}>
          <Icon line d="M6 9l6 6 6-6" />
        </button>
      </div>
    </Sheet>
  );
}

/** In the player's place while it's hidden. */
export function PlayerPill({ place, playing, onShow }: { place: string; playing: boolean; onShow: () => void }) {
  const pill = useRef<HTMLButtonElement>(null);
  // The button that hid the player went with it, and took the focus along.
  useEffect(() => {
    if (document.activeElement === document.body) pill.current?.focus({ preventScroll: true });
  }, []);
  return (
    <ReaderFoot clear>
      <button ref={pill} type="button" className="reader-pill" title={say('reader.show-player')} data-testid="reader-show-player" onClick={onShow}>
        <Icon d="M5 10h3v9H5zM10.5 5h3v14h-3zM16 12h3v7h-3z" />
        {say(playing ? 'reader.playing' : 'reader.paused', { ref: place })}
        <Icon line d="M6 15l6-6 6 6" />
      </button>
    </ReaderFoot>
  );
}
