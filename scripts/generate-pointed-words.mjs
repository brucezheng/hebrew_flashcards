// Generate src/data/pointedWords.ts: every distinct pointed word of Genesis 1 and
// Psalm 2, split into syllables and transliterated, for the practices that read
// pointed words (and, for Sight Reading 2, the words with only the dots in ב כ פ
// and ש). Also src/data/passages.ts: the phrases and sentences for Extended Practice.
//
// The glosses (src/data/glosses.ts) and sentence translations
// (src/data/translations.ts) are written by hand; tests check they cover this
// output.
//
//   npm pack morphhb && tar xzf morphhb-*.tgz        # the Open Scriptures Hebrew Bible
//   node scripts/generate-pointed-words.mjs package/wlc
//
// The rules follow docs/TRANSLITERATION.md, plus the Diacritics curriculum's
// choices: a final ה is written h, and a shewa after a long vowel is said
// (SHEWA_AFTER_LONG_VOWEL below). Code can't always tell a qamets hatuf or a
// said shewa, so the output is meant to be checked by hand: fix a word in
// OVERRIDES here (so the fix survives a re-run), not only in the output.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/generate-pointed-words.mjs <path to morphhb wlc/>');
  process.exit(1);
}

/** 'said' follows the classical grammars (שֹׁמְרִים sho-me-rim); 'silent' follows modern speech (shom-rim). */
const SHEWA_AFTER_LONG_VOWEL = 'said';

/** Words whose qamets is a qamets hatuf (o). כָּל joined by a maqaf is found on its own. */
const QAMETS_HATUF = new Set(['קָדְשִׁי', 'לְאָכְלָה'].map((w) => w.normalize('NFC')));

/** כָּל, "all": before a maqaf it's unstressed, and its qamets is a qamets hatuf (kol). */
const isKol = (word) => /כ\u05B8ל$/.test(word.normalize('NFD').replace(/\u05BC/g, ''));

/**
 * A word's row in pointedWords.ts. Words written the same (כָּל on its own and
 * before a maqaf) but read differently get a row each: "כָּל|" and "כָּל|maqaf".
 */
const rowKey = ({ word, maqaf }) => `${word}|${maqaf && isKol(word) ? 'maqaf' : ''}`;

/** Hand fixes: rowKey → syllables as `translit` with hyphens, e.g. { 'כָּל|maqaf': 'kol' }. */
const OVERRIDES = {};

/** The divine name is read aloud as another word, so the practices leave it out. */
const LEAVE_OUT = new Set(['יְהוָה', 'יְהוִה'].map((w) => w.normalize('NFC')));

// ---------- Reading the text ----------

const SHEWA = 'ְ', HATAF_SEGOL = 'ֱ', HATAF_PATAH = 'ֲ', HATAF_QAMATS = 'ֳ';
const HIRIQ = 'ִ', TSERE = 'ֵ', SEGOL = 'ֶ', PATAH = 'ַ', QAMATS = 'ָ';
const HOLAM = 'ֹ', HOLAM_HASER = 'ֺ', QUBUTS = 'ֻ', DAGESH = 'ּ', SHIN_DOT = 'ׁ', SIN_DOT = 'ׂ';
const VOWELS = new Set([SHEWA, HATAF_SEGOL, HATAF_PATAH, HATAF_QAMATS, HIRIQ, TSERE, SEGOL, PATAH, QAMATS, HOLAM, HOLAM_HASER, QUBUTS]);
const KEEP = new Set([...VOWELS, DAGESH, SHIN_DOT, SIN_DOT]);
const isLetter = (c) => c >= 'א' && c <= 'ת';

/**
 * Each word (a <w>) of the verses whose osisID matches, without accents: its
 * verse, whether a maqaf follows it, and its place in the verse's accent
 * divisions (the OSHB's `n`, e.g. "1.0"; null for a word that doesn't end one).
 */
