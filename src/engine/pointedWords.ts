// Words read with their vowels (Sight Reading Vowels): a word from the
// pointed word bank (src/data/vowelWords.ts) as the practice shows it, and
// every way of typing it that's right.
//
// Each letter of the word, with its vowel, is one part of the answer: בָּ is
// `ba`, and the answer is those parts in order (בָּרָא `bara`). What the
// lessons haven't taught yet is hidden rather than asked:
// - a silent Sheva isn't shown, and adds nothing (וַיְהִי shows as וַיהִי, `vayhi`),
//   though in a few words its `e` is right too (מַלְכֵי `malkhe` or `malekhe`);
// - a dagesh is shown only in ב כ פ, where it says which sound the letter
//   makes. Anywhere else it only doubles the letter (or is the dot in a final
//   He), so it isn't shown.
// The syllable practices show the word as written instead (`everyMark`): every
// dagesh, and every Sheva, silent ones too.
// And some spellings can be typed more than one way:
// - a doubled letter typed once or twice (הַמַּיִם `hamayim` or `hammayim`);
// - a vowel letter after its vowel, typed or not: Yod after Hirik, Tsere or
//   Seggol (אֱלֹהִים `elohim` or `elohiym`), and a final He (לָיְלָה `layla` or `laylah`);
// - Alef and Ayin, typed as ' or left out (בָּרָא `bara` or `bara'`).
// Holam vav (וֹ) and Shuruk (וּ) are the vowel, `o` and `u`, as in Sight Reading
// Letter Variants.
//
// The exceptions to the rules (Vowel Mark Exceptions, src/data/exceptionWords.ts):
// - a furtive Patah, under a final ח, ע or הּ after another vowel, is said
//   before its letter (רוּחַ `ruaẖ`);
// - a kamats katan, written U+05C7 (ׇ) in the bank and shown as a Kamats, is `o`
//   (כׇּל `kol`);
// - the divine name, יְהוָה, is read `adonay` "my Lord", as a whole;
// - the Yod of the ending ָיו is silent (פָּנָיו `panav`), and so is the Vav of
//   הִוא, which is how the Torah writes הִיא `hi`. Neither has been taught, so
//   typing the letter is right too.

import { DAGESH, nfc, SHEWA, SHIN_DOT, SIN_DOT } from './hebrew';
import type { VowelEntry, WordBankEntry } from './types';
import { misreadingsAs, normalizeAnswer, readingsOf, readLetters, type MixUp, type PointedPart, type WordItem, type WordLetter } from './words';

/** A word in the pointed bank: as the text has it, and how each of its Shevas is said (v vocal, s silent, e silent but right said too). */
export interface PointedEntry extends WordBankEntry {
  shevas: string;
}

