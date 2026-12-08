// The alphabet family tree, for lesson pages: `![…](demo:alphabet-family)`, or
// `demo:alphabet-family?start=phoenician` to open on another alphabet than
// Egyptian. On the left, a short family tree of alphabets: Egyptian pictures,
// Phoenician, then three branches: Greek and English, Paleo-Hebrew, and Aramaic
// and the square Hebrew that came from it. Pick one and its letters fill the main
// panel, left to right in every alphabet. Hebrew, Aramaic, Paleo-Hebrew,
// Phoenician and Egyptian were written the other way, but the chart stays
// left to right so a letter stays near what it became: Alep and A share a place,
// and Waw only has a short way to go as it splits into F, U, V, W and Y. Pick a
// letter to see its family in every alphabet, and its story (src/content/letter-history.md).

import '@fontsource/noto-sans-egyptian-hieroglyphs/egyptian-hieroglyphs-400.css';
import '@fontsource/noto-sans-imperial-aramaic/imperial-aramaic-400.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { copy, findCopy, ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { letters } from '../data/alphabet';
import { SCRIPTS, type HistoryLetter, type ScriptDef, type ScriptId } from '../data/letterHistory';
import { PALEO_HEBREW_GLYPHS } from '../data/paleoHebrewGlyphs';
import { PHOENICIAN_GLYPHS, type Glyph as Outline } from '../data/phoenicianGlyphs';
import { closest, family, familyKey, letterHistory, type LetterHistory } from '../engine/letterHistory';

/** How long a letter takes to move to what it became, in ms. */
const MOVE_MS = 700;
/** Each letter starts this much after the one before it, in ms, so they move as a wave. */
const STAGGER_MS = 14;
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';

const SCRIPT_BY_ID = new Map(SCRIPTS.map((s) => [s.id, s]));
const LANG: Partial<Record<ScriptId, string>> = { greek: 'el', aramaic: 'arc', hebrew: 'he' };
/** The alphabets drawn as outlines, since no font the app loads has them. */
const OUTLINES: Partial<Record<ScriptId, Record<string, Outline>>> = {
  phoenician: PHOENICIAN_GLYPHS,
  'paleo-hebrew': PALEO_HEBREW_GLYPHS,
};

/** Where the letters were, the moment before the alphabet changed. */
interface Snapshot {
  from: ScriptId;
  rects: Map<string, DOMRect>;
  /** Copies of the old tiles, to fly to what they became and fade out. */
  clones: Map<string, HTMLElement>;
}

export function AlphabetFamily({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const history = useMemo(() => letterHistory(letters), []);
  const start = SCRIPT_BY_ID.has(params.start as ScriptId) ? (params.start as ScriptId) : 'egyptian';
  const [script, setScript] = useState<ScriptId>(start);
  const [selected, setSelected] = useState(() => history.scripts[start][0].id);

  const tiles = useRef(new Map<string, HTMLElement>());
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const tallest = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);

  /** Shows an alphabet, picking `pick`, or else the closest relative of the letter picked now. */
  const show = (next: ScriptId, pick?: string) => {
    if (next !== script) {
      snapshot.current = takeSnapshot(script, history, tiles.current, stage.current, ghosts.current);
      setScript(next);
    }
    const current = history.byId.get(selected);
    const relative = current && closest(current, history.scripts[next], history.byId);
    setSelected(pick ?? relative?.id ?? history.scripts[next][0].id);
  };

  useLayoutEffect(() => {
    const snap = snapshot.current;
    snapshot.current = null;
    if (snap && stage.current && ghosts.current) {
      moveLetters(snap, script, history, tiles.current, stage.current, ghosts.current);
    }
  }, [script, history]);

  // The panel never gets shorter while it's in use. A shorter alphabet or story
  // would make the page shorter, and at the bottom of a lesson page the browser
  // would pull the view up under the reader's cursor. Measured from the body,
  // which the hold (on the outer box) doesn't stretch.
  useLayoutEffect(() => {
    const outer = root.current;
    const inner = body.current;
    if (!outer || !inner) return;
    const height = inner.getBoundingClientRect().bottom - outer.getBoundingClientRect().top;
    if (height > tallest.current) {
      tallest.current = height;
      outer.style.minHeight = `${Math.ceil(height)}px`;
    }
  }, [script, selected]);

  // A new width lays everything out again, so start the hold over.
  useEffect(() => {
    const outer = root.current;
    if (!outer || typeof ResizeObserver === 'undefined') return;
    let width = outer.clientWidth;
    const observer = new ResizeObserver(() => {
      if (outer.clientWidth === width) return;
      width = outer.clientWidth;
      tallest.current = 0;
      outer.style.minHeight = '';
    });
    observer.observe(outer);
    return () => observer.disconnect();
  }, []);

  const def = SCRIPT_BY_ID.get(script)!;
  const picked = history.byId.get(selected) ?? history.scripts[script][0];

  return (
    <div className="family" role="group" aria-label={alt} ref={root}>
      <Markdown copy={ui('family.hint')} className="family-hint" />
      <div className="family-body" ref={body}>
        <nav className="family-tree" aria-label="Alphabets">
          <TreeLevel parent={undefined} current={script} onPick={(id) => show(id)} />
        </nav>
        <div className="family-main">
          <div className="family-heading">
            <span className="family-heading-name">{def.name}</span>
            <span className="family-heading-date">
              {def.via ? `via ${def.via} · ` : ''}
              {def.date}
            </span>
          </div>
          <div className="family-stage" ref={stage}>
            <ul className="family-grid" dir="ltr" aria-label={`${def.name} letters`}>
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
                    onClick={() => setSelected(l.id)}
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
          <LetterDetail letter={picked} history={history} onPick={show} />
        </div>
      </div>
    </div>
  );
}

