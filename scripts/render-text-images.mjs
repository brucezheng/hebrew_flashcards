// Render text as images for lessons: large display text in the app's Hebrew font
// (Noto Serif Hebrew), dark ink on a transparent background, at 2x for sharp
// screens. They go in public/images/ink/, whose images the app flips to light ink
// in dark mode. Used where text
// should be shown bigger than prose, or where diacritics are coloured
// separately from their letters (`marks: 'red'`), which browsers can't do
// reliably with ordinary text.
//
//   npm run images                → writes every public/images/ink/<file>
//   npm run images -- <file>…     → writes only the named ones
//
// (Same as node scripts/render-text-images.mjs [<file>…]. It needs Node 22.18 or
// later, which runs the TypeScript it imports from src/ as is.)
//
// Edit IMAGES below and re-run to change one. Reference them in copy as
// ![alt text](images/ink/<file>).
//
// An image with `pairs` instead of `text` shows a word letter by letter: each
// Hebrew letter (right to left) over its transliteration, then the whole
// transliteration underneath.
//
// An image with `words` shows words side by side (right to left), each with one
// letter in red (`red`, a grapheme index, so a dagesh stays with its letter)
// and its transliteration and meaning underneath. `translitRed` colours one
// letter of the transliteration. `letterSounds` puts each letter's sound above
// it, one per letter in reading order ('silent' for a letter with none).
// `marks: 'red'` on a word colours only its
// dots (the dagesh), and the letters stay black. `base: true` colours only the
// letter itself, and leaves the marks on it in the ink colour.
//
// An image with `sounds` shows English words left to right, one letter in red
// (`red`, its 0-based index) and the sound that letter makes underneath.
// `caption` replaces the "sounds like…" line.
//
// An image with `filled` shows a short spelling (`short`), an arrow, and the
// whole words (`full`) with every letter the short one left out in red.
//
// An image with `egyptian: true` is the Egyptian figure: a meaning sign, sound signs, and both in a name.
//
// An image with `lookalikes` shows characters that are easy to mix up, big and
// side by side, each over its name (and `sub`, in grey). `groups` is a list of
// sets shown next to each other. `sans: true` draws them in Arial, where English
// l and I really do look alike. `hebrew: true` reads right to left. `guides: true`
// draws the top line and the baseline of the first character across the set, so
// a difference in height shows. `caption` goes underneath. A group can also be
// `{ label, items }`, with one label under the whole set. `size` sets the
// characters' font size, for sets that need to fit more in.
//
// An image with `flow` is a yes/no flow chart: a `question` in a box, splitting
// into two `branches`, each an `answer` (with its `sound` in brackets) leading to
// a box with a letter (`text`) and what to do (`result`). `marks: 'red'`
// on a branch colours only its letter's dots (the dagesh), and `red: true` the
// whole letter. A letter that isn't Hebrew (English I and J) is read left to right.
//
// An image with `mapping` shows which sound each letter of a word stands for: a
// `kicker` on top, the word's letters (right to left), and under them the word as
// it's said (`said`, left to right, as one word), with an arrow from each letter to
// its sound, so the arrows cross. `from` gives, for each character of `said`, the
// letter it comes from (its index in reading order), or null for a vowel no letter
// writes, which is grey. The letter at `red`, its arrow and its sound are red. The
// `gloss` goes underneath.
//
// An image with `scripts` shows a word in more than one alphabet, letter by
// letter: a row per alphabet (`rows`, each with its `label`), right to left, with
// each letter's name (`names`, in reading order) underneath and a `caption` under
// it all. A row with `paleo: true` draws the letters in Paleo-Hebrew, from the
// outlines in src/data/paleoHebrewGlyphs.ts (no font draws them that way).

import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PALEO_HEBREW_GLYPHS } from '../src/data/paleoHebrewGlyphs.ts';

