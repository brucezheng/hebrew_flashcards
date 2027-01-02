import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/manifest.json';
import verseTimes from '../data/verseTimes.json';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { CREATION_WORDS } from '../data/creationWords';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from '../data/exceptionWords';
import { PHRASE_VERSES } from '../data/phrases';
import { PSALM_WORDS, PSALMS_VERSES } from '../data/psalmPhrases';
import { VOWEL_WORDS } from '../data/vowelWords';
import { nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import {
  answerPhrase,
  asInText,
  buildPhrases,
  checkPhrase,
  englishOf,
  englishOwners,
  isPhraseRoundOver,
  isRoundBegun,
  isRightOnLine,
  MAQAF,
  PHRASE_RAMP,
  PHRASE_ROUND_VERSES,
  phraseRounds,
  phraseBankWords,
  phraseRound,
  roundPlace,
  versesRead,
  partOf,
  startPhrasePractice,
  takeWords,
  type Phrase,
  verseText,
  wordLine,
  passageDone,
  readingTogether,
} from './phraseReading';
import { MAX_READING_MS } from './words';

const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'reading-genesis-1')!;
const psalms = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'reading-psalms-1-2')!;
const bank = lesson.rounds!.phrases!;
const verse = (ref: string) => bank.find((v) => v.ref === `Genesis ${ref}`)!;
const text = (phrase: Phrase) => phrase.english.map((e) => e.text).join(' ');

const courseLessons = lessonsIn(buildCourse(course, courseLetters, vowels));

