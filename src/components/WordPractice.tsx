import { Children, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { findCopy, ui } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { progressThrough, RETRY_GAP, tooLongForLetter, typedBoth, typedName, type LessonItem } from '../engine/lessons';
import type { Copy } from '../engine/types';
import { hasHet } from '../engine/hetShortcut';
import {
  answerWord,
  asRead,
  findMixUp,
  findShapeReadings,
  isReadLeftToRight,
  isLetterQuestion,
  isRight,
  isRightWithVowels,
  isVowelLetter,
  isRoundOver,
  lookAlikeKey,
  mixUpReading,
  readingsOf,
  shownReadings,
  readLetters,
  specialCharacters,
  type LetterReading,
  type MixUp,
  type PointedPart,
  type WordItem,
  type WordLetter,
  type WordPractice,
  wordVowelsNote,
} from '../engine/words';
import { findFurtiveSwap, findPointedMixUp, findVowelSlip, isDivineNameSpelledOut, isLettersOnly, type VowelSlip } from '../engine/pointedWords';
import { He, PlayButton } from './Hebrew';
import { Translits } from './Translit';
import { VowelCompare } from './VowelCompare';
import { feedbackHead, isVariantMixUp, MixUpNote, TranslitAnswer, VariantNote, YodNote } from './TranslitAnswer';

/** The letter typed as an apostrophe (SHAPE_ALIKES); its note goes with it. */
const YOD = 'י';

interface Props {
  /** Over the bar: the lesson, or the page the words come after. */
  title: string;
  /** The round's questions, as it starts (startWordPractice, startLetterPractice or startPageWords). Read once. */
  start: () => WordPractice;
  /** Every word the practice can ask: the buttons under the box are for the characters these need. */
  words: WordItem[];
  /** Every letter an answer can read a letter as: for typed names, look-alikes and lining answers up. */
  known: LessonItem[];
  /** Groups of letters that are easy to misread for each other. */
  lookAlikes: string[][];
  /** Shown under the progress bar: in edit mode, the lesson section the words come from. */
  header?: ReactNode;
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

/**
 * One round of a words lesson: type each word's transliteration. Enter checks,
 * then Enter again continues; "I don't know" shows the answer straight away.
 * There's no score: the bar shows how far through the round you are, and a
 * missed word quietly comes back a few words later. After each answer, the word letter by
 * letter shows which letters were read right, with a small card for each of the others.
 */
export function WordPracticeSession({ title, start, words, known: knownItems, lookAlikes, header, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(start);
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  /** Answered with "I don't know". */
  const [gaveUp, setGaveUp] = useState(false);
  /** When the current word appeared, and how long it took to answer: the time spent reading it. */
  const shownAt = useRef(performance.now());
  const [readMs, setReadMs] = useState(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [practice.answered]);
  const specials = useMemo(() => specialCharacters(words), [words]);
  // Every letter taught so far, for spotting look-alike mix-ups and lining an answer up with the word's letters.
  const known = useMemo(
    () => knownItems.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })),
    [knownItems],
  );
  const vowelsNote = useMemo(() => wordVowelsNote(words), [words]);
  const item = practice.words[practice.answered];
  /** A letter on its own: missed earlier in the round and asked again, or any question in a letters practice. */
  const letterOnly = isLetterQuestion(practice);
  const answered = answer !== null;
  const right = answered && isRight(item, answer);
  // A word read with its vowels: its letters each carry their vowel (src/engine/pointedWords.ts).
  const pointed = !!item.pointed;
  const mixUp = answered && !right && !gaveUp ? (pointed ? findPointedMixUp : findMixUp)(item, answer, known, lookAlikes) : null;
  // One vowel read wrong, and everything else right: a near miss.
  const slip = answered && !right && !gaveUp && pointed && !mixUp ? findVowelSlip(item, answer, known) : null;
  // A furtive Patah read after its letter (`ruẖa` for רוּחַ): a near miss too.
  const furtive = answered && !right && !gaveUp && pointed && !mixUp && !slip ? findFurtiveSwap(item, answer) : null;
  // י typed as an apostrophe, which it looks like. (SHAPE_ALIKES has only י for now; its note is Yod's.)
  const shapes = answered && !right && !mixUp && !gaveUp ? findShapeReadings(item, answer) : null;
  // More about what the word means, for the few that need it, shown under the meaning.
  const wordNote = findCopy('word-notes.md', item.word);
  // Which question this is, out of all asked plus those left: a letter coming back adds one to the total.
  const progress = progressThrough(practice.answered, practice.words.length - practice.answered);

  const proceed = () => {
    if (!answered) return;
    // A missed word comes back a few words later. The letters it didn't read (all of them, after I don't know)
    // come back at the end of the round; a word read with its vowels doesn't ask a letter on its own.
    const missedLetters = right || pointed ? [] : gaveUp ? item.letters : readLetters(item, answer, known).filter((r) => !r.right).map((r) => r.letter);
    const after = answerWord(practice, right, RETRY_GAP, gaveUp ? undefined : readMs, missedLetters);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setAnswer(null);
    setGaveUp(false);
  };

  /**
   * Right but for vowels or the order (left to right), or (for a letter on
   * its own) the letter's name or both of its transliterations at once typed:
   * say why, and they try again.
   */
  const sendBack = (typed: string) => {
    if (letterOnly && isRight(item, typed)) return null;
    // The letters without their vowels, as every practice before this one: the vowels count here.
    // God's name read by its letters (`yehvah`): it's read as another word, which is knowing the custom.
    if (isDivineNameSpelledOut(item, typed)) return (
        <div data-testid="word-divine-name">
          <Markdown copy={ui('quiz.word-divine-name')} />
        </div>
      );
    if (pointed) return isLettersOnly(item, typed) ? (
        <div data-testid="word-letters-only">
          <Markdown copy={ui('quiz.word-letters-only')} />
        </div>
      ) : null;
    if (letterOnly && typedBoth(typed, item.letters[0])) return <Markdown copy={ui('quiz.letter-both')} />;
    const name = letterOnly ? typedName(typed, knownItems) : null;
    if (name) return <Markdown copy={ui('quiz.letter-name')} />;
    // A vowel letter on its own (וֹ) is written with a vowel, so there's no "no vowels" note for it.
    if (!(letterOnly && isVowelLetter(item.letters[0])) && isRightWithVowels(item, typed)) return (
        <div data-testid="word-vowels">
          <Markdown copy={ui(letterOnly ? 'quiz.letter-vowels' : vowelsNote)} />
        </div>
      );
    if (isReadLeftToRight(item, typed)) return (
        <div data-testid="word-reversed">
          <Markdown copy={ui('quiz.word-reversed')} />
        </div>
      );
    return null;
  };

  return (
    <div className="session lesson">
      <div className="session-bar">
        <span className="mode-badge">{title}</span>
        <span className="count" data-testid="progress">
          {progress.current} / {progress.total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * progress.fraction}%` }} />
      </div>
      {header}
      <div className="card quiz-card word-card" data-answer={item.translit} data-question={letterOnly ? 'letter' : 'word'}>
        <Markdown copy={ui(letterOnly ? 'quiz.translit-prompt' : 'quiz.word-prompt')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
          {/* What it means comes with a right answer: a little exposure each time, no drilling. */}
          {/* Hidden from screen readers here: the feedback below reads it out with the rest. */}
          {right && item.gloss && (
            <div className="card-meaning" data-testid="word-meaning" lang="en" aria-hidden="true">
              <p>{item.gloss}</p>
              {/* A word whose meaning needs a little more said (src/content/word-notes.md). */}
              {wordNote && <Markdown copy={wordNote} className="card-meaning-note" />}
            </div>
          )}
        </div>
        <TranslitAnswer
          key={practice.answered}
          answer={answer}
          right={right}
          specials={specials}
          het={hasHet(item.translit)}
          sendBack={sendBack}
          tooLong={letterOnly ? (typed) => tooLongForLetter(typed, knownItems) : undefined}
          onAnswer={(typed) => {
            setReadMs(performance.now() - shownAt.current);
            setAnswer(typed);
          }}
          onGiveUp={() => {
            setGaveUp(true);
            setAnswer('');
          }}
          onContinue={proceed}
          onExit={onExit}
        />
        {answered && (
          <WordFeedback
            item={item}
            answer={answer}
            readable={known}
            right={right}
            gaveUp={gaveUp}
            letterOnly={letterOnly}
            mixUp={mixUp}
            slip={slip}
            furtive={furtive}
            shapes={!!shapes}
            note={wordNote}
          />
        )}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

export function WordFeedback({
  item,
  answer,
  readable,
  right,
  gaveUp,
  letterOnly,
  mixUp,
  slip,
  furtive,
  shapes,
  note,
  compare = false,
}: {
  item: WordItem;
  answer: string;
  /** Every letter the answer could have read a letter as (see readLetters). */
  readable: WordLetter[];
  right: boolean;
  /** Answered with "I don't know": nothing typed, so no marked letters, just a note for every letter. */
  gaveUp: boolean;
  /** A letter asked on its own: no letter-by-letter row, its note (if missed) says it all. */
  letterOnly: boolean;
  mixUp: MixUp | null;
  /** One vowel read wrong, in a word read with its vowels. */
  slip: VowelSlip | null;
  /** A furtive Patah read after its letter. */
  furtive: PointedPart | null;
  /** Yod typed as an apostrophe. */
  shapes: boolean;
  /** More about what the word means (src/content/word-notes.md), if it has any. */
  note?: Copy;
  /** Where nothing else on the screen shows what was typed: a miss shows it, struck out, right above how the word reads (TypedCompare). */
  compare?: boolean;
}) {
  const readings = readLetters(item, answer, readable);
  // As the answer read it (v for ב, if that's what was typed); a letter on its own shows every reading.
  const shown = letterOnly ? shownReadings(item.letters[0]).join(' or ') : asRead(readings);
  // A note for each letter to look at again, once each, in reading order.
  const seen = new Set<string>();
  const toLearn = readings
    .filter((r) => gaveUp || !r.right)
    .map((r) => r.letter)
    .filter((l) => !seen.has(l.letter) && seen.add(l.letter));
  // A near miss is explained in its letter's note (or on its own, should that letter have lined up as read right).
  const mixUpAt = mixUp && mixUpReading(item, readings, mixUp)?.letter.letter;
  const yodNoted = shapes && seen.has(YOD);
  // A vowel read wrong, or a furtive Patah read after its letter, is explained in that letter's note too (or on its own, if it has none).
  const slipAt = slip && item.letters[slip.index].letter;
  const furtiveAt = furtive && item.letters[item.pointed!.parts.indexOf(furtive)]?.letter;
  return (
    <div className={`feedback ${right ? 'right' : gaveUp ? 'shown' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{gaveUp ? "Here's how it reads" : feedbackHead(right, !!mixUp || !!slip || !!furtive || shapes)}</p>
      {compare && !right && !gaveUp ? (
        <TypedCompare item={item} answer={answer} readings={readings} />
      ) : (
        <p className="word-answer">
          <He className="inline-he">{item.word}</He> is <strong className="word-translit">{shown}</strong>
        </p>
      )}
      {/* The meaning shows under the word, outside this status region: said here too, so screen readers announce it. */}
      {right && item.gloss && (
        <div className="visually-hidden" lang="en">
          <Markdown copy={ui('quiz.word-meaning-lead')} />
          <p>{item.gloss}</p>
          {note && <Markdown copy={note} />}
        </div>
      )}
      {/* Letter by letter, right to left like the word, each marked. After "I don't know" the notes below have it all.
          The divine name is read as another word, so there are no letters to break it into. */}
      {!gaveUp && !letterOnly && !item.pointed?.divine && (
        <ol className="breakdown" dir="rtl" aria-label="Letter by letter">
          {readings.map((r, i) => (
            <BreakdownLetter key={i} reading={r} />
          ))}
        </ol>
      )}
      {mixUp && !mixUpAt && <MixUpNote mixUp={mixUp} />}
      {slip && !(slipAt && seen.has(slipAt)) && <VowelSlipNote item={item} slip={slip} />}
      {furtive && !(furtiveAt && seen.has(furtiveAt)) && <FurtiveNote item={item} part={furtive} />}
      {shapes && !yodNoted && <YodNote />}
      {item.pointed?.divine && toLearn.length > 0 && <DivineNameNote item={item} />}
      {!item.pointed?.divine && toLearn.length > 0 && (
        <ul className="letter-notes" dir="rtl" aria-label="Letters to look at again" data-testid="letter-notes">
          {toLearn.map((l) => (
            <li key={l.letter}>
              <LetterNote
                letter={l}
                mixUp={mixUpAt === l.letter ? mixUp : null}
                yod={shapes && l.letter === YOD}
              >
                {slip && slipAt === l.letter && (
                  <>
                    <VowelSlipNote item={item} slip={slip} />
                    {/* Its vowel mark beside the ones that say what was typed, as Sight Reading Syllables shows it. Not a
                        kamats katan, which is an exception rather than a mark to tell apart, or a furtive Patah, said first. */}
                    {slip.part.vowel && slip.part.vowel.name !== KAMATS_KATAN && !slip.part.furtive && (
                      <VowelCompare form={l.letter} part={slip.part} typed={slip.typed} />
                    )}
                  </>
                )}
                {furtive && furtiveAt === l.letter && <FurtiveNote item={item} part={furtive} />}
              </LetterNote>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * What was typed, struck out, and how the word reads right under it. The two
 * line up letter by letter (as readLetters lines the answer up), so what's off
 * stands out in both, and a letter left out is a gap over the one that was
 * missing. The divine name isn't read by its letters, so it's one piece.
 */
function TypedCompare({ item, answer, readings }: { item: WordItem; answer: string; readings: LetterReading[] }) {
  // A letter that's silent here and typed as nothing takes up no room.
  const pieces = readings.map((r) => ({ typed: r.typed, reads: asRead([r]), right: r.right })).filter((p) => p.typed || p.reads);
  return (
    <div className="typed-compare" data-testid="typed-compare">
      <div className="visually-hidden">
        <RichText text={ui('phrases.typed').text.trim().replaceAll('{typed}', answer)} />
        <p>
          <He>{item.word}</He> is {asRead(readings)}
        </p>
      </div>
      <div className="typed-compare-rows" dir="ltr" lang="en" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${pieces.length}, auto)` }}>
        {pieces.map((p, i) => (
          <s key={`typed ${i}`} className={p.right ? undefined : 'off'}>
            {p.typed}
          </s>
        ))}
        {pieces.map((p, i) => (
          <strong key={`reads ${i}`} className={p.right ? undefined : 'off'}>
            {p.reads}
          </strong>
        ))}
      </div>
    </div>
  );
}

/**
 * One letter of the breakdown: read right (a check), or not, with what was
 * typed for it underneath. Over that, every way it's written (b/v for ב),
 * the one typed first when it's right (s/sh for ש typed s). One that's right but
 * not shown (shownReadings) is there only if it was typed.
 */
function BreakdownLetter({ reading }: { reading: LetterReading }) {
  const { letter, typed, right } = reading;
  const state = right ? 'right' : 'missed';
  const readings = shownReadings(letter);
  // A letter that can go untyped in a word read with its vowels (the yod in אֱלֹהִים) shows that as a dash.
  const ways = (right ? [typed, ...readings.filter((r) => r !== typed)] : readings).map((r) => r || '–');
  const written = ways.join('/');
  const label = right ? `${letter.name}, ${written}: read right` : `${letter.name}, ${written}: you typed ${typed || 'nothing'}`;
  return (
    <li className={state} data-state={state} title={letter.name} aria-label={label}>
      <He>{letter.letter}</He>
      {/* A long one (sha/shsha) can break after a slash, to fit its tile on a phone. A
          zero-width space, not <wbr>, which Chrome breaks at even where the line mustn't. */}
      <span className="breakdown-translit" dir="ltr">
        {ways.join('/\u200B')}
      </span>
      {state === 'right' && (
        <span className="breakdown-mark" aria-hidden="true">
          ✓
        </span>
      )}
      {state === 'missed' && (
        <span className="breakdown-typed" dir="ltr" aria-hidden="true">
          {typed || '–'}
        </span>
      )}
    </li>
  );
}

/**
 * A letter to look at again: its name (to hear), its transliteration and how
 * to say it, then why it was a near miss, if it was: read as its look-alike
 * (and the hint telling them apart), or Yod typed as an apostrophe.
 */
export function LetterNote({
  letter,
  mixUp,
  yod,
  children,
}: {
  letter: WordLetter;
  mixUp: MixUp | null;
  yod: boolean;
  /** Any other reason it was missed, where the look-alike would go. */
  children?: ReactNode;
}) {
  const hint = mixUp && findCopy('look-alikes.md', lookAlikeKey(mixUp.letter.letter, mixUp.readAs.letter));
  return (
    <div className="letter-note" dir="ltr" data-letter={letter.letter}>
      <He className="letter-note-glyph">{letter.letter}</He>
      <div className="letter-note-body">
        <p className="letter-note-name">
          {letter.name}
          {letter.hebrewName && <PlayButton text={letter.hebrewName} label={`Say ${letter.name}`} />}
        </p>
        <p className="letter-note-sound">
          <Translits boxed readings={shownReadings(letter)} /> {letter.sound}
        </p>
        {mixUp && (
          <div className="letter-note-why" data-testid="word-mixup">
            <p>You read it as {mixUp.readAs.name}:</p>
            {/* The two side by side, the same size, so the difference shows. */}
            <div className="compare">
              <figure>
                <He>{mixUp.letter.letter}</He>
                <figcaption>
                  {mixUp.letter.name} <span className="word-translit">{shownReadings(mixUp.letter).join('/')}</span>
                </figcaption>
              </figure>
              <figure className="yours">
                <He>{mixUp.readAs.letter}</He>
                <figcaption>
                  {mixUp.readAs.name} <span className="word-translit">{readingsOf(mixUp.readAs).join('/')}</span>
                </figcaption>
              </figure>
            </div>
            {isVariantMixUp(mixUp) && <VariantNote mixUp={mixUp} />}
            {hint && <Markdown copy={hint} />}
          </div>
        )}
        {yod && (
          <div className="letter-note-why">
            <YodNote />
          </div>
        )}
        {hasContent(children) && <div className="letter-note-why">{children}</div>}
      </div>
    </div>
  );
}

const KAMATS_KATAN = 'Kamats katan';

/** Whether any of a note's children shows something (a `false` from `{x && …}` doesn't). */
function hasContent(children: ReactNode): boolean {
  return Children.toArray(children).length > 0;
}

/** "You read בָּ as `be`. Kamats is `a`.": the one vowel read wrong, and what it is. A vowel letter (וֹ) is its own vowel. */
export function VowelSlipNote({ item, slip }: { item: WordItem; slip: VowelSlip }) {
  const { part } = slip;
  const blanks: Record<string, string> = {
    letter: item.letters[slip.index].letter,
    typed: !part.vowel ? slip.typed : part.furtive ? slip.typed + part.letter.translit : part.letter.translit + slip.typed,
    // It starts a sentence.
    vowel: part.furtive ? 'Furtive Patah' : (part.vowel ?? part.letter).name,
    translit: (part.vowel ?? part.letter).translit,
  };
  // A vowel left out (or a silent letter's, typed as nothing) can't be shown as what was typed.
  // A kamats katan read as something else: say it's an exception, a word where Kamats isn't `a`.
  const katan = part.vowel?.name === KAMATS_KATAN;
  const leftOut = part.vowel ? 'quiz.word-vowel-left-out' : 'quiz.word-vowel-letter-left-out';
  const key = !slip.typed ? leftOut : katan ? 'quiz.word-kamats-katan' : 'quiz.word-vowel-slip';
  const text = Object.entries({ ...blanks, word: item.word }).reduce((t, [blank, value]) => t.replaceAll(`{${blank}}`, value), ui(key).text);
  return (
    <div className="word-mixup" data-testid="word-vowel-slip">
      <RichText text={text} />
    </div>
  );
}

/**
 * "This one isn't sounded out…": God's name, missed. It's read as another word,
 * so there are no letters to look at again, just the custom.
 */
export function DivineNameNote({ item }: { item: WordItem }) {
  const name = item.letters[0];
  const text = ui('quiz.word-divine-name-miss').text.replaceAll('{word}', item.word).replaceAll('{answer}', name.translit).replaceAll('{meaning}', name.sound ?? '');
  return (
    <div className="word-mixup" data-testid="word-divine-name-miss">
      <RichText text={text} />
    </div>
  );
}

/** "That Patah at the end is a furtive one…": a furtive Patah read after its letter. */
export function FurtiveNote({ item, part }: { item: WordItem; part: PointedPart }) {
  const text = ui('quiz.word-furtive').text.replaceAll('{letter}', part.letter.letter).replaceAll('{answer}', item.translit);
  return (
    <div className="word-mixup" data-testid="word-furtive">
      <RichText text={text} />
    </div>
  );
}