const HOLAM = 'ֹ';
/** A Holam on a Vav that's a letter of its own, with a code point that says so (עֲוֺנִי `avoni`, not a Holam vav). */
const HOLAM_ON_VAV = '\u05BA';
const PATAH = 'ַ';
const KAMATS = 'ָ';
/** A Kamats said `o`. The text writes it as a Kamats; the bank marks it with its own code point. */
const KAMATS_KATAN = '\u05C7';
/** The vowel points: Sheva, the hataf vowels, and the full vowels. */
const VOWEL_POINTS = new Set(['ְ', 'ֱ', 'ֲ', 'ֳ', 'ִ', 'ֵ', 'ֶ', PATAH, KAMATS, HOLAM, HOLAM_ON_VAV, 'ֻ', KAMATS_KATAN]);
/** The a vowels: after one, a Patah under a final ח or ע is said where it's written. */
const A_VOWELS = new Set([PATAH, KAMATS, 'ֲ']);
/** The letters a furtive Patah slips in before. */
const FURTIVE_LETTERS = new Set(['ח', 'ע', 'ה']);
/** God's name, read `adonay` (and יֱהוִה, read `elohim`, beside אֲדֹנָי). */
// Alef, as anywhere at the start of a word, typed ' or not.
const ADONAY = { translit: 'adonay', also: ['adonai', "'adonay", "'adonai"], meaning: '"my Lord"' };
const DIVINE_NAMES: Record<string, { translit: string; also: string[]; meaning: string }> = {
  [nfc('יְהוָה')]: ADONAY,
  // Now and then the text writes its Holam too (Genesis 3:14).
  [nfc('יְהֹוָה')]: ADONAY,
  [nfc('לַיהוָה')]: { translit: 'ladonay', also: ['ladonai', "la'donay", "la'donai"], meaning: '"to my Lord"' },
  [nfc('יֱהוִה')]: { translit: 'elohim', also: ['elohiym', "'elohim", "'elohiym"], meaning: '"God"' },
};
/** Hirik, Tsere, Seggol: a Yod after one, with no vowel of its own, is a vowel letter. */
const YOD_VOWELS = new Set(['ִ', 'ֵ', 'ֶ']);
/** The letters whose dagesh changes their sound: shown. */
const HARDENED = new Set(['ב', 'כ', 'ך', 'פ', 'ף']);
/** The letters whose dagesh at the start of a word or a syllable is just their hard sound, not doubling. */
const BEGADKEFAT = new Set(['ב', 'ג', 'ד', 'כ', 'ך', 'פ', 'ף', 'ת']);
const SILENT = new Set(['א', 'ע']);

interface Cluster {
  letter: string;
  marks: string;
}

function clusters(word: string): Cluster[] {
  const out: Cluster[] = [];
  for (const ch of Array.from(nfc(word))) {
    if (/[א-ת]/.test(ch)) out.push({ letter: ch, marks: '' });
    else if (out.length > 0) out[out.length - 1].marks += ch;
    else throw new Error(`Word ${word} starts with a mark`);
  }
  return out;
}

const vowelOf = (c: Cluster) => Array.from(c.marks).find((m) => VOWEL_POINTS.has(m));
const has = (c: Cluster, mark: string) => c.marks.includes(mark);
/** Holam vav (וֹ): a Vav with Holam and no other vowel, after a letter with none, read `o`. */
const isHolamVav = (c: Cluster, before: Cluster | undefined, vocal: boolean) =>
  c.letter === 'ו' && vowelOf(c) === HOLAM && !(before && vocal);
/** Shuruk (וּ): a Vav with a dagesh and no vowel, read `u`. */
const isShuruk = (c: Cluster) => c.letter === 'ו' && has(c, DAGESH) && !vowelOf(c);

/** Each way of writing one part, from its letter's ways and its vowel's: every pairing, the first of each first. */
function pairings(consonants: string[], vowels: string[]): string[] {
  return [...new Set(consonants.flatMap((c) => vowels.map((v) => c + v)))];
}

/**
 * A word from the pointed bank as practice asks it: shown with only the marks
 * the lessons have taught (see the top of this file), its letters each with
 * their vowel, and each part's readings. `table` reads a letter as the variants
 * practice does (בּ `b`, ב `v`, שׁ `sh`); `vowels` gives each vowel mark's `translit`.
 * `everyMark` shows the word as written, for the syllable practices: a dagesh in
 * any letter (הַמַּיִם), not only in ב כ פ, since a doubled letter is split in two,
 * and a silent Sheva (מַבְדִּיל), since it's what closes its syllable.
 */