const IMAGES = [
  // Egyptian: a meaning sign (the sun) and sound signs (mouth + arm), then both in Ra's name.
  { file: 'egyptian-ra.png', egyptian: true },
  // English with the vowels left out, then filled back in.
  { file: 'no-vowels-english.png', filled: { short: 'Lrg Drnk n Hmbrgr', full: 'Large Drink and Hamburger' } },
  { file: 'abjad-unpointed.png', text: 'אני אוהב לקרוא ספרים', hebrew: true },
  { file: 'abjad-letters.png', text: 'ʾny ʾvhb lqrwʾ sfrym' },
  { file: 'abjad-pronounced.png', text: 'ani ohev likro sfarim' },
  { file: 'abjad-pointed.png', text: 'אֲנִי אוֹהֵב לִקְרֹא סְפָרִים', hebrew: true },
  { file: 'abjad-pointed-red.png', text: 'אֲנִי אוֹהֵב לִקְרֹא סְפָרִים', hebrew: true, marks: 'red' },
  {
    file: 'transliteration-example.png',
    pairs: [
      ['א', "'"],
      ['ל', 'l'],
      ['ה', 'h'],
      ['י', 'y'],
      ['ם', 'm'],
    ],
  },
  // Final forms: a word ending in the letter, next to one with it in the middle.
  {
    file: 'final-kaf.png',
    words: [
      { text: 'מלך', red: 2, translit: 'melekh', gloss: 'king' },
      { text: 'מלכים', red: 2, translit: 'melakhim', gloss: 'kings' },
    ],
  },
  {
    file: 'final-mem.png',
    words: [
      { text: 'שם', red: 1, translit: 'shem', gloss: 'name' },
      { text: 'שמות', red: 1, translit: 'shemot', gloss: 'names' },
    ],
  },
  {
    file: 'final-nun.png',
    words: [
      { text: 'בן', red: 1, translit: 'ben', gloss: 'son' },
      { text: 'בנים', red: 1, translit: 'banim', gloss: 'sons' },
    ],
  },
  {
    file: 'final-pe.png',
    words: [
      { text: 'כנף', red: 2, translit: 'kanaf', gloss: 'wing' },
      { text: 'כנפים', red: 2, translit: 'kenafayim', gloss: 'wings' },
    ],
  },
  {
    file: 'final-tsade.png',
    words: [
      { text: 'ארץ', red: 2, translit: 'erets', gloss: 'land' },
      { text: 'ארצות', red: 2, translit: 'aratsot', gloss: 'lands' },
    ],
  },
  // English characters that look alike, then the Hebrew pair everyone mixes up first.
  {
    file: 'english-look-alikes.png',
    lookalikes: {
      sans: true,
      groups: [
        [
          { text: 'l', name: 'lowercase L' },
          { text: 'I', name: 'capital i' },
        ],
        [
          { text: 'O', name: 'the letter O' },
          { text: '0', name: 'zero' },
        ],
      ],
    },
  },
  {
    file: 'he-het.png',
    lookalikes: {
      hebrew: true,
      groups: [
        [
          { text: 'ה', name: 'He', sub: 'h' },
          { text: 'ח', name: 'Het', sub: 'ẖ' },
        ],
      ],
    },
  },
  {
    file: 'vav-yod.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'ו', name: 'Vav', sub: 'v' },
          { text: 'י', name: 'Yod', sub: 'y' },
        ],
      ],
    },
  },
  // Each final form next to its usual shape, between the top line and the baseline:
  // all but Final Mem drop below the baseline.
  {
    file: 'final-kaf-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'כ', name: 'Kaf' },
          { text: 'ך', name: 'Final Kaf' },
        ],
      ],
    },
  },
  {
    file: 'final-mem-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'מ', name: 'Mem' },
          { text: 'ם', name: 'Final Mem' },
        ],
      ],
    },
  },
  {
    file: 'final-nun-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'נ', name: 'Nun' },
          { text: 'ן', name: 'Final Nun' },
        ],
      ],
    },
  },
  {
    file: 'final-pe-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'פ', name: 'Pe' },
          { text: 'ף', name: 'Final Pe' },
        ],
      ],
    },
  },
  {
    file: 'final-tsade-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      groups: [
        [
          { text: 'צ', name: 'Tsade' },
          { text: 'ץ', name: 'Final Tsade' },
        ],
      ],
    },
  },
  // All five side by side, for the start of the final forms lesson.
  {
    file: 'final-forms-baseline.png',
    lookalikes: {
      hebrew: true,
      guides: true,
      size: 84,
      groups: [
        { label: 'Kaf', items: [{ text: 'כ' }, { text: 'ך' }] },
        { label: 'Mem', items: [{ text: 'מ' }, { text: 'ם' }] },
        { label: 'Nun', items: [{ text: 'נ' }, { text: 'ן' }] },
        { label: 'Pe', items: [{ text: 'פ' }, { text: 'ף' }] },
        { label: 'Tsade', items: [{ text: 'צ' }, { text: 'ץ' }] },
      ],
    },
  },
  // The three letters with a hard and a soft sound: each with its dot (hard), then without it (soft).
  {
    file: 'hard-soft-pairs.png',
    lookalikes: {
      hebrew: true,
      size: 96,
      groups: [
        { label: 'Bet', items: [{ text: 'בּ', name: 'b' }, { text: 'ב', name: 'v' }] },
        { label: 'Kaf', items: [{ text: 'כּ', name: 'k' }, { text: 'כ', name: 'kh' }] },
        { label: 'Pe', items: [{ text: 'פּ', name: 'p' }, { text: 'פ', name: 'f' }] },
      ],
      caption: 'With the dot: the hard sound. Without it: the soft sound.',
    },
  },
  // For the sound changes lesson: whether a Kaf gets a dagesh (in red) comes down to its sound.
  {
    file: 'kaf-dagesh-flow.png',
    flow: {
      question: 'Does the Kaf make a hard sound?',
      branches: [
        { answer: 'yes', sound: 'k', result: 'add a dagesh', text: 'כּ', marks: 'red' },
        { answer: 'no', sound: 'kh', result: 'no dagesh', text: 'כ' },
      ],
    },
  },
  // For the sound changes lesson: Trissino's fix, I or J (the tailed one, in red) by the sound.
  {
    file: 'i-j-flow.png',
    flow: {
      question: 'Does the I make a “jay” sound?',
      branches: [
        { answer: 'yes', sound: 'j', result: 'add a tail', text: 'J', red: true },
        { answer: 'no', sound: 'i', result: 'no tail', text: 'I' },
      ],
    },
  },
  // One letter, two sounds. English s, then the same two Hebrew words with Bet's dot.
  {
    file: 's-sounds.png',
    sounds: [
      { text: 'sun', red: 0, sound: 's', article: 'an' },
      { text: 'rose', red: 2, sound: 'z', article: 'a' },
    ],
  },
  {
    file: 'bet-sounds.png',
    words: [
      { text: 'בן', red: 0, translit: 'ben', translitRed: 0, gloss: 'son' },
      { text: 'אב', red: 1, translit: 'av', translitRed: 1, gloss: 'father' },
    ],
  },
  {
    file: 'bet-sounds-dagesh.png',
    words: [
      { text: 'בּן', red: 0, translit: 'ben', translitRed: 0, gloss: 'son' },
      { text: 'אב', red: 1, translit: 'av', translitRed: 1, gloss: 'father' },
    ],
  },
  // A letter you write and don't say. English first, then Alef and Ayin in the
  // middle of a word, where every other letter has a sound to match.
  {
    file: 'silent-english.png',
    sounds: [
      { text: 'knight', red: 0, caption: 'you don\'t say "k"' },
      { text: 'hour', red: 0, caption: 'you don\'t say "h"' },
    ],
  },
  // Just knight, for the sound changes lesson, which asks where its k went.
  {
    file: 'silent-knight.png',
    sounds: [{ text: 'knight', red: 0, caption: 'you don\'t say "k"' }],
  },
  // Vav's sound in יום, "day": a w at first, then an o once the aw smoothed out,
  // with the spelling just the same.
  {
    file: 'vav-yawm.png',
    mapping: { kicker: 'At first', text: 'יום', red: 1, said: 'yawm', from: [0, null, 1, 2], gloss: 'day' },
  },
  {
    file: 'vav-yom.png',
    mapping: { kicker: 'Later on', text: 'יום', red: 1, said: 'yom', from: [0, 1, 2], gloss: 'day' },
  },
  {
    file: 'alef-ayin-silent.png',
    words: [
      {
        text: 'ישראל',
        red: 3,
        letterSounds: ['y', 's', 'r', 'silent', 'l'],
        translit: "yisra'el",
        translitRed: 5,
        gloss: 'Israel',
      },
      {
        text: 'יעקב',
        red: 1,
        letterSounds: ['y', 'silent', 'k', 'v'],
        translit: "ya'akov",
        translitRed: 2,
        gloss: 'Jacob',
      },
    ],
  },
  // God's name in the two alphabets Hebrew has been written in, for the history lesson.
  {
    file: 'yhwh-paleo-square.png',
    scripts: {
      text: 'יהוה',
      rows: [{ label: 'Paleo-Hebrew', paleo: true }, { label: 'Square script' }],
      names: ['Yod', 'He', 'Vav', 'He'],
      caption: "God's name, YHWH, read right to left",
    },
  },
];

