// A letter's family tree, and the pieces the alphabet family tree is built from:
//
// - Glyph: a letter as its alphabet writes it.
// - LetterFacts: what a letter is (its picture, name, sound…), shown above its
//   tree in the alphabet family tree (AlphabetFamily.tsx).
// - LetterTree: the letter's family across the alphabets, Egyptian → Phoenician →
//   Greek → Latin → English, with Paleo-Hebrew, and Aramaic → Hebrew (of the scrolls) →
//   Hebrew (today), branching from Phoenician. Picking a relative is up to whoever uses it.
// - LetterTrees, for lesson pages: `![…](demo:letter-trees?letters=AEIOU)`, a
//   tree for each letter given (English, or Hebrew: `letters=ו`), one at a time
//   with a switcher. Picking a letter opens its facts in a little popover, so the
//   page doesn't move while you explore.

import '@fontsource/noto-sans-egyptian-hieroglyphs/egyptian-hieroglyphs-400.css';
import '@fontsource/noto-sans-imperial-aramaic/imperial-aramaic-400.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { letters } from '../data/alphabet';
import { SCRIPTS, scriptLabel, type HistoryLetter, type ScriptDef, type ScriptId } from '../data/letterHistory';
import { PALEO_HEBREW_GLYPHS } from '../data/paleoHebrewGlyphs';
import { PHOENICIAN_GLYPHS, type Glyph as Outline } from '../data/phoenicianGlyphs';
import { SCROLL_HEBREW_GLYPHS } from '../data/scrollHebrewGlyphs';
import { family, letterHistory, treeLetters, type LetterHistory } from '../engine/letterHistory';

export const SCRIPT_BY_ID = new Map(SCRIPTS.map((s) => [s.id, s]));
const LANG: Partial<Record<ScriptId, string>> = { greek: 'el', aramaic: 'arc', hebrew: 'he' };
/** The alphabets drawn as outlines, since no font the app loads has them. */
const OUTLINES: Partial<Record<ScriptId, Record<string, Outline>>> = {
  phoenician: PHOENICIAN_GLYPHS,
  'paleo-hebrew': PALEO_HEBREW_GLYPHS,
  'scroll-hebrew': SCROLL_HEBREW_GLYPHS,
};

