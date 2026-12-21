// The Vowel Chart exercise (PageExercise 'chart'): an empty chart of the vowel
// marks, a row per quality and a column per length, and the marks below it in
// a random order, to put each in its place. Drag a mark to its spot, or tap it
// and then tap the spot: tapping works the same with a mouse, a finger or the
// keyboard (Tab, then Enter or Space), and dragging is there for those who
// reach for it. A mark put in the wrong spot stays in hand, with what it is; a
// mark put in the right one stays there. Nothing is counted.

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ui } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { vowels } from '../data/alphabet';
import { groupLayout, placement, VOWEL_GROUPS, type Length, type Quality } from '../data/vowelGroups';
import { shuffle } from '../engine/srs';
import type { Copy } from '../engine/types';
import { pointed, vowelMarks } from '../engine/vowelMarks';
import { RedVowel } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { lengthLabel } from './TeachCard';
import { feedbackHead } from './TranslitAnswer';

/** The letter each vowel mark sits on, as on the vowel chart. */
const CARRIER = 'א';
const BY_NAME = new Map(vowelMarks(vowels).map((v) => [v.name, v]));
/** How far a press has to move, in px, before it's a drag rather than a tap. */
const DRAG_PX = 6;

const slotKey = (quality: Quality, length: Length) => `${quality}/${length}`;
const fromKey = (key: string) => key.split('/') as [Quality, Length];

/** The text of a UI string, with `{name}`-style blanks filled in. */
function fill(key: Parameters<typeof ui>[0], blanks: Record<string, string>): Copy {
  const copy = ui(key);
  return { ...copy, text: Object.entries(blanks).reduce((text, [blank, value]) => text.replaceAll(`{${blank}}`, value), copy.text) };
}

/** What a vowel mark is, as a sentence: "Seggol is a short *e* vowel." */
function whatItIs(name: string): Copy {
  const { quality, length } = VOWEL_GROUPS[name];
  const len = lengthLabel(length).toLowerCase();
  if (quality === 'none') return fill('chart.placed-none', { name, length: len });
  return fill('chart.placed', { name, 'a-length': `${/^[aeiou]/.test(len) ? 'an' : 'a'} ${len}`, quality });
}

function Mark({ name }: { name: string }) {
  const vowel = BY_NAME.get(name);
  if (!vowel) throw new Error(`No vowel mark "${name}" in the alphabet data`);
  return <RedVowel form={pointed(CARRIER, {}, vowel)} letter={CARRIER} />;
}

