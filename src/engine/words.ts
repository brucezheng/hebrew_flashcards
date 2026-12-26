// Word practice: words from a word bank, unpointed, and you type each one's
// transliteration letter by letter (אלהים → 'lhym). It goes in rounds of a few
// words, asked once each, short and common ones first (or shuffled, for a
// practice that asks for it; see WordOrder). Each round draws fresh
// words, more common words more often. A missed word comes back a few words
// later in the same round, until it's read right.

import { isMark, nfc } from './hebrew';
import { shuffle } from './srs';
import type { LetterEntry, WordBankEntry, WordOrder } from './types';

export interface WordLetter {
  /** The letter as written in the word: bare, or with the mark that says how it's read (שׁ). */
  letter: string;
  name: string;
  /** Its transliteration, as shown. */
  translit: string;
  /** Other transliterations that are just as right: ['v'] for ב (b or v). */
  also?: string[];
  /** Those of its transliterations that are right but not shown, since nothing on the page explains them: ['le'] for the ל of מַלְכֵי, whose hidden silent Sheva some readers say. */
  unshown?: string[];
  /** How to say it, as the lessons teach it ('b as in "boy" or v as in "vine"' for ב). Set by letterTable. */
  sound?: string;
  /** Pointed Hebrew name, as the lessons teach it, for audio. Set by letterTable; left out of a word read with its vowels, whose letters are known by then. */
  hebrewName?: string;
}

export interface WordItem {
  /** NFC. Unpointed, but for marks that say how a letter is read (שׁ, שׂ). */
  word: string;
  /** How often it occurs in the text the bank comes from. */
  count: number;
  /** Its letters in reading order (right to left). */
  letters: WordLetter[];
  /** The answer as shown: each letter's (first) transliteration, joined. Either reading of a letter is right (see isRight). */
  translit: string;
  /** What it means, shown under it after a right answer. A letter asked on its own has none. */
  gloss?: string;
  /**
   * A word read with its vowels (src/engine/pointedWords.ts): each of `letters`
   * is a letter with its vowel (בָּ `ba`). `parts` has, for each, its letter's
   * own readings and its vowel, if it has one that's said. `divine`: the
   * divine name, read as another word (יְהוָה `adonay`), so it's one part.
   */
  pointed?: { parts: PointedPart[]; divine?: boolean };
}

/** One letter of a word read with its vowels: how the letter alone is typed, and its vowel. */
export interface PointedPart {
  /** The letter as shown, without its vowel (בּ). */
  letter: WordLetter;
  /** Its vowel mark, if it has one that's said. */
  vowel?: { sign: string; name: string; translit: string };
  /** Every way its vowel is typed: [''] for none, ['e', ''] for a Sheva that's often not said, ['', 'e'] for a silent one some readers say. */
  sounds: string[];
  /** A furtive Patah: said before its letter, not after (רוּחַ `ruaẖ`). */
  furtive?: boolean;
  /** A Sheva under it: said ('vocal'), not said ('silent'), or said by the rules but often not ('either'). */
  sheva?: 'vocal' | 'silent' | 'either';
  /** What a dagesh in it does: 'doubles' its letter (הַמַּיִם), or doesn't ('single': its hard sound, or a letter that starts its word). */
  dagesh?: 'doubles' | 'single';
}

/** Every way a letter is rightly written: its transliteration, then any others (ב: b, v). */
export function readingsOf(letter: Pick<WordLetter, 'translit' | 'also'>): string[] {
  return [letter.translit, ...(letter.also ?? [])];
}

/** The ways of writing a letter to show the learner: all but the ones that are only accepted. */
export const shownReadings = (letter: Pick<WordLetter, 'translit' | 'also' | 'unshown'>): string[] => readingsOf(letter).filter((r) => !letter.unshown?.includes(r));

/**
 * The letter a bare ש is read as: Shin, which the lessons teach as sh or s
 * (Shin's `taught`), so either is right.
 */
export const BARE_SHIN = 'שׁ';

/**
 * Letter → how it's read. Each bare letter card (no dagesh or dot), plus bare
 * ש, as the lessons teach it (`taught`): a letter with two sounds can be
 * written either way (ב b or v). And each card with a dagesh or dot as the
 * card has it, one sound: the dot is what says which (שׁ sh, שׂ s).
 * `asWritten`: bare letters to read as their own card too, once the lessons
 * have taught their dagesh (ב is then Vet, v: no dot, no b).
 */
export function letterTable(letters: LetterEntry[], asWritten: ReadonlySet<string> = new Set()): Map<string, WordLetter> {
  const table = new Map<string, WordLetter>();
  const read = (letter: string, l: LetterEntry): WordLetter => {
    const taught = Array.from(letter).some(isMark) || asWritten.has(letter) ? l : { ...l, ...l.taught };
    return {
      letter,
      name: taught.name,
      translit: taught.translit,
      ...(taught.also?.length ? { also: taught.also } : {}),
      sound: taught.sound,
      hebrewName: nfc(taught.hebrewName),
    };
  };
  for (const l of letters) {
    const letter = nfc(l.letter);
    table.set(letter, read(letter, l));
  }
  const shin = letters.find((l) => nfc(l.letter) === nfc(BARE_SHIN));
  if (!shin) throw new Error(`No letter ${BARE_SHIN} in the alphabet data`);
  table.set('ש', read('ש', shin));
  return table;
}