/** A letter as its alphabet writes it. Phoenician, Paleo-Hebrew and the Hebrew of the scrolls are drawn, since no font the app loads has them. */
export function Glyph({ letter }: { letter: HistoryLetter }) {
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

/** What a letter is: big, with its name and alphabet, its picture or meaning, its sound, and a note if it needs one. */
export function LetterFacts({ letter }: { letter: HistoryLetter }) {
  const script = SCRIPT_BY_ID.get(letter.script)!;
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
  return (
    <div className="family-detail-head">
      <span className={`family-detail-glyph script-${letter.script}`}>
        <Glyph letter={letter} />
      </span>
      <div className="family-detail-facts">
        <div className="family-detail-name">
          {letter.name} <span className="family-detail-script">· {scriptLabel(script)}</span>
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
  );
}

/**
 * A letter's family in every alphabet, as a tree read left to right. `letter` is
 * highlighted; picking any letter in the tree calls `onPick`. With `popover`, each
 * letter says it opens one, and `openId` is the one whose popover is open.
 */
export function LetterTree({
  letter,
  history,
  onPick,
  popover = false,
  openId,
}: {
  letter: HistoryLetter;
  history: LetterHistory;
  onPick: (letter: HistoryLetter) => void;
  popover?: boolean;
  openId?: string;
}) {
  const relatives = family(letter, history);
  const scripts = Object.fromEntries(SCRIPTS.map((s) => [s.id, s])) as Record<ScriptId, ScriptDef>;
  const cell = (s: ScriptDef, area: string) => (
    <div className={`family-line-cell family-line-${area}`} style={{ gridArea: area }}>
      <span className="family-line-label">
        {s.name}
        {/* Hebrew is there twice: the older one says when, where there's room for it. */}
        {SCRIPTS.some((o) => o.parent === s.id && o.name === s.name) && <span className="family-line-date">, {s.date}</span>}
      </span>
      <span className="family-line-letters">
        {relatives[s.id].length ? (
          relatives[s.id].map(({ letter: l }) => (
            <button
              key={l.id}
              type="button"
              data-letter={l.id}
              className={`family-chip script-${l.script}${l.id === letter.id ? ' current' : ''}${l.id === openId ? ' open' : ''}`}
              title={`${l.name} (${scriptLabel(s)})`}
              aria-label={`${l.name}, ${scriptLabel(s)}`}
              aria-current={l.id === letter.id ? 'true' : undefined}
              aria-haspopup={popover ? 'dialog' : undefined}
              aria-expanded={popover ? l.id === openId : undefined}
              onClick={() => onPick(l)}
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
    <div className="family-line">
      {cell(scripts.egyptian, 'eg')}
      <FamilyArrow area="a1" />
      {cell(scripts.phoenician, 'ph')}
      <FamilyArrow area="a2" fork="start" />
      {cell(scripts.greek, 'gr')}
      <FamilyArrow area="a3" />
      {cell(scripts.latin, 'la')}
      <FamilyArrow area="a6" />
      {cell(scripts.english, 'en')}
      <FamilyArrow area="b1" fork="through" />
      {cell(scripts['paleo-hebrew'], 'pa')}
      <FamilyArrow area="b2" fork="end" />
      {cell(scripts.aramaic, 'ar')}
      <FamilyArrow area="a4" />
      {cell(scripts['scroll-hebrew'], 'hs')}
      <FamilyArrow area="a5" />
      {cell(scripts.hebrew, 'he')}
    </div>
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
      <span className="family-arrow-shaft" />
      <svg className="family-arrow-head" viewBox="0 0 8 12">
        <polyline points="1,1.5 6.5,6 1,10.5" />
      </svg>
    </span>
  );
}

/** The letters of every alphabet, worked out once. */
let shared: LetterHistory | undefined;
export const sharedHistory = () => (shared ??= letterHistory(letters));

/**
 * A tree for each letter given (`letters=AEIOU`, or Hebrew: `letters=ו`), one at
 * a time, with a switcher above them when there's more than one. Picking any letter in a tree opens its facts in a popover.
 */
export function LetterTrees({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const history = sharedHistory();
  const shown = useMemo(() => {
    try {
      return treeLetters(params.letters, history);
    } catch {
      return []; // a typo in the copy: the content tests catch it
    }
  }, [params.letters, history]);
  const [current, setCurrent] = useState(0);
  /** The letter whose popover is open, in the tree shown. */
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="letter-trees" role="group" aria-label={alt}>
      <Markdown copy={ui(shown.length > 1 ? 'trees.hint' : 'trees.hint-one')} className="letter-trees-hint" />
      {shown.length > 1 && (
        <div className="letter-trees-switch" role="group" aria-label="Letters">
          {shown.map((l, i) => (
            <button
              key={`${i}:${l.id}`}
              type="button"
              aria-pressed={i === current}
              onClick={() => {
                setCurrent(i);
                setOpen(null);
              }}
            >
              {l.glyph}
            </button>
          ))}
        </div>
      )}
      {/* Every tree is laid out in the same place, so they share their columns and
          switching doesn't slide letters sideways. Only the one picked shows. */}
      <div className="letter-trees-stack">
        {shown.map((l, i) => (
          <div key={`${i}:${l.id}`} className="letter-trees-item" hidden={i !== current} inert={i !== current}>
            <LetterTree
              letter={l}
              history={history}
              popover
              openId={i === current ? (open ?? undefined) : undefined}
              onPick={(picked) => setOpen(open === picked.id ? null : picked.id)}
            />
            {i === current && open && <LetterPopover letter={history.byId.get(open)!} onClose={() => setOpen(null)} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * A letter's facts, in a box under its place in the tree. It closes on Escape (which
 * then doesn't leave the lesson), a click outside it, or picking the letter again.
 */
function LetterPopover({ letter, onClose }: { letter: HistoryLetter; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);

  // Under the letter, kept inside the tree's width.
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current;
      const item = el?.parentElement;
      const anchor = item?.querySelector<HTMLElement>(`[data-letter="${CSS.escape(letter.id)}"]`);
      if (!el || !item || !anchor) return;
      const area = item.getBoundingClientRect();
      const at = anchor.getBoundingClientRect();
      const left = at.left - area.left + at.width / 2 - el.offsetWidth / 2;
      el.style.left = `${Math.max(0, Math.min(left, area.width - el.offsetWidth))}px`;
      el.style.top = `${at.bottom - area.top + 6}px`;
    };
    place();
    window.addEventListener('resize', place);
    // The tree's letters change size when a font arrives, or the column changes width.
    const item = box.current?.parentElement;
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    if (item) [item, ...item.querySelectorAll('.family-chip')].forEach((el) => observer?.observe(el));
    return () => {
      window.removeEventListener('resize', place);
      observer?.disconnect();
    };
  }, [letter.id]);

  // Focus moves into the box, so a screen reader reads it; Escape sends it back.
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, [letter.id]);

  useEffect(() => {
    const anchor = () =>
      box.current?.parentElement?.querySelector<HTMLElement>(`[data-letter="${CSS.escape(letter.id)}"]`);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Only when focus is in these trees (or nowhere): Escape elsewhere isn't ours.
      const active = document.activeElement;
      const trees = box.current?.closest('.letter-trees');
      if (active && active !== document.body && !trees?.contains(active)) return;
      e.stopPropagation(); // caught on the way down, before the app's Esc = back
      onClose();
      anchor()?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // A letter's own click opens or closes its popover.
      if (box.current?.contains(target) || target?.closest('.letter-trees .family-chip')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [letter.id, onClose]);

  return (
    <div ref={box} className="letter-pop" role="dialog" tabIndex={-1} aria-label={`${letter.name}, ${scriptLabel(SCRIPT_BY_ID.get(letter.script)!)}`}>
      <LetterFacts letter={letter} />
    </div>
  );
}
