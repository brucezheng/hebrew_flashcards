// The sound changes demo, for lesson pages: `![…](demo:sound-changes?word=reason)`.
// A word through history: a timeline of points in time on the left (Latin, Old
// French… today), and on the right the word as it was then: its spelling, its
// pronunciation in IPA, big, how that sounds in English spelling, and a note on
// what changed (src/content/sound-changes.md).
//
// Picking another time shifts the IPA the way the alphabet family tree shifts
// its letters (AlphabetFamily.tsx): each sound moves to where it is in the new
// pronunciation, turning into what it became on the way, so the stress mark slides
// to its new syllable, sounds that dropped out fall away (or fly into the sound
// they merged with), and new ones grow in. The sounds that changed since the time
// before stay highlighted, so the change shows without the motion too.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { findCopy, ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { DEFAULT_SOUND_HISTORY, SOUND_HISTORIES } from '../data/soundChanges';
import { changeSince, ipaText, transition, type WordHistory } from '../engine/soundChanges';

/** How long a sound takes to move to where it is in the new pronunciation, in ms. */
const MOVE_MS = 800;
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
/** How long Play stays on each point in time, in ms. */
const PLAY_STEP_MS = 2400;
/** The brackets around the IPA, which move as the word gets longer or shorter. */
const OPEN = '[';
const CLOSE = ']';

/** Where the sounds were, the moment before the time changed. */
interface Snapshot {
  from: number;
  rects: Map<string, DOMRect>;
  /** Copies of the old sounds, to fly to what they became and fade out. */
  clones: Map<string, HTMLElement>;
}

/** The word a demo's parameters name, if it's one there's a history for. */
export const soundHistoryFor = (params: Record<string, string>): WordHistory | undefined =>
  SOUND_HISTORIES[params.word ?? DEFAULT_SOUND_HISTORY];

/** The copy section of a stage's note. */
export const noteKey = (word: WordHistory, stageId: string) => `${word.id}: ${stageId}`;

