// Draws the streak email's two images into public/images/email/, at 2x for sharp
// screens: its Hebrew, since email apps can't load the app's font, and the lamp,
// since Gmail doesn't show SVG. Run it again after changing one:
//
//   node scripts/streak-emails/images.mjs
//
// Both are drawn on the email's own background color (BACKGROUND in template.ts),
// not see-through, so they stay readable in apps that recolor emails.

import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BACKGROUND = '#17120f';
const font = readFileSync(new URL('../../node_modules/@fontsource/noto-serif-hebrew/files/noto-serif-hebrew-hebrew-400-normal.woff2', import.meta.url)).toString('base64');

// The app's lamp at embers (Flame in src/components/Streak.tsx), with a wider glow for the dark.
const LAMP = `<svg width="270" height="248" viewBox="2 28 96 88">
  <circle cx="50" cy="75" r="40" fill="#f0641e" opacity="0.07"/>
  <circle cx="50" cy="75" r="27" fill="#f0641e" opacity="0.1"/>
  <circle cx="50" cy="75" r="15" fill="#f7b733" opacity="0.16"/>
  <path d="M27 76 C28 85 36 92 50 92 C64 92 72 85 73 76 Z" fill="#b8693f"/>
  <rect x="42" y="90.5" width="16" height="5" rx="2.2" fill="#9c5632"/>
  <ellipse cx="50" cy="76" rx="23" ry="3.8" fill="#6f3d22"/>
  <path d="M50 71 C44 63 56 57 50 49 C45 42 54 37 50 30" fill="none" stroke="#9a9187" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="26 60" opacity="0.7"/>
  <circle cx="50" cy="75" r="3.9" fill="#f0641e"/>
</svg>`;

/** Each image's size in the email, in CSS pixels, and what's drawn in it. */
const IMAGES = {
  'lo-tikhbe.png': { width: 300, height: 110, html: '<span lang="he" dir="rtl" style="font: 76px/110px he; color: #ffd9a8">לֹא תִכְבֶּה</span>' },
  'lamp-embers.png': { width: 270, height: 248, html: LAMP },
};

const dir = new URL('../../public/images/email/', import.meta.url);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
for (const [file, { width, height, html }] of Object.entries(IMAGES)) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    @font-face { font-family: he; src: url(data:font/woff2;base64,${font}) }
    body { margin: 0; height: ${height}px; display: grid; place-items: center; overflow: hidden; background: ${BACKGROUND} }
    svg { display: block }
  </style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(file, dir)) });
  await page.close();
}
await browser.close();