describe.each([
  { name: 'The Creation Narrative', id: 'reading-genesis-1', verses: PHRASE_VERSES, ends: /[.”]$/ },
  // A psalm's verse can end on a question, or a colon before what's said next.
  { name: 'Psalms 1 and 2', id: 'reading-psalms-1-2', verses: PSALMS_VERSES, ends: /[.?:”]$/ },
])('the verses Reading Practice: $name reads', ({ id, verses, ends }) => {
  const lesson = courseLessons.find((l) => l.id === id)!;
  const bank = lesson.rounds!.phrases!;

  it('has a recording of each verse read whole, and when each of its words starts, so the verse page plays it with each word lit', () => {
    const recorded = new Set(Object.keys(manifest).map(nfc));
    const times = new Map(Object.entries(verseTimes as Record<string, number[]>).map(([v, t]) => [nfc(v), t]));
    for (const v of bank) {
      // The verse as its text has it and as its built words have it: the same, so the page finds the recording.
      const written = verseText(verses.find((t) => t.ref === v.ref)!);
      expect(verseText(v.verse), v.ref).toBe(written);
      expect(recorded.has(written), v.ref).toBe(true);
      const starts = times.get(written);
      expect(starts, v.ref).toHaveLength(v.verse.words.length);
      expect([...starts!].sort((a, b) => a - b), v.ref).toEqual(starts);
    }
  });

  it('has every word in the pointed word bank, spelled the same way', () => {
    const pointed = new Set([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES, ...CREATION_WORDS, ...PSALM_WORDS].map((w) => asInText(w.word)));
    for (const word of phraseBankWords(verses)) expect(pointed.has(asInText(word)), word).toBe(true);
  });

  it('is the lesson’s word bank, each word once', () => {
    const words = phraseBankWords(verses);
    expect(new Set(words).size).toBe(words.length);
    expect(lesson.words).toHaveLength(words.length);
  });

  it('shows each word as the text writes it, every mark there', () => {
    // A silent Sheva (לָיְלָה) and a doubling dagesh (הַשָּׁמַיִם) are hidden in Sight Reading Vowels, and shown here.
    const shown = new Set(lesson.words.map((w) => w.word));
    for (const word of phraseBankWords(verses)) expect(shown.has(nfc(word)), word).toBe(true);
  });

  it('ties every piece of English to a word of its phrase, and leaves no phrase without any', () => {
    for (const v of verses) {
      for (const p of v.halves.flat()) {
        const words = p.he.split(/[\s\u05BE]+/).length;
        expect(p.en.some(([, word]) => word !== undefined), p.he).toBe(true);
        for (const [piece, word] of p.en) if (word !== undefined) expect(word >= 1 && word <= words, `${p.he}: ${piece}`).toBe(true);
      }
    }
  });

  it('writes English with no quotes of the wrong kind and no double spaces', () => {
    for (const v of bank) {
      expect(text(v.verse), v.ref).not.toMatch(/"| {2}/);
      // Genesis 1:17 runs on into 1:18, one sentence over the two verses.
      expect(text(v.verse), v.ref).toMatch(v.ref === 'Genesis 1:17' ? /,$/ : ends);
    }
  });

  it('says how many verses its passage has', () => {
    expect(lesson.rounds!.passage!.verses).toBe(bank.length);
  });
});

describe('buildPhrases', () => {
  it('reads a verse as its phrases, its halves and the whole of it', () => {
    // The creation narrative: Genesis 1:1–2:3.
    expect(bank).toHaveLength(34);
    expect(bank.at(-1)!.ref).toBe('Genesis 2:3');
    expect(bank.slice(0, 5).map((v) => v.phrases.length)).toEqual([2, 4, 2, 4, 4]);
    // A verse with no atnah is one half.
    expect(bank.filter((v) => v.halves.length !== 2).map((v) => v.ref)).toEqual(['Genesis 1:13', 'Genesis 1:19', 'Genesis 1:23', 'Genesis 2:1']);
    const v = verse('1:1');
    expect(v.phrases.map((p) => p.id)).toEqual(['Genesis 1:1 a1', 'Genesis 1:1 b1']);
    expect(v.halves.map((p) => p.id)).toEqual(['Genesis 1:1 a', 'Genesis 1:1 b']);
    expect(v.verse.id).toBe('Genesis 1:1');
    expect(v.verse.words.map((w) => w.item.translit).join(' ')).toBe("bereshit bara elohim et hashamayim ve'et ha'arets");
    expect(text(v.verse)).toBe('In the beginning God created the heavens and the earth.');
  });

  it('keeps each piece of English on its word when lines are joined', () => {
    const v = verse('1:1').verse;
    // "the heavens" is the second word of the second half: the fifth of the verse.
    const heavens = v.english.find((e) => e.text === 'the heavens')!;
    expect(v.words[heavens.word!].item.translit).toBe('hashamayim');
    expect(v.parts.map((p) => [p.phrase.id, p.at])).toEqual([
      ['Genesis 1:1 a1', 0],
      ['Genesis 1:1 b1', 3],
    ]);
  });

  it('reads the two words a maqaf joins on their own, and keeps the maqaf on the first', () => {
    const p = verse('1:2').phrases[1];
    expect(p.words.map((w) => w.item.translit)).toEqual(['veẖoshekh', 'al', 'pene', 'tehom']);
    expect(p.words.map((w) => w.joined)).toEqual([false, true, false, false]);
    expect(p.words.every((w) => !w.item.word.includes(MAQAF))).toBe(true);
  });

  it('says what is off about a verse it can’t build', () => {
    const itemOf = (word: string) => lesson.words.find((w) => w.word === nfc(word));
    expect(() => buildPhrases([{ ref: 'Test 1:1', halves: [[{ he: 'בָּרָא שׁלום', en: [['created', 1]] }]] }], itemOf)).toThrow(/isn't in the lesson's words/);
    expect(() => buildPhrases([{ ref: 'Test 1:1', halves: [[{ he: 'בָּרָא', en: [['created', 2]] }]] }], itemOf)).toThrow(/tied to word 2/);
    expect(() => buildPhrases([{ ref: 'Test 1:1', halves: [[{ he: 'בָּרָא', en: [['created']] }]] }], itemOf)).toThrow(/none of its English/);
    expect(() => buildPhrases([{ ref: 'Test 1:1', halves: [[]] }], itemOf)).toThrow(/needs halves/);
  });
});

describe('phraseRound', () => {
  const sizes = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => phraseRound(bank, from + i).length);
  const refs = (round: number) => phraseRound(bank, round).map((v) => v.ref.replace('Genesis ', ''));
  const fakeBank = (n: number) => bank.slice(0, 1).concat(Array.from({ length: n - 1 }, () => bank[1]));

  it('is complete once the rounds have read every verse, the first time through', () => {
    expect(phraseRounds(bank)).toBe(10);
    expect(lesson.rounds!.toComplete).toBe(10);
    expect(phraseRounds([])).toBe(1);
  });

  it('starts with two verses a round and grows to five, the first time through', () => {
    expect(PHRASE_RAMP).toEqual([2, 2, 2, 3, 3, 4]);
    expect(PHRASE_ROUND_VERSES).toBe(5);
    expect(sizes(0, 10)).toEqual([2, 2, 2, 3, 3, 4, 5, 5, 5, 3]);
    expect(refs(0)).toEqual(['1:1', '1:2']);
    expect(refs(1)).toEqual(['1:3', '1:4']);
    expect(refs(8)).toEqual(['1:27', '1:28', '1:29', '1:30', '1:31']);
    expect(refs(9)).toEqual(['2:1', '2:2', '2:3']);
  });

  it('reads five a round every time after, then starts again', () => {
    expect(sizes(10, 17)).toEqual([5, 5, 5, 5, 5, 5, 4]);
    expect(refs(10)).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5']);
    expect(refs(16)).toEqual(['1:31', '2:1', '2:2', '2:3']);
    expect(refs(17)).toEqual(refs(10));
  });

  it('never leaves a single verse for a round of its own', () => {
    // 6 verses: 2, 2, then the last 2. 7: 2, 2, then the last 3, not 2 and 1.
    expect(phraseRounds(fakeBank(6))).toBe(3);
    expect(Array.from({ length: 3 }, (_, r) => phraseRound(fakeBank(7), r).length)).toEqual([2, 2, 3]);
    expect(Array.from({ length: 2 }, (_, r) => phraseRound(fakeBank(3), r).length)).toEqual([3, 3]);
  });

  it('reads a verse at a time in every round, in the order of the text, its phrases the parts of the line', () => {
    const lines = (round: number) => startPhrasePractice(phraseRound(bank, round)).phrases;
    for (let round = 0; round <= 16; round++) expect(lines(round).every((p) => p.level === 'verse'), String(round)).toBe(true);
    expect(lines(0).map((p) => p.id)).toEqual(bank.slice(0, 2).map((v) => v.ref));
    expect(lines(0)[1].parts.map((part) => part.phrase.id)).toEqual(bank[1].phrases.map((p) => p.id));
    // Which phrase a word of the verse is in: Genesis 1:2's are 4, 4, 3 and 3 words.
    expect([0, 3, 4, 7, 8, 13].map((w) => partOf(lines(0)[1], w))).toEqual([0, 0, 1, 1, 2, 3]);
  });

  it('starts from the first verse when the round count isn’t one', () => {
    for (const round of [1.5, -1, NaN]) expect(phraseRound(bank, round), String(round)).toEqual(bank.slice(0, 2));
  });

  it('reads five a round from the start for a passage with no ramp: Psalms 1 and 2', () => {
    const ps = psalms.rounds!.phrases!;
    const ramp = psalms.rounds!.passage!.ramp;
    expect(ramp).toEqual([]);
    expect(ps).toHaveLength(18);
    expect(phraseRounds(ps, ramp)).toBe(4);
    expect(psalms.rounds!.toComplete).toBe(4);
    const round = (r: number) => phraseRound(ps, r, ramp).map((v) => v.ref.replace('Psalm ', ''));
    expect(Array.from({ length: 4 }, (_, r) => round(r).length)).toEqual([5, 5, 5, 3]);
    expect(round(0)).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5']);
    expect(round(3)).toEqual(['2:10', '2:11', '2:12']);
    // And the same every time after.
    expect(round(4)).toEqual(round(0));
    expect(passageDone(ps, 1, ramp)).toBe(Math.round((100 * 5) / 18));
  });
});