export function VowelChartSort({
  title,
  marks,
  source,
  header,
  onFinish,
}: {
  title: string;
  /** The vowel marks to place, by name. */
  marks: string[];
  /** The instructions, "## Vowel Chart". */
  source: Copy;
  header?: ReactNode;
  onFinish: () => void;
}) {
  const layout = useMemo(() => groupLayout(marks, { quality: true, length: true }), [marks]);
  /** Which mark goes in each cell, by its key. */
  const owner = useMemo(() => new Map(marks.map((name) => [slotKey(VOWEL_GROUPS[name].quality, VOWEL_GROUPS[name].length), name])), [marks]);
  const [tray] = useState(() => shuffle(marks));
  const [placed, setPlaced] = useState<ReadonlySet<string>>(new Set());
  /** The mark picked up by a tap, waiting for a tap on its spot. */
  const [held, setHeld] = useState<string | null>(null);
  /** What the last mark put down is, and how it fit there. */
  const [note, setNote] = useState<{ name: string; fit: 'right' | 'close' | 'miss' } | null>(null);
  /** A mark being dragged: where the pointer is, and the empty spot under it. */
  const [drag, setDrag] = useState<{ name: string; x: number; y: number; over: string | null } | null>(null);
  const press = useRef<{ name: string; x: number; y: number; id: number; moved: boolean } | null>(null);
  /** A drag just ended on this mark: the click that follows isn't a tap. */
  const dragged = useRef(false);
  const done = placed.size === marks.length;
  const trayRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  /** A mark was just placed from a spot or mark that had focus, which is now disabled or gone: focus moves on. */
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    // The next mark to place, or Continue once they're all in.
    if (done) continueRef.current?.focus();
    else trayRef.current?.querySelector<HTMLButtonElement>('.vowel-sort-mark')?.focus();
  }, [placed, done]);

  const put = (name: string, key: string) => {
    if (placed.has(owner.get(key) ?? '')) return; // already filled
    const fit = placement(name, ...fromKey(key));
    setNote({ name, fit });
    if (fit !== 'right') return setHeld(name); // still in hand: a tap on the right spot puts it there
    refocus.current = document.activeElement?.closest('.vowel-sort') != null;
    setPlaced(new Set([...placed, name]));
    setHeld(null);
  };

  /** The empty spot at a point on the screen, if there's one there. */
  const spotAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]');
    return el && !el.dataset.filled ? (el.dataset.slot ?? null) : null;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, name: string) => {
    dragged.current = false;
    if (e.button !== 0) return;
    press.current = { name, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_PX) return;
    p.moved = true;
    setDrag({ name: p.name, x: e.clientX, y: e.clientY, over: spotAt(e.clientX, e.clientY) });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    press.current = null;
    if (!p || p.id !== e.pointerId || !p.moved) return;
    dragged.current = true;
    setDrag(null);
    const spot = spotAt(e.clientX, e.clientY);
    if (spot) put(p.name, spot);
  };
  const onPointerCancel = () => {
    press.current = null;
    setDrag(null);
  };
  const tapMark = (name: string) => {
    if (dragged.current) return void (dragged.current = false);
    setHeld(held === name ? null : name);
    setNote(null);
  };

  useEffect(() => {
    if (!done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key !== 'Enter') return;
      e.preventDefault();
      onFinish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, onFinish]);

  // The quality labels' column on the left is matched by an empty one on the right, so the chart's spots are centered.
  const columns = `var(--sort-label) repeat(${layout.cols.length}, minmax(0, var(--sort-cell))) var(--sort-label)`;
  return (
    <div className="session lesson vowel-sort" data-testid="vowel-sort">
      <div className="session-top">
        <div className="session-bar">
          <span className="mode-badge">{title}</span>
          <span className="count" data-testid="progress">
            {placed.size} / {marks.length}
          </span>
        </div>
        <div className="progress" aria-hidden="true">
          <div style={{ width: `${(100 * placed.size) / marks.length}%` }} />
        </div>
      </div>
      {header}
      <Markdown copy={source} className="prose vowel-sort-hint" />
      <div className="vowel-sort-grid" style={{ gridTemplateColumns: columns }} data-holding={held ? 'true' : undefined}>
        {layout.cols.map((c) => (
          <div key={c.length} className="vowel-groups-label is-length" style={{ gridRow: 1, gridColumn: c.col }}>
            {lengthLabel(c.length)}
          </div>
        ))}
        {layout.rows.map((r) => (
          <div key={r.quality} className="vowel-groups-label is-quality" style={{ gridRow: r.row, gridColumn: 1 }}>
            {r.quality === 'none' ? ui('vowels.no-quality').text.trim() : r.quality}
          </div>
        ))}
        {layout.rows.flatMap((r) =>
          layout.cols.map((c) => {
            const key = slotKey(r.quality, c.length);
            const name = owner.get(key);
            const style = { gridRow: r.row, gridColumn: c.col };
            if (!name) return <div key={key} className="vowel-sort-gap" style={style} aria-hidden="true" />;
            const filled = placed.has(name);
            const where = `${r.quality === 'none' ? ui('vowels.no-quality').text.trim() : r.quality}, ${lengthLabel(c.length).toLowerCase()}`;
            return (
              <button
                key={key}
                type="button"
                className={['vowel-sort-slot', filled && 'filled', drag?.over === key && 'over'].filter(Boolean).join(' ')}
                style={style}
                data-slot={key}
                data-filled={filled ? 'true' : undefined}
                aria-label={filled ? `${name}: ${where}` : `Put ${held ?? 'a vowel mark'} in ${where}`}
                disabled={filled || !held}
                onClick={() => held && put(held, key)}
              >
                {filled && <Mark name={name} />}
              </button>
            );
          }),
        )}
      </div>
      {done ? (
        <>
          <div className="feedback right" role="status">
            <Markdown copy={ui('chart.done')} />
          </div>
          <div className="actions">
            <button ref={continueRef} type="button" className="primary wide" onClick={onFinish}>
              Continue <kbd>Enter</kbd>
            </button>
          </div>
        </>
      ) : (
        // The marks, and what the last one put down is, kept in view at the bottom of the screen.
        <div className="vowel-sort-dock">
          <div className={`vowel-sort-note ${note ? (note.fit === 'right' ? 'right' : 'wrong') : ''}`} data-testid={note ? 'lesson-feedback' : undefined} role="status">
            {note && (
              <>
                <strong>{feedbackHead(note.fit === 'right', note.fit === 'close')}</strong>
                <RichText text={whatItIs(note.name).text} />
              </>
            )}
          </div>
        <div ref={trayRef} className="vowel-sort-tray" role="group" aria-label="Vowel marks to place">
          {/* A placed mark leaves its place empty, so the rest don't move under a finger reaching for one. */}
          {tray.map((name) =>
            placed.has(name) ? (
              <span key={name} className="vowel-sort-left" aria-hidden="true" />
            ) : (
              <button
                key={name}
                type="button"
                className={['vowel-sort-mark', held === name && 'held', drag?.name === name && 'dragging'].filter(Boolean).join(' ')}
                aria-pressed={held === name}
                onPointerDown={(e) => onPointerDown(e, name)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onClick={() => tapMark(name)}
              >
                <Mark name={name} />
              </button>
            ),
          )}
          </div>
        </div>
      )}
      {drag && (
        <div className="vowel-sort-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Mark name={drag.name} />
        </div>
      )}
    </div>
  );
}
