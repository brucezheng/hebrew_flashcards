// The Vowel Marks lesson's demos.
//
// `vowel-chart`: every vowel mark as a tile, like the alphabet chart, each on
// Alef, which is silent, with its transliteration and its sound in IPA, under a
// header naming the pronunciation, Modern or Tiberian (src/data/vowelSounds.ts).
// Click a tile to hear its vowel, a recording of the vowel on its own; Play
// plays them all in order. It's a stepped explainer, like the abjad steps: the
// numbered list written straight after it is its steps, and
// `?pronunciation=tiberian,tiberian,modern` says which pronunciation each step
// shows (the last one carries on). When a step changes the pronunciation, the
// header fades over and each sound that changed rises out as the new one rises
// in, highlighted. With no steps written, a Modern / Tiberian switch picks it.
//
// `vowel-groups`: the same tiles, with Quality and Length switches that sort them
// into rows and columns the way grammar books do (see VowelGroups below).
//
// `vowel-on-letter`: one card with a letter and a vowel mark on it, big, and how
// they read. At its top left, the two parts are small square buttons, the
// letter + the vowel mark (just its dots, named). Each opens a big popover of
// choices: every letter with the vowel on it, or every vowel mark on its own.
// Letters the vowel doesn't go on are faded. It has no sound. Bet, Kaf and Pe
// get a Dagesh switch, and Shin a Sin / Shin one, at the card's top right.
// `?vowel=Patah` picks the vowel it starts on.
//
// The vowel mark is drawn in red: the letter with its vowel in red, under the
// letter without it in ink, so only the vowel shows red (as in AbjadSteps).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Markdown, RichText } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { letters, vowels } from '../data/alphabet';
import { groupLayout, QUALITIES, VOWEL_GROUPS, type Length } from '../data/vowelGroups';
import { PRONUNCIATIONS, soundKey, stepPronunciations, VOWEL_SOUNDS, vowelSoundFiles, type Pronunciation } from '../data/vowelSounds';
import { ALPHABET } from '../engine/chart';
import { nfc } from '../engine/hebrew';
import type { VowelEntry } from '../engine/types';
import { lettersFor, pointed, syllable, takesVowel, vowelMarks } from '../engine/vowelMarks';
import { HARDENED } from './DageshAlphabet';
import type { DemoProps } from './demos';
import { He, RedVowel } from './Hebrew';
import { LetterChart } from './LetterChart';
import { TourNav, useTourSteps } from './tour';

const MARKS = vowelMarks(vowels);
const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
/** Alef is silent, so on it a vowel mark sounds like the vowel alone. */
const CARRIER = 'א';

speaker.addSounds(vowelSoundFiles());

/** A label from src/content/ui.md. */
const label = (key: UiKey) => ui(key).text.trim();
const PRONUNCIATION_KEYS: Record<Pronunciation, { name: UiKey; when: UiKey }> = {
  modern: { name: 'vowels.modern', when: 'vowels.modern-when' },
  tiberian: { name: 'vowels.tiberian', when: 'vowels.tiberian-when' },
};
const ipaOf = (pronunciation: Pronunciation, name: string) => VOWEL_SOUNDS[pronunciation][name]?.ipa ?? '';