/** One generation of the tree: the alphabets that came from `parent`, each with its own children under it. */
function TreeLevel({ parent, current, onPick }: { parent: ScriptId | undefined; current: ScriptId; onPick: (id: ScriptId) => void }) {
  const level = SCRIPTS.filter((s) => s.parent === parent);
  if (!level.length) return null;
  return (
    <ul>
      {level.map((s) => (
        <li key={s.id}>
          <button type="button" className="family-node" aria-pressed={s.id === current} onClick={() => onPick(s.id)}>
            <span className="family-node-name">{s.name}</span>
            <span className="family-node-date">{s.via ? `via ${s.via}` : s.date}</span>
          </button>
          <TreeLevel parent={s.id} current={current} onPick={onPick} />
        </li>
      ))}
    </ul>
  );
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

/** A letter as its alphabet writes it. Phoenician and Paleo-Hebrew are drawn, since no font the app loads has them. */
function Glyph({ letter }: { letter: HistoryLetter }) {
  const outlines = OUTLINES[letter.script];
  if (outlines) {
    const g = outlines[letter.glyph ?? ''];
    return (
      <svg className="family-glyph" viewBox={g.viewBox} aria-hidden="true">
        <path d={g.d} />
      </svg>
    );
  }
  if (!letter.glyph) {
    return (
      <span className="family-glyph" aria-hidden="true">
        ?
      </span>
    );
  }
  return (
    <span className="family-glyph" lang={LANG[letter.script]} aria-hidden="true">
      {letter.glyph}
    </span>
  );
}

/** The picked letter: what it is, its family in every alphabet, and its story. */
function LetterDetail({
  letter,
  history,
  onPick,
}: {
  letter: HistoryLetter;
  history: LetterHistory;
  onPick: (script: ScriptId, id: string) => void;
}) {
  const relatives = family(letter, history);
  const story = findCopy('letter-history.md', familyKey(letter, history.byId));
  const script = SCRIPT_BY_ID.get(letter.script)!;
  const scripts = Object.fromEntries(SCRIPTS.map((s) => [s.id, s])) as Record<ScriptId, ScriptDef>;
  const added = letter.script === 'greek' && !letter.from;
  const note = !letter.glyph
    ? 'family.unknown'
    : letter.debated
      ? 'family.debated'
      : letter.dropped
        ? 'family.dropped'
        : added
          ? 'family.added'
          : null;

  const cell = (s: ScriptDef, area: string) => (
    <div className="family-line-cell" style={{ gridArea: area }}>
      <span className="family-line-label">{s.name}</span>
      <span className="family-line-letters">
        {relatives[s.id].length ? (
          relatives[s.id].map(({ letter: l }) => (
            <button
              key={l.id}
              type="button"
              className={`family-chip script-${l.script}${l.id === letter.id ? ' current' : ''}`}
              title={`${l.name} (${s.name})`}
              aria-label={`${l.name}, ${s.name}`}
              aria-current={l.id === letter.id ? 'true' : undefined}
              onClick={() => onPick(s.id, l.id)}
            >
              <Glyph letter={l} />
            </button>
          ))
        ) : (
          <span className="family-line-none">none</span>
        )}
      </span>
    </div>
  );
  return (
    <section className="family-detail" aria-live="polite">
      <div className="family-detail-head">
        <span className={`family-detail-glyph script-${letter.script}`}>
          <Glyph letter={letter} />
        </span>
        <div className="family-detail-facts">
          <div className="family-detail-name">
            {letter.name} <span className="family-detail-script">· {script.name}</span>
          </div>
          {letter.script === 'egyptian' && letter.meaning && (
            <div>
              A picture of: <strong>{letter.meaning.toLowerCase()}</strong>
              {letter.alt ? ` (${letter.alt}?)` : ''} <span className="family-detail-code">Sign {letter.code}</span>
            </div>
          )}
          {letter.script === 'phoenician' && <div>Its name means: “{letter.meaning}”</div>}
          {letter.sound && <div>Sound: {letter.sound}</div>}
          {note && <Markdown copy={ui(note)} className="family-detail-note" />}
        </div>
      </div>
      <div className="family-line">
        {cell(scripts.egyptian, 'eg')}
        <FamilyArrow area="a1" />
        {cell(scripts.phoenician, 'ph')}
        <FamilyArrow area="a2" fork="start" />
        {cell(scripts.greek, 'gr')}
        <FamilyArrow area="a3" />
        {cell(scripts.english, 'en')}
        <FamilyArrow area="b1" fork="through" />
        {cell(scripts['paleo-hebrew'], 'pa')}
        <FamilyArrow area="b2" fork="end" />
        {cell(scripts.aramaic, 'ar')}
        <FamilyArrow area="a4" />
        {cell(scripts.hebrew, 'he')}
      </div>
      {story && <Markdown copy={story} className="family-story" />}
    </section>
  );
}

/**
 * A drawn arrow between two alphabets. The shaft stretches; the head stays one size.
 * Phoenician's three arrows are a fork: a trunk runs down from the first, past the
 * second, and bends into the last.
 */
function FamilyArrow({ area, fork }: { area: string; fork?: 'start' | 'through' | 'end' }) {
  return (
    <span className={`family-line-arrow${fork ? ` fork-${fork}` : ''}`} style={{ gridArea: area }} aria-hidden="true">
      <span className="family-arrow-body">
        <svg className="family-arrow-shaft" viewBox="0 0 8 2" preserveAspectRatio="none">
          <line x1="0" y1="1" x2="8" y2="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="family-arrow-head" viewBox="0 0 8 12">
          <line x1="0" y1="6" x2="6.5" y2="6" />
          <polyline points="1,1.5 6.5,6 1,10.5" />
        </svg>
      </span>
    </span>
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