function words(file, verse) {
  const xml = readFileSync(join(dir, file), 'utf8');
  const out = [];
  for (const [, id, body] of xml.matchAll(/<verse osisID="([^"]+)">([\s\S]*?)<\/verse>/g)) {
    if (!verse.test(id)) continue;
    for (const [, attrs, text, after] of body.matchAll(/<w ([^>]*)>([^<]*)<\/w>(\s*<seg type="x-maqqef">)?/g)) {
      const word = Array.from(text.replace(/\//g, '').normalize('NFD'))
        .filter((c) => isLetter(c) || KEEP.has(c))
        .join('')
        .normalize('NFC');
      if (word) out.push({ word, maqaf: !!after, verse: id, n: attrs.match(/\bn="([^"]+)"/)?.[1] ?? null });
    }
  }
  return out;
}

// ---------- Transliteration ----------

const LETTER = {
  א: "'", ב: 'v', 'בּ': 'b', ג: 'g', ד: 'd', ה: 'h', ו: 'v', ז: 'z', ח: 'ẖ', ט: 't', י: 'y', כ: 'kh', 'כּ': 'k', ך: 'kh', 'ךּ': 'k',
  ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: "'", פ: 'f', 'פּ': 'p', ף: 'f', צ: 'ts', ץ: 'ts', ק: 'k', ר: 'r',
  'שׁ': 'sh', 'שׂ': 's', ש: 'sh', ת: 't',
};
const BGDKPT = new Set(['ב', 'ג', 'ד', 'כ', 'ך', 'פ', 'ת']);
const VOWEL_SOUND = {
  [HATAF_SEGOL]: 'e', [HATAF_PATAH]: 'a', [HATAF_QAMATS]: 'o', [HIRIQ]: 'i', [TSERE]: 'e', [SEGOL]: 'e',
  [PATAH]: 'a', [QAMATS]: 'a', [HOLAM]: 'o', [HOLAM_HASER]: 'o', [QUBUTS]: 'u',
};
const LONG = new Set([QAMATS, TSERE, HOLAM, HOLAM_HASER]);

function clusters(word) {
  const out = [];
  for (const c of word.normalize('NFD')) {
    if (isLetter(c)) out.push({ letter: c, marks: new Set(), i: out.length });
    else out.at(-1)?.marks.add(c);
  }
  for (const cl of out) {
    cl.vowel = [...cl.marks].find((m) => VOWELS.has(m)) ?? null;
    cl.dagesh = cl.marks.has(DAGESH);
    cl.text = (cl.letter + [...cl.marks].join('')).normalize('NFC');
  }
  return out;
}

/**
 * A pointed word → syllables, each { he, translit }, and tags for what it needs:
 * 'silent' (a silent shewa), 'shewa' (a shewa Lesson 14's rules settle),
 * 'doubling' (a dagesh forte), 'mappiq', 'furtive' (furtive patah), 'hatuf'
 * (qamets hatuf). Syllable Sight Reading 1 takes the words that need none of these.
 */
export function syllabify(word, { maqaf = false } = {}) {
  const cl = clusters(word);
  const n = cl.length;
  const tags = new Set();
  const hatuf = QAMETS_HATUF.has(word) || (maqaf && isKol(word));

  // Vowel letters and silent letters: who carries which vowel.
  for (let i = 0; i < n; i++) {
    const c = cl[i], prev = cl[i - 1], next = cl[i + 1];
    c.role = 'consonant';
    const bare = (p) => !p.vowel && p.role === 'consonant';
    if (c.letter === 'ו' && c.dagesh && !c.vowel && (!prev || bare(prev))) {
      if (prev) {
        c.role = 'mater';
        prev.sound = 'u';
        prev.long = true;
      } else {
        c.role = 'vowel'; // a word starting with וּ: the syllable u
      }
    } else if (c.letter === 'ו' && c.vowel === HOLAM && !c.dagesh && prev && bare(prev)) {
      c.role = 'mater';
      prev.sound = 'o';
      prev.long = true;
    } else if (c.letter === 'י' && !c.vowel && !c.dagesh && prev && [HIRIQ, TSERE, SEGOL].includes(prev.vowel)) {
      c.role = 'mater';
      prev.long = true;
    } else if (c.letter === 'י' && !c.vowel && !c.dagesh && prev?.vowel === QAMATS && next?.letter === 'ו' && i + 2 === n && !next.vowel && !next.dagesh) {
      c.role = 'silent'; // -ָיו: av
    }
  }
  // An א with no vowel of its own (and none from a vowel letter after it) is silent.
  for (const c of cl) if (c.letter === 'א' && !c.vowel && !c.sound && c.i > 0 && c.role === 'consonant') c.role = 'silent';

  // Each consonant's sound and vowel.
  const units = [];
  for (let i = 0; i < n; i++) {
    const c = cl[i];
    if (c.role === 'mater' || c.role === 'silent') continue;
    if (c.role === 'vowel') {
      units.push({ c, cons: '', vowel: 'u', long: true });
      continue;
    }
    const prevSound = (() => {
      // Does the letter come right after a vowel? (For dagesh forte.)
      for (let j = i - 1; j >= 0; j--) {
        const p = cl[j];
        if (p.role === 'mater' || p.role === 'vowel') return true;
        if (p.role === 'silent') continue;
        return !!(p.sound || (p.vowel && p.vowel !== SHEWA) || (p.vowel === SHEWA && p.saidShewa));
      }
      return false;
    })();
    let doubled = false;
    if (c.dagesh) {
      if (c.letter === 'ה' && i === n - 1) tags.add('mappiq');
      else if (i > 0 && prevSound) doubled = true;
    }
    const key = (c.letter + (c.dagesh && BGDKPT.has(c.letter) ? DAGESH : '') + (c.marks.has(SHIN_DOT) ? SHIN_DOT : c.marks.has(SIN_DOT) ? SIN_DOT : '')).normalize('NFC');
    let cons = LETTER[key] ?? LETTER[c.letter];
    let vowel = c.sound ?? (c.vowel && c.vowel !== SHEWA ? VOWEL_SOUND[c.vowel] : null);
    let long = c.long || LONG.has(c.vowel);
    // Qamets hatuf: the qamets of a closed syllable (its next letter has a silent shewa), or כָל's.
    const nextC = cl[i + 1];
    if (c.vowel === QAMATS && hatuf && (nextC?.vowel === SHEWA || (c.letter === 'כ' && nextC?.letter === 'ל' && i + 2 === n))) {
      vowel = 'o';
      long = false;
      tags.add('hatuf');
    }
    const u = { c, cons, vowel, long, doubled, shewa: c.vowel === SHEWA, reduced: [HATAF_PATAH, HATAF_SEGOL, HATAF_QAMATS].includes(c.vowel) };
    // Furtive patah: said before a final ח, ע or הּ.
    const last = i === n - 1;
    if (last && c.vowel === PATAH && (c.letter === 'ח' || c.letter === 'ע' || (c.letter === 'ה' && c.dagesh))) {
      const before = units.at(-1);
      if (before && before.vowel && before.vowel !== 'a') {
        u.furtive = true;
        tags.add('furtive');
      }
    }
    if (doubled) tags.add('doubling');
    // Said or silent shewa.
    if (u.shewa) {
      const prev = units.at(-1);
      let said;
      if (last) said = false;
      else if (!prev) said = true;
      else if (doubled) said = true;
      else if (prev.shewa) {
        said = !prev.said;
        if (said) tags.add('shewa');
      } else if (prev.long && prev.vowel) {
        said = SHEWA_AFTER_LONG_VOWEL === 'said';
        tags.add('shewa');
      } else said = false;
      if (last && units.length > 0) tags.add('shewa');
      if (!said) tags.add('silent');
      u.said = said;
      c.saidShewa = said;
      if (said) u.vowel = 'e';
    }
    units.push(u);
  }

  // Syllables: each starts with a consonant and its vowel; a consonant without one closes the syllable before it.
  const sylls = [];
  const doubles = (cons) => cons.length === 1 && cons !== "'";
  for (let k = 0; k < units.length; k++) {
    const u = units[k];
    const last = k === units.length - 1;
    const atStart = sylls.length === 0;
    if (u.furtive) {
      const s = sylls.at(-1);
      s.translit += 'a' + (u.cons === "'" ? '' : u.cons);
      s.clusters.push(u.c.i);
      continue;
    }
    if (u.vowel) {
      if (u.doubled && sylls.length && doubles(u.cons)) sylls.at(-1).translit += u.cons;
      const onset = (u.cons === "'" && atStart) ? '' : u.cons;
      sylls.push({ translit: onset + u.vowel, clusters: [u.c.i] });
    } else {
      const s = sylls.at(-1);
      if (!s) {
        sylls.push({ translit: u.cons, clusters: [u.c.i] });
        continue;
      }
      let cons = u.cons;
      if (cons === "'" && last) cons = ''; // a final א or ע isn't written
      // A final ה is written h, even when it's silent (the curriculum's rule, not the Academy's).
      s.translit += cons;
      s.clusters.push(u.c.i);
    }
  }
  // Vowel letters and silent letters go with the syllable before them.
  for (const c of cl) {
    if (c.role !== 'mater' && c.role !== 'silent') continue;
    const s = [...sylls].reverse().find((s) => Math.min(...s.clusters) < c.i) ?? sylls[0];
    s.clusters.push(c.i);
  }
  const syllables = sylls.map((s) => ({
    he: s.clusters.sort((a, b) => a - b).map((i) => cl[i].text).join(''),
    translit: s.translit,
  }));
  return { syllables, tags: [...tags].sort() };
}

// ---------- Sight Reading 2: letters, with only the dots that change a sound ----------

/** The word with no vowels, and no dagesh except in ב כ פ; shin and sin dots stay. */
export function dotsOnly(word) {
  return clusters(word)
    .map((c) => {
      const dot = c.marks.has(SHIN_DOT) ? SHIN_DOT : c.marks.has(SIN_DOT) ? SIN_DOT : '';
      const dagesh = c.dagesh && 'בכפ'.includes(c.letter) ? DAGESH : '';
      return (c.letter + dagesh + dot).normalize('NFC');
    })
    .join('');
}

// ---------- Output ----------

const tokens = [...words('Gen.xml', /^Gen\.1\.\d+$/), ...words('Ps.xml', /^Ps\.2\.\d+$/)];
const entries = new Map();
for (const t of tokens) {
  if (LEAVE_OUT.has(t.word)) continue;
  const key = rowKey(t);
  const e = entries.get(key) ?? { word: t.word, maqaf: t.maqaf, count: 0 };
  e.count++;
  entries.set(key, e);
}
const rows = [...entries.values()].map((e) => {
  const { syllables, tags } = syllabify(e.word, { maqaf: e.maqaf });
  const fixed = OVERRIDES[rowKey(e)];
  const translit = fixed ?? syllables.map((s) => s.translit).join('-');
  if (fixed && fixed.split('-').length !== syllables.length) throw new Error(`Override for ${rowKey(e)} has a different number of syllables`);
  return { ...e, he: syllables.map((s) => s.he).join('|'), translit, tags };
});
// Words written the same (כָּל on its own and before a maqaf) but read differently stay apart.
rows.sort((a, b) => b.count - a.count || a.word.length - b.word.length || a.word.localeCompare(b.word));

/** Whether a word has a letter whose sound a dot decides: ב כ פ (not the final forms, always kh and f) or ש. */
export const hasDotLetter = (word) => /[בכפש]/.test(word);

const dots = new Map();
for (const { word } of tokens) {
  const d = dotsOnly(word);
  if (!hasDotLetter(d)) continue;
  dots.set(d, (dots.get(d) ?? 0) + 1);
}
const dotRows = [...dots].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length);

const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
const out = `import type { WordBankEntry } from '../engine/types';

// Generated by scripts/generate-pointed-words.mjs from the Westminster Leningrad
// Codex (the \`morphhb\` npm package): every distinct pointed word of Genesis 1
// and Psalm 2, accents removed. Check a transliteration by hand and fix it in
// OVERRIDES in the script, so a re-run keeps the fix. יְהוָה is left out.

/**
 * [pointed word, count, syllables in Hebrew (split by |), transliteration by
 * syllable (split by -), what it needs]. Needs: 'silent' (a silent shewa),
 * 'shewa' (a shewa Lesson 14's rules settle), 'doubling' (dagesh forte),
 * 'mappiq', 'furtive' (furtive patah), 'hatuf' (qamets hatuf).
 */
export type PointedRow = [word: string, count: number, he: string, translit: string, needs: string];

export const POINTED_WORDS: PointedRow[] = [
${rows.map((r) => `  [${q(r.word)}, ${r.count}, ${q(r.he)}, ${q(r.translit)}, ${q(r.tags.join(' '))}],`).join('\n')}
];

/**\n * The words of Genesis 1 and Psalm 2 with a ב, כ, פ or ש, written with no vowels\n * and only the dots in those letters. For Sight Reading 2.\n */
export const DOTTED_WORDS: WordBankEntry[] = [
${dotRows.map(([w, c]) => `  { word: ${q(w)}, count: ${c} },`).join('\n')}
];
`;
writeFileSync(new URL('../src/data/pointedWords.ts', import.meta.url), out);
console.log(`${rows.length} pointed words, ${dotRows.length} dotted words`);

// ---------- src/data/passages.ts: phrases and sentences for Extended Practice ----------

/**
 * Longest a Reading Sentences passage should be, in letters. A longer verse is
 * split at its accent divisions, then the pieces are joined back up to this
 * length; a piece shorter than SENTENCE_MIN joins a neighbor anyway.
 */
const SENTENCE_MAX = 45;
const SENTENCE_MIN = 12;
/** Longest a phrase can be, in letters (Reading Phrases II). */
const PHRASE_MAX = 20;

const BOOK = { Gen: 'Genesis', Ps: 'Psalm' };
const letterCount = (span) => span.reduce((n, t) => n + Array.from(t.word).filter(isLetter).length, 0);
/** Words joined by a maqaf count as one. */
const groupCount = (span) => span.filter((t) => !t.maqaf).length;
const leftOut = (span) => span.some((t) => LEAVE_OUT.has(t.word));
const translitOf = new Map(rows.map((r) => [rowKey(r), r.translit]));
/** A passage as written, maqafs and all: how two passages are told apart. */
const textOf = (span) => span.map((t) => t.word + (t.maqaf ? '־' : ' ')).join('').trim();

/**
 * A verse as a tree of its accent divisions: each span splits after its words
 * with the shallowest `n` (not counting its last word, which ends the span).
 */
function divide(span) {
  const depth = (t) => t.n.split('.').length;
  const inner = span.slice(0, -1).filter((t) => t.n);
  if (!inner.length) return { span, children: [] };
  const top = Math.min(...inner.map(depth));
  const children = [];
  let start = 0;
  span.forEach((t, i) => {
    if (i === span.length - 1 || (t.n && depth(t) === top)) {
      children.push(divide(span.slice(start, i + 1)));
      start = i + 1;
    }
  });
  return { span, children };
}

const verses = new Map();
for (const t of tokens) verses.set(t.verse, [...(verses.get(t.verse) ?? []), t]);

const phraseCounts = new Map();
const sentences = [];
for (const [id, span] of verses) {
  const [book, chapter, verse] = id.split('.');
  const ref = `${BOOK[book]} ${chapter}:${verse}`;
  const root = divide(span);
  const walk = (node) => {
    const s = node.span;
    if (groupCount(s) >= 2 && letterCount(s) <= PHRASE_MAX && !leftOut(s)) {
      const key = textOf(s);
      const e = phraseCounts.get(key) ?? { span: s, ref, count: 0 };
      e.count++;
      phraseCounts.set(key, e);
    }
    node.children.forEach(walk);
  };
  walk(root);
  // Whole verses where they're short enough. Otherwise the smallest divisions
  // that are, or that have no divisions; null where one with יְהוָה was left out.
  const pieces = [];
  const cut = (node) => {
    if (leftOut(node.span) && !node.children.length) pieces.push(null);
    else if ((letterCount(node.span) <= SENTENCE_MAX && !leftOut(node.span)) || !node.children.length) pieces.push(node.span);
    else node.children.forEach(cut);
  };
  cut(root);
  // Join neighbors back up, never across a gap.
  const parts = [];
  let run = [];
  const flush = () => {
    const joined = [];
    for (const p of run) {
      const last = joined.at(-1);
      if (last && letterCount(last) + letterCount(p) <= SENTENCE_MAX) joined[joined.length - 1] = [...last, ...p];
      else joined.push(p);
    }
    // A piece too short to read as a sentence joins its shorter neighbor.
    for (let i = 0; i < joined.length; i++) {
      if (joined.length < 2 || letterCount(joined[i]) >= SENTENCE_MIN) continue;
      const j = i === 0 ? 1 : i === joined.length - 1 ? i - 1 : letterCount(joined[i - 1]) <= letterCount(joined[i + 1]) ? i - 1 : i + 1;
      const [a, b] = [Math.min(i, j), Math.max(i, j)];
      joined.splice(a, 2, [...joined[a], ...joined[b]]);
      i = -1;
    }
    // Left on its own by a gap and too short to join anything, it's a phrase, not a sentence (Reading Phrases has it).
    const alone = pieces.includes(null) && joined.length === 1;
    parts.push(...joined.map((p) => ({ span: p, keep: !alone || letterCount(p) >= SENTENCE_MIN })));
    run = [];
  };
  for (const p of pieces) {
    if (p) run.push(p);
    else {
      flush();
      parts.push({ span: null, keep: false }); // left out, but it still takes a letter
    }
  }
  flush();
  // Parts are lettered by where they fall in the verse, counting any left out.
  parts.forEach(({ span: p, keep }, i) => {
    if (!keep) return;
    const whole = p.length === span.length;
    const text = textOf(p);
    // The same words again elsewhere (וַיַּרְא אֱלֹהִים כִּי־טוֹב) are one sentence, under the first ref.
    const again = sentences.find((s) => textOf(s.span) === text);
    if (again) again.count = (again.count ?? 1) + 1;
    else sentences.push({ ref: whole ? ref : `${ref}${'abcdefgh'[i]}`, span: p, whole });
  });
}

const tokenOut = (t) => `[${q(t.word)}, ${q(translitOf.get(rowKey(t)))}${t.maqaf ? ', 1' : ''}]`;
const passage = ({ ref, span, count, whole }) =>
  `  { ref: ${q(ref)}, ${count ? `count: ${count}, ` : ''}${whole ? 'whole: true, ' : ''}letters: ${letterCount(span)}, words: [${span.map(tokenOut).join(', ')}] },`;
const phrases = [...phraseCounts.values()].sort((a, b) => letterCount(a.span) - letterCount(b.span) || b.count - a.count);

writeFileSync(
  new URL('../src/data/passages.ts', import.meta.url),
  `// Generated by scripts/generate-pointed-words.mjs from the Westminster Leningrad
// Codex (the \`morphhb\` npm package): phrases and sentences of Genesis 1 and
// Psalm 2 for Extended Practice, split where the accents divide each verse.
// Passages with יְהוָה are left out. Each word's transliteration is from
// pointedWords.ts, by syllable.

/** [pointed word, transliteration by syllable (split by -), 1 if a maqaf joins it to the next word]. */
export type PassageWord = [word: string, translit: string, maqaf?: 1];

export interface Passage {
  /** Where it's from: "Genesis 1:2", or "Genesis 1:7a" for part of a verse. */
  ref: string;
  /** How many times it occurs. Sentences: only given when the same words come again, under the first ref. */
  count?: number;
  /** Sentences: the whole verse. */
  whole?: true;
  /** Hebrew letters in it, not counting vowels and other marks. */
  letters: number;
  words: PassageWord[];
}

/** Every accent division of ${PHRASE_MAX} letters or fewer with at least two words (maqaf-joined words count as one). Shortest first. */
export const PHRASES: Passage[] = [
${phrases.map(passage).join('\n')}
];

/** Every verse, or where it's longer than ${SENTENCE_MAX} letters, its accent divisions. In order. */
export const SENTENCES: Passage[] = [
${sentences.map(passage).join('\n')}
];
`,
);
console.log(`${phrases.length} phrases (${phrases.filter((p) => letterCount(p.span) <= 10).length} of up to 10 letters), ${sentences.length} sentences`);
