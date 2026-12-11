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
// `vowel-groups`: the same tiles, with Quality and Length toggles that sort them
// into rows and columns the way grammar books do (see VowelGroups below).
//
// `vowel-on-letter`: one card with a letter and a vowel mark on it, big, and how
// they read. Arrows on either side of the letter step through the letters the
// vowel goes on (and a swipe, or ← and →), and arrows under it step through the
// vowel marks (or ↑ and ↓). It has no sound. Bet, Kaf and Pe
// get the Without dagesh / With dagesh switch, and Shin the Shin / Sin one.
// `?vowel=Patah` picks the vowel it starts on.
//
// The vowel mark is drawn in red: the letter with its vowel in red, under the
// letter without it in ink, so only the vowel shows red (as in AbjadSteps).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Markdown, RichText } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { letters, vowels } from '../data/alphabet';
import { groupLayout, type Length } from '../data/vowelGroups';
import { PRONUNCIATIONS, soundKey, stepPronunciations, VOWEL_SOUNDS, vowelSoundFiles, type Pronunciation } from '../data/vowelSounds';
import { nfc } from '../engine/hebrew';
import { lettersFor, pointed, syllable, takesVowel, vowelMarks } from '../engine/vowelMarks';
import { DageshSwitch, HARDENED } from './DageshAlphabet';
import type { DemoProps } from './demos';
import { He } from './Hebrew';
import { LetterChart } from './LetterChart';
import { TourNav, useTourSteps } from './tour';
import { Translit } from './Translit';

const MARKS = vowelMarks(vowels);
const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
/** Alef is silent, so on it a vowel mark sounds like the vowel alone. */
const CARRIER = 'א';

/** `form` (a letter with its vowel mark) with the vowel in red; `letter` is the same letter without the vowel. */
export function RedVowel({ form, letter, className = '' }: { form: string; letter: string; className?: string }) {
  return (
    <He className={className}>
      <span className="red-vowel" aria-hidden="true">
        <span className="red-vowel-form">{form}</span>
        <span className="red-vowel-letter">{letter}</span>
      </span>
      <span className="visually-hidden">{form}</span>
    </He>
  );
}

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
 * switch, and two toggles that sort them the way grammar books do
 * (src/data/vowelGroups.ts): Quality puts them in a row per vowel (a, e, i, o,
 * u, and Shewa, which has none), Length in a column each for long, short and
 * extra-short, and both together make a table. The tiles slide to their new
 * places. Click a tile to hear it, as on the chart.
 */
