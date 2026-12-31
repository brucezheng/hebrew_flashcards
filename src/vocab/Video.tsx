// A BibleProject video in a word lesson: the player, who made it, and what it's
// about. The full disclaimer is behind the ? beside the credit.
//
// It plays in Mux's hosted player with the playback ID their own page uses. Their
// terms (bibleproject.com/terms) allow embedding it free of charge, with a "clear
// and prominent notice" close to it that names them as its author and owner and
// links to their site, so that much always shows. They also ask for a prominent
// note on anything made with AI from their materials, which this doesn't have, and
// don't say whether their written description can be used: settle both before a
// lesson like this goes on the live site.

import { useEffect, useId, useRef, useState } from 'react';
import { Markdown } from '../copy/Markdown';
import type { Copy } from '../engine/types';
import { vocabCopy } from './copy';
import type { LessonVideo } from './words';

const MUX_PLAYER = 'https://player.mux.com';

/** How long the player has to load before the video counts as one that can't be played here (a blocked site, no connection). */
const LOAD_MS = 12_000;

/**
 * Calls back when the video in Mux's hosted player ends, or can't be played, and
 * says whether it's in its closing credits (from `credits` seconds in). The
 * player follows the Player.js spec (github.com/embedly/player.js): it posts
 * "ready", is asked for the events to send, then posts those.
 */
function useVideoEnd(credits: number | undefined, onEnd: () => void, onUnplayable: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [inCredits, setInCredits] = useState(false);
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
        for (const value of ['ended', 'error', 'timeupdate']) player.postMessage(JSON.stringify({ context: 'player.js', version: '0.0.11', method: 'addEventListener', value }), MUX_PLAYER);
      }
      if (e.data.includes('"event":"timeupdate"')) {
        const at = creditsAt(e.data, calls.current.credits);
        if (at !== undefined) setInCredits(at);
      }
      if (e.data.includes('"event":"ended"')) calls.current.onEnd();
      if (e.data.includes('"event":"error"')) calls.current.onUnplayable();
    };
    window.addEventListener('message', onMessage);
    return () => {
      clearTimeout(loading);
      window.removeEventListener('message', onMessage);
    };
  }, []);
  // The credits count as the end: what's worth watching is over.
  useEffect(() => {
    if (inCredits) calls.current.onEnd();
  }, [inCredits]);
  return { frame, inCredits };
}

/** From a Player.js "timeupdate" message, whether the video is past `credits` seconds in (undefined when it has no credits, or the message has no time). */
export function creditsAt(message: string, credits: number | undefined): boolean | undefined {
  if (credits === undefined) return undefined;
  try {
    const seconds: unknown = JSON.parse(message)?.value?.seconds;
    return typeof seconds === 'number' ? seconds >= credits : undefined;
  } catch {
    return undefined;
  }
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
  /** "Skip credits", shown while its closing credits play: on to the lesson's next part. */
  onSkipCredits: () => void;
}

export function Video({ video, credit, about, description, onEnd, onUnplayable, onSkipCredits }: Props) {
  const { frame, inCredits } = useVideoEnd(video.credits, onEnd, onUnplayable);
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
            <button type="button" className="primary vocab-video-skip" data-shown={inCredits} onClick={onSkipCredits}>
              {vocabCopy('vocab', 'skip-credits').text.trim()}
            </button>
          )}
        </div>
        <h3>{vocabCopy('vocab', 'video-description').text}</h3>
        <Markdown copy={description} className="vocab-video-description" />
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
      e.stopPropagation(); // caught on the way down, before the prototype's Esc = leave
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
