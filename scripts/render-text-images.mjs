// Render text as images for lessons: large display text in the app's Hebrew font
// (Noto Serif Hebrew), dark ink on a transparent background, at 2x for sharp
// screens. They go in public/images/ink/, whose images the app flips to light ink
// in dark mode. Used where text
// should be shown bigger than prose, or where diacritics are coloured
// separately from their letters (`marks: 'red'`), which browsers can't do
// reliably with ordinary text.
//
//   node scripts/render-text-images.mjs        → writes public/images/ink/<file>
//
// Edit IMAGES below and re-run to change one. Reference them in copy as
// ![alt text](images/ink/<file>).

import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const IMAGES = [
  { file: 'abjad-unpointed.png', text: 'אני אוהב לקרוא ספרים', hebrew: true },
  { file: 'abjad-letters.png', text: 'ʾny ʾvhb lqrwʾ sfrym' },
  { file: 'abjad-pronounced.png', text: 'ani ohev likro sfarim' },
  { file: 'abjad-pointed.png', text: 'אֲנִי אוֹהֵב לִקְרֹא סְפָרִים', hebrew: true },
  { file: 'abjad-pointed-red.png', text: 'אֲנִי אוֹהֵב לִקְרֹא סְפָרִים', hebrew: true, marks: 'red' },
];

/** Same width for every image, so text shows at the same size in all of them. */
const WIDTH = 720;
const RED = '#d22f2f';

const fontCss = new URL('../node_modules/@fontsource/noto-serif-hebrew/400.css', import.meta.url).href;
const out = (file) => fileURLToPath(new URL(`../public/images/ink/${file}`, import.meta.url));
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Hebrew points, cantillation and dots (U+0591–U+05C7, minus maqaf, paseq and sof pasuq).
const stripMarks = (s) => s.normalize('NFD').replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');

function card({ text, hebrew, marks }) {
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
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: WIDTH + 40, height: 400 } });
for (const image of IMAGES) {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <link rel="stylesheet" href="${fontCss}">
    <style>
      body { margin: 0; padding: 20px; background: transparent; }
      .card { width: ${WIDTH}px; box-sizing: border-box; padding: 20px 32px; color: #1f1d1a;
              font-family: 'Noto Serif Hebrew', serif; line-height: 1.6; text-align: center; }
      .stack { display: grid; }
      .stack > * { grid-area: 1 / 1; }
      .top { color: #1f1d1a; }
    </style></head><body>${card(image)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.card').screenshot({ path: out(image.file), omitBackground: true });
  console.log(`wrote public/images/ink/${image.file}`);
}
await browser.close();
