// The alphabet family tree, for lesson pages: `![…](demo:alphabet-family)`, or
// `demo:alphabet-family?start=phoenician` to open on another alphabet than
// Egyptian. On the left, a short family tree of alphabets: Egyptian pictures,
// Phoenician, then three branches: Greek, Latin and English, Paleo-Hebrew, and Aramaic
// and the square Hebrew that came from it (as the scrolls wrote it, then as it's
// printed today). Pick one and its letters fill the main
// panel, left to right in every alphabet. Hebrew, Aramaic, Paleo-Hebrew,
// Phoenician and Egyptian were written the other way, but the chart stays
// left to right so a letter stays near what it became: Alep and A share a place,
// and Waw only has a short way to go as it splits into F, U, V, W and Y. Pick a
// letter to see its family in every alphabet, and its story (src/content/letter-history.md).
//
// At first it plays itself: every few seconds it moves down the tree to the next
// alphabet, with a loading bar under the one picked, and stops on today's Hebrew.
// It stops as soon as the learner uses any button in it, and carries on once
// they've left it alone for 30 seconds. The Pause autoplay button beside the
// alphabet's name pauses it (AutoPlay.tsx).

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copy, findCopy, ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { SCRIPTS, olderNamesake, scriptLabel, type HistoryLetter, type ScriptId } from '../data/letterHistory';
import { closest, familyKey, type LetterHistory } from '../engine/letterHistory';
import { AutoPlayBar, AutoPlayToggle, useAutoPlay, type AutoPlay } from './AutoPlay';
import { Glyph, LetterFacts, LetterTree, SCRIPT_BY_ID, sharedHistory } from './LetterTree';

/** How long a letter takes to move to what it became, in ms. */
const MOVE_MS = 700;
/** Each letter starts this much after the one before it, in ms, so they move as a wave. */
const STAGGER_MS = 14;
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';

/** Where the letters were, the moment before the alphabet changed. */
interface Snapshot {
  from: ScriptId;
  rects: Map<string, DOMRect>;
  /** Copies of the old tiles, to fly to what they became and fade out. */
  clones: Map<string, HTMLElement>;
}