/** Same width for every image, so text shows at the same size in all of them. */
const WIDTH = 720;
const RED = '#d22f2f';

/**
 * A Fontsource stylesheet with its font files inlined. The page is made with
 * setContent, and Chrome won't let it load file:// URLs, so a <link> to the
 * stylesheet would quietly fall back to whatever fonts the machine has.
 */
function inlineFonts(cssPath) {
  const cssUrl = new URL(cssPath, import.meta.url);
  return readFileSync(cssUrl, 'utf8').replace(/url\((\.\/files\/[^)]+)\)/g, (_, file) => {
    const type = file.endsWith('.woff2') ? 'font/woff2' : 'font/woff';
    return `url(data:${type};base64,${readFileSync(new URL(file, cssUrl)).toString('base64')})`;
  });
}
const fontCss = inlineFonts('../node_modules/@fontsource/noto-serif-hebrew/400.css');
const egyCss = inlineFonts('../node_modules/@fontsource/noto-sans-egyptian-hieroglyphs/egyptian-hieroglyphs-400.css');
const out = (file) => fileURLToPath(new URL(`../public/images/ink/${file}`, import.meta.url));
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Hebrew points, cantillation and dots (U+0591–U+05C7, minus maqaf, paseq and sof pasuq).
const stripMarks = (s) => s.normalize('NFD').replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');