export function VowelChart({ alt, params = {}, steps = [] }: DemoProps) {
  const stepped = steps.length > 0;
  const plan = useMemo(() => {
    try {
      return stepPronunciations(params.pronunciation, steps.length);
    } catch {
      return stepPronunciations(undefined, steps.length); // a typo in the copy: the content tests catch it
    }
  }, [params.pronunciation, steps.length]);
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(steps.length || 1);
  const [switched, setSwitched] = useState<Pronunciation>('modern');
  const pronunciation = stepped ? plan[step] : switched;

  const from = usePreviousPronunciation(pronunciation);

  const items = useMemo(
    () =>
      MARKS.map((v) => {
        const form = pointed(CARRIER, {}, v);
        return { id: form, name: v.name, hebrewName: soundKey(pronunciation, v.name), translit: v.translit, also: [], sound: v.sound };
      }),
    [pronunciation],
  );
  // Play all queues one pronunciation's recordings, so a step to the other one stops it.
  const shown = useRef(pronunciation);
  useEffect(() => {
    if (shown.current === pronunciation) return;
    shown.current = pronunciation;
    speaker.stop();
  }, [pronunciation]);
  const { name, when } = PRONUNCIATION_KEYS[pronunciation];
  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;

  return (
    // Focusable when it has steps, so ← and → work once it's clicked or tabbed to.
    <figure
      className={`vowel-chart${stepped ? ' card-tour' : ''}`}
      aria-label={alt}
      data-pronunciation={pronunciation}
      tabIndex={stepped ? 0 : undefined}
      onKeyDown={stepped ? onKeyDown : undefined}
      onKeyUp={stepped ? onKeyUp : undefined}
    >
      {/* Keyed on the pronunciation, so it fades in afresh when that changes. */}
      <div key={pronunciation} className={`vowel-chart-heading${from ? ' is-new' : ''}`} aria-live="polite">
        <span className="vowel-chart-name">{label(name)}</span>
        <span className="vowel-chart-when">{label(when)}</span>
      </div>
      {!stepped && (
        <div className="segmented" role="group" aria-label="Pronunciation">
          {PRONUNCIATIONS.map((p) => (
            <button key={p} type="button" aria-pressed={p === pronunciation} onClick={() => setSwitched(p)}>
              {label(PRONUNCIATION_KEYS[p].name)}
            </button>
          ))}
        </div>
      )}
      <LetterChart
        items={items}
        alphabet
        label={alt}
        glyph={(item) => <RedVowel form={item.id} letter={CARRIER} />}
        subtitle={(item) => <VowelIpa translit={item.translit} ipa={ipaOf(pronunciation, item.name)} was={from ? ipaOf(from, item.name) : undefined} />}
      />
      <Markdown copy={ui('vowels.credit')} className="vowel-chart-credit" />
      {stepped && (
        <div className="card-tour-tip scroll-tour-under" data-side="under">
          {/* Every step's text takes up the same place, all but this one unseen, so the page doesn't jump. */}
          <div className="scroll-tour-texts">
            <div aria-live="polite">{text(steps[step] ?? '')}</div>
            {steps.map((html, n) => (
              <div key={n} className="scroll-tour-sizer" aria-hidden="true" inert>
                {text(html)}
              </div>
            ))}
          </div>
          <TourNav step={step} count={steps.length} go={go} move={move} />
        </div>
      )}
    </figure>
  );
}

/**
 * The pronunciation shown before this one, while its sounds animate into this
 * one's; the ones that changed stay highlighted until the next change. Null
 * until the pronunciation first changes.
 */
function usePreviousPronunciation(pronunciation: Pronunciation): Pronunciation | null {
  const [shown, setShown] = useState(pronunciation);
  const [from, setFrom] = useState<Pronunciation | null>(null);
  if (shown !== pronunciation) {
    setFrom(shown);
    setShown(pronunciation);
  }
  return from;
}

/**
 * A tile's transliteration and its sound in IPA. When the pronunciation has
 * just changed and the sound with it, the old sound rises and fades out as the
 * new one rises into its place, highlighted (like the sound changes demo), and
 * stays highlighted until the next change.
 */
function VowelIpa({ translit, ipa, was }: { translit: string; ipa: string; was?: string }) {
  const changed = was !== undefined && was !== ipa;
  return (
    <>
      {translit}{' '}
      <span className="vowel-chart-ipa">
        {changed && (
          <span key={`was-${was}`} className="vowel-chart-ipa-was" aria-hidden="true">
            [{was}]
          </span>
        )}
        <span key={`${was ?? ''}-${ipa}`} className={changed ? 'vowel-chart-ipa-now is-changed' : 'vowel-chart-ipa-now'}>
          [{ipa}]
        </span>
      </span>
    </>
  );
}