export function AlphabetFamily({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const history = sharedHistory();
  const start = SCRIPT_BY_ID.has(params.start as ScriptId) ? (params.start as ScriptId) : 'egyptian';
  const [script, setScript] = useState<ScriptId>(start);
  const [selected, setSelected] = useState(() => history.scripts[start][0].id);

  const tiles = useRef(new Map<string, HTMLElement>());
  const root = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const endBefore = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);

  /** Shows an alphabet, picking `pick`, or else the closest relative of the letter picked now. */
  const show = (next: ScriptId, pick?: string) => {
    holdPage();
    if (next !== script) {
      snapshot.current = takeSnapshot(script, history, tiles.current, stage.current, ghosts.current);
      setScript(next);
    }
    const current = history.byId.get(selected);
    const relative = current && closest(current, history.scripts[next], history.byId);
    setSelected(pick ?? relative?.id ?? history.scripts[next][0].id);
  };

  // Auto-play goes through the alphabets in the tree's order, top to bottom, ending on today's Hebrew.
  const auto = useAutoPlay(root, {
    count: SCRIPTS.length,
    index: SCRIPTS.findIndex((s) => s.id === script),
    advance: (next) => show(SCRIPTS[next].id),
  });

  useLayoutEffect(() => {
    const snap = snapshot.current;
    snapshot.current = null;
    if (snap && stage.current && ghosts.current) {
      moveLetters(snap, script, history, tiles.current, stage.current, ghosts.current);
    }
  }, [script, history]);

  // The page never gets shorter while the panel is in use. A shorter alphabet or
  // story would make the page shorter, and at the bottom of a lesson page the
  // browser would pull the view up under the reader's cursor. So when the panel
  // shrinks, the space it gave up is held as blank space at the very end of the
  // page (the spacer, after the lesson's buttons), rather than inside the panel,
  // where it would leave a gap before the rest of the page. The hold is let go as
  // soon as it's out of sight below the screen, so it never shows unless the
  // reader is right at the bottom, and goes as they scroll back up.

  /**
   * Before a pick changes the panel: notes where the page ends, and holds enough
   * space that it can't end any sooner while the new panel is laid out (the panel
   * can't get shorter by more than its own height).
   */
  function holdPage() {
    const el = spacer.current;
    const outer = root.current;
    if (!el || !outer) return;
    endBefore.current = pageEnd(el);
    setHeight(el, el.offsetHeight + outer.offsetHeight);
    // In case the pick changes nothing and there's no render to settle it.
    requestAnimationFrame(settle);
  }

  /** Once the new panel is laid out: holds just enough for the page to end where it did. */
  function settle() {
    const el = spacer.current;
    const before = endBefore.current;
    endBefore.current = null;
    if (!el || before === null) return;
    setHeight(el, before - spacerTop(el));
    releaseHidden(el);
  }

  useLayoutEffect(settle);

  useEffect(() => {
    const onScroll = () => {
      if (spacer.current) releaseHidden(spacer.current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const def = SCRIPT_BY_ID.get(script)!;
  const picked = history.byId.get(selected) ?? history.scripts[script][0];

  return (
    <div className="family" role="group" aria-label={alt} ref={root}>
      <Markdown copy={ui('family.hint')} className="family-hint" />
      <div className="family-body">
        <nav className="family-tree" aria-label="Alphabets">
          <TreeLevel parent={undefined} current={script} onPick={(id) => show(id)} auto={auto} />
        </nav>
        <div className="family-main">
          <div className="family-heading">
            <span className="family-heading-name">{def.name}</span>
            <span className="family-heading-date">
              {def.via ? `via ${def.via} · ` : ''}
              {def.date}
            </span>
            <AutoPlayToggle auto={auto} />
          </div>
          <div className="family-stage" ref={stage}>
            <ul className="family-grid" dir="ltr" aria-label={`${scriptLabel(def)} letters`}>
              {history.scripts[script].map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) tiles.current.set(l.id, el);
                      else tiles.current.delete(l.id);
                    }}
                    className={tileClasses(l, l.id === picked.id)}
                    aria-pressed={l.id === picked.id}
                    aria-label={l.name}
                    onClick={() => {
                      holdPage();
                      setSelected(l.id);
                    }}
                  >
                    <Glyph letter={l} />
                    {l.name !== l.glyph && <span className="family-tile-name">{l.name}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="family-ghosts" ref={ghosts} aria-hidden="true" />
          </div>
          {/* Under the letters, so its length never moves them about. */}
          <Markdown copy={copy('letter-history.md', script)} className="family-about" />
          <LetterDetail letter={picked} history={history} onPick={show} announce={!auto.playing} />
        </div>
      </div>
      {createPortal(<div className="family-spacer" aria-hidden="true" ref={spacer} />, document.body)}
    </div>
  );
}

/** One generation of the tree: the alphabets that came from `parent`, each with its own children under it. */
function TreeLevel({
  parent,
  current,
  onPick,
  auto,
}: {
  parent: ScriptId | undefined;
  current: ScriptId;
  onPick: (id: ScriptId) => void;
  auto: AutoPlay;
}) {
  const level = SCRIPTS.filter((s) => s.parent === parent);
  if (!level.length) return null;
  return (
    <ul>
      {level.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            // Where there's little room, only an alphabet that shares its name with the next one keeps its date (Hebrew, c. 1 CE).
            className={`family-node${level.length === 1 && olderNamesake(s) ? ' family-node-dated' : ''}`}
            aria-pressed={s.id === current}
            onClick={() => onPick(s.id)}
          >
            <span className="family-node-name">{s.name}</span>
            <span className="family-node-date">{s.via ? `via ${s.via}` : s.date}</span>
            {s.id === current && <AutoPlayBar auto={auto} />}
          </button>
          <TreeLevel parent={s.id} current={current} onPick={onPick} auto={auto} />
        </li>
      ))}
    </ul>
  );
}

/** The top of the spacer, in px from the top of the page: where the page would end without it. */
const spacerTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;

/** Where the page ends, spacer and all. */
const pageEnd = (el: HTMLElement) => spacerTop(el) + el.offsetHeight;

function setHeight(el: HTMLElement, px: number) {
  const height = Math.max(0, Math.ceil(px));
  el.style.height = height ? `${height}px` : '';
}

/** Lets go of the part of the spacer that's below the bottom of the screen. */
function releaseHidden(el: HTMLElement) {
  if (!el.offsetHeight) return;
  // The taller of the two: innerHeight shrinks when a phone is zoomed in, and
  // clientHeight doesn't grow when the phone's browser hides its toolbar.
  const screen = Math.max(window.innerHeight, document.documentElement.clientHeight);
  const needed = Math.max(0, window.scrollY + screen - spacerTop(el));
  if (needed < el.offsetHeight) setHeight(el, needed);
}

function tileClasses(l: HistoryLetter, picked: boolean): string {
  return [
    'family-tile',
    `script-${l.script}`,
    picked && 'picked',
    l.name === l.glyph && 'nameless',
    l.debated && 'debated',
    !l.glyph && 'unknown',
  ]
    .filter(Boolean)
    .join(' ');
}

/** The picked letter: what it is, its family in every alphabet, and its story. */
function LetterDetail({
  letter,
  history,
  onPick,
  announce,
}: {
  letter: HistoryLetter;
  history: LetterHistory;
  onPick: (script: ScriptId, id: string) => void;
  /** Reads the facts out when the letter changes: off while auto-play changes it every few seconds. */
  announce: boolean;
}) {
  const story = findCopy('letter-history.md', familyKey(letter, history.byId));
  return (
    <section className="family-detail">
      {/* Only the facts are read out when the letter changes, not the whole tree and story. */}
      <div aria-live={announce ? 'polite' : 'off'}>
        <LetterFacts letter={letter} />
      </div>
      <LetterTree letter={letter} history={history} onPick={(l) => onPick(l.script, l.id)} />
      {story && <Markdown copy={story} className="family-story" />}
    </section>
  );
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Where every letter is now, and a copy of each, before the alphabet changes.
 * A switch in the middle of a move starts from where the letters are on screen.
 */
function takeSnapshot(
  from: ScriptId,
  history: LetterHistory,
  tiles: Map<string, HTMLElement>,
  stage: HTMLElement | null,
  ghosts: HTMLElement | null,
): Snapshot | null {
  if (!stage || !ghosts || reducedMotion() || typeof Element.prototype.animate !== 'function') return null;
  const rects = new Map<string, DOMRect>();
  const clones = new Map<string, HTMLElement>();
  for (const l of history.scripts[from]) {
    const el = tiles.get(l.id);
    if (!el) continue;
    rects.set(l.id, el.getBoundingClientRect());
    // Keeps its highlight for now: moveLetters takes it off unless it's flying to the new pick.
    const clone = el.cloneNode(true) as HTMLElement;
    clone.removeAttribute('aria-pressed');
    clone.tabIndex = -1;
    clones.set(l.id, clone);
  }
  stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  ghosts.replaceChildren();
  return { from, rects, clones };
}

const offset = (a: DOMRect, b: DOMRect) => `translate(${a.left - b.left}px, ${a.top - b.top}px)`;

/**
 * Moves each new letter from where its closest relative was, fading in, while a
 * copy of each old letter flies to its closest relative and fades out. So a
 * letter seems to turn into what it became. Letters with no relative on the
 * other side just fade in (after the others have moved) or out.
 *
 * Where an old letter and a new one are each other's closest relative, the two
 * fly together, so the new one stays solid under the copy and only the copy
 * fades. The tile (and the highlight, on the picked letter) holds steady while
 * the letter's shape changes, instead of both fading and dimming halfway.
 */
function moveLetters(
  snap: Snapshot,
  to: ScriptId,
  history: LetterHistory,
  tiles: Map<string, HTMLElement>,
  stage: HTMLElement,
  ghosts: HTMLElement,
) {
  const { byId } = history;
  const before = history.scripts[snap.from];
  const after = history.scripts[to];
  const origin = stage.getBoundingClientRect();
  const delays = new Map(after.map((l, i) => [l.id, i * STAGGER_MS]));
  const rects = new Map<string, DOMRect>();
  const targets = new Map(before.map((l) => [l.id, closest(l, after, byId)]));

  for (const l of after) {
    const el = tiles.get(l.id);
    if (!el) continue;
    const end = el.getBoundingClientRect();
    rects.set(l.id, end);
    const source = closest(l, before, byId);
    const begin = source && snap.rects.get(source.id);
    const delay = delays.get(l.id) ?? 0;
    if (begin) {
      el.animate([{ transform: offset(begin, end) }, { transform: 'none' }], { duration: MOVE_MS, delay, easing: EASE, fill: 'backwards' });
      const covered = snap.clones.has(source.id) && targets.get(source.id)?.id === l.id;
      if (!covered) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOVE_MS, delay, fill: 'backwards' });
    } else {
      el.animate([{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'none' }], {
        duration: MOVE_MS / 2,
        delay: MOVE_MS * 0.7 + delay,
        easing: EASE,
        fill: 'backwards',
      });
    }
  }

  for (const l of before) {
    const clone = snap.clones.get(l.id);
    const begin = snap.rects.get(l.id);
    if (!clone || !begin) continue;
    Object.assign(clone.style, {
      left: `${begin.left - origin.left}px`,
      top: `${begin.top - origin.top}px`,
      width: `${begin.width}px`,
      height: `${begin.height}px`,
    });
    const target = targets.get(l.id);
    if (!target || !tiles.get(target.id)?.classList.contains('picked')) clone.classList.remove('picked');
    ghosts.append(clone);
    const end = target && rects.get(target.id);
    const moves = end
      ? [
          clone.animate([{ transform: 'none' }, { transform: offset(end, begin) }], {
            duration: MOVE_MS,
            delay: delays.get(target.id) ?? 0,
            easing: EASE,
            fill: 'both',
          }),
          clone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOVE_MS, delay: delays.get(target.id) ?? 0, fill: 'both' }),
        ]
      : [clone.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.4)' }], { duration: MOVE_MS / 2, easing: 'ease-in', fill: 'both' })];
    Promise.all(moves.map((m) => m.finished))
      .then(() => clone.remove())
      .catch(() => {}); // cancelled by the next switch, which clears the copies itself
  }
}
