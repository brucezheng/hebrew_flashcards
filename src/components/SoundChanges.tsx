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
//
// Each sound in the IPA is a button: picking one opens a popover above it saying
// what its symbol means (src/content/ipa.md). It closes on Escape, a click
// outside it, picking the sound again, or a change of time.
//
// For the keyboard and screen readers the timeline is a tab list and the word
// is its tab panel: Tab goes to the time picked, the arrow keys move to the time
// before or after (picking it), Home and End to the first and last, and Tab
// again into the word. A live region reads the word out when the time changes.
//
// At first it plays itself: every few seconds it moves down the timeline to the
// next time, with a loading bar under the one picked, and stops on the last. It
// stops as soon as the learner uses any button in it, and carries on once
// they've left it alone for 30 seconds. The Pause autoplay button beside the
// time's name pauses it (AutoPlay.tsx).

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { findCopy, ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { DEFAULT_SOUND_HISTORY, SOUND_HISTORIES } from '../data/soundChanges';
import { changeSince, ipaText, keyTarget, symbolKeys, transition, type WordHistory } from '../engine/soundChanges';
import { AutoPlayBar, AutoPlayToggle, useAutoPlay } from './AutoPlay';

/** How long a sound takes to move to where it is in the new pronunciation, in ms. */
const MOVE_MS = 800;
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
/** The space between a sound and its symbol's popover, for the popover's arrow, in px. */
const GAP = 10;
/** The brackets around the IPA, which move as the word gets longer or shorter. */
const OPEN = '[';
const CLOSE = ']';
/** A spelling in Hebrew letters, shown right to left in the Hebrew font. */
const HEBREW = /[\u0590-\u05FF]/;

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
  const [index, setIndex] = useState(0);
  /** The id of the sound whose symbol's popover is open, if one is. */
  const [picked, setPicked] = useState<string | null>(null);
  const closeSymbol = useCallback(() => setPicked(null), []);

  const sounds = useRef(new Map<string, HTMLElement>());
  const stage = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);
  const timeline = useRef<HTMLOListElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const tabId = (i: number) => `${id}-time-${i}`;
  const panelId = `${id}-word`;

  const pick = (next: number) => {
    if (next === index) return;
    setPicked(null);
    snapshot.current = takeSnapshot(index, sounds.current, stage.current, ghosts.current);
    setIndex(next);
  };

  // Auto-play goes forward in time, one time after another, and stops on the last.
  // It holds while a symbol's popover is open, since moving on would close it.
  const auto = useAutoPlay(root, { count: stages.length, index, advance: pick, hold: picked !== null });

  // Up and Left go back in time, Down and Right forward, whichever way the
  // timeline runs (a column on a wide page, a row on a narrow one). It stops at
  // either end: going on from today back to the start isn't how time works.
  // It goes from the time that has focus, which auto-play may have moved on from.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLOListElement>) => {
    const focused = stages.findIndex((_, i) => document.getElementById(tabId(i)) === e.target);
    const next = keyTarget(e.key, focused === -1 ? index : focused, stages.length);
    if (next === undefined) return;
    e.preventDefault();
    pick(next);
    document.getElementById(tabId(next))?.focus();
  };

  useLayoutEffect(() => {
    const snap = snapshot.current;
    snapshot.current = null;
    if (snap && stage.current && ghosts.current) shiftSounds(snap, word, index, sounds.current, stage.current, ghosts.current);
  }, [index, word]);

  // On a narrow page the timeline is a row that scrolls sideways: keep the time
  // picked in view, without scrolling the page. It's centred where the row can
  // scroll that far; near either end the row just goes to that end, since asking
  // for more lets iOS Safari scroll past it and leave a gap.
  useEffect(() => {
    const list = timeline.current;
    const node = list?.querySelector('[aria-selected="true"]');
    if (!list || !node || list.scrollWidth <= list.clientWidth) return;
    const a = list.getBoundingClientRect();
    const b = node.getBoundingClientRect();
    const centred = list.scrollLeft + b.left - a.left - (a.width - b.width) / 2;
    const left = Math.min(Math.max(centred, 0), list.scrollWidth - list.clientWidth);
    if (Math.abs(left - list.scrollLeft) < 1) return;
    list.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [index]);

  const current = stages[index];
  const previous = stages[index - 1];
  const pickedSound = current.sounds.find((s) => s.id === picked);
  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) sounds.current.set(id, el);
    else sounds.current.delete(id);
  };

  return (
    <div className="sound-changes" role="group" aria-label={alt} ref={root}>
      <Markdown copy={ui('sound-changes.hint')} className="sound-changes-hint" />
      <div className="sound-changes-body">
        <ol className="sound-timeline" role="tablist" aria-label="Points in time" ref={timeline} onKeyDown={onKeyDown}>
          {stages.map((s, i) => (
            <li key={s.id} role="presentation">
              <button
                type="button"
                role="tab"
                id={tabId(i)}
                className="sound-timeline-node"
                aria-label={s.date ? `${s.era}, ${s.date}` : s.era}
                aria-selected={i === index}
                aria-controls={panelId}
                tabIndex={i === index ? 0 : -1}
                onClick={() => pick(i)}
              >
                <span className="sound-timeline-era">{s.era}</span>
                {s.date && <span className="sound-timeline-date">{s.date}</span>}
                {i === index && <AutoPlayBar auto={auto} />}
              </button>
            </li>
          ))}
        </ol>
        <div className="sound-changes-main" role="tabpanel" id={panelId} aria-labelledby={tabId(index)} tabIndex={0}>
          <div className="sound-changes-heading">
            <span className="sound-changes-era" aria-hidden="true">
              {current.era}
            </span>
            {current.date && (
              <span className="sound-changes-date" aria-hidden="true">
                {current.date}
              </span>
            )}
            <AutoPlayToggle auto={auto} />
          </div>
          <div className="sound-stage" ref={stage}>
            <div className="sound-ipa" role="group" aria-label="Sounds">
              <span className="sound bracket" ref={register(OPEN)} aria-hidden="true">
                {OPEN}
              </span>
              {current.sounds.map((s) => {
                const change = changeSince(previous, s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    ref={register(s.id)}
                    className={['sound', s.id === 'stress' && 'stress', change && `is-${change}`]
                      .filter(Boolean)
                      .join(' ')}
                    aria-haspopup="dialog"
                    aria-expanded={s.id === picked}
                    data-sound={s.id}
                    onClick={() => setPicked(s.id === picked ? null : s.id)}
                  >
                    {s.ipa}
                  </button>
                );
              })}
              <span className="sound bracket" ref={register(CLOSE)} aria-hidden="true">
                {CLOSE}
              </span>
            </div>
            <div className="sound-ghosts" ref={ghosts} aria-hidden="true" />
            {pickedSound && <SymbolPopover soundId={pickedSound.id} ipa={pickedSound.ipa} onClose={closeSymbol} />}
          </div>
          {/* Quiet while auto-play is going, rather than reading out a new word every few seconds. */}
          <p className="visually-hidden" aria-live={auto.playing ? 'off' : 'polite'}>
            {`${current.era}: spelled ${current.spelling}, pronounced ${ipaText(current)}, roughly "${current.soundsLike}".`}
          </p>
          <dl className="sound-facts" aria-hidden="true">
            <div>
              <dt>Sounds roughly like</dt>
              <dd>“{current.soundsLike}”</dd>
            </div>
            <div>
              <dt>Spelled</dt>
              {HEBREW.test(current.spelling) ? (
                <dd className="sound-spelling he" lang="he">
                  {current.spelling}
                </dd>
              ) : (
                <dd className="sound-spelling">{current.spelling}</dd>
              )}
            </div>
          </dl>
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

/**
 * What a sound's symbol means, in a box above the sound, pointing at it: the note
 * for each symbol it's written with (o, then ː for oː). Like the letter trees'
 * popover (LetterTree.tsx), it takes focus so a screen reader reads it, and
 * closes on Escape (which then doesn't leave the lesson, and puts focus back on
 * the sound), a click outside it, or picking the sound again.
 */
function SymbolPopover({ soundId, ipa, onClose }: { soundId: string; ipa: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const anchor = () => box.current?.parentElement?.querySelector<HTMLElement>(`[data-sound="${CSS.escape(soundId)}"]`);

  // Above the sound (or below it, when there isn't room above on screen), kept
  // inside the word's box, with its arrow on the sound.
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current;
      const area = el?.parentElement?.getBoundingClientRect();
      const at = anchor()?.getBoundingClientRect();
      if (!el || !area || !at) return;
      const middle = at.left - area.left + at.width / 2;
      const left = Math.max(0, Math.min(middle - el.offsetWidth / 2, area.width - el.offsetWidth));
      const below = at.top - el.offsetHeight - GAP < 0;
      el.classList.toggle('below', below);
      el.style.left = `${left}px`;
      el.style.top = `${below ? at.bottom - area.top + GAP : at.top - area.top - el.offsetHeight - GAP}px`;
      el.style.setProperty('--arrow-x', `${middle - left}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  });

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, [soundId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const active = document.activeElement;
      const demo = box.current?.closest('.sound-changes');
      if (active && active !== document.body && !demo?.contains(active)) return;
      e.stopPropagation(); // caught on the way down, before the app's Esc = back
      onClose();
      anchor()?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // The sound's own click opens or closes it.
      if (box.current?.contains(target) || anchor()?.contains(target)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  });

  return (
    <div ref={box} className="sound-pop" role="dialog" tabIndex={-1} aria-label={`The symbol ${ipa}`}>
      <span className="sound-pop-glyph" aria-hidden="true">
        {ipa}
      </span>
      <div className="sound-pop-text">
        {symbolKeys(ipa).map((key) => {
          const note = findCopy('ipa.md', key);
          return note && <Markdown key={key} copy={note} />;
        })}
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
    // A copy to look at, not a button to press.
    const clone = el.cloneNode(true) as HTMLElement;
    clone.removeAttribute('aria-expanded');
    clone.removeAttribute('data-sound');
    clone.tabIndex = -1;
    clones.set(id, clone);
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
