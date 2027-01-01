// A section, opened: its title, how much of it has been read, and all of its
// Hebrew with verse numbers. When it's ready to read in rounds, a bar beside the
// text shows how often each verse has been read (VerseGutter). A cursor marks the
// verse the next round starts at: a line beside its piece of the bar, and its
// number filled in. Tapping a verse opens what can be done with it:
// play it, or see its English. While verses play, the player is up instead, and a
// tap goes to that verse. It stays up when it's paused or has got to the end:
// then a tapped verse's sheet is in its place until it's closed (VersePlayer).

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
import { Player, PlayerPill, PlayIcon, StopIcon, VerseSheet } from './VersePlayer';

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
  const { at: playhead, playing, play, resume, pause, goTo, close: stop } = usePlay(verses ?? []);
  const start = (verse: number, only: boolean) => {
    setPicked(null);
    setHidden(false);
    play(verse, only);
  };
  const close = () => {
    const verse = document.querySelector<HTMLElement>(`.reader-text [data-verse="${picked}"] button`);
    // A paused player comes back in the sheet's place, and would take the focus.
    requestAnimationFrame(() => verse?.focus({ preventScroll: true }));
    setPicked(null);
  };
  const tapVerse = (i: number) => {
    // Dragging over the text to select it isn't a tap.
    if (!window.getSelection()?.isCollapsed) return;
    if (hint === 'on') {
      turnOffTapHint();
      setHint('done');
    }
    if (playing) play(i, playhead!.only);
    else if (picked === i) close();
    else setPicked(i);
  };

  // Keeps the verse in view, clear of what's come up over the foot of the page.
  const at = picked ?? playhead?.verse ?? null;
  const up = picked !== null ? 'sheet' : hidden ? 'pill' : 'player';
  const was = useRef(up);
  useEffect(() => {
    const closed = was.current === 'sheet' && up !== 'sheet';
    was.current = up;
    // Closing a sheet leaves the page where it is, though the player may be paused somewhere else.
    if (at === null || (closed && !playing)) return;
    // Two frames later, once the page has made room for it (usePinned), which it does at the end of the first when a longer caption makes the player taller.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => document.querySelector(`.reader-text [data-verse="${at}"]`)?.scrollIntoView({ block: 'nearest' }));
    });
    return () => cancelAnimationFrame(frame);
    // Not when it's only paused: the page may have been scrolled somewhere else since.
  }, [at, up]);

  const place = (i: number) => rangeRef(book, section.from + i, 1);
  const soFar =
    progress.reads > 0
      ? readsText(progress, section.length)
      : read > 0
        ? say('reader.so-far', { n: read, total: section.length })
        : verseCount(section.length);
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
          <button type="button" className="play-verse" aria-pressed={playhead !== null} disabled={!canPlay} data-testid="reader-play" onClick={() => (playhead ? stop() : start(0, false))}>
            {playhead ? <StopIcon /> : <PlayIcon />}
            {say(playhead ? 'reader.stop' : 'reader.play')}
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
                const said = playhead?.verse === i;
                return (
                  // A tap anywhere on the verse. For a keyboard or screen reader there's a button at its number, out of the
                  // line: with one in it, the line could break there, and leave the number on its own.
                  <span key={index} className={verses ? 'can-pick' : undefined} data-verse={i} onClick={verses ? () => tapVerse(i) : undefined}>
                    <span className={index === upNext ? 'reader-verse-number next' : 'reader-verse-number'} data-testid={index === upNext ? 'reader-up-next' : undefined}>
                      <span aria-hidden={!!verses}>{verseLabel(book, index, i === 0)}</span>
                      {verses && <button type="button" className="visually-hidden" aria-current={index === upNext || undefined} aria-label={say(playing ? 'reader.play-from' : 'reader.verse', { ref: place(i) })} />}
                    </span>
                    <span className={picked === i ? 'reader-verse on picked' : said ? 'reader-verse on' : 'reader-verse'}>
                      {verses ? <VerseWords verse={verses[i]} saying={said ? playhead.word : null} /> : text![index]}
                    </span>{' '}
                  </span>
                );
              })}
              {ready && <VerseGutter reads={own} next={upNext === null ? null : upNext - section.from} />}
            </p>
          </div>
        </>
      )}
      {verses &&
        (picked !== null ? (
          <VerseSheet verse={verses[picked].verse} reads={readsText({ reads: own[picked], stage: 0, through: 0 }, 1)} canPlay={canPlay} english={english} onEnglish={() => setEnglish(!english)} onPlay={(only) => start(picked, only)} onClose={close} />
        ) : (
          playhead &&
          (hidden ? (
            <PlayerPill place={place(playhead.verse)} playing={playing} onShow={() => setHidden(false)} />
          ) : (
            <Player
              verse={verses[playhead.verse].verse}
              place={place(playhead.verse)}
              word={playhead.word}
              playing={playing}
              caption={caption}
              onCaption={() => setCaption(!caption)}
              onBack={playhead.verse > 0 ? () => goTo(playhead.verse - 1) : undefined}
              onOn={playhead.verse < verses.length - 1 ? () => goTo(playhead.verse + 1) : undefined}
              onToggle={playing ? pause : resume}
              onHide={() => setHidden(true)}
            />
          ))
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

/** Where the player is, playing or not. */
interface Playhead {
  verse: number;
  /** The word being said, or that it's paused on; null when it's on none, as at the end of a verse. */
  word: number | null;
  /** Whether it stops at the end of the verse. */
  only: boolean;
}

/**
 * Plays the verses one after another from any of them, or just the one, each word lit as it's said. It can be
 * paused, by the learner or by something outside the app, and carries on from the word it was on. At the end it
 * rests where it is: played again, just the one verse repeats, and the whole section starts from its top.
 */
function usePlay(verses: PhraseVerse[]) {
  const [at, setAt] = useState<Playhead | null>(null);
  const [playing, setPlaying] = useState(false);
  /** The run that's playing; another number, and the last one is over. */
  const run = useRef(0);
  const halt = () => {
    run.current++;
    speaker.stop();
    setPlaying(false);
  };
  // Leaving stops whatever is being said.
  useEffect(() => () => void (run.current++, speaker.stop()), []);
  const sayFrom = (verse: number, only: boolean, from: number, mine: number) => {
    let heard = from;
    setAt({ verse, word: from, only });
    const lastWord = verses[verse].verse.words.length - 1;
    const onWord = (word: number | null) => {
      if (run.current !== mine) return;
      // It says so every frame: only a new word is news.
      if (word !== null) {
        heard = word;
        setAt((now) => (now?.verse === verse && now.word === word ? now : { verse, word, only }));
      }
      // Cut short (a phone call, a media key, a recording that won't play), it's paused there rather than going on to the next.
      else if (heard < lastWord) setPlaying(false);
      else if (!only && verse + 1 < verses.length) sayFrom(verse + 1, only, 0, mine);
      else {
        setPlaying(false);
        setAt({ verse, word: null, only });
      }
    };
    sayVerse(verses[verse].verse, onWord, from);
  };
  const play = (verse: number, only: boolean, from = 0) => {
    halt();
    setPlaying(true);
    sayFrom(verse, only, from, run.current);
  };
  return {
    at,
    playing,
    play,
    pause: halt,
    resume: () => {
      if (!at) return;
      const over = at.word === null && !at.only && at.verse === verses.length - 1;
      play(over ? 0 : at.verse, at.only, at.word ?? 0);
    },
    /** To another verse, going on playing if it is, or paused there. */
    goTo: (verse: number) => {
      if (!at) return;
      if (playing) play(verse, at.only);
      else setAt({ verse, word: 0, only: at.only });
    },
    /** Puts the player away. */
    close: () => {
      halt();
      setAt(null);
    },
  };
}