export function SoundChanges({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const word = soundHistoryFor(params);
  return word ? <WordTimeline word={word} alt={alt} /> : null;
}

function WordTimeline({ word, alt }: { word: WordHistory; alt: string }) {
  const { stages } = word;
  const last = stages.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const sounds = useRef(new Map<string, HTMLElement>());
  const stage = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);
  const timeline = useRef<HTMLOListElement>(null);

  const go = (next: number) => {
    if (next === index || next < 0 || next > last) return;
    snapshot.current = takeSnapshot(index, sounds.current, stage.current, ghosts.current);
    setIndex(next);
  };

  /** A pick by the reader stops Play. */
  const pick = (next: number) => {
    setPlaying(false);
    go(next);
  };

  useLayoutEffect(() => {
    const snap = snapshot.current;
    snapshot.current = null;
    if (snap && stage.current && ghosts.current) shiftSounds(snap, word, index, sounds.current, stage.current, ghosts.current);
  }, [index, word]);

  // On a narrow page the timeline is a row that scrolls sideways: keep the time
  // picked in view, without scrolling the page (the reader may be at the buttons).
  useEffect(() => {
    const list = timeline.current;
    const node = list?.querySelector('[aria-pressed="true"]');
    if (!list || !node || list.scrollWidth <= list.clientWidth) return;
    const a = list.getBoundingClientRect();
    const b = node.getBoundingClientRect();
    list.scrollBy({ left: b.left - a.left - (a.width - b.width) / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => go(index + 1), PLAY_STEP_MS);
    return () => clearTimeout(timer);
    // `go` is remade each render, but only reads `index`, which is here.
  }, [playing, index, last]);

  const play = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    setPlaying(true);
    if (index === last) go(0);
  };

  const current = stages[index];
  const previous = stages[index - 1];
  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) sounds.current.set(id, el);
    else sounds.current.delete(id);
  };

  return (
    <div className="sound-changes" role="group" aria-label={alt}>
      <Markdown copy={ui('sound-changes.hint')} className="sound-changes-hint" />
      <div className="sound-changes-body">
        <ol className="sound-timeline" aria-label="Points in time" ref={timeline}>
          {stages.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="sound-timeline-node" aria-pressed={i === index} onClick={() => pick(i)}>
                <span className="sound-timeline-era">{s.era}</span>
                {s.date && <span className="sound-timeline-date">{s.date}</span>}
              </button>
            </li>
          ))}
        </ol>
        <div className="sound-changes-main">
          <div className="sound-changes-heading">
            <span className="sound-changes-era">{current.era}</span>
            {current.date && <span className="sound-changes-date">{current.date}</span>}
          </div>
          <div className="sound-stage" ref={stage}>
            <div className="sound-ipa" aria-hidden="true">
              <span className="sound bracket" ref={register(OPEN)}>
                {OPEN}
              </span>
              {current.sounds.map((s) => {
                const change = changeSince(previous, s);
                return (
                  <span
                    key={s.id}
                    ref={register(s.id)}
                    className={['sound', s.id === 'stress' && 'stress', change && `is-${change}`].filter(Boolean).join(' ')}
                  >
                    {s.ipa}
                  </span>
                );
              })}
              <span className="sound bracket" ref={register(CLOSE)}>
                {CLOSE}
              </span>
            </div>
            <div className="sound-ghosts" ref={ghosts} aria-hidden="true" />
          </div>
          <p className="visually-hidden" aria-live="polite">
            {`${current.era}: spelled ${current.spelling}, pronounced ${ipaText(current)}, roughly "${current.soundsLike}".`}
          </p>
          <dl className="sound-facts" aria-hidden="true">
            <div>
              <dt>Sounds roughly like</dt>
              <dd>“{current.soundsLike}”</dd>
            </div>
            <div>
              <dt>Spelled</dt>
              <dd className="sound-spelling">{current.spelling}</dd>
            </div>
          </dl>
          <div className="sound-controls">
            <button type="button" onClick={() => pick(index - 1)} disabled={index === 0}>
              ← Earlier
            </button>
            <button type="button" onClick={play} aria-pressed={playing}>
              {playing ? 'Stop' : 'Play'}
            </button>
            <button type="button" onClick={() => pick(index + 1)} disabled={index === last}>
              Later →
            </button>
          </div>
          {/* Every note in the same place, the others hidden, so the page keeps its height as the time changes. */}
          <div className="sound-notes">
            {stages.map((s, i) => {
              const note = findCopy('sound-changes.md', noteKey(word, s.id));
              return (
                <div key={s.id} className={i === index ? 'sound-note current' : 'sound-note'} aria-hidden={i !== index}>
                  {note && <Markdown copy={note} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Where every sound is now, and a copy of each, before the time changes. A
 * change in the middle of a move starts from where the sounds are on screen.
 */
function takeSnapshot(
  from: number,
  sounds: Map<string, HTMLElement>,
  stage: HTMLElement | null,
  ghosts: HTMLElement | null,
): Snapshot | null {
  if (!stage || !ghosts || reducedMotion() || typeof Element.prototype.animate !== 'function') return null;
  const rects = new Map<string, DOMRect>();
  const clones = new Map<string, HTMLElement>();
  for (const [id, el] of sounds) {
    rects.set(id, el.getBoundingClientRect());
    clones.set(id, el.cloneNode(true) as HTMLElement);
  }
  stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  ghosts.replaceChildren();
  return { from, rects, clones };
}

const offset = (a: DOMRect, b: DOMRect) => `translate(${a.left - b.left}px, ${a.top - b.top}px)`;

/**
 * Moves each sound from where it was to where it is now. A sound that changed
 * flies with a copy of what it was over it, the copy fading out as it goes, so it
 * turns into what it became on the way. A copy of each sound that dropped out goes
 * red and falls away, or flies into the sound it merged with. A new sound grows
 * out of the one it split from, or in place once the others have moved.
 */
function shiftSounds(
  snap: Snapshot,
  word: WordHistory,
  to: number,
  sounds: Map<string, HTMLElement>,
  stage: HTMLElement,
  ghosts: HTMLElement,
) {
  const origin = stage.getBoundingClientRect();
  const { kept, added, dropped } = transition(word, snap.from, to);
  const rects = new Map([...sounds].map(([id, el]) => [id, el.getBoundingClientRect()]));
  const timing = { duration: MOVE_MS, easing: EASE, fill: 'backwards' as const };

  /** A copy of an old sound, laid over the stage where the sound was. */
  const ghost = (id: string) => {
    const clone = snap.clones.get(id);
    const begin = snap.rects.get(id);
    if (!clone || !begin) return undefined;
    Object.assign(clone.style, {
      left: `${begin.left - origin.left}px`,
      top: `${begin.top - origin.top}px`,
      width: `${begin.width}px`,
      height: `${begin.height}px`,
    });
    ghosts.append(clone);
    return { clone, begin };
  };
  const removeWhenDone = (clone: HTMLElement, moves: Animation[]) => {
    Promise.all(moves.map((m) => m.finished))
      .then(() => clone.remove())
      .catch(() => {}); // cancelled by the next change, which clears the copies itself
  };

  for (const { id, changed } of [{ id: OPEN, changed: false }, { id: CLOSE, changed: false }, ...kept]) {
    const el = sounds.get(id);
    const begin = snap.rects.get(id);
    const end = rects.get(id);
    if (!el || !begin || !end) continue;
    el.animate([{ transform: offset(begin, end) }, { transform: 'none' }], timing);
    if (!changed) continue;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOVE_MS, fill: 'backwards' });
    const copy = ghost(id);
    if (!copy) continue;
    copy.clone.className = 'sound';
    removeWhenDone(copy.clone, [
      copy.clone.animate([{ transform: 'none' }, { transform: offset(end, copy.begin) }], { duration: MOVE_MS, easing: EASE, fill: 'both' }),
      copy.clone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOVE_MS * 0.8, fill: 'both' }),
    ]);
  }

  for (const { id, from } of added) {
    const el = sounds.get(id);
    const end = rects.get(id);
    if (!el || !end) continue;
    const begin = from && snap.rects.get(from);
    if (begin) {
      el.animate([{ transform: offset(begin, end), opacity: 0 }, { transform: 'none', opacity: 1 }], timing);
    } else {
      el.animate([{ transform: 'translateY(-0.4em) scale(0.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: MOVE_MS * 0.6,
        delay: MOVE_MS * 0.5,
        easing: EASE,
        fill: 'backwards',
      });
    }
  }

  for (const { id, into } of dropped) {
    const copy = ghost(id);
    if (!copy) continue;
    copy.clone.className = 'sound is-dropped';
    const end = into && rects.get(into);
    removeWhenDone(
      copy.clone,
      end
        ? [
            copy.clone.animate([{ transform: 'none' }, { transform: offset(end, copy.begin) }], { duration: MOVE_MS, easing: EASE, fill: 'both' }),
            copy.clone.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: MOVE_MS, fill: 'both' }),
          ]
        : [
            copy.clone.animate(
              [
                { transform: 'none', opacity: 1 },
                { transform: 'none', opacity: 1, offset: 0.25 },
                { transform: 'translateY(0.6em) scale(0.5)', opacity: 0 },
              ],
              { duration: MOVE_MS, easing: 'ease-in', fill: 'both' },
            ),
          ],
    );
  }
}
