// Sight Reading Syllables: type a word's transliteration a syllable at a time,
// with a hyphen between syllables (src/engine/syllableReading.ts). It goes like
// Sight Reading (WordPractice.tsx): the same rounds, box and buttons, and a
// missed word quietly comes back a few words later.
//
// After every answer, right or not, the word plays, and each syllable lights up
// as it's said. Auto-play, beside Replay, turns that off (src/audio/wordAutoPlay.ts);
// Replay still plays it.
//
// What an answer got wrong is a card each, all laid out like a look-alike's: the
// letter and how it reads, then the right reading and the one typed side by side,
// and why. Its sounds come first (findMisses), and where it's split once they're right.

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isWordAutoPlayOn, setWordAutoPlay } from '../audio/wordAutoPlay';
import { speaker } from '../audio/speaker';
import { syllableAt } from '../audio/syllableTimes';
import { useSpeaker } from '../audio/useSpeaker';
import { findCopy, ui } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { vowels } from '../data/alphabet';
import { hasHet } from '../engine/hetShortcut';
import { nfc } from '../engine/hebrew';
import { progressThrough, RETRY_GAP, type LessonItem } from '../engine/lessons';
import {
  findMisses,
  findUndoubled,
  isUnsplit,
  isVowelless,
  markSyllables,
  readSplit,
  syllablesOff,
  typedSpan,
  typedSyllables,
  withFullDoubles,
  type Miss,
  type Span,
  type SplitReading,
} from '../engine/syllableReading';
import { hasDoubled, hasSheva, isHardened, shevaReason, splitTranslit, splitWord, syllablesIn, type SplitNote, type SplitPart, type SplitWord } from '../engine/syllables';
import { answerWord, isRoundOver, readingsOf, specialCharacters, type WordItem, type WordLetter, type WordPractice } from '../engine/words';
import { shevaWhy } from './DoubledOrNot';
import { He, SpeakerIcon } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { noteText, SyllableRow, withoutVowel } from './SyllableSplit';
import { feedbackHead, TranslitAnswer } from './TranslitAnswer';
import { Switch } from './VowelMarks';
import { LetterNote, VowelSlipNote } from './WordPractice';

/** How to split a word, in the note for one typed in one piece: never the word being asked. */
const EXAMPLES = [
  { word: nfc('הָאָרֶץ'), text: "הָאָרֶץ `ha-'a-rets`" },
  { word: nfc('בְּרֵאשִׁית'), text: 'בְּרֵאשִׁית `be-re-shit`' },
];