export function VowelGroups({ alt }: DemoProps) {
  const sp = useSpeaker();
  const [pronunciation, setPronunciation] = useState<Pronunciation>('modern');
  const from = usePreviousPronunciation(pronunciation);
  const [byQuality, setByQuality] = useState(false);
  const [byLength, setByLength] = useState(false);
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
  const ours = useRef(false);
  useEffect(
    () => () => {
      if (ours.current) speaker.stop();
    },
    [],
  );
  const play = (name: string) => {
    ours.current = true;
    sp.speakEach([soundKey(pronunciation, name)], (index) => {
      if (index === null) ours.current = false;
      setPlaying(index === null ? null : name);
    });
  };

  const columns = `${byQuality ? 'auto ' : ''}repeat(${layout.width}, minmax(0, 6.5rem))`;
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
          <button type="button" className="vowel-groups-toggle" aria-pressed={byQuality} onClick={() => sortBy(() => setByQuality((q) => !q))}>
            {label('vowels.quality')}
          </button>
          <button type="button" className="vowel-groups-toggle" aria-pressed={byLength} onClick={() => sortBy(() => setByLength((l) => !l))}>
            {label('vowels.length')}
          </button>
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
                className={playing === v.name ? 'letter-tile playing' : 'letter-tile'}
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

export function VowelOnLetter({ alt, params }: DemoProps) {
  const [vowelIndex, setVowelIndex] = useState(() => startVowel(params.vowel));
  const [chosen, setLetter] = useState('ב');
  const [dagesh, setDagesh] = useState(true);
  const [dot, setDot] = useState<'shin' | 'sin'>('shin');
  /** Which way the last step went, so the new syllable slides in from that side. */
  const [slide, setSlide] = useState<'left' | 'right' | 'up' | 'down' | null>(null);
  const vowel = MARKS[vowelIndex];
  // A letter the vowel doesn't go on (Bet, after picking a hateph vowel) gives way to the first one it does.
  const letter = takesVowel(chosen, vowel) ? chosen : lettersFor(vowel)[0];
  const options = (l: string) => ({ dagesh: dagesh && HARDENED.includes(l), dot });
  const s = syllable(letter, options(letter), vowel, byLetter);

  // The letters this vowel goes on, in alphabet order, which runs right to left:
  // the next letter is on the left, as on a page of Hebrew.
  const valid = lettersFor(vowel);
  const at = valid.indexOf(letter);
  const around = <T,>(list: readonly T[], i: number) => list[(i + list.length) % list.length];
  const next = around(valid, at + 1);
  const previous = around(valid, at - 1);
  const nextVowel = around(MARKS, vowelIndex + 1);
  const previousVowel = around(MARKS, vowelIndex - 1);
  const nameOf = (l: string) => byLetter.get(pointed(l, options(l)))?.name ?? l;

  const stepLetter = (by: 1 | -1) => {
    setSlide(by === 1 ? 'left' : 'right');
    setLetter(around(valid, at + by));
  };
  const stepVowel = (by: 1 | -1) => {
    setSlide(by === 1 ? 'up' : 'down');
    setVowelIndex((vowelIndex + by + MARKS.length) % MARKS.length);
    setLetter(letter);
  };

  // ← and → step through the letters (← to the next, the way Hebrew reads), ↑ and ↓ through the vowels.
  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = { ArrowLeft: () => stepLetter(1), ArrowRight: () => stepLetter(-1), ArrowUp: () => stepVowel(-1), ArrowDown: () => stepVowel(1) }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation(); // not the lesson's ← and → between pages
    step();
  };

  // A swipe across the letter steps it too: swiping right brings in the letter on the left, the next one.
  const swipeFrom = useRef<number | null>(null);
  const onPointerDown = (e: ReactPointerEvent) => (swipeFrom.current = e.clientX);
  const onPointerUp = (e: ReactPointerEvent) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (from === null || Math.abs(e.clientX - from) < 40) return;
    stepLetter(e.clientX > from ? 1 : -1);
  };

  const chevron = (d: string) => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const LEFT = 'M15 5l-7 7 7 7';
  const RIGHT = 'M9 5l7 7-7 7';

  return (
    <div className="vowel-builder" role="group" aria-label={alt}>
      <Markdown copy={ui('vowels.hint')} className="vowel-builder-hint" />
      {/* Focusable, so the arrow keys work once it's clicked or tabbed to. */}
      <div className="shin-sin vowel-stepper" tabIndex={0} onKeyDown={onKeyDown}>
        <div className="vowel-builder-switch">
          {HARDENED.includes(letter) && <DageshSwitch dagesh={dagesh} onChange={setDagesh} />}
          {letter === 'ש' && (
            // Sin on the left, the side its dot is on, as in the Shin and Sin demo.
            <div className="segmented" role="group" aria-label="Letter">
              {(['sin', 'shin'] as const).map((d) => (
                <button key={d} type="button" aria-pressed={d === dot} onClick={() => setDot(d)}>
                  {byLetter.get(pointed('ש', { dot: d }))?.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="vowel-stepper-row">
          <button type="button" className="vowel-stepper-arrow" aria-label={`Next letter, ${nameOf(next)}`} title="Next letter (←)" onClick={() => stepLetter(1)}>
            {chevron(LEFT)}
            <He className="vowel-stepper-peek">{pointed(next, options(next))}</He>
          </button>
          <div className="vowel-stepper-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
            <div key={s.form} className={`shin-sin-glyph${slide ? ` is-from-${slide}` : ''}`}>
              <RedVowel form={s.form} letter={s.letterForm} className="shin-sin-letter" />
            </div>
          </div>
          <button
            type="button"
            className="vowel-stepper-arrow"
            aria-label={`Previous letter, ${nameOf(previous)}`}
            title="Previous letter (→)"
            onClick={() => stepLetter(-1)}
          >
            <He className="vowel-stepper-peek">{pointed(previous, options(previous))}</He>
            {chevron(RIGHT)}
          </button>
        </div>
        <div className="vowel-stepper-row vowel-stepper-vowels" role="group" aria-label="Vowel mark">
          <button
            type="button"
            className="vowel-stepper-arrow"
            aria-label={`Previous vowel mark, ${previousVowel.name}`}
            title="Previous vowel mark (↑)"
            onClick={() => stepVowel(-1)}
          >
            {chevron(LEFT)}
            <span className="vowel-stepper-peek-name">{previousVowel.name}</span>
          </button>
          <span className="vowel-stepper-vowel" aria-live="polite">
            {vowel.name}
          </span>
          <button type="button" className="vowel-stepper-arrow" aria-label={`Next vowel mark, ${nextVowel.name}`} title="Next vowel mark (↓)" onClick={() => stepVowel(1)}>
            <span className="vowel-stepper-peek-name">{nextVowel.name}</span>
            {chevron(RIGHT)}
          </button>
        </div>
        <p className="vowel-builder-translit" aria-live="polite">
          <span className="translit-word">{s.translit}</span>
        </p>
        <p className="vowel-builder-parts">
          <span>
            {s.card.name} {s.consonant ? <Translit text={s.consonant} /> : <span className="vowel-builder-silent">silent</span>}
          </span>
          <span aria-hidden="true">+</span>
          <span>
            {vowel.name} <Translit text={vowel.translit} />
          </span>
        </p>
        {s.silent && <RichText text={ui('vowels.shewa-silent').text.replaceAll('{translit}', s.silent)} className="vowel-builder-note" />}
      </div>
    </div>
  );
}