/** A word's letters, each with the marks written on it: שׁמים → שׁ, מ, י, ם. */
export function letterClusters(word: string): string[] {
  const clusters: string[] = [];
  for (const ch of Array.from(nfc(word))) {
    if (isMark(ch) && clusters.length > 0) clusters[clusters.length - 1] += ch;
    else clusters.push(ch);
  }
  return clusters;
}

/**
 * A word as practice asks it. Its letters are bare, or carry a mark the table
 * has a card for (שׁ, שׂ), which then says how the letter is read.
 */
export function wordItem(entry: WordBankEntry, table: Map<string, WordLetter>): WordItem {
  const word = nfc(entry.word);
  const letters = letterClusters(word).map((ch) => {
    const letter = table.get(ch);
    if (!letter) throw new Error(`Word ${word}: "${ch}" isn't a Hebrew letter, or a letter with a mark that has a card of its own (like שׁ)`);
    return letter;
  });
  return { word, count: entry.count, letters, translit: letters.map((l) => l.translit).join(''), gloss: entry.gloss };
}

/**
 * The characters an answer can need that aren't on an English keyboard (' for
 * א and ע, ẖ for ח), each with the letters it stands for. The practice shows a
 * button for each.
 */
export function specialCharacters(items: WordItem[]): { char: string; letters: string[] }[] {
  const found = new Map<string, Set<string>>();
  for (const item of items) {
    for (const l of item.letters) {
      for (const char of Array.from(readingsOf(l).join(''))) {
        if (/[a-z]/.test(char)) continue;
        if (!found.has(char)) found.set(char, new Set());
        found.get(char)!.add(l.letter);
      }
    }
  }
  return [...found].map(([char, letters]) => ({ char, letters: [...letters] }));
}