interface Props {
  title: string;
  /** The round's words, as it starts. Read once. */
  start: () => WordPractice;
  /** Every word the practice can ask, for the buttons under the box. */
  words: WordItem[];
  /** Every letter an answer can read a letter as. */
  known: LessonItem[];
  /** Groups of letters that are easy to misread for each other. */
  lookAlikes: string[][];
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

export function SyllableReadingSession({ title, start, words, known: knownItems, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(start);
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  /** Answered with "I don't know". */
  const [gaveUp, setGaveUp] = useState(false);
  /** The syllable being said, while the word plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const [autoPlay, setAutoPlay] = useState(isWordAutoPlayOn);
  const shownAt = useRef(performance.now());
  const [readMs, setReadMs] = useState(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [practice.answered]);
  const specials = useMemo(() => [...specialCharacters(words), { char: '-' }], [words]);
  const known = useMemo(() => knownItems.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })), [knownItems]);
  const item = practice.words[practice.answered];
  const word = useMemo(() => splitWord(item), [item]);
  const answered = answer !== null;
  /** The answer as it's read. */
  const read = answered ? withFullDoubles(word, answer) : '';
  const split = answered && !gaveUp ? readSplit(item, word, read) : null;
  const right = !!split?.right;
  const progress = progressThrough(practice.answered, practice.words.length - practice.answered);

  const play = () => speaker.speakTimed(item.word, (seconds) => setSaying(seconds === null ? null : syllableAt(item.word, seconds)));
  const toggleAutoPlay = () => {
    if (autoPlay) speaker.stop();
    setWordAutoPlay(!autoPlay);
    setAutoPlay(!autoPlay);
  };
  /** Shows the feedback and says the word: right here, in the key press or tap, as some browsers only play sound from one. */
  const show = (typed: string) => {
    setAnswer(typed);
    if (autoPlay) play();
  };

  const proceed = () => {
    if (!answered) return;
    speaker.stop();
    const after = answerWord(practice, right, RETRY_GAP, gaveUp ? undefined : readMs);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setAnswer(null);
    setGaveUp(false);
  };

  /** The Hebrew read right but the task misread: say so, and they try again. */
  const sendBack = (typed: string) => {
    if (isUnsplit(item, word, withFullDoubles(word, typed))) {
      const example = EXAMPLES.find((e) => e.word !== item.word)!.text;
      return (
        <div data-testid="word-unsplit">
          <RichText text={ui('by-syllable.unsplit').text.replaceAll('{example}', example)} />
        </div>
      );
    }
    return isVowelless(item, word, typed) ? (
      <div data-testid="word-letters-only">
        <Markdown copy={ui('quiz.word-letters-only')} />
      </div>
    ) : null;
  };

  // Once answered, S plays the word again and M turns auto-play on or off. The answer box still has focus, but takes no more typing.
  useEffect(() => {
    if (!answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (isTypingTarget(e.target) && !(e.target as HTMLInputElement).readOnly) return;
      const key = e.key.toLowerCase();
      if (key !== 's' && key !== 'm') return;
      e.preventDefault();
      if (key === 'm') toggleAutoPlay();
      else if (speaker.canPlay(item.word)) play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const wordNote = findCopy('word-notes.md', item.word);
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
      <div className="card quiz-card word-card syllable-reading" data-answer={splitTranslit(word)} data-question="word">
        <Markdown copy={ui('by-syllable.prompt')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
          {right && item.gloss && (
            <div className="card-meaning" data-testid="word-meaning" lang="en" aria-hidden="true">
              <p>{item.gloss}</p>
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
          onAnswer={(typed) => {
            setReadMs(performance.now() - shownAt.current);
            show(typed);
          }}
          onGiveUp={() => {
            setGaveUp(true);
            show('');
          }}
          onContinue={proceed}
          onExit={onExit}
        />
        {answered && (
          <SyllableFeedback item={item} word={word} answer={read} gaveUp={gaveUp} split={split} known={known} lookAlikes={lookAlikes} saying={saying}>
            <SoundButtons text={item.word} autoPlay={autoPlay} onReplay={play} onToggle={toggleAutoPlay} />
          </SyllableFeedback>
        )}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue
        {answered && (
          <>
            {' '}
            · <kbd>S</kbd> replay · <kbd>M</kbd> auto-play on or off
          </>
        )}{' '}
        · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

/** Above the intro's Start button: the same Auto-play as under each word, to turn off before anything plays. */
export function AutoPlayCard() {
  const [on, setOn] = useState(isWordAutoPlayOn);
  return (
    <div className="auto-play-card" data-testid="auto-play-card">
      <span className={`auto-play-card-icon ${on ? 'on' : ''}`}>{on ? <SpeakerIcon /> : <SpeakerOffIcon />}</span>
      <Markdown copy={ui(on ? 'by-syllable.auto-play-card-on' : 'by-syllable.auto-play-card-off')} />
      <Switch
        on={on}
        label={ui('by-syllable.auto-play').text.trim()}
        onChange={(next) => {
          setWordAutoPlay(next);
          setOn(next);
        }}
      />
    </div>
  );
}

/** Under the syllables: play the word again, and whether it plays by itself after an answer. */
function SoundButtons({ text, autoPlay, onReplay, onToggle }: { text: string; autoPlay: boolean; onReplay: () => void; onToggle: () => void }) {
  const playable = useSpeaker().canPlay(text);
  // Keep focus in the answer box, so Enter still continues.
  const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();
  return (
    <div className="word-sound">
      <button type="button" className="sr-replay" data-testid="word-replay" disabled={!playable} onMouseDown={keepFocus} onClick={onReplay}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {ui('by-syllable.replay').text.trim()}
      </button>
      <button type="button" className={`sr-replay word-auto-play ${autoPlay ? 'on' : ''}`} data-testid="word-auto-play" onMouseDown={keepFocus} onClick={onToggle}>
        {autoPlay ? <SpeakerIcon /> : <SpeakerOffIcon />}
        {ui(autoPlay ? 'by-syllable.auto-play-on' : 'by-syllable.auto-play-off').text.trim()}
      </button>
    </div>
  );
}

const SpeakerOffIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** How many letters off get their whole card, with what each was read as beside it: more than this is too much to read. */
const EXPLAINED = 2;

/** How the word reads, its syllables (lighting up as they're said), the sound buttons (`children`), then a card on each thing that was off and why. */
function SyllableFeedback({
  item,
  word,
  answer,
  gaveUp,
  split,
  known,
  lookAlikes,
  saying,
  children,
}: {
  item: WordItem;
  word: SplitWord;
  answer: string;
  gaveUp: boolean;
  /** How the answer splits the word, when its sounds are right. */
  split: SplitReading | null;
  known: WordLetter[];
  lookAlikes: string[][];
  saying: number | null;
  children: ReactNode;
}) {
  const right = !!split?.right;
  const found = !gaveUp && !split ? findMisses(item, word, answer, known, lookAlikes) : null;
  const misses = found?.misses ?? (split && !right ? findUndoubled(word, split, answer) : []);
  /** The splits that are off for any reason but a doubled letter, which has its own card. */
  const elsewhere = split && !right ? split.notes.filter((n) => n.kind !== 'beside-doubled' && n.kind !== 'missing-doubled') : [];
  // As it was typed when it's right: the Yod of `e-lo-hiym` can be there or not.
  const typed = typedSyllables(answer);
  const syllables = syllablesIn(word).map((s, i) => (right ? { ...s, translit: typed[i] } : s));
  const marks = right || gaveUp ? null : (markSyllables(item, word, answer) ?? syllablesOff(word, misses).map((off) => (off ? '' : undefined)));

  const rules = gaveUp ? [ui(hasDoubled([word]) ? 'split.rule-doubled' : 'split.rule').text, ...(hasSheva(word) ? [ui('split.rule-sheva').text] : [])] : [];
  // Each letter once, however many times it's in the word.
  const cards = misses.filter((m, i) => misses.findIndex((o) => o.kind === m.kind && item.letters[o.at].letter === item.letters[m.at].letter) === i);
  const brief = cards.length > EXPLAINED;
  return (
    <div className={`feedback ${right ? 'right' : gaveUp ? 'shown' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{gaveUp ? "Here's how it reads" : feedbackHead(right, !!split || !!found?.near)}</p>
      <p className="word-answer">
        <He className="inline-he">{word.word}</He> is <strong className="word-translit">{syllables.map((s) => s.translit).join('-')}</strong>
      </p>
      {/* The meaning shows under the word, outside this status region: said here too, so screen readers announce it. */}
      {right && item.gloss && (
        <div className="visually-hidden" lang="en">
          <Markdown copy={ui('quiz.word-meaning-lead')} />
          <p>{item.gloss}</p>
        </div>
      )}
      <SyllableRow plain syllables={syllables} saying={saying} marks={marks} />
      {children}
      {rules.map((text) => (
        <RichText key={text} text={text} className="split-note" />
      ))}
      {cards.length > 0 && (
        <ul className={`letter-notes ${brief ? '' : 'explained'}`} dir="rtl" aria-label="Letters to look at again" data-testid="letter-notes">
          {cards.map((miss) => (
            <li key={`${miss.kind} ${miss.at}`}>
              <MissCard item={item} word={word} miss={miss} brief={brief} />
            </li>
          ))}
        </ul>
      )}
      {split && !right && (elsewhere.length > 0 || misses.length === 0) && <SplitCompare word={word} split={split} notes={elsewhere} typed={typed} />}
    </div>
  );
}

/**
 * A letter to look at again: how it reads here, then what it was read as, the
 * two side by side, and why it's the one and not the other. `brief` leaves that
 * out, but for a Sheva or a doubled letter, which are what this practice is about.
 */
function MissCard({ item, word, miss, brief }: { item: WordItem; word: SplitWord; miss: Miss; brief: boolean }) {
  const part = word.parts[miss.at];
  const letter = asSaidHere(item.letters[miss.at], part);
  const bareName = item.pointed!.parts[miss.at].letter.name;
  if (miss.kind === 'sheva') {
    return (
      <LetterNote letter={letter} mixUp={null} yod={false}>
        <Markdown copy={ui(miss.vocal ? 'by-syllable.sheva-as-silent' : 'by-syllable.sheva-as-vocal')} />
        <Compare right={<SpanFigure span={miss.right} sheva={miss.vocal ? 'vocal' : 'silent'} />} yours={<SpanFigure span={miss.typed} sheva={miss.vocal ? 'silent' : 'vocal'} />} />
        <RichText text={whyShevaAt(word, miss.at)} />
      </LetterNote>
    );
  }
  if (miss.kind === 'doubled') {
    return (
      <LetterNote letter={letter} mixUp={null} yod={false}>
        <Markdown copy={ui(miss.doubles ? 'by-syllable.kept-together' : 'by-syllable.typed-twice')} />
        <Compare right={<SpanFigure span={miss.right} />} yours={<SpanFigure span={miss.typed} />} />
        <RichText text={whyDoubledAt(word, miss.at, bareName)} />
      </LetterNote>
    );
  }
  if (brief || miss.kind === 'other') return <LetterNote letter={letter} mixUp={null} yod={false} />;
  if (miss.kind === 'look-alike') return <LetterNote letter={letter} mixUp={miss.mixUp} yod={false} />;
  if (miss.kind === 'letter') {
    return (
      <LetterNote letter={letter} mixUp={null} yod={false}>
        <RichText text={ui('by-syllable.letter-as').text.replaceAll('{typed}', miss.typed)} />
        <Compare
          right={<FormsFigure forms={[miss.letter.letter]} name={miss.letter.name} translit={miss.letter.translit || '–'} />}
          yours={<FormsFigure forms={miss.readAs.map((l) => l.letter)} name={miss.readAs.map((l) => l.name).join(', ')} translit={miss.typed} />}
        />
      </LetterNote>
    );
  }
  const { vowel } = miss.part;
  const bare = miss.part.letter;
  // With its dagesh, so the vowel mark is all that's different.
  const form = withoutVowel(letter.letter);
  // A kamats katan is an exception, not a vowel mark to tell apart from another: its note says so. A vowel letter (וֹ) has no mark to take off.
  if (!vowel || vowel.name === KAMATS_KATAN) {
    return (
      <LetterNote letter={letter} mixUp={null} yod={false}>
        <VowelSlipNote item={item} slip={{ index: miss.at, part: miss.part, typed: miss.typed }} />
      </LetterNote>
    );
  }
  const marks = VOWEL_MARKS.filter((v) => v.translit === miss.typed);
  const reads = (sound: string) => (bare.also?.includes('') ? '' : bare.translit) + sound;
  return (
    <LetterNote letter={letter} mixUp={null} yod={false}>
      <RichText text={ui(miss.typed ? 'by-syllable.vowel-as' : 'by-syllable.vowel-left-out').text.replaceAll('{vowel}', vowel.name).replaceAll('{typed}', miss.typed)} />
      <Compare
        right={<FormsFigure forms={[letter.letter]} name={vowel.name} translit={reads(vowel.translit)} />}
        yours={
          marks.length > 0 ? (
            <FormsFigure forms={marks.map((v) => nfc(form + v.sign))} name={marks.map((v) => v.name).join(', ')} translit={reads(miss.typed)} />
          ) : (
            <FormsFigure forms={[form]} name={ui('by-syllable.no-vowel').text.trim()} translit={bare.translit} />
          )
        }
      />
    </LetterNote>
  );
}

const KAMATS_KATAN = 'Kamats katan';

/** The vowel marks that say a vowel by themselves, to show which one says what was typed. */
const VOWEL_MARKS = vowels.filter((v) => v.kind === 'long' || v.kind === 'short');

/** Every sound right, but split in another place: the word split both ways, and why each letter goes where it does. Not a card, as it's about the word and not one letter. */
function SplitCompare({ word, split, notes, typed }: { word: SplitWord; split: SplitReading; notes: SplitNote[]; typed: string[] }) {
  // A hyphen between a letter and its vowel, with the rest right, has no letter's note to explain it: the rule does.
  const why = notes.length > 0 ? notes.map((n) => (n.part.sheva ? whyShevaAt(word, n.at) : noteText(n))) : [ui('split.rule').text];
  const right = { forms: syllablesIn(word).map((s) => s.form), translit: splitTranslit(word) };
  return (
    <div className="split-compare" data-testid="split-compare">
      <Markdown copy={ui('by-syllable.split')} />
      <Compare right={<SpanFigure span={right} />} yours={<SpanFigure span={typedSpan(word, split.ways, typed)} />} />
      {why.map((text) => (
        <RichText key={text} text={text} />
      ))}
    </div>
  );
}

/** Why a Sheva is vocal or silent where it sits, or what that means for the split when the rules don't settle it. */
function whyShevaAt(word: SplitWord, at: number): string {
  const reason = shevaReason(word, at);
  const part = word.parts[at];
  return reason === 'long' ? noteText({ kind: part.sheva!.said === 'silent' ? 'extra' : 'missing', at, part }) : shevaWhy({ word, at, reason });
}

/** Why a letter is doubled, or isn't. */
function whyDoubledAt(word: SplitWord, at: number, name: string): string {
  const part = word.parts[at];
  if (part.dagesh?.doubles) return `${ui('doubled.after-vowel').text.trim()} ${ui('by-syllable.doubled').text.trim()}`.replaceAll('{letter}', name);
  if (!part.dagesh) return ui('by-syllable.no-dagesh').text.replaceAll('{letter}', name);
  if (at > 0) return noteText({ kind: 'extra-after-sheva', at, part });
  return ui(isHardened(part) ? 'doubled.start-hard' : 'doubled.start').text.replaceAll('{letter}', name);
}

/** The right reading and the one typed, side by side, as a look-alike's note shows its two letters. */
const Compare = ({ right, yours }: { right: ReactNode; yours: ReactNode }) => (
  <div className="compare">
    <figure>{right}</figure>
    <figure className="yours">{yours}</figure>
  </div>
);

/** Syllables with a bar at each split, over how they read, and which kind of `sheva` that makes it. As typed, when they can't be shown in Hebrew. */
const SpanFigure = ({ span, sheva }: { span: Span; sheva?: 'vocal' | 'silent' }) =>
  span.forms ? (
    <>
      <span className="span-he" dir="rtl">
        {span.forms.map((form, i) => (
          <Fragment key={i}>
            {i > 0 && <i />}
            <He>{form}</He>
          </Fragment>
        ))}
      </span>
      <figcaption className="span-caption">
        <span className="word-translit">{span.translit}</span>
        {sheva && <span className={`kind-chip ${sheva}`}>{ui(`sheva.tag-${sheva}`).text.trim()}</span>}
      </figcaption>
    </>
  ) : (
    <span className="span-typed">{span.translit}</span>
  );

/** A letter, or each that reads the same way, over its name and how it reads. Left to right, as the names are. */
const FormsFigure = ({ forms, name, translit }: { forms: string[]; name: string; translit: string }) => (
  <>
    <span className="compare-forms" dir="ltr">
      {forms.map((form) => (
        <He key={form}>{form}</He>
      ))}
    </span>
    <figcaption>
      {name} <span className="word-translit">{translit}</span>
    </figcaption>
  </>
);

/**
 * A letter as its note teaches it here, named in full ("Doubled Gimel with vocal
 * Sheva"): a doubled one as it starts its syllable (`me`, not `mme`), and a vocal
 * Sheva without the "or silent" it has on its own, since where it sits says which it is.
 */
function asSaidHere(letter: WordLetter, part: SplitPart): WordLetter {
  const sheva = part.sheva && ui(part.sheva.said === 'silent' ? 'sheva.tag-silent' : 'sheva.tag-vocal').text.trim();
  const name = sheva ? `${part.sheva!.name} with ${sheva} Sheva` : letter.name;
  const twice = part.dagesh?.doubles ? part.dagesh.halves[0].translit.repeat(2) : null;
  return {
    ...letter,
    name: part.dagesh?.doubles ? `Doubled ${name}` : name,
    unshown: [...(letter.unshown ?? []), ...(twice ? readingsOf(letter).filter((r) => r.startsWith(twice)) : [])],
    sound: part.sheva?.said === 'vocal' ? letter.sound?.replace(/, or silent$/, '') : letter.sound,
  };
}
