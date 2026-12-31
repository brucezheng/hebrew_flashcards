import { nfc } from '../engine/hebrew';
import { asInText, buildPhrases, type PhraseVerse } from '../engine/phraseReading';
import { pointedWordItem } from '../engine/pointedWords';
import { letterTable } from '../engine/words';
import { courseLetters, vowels } from './alphabet';
import { CREATION_WORDS } from './creationWords';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from './exceptionWords';
import { GENESIS_VERSES, GENESIS_WORDS } from './genesisPhrases';
import { PSALM_WORDS } from './psalmPhrases';
import { VOWEL_WORDS } from './vowelWords';

// The verses the Bible reader reads that no reading practice does, so adding to
// them leaves the practices, and how many rounds they take, as they are.

let built: PhraseVerse[] | undefined;

/** Each word read as the reading practices read theirs: with its vowels, and every letter as written, as the course has taught by then (בּ `b`, ב `v`). */
export function readerPassages(): PhraseVerse[] {
  if (built) return built;
  const bank = new Map([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES, ...CREATION_WORDS, ...PSALM_WORDS, ...GENESIS_WORDS].map((w) => [asInText(w.word), w]));
  const table = letterTable(courseLetters, new Set(courseLetters.map((l) => nfc(l.letter))));
  return (built = buildPhrases(GENESIS_VERSES, (word) => {
    const entry = bank.get(asInText(word));
    return entry?.shevas === undefined ? undefined : pointedWordItem({ ...entry, shevas: entry.shevas }, table, vowels, { everyMark: true });
  }));
}