/** Other ways of typing ' (curly quotes, modifier letters…) and ẖ (ḥ, the more common scholarly spelling). */
const APOSTROPHE_LIKE = /[‘’‛ʼʾʿ`´′]/g;

/** What an answer is compared as: trimmed, lower case, no spaces, look-alike characters unified. */
export function normalizeAnswer(text: string): string {
  return nfc(nfc(text).toLowerCase())
    .replace(APOSTROPHE_LIKE, "'")
    .replace(/ḥ/g, 'ẖ') // ḥ → ẖ
    .replace(/\s+/g, '');
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A regular expression part matching any of `readings`. */
const anyOf = (readings: string[]) => `(?:${readings.map(escapeRegExp).join('|')})`;

/** Right: each letter written as one of its readings (b or v for ב), in order. */
export function isRight(item: WordItem, answer: string): boolean {
  return new RegExp(`^${item.letters.map((l) => anyOf(readingsOf(l))).join('')}$`).test(normalizeAnswer(answer));
}

/**
 * The vowels (a e i o u) that none of `letters` is written with. No consonant
 * is, but a vowel letter is: וֹ Holam vav is o, וּ Shuruk u. Null when there are
 * none.
 */
function extraVowels(letters: Pick<WordLetter, 'translit' | 'also'>[]): RegExp | null {
  const own = new Set(letters.flatMap(readingsOf).join(''));
  const extra = [...'aeiou'].filter((v) => !own.has(v)).join('');
  return extra ? new RegExp(`[${extra}]`, 'g') : null;
}

/** Whether a letter is written with a vowel: a vowel letter (וֹ o, וּ u). */
export function isVowelLetter(letter: Pick<WordLetter, 'translit' | 'also'>): boolean {
  return readingsOf(letter).some((reading) => /[aeiou]/.test(reading));
}

/**
 * The note for an answer that sounds a word out (see isRightWithVowels). When
 * one of the practice's `words` has a vowel letter, a vowel is sometimes part
 * of the answer, so the note says where instead of "leave the vowels out".
 */
export function wordVowelsNote(words: WordItem[]): 'quiz.word-vowel-letters' | 'quiz.word-vowels' {
  return words.some((w) => w.letters.some(isVowelLetter)) ? 'quiz.word-vowel-letters' : 'quiz.word-vowels';
}

/**
 * Whether an answer has vowels in it (et for עת, instead of 't): vowels that
 * none of `letters` (the letters in play) is written with, so the learner is
 * sounding the word out rather than writing its letters. No consonant has a
 * vowel, so without vowel letters any a, e, i, o or u counts; once וֹ (o) is in
 * play, an o is a letter like any other.
 */
export function hasVowels(answer: string, letters: Pick<WordLetter, 'translit' | 'also'>[] = []): boolean {
  const extra = extraVowels(letters);
  return extra !== null && new RegExp(extra.source).test(normalizeAnswer(answer));
}

/**
 * The vowels a letter can stand for when a word is read aloud: א, ע and ה can
 * be silent (a vowel beside them, or nothing), ו can be o or u, and י i or e.
 */
const VOWEL_READINGS: Record<string, string[]> = { א: [''], ע: [''], ה: [''], ו: ['o', 'u'], י: ['i', 'e'] };

/**
 * Whether an answer is the word read aloud: right apart from vowels. Vowels
 * can go anywhere, and a vowel letter can be read as its vowel
 * (VOWEL_READINGS): tov for טוב, elohim for אלהים, bereshit for בראשית. The
 * learner has read the word but typed more than its letters, so the practice
 * doesn't check it: it asks for just the letters. An answer with vowels and a
 * letter misread too (hayah for חיה) is checked as usual.
 */
export function isRightWithVowels(item: WordItem, answer: string): boolean {
  const typed = normalizeAnswer(answer);
  // A right answer can have vowels in it, from a vowel letter: yom for יוֹם.
  if (!hasVowels(typed) || isRight(item, typed)) return false;
  const vowels = '[aeiou]*';
  const letters = item.letters.map((l) => anyOf([...readingsOf(l), ...(VOWEL_READINGS[l.letter] ?? [])]));
  return new RegExp(`^${vowels}${letters.join(vowels)}${vowels}$`).test(typed);
}

/**
 * Whether an answer has the word's letters read left to right: right, but
 * for the order (myhl' for אלהים, 'lhym). The learner has read every letter
 * but started at the wrong end, so the practice doesn't check it: it reminds
 * them Hebrew goes right to left. Never true of a right answer, so a word
 * that reads the same both ways is just right.
 */
export function isReadLeftToRight(item: WordItem, answer: string): boolean {
  if (item.letters.length < 2 || isRight(item, answer)) return false;
  return isRight({ ...item, letters: [...item.letters].reverse() }, answer);
}

/** How an answer read one letter of a word. */
export interface LetterReading {
  letter: WordLetter;
  /** What the answer has for it: '' when it left the letter out. */
  typed: string;
  right: boolean;
}

/** How many characters to add, drop or change to turn one string into another (Levenshtein). */
function editDistance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/**
 * An answer lined up with its word, letter by letter: what it has for each
 * letter, and whether that's one of the letter's readings. Of all the ways to
 * split the answer between the letters, takes the one that misreads the
 * fewest letters. A letter read right costs nothing. A letter read as another
 * whole letter (any of `letters`' transliterations, like ts for ע) or left
 * out costs 1. Anything else costs more, the more characters it is off by.
 * So tsl for על reads ע as ts and ל right, not ע as t and ל as sl; lhym for
 * אלהים leaves out א. Extra characters go with the letter beside them. Vowels
 * are left out first, since no consonant is written with one (hayah for חיה
 * reads ח as h, and the rest right), except those a vowel letter in the word
 * or one of `letters` is written with (the o of yom for יוֹם, or of pro for
 * פּרוּ, a Shuruk read as Holam vav), and in a word read with its vowels,
 * where they're part of the answer. An empty answer (I don't know) reads none
 * of them.
 */
export function readLetters(item: WordItem, answer: string, letters: WordLetter[]): LetterReading[] {
  // Vowels go first, but for those a letter is written with (o for וֹ): one of the word's, or one it could be misread as.
  // In a word read with its vowels, every vowel is part of the answer.
  const extra = item.pointed ? null : extraVowels([...item.letters, ...letters]);
  const typed = Array.from(extra ? normalizeAnswer(answer).replace(extra, '') : normalizeAnswer(answer));
  const n = typed.length;
  const wholeLetters = new Set(letters.flatMap(readingsOf));
  // In a word read with its vowels, a letter read as another one is still whole with its vowel (`ve` for כֵ).
  const whole = (text: string) => wholeLetters.has(text) || (!!item.pointed && wholeLetters.has(text.replace(/[aeiou]$/, '')));
  const misread = (part: string[], readings: string[]) => {
    const text = part.join('');
    if (readings.includes(text)) return 0;
    if (text === '' || whole(text)) return 1;
    // A vowel letter (וֹ) read as another vowel is one misreading, so it isn't taken for the vowel of the letter before it (`tav` for טוֹב).
    if (item.pointed && [text, ...readings].every((r) => /^[aeiou]$/.test(r))) return 1;
    return 1 + Math.min(...readings.map((r) => editDistance(part, Array.from(r))));
  };
  // cost[i][j]: least cost of reading the first i letters as the first j characters; start[i][j]: where letter i-1's part began.
  const cost = item.letters.map(() => new Array<number>(n + 1).fill(Infinity));
  cost.push(new Array<number>(n + 1).fill(Infinity));
  const start = cost.map((row) => row.map(() => 0));
  cost[0][0] = 0;
  item.letters.forEach((letter, i) => {
    const readings = readingsOf(letter);
    for (let j = 0; j <= n; j++) {
      if (cost[i][j] === Infinity) continue;
      for (let end = j; end <= n; end++) {
        const c = cost[i][j] + misread(typed.slice(j, end), readings);
        if (c < cost[i + 1][end]) {
          cost[i + 1][end] = c;
          start[i + 1][end] = j;
        }
      }
    }
  });
  const readings: LetterReading[] = [];
  let end = n;
  for (let i = item.letters.length; i > 0; i--) {
    const j = start[i][end];
    const part = typed.slice(j, end).join('');
    const letter = item.letters[i - 1];
    readings.unshift({ letter, typed: part, right: readingsOf(letter).includes(part) });
    end = j;
  }
  return readings;
}

/**
 * The word's transliteration as an answer read it: what it typed for each
 * letter it read right (v for ב), and the letter's own transliteration for
 * the rest. So a right answer is shown just as typed.
 */
export function asRead(readings: LetterReading[]): string {
  return readings.map((r) => (r.right ? r.typed : r.letter.translit)).join('');
}

/** A wrong answer that is right except for one letter read as a look-alike. */
export interface MixUp {
  /** The letter in the word. */
  letter: WordLetter;
  /** The look-alike it was read as. */
  readAs: WordLetter;
}

/**
 * The readings of `readAs` an answer could only mean as a misreading of
 * `letter`: those that aren't also one of `letter`'s own (ב and ו are both v,
 * so v for ב is just right, not ו).
 */
export const misreadingsAs = (letter: WordLetter, readAs: WordLetter) => {
  const own = readingsOf(letter);
  return readingsOf(readAs).filter((r) => !own.includes(r));
};

/**
 * The look-alike mix-up that explains a wrong answer, if one does: the answer
 * is right except for one letter read as a letter in the same `lookAlikes`
 * group (ח read as ה: 'lhym for אלחים). Look-alikes written the same way (ט and
 * ת are both t) can't be told apart by the answer, so they never count.
 */
export function findMixUp(item: WordItem, answer: string, letters: WordLetter[], lookAlikes: string[][]): MixUp | null {
  const typed = normalizeAnswer(answer);
  if (isRight(item, typed)) return null;
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  for (let i = 0; i < item.letters.length; i++) {
    const letter = item.letters[i];
    const similar = new Set(lookAlikes.filter((g) => g.some((x) => nfc(x) === letter.letter)).flat().map(nfc));
    for (const other of similar) {
      const readAs = byLetter.get(other);
      const misread = readAs ? misreadingsAs(letter, readAs) : [];
      if (!readAs || misread.length === 0) continue;
      const pattern = item.letters.map((l, j) => anyOf(j === i ? misread : readingsOf(l))).join('');
      if (new RegExp(`^${pattern}$`).test(typed)) return { letter, readAs };
    }
  }
  return null;
}

/**
 * Yod written the way it looks: as an apostrophe (`'mym` for ימים). The
 * letters whose shape passes for a typed character, and that character.
 */
export const SHAPE_ALIKES: Record<string, string> = { י: "'" };

/** A letter typed as the character it looks like: י as '. */
export interface ShapeReading {
  letter: WordLetter;
  /** The character typed for it. */
  typed: string;
}

/**
 * The letters an answer typed as the character they look like (SHAPE_ALIKES),
 * if that is the only thing wrong with it: `'mym` for ימים. Null otherwise.
 */
export function findShapeReadings(item: WordItem, answer: string): ShapeReading[] | null {
  const shapes = new Map(
    Object.entries(SHAPE_ALIKES).map(([letter, typed]): [string, WordLetter[]] => [
      nfc(letter),
      [{ letter: nfc(letter), name: '', translit: typed }],
    ]),
  );
  return readAsOthers(item, answer, shapes)?.map(({ letter, readAs }) => ({ letter, typed: readAs.translit })) ?? null;
}

/** A letter of a word, and another letter (or a character) an answer read it as. */
interface ReadAs {
  letter: WordLetter;
  readAs: WordLetter;
}

/**
 * Whether an answer is right but for some letters (one or more) written as one
 * of their `others` instead, and nothing else different. Returns the letters
 * that were, or null (also when the answer is right).
 */
function readAsOthers(item: WordItem, answer: string, others: Map<string, WordLetter[]>): ReadAs[] | null {
  const typed = normalizeAnswer(answer);
  if (isRight(item, typed)) return null;
  const memo = new Map<string, ReadAs[] | null>();
  // Match the answer letter by letter, each as one of its readings or as one of its others.
  const from = (i: number, at: number): ReadAs[] | null => {
    if (i === item.letters.length) return at === typed.length ? [] : null;
    const key = `${i}:${at}`;
    if (memo.has(key)) return memo.get(key)!;
    const letter = item.letters[i];
    let found: ReadAs[] | null = null;
    for (const reading of readingsOf(letter)) {
      if (found) break;
      found = typed.startsWith(reading, at) ? from(i + 1, at + reading.length) : null;
    }
    for (const readAs of others.get(letter.letter) ?? []) {
      if (found) break;
      const rest = typed.startsWith(readAs.translit, at) ? from(i + 1, at + readAs.translit.length) : null;
      if (rest) found = [{ letter, readAs }, ...rest];
    }
    memo.set(key, found);
    return found;
  };
  const readings = from(0, 0);
  return readings && readings.length > 0 ? readings : null;
}

/**
 * The letter whose note explains a mix-up: the one read as its look-alike, as
 * the breakdown shows it. In a word read with its vowels that's the letter
 * with its vowel (חַ, for ח read as ה), though the mix-up is between the bare
 * letters. Null when that letter lined up as read right, so it has no note.
 */
export function mixUpReading(item: WordItem, readings: LetterReading[], mixUp: MixUp): LetterReading | null {
  const bare = (r: LetterReading, i: number) => item.pointed?.parts[i].letter ?? r.letter;
  return readings.find((r, i) => !r.right && bare(r, i).letter === mixUp.letter.letter) ?? null;
}

/** Whether two letters, or two vowel marks, are look-alikes: in the same `lookAlikes` group. */
export const areLookAlikes = (a: string, b: string, lookAlikes: string[][]): boolean =>
  lookAlikes.some((group) => [a, b].every((x) => group.some((g) => nfc(g) === nfc(x))));

/** The heading of a pair's hint in src/content/look-alikes.md: its two letters in Unicode order. */
export function lookAlikeKey(a: string, b: string): string {
  return [nfc(a), nfc(b)].sort().join(' ');
}

/**
 * Every pair of look-alikes that findMixUp can report: in the same group, both
 * among `letters`, and written differently (one has a reading the other
 * doesn't). Each needs a hint. Keyed by lookAlikeKey.
 */
export function mixUpPairs(letters: WordLetter[], lookAlikes: string[][]): string[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  const keys = new Set<string>();
  for (const group of lookAlikes) {
    for (const a of group) {
      for (const b of group) {
        const [la, lb] = [byLetter.get(nfc(a)), byLetter.get(nfc(b))];
        if (la && lb && misreadingsAs(la, lb).length > 0) keys.add(lookAlikeKey(a, b));
      }
    }
  }
  return [...keys];
}

/** Word banks as one: a word in more than one bank adds up its counts. */
export function mergeWordBanks(...banks: WordBankEntry[][]): WordBankEntry[] {
  const counts = new Map<string, number>();
  for (const bank of banks) for (const { word, count } of bank) counts.set(nfc(word), (counts.get(nfc(word)) ?? 0) + count);
  return [...counts].map(([word, count]) => ({ word, count }));
}

// ---------- Practice ----------

/** Words in each of the first rounds, the planned ones included. Later rounds have more (see wordsInRound). */
export const WORDS_PER_SESSION = 10;
/**
 * More reps as the practice goes on: from the round after `after` rounds, a
 * round has `words` words. Of the steps that apply, the one with the highest
 * `after` wins, whatever their order here.
 */
export const ROUND_SIZES: readonly { readonly after: number; readonly words: number }[] = [
  { after: 0, words: WORDS_PER_SESSION },
  { after: 2, words: 15 },
  { after: 5, words: 20 },
  { after: 10, words: 25 },
];

/**
 * How many words a round has, given how many rounds were done before it (0
 * for the first). A count that isn't one (NaN or below 0, from bad saved data)
 * counts as 0, so the round still starts.
 */
export function wordsInRound(roundsDone: number): number {
  const done = Number.isFinite(roundsDone) && roundsDone > 0 ? roundsDone : 0;
  let size = WORDS_PER_SESSION;
  let at = -1;
  for (const step of ROUND_SIZES) {
    if (done >= step.after && step.after > at) [size, at] = [step.words, step.after];
  }
  return size;
}

/** Rounds it takes to complete a words lesson. More rounds after that are extra practice. */
export const ROUNDS_TO_COMPLETE = 5;
/** The first rounds, planned so that between them they ask every letter (plannedRounds). Later ones are drawn at random. */
export const PLANNED_ROUNDS = 2;

/**
 * What a question in a round is: one of the round's words, or a letter on
 * its own (every question in a letters practice); or, after a miss, a word
 * asked again or a letter to practise again on its own.
 */
export type QuestionKind = 'word' | 'letter' | 'word-again' | 'letter-again';

const isLetterKind = (kind: QuestionKind | undefined) => kind === 'letter' || kind === 'letter-again';

/** One round: each word asked until it's read right. */
export interface WordPractice {
  /**
   * The round's questions, in the order asked: its words, then letters to
   * practise again (see answerWord), each on its own as a one-letter item,
   * with missed words asked again among them.
   */
  words: WordItem[];
  /** What each of `words` is, by its index. */
  kinds: QuestionKind[];
  /** How many have been answered; words[answered] is the current one. */
  answered: number;
  /** How much reading the round has had (see answerWord). */
  reading: Reading;
}

/** Words and letters sight read, and the time spent reading them. */
export interface Reading {
  words: number;
  letters: number;
  ms: number;
  /** A syllable splitting practice: the syllables in the words split (it reads no letters). */
  syllables?: number;
}

/**
 * The longest a word's reading counts for. Someone who stepped away with a
 * word on screen hasn't been reading it all that time.
 */
export const MAX_READING_MS = 2 * 60 * 1000;

/** What a round's speed counts: the letters read, or in a syllable splitting practice, the syllables split. */
const paced = (reading: Reading) => reading.syllables ?? reading.letters;

const rate = (reading: Reading) => paced(reading) / (reading.ms / 60000);

/** Letters read (or syllables split) a minute, rounded; null if there's too little to go on. */
export function perMinute(reading: Reading): number | null {
  if (paced(reading) === 0 || reading.ms <= 0) return null;
  return Math.round(rate(reading));
}

/** All the reading a learner has done in a practice, kept with its record and synced with it. */
export interface ReadingTotals {
  words: number;
  letters: number;
  /** The fastest rounds' letters (or syllables split) a minute, fastest first, at most BEST_KEPT of them. */
  best: number[];
  /** A syllable splitting practice: the syllables in all the words split. Absent until there are some. */
  syllables?: number;
}

/** How many of the fastest rounds are kept, and so how far down a round can rank (3rd best). */
export const BEST_KEPT = 3;

/**
 * The fewest letters (or syllables split) a round needs to count towards the fastest rounds: a
 * round of mostly "I don't know" says little about reading speed.
 */
export const MIN_RANKED_LETTERS = 10;

const ranked = (round: Reading) => paced(round) >= MIN_RANKED_LETTERS && round.ms > 0;

/** The totals with a round added. */
export function addReading(totals: ReadingTotals | undefined, round: Reading): ReadingTotals {
  // A count that isn't one (missing, NaN, as saved by an older version) counts as 0 rather than spoiling the totals.
  const count = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0);
  const syllables = round.syllables === undefined ? {} : { syllables: count(round.syllables) };
  const thisRound: Reading = { words: count(round.words), letters: count(round.letters), ms: count(round.ms), ...syllables };
  const before = (Array.isArray(totals?.best) ? totals.best : []).filter((b) => count(b) > 0);
  const best = ranked(thisRound) ? [...before, rate(thisRound)].sort((a, b) => b - a).slice(0, BEST_KEPT) : before;
  const split = count(totals?.syllables) + count(round.syllables);
  return {
    words: count(totals?.words) + thisRound.words,
    letters: count(totals?.letters) + thisRound.letters,
    best,
    ...(split > 0 ? { syllables: split } : {}),
  };
}

