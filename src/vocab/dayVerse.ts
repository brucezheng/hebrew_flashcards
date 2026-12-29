// The verse of the day, as a learner meets it before they can read: they
// listen, and each word's transliteration and English fill in as it's said
// (docs/product/verse-of-the-day.md). Then it hands over to a word from it.
// Which verse each day brings is in days.ts.
//
// Genesis 1's verses are Reading Practice: Genesis 1's (src/data/phrases.ts), so
// they read the same as they do there. The rest are in src/data/dayVerses.ts,
// their words read by the same rules as the reading practices' (src/engine/pointedWords.ts).

import times from '../data/verseTimes.json';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { CREATION_WORDS } from '../data/creationWords';
import { DAY_VERSE_WORDS, DAY_VERSES } from '../data/dayVerses';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from '../data/exceptionWords';
import { PSALM_WORDS } from '../data/psalmPhrases';
import { VOWEL_WORDS } from '../data/vowelWords';
import { speaker } from '../audio/speaker';
import { verseWordAt } from '../audio/verseTimes';
import { nfc } from '../engine/hebrew';
import { buildCourse, lessonsIn, type Section } from '../engine/lessons';
import { asInText, buildPhrases, verseText, type Phrase, type PhraseVerse } from '../engine/phraseReading';
import { pointedWordItem } from '../engine/pointedWords';
import { letterTable } from '../engine/words';
import type { DayVerse } from './days';

export { DAY_ONE, type DayVerse } from './days';

/** The lesson whose verses Genesis 1's days are. */
const READING_LESSON = 'reading-genesis-1';

let built: Section[] | undefined;
const sections = (): Section[] => (built ??= buildCourse(course, courseLetters, vowels));

let verses: PhraseVerse[] | undefined;
function readingVerses(): PhraseVerse[] {
  verses ??= [...(lessonsIn(sections()).find((l) => l.id === READING_LESSON)?.rounds?.phrases ?? []), ...dayVerses()];
  return verses;
}

/**
 * The verses of src/data/dayVerses.ts, each word read as the reading practices read theirs: with its vowels, from
 * the pointed word bank or DAY_VERSE_WORDS, and every letter as written, as the course has taught by then (בּ `b`, ב `v`).
 */
function dayVerses(): PhraseVerse[] {
  const bank = new Map([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES, ...CREATION_WORDS, ...PSALM_WORDS, ...DAY_VERSE_WORDS].map((w) => [asInText(w.word), w]));
  const table = letterTable(courseLetters, new Set(courseLetters.map((l) => nfc(l.letter))));
  return buildPhrases(DAY_VERSES, (word) => {
    const entry = bank.get(asInText(word));
    if (entry?.shevas === undefined) return undefined;
    const item = pointedWordItem({ ...entry, shevas: entry.shevas }, table, vowels, { everyMark: true });
    const translit = (entry as { translit?: string }).translit;
    return translit ? { ...item, translit } : item;
  });
}

/** A day's verse: the part of it that's heard, and the whole verse, whose recording it's played from. */
export function dayVerse(day: DayVerse): { line: Phrase; whole: Phrase } {
  const verse = readingVerses().find((v) => v.ref === day.ref);
  if (!verse) throw new Error(`No verse ${day.ref} in ${READING_LESSON} or src/data/dayVerses.ts`);
  return { line: day.part === 'first-half' ? verse.halves[0] : verse.verse, whole: verse.verse };
}

/** By verse as written (NFC): the second each word starts. */
const STARTS = new Map(Object.entries(times as Record<string, number[]>).map(([text, starts]) => [nfc(text), starts]));

/**
 * How far into the whole verse's recording to stop, to hear only its first `count`
 * words: a little before the next word starts, which is inside the pause between
 * the verse's halves. Null to play it to the end, or when its times aren't known.
 */
export function stopAt(whole: Phrase, count: number): number | null {
  const starts = STARTS.get(nfc(verseText(whole)));
  if (!starts || count >= starts.length) return null;
  return Math.max(0, starts[count] - STOP_EARLY);
}

/** Seconds before the next word to stop: well inside the pause after a half verse (about 0.8 s in Genesis 1:3). */
const STOP_EARLY = 0.3;

/** The pause between two words said one after another, when the verse has no recording to play. */
const WORD_GAP_MS = 150;
/** The same when there's nothing to say them with either: time to read each as it fills in. */
const SILENT_GAP_MS = 700;

/**
 * Say the line, `onWord` getting the index of the word being said, then null once
 * it's over: from the whole verse's recording, stopped where the line ends, if it
 * has one with its word times that plays, or else its words one after another.
 * With no way to say them, the words still go by, so the verse can always be finished.
 */
export function sayLine(line: Phrase, whole: Phrase, onWord: (index: number | null) => void): void {
  const text = verseText(whole);
  const count = line.words.length;
  const stop = stopAt(whole, count);
  const timed = STARTS.has(nfc(text)) && (count === whole.words.length || stop !== null);
  if (!speaker.hasFile(text) || !timed) return sayWords(line, onWord);
  speaker.speakTimed(
    text,
    (seconds) => {
      if (seconds === null) return onWord(null);
      if (stop !== null && seconds >= stop) {
        onWord(count - 1);
        return void speaker.stop();
      }
      const at = verseWordAt(text, seconds);
      onWord(at === null ? null : Math.min(at, count - 1));
    },
    () => sayWords(line, onWord),
  );
}

function sayWords(line: Phrase, onWord: (index: number | null) => void): void {
  const words = line.words.map((w) => w.item.word);
  const failuresBefore = speaker.failures;
  speaker.speakEach(
    words,
    (step) => {
      // The voice broke part way, which ends the run: go to the last word rather than leave the verse unfinished.
      if (step === null && speaker.failures !== failuresBefore) onWord(words.length - 1);
      onWord(step);
    },
    words.some((w) => speaker.canPlay(w)) ? WORD_GAP_MS : SILENT_GAP_MS,
  );
}
