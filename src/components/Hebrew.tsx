import type { ReactNode } from 'react';
import { useSpeaker } from '../audio/useSpeaker';
import { shownAs, type LessonItem } from '../engine/lessons';

export function He({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span lang="he" dir="rtl" className={`he ${className}`}>
      {children}
    </span>
  );
}

/** `form` (a letter with its vowel mark) with the vowel in red; `letter` is the same letter without the vowel. */
export function RedVowel({ form, letter, className = '' }: { form: string; letter: string; className?: string }) {
  return (
    <He className={className}>
      <span className="red-vowel" aria-hidden="true">
        <span className="red-vowel-form">{form}</span>
        <span className="red-vowel-letter">{letter}</span>
      </span>
      <span className="visually-hidden">{form}</span>
    </He>
  );
}

/**
 * A lesson's letter as itself, or its vowel mark on Alef with the mark in red
 * (אָ). `plain` leaves the mark black, for questions and their feedback, where
 * red means a wrong answer.
 */
export function ItemGlyph({ item, className = '', plain = false }: { item: Pick<LessonItem, 'id' | 'carrier'>; className?: string; plain?: boolean }) {
  if (item.carrier && plain) return <He className={`vowel-glyph ${className}`}>{shownAs(item)}</He>;
  return item.carrier ? <RedVowel form={shownAs(item)} letter={item.carrier} className={`vowel-glyph ${className}`} /> : <He className={className}>{item.id}</He>;
}

/** A Hebrew word you can click to hear. */
export function SpokenWord({ text, className = '' }: { text: string; className?: string }) {
  const speaker = useSpeaker();
  const playable = speaker.canPlay(text);
  return (
    <button
      type="button"
      lang="he"
      dir="rtl"
      className={`he spoken ${className}`}
      disabled={!playable}
      title={playable ? 'Play audio' : 'No Hebrew voice available'}
      onClick={() => speaker.speak(text)}
    >
      {text}
    </button>
  );
}

/** The loudspeaker on a play button. */
export const SpeakerIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    <path
      d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

/** Plays a text, or does `onPlay` instead, to play it in a way of its own. */
export function PlayButton({ text, label = 'Play audio', onPlay }: { text: string; label?: string; onPlay?: () => void }) {
  const speaker = useSpeaker();
  const playable = speaker.canPlay(text);
  return (
    <button
      type="button"
      className="play"
      disabled={!playable}
      aria-label={label}
      title={playable ? `${label} (S)` : 'No Hebrew voice available'}
      onClick={onPlay ?? (() => speaker.speak(text))}
    >
      <SpeakerIcon />
    </button>
  );
}