describe('versesRead', () => {
  const read = (rounds: number) => {
    const { times, verses, next } = versesRead(bank, rounds);
    return { times, verses: verses.map((v) => v.ref.replace('Genesis ', '')), next: next?.ref.replace('Genesis ', '') ?? null };
  };

  it('has read nothing before the first round', () => {
    expect(read(0)).toEqual({ times: 0, verses: [], next: '1:1' });
    for (const rounds of [1.5, -1, NaN]) expect(read(rounds).times, String(rounds)).toBe(0);
  });

  it('says which verses have been read, and which is next', () => {
    expect(read(1)).toEqual({ times: 2, verses: ['1:1', '1:2'], next: '1:3' });
    expect(read(4)).toMatchObject({ times: 9, next: '1:10' });
    expect(read(9)).toMatchObject({ times: 31, next: '2:1' });
    expect(read(10)).toMatchObject({ times: 34, next: null });
    expect(read(10).verses).toHaveLength(34);
  });

  it('counts a verse again each time it’s read', () => {
    expect(read(11)).toMatchObject({ times: 39, next: null });
    expect(read(17).times).toBe(68);
  });

  it('adds up to the verses the rounds read', () => {
    let times = 0;
    for (let round = 0; round < 30; round++) {
      times += phraseRound(bank, round).length;
      expect(versesRead(bank, round + 1).times, String(round)).toBe(times);
    }
  });
});