/**
 * Where a round's speed ranks among the fastest earlier rounds (`totals`, from
 * before it): 1 for the fastest yet, 2 for 2nd fastest, up to BEST_KEPT. Null
 * when it ranks lower, when it's too short to rank, or when there's no earlier
 * round to compare it with (a first round isn't a best yet).
 */
export function readingRank(totals: ReadingTotals | undefined, round: Reading): number | null {
  const best = totals?.best ?? [];
  if (!ranked(round) || best.length === 0) return null;
  const rank = 1 + best.filter((b) => b > rate(round)).length;
  return rank <= BEST_KEPT ? rank : null;
}

/** Totals as read back from storage or the cloud, or undefined if they aren't valid. */
export function parseReadingTotals(v: unknown): ReadingTotals | undefined {
  const t = v as ReadingTotals;
  const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (typeof t !== 'object' || t === null || !count(t.words) || !count(t.letters) || !Array.isArray(t.best)) return undefined;
  if (!t.best.every(count)) return undefined;
  // Syllables are extra: a count that isn't one is dropped, the rest kept.
  const syllables = count(t.syllables) && t.syllables! > 0 ? { syllables: t.syllables } : {};
  return { words: t.words, letters: t.letters, best: [...t.best].sort((a, b) => b - a).slice(0, BEST_KEPT), ...syllables };
}