// The sun is a meaning ("sun", not pronounced). The mouth and arm are a sound, read ra.
const SUN = '𓇳';
const MOUTH = '𓂋';
const ARM = '𓂝';

function egyptianCard() {
  const glyph = (ch) => `<div class="glyph">${ch}</div>`;
  return `<div class="card egy">
    <div class="kinds">
      <div class="kind">
        <div class="kicker">a meaning</div>
        ${glyph(SUN)}
        <div class="lat">"sun"</div>
        <div class="note">not pronounced</div>
      </div>
      <div class="plus">+</div>
      <div class="kind">
        <div class="kicker">a sound</div>
        <div class="pair">${glyph(MOUTH)}${glyph(ARM)}</div>
        <div class="lat">ra<sup>*</sup></div>
      </div>
    </div>
    <div class="arrow">↓</div>
    <div class="kind">
      <div class="kicker">Ra's name</div>
      <div class="name">
        <div class="cluster">
          <div class="pair">${glyph(MOUTH)}${glyph(ARM)}</div>
          <div class="lat">ra<sup>*</sup></div>
        </div>
        <div class="cluster">
          ${glyph(SUN)}
          <div class="lat">"sun"</div>
          <div class="note">not pronounced</div>
        </div>
      </div>
    </div>
  </div>`;
}

/** One grapheme per item, so a letter and its dagesh stay together. */
const graphemes = (s) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((part) => part.segment);

/** Colour one letter. `grapheme` keeps a dagesh with its letter. */
function paint(text, index, grapheme) {
  const parts = grapheme ? graphemes(text) : Array.from(text);
  return parts.map((part, i) => (i === index ? `<span style="color:${RED}">${escape(part)}</span>` : escape(part))).join('');
}

/** Colour the base letter of one grapheme, and leave its marks in the ink colour. */
function paintBase(text, index) {
  return graphemes(text)
    .map((part, i) => {
      if (i !== index) return escape(part);
      const [base, ...marks] = Array.from(part);
      return `<span style="color:${RED}">${escape(base)}</span>${escape(marks.join(''))}`;
    })
    .join('');
}

/** Colour every letter of `full` that `short` leaves out (matched in order, ignoring case). */
function paintFilled(short, full) {
  const kept = Array.from(short.toLowerCase());
  let j = 0;
  return Array.from(full)
    .map((ch) => {
      if (j < kept.length && ch.toLowerCase() === kept[j]) {
        j += 1;
        return escape(ch);
      }
      return `<span style="color:${RED}">${escape(ch)}</span>`;
    })
    .join('');
}

/** The question's box splitting into two arrows, one to the middle of each branch. */
const FLOW_INNER = WIDTH - 64; // the card's width less its padding
const FLOW_GAP = 96; // between the two branches (.flow .branches)
const LINE = '#6b665e';
const STROKE = 1.5;
const arrowHead = (x, y) => `<path d="M${x - 6} ${y - 10} L${x} ${y} L${x + 6} ${y - 10} Z" fill="${LINE}"/>`;