describe('checkPhrase', () => {
  const phrase = verse('1:1').phrases[0];

  it('checks each word on its own', () => {
    expect(checkPhrase(phrase, ['bereshit', 'bara', 'elohim'])).toEqual([true, true, true]);
    expect(checkPhrase(phrase, ['bereshit', 'bada', 'elohim'])).toEqual([true, false, true]);
  });

  it('takes a word typed with hyphens between its syllables, as Sight Reading Syllables has them', () => {
    expect(checkPhrase(phrase, ['be-re-shit', 'ba-ra', 'e-lo-him'])).toEqual([true, true, true]);
    expect(checkPhrase(phrase, ['bere-shit', 'b-ada', 'elohim'])).toEqual([true, false, true]);
  });

  it('takes every way of typing a word that’s right', () => {
    expect(checkPhrase(phrase, ["bere'shit", "bara'", 'elohiym'])).toEqual([true, true, true]);
    expect(checkPhrase(verse('1:1').phrases[1], ['et', 'hashshamayim', "ve'et", 'haarets'])).toEqual([true, true, true, true]);
  });

  it('takes every line as the practice shows its reading', () => {
    for (const v of bank) expect(checkPhrase(v.verse, v.verse.words.map((w) => w.item.translit)), v.ref).toEqual(v.verse.words.map(() => true));
  });

  it('takes a doubled letter typed once, on a line and when the word comes back', () => {
    const { item } = verse('1:2').verse.words.find((w) => w.item.translit === 'hamayim')!;
    for (const typed of ['hamayim', 'hammayim', 'ha-mayim']) expect(isRightOnLine(item, typed), typed).toBe(true);
    expect(isRightOnLine(item, 'hamayam')).toBe(false);
  });

  it('counts a word that wasn’t typed as not read', () => {
    expect(checkPhrase(phrase, ['bereshit'])).toEqual([true, false, false]);
  });
});

