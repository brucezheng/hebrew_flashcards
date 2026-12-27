// The verse of the day on day one (verseOfTheDay.ts): a verse to listen to, a
// lot like a finished verse in Reading Practice: Genesis 1, but its
// transliteration and English aren't there yet. Each word's fill in as it's
// said, and stay. Once all of them have, the day's word is offered: its word lesson.

import { Fragment, useEffect, useMemo, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { He, PlayButton, SpeakerIcon } from '../../components/Hebrew';
import { Markdown } from '../../copy/Markdown';
import { englishOwners, MAQAF } from '../../engine/phraseReading';
import { protoCopy } from './copy';
import { useTranslitShown } from './translit';
import { dayVerse, sayLine, type DayVerse } from './verseOfTheDay';
import { wordById } from './words';

const copy = (key: string) => protoCopy('verse', key);

export function VerseOfTheDay({ day, learned, onLearn, onHome }: { day: DayVerse; learned: boolean; onLearn: () => void; onHome: () => void }) {
  useSpeaker();
  const { line, whole } = useMemo(() => dayVerse(day), [day]);
  const owners = useMemo(() => englishOwners(line), [line]);
  const word = wordById(day.word);
  const translit = useTranslitShown();
  /** The words whose transliteration and English have filled in. */
  const [heard, setHeard] = useState<ReadonlySet<number>>(() => new Set());
  /** The word being said, if any. */
  const [saying, setSaying] = useState<number | null>(null);
  const playing = saying !== null;
  const allHeard = heard.size === line.words.length;

  const onWord = (i: number | null) => {
    setSaying(i);
    if (i !== null) setHeard((h) => (h.has(i) ? h : new Set(h).add(i)));
  };
  const play = () => {
    if (playing) return void speaker.stop();
    sayLine(line, whole, onWord);
  };
  /** A word on its own: said, and filled in. */
  const tap = (i: number) => {
    speaker.speakEach([line.words[i].item.word], (step) => onWord(step === null ? null : i));
  };

  // S plays it, as on a finished verse.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 's' || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      e.preventDefault();
      play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const canPlay = line.words.some((w) => speaker.canPlay(w.item.word));
  return (
    <div className="lesson votd" data-testid="votd">
      <p className="lesson-kicker">Verse of the day · Day 1</p>
      <div className="card votd-card" data-heard={allHeard || undefined}>
        <p className="phrase-verse-ref">{line.ref}</p>
        <ol className="votd-line" dir="rtl" data-testid="votd-line">
          {line.words.map((w, i) => (
            <li key={i} className={`votd-word ${saying === i ? 'saying' : ''}`} data-heard={heard.has(i) || undefined}>
              <button type="button" className="votd-tap" onClick={() => tap(i)} aria-label={heard.has(i) ? `Say ${w.item.translit}` : 'Say this word'}>
                <He className="votd-he">
                  {w.item.word}
                  {w.joined && MAQAF}
                </He>
              </button>
              {translit && (
                <span className="votd-translit votd-blank" dir="ltr" lang="en" data-testid="votd-translit" data-heard={heard.has(i) || undefined}>
                  {w.item.translit}
                </span>
              )}
            </li>
          ))}
        </ol>
        {/* The English, in its own order, each piece filling in with the word it translates. */}
        <p className="phrase-verse-en votd-en" lang="en" data-testid="votd-en">
          {line.english.map((piece, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              <span className={`votd-blank ${saying !== null && owners[i] === saying ? 'saying' : ''}`} data-heard={heard.has(owners[i]) || undefined}>
                {piece.text}
              </span>
            </Fragment>
          ))}
        </p>
        <div className="phrase-verse-sound">
          <button type="button" className="play-verse" data-testid="votd-play" aria-pressed={playing} disabled={!canPlay} onClick={play}>
            <SpeakerIcon />
            {playing ? 'Stop' : heard.size === 0 ? 'Play the verse' : 'Play it again'} <kbd>S</kbd>
          </button>
        </div>
        <Markdown copy={copy(allHeard ? 'heard' : 'listen')} className="prose votd-note" />
      </div>

      {allHeard && word && (
        <div className="card votd-word-card" data-testid="votd-today">
          <p className="home-card-label">Today's word</p>
          <div className="votd-today">
            <He className="votd-today-he">{word.hebrew}</He>
            <PlayButton text={word.hebrew} label={`Say ${word.translit}`} />
          </div>
          {translit && <p className="vocab-card-translit">{word.translit}</p>}
          <p className="vocab-card-meaning">{word.meaning}</p>
          <Markdown copy={copy(learned ? 'word-learned' : 'word')} className="prose" />
          <div className="row lesson-nav">
            <button type="button" className="secondary" onClick={onHome}>
              {learned ? 'Your words' : 'Later'}
            </button>
            <button type="button" className="primary" data-testid="votd-learn" onClick={onLearn}>
              {learned ? 'Do the lesson again' : 'Learn this word'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