function flowCard({ question, branches }) {
  const left = (FLOW_INNER - FLOW_GAP) / 4;
  const [mid, right] = [FLOW_INNER / 2, FLOW_INNER - left];
  // The fork starts at the question's box, and the arrow down ends on the result's box.
  const fork = `<svg class="lines fork" width="${FLOW_INNER}" height="84" viewBox="0 0 ${FLOW_INNER} 84">
    <path d="M${mid} 0 V32 M${left} 76 V32 H${right} V76" fill="none" stroke="${LINE}" stroke-width="${STROKE}"/>
    ${arrowHead(left, 82)}${arrowHead(right, 82)}</svg>`;
  const down = `<svg class="lines down" width="20" height="64" viewBox="0 0 20 64">
    <path d="M10 0 V58" stroke="${LINE}" stroke-width="${STROKE}"/>${arrowHead(10, 64)}</svg>`;
  const cells = branches
    .map(({ answer, sound, result, text, marks, red }) => {
      // Red marks as in the plain text images: the pointed letter in red, the bare one on top.
      const letter =
        marks === 'red'
          ? `<div class="stack"><div style="color:${RED}">${escape(text)}</div><div class="top">${escape(stripMarks(text))}</div></div>`
          : red
            ? `<span style="color:${RED}">${escape(text)}</span>`
            : escape(text);
      const lang = /[\u0590-\u05FF]/.test(text) ? ' lang="he"' : '';
      return `<div class="branch">
        <div class="answer">${escape(answer)} <span class="sound">(${escape(sound)})</span></div>
        ${down}
        <div class="box result"><div class="glyph"${lang}>${letter}</div><div class="what">${escape(result)}</div></div>
      </div>`;
    })
    .join('');
  return `<div class="card flow"><div class="box question">${escape(question)}</div>${fork}<div class="branches">${cells}</div></div>`;
}

/**
 * A word's letters over the word as it's said. The arrows from letters to sounds
 * are drawn once the page has laid them out (drawMappingArrows).
 */
function mappingCard({ kicker, text, red, said, from, gloss }) {
  const count = graphemes(text).length;
  if (from.length !== Array.from(said).length) {
    throw new Error(`mapping "${said}": \`from\` needs one entry per character of \`said\` (${Array.from(said).length}), not ${from.length}`);
  }
  const bad = from.find((at) => at !== null && !(Number.isInteger(at) && at >= 0 && at < count));
  if (bad !== undefined) throw new Error(`mapping "${said}": \`from\` has ${bad}, but ${text} has letters 0–${count - 1}`);
  const letters = graphemes(text)
    .map((letter, i) => `<span class="he" data-letter="${i}"${i === red ? ` style="color:${RED}"` : ''}>${escape(letter)}</span>`)
    .join('');
  const sounds = Array.from(said)
    .map((ch, i) => {
      const at = from[i];
      const colour = at === null ? LINE : at === red ? RED : null;
      return `<span class="sound"${at === null ? '' : ` data-from="${at}"`}${colour ? ` style="color:${colour}"` : ''}>${escape(ch)}</span>`;
    })
    .join('');
  return `<div class="card mapping" data-red="${red}"><div class="kicker">${escape(kicker)}</div>
    <div class="map"><div class="letters" dir="rtl" lang="he">${letters}</div><div class="said" dir="ltr">${sounds}</div><svg class="arrows"></svg></div>
    <div class="gloss">"${escape(gloss)}"</div></div>`;
}

/** An arrow from the bottom of each letter to the top of its sound, in the page. */
function drawMappingArrows({ red, line, stroke }) {
  const map = document.querySelector('.map');
  const box = map.getBoundingClientRect();
  const svg = map.querySelector('.arrows');
  svg.setAttribute('width', box.width);
  svg.setAttribute('height', box.height);
  const ns = 'http://www.w3.org/2000/svg';
  const redIndex = document.querySelector('.mapping').dataset.red;
  for (const sound of map.querySelectorAll('.sound[data-from]')) {
    const letter = map.querySelector(`.he[data-letter="${sound.dataset.from}"]`);
    const l = letter.getBoundingClientRect();
    const t = sound.getBoundingClientRect();
    const [x1, y1] = [l.left + l.width / 2 - box.left, l.bottom - box.top + 10];
    const [x2, y2] = [t.left + t.width / 2 - box.left, t.top - box.top - 4];
    const colour = sound.dataset.from === redIndex ? red : line;
    // The shaft stops short of the tip; the head points along the arrow.
    const len = Math.hypot(x2 - x1, y2 - y1);
    const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
    const [bx, by] = [x2 - ux * 13, y2 - uy * 13];
    const shaft = document.createElementNS(ns, 'path');
    shaft.setAttribute('d', `M${x1} ${y1} L${x2 - ux * 8} ${y2 - uy * 8}`);
    shaft.setAttribute('stroke', colour);
    shaft.setAttribute('stroke-width', stroke);
    const head = document.createElementNS(ns, 'path');
    head.setAttribute('d', `M${x2} ${y2} L${bx - uy * 6} ${by + ux * 6} L${bx + uy * 6} ${by - ux * 6} Z`);
    head.setAttribute('fill', colour);
    svg.append(shaft, head);
  }
}