describe('answerPhrase', () => {
  const all = (phrase: Phrase) => phrase.words.map(() => true);
  const missing = (phrase: Phrase, word: number) => phrase.words.map((_, i) => i !== word);
  const ids = (phrases: Phrase[]) => phrases.map((p) => p.id.replace('Genesis ', ''));

  it('moves on, and counts the line’s words, letters and time', () => {
    const start = startPhrasePractice(phraseRound(bank, 0));
    const lines = start.phrases;
    const after = answerPhrase(start, all(lines[0]), 4000);
    expect(after.answered).toBe(1);
    expect(after.phrases).toHaveLength(lines.length);
    expect(after.reading).toEqual({ words: 7, letters: lines[0].words.reduce((n, w) => n + w.item.letters.length, 0), ms: 4000 });
  });

  it('brings a missed word back on its own straight after its verse, and counts the reading all the same', () => {
    const start = startPhrasePractice([verse('1:2'), verse('1:3')]);
    const lines = start.phrases;
    const after = answerPhrase(start, missing(lines[0], 1), 4000);
    expect(after.phrases).toHaveLength(lines.length + 1);
    // The word comes after its verse, before 1:3, as a word of the phrase it's in.
    const back = after.phrases[1];
    expect(back.level).toBe('word');
    expect(back.id).toBe('Genesis 1:2 a1 w2');
    expect(back.ref).toBe('Genesis 1:2');
    expect(back.words.map((w) => w.item.word)).toEqual([lines[0].words[1].item.word]);
    expect(back.english).toEqual([{ text: englishOf(lines[0], 1), word: 0 }]);
    expect(after.again[1]).toBe(true);
    expect(after.phrases[2].ref).toBe('Genesis 1:3');
    expect(after.reading.words).toBe(lines[0].words.length);
  });

  it('brings back each missed word, in the order of the text, and only those', () => {
    const second = verse('1:2'); // four phrases
    const start = startPhrasePractice([second]);
    // A word of its second phrase, and one of its fourth.
    const right = second.verse.words.map((_, i) => i !== second.verse.parts[1].at && i !== second.verse.parts[3].at + 1);
    const practice = answerPhrase(start, right, 1000);
    const back = practice.phrases.filter((_, i) => practice.again[i]);
    expect(ids(back)).toEqual(['1:2 a2 w1', '1:2 b2 w2']);
    expect(back.map((p) => p.words[0].item.word)).toEqual([second.verse.words[second.verse.parts[1].at].item.word, second.verse.words[second.verse.parts[3].at + 1].item.word]);
  });

  it('gives a word with no English of its own none', () => {
    const first = verse('1:1');
    const et = first.phrases[1].words.findIndex((w) => englishOf(first.phrases[1], first.phrases[1].words.indexOf(w)) === '');
    expect(et).toBeGreaterThanOrEqual(0);
    expect(wordLine(first.phrases[1], et).english).toEqual([]);
  });

  it('adds nothing to the reading for a word that came back, and brings it back again if it’s missed again', () => {
    const start = startPhrasePractice([verse('1:1')]);
    let practice = answerPhrase(start, missing(start.phrases[0], 0), 1000);
    const read = practice.reading;
    expect(ids(practice.phrases)).toEqual(['1:1', '1:1 a1 w1']);
    practice = answerPhrase(practice, [false], 1000);
    expect(practice.reading).toEqual(read);
    expect(isPhraseRoundOver(practice)).toBe(false);
    expect(ids(practice.phrases)).toEqual(['1:1', '1:1 a1 w1', '1:1 a1 w1']);
    practice = answerPhrase(practice, [true], 1000);
    expect(isPhraseRoundOver(practice)).toBe(true);
  });

  it('doesn’t add a word that’s already waiting', () => {
    const start = startPhrasePractice([verse('1:2')]);
    const lines = start.phrases;
    const waiting = { ...start, phrases: [...lines, wordLine(lines[0].parts[0].phrase, 0)], again: [...start.again, true] };
    const practice = answerPhrase(waiting, missing(lines[0], 0), 1000);
    expect(practice.phrases.map((p) => p.id)).toEqual(waiting.phrases.map((p) => p.id));
  });

  it('counts a line’s reading for only so long', () => {
    const start = startPhrasePractice(phraseRound(bank, 0));
    const after = answerPhrase(start, all(start.phrases[0]), 10 * 60 * 60 * 1000);
    expect(after.reading.ms).toBe(MAX_READING_MS * 7);
  });
});

