// The books of the Hebrew Bible, in their Hebrew order and three groups, for the
// Bible reader. How long each is comes from src/data/bible/shape.json, and how
// each is divided from src/data/bibleSections.ts.

import type { BibleBook } from '../engine/bibleReader';
import shape from './bible/shape.json';

type Group = BibleBook['group'];

const book = (id: keyof typeof shape, group: Group, name: string, hebrew: string, more: Partial<BibleBook> = {}): BibleBook => ({
  id,
  group,
  name,
  hebrew,
  refName: name,
  chapters: shape[id].chapters,
  open: false,
  ...more,
});

export const BIBLE_BOOKS: BibleBook[] = [
  // Open: its text is here, so it has a map. The rest say "Soon".
  book('genesis', 'torah', 'Genesis', 'בְּרֵאשִׁית', { open: true }),
  book('exodus', 'torah', 'Exodus', 'שְׁמוֹת'),
  book('leviticus', 'torah', 'Leviticus', 'וַיִּקְרָא'),
  book('numbers', 'torah', 'Numbers', 'בְּמִדְבַּר'),
  book('deuteronomy', 'torah', 'Deuteronomy', 'דְּבָרִים'),
  book('joshua', 'neviim', 'Joshua', 'יְהוֹשֻׁעַ'),
  book('judges', 'neviim', 'Judges', 'שׁוֹפְטִים'),
  book('samuel', 'neviim', 'Samuel', 'שְׁמוּאֵל'),
  book('kings', 'neviim', 'Kings', 'מְלָכִים'),
  book('isaiah', 'neviim', 'Isaiah', 'יְשַׁעְיָהוּ'),
  book('jeremiah', 'neviim', 'Jeremiah', 'יִרְמְיָהוּ'),
  book('ezekiel', 'neviim', 'Ezekiel', 'יְחֶזְקֵאל'),
  book('the-twelve', 'neviim', 'The Twelve', 'תְּרֵי עָשָׂר'),
  book('psalms', 'ketuvim', 'Psalms', 'תְּהִלִּים', { open: true, refName: 'Psalm' }),
  book('proverbs', 'ketuvim', 'Proverbs', 'מִשְׁלֵי'),
  book('job', 'ketuvim', 'Job', 'אִיּוֹב'),
  book('song-of-songs', 'ketuvim', 'Song of Songs', 'שִׁיר הַשִּׁירִים'),
  book('ruth', 'ketuvim', 'Ruth', 'רוּת'),
  book('lamentations', 'ketuvim', 'Lamentations', 'אֵיכָה'),
  book('ecclesiastes', 'ketuvim', 'Ecclesiastes', 'קֹהֶלֶת'),
  book('esther', 'ketuvim', 'Esther', 'אֶסְתֵּר'),
  book('daniel', 'ketuvim', 'Daniel', 'דָּנִיֵּאל'),
  book('ezra-nehemiah', 'ketuvim', 'Ezra–Nehemiah', 'עֶזְרָא־נְחֶמְיָה'),
  book('chronicles', 'ketuvim', 'Chronicles', 'דִּבְרֵי הַיָּמִים'),
];