function scriptsCard({ text, rows, names, caption }) {
  const letters = Array.from(text);
  const glyph = (letter, paleo) => {
    if (!paleo) return `<div class="he" lang="he">${escape(letter)}</div>`;
    const { viewBox, d } = PALEO_HEBREW_GLYPHS[letter];
    return `<svg class="paleo" viewBox="${viewBox}"><path d="${d}" fill="currentColor"/></svg>`;
  };
  // Right to left: each row's letters in reading order, then its label, which ends up on the left.
  const cells = rows
    .map(({ label, paleo }) => `${letters.map((l) => `<div class="letter">${glyph(l, paleo)}</div>`).join('')}<div class="label" dir="ltr">${escape(label)}</div>`)
    .join('');
  const nameRow = `${names.map((n) => `<div class="name" dir="ltr">${escape(n)}</div>`).join('')}<div></div>`;
  return `<div class="card scripts"><div class="grid" dir="rtl" style="grid-template-columns: repeat(${letters.length}, 112px) auto">${cells}${nameRow}</div>${caption ? `<div class="caption">${escape(caption)}</div>` : ''}</div>`;
}

function card({ text, hebrew, marks, pairs, words, sounds, egyptian, filled, lookalikes, flow, mapping, scripts }) {
  if (egyptian) return egyptianCard();
  if (scripts) return scriptsCard(scripts);
  if (flow) return flowCard(flow);
  if (mapping) return mappingCard(mapping);
  if (lookalikes) {
    const { groups, sans, hebrew: rtl, guides, caption, size } = lookalikes;
    const glyphStyle = size ? ` style="font-size:${size}px"` : '';
    const sets = groups
      .map((group) => {
        const { label, items } = Array.isArray(group) ? { items: group } : group;
        const cells = items
          .map(
            ({ text, name, sub }) =>
              `<div class="item"><div class="glyph" lang="${rtl ? 'he' : 'en'}"${glyphStyle}>${escape(text)}<span class="base"></span></div>${name ? `<div class="name">${escape(name)}</div>` : ''}${sub ? `<div class="sub">${escape(sub)}</div>` : ''}</div>`,
          )
          .join('');
        return label
          ? `<div class="labelled"><div class="set">${cells}</div><div class="name">${escape(label)}</div></div>`
          : `<div class="set">${cells}</div>`;
      })
      .join('');
    const lines = guides ? '<div class="guide"></div><div class="guide"></div>' : '';
    const many = groups.length > 2 ? ' many' : '';
    return `<div class="card lookalikes${sans ? ' sans' : ''}${many}"><div class="sets" dir="${rtl ? 'rtl' : 'ltr'}">${sets}${lines}</div>${caption ? `<div class="caption">${escape(caption)}</div>` : ''}</div>`;
  }
  if (filled) {
    return `<div class="card filled"><div class="short">${escape(filled.short)}</div><div class="arrow">↓</div><div class="full">${paintFilled(filled.short, filled.full)}</div></div>`;
  }
  if (sounds) {
    const cells = sounds
      .map(({ text, red, sound, article, caption }) => {
        const word = Array.from(text)
          .map((l, i) => (i === red ? `<span style="color:${RED}">${escape(l)}</span>` : escape(l)))
          .join('');
        const line = caption ?? `sounds like ${article} "${sound}"`;
        return `<div class="cell"><div class="he">${word}</div><div class="gloss">${escape(line)}</div></div>`;
      })
      .join('');
    return `<div class="card words"><div class="row" dir="ltr">${cells}</div></div>`;
  }
  if (words) {
    const cells = words
      .map(({ text, red, translit, translitRed, gloss, marks: wordMarks, base, letterSounds }) => {
        // Red marks: pointed text in red, bare letters in black on top, so only the dot shows red.
        const word = letterSounds
          ? `<div class="spelled" dir="rtl" lang="he">${graphemes(text)
              .map((letter, i) => {
                const style = i === red ? ` style="color:${RED}"` : '';
                return `<div class="spelt"><div class="above"${style}>${escape(letterSounds[i])}</div><div class="he"${style}>${escape(letter)}</div></div>`;
              })
              .join('')}</div>`
          : wordMarks === 'red'
            ? `<div class="stack he" lang="he"><div style="color:${RED}">${escape(text)}</div><div class="top">${escape(stripMarks(text))}</div></div>`
            : `<div class="he" lang="he">${base ? paintBase(text, red) : paint(text, red, true)}</div>`;
        return `<div class="cell">${word}<div class="lat">${paint(translit, translitRed)}</div><div class="gloss">"${escape(gloss)}"</div></div>`;
      })
      .join('');
    return `<div class="card words"><div class="row" dir="rtl">${cells}</div></div>`;
  }
  if (pairs) {
    const cells = pairs
      .map(([he, lat]) => `<div class="cell"><div class="he" lang="he">${escape(he)}</div><div class="lat">${escape(lat)}</div></div>`)
      .join('');
    const answer = pairs.map(([, lat]) => lat).join('');
    return `<div class="card pairs"><div class="row" dir="rtl">${cells}</div><div class="arrow">↓</div><div class="answer">${escape(answer)}</div></div>`;
  }
  const dir = hebrew ? 'rtl' : 'ltr';
  const size = hebrew ? 64 : 48;
  // Red marks: the pointed text in red, with the bare letters in black exactly on
  // top. Marks have no width, so the letters line up and only the marks show red.
  const body =
    marks === 'red'
      ? `<div class="stack"><div style="color:${RED}">${escape(text)}</div><div class="top">${escape(stripMarks(text))}</div></div>`
      : `<div>${escape(text)}</div>`;
  return `<div class="card" dir="${dir}" lang="${hebrew ? 'he' : 'en'}" style="font-size:${size}px">${body}</div>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: WIDTH + 40, height: 1600 } });
const only = process.argv.slice(2);
const unknown = only.filter((file) => !IMAGES.some((image) => image.file === file));
if (unknown.length) throw new Error(`No image named ${unknown.join(', ')} in IMAGES`);
for (const image of IMAGES.filter((image) => !only.length || only.includes(image.file))) {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <style>${fontCss}${egyCss}</style>
    <style>
      body { margin: 0; padding: 20px; background: transparent; }
      .card { width: ${WIDTH}px; box-sizing: border-box; padding: 20px 32px; color: #1f1d1a;
              font-family: 'Noto Serif Hebrew', serif; line-height: 1.6; text-align: center; }
      .stack { display: grid; }
      .stack > * { grid-area: 1 / 1; }
      .top { color: #1f1d1a; }
      .pairs { line-height: 1.2; }
      .row { display: flex; justify-content: center; gap: 28px; }
      .cell { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 56px; }
      .he { font-size: 64px; }
      .lat { font-size: 36px; color: #6b665e; }
      .arrow { font-size: 32px; color: #6b665e; margin: 12px 0 4px; }
      .answer { font-size: 48px; }
      .words { line-height: 1.2; }
      .words .row { gap: 96px; }
      .words .he { font-size: 80px; line-height: 1.5; }
      .spelled { display: flex; align-items: flex-end; }
      .spelt { display: flex; flex-direction: column; align-items: center; width: 68px; }
      .above { font-size: 22px; color: #6b665e; line-height: 1.2; }
      .gloss { font-size: 28px; color: #6b665e; font-style: italic; }
      .filled { line-height: 1.3; }
      .filled .short, .filled .full { font-size: 48px; }
      .egy { line-height: 1.25; }
      .egy .kinds { display: flex; justify-content: center; align-items: center; gap: 48px; }
      .egy .kind { display: flex; flex-direction: column; align-items: center; }
      .egy .kicker { font-size: 22px; color: #6b665e; margin-bottom: 6px; }
      .egy .glyph { font-family: 'Noto Sans Egyptian Hieroglyphs', sans-serif; font-size: 108px; line-height: 1;
                    height: 118px; display: flex; align-items: flex-end; justify-content: center; }
      .egy .pair { display: flex; gap: 14px; align-items: flex-end; }
      .egy .lat { font-size: 32px; font-style: italic; margin-top: 2px; }
      .egy .lat sup { font-size: 0.55em; font-style: normal; }
      .egy .note { font-size: 20px; color: #6b665e; }
      .egy .plus { font-size: 42px; color: #6b665e; }
      .egy .arrow { font-size: 34px; color: #6b665e; margin: 6px 0 2px; }
      .egy .name { display: flex; align-items: flex-start; gap: 40px; }
      .egy .cluster { display: flex; flex-direction: column; align-items: center; }
      .lookalikes { line-height: 1.2; }
      .lookalikes .sets { position: relative; display: flex; justify-content: center; gap: 120px; }
      .lookalikes .set { display: flex; gap: 48px; }
      .lookalikes .item { display: flex; flex-direction: column; align-items: center; min-width: 120px; }
      .lookalikes .glyph { font-size: 140px; line-height: 1.25; position: relative; z-index: 1; }
      .lookalikes.sans .glyph { font-family: Arial, sans-serif; line-height: 1.1; }
      .lookalikes .base { display: inline-block; width: 0; height: 0; }
      .lookalikes .name { font-size: 26px; white-space: nowrap; }
      .lookalikes .sub { font-size: 24px; color: #6b665e; }
      .lookalikes .guide { position: absolute; left: 25%; right: 25%; border-top: 2px dashed #b3ada3; }
      .lookalikes .labelled { display: flex; flex-direction: column; align-items: center; }
      .lookalikes.many { padding: 20px 8px; }
      .lookalikes.many .sets { gap: 36px; }
      .lookalikes.many .set { gap: 14px; }
      .lookalikes.many .item { min-width: 0; }
      .lookalikes.many .guide { left: 0; right: 0; }
      .lookalikes .caption { font-size: 26px; color: #6b665e; font-style: italic; margin-top: 16px; }
      .flow { line-height: 1.3; }
      .flow .box { border: 1.5px solid #1f1d1a; border-radius: 12px; }
      .flow .question { width: fit-content; margin: 0 auto; padding: 10px 24px; font-size: 24px; }
      .flow .lines { display: block; margin: 0 auto; }
      .flow .fork { margin-bottom: 6px; }
      .flow .down { margin-top: 6px; }
      .flow .branches { display: grid; grid-template-columns: 1fr 1fr; column-gap: ${FLOW_GAP}px; }
      .flow .branch { display: flex; flex-direction: column; align-items: center; }
      .flow .answer { font-size: 24px; }
      .flow .sound { color: #6b665e; }
      .flow .result { width: 190px; padding: 4px 0 16px; }
      .flow .glyph { font-size: 96px; line-height: 1.3; display: flex; justify-content: center; }
      .flow .what { font-size: 21px; }
      .mapping { line-height: 1.2; }
      .mapping .kicker { font-size: 24px; color: #6b665e; margin-bottom: 8px; }
      .mapping .map { position: relative; }
      .mapping .letters { display: flex; justify-content: center; gap: 72px; }
      .mapping .he { font-size: 96px; line-height: 1; }
      .mapping .said { display: flex; justify-content: center; gap: 8px; margin-top: 120px; font-size: 56px; line-height: 1; }
      .mapping .arrows { position: absolute; left: 0; top: 0; overflow: visible; }
      .mapping .gloss { margin-top: 16px; }
      .scripts { line-height: 1.2; }
      .scripts .grid { display: grid; justify-content: center; align-items: center; column-gap: 16px; row-gap: 8px; }
      .scripts .letter { display: flex; justify-content: center; }
      .scripts .he { font-size: 96px; line-height: 1.3; }
      .scripts .paleo { width: 112px; height: 112px; }
      .scripts .label { font-size: 24px; color: #6b665e; text-align: right; padding-left: 12px; }
      .scripts .name { font-size: 24px; color: #6b665e; text-align: center; }
      .scripts .caption { font-size: 26px; color: #6b665e; font-style: italic; margin-top: 20px; }
    </style></head><body>${card(image)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => document.fonts.load("16px 'Noto Serif Hebrew'", 'א').then((faces) => faces.length > 0)))) {
    throw new Error('Noto Serif Hebrew did not load; the images would be drawn in a fallback font');
  }
  if (image.lookalikes?.guides) {
    // Lines at the first character's top and at the baseline. An empty inline-block
    // sits on the baseline; canvas gives how far the glyph reaches above it.
    await page.evaluate(() => {
      const sets = document.querySelector('.sets');
      const glyph = document.querySelector('.glyph');
      const style = getComputedStyle(glyph);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${style.fontSize} ${style.fontFamily}`;
      const ascent = ctx.measureText(glyph.textContent).actualBoundingBoxAscent;
      const baseline = glyph.querySelector('.base').getBoundingClientRect().bottom - sets.getBoundingClientRect().top;
      const [top, bottom] = document.querySelectorAll('.guide');
      top.style.top = `${baseline - ascent - 1}px`;
      bottom.style.top = `${baseline - 1}px`;
    });
  }
  if (image.mapping) await page.evaluate(drawMappingArrows, { red: RED, line: LINE, stroke: 2 });
  await page.locator('.card').screenshot({ path: out(image.file), omitBackground: true });
  console.log(`wrote public/images/ink/${image.file}`);
}
await browser.close();