describe('takeWords', () => {
  // בְּרֵאשִׁית בָּרָא אֱלֹהִים: three words.
  const line = verse('1:1').phrases[0];
  const none = { check: false, slips: () => false };

  it('takes a word a space came after, and leaves what’s still being typed in the box', () => {
    expect(takeWords(line, [], ['bereshit'], '', none)).toEqual({ typed: ['bereshit'], taken: [0], box: '', sentBack: null, waits: false });
    expect(takeWords(line, ['bereshit'], ['Bara'], 'el', none)).toEqual({ typed: ['bereshit', 'bara'], taken: [1], box: 'el', sentBack: null, waits: false });
  });

  it('takes nothing for a space with no word before it, however many', () => {
    expect(takeWords(line, ['bereshit'], [], '', none)).toEqual({ typed: ['bereshit'], taken: [], box: '', sentBack: null, waits: false });
    expect(takeWords(line, ['bereshit'], ['', ''], '', none).typed).toEqual(['bereshit']);
  });

  it('takes words typed or pasted together one after another', () => {
    const all = takeWords(line, [], ['bereshit', 'bara'], 'elohim', none);
    expect(all).toEqual({ typed: ['bereshit', 'bara'], taken: [0, 1], box: 'elohim', sentBack: null, waits: false });
  });

  it('never checks the line on a space: the last word waits in the box for Check', () => {
    const spaced = takeWords(line, ['bereshit', 'bara'], ['elohim'], '', none);
    expect(spaced).toEqual({ typed: ['bereshit', 'bara'], taken: [], box: 'elohim', sentBack: null, waits: true });
    // Pasted with a space at its end, the same: the words before it go in, and it waits.
    expect(takeWords(line, [], ['bereshit', 'bara', 'elohim'], '', none)).toEqual({ typed: ['bereshit', 'bara'], taken: [0, 1], box: 'elohim', sentBack: null, waits: true });
    // A space in the middle of it is dropped, and the word stays whole.
    expect(takeWords(line, ['bereshit', 'bara'], ['elo'], 'him', none).box).toBe('elohim');
    const checked = takeWords(line, ['bereshit', 'bara'], ['elohim'], '', { ...none, check: true });
    expect(checked).toEqual({ typed: ['bereshit', 'bara', 'elohim'], taken: [2], box: '', sentBack: null, waits: false });
  });

  it('takes a word that isn’t the last with Enter too, and stops when the line is full', () => {
    expect(takeWords(line, [], ['bereshit'], '', { ...none, check: true }).typed).toEqual(['bereshit']);
    const more = takeWords(line, ['bereshit', 'bara'], ['elohim', 'et'], '', { ...none, check: true });
    expect(more.typed).toEqual(['bereshit', 'bara', 'elohim']);
    expect(more.box).toBe('');
  });

  it('sends back a word that misread the task, and takes nothing after it', () => {
    const slips = (_: unknown, word: string) => word === 'br';
    expect(takeWords(line, [], ['bereshit', 'br', 'elohim'], '', { check: false, slips })).toEqual({ typed: ['bereshit'], taken: [0], box: 'br', sentBack: 1, waits: false });
  });
});

describe('a line’s English', () => {
  it('goes under its word, without the sentence’s punctuation', () => {
    const [first, second] = verse('1:1').phrases;
    expect(first.words.map((_, i) => englishOf(first, i))).toEqual(['In the beginning', 'created', 'God']);
    // אֵת has no English of its own.
    expect(second.words.map((_, i) => englishOf(second, i))).toEqual(['', 'the heavens', 'and', 'the earth']);
  });

  it('puts a word’s pieces together when it has more than one', () => {
    const said = verse('1:3').phrases[0];
    expect(englishOf(said, 0)).toBe('And said');
    expect(englishOf(said, 2)).toBe('Let there be');
  });

  it('comes in with its word, and a word Hebrew doesn’t write with the piece after it', () => {
    const first = verse('1:1').phrases[0];
    // "In the beginning" (word 1), "God" (word 3), "created" (word 2): typing two words leaves a gap for "God".
    expect(englishOwners(first)).toEqual([0, 2, 1]);
    const darkness = verse('1:2').phrases[1];
    expect(darkness.english.map((e) => e.text)).toEqual(['and darkness', 'was', 'over', 'the face of', 'the deep.']);
    // "was" comes in with "over", which it leads into.
    expect(englishOwners(darkness)).toEqual([0, 1, 1, 2, 3]);
    // "has" goes with "not" (לֹא), not with "and", whose word also has "in the seat of" further on.
    const seat = psalms.rounds!.phrases![0].phrases[4];
    expect(seat.english.map((e) => e.text)).toEqual(['and', 'has', 'not', 'sat', 'in the seat of', 'mockers.']);
    expect(englishOwners(seat)).toEqual([0, 2, 2, 3, 0, 1]);
    // Last in its line, there's only the piece before it.
    expect(englishOwners({ ...seat, english: [{ text: 'God', word: 0 }, { text: 'is', word: null }] })).toEqual([0, 0]);
  });
});

