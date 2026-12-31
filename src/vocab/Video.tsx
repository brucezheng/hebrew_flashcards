// A BibleProject video in a word lesson: the player, who made it, and what it's
// about. The full disclaimer is behind the ? beside the credit.
//
// It plays in Mux's hosted player with the playback ID their own page uses. Their
// terms (bibleproject.com/terms) allow embedding it free of charge, with a "clear
// and prominent notice" close to it that names them as its author and owner and
// links to their site, so that much always shows. They also ask for a prominent
// note on anything made with AI from their materials, which is under the
// description (`video-ai-note`). They don't say whether their written descriptions
// can be used, so the ones here are our own.

import { useEffect, useId, useRef, useState } from 'react';
import { Markdown } from '../copy/Markdown';
import type { Copy } from '../engine/types';
import { vocabCopy } from './copy';
import type { LessonVideo } from './words';

const MUX_PLAYER = 'https://player.mux.com';

/** How long the player has to load before the video counts as one that can't be played here (a blocked site, no connection). */
const LOAD_MS = 12_000;

/** How far before a video's end, in seconds, its last frame can be drawn. Going to the very end leaves the picture on the frame it was at. */
const LAST_FRAME_S = 0.15;

/**
 * Calls back when the video in Mux's hosted player ends, or can't be played. Its
 * closing credits (from `credits` seconds in) count as the end; `inCredits` is
 * whether they're playing, and `skipCredits` jumps past them to the last frame.
 * The player follows the Player.js spec (github.com/embedly/player.js): it posts
 * "ready", is asked for the events to send, then posts those.
 */
function useVideoEnd(credits: number | undefined, onEnd: () => void, onUnplayable: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [at, setAt] = useState<Place>('video');
  const duration = useRef(0);
  const calls = useRef({ credits, onEnd, onUnplayable });
  useEffect(() => {
    calls.current = { credits, onEnd, onUnplayable };
  });
  useEffect(() => {
    const loading = setTimeout(() => calls.current.onUnplayable(), LOAD_MS);
    const onMessage = (e: MessageEvent) => {
      const player = frame.current?.contentWindow;
      if (!player || e.source !== player || e.origin !== MUX_PLAYER || typeof e.data !== 'string') return;
      if (e.data.includes('"event":"ready"')) {
        clearTimeout(loading);
        for (const event of ['ended', 'error', 'timeupdate']) tell(player, 'addEventListener', event);
      }
      if (e.data.includes('"event":"timeupdate"')) {
        const time = timeIn(e.data);
        if (time) {
          duration.current = time.duration;
          setAt(placeAt(time, calls.current.credits));
        }
      }
      if (e.data.includes('"event":"ended"')) setAt('end');
      if (e.data.includes('"event":"error"')) calls.current.onUnplayable();
    };
    window.addEventListener('message', onMessage);
    return () => {
      clearTimeout(loading);
      window.removeEventListener('message', onMessage);
    };
  }, []);
  // The credits count as the end: what's worth watching is over.
  const watched = at !== 'video';
  useEffect(() => {
    if (watched) calls.current.onEnd();
  }, [watched]);
  const skipCredits = () => {
    const player = frame.current?.contentWindow;
    if (player) tell(player, 'setCurrentTime', duration.current - LAST_FRAME_S);
  };
  return { frame, inCredits: at === 'credits', skipCredits };
}

/** Calls one of the Player.js methods of the player in this window. */
function tell(player: Window, method: string, value: string | number) {
  player.postMessage(JSON.stringify({ context: 'player.js', version: '0.0.11', method, value }), MUX_PLAYER);
}

/** Where a video is, in seconds. */
interface Time {
  seconds: number;
  duration: number;
}

/** The time in a Player.js "timeupdate" message, if it has one. */
export function timeIn(message: string): Time | undefined {
  try {
    const { seconds, duration } = JSON.parse(message)?.value ?? {};
    return typeof seconds === 'number' && typeof duration === 'number' ? { seconds, duration } : undefined;
  } catch {
    return undefined;
  }
}

/** The part of a video that's playing: 'end' is its last frame, with nothing left to skip. */
type Place = 'video' | 'credits' | 'end';

/** The part a video is in, with its closing credits from `credits` seconds in, if it has any. */
export function placeAt({ seconds, duration }: Time, credits: number | undefined): Place {
  if (credits === undefined || seconds < credits) return 'video';
  return seconds < duration - 2 * LAST_FRAME_S ? 'credits' : 'end';
}

interface Props {
  video: LessonVideo;
  /** Who made and owns it, with a link. Always shown. */
  credit: Copy;
  /** The full disclaimer, behind the ?. */
  about: Copy;
  description: Copy;
  onEnd: () => void;
  /** The player didn't load, or couldn't play it. */
  onUnplayable: () => void;
}

export function Video({ video, credit, about, description, onEnd, onUnplayable }: Props) {
  const { frame, inCredits, skipCredits } = useVideoEnd(video.credits, onEnd, onUnplayable);
  return (
    <div className="vocab-video" data-testid="vocab-video">
      <iframe
        ref={frame}
        src={`${MUX_PLAYER}/${video.playbackId}?${new URLSearchParams({ 'metadata-video-title': video.title, 'video-title': video.title })}`}
        title={`${video.title}, a video by BibleProject`}
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <div className="vocab-video-text">
        <div className="vocab-video-credit">
          <Markdown copy={credit} />
          <About copy={about} />
          {/* Under the picture, not over it: BibleProject's terms don't allow changing their videos, so nothing covers them.
              It's there, unseen, from the start, so nothing moves when it shows. */}
          {video.credits !== undefined && (
            <button type="button" className="primary vocab-video-skip" data-shown={inCredits} onClick={skipCredits}>
              {vocabCopy('vocab', 'skip-credits').text.trim()}
            </button>
          )}
        </div>
        <h3>{vocabCopy('vocab', 'video-description').text}</h3>
        <Markdown copy={description} className="vocab-video-description" />
        <Markdown copy={vocabCopy('vocab', 'video-ai-note')} className="vocab-video-ai-note" />
      </div>
    </div>
  );
}

/** A ? that opens a note under it. It closes on a second press, a press anywhere else, or Escape (which then doesn't leave the lesson). */
function About({ copy }: { copy: Copy }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // caught on the way down, before the app's Esc = leave
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Element | null)) setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);
  return (
    <div ref={box} className="vocab-video-about">
      <button ref={button} type="button" aria-label="About this video" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        ?
      </button>
      <div id={id} role="status">
        {open && <Markdown copy={copy} className="vocab-video-note" />}
      </div>
    </div>
  );
}
