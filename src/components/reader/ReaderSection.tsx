// A section, opened: its title, all of its Hebrew with verse numbers, and, when
// it's ready to read in rounds, how far through it someone is, and buttons to
// read its next verses, hear it, and show its English a verse at a time. The
// numbers of the verses read this time through are blue, and the next round's
// first verse says so. Tapping a verse plays from there.

import { Fragment, useEffect, useRef, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { sayVerse } from '../../audio/verseTimes';
import { ui } from '../../copy/content';
import { Markdown, RichText } from '../../copy/Markdown';
import { isPrepared, nextRound, rangeRef, roundsLeft, roundVerses, sectionProgress, verseAt, type BibleBook, type BibleSection } from '../../engine/bibleReader';
import { MAQAF, type PhraseVerse } from '../../engine/phraseReading';
import { Link } from '../../router/router';
import { SpeakerIcon } from '../Hebrew';
import { bookRef, ReaderAlert, ReaderBar, ReaderFoot, say, sectionTitle, verseCount } from './parts';
import { useBookText } from './useBookText';
import type { Reader } from './useReader';

export function ReaderSection({
  book,
  section,
  slug,
  part,
  reader,
}: {
  book: BibleBook;
  section: BibleSection;
  slug: string;
  /** The part of the book it's in, from 1, when the book is in parts: the way back. */
  part?: number;
  reader: Reader;
}) {
  useSpeaker();
  const { verses: text, failed } = useBookText(book);
  const ready = isPrepared(book, section, reader.bank);
  const indices = Array.from({ length: section.length }, (_, i) => section.from + i);
  const verses = ready ? roundVerses(book, indices, reader.bank) : null;
  const [english, setEnglish] = useState(false);
  const { saying, playFrom, stop } = usePlay(verses ?? []);
  const reads = reader.readsOf(book);
  const progress = sectionProgress(section, reads);
  const next = nextRound(section, reads);
  /** Whether a verse has been read this time through; every time, once all of it has and it isn't in progress. */
  const isRead = (index: number) => reads[index] > (progress.through > 0 ? progress.reads : 0);
  const canPlay = !!verses?.every((v) => v.verse.words.some((w) => speaker.canPlay(w.item.word)));
  /** Play from a verse, or stop when it's the one playing. */
  const tapVerse = (i: number) => {
    // Dragging over the text to select it isn't a tap.
    if (!window.getSelection()?.isCollapsed) return;
    if (saying?.verse === i) stop();
    else playFrom(i);
  };
  return (
    <div className="reader reader-section" data-testid="reader-section" data-section={slug}>
      <ReaderBar back={part ? say('reader.part', { n: part }) : book.name} backTo={{ name: 'bible', book: book.id, part }} />
      <ReaderAlert copy="reader.new-section" />
      <h2 className="reader-title">{sectionTitle(section)}</h2>
      <p className="muted small reader-title-ref">
        {bookRef(book, section.from, section.length)} · {verseCount(section.length)}
      </p>
      {ready && <Progress section={section} reads={reads} />}
      {ready ? (
        <div className="reader-tools">
          <Link to={{ name: 'bible', book: book.id, section: slug, read: true }} className="reader-read-next" data-testid="reader-read">
            {say('reader.read-verses', { ref: rangeRef(book, next[0], next.length) })}
          </Link>
          <button type="button" className="play-verse" aria-pressed={saying !== null} disabled={!canPlay} data-testid="reader-play" onClick={() => (saying ? stop() : playFrom(0))}>
            <SpeakerIcon />
            {say(saying ? 'reader.stop' : 'reader.play')}
          </button>
          <button type="button" className="play-verse" aria-pressed={english} data-testid="reader-english" onClick={() => setEnglish(!english)}>
            {say(english ? 'reader.hide-english' : 'reader.show-english')}
          </button>
        </div>
      ) : (
        <div className="reader-soon" role="note" data-testid="reader-soon">
          <Markdown copy={ui('reader.coming-soon')} />
        </div>
      )}
      {canPlay && <p className="muted small reader-play-hint">{say('reader.play-hint')}</p>}
      {!text && !verses ? (
        <p className="muted" role="status">
          {say(failed ? 'reader.load-failed' : 'reader.loading')}
        </p>
      ) : (
        <div className={`reader-text${english ? ' with-english' : ''}`}>
          {indices.map((index, i) => {
            const said = saying?.verse === i ? saying.word : null;
            return (
              <Fragment key={index}>
                <span
                  className={canPlay ? 'he can-play' : 'he'}
                  lang="he"
                  dir="rtl"
                  data-verse={i}
                  // Its number is the button, for a keyboard or screen reader; a tap anywhere on the verse does the same.
                  onClick={canPlay ? () => tapVerse(i) : undefined}
                >
                  {progress.through > 0 && index === next[0] && (
                    <span className="reader-next-up" lang="en" dir="ltr" data-testid="reader-next-up">
                      {say('next.up')}
                    </span>
                  )}
                  {canPlay ? (
                    <button
                      type="button"
                      className={`reader-verse-number${isRead(index) ? ' read' : ''}`}
                      aria-label={say(saying?.verse === i ? 'reader.stop' : 'reader.play-from', { ref: rangeRef(book, index, 1) })}
                    >
                      {verseLabel(book, index, i === 0)}
                    </button>
                  ) : (
                    <span className={`reader-verse-number${ready && isRead(index) ? ' read' : ''}`}>{verseLabel(book, index, i === 0)}</span>
                  )}
                  {verses ? <VerseWords verse={verses[i]} saying={said} /> : text![index]}
                </span>{' '}
                {english && verses && (
                  <span className="reader-english" lang="en" dir="ltr">
                    {verses[i].verse.english.map((piece, k) => (
                      <Fragment key={k}>
                        {k > 0 && ' '}
                        <span className={said !== null && piece.word === said ? 'saying' : undefined}>{piece.text}</span>
                      </Fragment>
                    ))}
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
      )}
      {!ready && (
        <ReaderFoot>
          <Link to={{ name: 'bible', book: book.id, part }} up className="reader-go">
            {say('reader.back-to-map')}
          </Link>
        </ReaderFoot>
      )}
    </div>
  );
}

/** A verse's number in the text. Where a chapter starts, or the section does partway through one, the chapter's is with it. */
function verseLabel(book: BibleBook, index: number, first: boolean): string {
  const { chapter, verse } = verseAt(book, index);
  return verse === 1 || first ? `${chapter}:${verse}` : String(verse);
}

/** A verse as the text writes it: a maqaf keeps its two words together. */
function VerseWords({ verse, saying }: { verse: PhraseVerse; saying: number | null }) {
  const words = verse.verse.words;
  return words.map((w, i) => (
    <Fragment key={i}>
      <span className={saying === i ? 'saying' : undefined}>
        {w.item.word}
        {w.joined && MAQAF}
      </span>
      {!w.joined && i < words.length - 1 && ' '}
    </Fragment>
  ));
}

/** Plays the verses one after another from any of them, each word lit as it's said. */
function usePlay(verses: PhraseVerse[]) {
  const [saying, setSaying] = useState<{ verse: number; word: number } | null>(null);
  /** The run that's playing; another number, and the last one is over. */
  const run = useRef(0);
  const stop = () => {
    run.current++;
    speaker.stop();
    setSaying(null);
  };
  // Leaving stops whatever is being said.
  useEffect(() => () => void (run.current++, speaker.stop()), []);
  const sayFrom = (i: number, mine: number) => {
    if (i >= verses.length) return setSaying(null);
    document.querySelector(`.reader-text [data-verse="${i}"]`)?.scrollIntoView({ block: 'nearest' });
    setSaying({ verse: i, word: 0 });
    sayVerse(verses[i].verse, (word) => {
      if (run.current !== mine) return;
      if (word !== null) setSaying({ verse: i, word });
      else sayFrom(i + 1, mine);
    });
  };
  const playFrom = (i: number) => {
    stop();
    sayFrom(i, run.current);
  };
  return { saying, playFrom, stop };
}

/** How far through the section someone is this time, and about how many rounds are left. Read all the way through, the bar is full until it's started again. */
function Progress({ section, reads }: { section: BibleSection; reads: number[] }) {
  const progress = sectionProgress(section, reads);
  const left = roundsLeft(section, reads);
  const rounds = left === 1 ? say('reader.rounds-one') : say('reader.rounds', { n: left });
  const line =
    progress.through > 0
      ? say(progress.reads === 0 ? 'reader.progress-through' : 'reader.progress-through-again', { n: progress.through, total: section.length, rounds })
      : progress.reads === 0
        ? say('reader.progress-unread', { rounds })
        : progress.reads === 1
          ? say('reader.progress-once', { rounds })
          : say('reader.progress-times', { n: progress.reads, rounds });
  const share = progress.through > 0 ? progress.through / section.length : progress.reads > 0 ? 1 : 0;
  return (
    <div className="reader-progress" data-testid="reader-progress">
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * share}%` }} />
      </div>
      <RichText text={line} className="reader-progress-line" />
    </div>
  );
}