export function pointedWordItem(entry: PointedEntry, table: Map<string, WordLetter>, vowels: VowelEntry[], { everyMark = false } = {}): WordItem {
  const word = nfc(entry.word);
  const divine = DIVINE_NAMES[word];
  if (divine) return divineNameItem(entry, divine);
  const cs = clusters(word);
  const vowelBySign = new Map(vowels.filter((v) => v.kind !== 'vowel letter').map((v) => [v.sign, v]));
  const kamats = vowelBySign.get(KAMATS);
  const holam = vowelBySign.get(HOLAM);
  if (holam) vowelBySign.set(HOLAM_ON_VAV, holam);
  if (kamats && holam) vowelBySign.set(KAMATS_KATAN, { ...kamats, name: 'Kamats katan', translit: holam.translit, sound: holam.sound });
  const shevaCount = cs.filter((c) => has(c, SHEWA)).length;
  if (entry.shevas.length !== shevaCount || /[^vse]/.test(entry.shevas)) {
    throw new Error(`Word ${word}: it has ${shevaCount} Sheva${shevaCount === 1 ? '' : 's'}, so it needs that many of v (vocal), s (silent), or e (silent, but right said too), not "${entry.shevas}"`);
  }
  let shevaAt = 0;
  /** Whether each part has a vowel that's said (so a dagesh after it doubles its letter). */
  const voiced: boolean[] = [];
  const parts: WordLetter[] = [];
  const pointedParts: PointedPart[] = [];

  cs.forEach((c, i) => {
    const before = cs[i - 1];
    const after = cs[i + 1];
    const last = i === cs.length - 1;
    const vowelBefore = i > 0 && voiced[i - 1];
    const point = vowelOf(c);
    const said = point === SHEWA ? entry.shevas[shevaAt++] : '';
    const vocalSheva = said === 'v';

    // Holam vav and Shuruk: the vowel itself.
    if (isHolamVav(c, before, vowelBefore) || isShuruk(c)) {
      const sign = isShuruk(c) ? 'וּ' : 'וֹ';
      const letter = table.get(sign);
      if (!letter) throw new Error(`No letter ${sign} in the alphabet data`);
      voiced.push(true);
      parts.push({ ...letter, letter: sign });
      pointedParts.push({ letter, sounds: [''] });
      return;
    }

    const dot = has(c, SIN_DOT) ? SIN_DOT : has(c, SHIN_DOT) ? SHIN_DOT : '';
    const dagesh = has(c, DAGESH);
    const keepDagesh = dagesh && HARDENED.has(c.letter);
    const consonant = table.get(nfc(c.letter + (keepDagesh ? DAGESH : '') + dot)) ?? table.get(c.letter);
    if (!consonant) throw new Error(`Word ${word}: no letter ${c.letter} in the alphabet data`);
    // A dagesh doubles its letter after a vowel; at the start of a word or a syllable, in ב ג ד כ פ ת, it doesn't.
    const doubled = dagesh && vowelBefore && !(c.letter === 'ה' && last);
    // Not at the end of a word with no vowel of its own, though: it has no syllable to start (וְנָהָרּ `venahar`).
    const endsWord = doubled && last && !point;
    // Any letter can have one at the start of a word that's said together with the word before it (מַה־זֹּאת).
    if (dagesh && i > 0 && !doubled && !BEGADKEFAT.has(c.letter) && !(c.letter === 'ה' && last)) {
      throw new Error(`Word ${word}: a dagesh in ${c.letter} with no vowel before it`);
    }

    // How the letter itself can be typed: the first is the one shown.
    let own = readingsOf(consonant);
    const vowelless = !point || (point === SHEWA && !vocalSheva);
    // A furtive Patah: a Patah under a final ח, ע or הּ after a vowel that isn't an a is said before it (רוּחַ `ruaẖ`).
    // The vowel before can be a vowel letter's (וּ, וֹ), or the one before a Hirik yod (רָקִיעַ).
    const yodVowel = before?.letter === 'י' && !vowelOf(before) ? cs[i - 2] && vowelOf(cs[i - 2]) : undefined;
    const vowelLetter = before && (isShuruk(before) || isHolamVav(before, cs[i - 2], i > 1 && voiced[i - 2]));
    const priorVowel = vowelLetter ? HOLAM : before && vowelOf(before) !== SHEWA ? vowelOf(before) ?? yodVowel : undefined;
    const furtive = last && point === PATAH && FURTIVE_LETTERS.has(c.letter) && (c.letter !== 'ה' || dagesh) && !!priorVowel && !A_VOWELS.has(priorVowel);
    if (SILENT.has(c.letter) && furtive) {
      own = ['', "'"]; // after its furtive Patah's a, a final ע is at the end, not between vowels
    } else if (SILENT.has(c.letter)) {
      // ' only between vowels or after a letter (TRANSLITERATION.md), but either is right.
      const sounded = i > 0 && (!vowelless || (after !== undefined && (isHolamVav(after, c, false) || isShuruk(after))));
      own = sounded ? ["'", ''] : ['', "'"];
    } else if (c.letter === 'ה' && last && !point) {
      own = dagesh ? ['h', ''] : ['', 'h']; // a final He: silent, or said where it has the dot (mappiq)
    } else if (c.letter === 'י' && !point && before && YOD_VOWELS.has(vowelOf(before) ?? '') && !(after && (isHolamVav(after, c, false) || isShuruk(after)))) {
      own = ['', 'y']; // Hirik, Tsere or Seggol yod
    } else if (c.letter === 'י' && !point && before && vowelOf(before) === KAMATS && after?.letter === 'ו' && !after.marks && i === cs.length - 2) {
      own = ['', 'y']; // the ending ָיו, said `av` (פָּנָיו `panav`)
    } else if (c.letter === 'ו' && !c.marks && before?.letter === 'ה' && vowelOf(before) === 'ִ' && after?.letter === 'א' && i === cs.length - 2) {
      own = ['', 'v']; // הִוא, how the Torah writes הִיא `hi`
    }
    if (doubled) own = [...own, ...own.map((r) => r + r)].filter((r, j, all) => all.indexOf(r) === j);

    const vowel = point && !vowelless ? vowelBySign.get(point) : undefined;
    if (point && !vowelless && !vowel) throw new Error(`Word ${word}: no vowel mark ${point} in the alphabet data`);
    // A silent Sheva some readers say: nothing or `e`.
    const sounds = vowel ? [vowel.translit] : said === 'e' ? ['', vowelBySign.get(SHEWA)!.translit] : [''];
    const readings = furtive ? pairings(sounds, own) : pairings(own, sounds);
    // What the practice shows: the letter, its dagesh if it's one that's shown (and a final He's dot), its dot,
    // and its vowel if it's said (a kamats katan as the Kamats it's written as), or as written, a silent Sheva too.
    const mark = point === KAMATS_KATAN ? KAMATS : point;
    const silentSheva = point === SHEWA && !vocalSheva;
    const shown = nfc(c.letter + (keepDagesh || (dagesh && (furtive || everyMark)) ? DAGESH : '') + dot + (vowel || (silentSheva && everyMark) ? mark : ''));
    voiced.push(!vowelless);
    const vowelName = vowel && (furtive ? `furtive ${vowel.name}` : vowel.name);
    parts.push({
      letter: shown,
      name: vowel ? `${consonant.name} with ${vowelName}` : consonant.name,
      translit: readings[0],
      ...(readings.length > 1 ? { also: readings.slice(1) } : {}),
      // The `e` of a hidden Sheva is right, but there's no mark on the page for it, so it isn't shown.
      ...(said === 'e' ? { unshown: readings.filter((r) => !own.includes(r)) } : {}),
      sound: vowel
        ? furtive
          ? `${vowel.sound}, then ${consonant.sound}`
          : `${consonant.sound}, then ${vowel.sound}`
        : // A yod or final he after a vowel it goes with is typed or not (`elohim`, `elohiym`).
          readings[0] === '' && consonant.sound !== 'silent'
          ? `silent here, or ${consonant.sound}`
          : consonant.sound,
      // No hebrewName: by now the letters' names are known, so their notes have nothing to play.
    });
    const alone = { ...consonant, letter: nfc(c.letter + (keepDagesh ? DAGESH : '') + dot), translit: own[0], also: own.slice(1) };
    pointedParts.push({
      letter: alone,
      sounds,
      ...(vowel ? { vowel: { sign: mark!, name: vowelName!, translit: vowel.translit } } : {}),
      ...(furtive ? { furtive } : {}),
      ...(point === SHEWA ? { sheva: vocalSheva ? 'vocal' : 'silent' } as const : {}),
      // A final He's dot (mappiq) isn't a dagesh.
      ...(dagesh && !(c.letter === 'ה' && last) && !endsWord ? { dagesh: doubled ? 'doubles' : 'single' } : {}),
    });
  });

  return {
    word: parts.map((p) => p.letter).join(''),
    count: entry.count,
    letters: parts,
    translit: parts.map((p) => p.translit).join(''),
    gloss: entry.gloss,
    pointed: { parts: pointedParts },
  };
}

