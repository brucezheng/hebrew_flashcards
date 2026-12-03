// Annotated screenshots of the app for lessons, taken from the running dev server
// so they always match the real screens. Each one numbers parts of a screen with
// markers; the lesson copy explains the numbers.
//
//   npm run dev   (in another terminal), then
//   node scripts/render-lesson-screenshots.mjs [http://localhost:5173]
//
// Writes public/images/<file>. Reference them in copy as ![alt text](images/<file>).

import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const APP = process.argv[2] ?? 'http://localhost:5173';
const out = (file) => fileURLToPath(new URL(`../public/images/${file}`, import.meta.url));

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  viewport: { width: 1100, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
});
const page = await context.newPage();

/** Into the app on a fresh profile: past sign-in and the onboarding lesson. */
async function enterApp() {
  await page.goto(APP);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const skip = page.getByRole('button', { name: 'Continue without signing in' });
  const lesson = page.getByTestId('lesson-intro');
  await skip.or(page.locator('.course')).or(lesson).first().waitFor();
  if (await skip.isVisible()) {
    await skip.click();
    await lesson.or(page.locator('.course')).first().waitFor();
  }
  if (await lesson.isVisible()) {
    await page.keyboard.press('Escape');
    await page.locator('.course').waitFor();
  }
}

/**
 * Number parts of the screen. Each marker sits beside its target's text (left by
 * default), so the screenshot needs no words of its own.
 */
async function addMarkers(container, targets) {
  await page.evaluate(
    ({ container, targets }) => {
      const box = document.querySelector(container);
      box.style.position = 'relative';
      const origin = box.getBoundingClientRect();
      targets.forEach(({ selector, side = 'left', group = false }, i) => {
        const el = box.querySelector(selector);
        if (!el) throw new Error(`No ${selector} in ${container}`);
        // The text itself, not the (often full-width) block around it; the element
        // when it has no text (an icon button). A group is the name and its play
        // button together, so one marker covers both.
        let rect;
        if (group) {
          const parts = [...el.children].map((child) => child.getBoundingClientRect());
          if (!parts.length) throw new Error(`No children in ${selector}`);
          const left = Math.min(...parts.map((r) => r.left));
          const right = Math.max(...parts.map((r) => r.right));
          const top = Math.min(...parts.map((r) => r.top));
          const bottom = Math.max(...parts.map((r) => r.bottom));
          rect = { left, right, top, height: bottom - top };
        } else {
          const range = document.createRange();
          range.selectNodeContents(el);
          rect = (el.textContent.trim() && range.getClientRects()[0]) || el.getBoundingClientRect();
        }
        const size = 24;
        const gap = 8;
        const marker = document.createElement('span');
        marker.textContent = String(i + 1);
        Object.assign(marker.style, {
          position: 'absolute',
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          background: '#2f5d8a',
          color: '#fff',
          font: '600 14px/24px system-ui, sans-serif',
          textAlign: 'center',
          top: `${rect.top - origin.top + rect.height / 2 - size / 2}px`,
          left: `${side === 'left' ? rect.left - origin.left - size - gap : rect.right - origin.left + gap}px`,
        });
        box.appendChild(marker);
      });
    },
    { container, targets },
  );
}

await enterApp();

// ---------- letter-card-bet.png: the parts of a letter's page (Lesson 1, Bet) ----------
await page.click('[data-lesson=alphabet-1]');
await page.getByTestId('lesson-intro').waitFor();
await page.keyboard.press('Enter');
await page.getByTestId('lesson-teach').waitFor();
// Alef's page, then its quick check, then Bet's page.
await page.keyboard.press('Enter');
await page.getByTestId('lesson-check').waitFor();
const answer = await page.getAttribute('.quiz-card', 'data-answer');
const options = await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item));
await page.keyboard.press(String(options.indexOf(answer) + 1));
await page.keyboard.press('Enter');
await page.getByTestId('lesson-teach').waitFor();
if ((await page.textContent('.teach-glyph')).trim() !== 'ב') throw new Error('Expected Bet’s page');
// Room for the markers between the details.
await page.addStyleTag({ content: '.teach-card .details { column-gap: 3rem; } .teach-card { padding-inline: 3rem; }' });
await addMarkers('.teach-card', [
  { selector: '.teach-name', group: true },
  { selector: '.teach-glyph' },
  { selector: '.details div:nth-child(1) dt' },
  { selector: '.details div:nth-child(2) dt' },
  { selector: '.details div:nth-child(3) dt' },
  { selector: '.teach-tip p' },
]);
await page.locator('.teach-card').screenshot({ path: out('letter-card-bet.png') });
console.log('wrote public/images/letter-card-bet.png');

await browser.close();
