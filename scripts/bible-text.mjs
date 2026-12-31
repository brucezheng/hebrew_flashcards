// Writes the Bible reader's Hebrew text and the shape of every book, from the
// Open Scriptures Hebrew Bible's files (the `morphhb` package's wlc/ folder,
// https://github.com/openscriptures/morphhb): the Westminster Leningrad Codex,
// which is in the public domain. It's the text the reading practices use too.
//
//   node scripts/bible-text.mjs <folder with Gen.xml, Exod.xml, …>
//
// It writes, under src/data/bible/:
//   <book>.json   its verses, by chapter, for the books in TEXTS
//   shape.json    for every book, how many verses each chapter has, and which
//                 verses end a paragraph (the text's own פ and ס), counted from
//                 the start of the book. That's enough to draw a book's sections
//                 without loading its text (src/data/bibleSections.ts).
//
// Cantillation, meteg, paseq and sof pasuq are taken off; every vowel mark,
// dagesh and shin or sin dot is kept. Where the text has a word written one way
// and read another (ketiv and qere), this has the one that's read.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = process.argv[2];
if (!from) {
  console.error('Usage: node scripts/bible-text.mjs <folder with Gen.xml, Exod.xml, …>');
  process.exit(1);
}
const out = fileURLToPath(new URL('../src/data/bible/', import.meta.url));

/** The books in their Hebrew order, by the ids in src/data/bibleBooks.ts, each with its files. */
const BOOKS = {
  genesis: ['Gen'],
  exodus: ['Exod'],
  leviticus: ['Lev'],
  numbers: ['Num'],
  deuteronomy: ['Deut'],
  joshua: ['Josh'],
  judges: ['Judg'],
  samuel: ['1Sam', '2Sam'],
  kings: ['1Kgs', '2Kgs'],
  isaiah: ['Isa'],
  jeremiah: ['Jer'],
  ezekiel: ['Ezek'],
  'the-twelve': ['Hos', 'Joel', 'Amos', 'Obad', 'Jonah', 'Mic', 'Nah', 'Hab', 'Zeph', 'Hag', 'Zech', 'Mal'],
  psalms: ['Ps'],
  proverbs: ['Prov'],
  job: ['Job'],
  'song-of-songs': ['Song'],
  ruth: ['Ruth'],
  lamentations: ['Lam'],
  ecclesiastes: ['Eccl'],
  esther: ['Esth'],
  daniel: ['Dan'],
  'ezra-nehemiah': ['Ezra', 'Neh'],
  chronicles: ['1Chr', '2Chr'],
};
/** The books whose text the reader has so far. */
const TEXTS = ['genesis', 'psalms'];

/** Cantillation, meteg, rafe, paseq, sof pasuq, the dots over and under letters, the inverted nun, the joiner that places marks, and the slashes between a word's parts. */
const NOT_KEPT = /[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3-\u05C6\u034F\u200C\u200D/]/g;

/** A file's chapters, each its verses: the text, and whether a paragraph ends with it. */
function chaptersOf(file) {
  const xml = readFileSync(join(from, `${file}.xml`), 'utf8');
  const chapters = [];
  for (const [, chapter, verse, body, after] of xml.matchAll(/<verse osisID="\w+\.(\d+)\.(\d+)">([\s\S]*?)<\/verse>([\s\S]*?)(?=<verse |<\/chapter>)/g)) {
    // A ketiv goes; its qere, in the note after it, is read in its place.
    const read = body
      .replace(/<w [^>]*type="x-ketiv"[^>]*>[^<]*<\/w>/g, '')
      .replace(/<note[^>]*>([\s\S]*?)<\/note>/g, (_, note) => [...note.matchAll(/<rdg type="x-qere">([\s\S]*?)<\/rdg>/g)].map((m) => m[1]).join(' '));
    let he = '';
    for (const [, word, seg] of read.matchAll(/<w [^>]*>([\s\S]*?)<\/w>|<seg type="x-maqqef">([^<]*)<\/seg>/g)) {
      if (seg !== undefined) he += '\u05BE';
      else he += (he && !he.endsWith('\u05BE') ? ' ' : '') + word.replace(/<[^>]*>/g, '').replace(NOT_KEPT, '');
    }
    const verses = (chapters[Number(chapter) - 1] ??= []);
    if (verses.length !== Number(verse) - 1) throw new Error(`${file} ${chapter}:${verse} is out of order`);
    verses.push({ he: he.normalize('NFC').trim(), ends: /<seg type="x-(pe|samekh)">/.test(body + after) });
  }
  return chapters;
}

const shape = {};
for (const [id, files] of Object.entries(BOOKS)) {
  const chapters = files.flatMap(chaptersOf);
  const verses = chapters.flat();
  const odd = verses.filter((v) => !v.he || /[^\u05B0-\u05BC\u05C1\u05C2\u05C7\u05D0-\u05EA\u05BE ]/.test(v.he));
  if (odd.length > 0) throw new Error(`${id}: ${odd.length} verses have something unexpected in them, like: ${odd[0].he}`);
  shape[id] = {
    chapters: chapters.map((c) => c.length),
    paragraphs: verses.flatMap((v, i) => (v.ends || i === verses.length - 1 ? [i] : [])),
  };
  // A book of several files is counted a file at a time: its paragraphs end where a file does.
  if (files.length > 1) {
    let at = -1;
    const ends = files.map((f) => (at += chaptersOf(f).flat().length));
    shape[id].paragraphs = [...new Set([...shape[id].paragraphs, ...ends])].sort((a, b) => a - b);
  }
  if (TEXTS.includes(id)) writeFileSync(join(out, `${id}.json`), `[\n${chapters.map((c) => ` ${JSON.stringify(c.map((v) => v.he))}`).join(',\n')}\n]\n`);
  console.log(id, chapters.length, 'chapters', verses.length, 'verses', shape[id].paragraphs.length, 'paragraphs');
}
writeFileSync(join(out, 'shape.json'), `{\n${Object.entries(shape).map(([id, s]) => ` ${JSON.stringify(id)}: ${JSON.stringify(s)}`).join(',\n')}\n}\n`);