const LENGTH_KEYS: Record<Length, UiKey> = { long: 'vowels.long', short: 'vowels.short', reduced: 'vowels.reduced' };
/** How long the vowel marks take to slide to their new places when the sorting changes, in ms. */
const SORT_MS = 600;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * `vowel-groups`: the vowel mark tiles again, with the Modern / Tiberian
 * switch, and two on/off switches that sort them the way grammar books do
 * (src/data/vowelGroups.ts): Quality puts them in a row per vowel (a, e, i, o,
 * u, and Sheva, which has none), Length in a column each for long, short and
 * extra-short, and both together make a table. The tiles slide to their new
 * places. Click a tile to hear it, as on the chart.
 *
 * `?quality=a` picks out a lesson's group (or groups, `?quality=i,e`): it
 * starts sorted by quality, with that group's tiles tinted, like a lesson's
 * letters on the alphabet chart.
 */
export function VowelGroups({ alt, params = {} }: DemoProps) {
  const sp = useSpeaker();
  const [pronunciation, setPronunciation] = useState<Pronunciation>('modern');
  const from = usePreviousPronunciation(pronunciation);
  const marked = (params.quality ?? '')
    .split(',')
    .map((q) => q.trim().toLowerCase())
    .filter(Boolean);
  for (const q of marked) if (!(QUALITIES as readonly string[]).includes(q)) throw new Error(`vowel-groups: no quality "${q}"`);
  const [byQuality, setByQuality] = useState(marked.length > 0);
  // A lesson's groups start as the full table, so its vowels' lengths show too.
  const [byLength, setByLength] = useState(marked.length > 0);
  const layout = useMemo(() => groupLayout(MARKS.map((v) => v.name), { quality: byQuality, length: byLength }), [byQuality, byLength]);
  // In reading order, row by row, so a screen reader goes through them as they're laid out.
  const ordered = useMemo(
    () => [...MARKS].sort((a, b) => layout.cells[a.name].row - layout.cells[b.name].row || layout.cells[a.name].col - layout.cells[b.name].col),
    [layout],
  );

  const tiles = useRef(new Map<string, HTMLElement>());
  /** Where each tile was just before the sorting changed. */
  const before = useRef<Map<string, DOMRect> | null>(null);
  const sortBy = (change: () => void) => {
    before.current = new Map([...tiles.current].map(([name, el]) => [name, el.getBoundingClientRect()]));
    change();
  };
  useLayoutEffect(() => {
    const rects = before.current;
    before.current = null;
    if (!rects || reducedMotion() || typeof Element.prototype.animate !== 'function') return;
    for (const [name, el] of tiles.current) {
      const was = rects.get(name);
      if (!was) continue;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: SORT_MS, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' });
    }
  }, [layout]);

  /** The tile being played, while one is. */
  const [playing, setPlaying] = useState<string | null>(null);
  // Which tap is playing: a tap that replaces another ends the old run, and that
  // run's end mustn't mark nothing as playing, or leaving the page wouldn't stop the new one.
  const runs = useRef(0);
  const ours = useRef(false);
  useEffect(
    () => () => {
      if (ours.current) speaker.stop();
    },
    [],
  );
  const play = (name: string) => {
    const run = ++runs.current;
    ours.current = true;
    sp.speakEach([soundKey(pronunciation, name)], (index) => {
      if (run !== runs.current) return;
      if (index === null) ours.current = false;
      setPlaying(index === null ? null : name);
    });
  };

  // Every tile is the same width however they're sorted (--vowel-tile in styles.css), so they don't grow or shrink.
  // The quality labels' column on the left is matched by an empty one on the right, so the tiles stay centered.
  const labelColumn = byQuality ? 'var(--vowel-label) ' : '';
  const columns = `${labelColumn}repeat(${layout.width}, var(--vowel-tile))${byQuality ? ' var(--vowel-label)' : ''}`;
  return (
    <div className="vowel-chart vowel-groups" role="group" aria-label={alt} data-pronunciation={pronunciation}>
      <Markdown copy={ui('vowels.groups-hint')} className="vowel-builder-hint" />
      <div className="vowel-groups-controls">
        <div className="segmented" role="group" aria-label="Pronunciation">
          {PRONUNCIATIONS.map((p) => (
            <button key={p} type="button" aria-pressed={p === pronunciation} onClick={() => setPronunciation(p)}>
              {label(PRONUNCIATION_KEYS[p].name)}
            </button>
          ))}
        </div>
        <div className="vowel-groups-sorts" role="group" aria-label="Sort by">
          <Switch on={byQuality} onChange={(on) => sortBy(() => setByQuality(on))} label={label('vowels.quality')}>
            {label('vowels.quality')}
          </Switch>
          <Switch on={byLength} onChange={(on) => sortBy(() => setByLength(on))} label={label('vowels.length')}>
            {label('vowels.length')}
          </Switch>
        </div>
      </div>
      <div className="letter-chart alphabet">
        <div className="vowel-groups-grid" style={{ gridTemplateColumns: columns }}>
          {layout.cols.map((c) => (
            <div key={`length-${c.length}`} className="vowel-groups-label is-length" style={{ gridRow: 1, gridColumn: c.col }}>
              {label(LENGTH_KEYS[c.length])}
            </div>
          ))}
          {layout.rows.map((r) => (
            <div key={`quality-${r.quality}`} className="vowel-groups-label is-quality" style={{ gridRow: r.row, gridColumn: 1 }}>
              {r.quality === 'none' ? label('vowels.no-quality') : r.quality}
            </div>
          ))}
          {ordered.map((v) => {
            const { row, col } = layout.cells[v.name];
            const key = soundKey(pronunciation, v.name);
            return (
              <button
                key={v.name}
                ref={(el) => {
                  if (el) tiles.current.set(v.name, el);
                  else tiles.current.delete(v.name);
                }}
                type="button"
                className={['letter-tile', playing === v.name && 'playing', marked.includes(VOWEL_GROUPS[v.name].quality) && 'marked'].filter(Boolean).join(' ')}
                style={{ gridRow: row, gridColumn: col }}
                disabled={!sp.canPlay(key)}
                title={`Hear "${v.name}"`}
                aria-current={playing === v.name ? 'true' : undefined}
                onClick={() => play(v.name)}
              >
                <RedVowel form={pointed(CARRIER, {}, v)} letter={CARRIER} />
                <span className="letter-tile-name">{v.name}</span>
                <span className="letter-tile-sound">
                  <VowelIpa translit={v.translit} ipa={ipaOf(pronunciation, v.name)} was={from ? ipaOf(from, v.name) : undefined} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <Markdown copy={ui('vowels.credit')} className="vowel-chart-credit" />
    </div>
  );
}

const startVowel = (name: string | undefined) => Math.max(0, MARKS.findIndex((v) => v.name.toLowerCase() === name?.toLowerCase()));

type Picker = 'letter' | 'vowel';

export function VowelOnLetter({ alt, params }: DemoProps) {
  const [vowelIndex, setVowelIndex] = useState(() => startVowel(params.vowel));
  const [chosen, setLetter] = useState('ב');
  const [dagesh, setDagesh] = useState(true);
  const [dot, setDot] = useState<'shin' | 'sin'>('shin');
  const [open, setOpen] = useState<Picker | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const triggers = useRef<Record<Picker, HTMLButtonElement | null>>({ letter: null, vowel: null });
  const vowel = MARKS[vowelIndex];
  // A letter the vowel doesn't go on (Bet, after picking a hataf vowel) gives way to the first one it does.
  const fit = (l: string, v: VowelEntry) => (takesVowel(l, v) ? l : lettersFor(v)[0]);
  const letter = fit(chosen, vowel);
  const options = (l: string) => ({ dagesh: dagesh && HARDENED.includes(l), dot });
  const s = syllable(letter, options(letter), vowel, byLetter);
  const nameOf = (l: string) => byLetter.get(pointed(l, options(l)))?.name ?? l;

  const close = (refocus: boolean) => {
    if (refocus && open) triggers.current[open]?.focus({ preventScroll: true });
    setOpen(null);
  };
  const pickLetter = (l: string) => {
    setLetter(l);
    close(true);
  };
  const pickVowel = (i: number) => {
    setVowelIndex(i);
    setLetter(letter);
    close(true);
  };

  const trigger = (kind: Picker, glyph: ReactNode, name: string, label: string) => (
    <button
      ref={(el) => {
        triggers.current[kind] = el;
      }}
      type="button"
      className="vowel-picker-square vowel-picker-trigger"
      aria-haspopup="dialog"
      aria-expanded={open === kind}
      aria-label={`${label}: ${name}`}
      onClick={() => setOpen(open === kind ? null : kind)}
    >
      {glyph}
    </button>
  );

  const unfit = ALPHABET.filter((l) => !takesVowel(l, vowel));

  return (
    <div className="vowel-builder" role="group" aria-label={alt}>
      <Markdown copy={ui('vowels.hint')} className="vowel-builder-hint" />
      <div ref={card} className="shin-sin vowel-picker">
        <div className="vowel-picker-bar">
          <div className="vowel-picker-parts">
            {trigger('letter', <He>{s.letterForm}</He>, s.card.name, ui('vowels.letter').text)}
            <span className="vowel-picker-plus" aria-hidden="true">
              +
            </span>
            {trigger('vowel', <VowelDots vowel={vowel} />, vowel.name, ui('vowels.vowel-mark').text)}
          </div>
          {HARDENED.includes(letter) && (
            <Switch on={dagesh} onChange={setDagesh} label={ui('vowels.dagesh').text}>
              {ui('vowels.dagesh').text}
            </Switch>
          )}
          {letter === 'ש' && (
            // Sin on the left, the side its dot is on, as in the Shin and Sin demo: on is Shin, the dot on the right.
            <Switch on={dot === 'shin'} onChange={(on) => setDot(on ? 'shin' : 'sin')} label={ui('vowels.shin-dot').text} before={byLetter.get(pointed('ש', { dot: 'sin' }))?.name}>
              {byLetter.get(pointed('ש', { dot: 'shin' }))?.name}
            </Switch>
          )}
        </div>
        <div key={s.form} className="shin-sin-glyph">
          <RedVowel form={s.form} letter={s.letterForm} className="shin-sin-letter" />
        </div>
        <p className="vowel-builder-translit" aria-live="polite">
          <span className="translit-word">{s.translit}</span>
        </p>
        {s.silent && <RichText text={ui('vowels.sheva-silent').text.replaceAll('{translit}', s.silent)} className="vowel-builder-note" />}

        {open === 'letter' && (
          <PickerPopover
            title={ui('vowels.pick-letter').text}
            card={card}
            anchor={triggers.current.letter}
            onClose={close}
            letters
            note={unfit.length > 0 && <RichText text={ui('vowels.not-on').text.replaceAll('{vowel}', vowel.name)} className="vowel-picker-note" />}
          >
            {ALPHABET.map((l) => (
              <button
                key={l}
                type="button"
                className="vowel-picker-square vowel-picker-tile"
                aria-pressed={l === letter}
                disabled={!takesVowel(l, vowel)}
                aria-label={nameOf(l)}
                title={nameOf(l)}
                onClick={() => pickLetter(l)}
              >
                <RedVowel form={pointed(l, options(l), vowel)} letter={pointed(l, options(l))} />
              </button>
            ))}
          </PickerPopover>
        )}
        {open === 'vowel' && (
          <PickerPopover title={ui('vowels.pick-vowel').text} card={card} anchor={triggers.current.vowel} onClose={close}>
            {MARKS.map((v, i) => (
              <button key={v.name} type="button" className="vowel-picker-square vowel-picker-tile" aria-pressed={i === vowelIndex} onClick={() => pickVowel(i)}>
                <VowelDots vowel={v} />
              </button>
            ))}
          </PickerPopover>
        )}
      </div>
    </div>
  );
}

const HOLEM = 'ֹ';

/**
 * A vowel mark on its own, just its dots, in red, with its name over them. Holam
 * sits above its letter, so its name goes under it: where the name is shows
 * where the mark goes. The dots are drawn on Bet and cropped to just the dots
 * (see .vowel-dots-mark in styles.css).
 */
function VowelDots({ vowel }: { vowel: VowelEntry }) {
  const above = vowel.sign === HOLEM;
  return (
    <span className={above ? 'vowel-dots is-above' : 'vowel-dots'}>
      <span className="vowel-dots-name">{vowel.name}</span>
      <span className="vowel-dots-mark" aria-hidden="true">
        <He>{pointed('ב', {}, vowel)}</He>
      </span>
    </span>
  );
}

/**
 * An on/off switch: a track with a thumb that slides. `children` names the on
 * side, on the right; `before`, when given, names the off side, on the left.
 * Without either, what it switches is said beside it.
 */
export function Switch({ on, onChange, label, before, children }: { on: boolean; onChange: (on: boolean) => void; label: string; before?: string; children?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="vowel-switch" onClick={() => onChange(!on)}>
      {before && <span className={on ? 'vowel-switch-label' : 'vowel-switch-label is-on'}>{before}</span>}
      <span className="vowel-switch-track" aria-hidden="true">
        <span className="vowel-switch-thumb" />
      </span>
      {children && <span className={on || !before ? 'vowel-switch-label is-on' : 'vowel-switch-label'}>{children}</span>}
    </button>
  );
}

/**
 * A big panel of choices under the card's picker buttons, pointing at the one
 * that opened it. Like the sound changes' popover (SoundChanges.tsx), it closes
 * on Escape (which then doesn't leave the lesson) or a click outside it, and
 * picking a choice closes it too, with focus back on its button. Focus starts on
 * the choice that's picked; the arrow keys move between choices, not the
 * lesson's pages. The letters run left to right, like the alphabet chart.
 */
function PickerPopover({
  title,
  card,
  anchor,
  onClose,
  letters = false,
  note,
  children,
}: {
  title: string;
  card: RefObject<HTMLDivElement | null>;
  anchor: HTMLElement | null;
  onClose: (refocus: boolean) => void;
  /** The letter choices: more of them to a row. */
  letters?: boolean;
  note?: ReactNode;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  // Under its button, centered on the card but kept on screen, with its arrow on the button.
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current;
      const area = card.current?.getBoundingClientRect();
      const at = anchor?.getBoundingClientRect();
      if (!el || !area || !at) return;
      const margin = 8;
      const width = el.offsetWidth;
      const centered = area.width / 2 - width / 2;
      const left = Math.max(margin - area.left, Math.min(centered, window.innerWidth - margin - area.left - width));
      el.style.left = `${left}px`;
      el.style.top = `${at.bottom - area.top + 10}px`;
      el.style.setProperty('--arrow-x', `${at.left - area.left + at.width / 2 - left}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  });

  useEffect(() => {
    const picked = grid.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? grid.current?.querySelector<HTMLElement>('button:not(:disabled)');
    picked?.focus({ preventScroll: true });
    box.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Only when focus is in the card (or nowhere): elsewhere on the page Escape is the app's.
      const active = document.activeElement;
      if (active && active !== document.body && !card.current?.contains(active)) return;
      e.stopPropagation(); // caught on the way down, before the app's Esc = back
      onClose(true);
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // Its button's own click opens or closes it.
      if (box.current?.contains(target) || anchor?.contains(target)) return;
      onClose(false);
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  });

  const onKeyDown = (e: ReactKeyboardEvent) => {
    const tiles = Array.from(grid.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
    const at = tiles.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const cols = Math.max(1, tiles.filter((t) => t.offsetTop === tiles[0].offsetTop).length);
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    e.stopPropagation(); // not the lesson's ← and → between pages
    // Skip the letters this vowel doesn't go on.
    for (let i = at + by; i >= 0 && i < tiles.length; i += by) {
      if (!tiles[i].disabled) {
        tiles[i].focus();
        return;
      }
    }
  };

  return (
    <div ref={box} className="vowel-picker-pop" role="dialog" aria-label={title}>
      <p className="vowel-picker-pop-title">{title}</p>
      <div ref={grid} className={letters ? 'vowel-picker-grid is-letters' : 'vowel-picker-grid'} onKeyDown={onKeyDown}>
        {children}
      </div>
      {note}
    </div>
  );
}
