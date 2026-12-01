import type { LessonUnitDef } from '../engine/types';

// Lessons. Each lesson teaches a few letters (name, sound and shape come from
// alphabet.ts; the tip here is how to recognize the letter), then practices
// them until every question has been answered correctly.

export const lessonUnits: LessonUnitDef[] = [
  {
    id: 'alphabet',
    title: 'The alphabet',
    lessons: [
      {
        id: 'alphabet-1',
        title: 'Alef to He',
        intro: [
          'Biblical Hebrew is written from right to left. Its alphabet has 22 letters, and every one of them is a consonant. Vowels are small marks added above and below the letters; they come in a later unit.',
          'Some letters can take a dot inside them, called dagesh (בּ), which changes the sound of a few of them. These lessons teach the letters without it, so you learn each shape on its own first.',
          'This lesson covers the first five letters. Learn each one, then practice: name each letter, and pick each letter out by its name. Anything you miss comes back until you get it.',
        ],
        letters: [
          { letter: 'א', tip: 'A slanted stroke with an arm on each side. Alef has no sound of its own: it holds a vowel, which are indicated by diacritics. For example the dot in אָ makes it an "a".' },
          { letter: 'ב', tip: 'Bet means "house": a box that is open on the left, with a small heel sticking out at the bottom right. It makes a "v" sound, but sometimes a harder "b" sound when it has a dagesh (we\'ll learn what a dagesh is later).' },
          { letter: 'ג', tip: 'A stroke coming down, with a foot that kicks out to the left at the bottom.' },
          { letter: 'ד', tip: 'A roof with one leg on the right. The roof pokes out past the leg, making a sharp corner. Resh (ר), which comes later, is rounded instead.' },
          { letter: 'ה', tip: 'Like ד, with a second, shorter leg on the left that does not touch the roof. At the end of a word ה is usually silent.' },
        ],
      },
      {
        id: 'alphabet-2',
        title: 'Waw to Yod',
        intro: [
          'Five more letters. Three of them are thin strokes that are easy to mix up (ו ז י), so look closely at their heads and how far down they reach.',
        ],
        letters: [
          { letter: 'ו', tip: 'A single upright stroke with a small head pointing left. Waw is said v today; transliteration writes w, its original sound.' },
          { letter: 'ז', tip: 'Like ו, but the head sticks out on both sides instead of only to the left.' },
          { letter: 'ח', tip: 'Two legs joined by a roof, closed on both sides. ה has a gap at the top left; ח does not. It sounds like the ch in Scottish "loch".' },
          { letter: 'ט', tip: 'Rounded at the bottom and open at the top, with the right arm curling in.' },
          { letter: 'י', tip: 'The smallest letter: a short stroke hanging at the top of the line, about half the height of the others.' },
        ],
      },
      {
        id: 'alphabet-3',
        title: 'Kaf to Nun',
        intro: [
          'Four letters from the middle of the alphabet. Three of them (כ מ נ) take a different shape at the end of a word; those final forms are Lesson 6.',
        ],
        letters: [
          { letter: 'כ', tip: 'Rounded on the right and open on the left. Compare ב, which has a square corner and a heel. It makes a "ch" sound, as in "loch", but sometimes a harder "k" sound when it has a dagesh (we\'ll learn what a dagesh is later).' },
          { letter: 'ל', tip: 'The tallest letter, and the only one that rises above the top of the line.' },
          { letter: 'מ', tip: 'Look for the small gap at the bottom left, where the stroke does not quite close.' },
          { letter: 'נ', tip: 'Narrow: a short head, a stroke down and a short base. ג is similar, but its foot kicks out at an angle; כ is wider and rounded.' },
        ],
      },
      {
        id: 'alphabet-4',
        title: 'Samek to Tsade',
        intro: [
          'Four more letters. Two of them (פ צ) also have final forms, which come in Lesson 6.',
        ],
        letters: [
          { letter: 'ס', tip: 'Round and closed all the way around.' },
          { letter: 'ע', tip: 'Two arms meeting at the bottom, with a tail swinging down to the left. Like Alef, Ayin is silent today and holds a vowel; it was once a sound made deep in the throat.' },
          { letter: 'פ', tip: 'Like כ, with a small hook hanging down inside it from the top. It makes an "f" sound, but sometimes a harder "p" sound when it has a dagesh (we\'ll learn what a dagesh is later).' },
          { letter: 'צ', tip: 'A slanted stroke with a small arm on its right, sitting on a flat base. It sounds ts, as in "nets".' },
        ],
      },
      {
        id: 'alphabet-5',
        title: 'Qof to Tav',
        intro: [
          'The last letters of the alphabet. ש is one letter with two sounds: a dot over its right arm makes it Shin (sh), a dot over its left arm makes it Sin (s). Learn them as two letters.',
        ],
        letters: [
          { letter: 'ק', tip: 'Like ה, but the left leg drops below the line. Qof was originally a k said further back in the throat; today it sounds k.' },
          { letter: 'ר', tip: 'A rounded corner with one leg. Compare ד, whose roof pokes out at a sharp corner.' },
          { letter: 'שׂ', tip: 'Three arms rising from a base, like a crown. The dot over the left arm makes it Sin: s, as in "sit".' },
          { letter: 'שׁ', tip: 'The same shape with the dot over the right arm: Shin, sh as in "shut".' },
          { letter: 'ת', tip: 'Like ח, but the left leg ends in a small foot kicking out to the left.' },
        ],
      },
      {
        id: 'alphabet-6',
        title: 'Final forms',
        intro: [
          'Five letters take a different shape when they come at the end of a word: Kaf, Mem, Nun, Pe and Tsade (כ מ נ פ צ). The name and the sound stay the same; only the shape changes.',
          'Four of the five reach below the line: ך ן ף ץ. Final Mem (ם) stays on the line and closes into a box.',
        ],
        letters: [
          { letter: 'ך', tip: 'Kaf at the end of a word, straightened into a long stroke below the line, as in מֶלֶךְ "king". Compare ר, which stays on the line.' },
          { letter: 'ם', tip: 'Mem at the end of a word, closed into a square box, as in אָדָם "man". Compare ס, which is round.' },
          { letter: 'ן', tip: 'Nun at the end of a word: a long straight stroke below the line, as in בֵּן "son". Compare ו, which stays on the line.' },
          { letter: 'ף', tip: 'Pe at the end of a word: the hook inside, with the stroke dropping below the line.' },
          { letter: 'ץ', tip: 'Tsade at the end of a word: the arm on the right, with the stroke dropping straight below the line, as in אֶרֶץ "land".' },
        ],
      },
      {
        id: 'alphabet-review',
        title: 'Review: the whole alphabet',
        intro: [
          'Every letter and final form from Lessons 1 to 6, mixed together. Each one comes up once, and anything you miss comes back until you get it.',
        ],
        letters: [],
        review: true,
      },
    ],
  },
];

/**
 * Letters that are easy to confuse. Practice prefers these as wrong answers,
 * so you learn to tell them apart.
 */
export const LOOK_ALIKES: string[][] = [
  ['ב', 'כ', 'פ'],
  ['ג', 'נ'],
  ['ד', 'ר', 'ך'],
  ['ה', 'ח', 'ת', 'ק'],
  ['ו', 'ז', 'י', 'ן'],
  ['ם', 'ס', 'מ'],
  ['ע', 'צ'],
  ['שׂ', 'שׁ'],
  ['ך', 'ן'],
  // A final form and its ordinary form
  ['כ', 'ך'],
  ['נ', 'ן'],
  ['פ', 'ף'],
  ['צ', 'ץ'],
];