describe('passageDone', () => {
  it('is the share of the passage’s verses read at least once, as a whole percent', () => {
    expect(passageDone(bank, 0)).toBe(0);
    expect(passageDone(bank, 1)).toBe(Math.round((100 * 2) / bank.length));
    expect(passageDone(bank, phraseRounds(bank))).toBe(100);
    expect(passageDone(bank, phraseRounds(bank) + 3)).toBe(100);
  });
});

describe('readingTogether', () => {
  const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
  const record = (rounds: number, words: number, letters: number) => ({ rounds, missed: [], updatedAt: 0, reading: { words, letters, ms: 60_000, best: [] } });

  it('adds up what every reading practice has read: verses, words and letters', () => {
    const together = readingTogether(lessons, {
      'reading-genesis-1': record(2, 30, 120),
      'reading-psalms-1-2': record(1, 50, 200),
      // Another practice's reading isn't a reading practice's.
      'full-sight-reading': record(3, 75, 300),
    });
    // The Creation Narrative's first two rounds read 2 verses each; Psalms' first, 5.
    expect(together).toEqual({ verses: 4 + 5, words: 80, letters: 320 });
  });

  it('is nothing before any reading practice has a round', () => {
    expect(readingTogether(lessons, {})).toEqual({ verses: 0, words: 0, letters: 0 });
  });
});

describe('roundPlace', () => {
  const verses = phraseRound(bank, 0);
  const start = startPhrasePractice(verses);
  const first = verses[0].verse;

  it('is on the phrase of the word to type, with the verse not read yet', () => {
    const second = first.parts[1];
    expect(roundPlace(start, 0, false)).toEqual({ verse: 0, read: 0, words: [0, first.parts[0].phrase.words.length - 1], word: 0 });
    expect(roundPlace(start, second.at, false)).toMatchObject({ verse: 0, read: 0, words: [second.at, second.at + second.phrase.words.length - 1], word: second.at });
  });

  it('has no word to type once every one is, and has read all of it once it is checked', () => {
    const all = first.words.length;
    expect(roundPlace(start, all, false)).toMatchObject({ verse: 0, read: 0, word: null });
    expect(roundPlace(start, all, true)).toEqual({ verse: 0, read: 1, words: [0, all - 1], word: null });
  });

  it('is on just the word, in a verse already read, when one comes back', () => {
    const missed = answerPhrase(start, first.words.map((_, i) => i !== 2), 0);
    expect(roundPlace(missed, 0, false)).toEqual({ verse: 0, read: 1, words: [2, 2], word: 2 });
    const on = answerPhrase(start, first.words.map(() => true), 0);
    expect(roundPlace(on, 0, false)).toMatchObject({ verse: 1, read: 1, word: 0 });
  });
});

describe('isRoundBegun', () => {
  const start = startPhrasePractice(phraseRound(bank, 0));
  const all = start.phrases[0].words.length;

  it("isn't until the first word is typed, and is from then on", () => {
    expect(isRoundBegun(roundPlace(start, 0, false))).toBe(false);
    expect(isRoundBegun(roundPlace(start, 1, false))).toBe(true);
    expect(isRoundBegun(roundPlace(start, all, false))).toBe(true);
    expect(isRoundBegun(roundPlace(start, all, true))).toBe(true);
  });

  it('is at the start of a later verse, and of a word of the first that comes back', () => {
    const right = Array.from({ length: all }, () => true);
    expect(isRoundBegun(roundPlace(answerPhrase(start, right, 0), 0, false))).toBe(true);
    expect(isRoundBegun(roundPlace(answerPhrase(start, right.map((_, i) => i !== 0), 0), 0, false))).toBe(true);
  });
});
