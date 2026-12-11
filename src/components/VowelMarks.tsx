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
// `vowel-on-letter`: pick a vowel mark, then any letter it goes on, and see the
// two together, big, with how it reads. It has no sound. Bet, Kaf and Pe
// get the Without dagesh / With dagesh switch, and Shin the Shin / Sin one.
// `?vowel=Patah` picks the vowel it starts on.
//
// The vowel mark is drawn in red: the letter with its vowel in red, under the
// letter without it in ink, so only the vowel shows red (as in AbjadSteps).

import { useMemo, useState } from 'react';
import { Markdown, RichText } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import { speaker } from '../audio/speaker';
import { letters, vowels } from '../data/alphabet';
import { PRONUNCIATIONS, soundKey, stepPronunciations, VOWEL_SOUNDS, vowelSoundFiles, type Pronunciation } from '../data/vowelSounds';
import { nfc } from '../engine/hebrew';
import { lettersFor, pointed, syllable, takesVowel, vowelMarks } from '../engine/vowelMarks';
import type { VowelEntry } from '../engine/types';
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

  // The pronunciation shown before this one, while its sounds animate into this
  // one's; the ones that changed stay highlighted until the next change.
  const [shown, setShown] = useState(pronunciation);
  const [from, setFrom] = useState<Pronunciation | null>(null);
  if (shown !== pronunciation) {
    setFrom(shown);
    setShown(pronunciation);
  }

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

const startVowel = (name: string | undefined) => Math.max(0, MARKS.findIndex((v) => v.name.toLowerCase() === name?.toLowerCase()));

export function VowelOnLetter({ alt, params }: DemoProps) {
  const [vowelIndex, setVowelIndex] = useState(() => startVowel(params.vowel));
  const [chosen, setLetter] = useState('ב');
  const [dagesh, setDagesh] = useState(true);
  const [dot, setDot] = useState<'shin' | 'sin'>('shin');
  const vowel = MARKS[vowelIndex];
  // A letter the vowel doesn't go on (Bet, after picking a hateph vowel) gives way to the first one it does.
  const letter = takesVowel(chosen, vowel) ? chosen : lettersFor(vowel)[0];
  const options = (l: string) => ({ dagesh: dagesh && HARDENED.includes(l), dot });
  const s = syllable(letter, options(letter), vowel, byLetter);

  const pickVowel = (i: number) => {
    setVowelIndex(i);
    setLetter(letter);
  };
  /** A vowel's button shows it on the letter picked, or on Alef if it doesn't go there. */
  const onLetter = (v: VowelEntry) => (takesVowel(letter, v) ? letter : CARRIER);

  return (
    <div className="vowel-builder" role="group" aria-label={alt}>
      <Markdown copy={ui('vowels.hint')} className="vowel-builder-hint" />
      <div className="vowel-builder-picks vowel-builder-vowels" role="group" aria-label="Vowel mark">
        {MARKS.map((v, i) => {
          const l = onLetter(v);
          return (
            <button key={v.name} type="button" className="vowel-builder-pick" aria-pressed={i === vowelIndex} onClick={() => pickVowel(i)}>
              <RedVowel form={pointed(l, options(l), v)} letter={pointed(l, options(l))} />
              <span className="vowel-builder-pick-name">{v.name}</span>
            </button>
          );
        })}
      </div>
      <div className="vowel-builder-picks vowel-builder-letters" role="group" aria-label="Letter">
        {lettersFor(vowel).map((l) => (
          <button
            key={l}
            type="button"
            className="vowel-builder-pick"
            aria-pressed={l === letter}
            title={byLetter.get(pointed(l, options(l)))?.name}
            onClick={() => setLetter(l)}
          >
            <RedVowel form={pointed(l, options(l), vowel)} letter={pointed(l, options(l))} />
          </button>
        ))}
      </div>
      <div className="shin-sin vowel-builder-result">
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
        <div className="shin-sin-glyph">
          <RedVowel form={s.form} letter={s.letterForm} className="shin-sin-letter" />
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
