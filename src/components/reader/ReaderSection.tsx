// A section, opened: its title, all of its Hebrew with verse numbers, and, when
// it's ready to read in rounds, a button to hear it, its English a verse at a
// time, and the way into a round, pinned to the foot of the screen.

import { Fragment, useEffect, useRef, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { sayVerse } from '../../audio/verseTimes';
import { ui } from '../../copy/content';
import { Markdown, RichText } from '../../copy/Markdown';
import { isPrepared, roundsLeft, roundVerses, sectionProgress, verseAt, type BibleBook, type BibleSection } from '../../engine/bibleReader';
import { MAQAF, type PhraseVerse } from '../../engine/phraseReading';
import { Link } from '../../router/router';
import { SpeakerIcon } from '../Hebrew';
import { bookRef, ReaderAlert, ReaderBar, ReaderFoot, say, sectionTitle, verseCount } from './parts';
import { useBookText } from './useBookText';
import type { Reader } from './useReader';

export function ReaderSection({ book, section, slug, reader }: { book: BibleBook; section: BibleSection; slug: string; reader: Reader }) {
  useSpeaker();
  const { verses: text, failed } = useBookText(book);
  const ready = isPrepared(book, section, reader.bank);
  const indices = Array.from({ length: section.length }, (_, i) => section.from + i);
  const verses = ready ? roundVerses(book, indices, reader.bank) : null;
  const [english, setEnglish] = useState(false);
  const { saying, play } = usePlay(verses ?? []);
  const canPlay = !!verses?.every((v) => v.verse.words.some((w) => speaker.canPlay(w.item.word)));
  return (
    <div className="reader reader-section" data-testid="reader-section" data-section={slug}>
      <ReaderBar back={book.name} backTo={{ name: 'bible', book: book.id }} />
      <ReaderAlert copy="reader.new-section" />
      <h2 className="reader-title">{sectionTitle(section)}</h2>
      <p className="muted small reader-title-ref">
        {bookRef(book, section.from, section.length)} · {verseCount(section.length)}
      </p>
      {ready ? (
        <div className="reader-tools">
          <button type="button" className="play-verse" aria-pressed={saying !== null} disabled={!canPlay} data-testid="reader-play" onClick={play}>
            <SpeakerIcon />
            {say('reader.play')}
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
                <span className="he" lang="he" dir="rtl" data-verse={i}>
                  <span className="reader-verse-number">{verseLabel(book, index, i === 0)}</span>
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
      <Foot book={book} section={section} slug={slug} reads={reader.readsOf(book)} ready={ready} />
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

/** Plays the verses one after another, each word lit as it's said. A second press stops. */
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
  return { saying, play: () => (saying ? stop() : sayFrom(0, ++run.current)) };
}

function Foot({ book, section, slug, reads, ready }: { book: BibleBook; section: BibleSection; slug: string; reads: number[]; ready: boolean }) {
  if (!ready) {
    return (
      <ReaderFoot>
        <Link to={{ name: 'bible', book: book.id }} up className="reader-go quiet">
          {say('reader.back-to-map')}
        </Link>
      </ReaderFoot>
    );
  }
  const progress = sectionProgress(section, reads);
  const left = roundsLeft(section, reads);
  const rounds = left === 1 ? say('reader.rounds-one') : say('reader.rounds', { n: left });
  const [line, go] =
    progress.through > 0
      ? [say('reader.foot-through', { n: progress.through, total: section.length, rounds }), say('reader.keep-reading')]
      : progress.reads === 0
        ? [say('reader.foot-unread', { rounds }), say('reader.read-this')]
        : [progress.reads === 1 ? say('reader.foot-once', { rounds }) : say('reader.foot-times', { n: progress.reads, rounds }), say('reader.read-again')];
  return (
    <ReaderFoot>
      <RichText text={line} className="reader-foot-line" />
      <Link to={{ name: 'bible', book: book.id, section: slug, read: true }} className="reader-go" data-testid="reader-read">
        {go}
      </Link>
    </ReaderFoot>
  );
}
