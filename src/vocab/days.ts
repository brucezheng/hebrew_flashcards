// The verse of the day, day by day: the verse each day brings and the word it
// teaches, and which day is the learner's today.
//
// A learner gets the next day's verse on each new calendar day they open the app
// and do it. A day they miss doesn't skip a verse: they pick up where they left
// off. Past the last day here, the verse card steps aside (todaysVerse is null),
// and once a new day is added, whoever ran out picks up there.
//
// Day 1 is the learner's first time in the app, so it's a daybreak with no way
// out until it's done (VerseOfTheDay.tsx). Days 2 and up are the same verse
// screen in daylight from the start, with a way out.
//
// For checking: /vocab/verse/<n> opens day n directly (dev tools only), and only records the day when n is the learner's today.

import { verseToday, type VocabState } from './store';

/** A day's verse: which day, where the verse is, how much of it, and the word it teaches (a word lesson's ID in words.ts). */
export interface DayVerse {
  /** From 1. */
  day: number;
  ref: string;
  /** Its first half (up to the main pause), or all of it. */
  part: 'first-half' | 'whole';
  word: string;
  /** How the verse spells the word, when that isn't just the word: with something on the front (וְאוֹר, הָאָרֶץ). */
  form?: string;
}

/**
 * The days, in order. Genesis 1's verses are Reading Practice: Genesis 1's (src/data/phrases.ts); the rest are
 * src/data/dayVerses.ts.
 */
export const DAYS: DayVerse[] = [
  /** וַיֹּאמֶר אֱלֹהִים יְהִי אוֹר וַיְהִי־אוֹר `vayomer elohim yehi or vayhi-or` "And God said, 'Let there be light,' and there was light." */
  { day: 1, ref: 'Genesis 1:3', part: 'whole', word: 'elohim' },
  /** נֵר־לְרַגְלִי דְבָרֶךָ וְאוֹר לִנְתִיבָתִי `ner-leragli devarekha ve'or lintivati` "Your word is a lamp to my feet and a light to my path." */
  { day: 2, ref: 'Psalm 119:105', part: 'whole', word: 'or', form: 'וְאוֹר' },
  /** טַעֲמוּ וּרְאוּ כִּי־טוֹב יְהוָה … `ta'amu ure'u ki-tov adonay` "Taste and see that the LORD is good …" */
  { day: 3, ref: 'Psalm 34:9', part: 'whole', word: 'tov' },
  /** וְאָהַבְתָּ אֵת יְהוָה אֱלֹהֶיךָ … `ve'ahavta et adonay elohekha` "Love the LORD your God …" */
  { day: 4, ref: 'Deuteronomy 6:5', part: 'whole', word: 'et' },
  /** לְדָוִד מִזְמוֹר לַיהוָה הָאָרֶץ … `ledavid mizmor ladonay ha'arets` "Of David, a psalm. The earth is the LORD's …" */
  { day: 5, ref: 'Psalm 24:1', part: 'whole', word: 'erets', form: 'הָאָרֶץ' },
  /** הַשָּׁמַיִם מְסַפְּרִים כְּבוֹד־אֵל … `hashamayim mesaperim kevod-el` "The heavens tell of the glory of God …" */
  { day: 6, ref: 'Psalm 19:2', part: 'whole', word: 'shamayim', form: 'הַשָּׁמַיִם' },
  /** וַיִּקְרָא אֱלֹהִים לָאוֹר יוֹם וְלַחֹשֶׁךְ קָרָא לָיְלָה … `vayikra elohim la'or yom velaẖoshekh kara layla` "God called the light day, and the darkness he called night …" */
  { day: 7, ref: 'Genesis 1:5', part: 'whole', word: 'kara' },
];

/** How many days are ready: past these, the verse steps aside until more are added. */
export const READY_DAYS = DAYS.length;

export const DAY_ONE = DAYS[0];

/** Day `n`, if it's one of the ready days. */
export const dayOf = (n: number): DayVerse | undefined => (Number.isInteger(n) ? DAYS[n - 1] : undefined);

/** Where the verse that brings in a word is ("Psalm 119:105"), if one of the ready days does. */
export const verseOfWord = (id: string): string | undefined => DAYS.find((d) => d.word === id)?.ref;

/**
 * The learner's verse today: which day it is, its verse, and whether they've done it today.
 * Null once they've done every ready day on earlier days: the verse card steps aside.
 */
export function todaysVerse(state: VocabState, now: number): { day: number; verse: DayVerse; done: boolean } | null {
  const { day, done } = verseToday(state, now);
  const verse = dayOf(day);
  return verse ? { day, verse, done } : null;
}