type Random = () => number;

/**
 * How likely a word is to be picked: a root of how often it occurs. The square
 * root (2, the default) keeps the most common words coming up often without
 * crowding out the rest. A practice can take a higher root, such as the cube
 * root (3), to even things out more, so the rarer words come up more.
 */
export const FREQUENCY_ROOT = 2;

const weight = (item: WordItem, root: number) => Math.pow(item.count, 1 / root);

/** Up to `count` different words, picked at random in proportion to their weight (the `root` of their count). */
export function pickWords(bank: WordItem[], count: number, random: Random = Math.random, root = FREQUENCY_ROOT): WordItem[] {
  // Weighted sampling without replacement (Efraimidis–Spirakis): sort by random^(1/weight).
  return bank
    .map((item) => ({ item, key: Math.pow(random(), 1 / weight(item, root)) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, count)
    .map(({ item }) => item);
}

export type { WordOrder };

/** Easiest first: shorter words, then (at the same length) more common words. */
export function easiestFirst(a: WordItem, b: WordItem): number {
  return a.letters.length - b.letters.length || b.count - a.count;
}

/**
 * What planned rounds make sure to ask (see plannedRounds): a word's letters,
 * or for a word read with its vowels, its letters and its vowel marks apart,
 * since every letter with every vowel is far more than two rounds hold.
 */
function coverage(w: WordItem): string[] {
  if (!w.pointed) return w.letters.map((l) => l.letter);
  return w.pointed.parts.flatMap((p) => (p.vowel ? [p.letter.letter, p.vowel.sign] : [p.letter.letter]));
}

/** The round the `j`th card goes to, dealing back and forth: 0, 1, 1, 0, 0, 1… for two rounds. */
const dealtTo = (j: number, rounds: number) => (Math.floor(j / rounds) % 2 === 0 ? j % rounds : rounds - 1 - (j % rounds));

/** New words in a practice, and how many of them its planned rounds ask (see plannedRounds). */
export interface FreshWords {
  /** The words, NFC, as in the bank. */
  words: string[];
  count: number;
}

/**
 * A round chosen ahead of time. `required` words are always asked; `filler`
 * words make way for words missed earlier.
 */
export interface PlannedRound {
  required: WordItem[];
  filler: WordItem[];
}

/**
 * The first PLANNED_ROUNDS rounds, chosen so that between them they ask
 * every letter and final form in the bank (and every vowel mark, in a word
 * read with its vowels). Letters are taken rarest first; a
 * letter not yet covered brings in the most common (then shortest) word that
 * has it. Those are required. The most common other words fill the rounds
 * out, and all of them are split easiest first, so the first round is the
 * easiest. 'shuffled' deals them out by how common they are instead, back
 * and forth (1, 2, 2, 1, 1, 2…) so neither round gets the short ones or the
 * common ones. The same for everyone; later rounds are drawn at random.
 *
 * `fresh`: words the learner hasn't practised before (by word, NFC), and how
 * many of them the planned rounds ask, counting any required ones. They come
 * before the common filler, so a practice that adds new words to old ones
 * gets to them before it's complete, rather than only in later rounds. Those
 * that occur more than once are taken first; the rest are spread evenly
 * through the ones that occur once, shortest to longest, so they aren't all
 * the shortest.
 */
export function plannedRounds(
  bank: WordItem[],
  rounds = PLANNED_ROUNDS,
  count = WORDS_PER_SESSION,
  { order = 'easiest-first', fresh }: { order?: WordOrder; fresh?: FreshWords } = {},
): PlannedRound[] {
  const has = (w: WordItem, letter: string) => coverage(w).includes(letter);
  const letters = [...new Set(bank.flatMap(coverage))];
  const rarity = (letter: string) => bank.filter((w) => has(w, letter)).length;
  const commonest = (a: WordItem, b: WordItem) => b.count - a.count || a.letters.length - b.letters.length;
  const required: WordItem[] = [];
  for (const letter of letters.sort((a, b) => rarity(a) - rarity(b) || a.localeCompare(b))) {
    if (required.some((w) => has(w, letter))) continue;
    required.push(bank.filter((w) => has(w, letter)).sort(commonest)[0]);
  }
  if (required.length > rounds * count) throw new Error(`Covering every letter takes ${required.length} words, more than ${rounds} rounds hold`);
  const slots = rounds * count - required.length;
  const isFresh = (w: WordItem) => fresh?.words.includes(w.word) ?? false;
  const freshLeft = bank.filter((w) => isFresh(w) && !required.includes(w)).sort(commonest);
  const take = Math.min(slots, freshLeft.length, Math.max(0, (fresh?.count ?? 0) - required.filter(isFresh).length));
  const repeated = freshLeft.filter((w) => w.count > 1).slice(0, take);
  const once = freshLeft.filter((w) => !repeated.includes(w));
  const spread = take - repeated.length;
  const freshFiller = [...repeated, ...Array.from({ length: spread }, (_, i) => once[Math.floor((i * once.length) / spread)])];
  const filler = [
    ...freshFiller,
    ...bank
      .filter((w) => !required.includes(w) && !freshFiller.includes(w))
      .sort(commonest)
      .slice(0, slots - take),
  ];
  const all = [...required, ...filler].sort(order === 'shuffled' ? commonest : easiestFirst);
  return Array.from({ length: rounds }, (_, i) => {
    const words = order === 'shuffled' ? all.filter((_, j) => dealtTo(j, rounds) === i) : all.slice(i * count, (i + 1) * count);
    return { required: words.filter((w) => required.includes(w)), filler: words.filter((w) => !required.includes(w)) };
  });
}

/**
 * The plan for a words lesson's round, given how many rounds were done before
 * it, or none for a round drawn at random. A lesson with `early` words (a list
 * per round, NFC, as in the bank) asks each round's in that round, the rest of
 * it drawn as usual, and plans nothing after them. Otherwise the first
 * PLANNED_ROUNDS rounds are planned (see plannedRounds).
 */
export function roundPlan(
  bank: WordItem[],
  round: number,
  { size, order, fresh, early }: { size?: number; order?: WordOrder; fresh?: FreshWords; early?: string[][] } = {},
): PlannedRound | undefined {
  // A round count that isn't one (from bad saved data) gets no plan, so the round still starts.
  if (early) return early[round]?.length ? { required: bank.filter((w) => early[round].includes(w.word)), filler: [] } : undefined;
  return plannedRounds(bank, undefined, size, { order, fresh })[round];
}

/**
 * A round of words, easiest first (see easiestFirst) or shuffled (`order`). With a plan: its
 * required words, then its filler. Without one (or to fill it out): fresh
 * words picked from the bank, by the `root` of how often they occur (see pickWords).
 */
export function startWordPractice(
  bank: WordItem[],
  random: Random = Math.random,
  count = WORDS_PER_SESSION,
  plan?: PlannedRound,
  { order = 'easiest-first', root = FREQUENCY_ROOT }: { order?: WordOrder; root?: number } = {},
): WordPractice {
  const chosen = [...(plan?.required ?? []), ...(plan?.filler ?? [])].slice(0, count);
  const rest = bank.filter((item) => !chosen.includes(item));
  const picked = [...chosen, ...pickWords(rest, count - chosen.length, random, root)];
  return startPageWords(order === 'shuffled' ? shuffle(picked, random) : picked.sort(easiestFirst));
}

/**
 * A round of a letters practice: every letter in the bank (single letters),
 * in a random order, each asked as a letter on its own (see isLetterQuestion).
 */
export function startLetterPractice(bank: WordItem[], random: Random = Math.random): WordPractice {
  return { words: shuffle(bank, random), kinds: bank.map(() => 'letter'), answered: 0, reading: { words: 0, letters: 0, ms: 0 } };
}

/**
 * The words a lesson page asks after it (its "## Sight Reading" section), in
 * the order written. A missed word comes back a few words later, and its
 * letters at the end (answerWord), as in a round.
 */
export function startPageWords(words: WordItem[]): WordPractice {
  return { words, kinds: words.map(() => 'word'), answered: 0, reading: { words: 0, letters: 0, ms: 0 } };
}

/** A letter asked on its own, as a one-letter item. */
export function letterItem(letter: WordLetter): WordItem {
  return { word: letter.letter, count: 0, letters: [letter], translit: letter.translit };
}

/** Whether the current question is a letter on its own, not a word. */
export function isLetterQuestion(practice: WordPractice): boolean {
  return isLetterKind(practice.kinds[practice.answered]);
}

/**
 * Move past the current question. A word's `missedLetters`, the letters it
 * didn't read right, go to the end of the round to be practised on their own;
 * so does a letter missed there. A letter already waiting isn't added twice.
 * A missed word comes back `gap` questions later (sooner if fewer are left,
 * those letters included), and again each time it's missed, so every word is
 * read right before the round is over.
 *
 * `readMs`, the time from the question appearing to its answer, adds to the
 * round's reading, right or not: it's the reading that counts. A word adds a
 * word and its letters; a letter on its own, just the letter. Leave `readMs`
 * out when nothing was read (I don't know). Each word and letter counts once:
 * one asked again after a miss adds nothing, since it was read already (and
 * just shown, so it would only make the reading look faster).
 */
export function answerWord(practice: WordPractice, wasCorrect: boolean, gap: number, readMs?: number, missedLetters: WordLetter[] = []): WordPractice {
  const current = practice.words[practice.answered];
  if (!current) return practice;
  const kind = practice.kinds[practice.answered];
  const letter = isLetterKind(kind);
  const next = practice.answered + 1;
  const again = wasCorrect ? [] : letter ? current.letters : missedLetters;
  const waiting = new Set(practice.words.filter((_, i) => i >= next && isLetterKind(practice.kinds[i])).map((w) => w.word));
  const added = again.filter((l) => !waiting.has(l.letter) && waiting.add(l.letter)).map(letterItem);
  const words = [...practice.words, ...added];
  const kinds: QuestionKind[] = [...practice.kinds, ...added.map((): QuestionKind => 'letter-again')];
  if (!wasCorrect && !letter) {
    const at = Math.min(next + gap, words.length);
    words.splice(at, 0, current);
    kinds.splice(at, 0, 'word-again');
  }
  const reading =
    readMs === undefined || (kind !== 'word' && kind !== 'letter')
      ? practice.reading
      : {
          words: practice.reading.words + (letter ? 0 : 1),
          letters: practice.reading.letters + current.letters.length,
          ms: practice.reading.ms + Math.min(Math.max(readMs, 0), MAX_READING_MS),
        };
  return { ...practice, words, kinds, answered: next, reading };
}

export function isRoundOver(practice: WordPractice): boolean {
  return practice.answered >= practice.words.length;
}
