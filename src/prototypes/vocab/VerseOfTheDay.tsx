// Day one's verse of the day (verseOfTheDay.ts), the first thing a learner does
// in the app, so it doubles as its intro. Full screen, and one thing at a time:
//
//   1. Nothing, then "Press → to start".
//   2. The verse's letters fade in, then its vowels over them.
//   3. A play button fades in. Playing says the verse, and each word's
//      transliteration and English fade in as it's said.
//   4. A beat after it ends, Next.
//   5. Next picks out the day's word, a little larger, and the button becomes
//      "Learn this word": its word lesson.
//
// → (or Enter) does whatever the button on screen does; S plays the verse.

import { Fragment, useEffect, useMemo, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { He, SpeakerIcon } from '../../components/Hebrew';
import { nfc, stripPoints } from '../../engine/hebrew';
import { englishOwners, MAQAF } from '../../engine/phraseReading';
import { protoCopy } from './copy';
import { useTranslitShown } from './translit';
import { dayVerse, sayLine, type DayVerse } from './verseOfTheDay';
import { wordById } from './words';

const copy = (key: string) => protoCopy('verse', key).text.trim();

/** Where the screen is, in order. */
const STEPS = ['blank', 'start', 'letters', 'vowels', 'play', 'next', 'word'] as const;
type Step = (typeof STEPS)[number];

/** How long each step that moves on by itself lasts, in ms: long enough to see each fade finish, short enough not to drag. */
const HOLD: Partial<Record<Step, number>> = { blank: 700, letters: 1400, vowels: 1300 };
/** The beat between the verse ending and Next. */
const BEAT_MS = 900;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function VerseOfTheDay({ day, onLearn, onClose }: { day: DayVerse; onLearn: () => void; onClose: () => void }) {
  useSpeaker();
  const { line, whole } = useMemo(() => dayVerse(day), [day]);
  const owners = useMemo(() => englishOwners(line), [line]);
  const word = wordById(day.word);
  const chosen = word ? line.words.findIndex((w) => nfc(w.item.word) === nfc(word.hebrew)) : -1;
  const translit = useTranslitShown();

  const [step, setStep] = useState<Step>('blank');
  const at = (s: Step) => STEPS.indexOf(step) >= STEPS.indexOf(s);
  /** The words whose transliteration and English have faded in. */
  const [heard, setHeard] = useState<ReadonlySet<number>>(() => new Set());
  /** The word being said, if any. */
  const [saying, setSaying] = useState<number | null>(null);
  const playing = saying !== null;
  const played = heard.size === line.words.length;

  // The steps that move on by themselves.
  useEffect(() => {
    const hold = HOLD[step];
    if (hold === undefined) return;
    const next = STEPS[STEPS.indexOf(step) + 1];
    const timer = window.setTimeout(() => setStep(next), reducedMotion() ? Math.min(hold, 300) : hold);
    return () => window.clearTimeout(timer);
  }, [step]);

  // A beat after the verse is first heard through, Next.
  useEffect(() => {
    if (step !== 'play' || playing || !played) return;
    const timer = window.setTimeout(() => setStep('next'), BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [step, playing, played]);

  const onWord = (i: number | null) => {
    setSaying(i);
    if (i !== null) setHeard((h) => (h.has(i) ? h : new Set(h).add(i)));
  };
  const play = () => {
    if (!at('play')) return;
    if (playing) return void speaker.stop();
    sayLine(line, whole, onWord);
  };
  /** A word on its own, once the verse can be played: said, and filled in. */
  const tap = (i: number) => {
    if (!at('play')) return;
    speaker.speakEach([line.words[i].item.word], (s) => onWord(s === null ? null : i));
  };
  /** What → does: whatever the main button on screen does. */
  const forward = () => {
    if (step === 'start') setStep('letters');
    else if (step === 'play') {
      if (!playing) play();
    } else if (step === 'next') setStep('word');
    else if (step === 'word') onLearn();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      // Enter on a focused button already presses it.
      if (e.key === 'Enter' && t instanceof HTMLButtonElement) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        forward();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        play();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const picked = at('word');
  const [before, after] = copy('start').split('→');
  return (
    <div className="votd" data-testid="votd" data-step={step}>
      <button type="button" className="votd-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>
        ×
      </button>
      {step === 'start' && (
        <button type="button" className="votd-start votd-fade" data-testid="votd-start" onClick={forward}>
          <span className="votd-start-keys">
            {before}
            <kbd>→</kbd>
            {after}
          </span>
          <span className="votd-start-touch">{copy('start-touch')}</span>
        </button>
      )}

      {at('letters') && (
        <div className="votd-stage">
          <p className="votd-ref votd-fade">{line.ref}</p>
          <ol className="votd-line" dir="rtl" data-testid="votd-line">
            {line.words.map((w, i) => {
              const written = w.item.word + (w.joined ? MAQAF : '');
              const state = picked ? (i === chosen ? 'chosen' : 'aside') : saying === i ? 'saying' : undefined;
              return (
                <li key={i} className="votd-word" data-state={state}>
                  <button type="button" className="votd-tap" onClick={() => tap(i)} tabIndex={at('play') ? 0 : -1} aria-label={at('vowels') ? written : stripPoints(written)}>
                    {/* The letters, then the same word with its vowels over them, so the vowels seem to fade in on their own. */}
                    <He className="votd-he">
                      <span className="votd-letters votd-fade">{stripPoints(written)}</span>
                      <span className="votd-pointed" data-shown={at('vowels') || undefined} aria-hidden="true">
                        {written}
                      </span>
                    </He>
                  </button>
                  {translit && (
                    <span className="votd-translit votd-reveal" dir="ltr" lang="en" data-testid="votd-translit" data-shown={heard.has(i) || undefined}>
                      {w.item.translit}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          {/* The English, in its own order, each piece fading in with the word it translates. */}
          <p className="votd-en" lang="en" data-testid="votd-en">
            {line.english.map((piece, i) => {
              const state = picked ? (owners[i] === chosen ? 'chosen' : 'aside') : saying !== null && owners[i] === saying ? 'saying' : undefined;
              return (
                <Fragment key={i}>
                  {i > 0 && ' '}
                  <span className="votd-reveal" data-state={state} data-shown={heard.has(owners[i]) || undefined}>
                    {piece.text}
                  </span>
                </Fragment>
              );
            })}
          </p>

          <div className="votd-actions">
            {at('play') && (
              <button type="button" className="play-verse votd-fade" data-testid="votd-play" aria-pressed={playing} onClick={play}>
                <SpeakerIcon />
                {copy(playing ? 'stop' : played ? 'again' : 'play')} {!played && !playing && <kbd>→</kbd>}
              </button>
            )}
            {at('next') && (
              <button type="button" className="primary votd-go votd-fade" data-testid={picked ? 'votd-learn' : 'votd-next'} onClick={forward}>
                {copy(picked ? 'learn' : 'next')} <kbd>→</kbd>
              </button>
            )}
          </div>
          <p className="votd-caption" data-shown={(picked && !!word) || undefined} data-testid="votd-word">
            {copy('word')}
          </p>
        </div>
      )}
    </div>
  );
}
