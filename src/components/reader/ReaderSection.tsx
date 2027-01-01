// A section, opened: its title, how much of it has been read, and all of its
// Hebrew with verse numbers. When it's ready to read in rounds, a bar beside the
// text shows how often each verse has been read (VerseGutter), and the verse the
// next round starts at says so. Tapping a verse opens what can be done with it:
// play it, or see its English. While verses play, the player is up in its place,
// and a tap goes to that verse instead (VersePlayer).

import { Fragment, useEffect, useRef, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { sayVerse } from '../../audio/verseTimes';
import { ui } from '../../copy/content';
import { Markdown } from '../../copy/Markdown';
import { isPrepared, nextRound, rangeRef, roundVerses, sectionProgress, verseAt, type BibleBook, type BibleSection } from '../../engine/bibleReader';
import { MAQAF, verseText, type PhraseVerse } from '../../engine/phraseReading';
import { isTapHintOff, turnOffTapHint } from '../../engine/readerNews';
import { Link } from '../../router/router';
import { bookRef, ReaderAlert, ReaderBar, ReaderFoot, readsText, say, sectionTitle, verseCount } from './parts';
import { useBookText } from './useBookText';
import type { Reader } from './useReader';
import { VerseGutter } from './VerseGutter';
import { PauseIcon, Player, PlayerPill, PlayIcon, VerseSheet } from './VersePlayer';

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
  // A verse with no recording of its own is said a word at a time, so every one of its words has to have one (or the device a Hebrew voice).
  const canPlay = !!verses?.every((v) => speaker.hasFile(verseText(v.verse)) || v.verse.words.every((w) => speaker.canPlay(w.item.word)));
  const reads = reader.readsOf(book);
  const progress = sectionProgress(section, reads);
  /** How many times each of its verses has been read. */
  const own = indices.map((i) => reads[i]);
  const read = own.filter((n) => n > 0).length;
  /** What the next round reads. */
  const next = nextRound(section, reads);
  /** The verse it starts at. With all of it read, and not started again, nothing is. */
  const upNext = ready && (progress.reads === 0 || progress.through > 0) ? next[0] : null;

  /** The verse whose sheet is open, from 0 in the section. */
  const [picked, setPicked] = useState<number | null>(null);
  /** Whether the sheet shows the verse's English, and the player the English of what it's saying. */
  const [english, setEnglish] = useState(false);
  const [caption, setCaption] = useState(true);
  const [hidden, setHidden] = useState(false);
  /** The line that says verses can be tapped: not there once one ever has been, `done` when that was just now. */
  const [hint, setHint] = useState<'on' | 'done' | null>(() => (isTapHintOff() ? null : 'on'));
  // Once it's over, the last verse's sheet is in the player's place, to hear it again or go on. Hidden, nothing comes up.
  const { saying, play, stop } = usePlay(verses ?? [], (verse) => !hidden && setPicked(verse));
  const start = (verse: number, only: boolean) => {
    setPicked(null);
    setHidden(false);
    play(verse, only);
  };
  const pause = () => {
    setPicked(saying!.verse);
    stop();
  };
  const close = () => {
    document.querySelector<HTMLElement>(`.reader-text [data-verse="${picked}"] button`)?.focus({ preventScroll: true });
    setPicked(null);
  };
  const tapVerse = (i: number) => {
    // Dragging over the text to select it isn't a tap.
    if (!window.getSelection()?.isCollapsed) return;
    if (hint === 'on') {
      turnOffTapHint();
      setHint('done');
    }
    if (saying) play(i, saying.only);
    else if (picked === i) close();
    else setPicked(i);
  };

  // Keeps the verse in view, clear of what's come up over the foot of the page.
  const at = saying?.verse ?? picked;
  const up = saying ? (hidden ? 'pill' : 'player') : 'sheet';
  useEffect(() => {
    if (at === null) return;
    // Two frames later, once the page has made room for it (usePinned), which it does at the end of the first when a longer caption makes the player taller.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => document.querySelector(`.reader-text [data-verse="${at}"]`)?.scrollIntoView({ block: 'nearest' }));
    });
    return () => cancelAnimationFrame(frame);
  }, [at, up]);

  const place = (i: number) => rangeRef(book, section.from + i, 1);
  const soFar = read > 0 ? say('reader.so-far', { n: read, total: section.length }) : verseCount(section.length);
  return (
    <div className="reader reader-section" data-testid="reader-section" data-section={slug}>
      <ReaderBar back={part ? say('reader.part', { n: part }) : book.name} backTo={{ name: 'bible', book: book.id, part }} />
      <ReaderAlert copy="reader.new-section" />
      <h2 className="reader-title">{sectionTitle(section)}</h2>
      <p className="muted small reader-title-ref" data-testid="reader-so-far">
        {bookRef(book, section.from, section.length)} · {soFar}
      </p>
      {ready ? (
        <div className="reader-tools">
          <Link to={{ name: 'bible', book: book.id, section: slug, read: true }} className="reader-read-next" data-testid="reader-read">
            {progress.through > 0
              ? say('reader.continue-at', { ref: rangeRef(book, next[0], 1) })
              : say('reader.read-verses', { ref: rangeRef(book, next[0], next.length) })}
          </Link>
          <button type="button" className="play-verse" aria-pressed={saying !== null} disabled={!canPlay} data-testid="reader-play" onClick={() => (saying ? stop() : start(0, false))}>
            {saying ? <PauseIcon /> : <PlayIcon />}
            {say(saying ? 'reader.stop' : 'reader.play')}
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
        <>
          {canPlay && hint && (
            <p className={`muted small reader-tap-hint ${hint}`} data-testid="reader-tap-hint">
              {say('reader.tap-hint')}
            </p>
          )}
          <div className={ready ? 'reader-page has-gutter' : 'reader-page'}>
            <p className="reader-text he" lang="he" dir="rtl">
              {indices.map((index, i) => {
                const said = saying?.verse === i;
                return (
                  // A tap anywhere on the verse. For a keyboard or screen reader there's a button at its number, out of the
                  // line: with one in it, the line could break there, and leave the number on its own.
                  <span key={index} className={verses ? 'can-pick' : undefined} data-verse={i} onClick={verses ? () => tapVerse(i) : undefined}>
                    {index === upNext && (
                      <span className="reader-up-next" lang="en" dir="ltr" data-testid="reader-up-next">
                        {/* It's part of a justified line, which would stretch an ordinary space. */}
                        {say('reader.up-next').replaceAll(' ', '\u2005')}
                      </span>
                    )}
                    <span className="reader-verse-number">
                      <span aria-hidden={!!verses}>{verseLabel(book, index, i === 0)}</span>
                      {verses && <button type="button" className="visually-hidden" aria-label={say(saying ? 'reader.play-from' : 'reader.verse', { ref: place(i) })} />}
                    </span>
                    <span className={said ? 'reader-verse on' : picked === i ? 'reader-verse on picked' : 'reader-verse'}>
                      {verses ? <VerseWords verse={verses[i]} saying={said ? saying.word : null} /> : text![index]}
                    </span>{' '}
                  </span>
                );
              })}
              {ready && <VerseGutter reads={own} />}
            </p>
          </div>
        </>
      )}
      {verses &&
        (saying ? (
          hidden ? (
            <PlayerPill place={place(saying.verse)} onShow={() => setHidden(false)} />
          ) : (
            <Player
              verse={verses[saying.verse].verse}
              place={place(saying.verse)}
              word={saying.word}
              caption={caption}
              onCaption={() => setCaption(!caption)}
              onBack={saying.verse > 0 ? () => play(saying.verse - 1, saying.only) : undefined}
              onOn={saying.verse < verses.length - 1 ? () => play(saying.verse + 1, saying.only) : undefined}
              onPause={pause}
              onHide={() => setHidden(true)}
            />
          )
        ) : (
          picked !== null && (
            <VerseSheet verse={verses[picked].verse} reads={readsText({ reads: own[picked], stage: 0, through: 0 }, 1)} canPlay={canPlay} english={english} onEnglish={() => setEnglish(!english)} onPlay={(only) => start(picked, only)} onClose={close} />
          )
        ))}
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

/** What's being said: which verse, and which of its words. `only`: it stops at the end of the verse. */
interface Saying {
  verse: number;
  word: number;
  only: boolean;
}

/** Plays the verses one after another from any of them, or just the one, each word lit as it's said. `onEnd` gets the last verse said, once it's over by itself or something outside the app stops it. */
function usePlay(verses: PhraseVerse[], onEnd: (verse: number) => void) {
  const [saying, setSaying] = useState<Saying | null>(null);
  /** The run that's playing; another number, and the last one is over. */
  const run = useRef(0);
  const ended = useRef(onEnd);
  ended.current = onEnd;
  const stop = () => {
    run.current++;
    speaker.stop();
    setSaying(null);
  };
  // Leaving stops whatever is being said.
  useEffect(() => () => void (run.current++, speaker.stop()), []);
  const sayFrom = (verse: number, only: boolean, mine: number) => {
    let heard = 0;
    setSaying({ verse, word: 0, only });
    sayVerse(verses[verse].verse, (word) => {
      if (run.current !== mine) return;
      // It says so every frame: only a new word is news.
      if (word !== null) {
        heard = word;
        setSaying((now) => (now?.verse === verse && now.word === word ? now : { verse, word, only }));
      }
      // Cut short (a phone call, a media key, a recording that won't play), it stops there rather than going on to the next.
      else if (!only && verse + 1 < verses.length && heard === verses[verse].verse.words.length - 1) sayFrom(verse + 1, only, mine);
      else {
        setSaying(null);
        ended.current(verse);
      }
    });
  };
  const play = (verse: number, only: boolean) => {
    run.current++;
    speaker.stop();
    sayFrom(verse, only, run.current);
  };
  return { saying, play, stop };
}