/**
 * The divine name as one part: it isn't read by its letters, so there's
 * nothing to put together letter by letter (יְהוָה `adonay`).
 */
function divineNameItem(entry: PointedEntry, { translit, also, meaning }: (typeof DIVINE_NAMES)[string]): WordItem {
  const word = nfc(entry.word);
  const letter: WordLetter = { letter: word, name: 'The divine name', translit, also, sound: meaning };
  return {
    word,
    count: entry.count,
    letters: [letter],
    translit,
    gloss: entry.gloss,
    pointed: { parts: [{ letter, sounds: [''] }], divine: true },
  };
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const anyOf = (readings: string[]) => `(?:${readings.map(escapeRegExp).join('|')})`;
const partsOf = (item: WordItem) => {
  if (!item.pointed) throw new Error(`Word ${item.word} isn't read with its vowels`);
  return item.pointed.parts;
};
const isRightPointed = (item: WordItem, typed: string) => new RegExp(`^${item.letters.map((l) => anyOf(readingsOf(l))).join('')}$`).test(typed);

/**
 * Whether an answer is the word's letters without its vowels (`br'shyt` for
 * בְּרֵאשִׁית), the way every practice before this one was typed. It's
 * misreading the task, not the word: the learner gets a note and another try.
 * Holam vav and Shuruk are typed as their vowel either way.
 */
export function isLettersOnly(item: WordItem, answer: string): boolean {
  const typed = normalizeAnswer(answer);
  if (isRightPointed(item, typed)) return false;
  return new RegExp(`^${partsOf(item).map((p) => anyOf(readingsOf(p.letter))).join('')}$`).test(typed);
}

/** A Vav that's a vowel: וֹ or וּ. */
export const isVavVowel = (part: PointedPart) => /^[aeiou]$/.test(part.letter.translit);

/** A wrong answer that's right but for one vowel: the letter it's on, and what was typed for the vowel. */
export interface VowelSlip {
  /** Which of the word's letters. */
  index: number;
  /** Its letter and vowel; no `vowel` when the letter is the vowel itself (וֹ or וּ). */
  part: PointedPart;
  /** The vowel typed instead: '' for none. */
  typed: string;
}

/**
 * The one vowel an answer got wrong, if that's all it got wrong: right for
 * every letter, and for every vowel but one (`bera` for בָּרָא). A vowel letter
 * counts like a vowel mark (`tv` for טוֹב). A near miss, so the feedback names
 * the vowel. Null otherwise. When it could be either of two (`vayyas` for
 * וַיַּעַשׂ leaves out one `a`, the Yod's or the Ayin's), it's the one the
 * breakdown marks (readLetters, with the same `letters`), so the two agree.
 */
export function findVowelSlip(item: WordItem, answer: string, letters: WordLetter[] = []): VowelSlip | null {
  const typed = normalizeAnswer(answer);
  const parts = partsOf(item);
  if (isRightPointed(item, typed)) return null;
  const slips: VowelSlip[] = [];
  for (let i = 0; i < parts.length; i++) {
    const own = isVavVowel(parts[i]);
    if (!parts[i].vowel && !own) continue;
    const before = item.letters.slice(0, i).map((l) => anyOf(readingsOf(l))).join('');
    const after = item.letters.slice(i + 1).map((l) => anyOf(readingsOf(l))).join('');
    const letter = own ? '' : anyOf(readingsOf(parts[i].letter));
    const part = parts[i].furtive ? `([aeiou]?)${letter}` : `${letter}([aeiou]?)`;
    const match = new RegExp(`^${before}${part}${after}$`).exec(typed);
    const sounds = own ? readingsOf(parts[i].letter) : parts[i].sounds;
    if (match && !sounds.includes(match[1])) slips.push({ index: i, part: parts[i], typed: match[1] });
  }
  if (slips.length < 2) return slips[0] ?? null;
  const readings = readLetters(item, answer, letters);
  return slips.find((slip) => !readings[slip.index].right) ?? slips[0];
}

/**
 * The look-alike mix-up that explains a wrong answer, if one does: right but
 * for one letter read as a look-alike (`lookAlikes`, among `letters`), with its
 * vowel right (כָּרָא `kara` for בָּרָא). The mix-up is between the two letters,
 * without their vowels, so the hint for the pair applies.
 */
export function findPointedMixUp(item: WordItem, answer: string, letters: WordLetter[], lookAlikes: string[][]): MixUp | null {
  const typed = normalizeAnswer(answer);
  const parts = partsOf(item);
  if (isRightPointed(item, typed)) return null;
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  for (let i = 0; i < parts.length; i++) {
    const { letter, sounds } = parts[i];
    // Groups that have the letter as shown (בּ with its dagesh), as in findMixUp, so every pair has a hint.
    const similar = new Set(lookAlikes.filter((g) => g.some((x) => nfc(x) === letter.letter)).flat().map(nfc));
    for (const other of similar) {
      const readAs = byLetter.get(other);
      const misread = readAs ? misreadingsAs(letter, readAs) : [];
      if (!readAs || misread.length === 0) continue;
      const before = item.letters.slice(0, i).map((l) => anyOf(readingsOf(l))).join('');
      const after = item.letters.slice(i + 1).map((l) => anyOf(readingsOf(l))).join('');
      const part = parts[i].furtive ? anyOf(sounds) + anyOf(misread) : anyOf(misread) + anyOf(sounds);
      if (new RegExp(`^${before}${part}${after}$`).test(typed)) return { letter, readAs };
    }
  }
  return null;
}

/**
 * A furtive Patah read after its letter, the way every other vowel is
 * (`ruẖa` for רוּחַ): right but for that, so it's a near miss, and the note
 * says the Patah goes first. The part with the furtive Patah, or null.
 */
export function findFurtiveSwap(item: WordItem, answer: string): PointedPart | null {
  const typed = normalizeAnswer(answer);
  const parts = partsOf(item);
  const i = parts.findIndex((p) => p.furtive);
  if (i < 0 || isRightPointed(item, typed)) return null;
  const before = item.letters.slice(0, i).map((l) => anyOf(readingsOf(l))).join('');
  const { letter, sounds } = parts[i];
  return new RegExp(`^${before}${anyOf(readingsOf(letter))}${anyOf(sounds)}$`).test(typed) ? parts[i] : null;
}

/** What else the Divine Name page says people call God's name, and the same after לַ "to". */
const OTHER_NAMES = new Set(['hashem', 'lord', 'thelord', 'lahashem', 'lehashem', 'lhashem', "l'hashem", 'tohashem', 'tothelord']);

/**
 * The divine name read by its letters and vowel marks (`yehvah`, `yhvh`),
 * not as the word said in its place. It's knowing the custom, not reading the
 * letters, so the learner gets a note and another try.
 */
export function isDivineNameSpelledOut(item: WordItem, answer: string): boolean {
  if (!item.pointed?.divine) return false;
  const typed = normalizeAnswer(answer);
  // Its letters as a name (yhwh, yahweh, and jehovah, which the lesson tells of),
  // or another word people say for it (hashem, the LORD).
  return /^(?:l[aeiou]*)?[yj][aeiou]*h[aeiou]*[vwou][aeiou]*h?$/.test(typed) || OTHER_NAMES.has(typed);
}
