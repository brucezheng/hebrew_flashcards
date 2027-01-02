// End-to-end check in real Google Chrome (headed, so any OS Hebrew voice is used; it passes without one).
// Usage: npm run dev  (in another terminal), then npm run check:browser, or
//        node scripts/browser-check.mjs [http://localhost:5173]
// With cloud sync configured, it checks only the sign-in screen (there's no way
// in without a Google account), so run it against a dev server without the
// VITE_FIREBASE_* settings for the rest. That drives onboarding, Home, a
// lesson from start to finish, the in-app copy editor (dev server only), phone
// width and dark mode. Screenshots go to scripts/screenshots/.

import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const APP = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:5173';
// --no-audio: replace speechSynthesis with a silent fake that fires start/end
// events, for machines whose OS audio output is unavailable. This checks the
// app flow only, not real speech.
const AUDIO = !process.argv.includes('--no-audio');
const FAKE_SPEECH = () => {
  const voice = { name: 'Fake Carmit', lang: 'he-IL', localService: true, voiceURI: 'fake-he', default: false };
  let speaking = false;
  const fake = new EventTarget();
  Object.assign(fake, {
    getVoices: () => [voice],
    speak(u) {
      speaking = true;
      setTimeout(() => u.onstart?.({}), 30);
      setTimeout(() => {
        speaking = false;
        u.onend?.({});
      }, 300);
    },
    cancel() {
      speaking = false;
    },
    resume() {},
    get speaking() {
      return speaking;
    },
    pending: false,
    paused: false,
  });
  Object.defineProperty(window, 'speechSynthesis', { value: fake });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
};
/**
 * Day 1's verse already done, on a device with nothing saved. Until it is, it takes
 * over the app, which has a check of its own at the end.
 */
const DAY_ONE_DONE = () => {
  const key = 'hebrew-flashcards:v1';
  if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ vocab: { words: {}, collected: {}, verseDays: { 1: { at: 1, on: '2026-01-01' } } } }));
};
const SHOTS = fileURLToPath(new URL('./screenshots/', import.meta.url));
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (ok, msg) => {
  results.push({ ok, msg });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
};

const browser = await chromium.launch({ channel: 'chrome', headless: false });
const context = await browser.newContext({ viewport: { width: 1100, height: 900 } });
if (!AUDIO) await context.addInitScript(FAKE_SPEECH);
await context.addInitScript(DAY_ONE_DONE);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));

const speechLog = () => page.evaluate(() => window.__speaker.log.map((e) => ({ ...e })));
const logLength = async () => (await speechLog()).length;

/** Wait until the speech log shows `text` started and ended after index `from`. */
async function waitForSpeech(text, from, timeout = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const log = (await speechLog()).slice(from);
    const mine = log.filter((e) => e.text === text);
    if (mine.some((e) => e.type === 'start') && mine.some((e) => e.type === 'end')) return { ok: true, log: mine };
    await page.waitForTimeout(100);
  }
  return { ok: false, log: (await speechLog()).slice(from) };
}

/** Get a fresh profile to Lessons: out of the onboarding lesson the app opens on, then the top bar's Lessons. */
async function enterApp(p) {
  const lesson = p.getByTestId('lesson-intro');
  await p.getByTestId('home').or(p.locator('.course')).or(lesson).first().waitFor();
  if (await lesson.isVisible()) await p.keyboard.press('Escape');
  await p.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
  await p.locator('.course').waitFor();
}
const savedState = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1') ?? '{}'));

/**
 * Read a reading lesson on from wherever it is to its end: every page, and each
 * page's true/false quiz answered right. `onStep` runs before each key press.
 */
async function readToEnd(p, onStep = async () => {}) {
  for (let i = 0; i < 60 && !(await p.isVisible('[data-testid=lesson-done]')); i++) {
    await onStep();
    if (await p.isVisible('.question')) await p.keyboard.press((await p.getAttribute('.question', 'data-answer')) === 'true' ? '1' : '2');
    await p.keyboard.press('Enter');
  }
  return p.isVisible('[data-testid=lesson-done]');
}

await page.goto(APP);
await page.evaluate(() => localStorage.clear());
await page.reload();

// ---------- Signed out: only the sign-in screen, at whatever address was opened ----------
const signIn = page.getByRole('button', { name: 'Sign in with Google' });
const onboardingLesson = page.getByTestId('lesson-intro');
await signIn.or(page.getByTestId('home')).or(onboardingLesson).first().waitFor();
if (await signIn.isVisible()) {
  check(!(await page.isVisible('.top')), 'the sign-in screen covers the app');
  check(!(await page.getByText('Continue without signing in').count()), 'there is no way in without signing in');
  await page.screenshot({ path: SHOTS + '00-sign-in.png' });
  for (const path of ['/lessons', '/practice', '/lessons/alphabet-1/2', '/streak']) {
    await page.goto(new URL(path, APP).href);
    await signIn.waitFor();
    check(new URL(page.url()).pathname === path && !(await page.isVisible('.top')), `signed out, ${path} shows the sign-in screen and keeps its address`);
  }
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  console.log('STOP  cloud sync is configured, so the rest needs a signed-in account: run against a dev server without VITE_FIREBASE_* for it');
  process.exit(failed.length ? 1 : 0);
}
console.log('SKIP  sign-in screen: cloud sync is not configured (no VITE_FIREBASE_* settings)');

// ---------- Onboarding: straight into the first lesson ----------
await onboardingLesson.waitFor({ timeout: 5000 }).catch(() => {});
check(
  (await onboardingLesson.isVisible()) && /Welcome/.test(await page.textContent('h2')),
  'onboarding then opens the first lesson (Welcome)',
);
const onboarded = (await savedState(page)).onboarding;
check(onboarded?.version >= 1, `onboarding is saved with its version (${JSON.stringify(onboarded)})`);
await page.goto(APP);
await page.getByTestId('home').waitFor();
await page.waitForTimeout(1500); // let the sign-in check finish
check(
  !(await page.isVisible('[data-testid=sign-in-screen]')) && !(await onboardingLesson.isVisible()),
  'after onboarding, the app opens on Home',
);
check(
  (await page.getByTestId('home-next').getAttribute('data-lesson')) === 'welcome',
  'Home: the next lesson is Welcome, which onboarding opened but nobody finished',
);
// A newer onboarding version brings it back.
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('hebrew-flashcards:v1'));
  s.onboarding.version = 0;
  localStorage.setItem('hebrew-flashcards:v1', JSON.stringify(s));
});
await page.reload();
await onboardingLesson.waitFor({ timeout: 5000 }).catch(() => {});
check(await onboardingLesson.isVisible(), 'raising the onboarding version shows onboarding again');
await enterApp(page);

await page.screenshot({ path: SHOTS + '01-home.png' });

// Settings open in a dialog from the gear in the header.
await page.getByRole('button', { name: 'Settings' }).click();
await page.getByTestId('voice-status').waitFor();
await page.screenshot({ path: SHOTS + '01b-settings.png' });
await page.keyboard.press('Escape');
check(!(await page.getByTestId('voice-status').isVisible()), 'Esc closes the settings dialog');

// Practice is there once a practice is unlocked (unlockedPractices), which a new learner hasn't yet.
check(
  ['Lessons|Vocab', 'Lessons|Vocab|Practice'].includes((await page.locator('.section-nav a').allTextContents()).join('|')),
  'top bar sections: Lessons, Vocab, and Practice once one is unlocked',
);
const fontOk = await page.evaluate(async () => {
  await document.fonts.ready;
  return [...document.fonts].some((f) => f.family.includes('Noto Serif Hebrew') && f.status === 'loaded');
});
check(fontOk, 'Noto Serif Hebrew font loaded');

// ---------- Course outline, and the Welcome reading lesson ----------
// Home, then the top bar's Lessons.
await page.locator('.top .brand').click();
await page.getByTestId('home').waitFor();
await page.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
await page.locator('.course').waitFor();
check(new URL(page.url()).pathname === '/lessons', 'the top bar\'s Lessons opens /lessons');
const outline = await page.locator('.course .section-title').allTextContents();
const statuses = await page.locator('.course .section-title .section-status').allTextContents();
/** Whether the sections are numbered in order: Section 0, Section 1, 1.1, 1.2, and so on, each part under its own section. */
const numberedInOrder = (titles) => {
  let [section, part] = [-1, 0];
  return titles.every((title) => {
    if (title.startsWith(`Section ${section + 1}`)) [section, part] = [section + 1, 0];
    else if (title.startsWith(`${section}.${part + 1}`)) part++;
    else return false;
    return true;
  });
};
check(
  // Structure only (numbered in order, each with lessons and none done yet), so renaming or adding a section or a lesson doesn't break this.
  outline.length > 0 &&
    numberedInOrder(outline) &&
    statuses.length === outline.length &&
    statuses.every((s) => /^0 of [1-9]\d* done$/.test(s)),
  `home: course outline ${outline.join(' | ')}`,
);
check(await page.isVisible('.lesson-tile.next[data-lesson=welcome]'), 'home: the Welcome lesson is up next');
await page.click('[data-lesson=welcome]');
check(await page.isVisible('[data-testid=lesson-intro]'), 'Welcome opens on its first page');
{
  // Lesson pictures are linked relative to the site, not to the lesson's address.
  const pictures = await page.locator('[data-testid=lesson-intro] img').evaluateAll((imgs) =>
    Promise.all(imgs.map((img) => img.decode().then(() => img.naturalWidth > 0, () => false))),
  );
  check(pictures.length > 0 && pictures.every(Boolean), `Welcome's pictures load at ${new URL(page.url()).pathname} (${pictures.length})`);
}
let pagesRead = 1;
await page.keyboard.press('Enter');
while ((await page.isVisible('[data-testid=lesson-page]')) && pagesRead < 10) {
  pagesRead++;
  if (pagesRead === 2) await page.screenshot({ path: SHOTS + '11b-reading-page.png' });
  await page.keyboard.press('Enter');
}
check(await page.isVisible('.question'), `reading lesson: ${pagesRead} pages, then its true/false quiz`);
const tfAnswer = () => page.getAttribute('.question', 'data-answer');
const firstStatement = await page.textContent('.tf-statement');
await page.keyboard.press((await tfAnswer()) === 'true' ? '2' : '1'); // miss it on purpose
check(/Not quite/.test(await page.textContent('[data-testid=lesson-feedback]')), 'quiz: a wrong answer says so');
await page.screenshot({ path: SHOTS + '11d-true-false.png' });
await page.keyboard.press('Enter');
let tfAsked = 0;
let tfCameBack = false;
while ((await page.isVisible('.question')) && tfAsked < 30) {
  tfAsked++;
  if (tfAsked === 4 || (await page.textContent('.tf-statement')) === firstStatement) tfCameBack ||= (await page.textContent('.tf-statement')) === firstStatement;
  await page.keyboard.press((await tfAnswer()) === 'true' ? '1' : '2');
  await page.keyboard.press('Enter');
}
check(tfCameBack, 'quiz: the missed question came back');
check(await page.isVisible('[data-testid=lesson-page]'), `quiz: once every answer is right, the lesson goes on to its next page (${tfAsked} answers after the miss)`);
// The rest of Welcome: more pages, each with its own quiz.
check(await readToEnd(page), 'Welcome can be read through to the end, every quiz included');
const afterWelcome = await page.evaluate(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1')).lessons);
check(!!afterWelcome.welcome, 'finishing the Welcome lesson is saved');
await page.keyboard.press('Escape');
await page.screenshot({ path: SHOTS + '11c-home-course.png', fullPage: true });

// 1.1 comes next: three reading lessons, each one page and its quiz. Go through them to reach 1.2.
for (const [id, name] of [
  ['alphabets', 'Invention of the Alphabets'],
  ['alphabet-generations', 'Here Are the Generations of Alphabets'],
  ['abjads', 'Abjads and Diacritics'],
]) {
  check(await page.isVisible(`.lesson-tile.next[data-lesson=${id}]`), `home: 1.1 ${name} is up next`);
  await page.click(`[data-lesson=${id}]`);
  await page.getByTestId('lesson-intro').waitFor();
  check(await readToEnd(page), `${name} can be read through to the end, quiz included`);
  await page.keyboard.press('Escape');
}

// 1.2 opens with Introducing Letters, a reading lesson; then Letters lesson 1.
check(await page.isVisible('.lesson-tile.next[data-lesson=letters-intro]'), 'home: Introducing Letters is up next');
await page.click('[data-lesson=letters-intro]');
await page.getByTestId('lesson-intro').waitFor();
let laterPictures = null;
const readLettersIntro = await readToEnd(page, async () => {
  // A later page has an address of its own (/lessons/letters-intro/2): its pictures still load.
  if (!laterPictures && /\/lessons\/letters-intro\/\d+$/.test(new URL(page.url()).pathname)) {
    const loaded = await page.locator('[data-testid=lesson-page] img').evaluateAll((imgs) =>
      Promise.all(imgs.map((img) => img.decode().then(() => img.naturalWidth > 0, () => false))),
    );
    if (loaded.length > 0) laterPictures = { at: new URL(page.url()).pathname, loaded };
  }
});
check(laterPictures?.loaded.every(Boolean), `pictures load on a later lesson page (${laterPictures?.at ?? 'none found'})`);
check(readLettersIntro, 'Introducing Letters can be read through to the end, its quizzes included');
await page.keyboard.press('Escape');

// ---------- Lesson: teach, then practice until every answer is right ----------
check(await page.isVisible('.lesson-tile.next[data-lesson=alphabet-1]'), 'home: Letters lesson 1 is up next');
await page.click('[data-lesson=alphabet-1]');
check(await page.isVisible('[data-testid=lesson-intro]'), 'Lesson 1 opens on its intro');
await page.screenshot({ path: SHOTS + '12b-lesson-intro.png' });
check(!(await page.isVisible('.lesson-foot.pinned')) && (await page.isVisible('.lesson-foot')), "wide screen: a lesson page's buttons follow the page, not pinned to the foot of the screen");
{
  // Each page has its address. The lesson's own Back goes back in history, and Esc
  // goes back past all its pages to home, so neither adds history entries.
  const path = () => new URL(page.url()).pathname;
  const entries = () => page.evaluate(() => history.length);
  const lessonBack = () => page.locator('.lesson-foot button', { hasText: /^Back$/ }).click();
  await page.keyboard.press('Enter');
  check(path() === '/lessons/alphabet-1/2', `Lesson 1: Alef's page is page 2 (${path()})`);
  await page.keyboard.press('Enter');
  await page.getByTestId('lesson-check').waitFor();
  const options = await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item));
  await page.keyboard.press(String(options.indexOf(await page.getAttribute('.question', 'data-answer')) + 1));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lessons/alphabet-1/3');
  const atBet = await entries();
  await lessonBack();
  await page.waitForURL('**/lessons/alphabet-1/2');
  await lessonBack();
  await page.waitForURL('**/lessons/alphabet-1');
  check((await entries()) === atBet && (await page.isVisible('[data-testid=lesson-intro]')), "Lesson 1: its Back goes back through history to the intro");
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lessons/alphabet-1/2');
  const atAlef = await entries();
  await page.keyboard.press('Escape');
  await page.waitForURL((url) => url.pathname === '/lessons');
  check((await entries()) === atAlef, `Lesson 1: Esc from page 2 goes back to Lessons through history (${path()})`);
  // There's no Back in the top bar: its Lessons link leaves a lesson the same way.
  check(!(await page.locator('.top').getByRole('button', { name: /Back/ }).count()), 'the top bar has no Back button');
  await page.click('[data-lesson=alphabet-1]');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lessons/alphabet-1/2');
  const atAlefAgain = await entries();
  await page.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
  await page.waitForURL((url) => url.pathname === '/lessons');
  check((await entries()) === atAlefAgain, `Lesson 1: the top bar's Lessons link from page 2 goes back through history too (${path()})`);
  // The app's name beside it opens Home, and a lesson opened from there goes back to it.
  await page.locator('.top .brand').click();
  await page.getByTestId('home').waitFor();
  check(
    (await page.getByTestId('home-next').getAttribute('data-lesson')) === 'alphabet-1',
    'Home: the next lesson is the one after the furthest finished',
  );
  await page.getByTestId('home-next').click();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lessons/alphabet-1/2');
  const fromHome = await entries();
  await page.keyboard.press('Escape');
  await page.waitForURL((url) => url.pathname === '/');
  check((await entries()) === fromHome, `Lesson 1: Esc from a lesson opened at Home goes back there through history (${path()})`);
  await page.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
  await page.click('[data-lesson=alphabet-1]');
  await page.getByTestId('lesson-intro').waitFor();
}
await page.keyboard.press('Enter');
// Each letter page is followed by a quick check: pick that letter by its name.
// Bet, which has two sounds, then has both its transliterations typed: one, then the other.
const taught = [];
let checksAsked = 0;
let wentBack = false;
const soundChecks = [];
for (let i = 0; i < 10 && (await page.isVisible('[data-testid=lesson-teach]')); i++) {
  const glyph = (await page.textContent('.teach-glyph')).trim();
  taught.push(glyph);
  if (i === 1) {
    // Without the copies of its first letter that only color it red, which are hidden from screen readers.
    const name = await page.locator('.teach-card .teach-hebrew-name').evaluate((el) => {
      const shown = el.cloneNode(true);
      for (const copy of shown.querySelectorAll('[aria-hidden=true]')) copy.remove();
      return shown.textContent.trim();
    });
    const from = await logLength();
    await page.keyboard.press('s');
    check((await waitForSpeech(name, from)).ok, `teach page: S says the letter's name ${name}`);
    await page.screenshot({ path: SHOTS + '13-lesson-teach.png' });
  }
  await page.keyboard.press('Enter');
  await page.getByTestId('lesson-check').waitFor();
  checksAsked++;
  const answer = await page.getAttribute('.question', 'data-answer');
  const options = await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item));
  if (i === 1) {
    check(answer === glyph && options.length === 4, `quick check after ${glyph}: pick it by name from 4 letters`);
    // Miss it: back to the letter's page, then the check again.
    await page.keyboard.press(String(options.findIndex((o) => o !== answer) + 1));
    await page.keyboard.press('Enter');
    wentBack = (await page.isVisible('[data-testid=lesson-teach]')) && (await page.textContent('.teach-glyph')).trim() === glyph;
    await page.keyboard.press('Enter');
    await page.getByTestId('lesson-check').waitFor();
  }
  const again = await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item));
  await page.keyboard.press(String(again.indexOf(await page.getAttribute('.question', 'data-answer')) + 1));
  await page.keyboard.press('Enter');
  if (await page.isVisible('.question[data-direction=sounds]')) {
    soundChecks.push(glyph);
    // Either one first: v.
    await page.fill('[data-testid=word-input]', 'v');
    await page.keyboard.press('Enter');
    check(await page.isVisible('.sheet.right'), `${glyph}: v is one of its transliterations`);
    await page.keyboard.press('Enter');
    await page.locator('.question[data-step=other]').waitFor();
    // The same one again is sent back with a note, not counted; then the other one.
    await page.fill('[data-testid=word-input]', 'v');
    await page.keyboard.press('Enter');
    check(await page.isVisible('[data-testid=answer-note]'), `${glyph}: typing v again asks for the other one`);
    await page.screenshot({ path: SHOTS + '13a-lesson-sound-other.png' });
    await page.fill('[data-testid=word-input]', 'b');
    await page.keyboard.press('Enter');
    check(await page.isVisible('.sheet.right'), `${glyph}: b is the other one`);
    await page.keyboard.press('Enter');
  }
}
check(taught.join(' ') === 'א ב ג ד', `Lesson 1 teaches one letter per page: ${taught.join(' ')}`);
check(checksAsked === 4, `a quick check follows each of the ${checksAsked} letters`);
check(wentBack, 'a missed quick check goes back to that letter\'s page');
check(soundChecks.join(' ') === 'ב', `only Bet has its two transliterations typed: ${soundChecks.join(' ')}`);
check((await page.locator('.letter-tile').count()) === 4, 'summary page shows the 4 letters');
await page.screenshot({ path: SHOTS + '13b-lesson-ready.png' });
await page.keyboard.press('Enter');

const quiz = async () => ({
  answer: await page.getAttribute('.question', 'data-answer'),
  direction: await page.getAttribute('.question', 'data-direction'),
  options: await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item)),
});
let q = await quiz();
check(q.options.length === 4 && q.options.includes(q.answer), 'question has 4 options including the answer');
check(q.direction === 'name' && !(await page.isVisible('button.play')), 'naming question: no audio until answered');
// Miss the first question on purpose.
const missedQ = q;
await page.keyboard.press(String(q.options.findIndex((o) => o !== q.answer) + 1));
const wrongFb = (await page.textContent('[data-testid=lesson-feedback]')).replace(/\s+/g, ' ');
check(/Not quite/.test(wrongFb) && /Your answer/.test(wrongFb), `wrong answer shows both letters: ${wrongFb.slice(0, 70)}`);
await page.screenshot({ path: SHOTS + '14-lesson-wrong.png' });
await page.keyboard.press('Enter');
let asked = 0;
let cameBack = false;
let translitShot = false;
let placeChecked = false;
/** Where something is on the page, and how big. */
const placeOf = (selector) => page.locator(selector).evaluate((el) => Object.values(el.getBoundingClientRect().toJSON()).slice(0, 4).map(Math.round).join(' '));
while (!(await page.isVisible('[data-testid=lesson-done]')) && asked < 40) {
  q = await quiz();
  asked++;
  if (asked === 4) cameBack = q.answer === missedQ.answer && q.direction === missedQ.direction;
  if (q.direction === 'translit' && !translitShot) {
    await page.screenshot({ path: SHOTS + '14b-translit-question.png' });
    translitShot = true;
  }
  if (q.direction === 'translit') {
    // Typed, like Sight Reading: Enter checks, Enter again continues.
    await page.fill('[data-testid=word-input]', await page.getAttribute('.question', 'data-translit'));
    const [box, button] = [await placeOf('.word-entry'), await placeOf('.word-form > .wide')];
    await page.keyboard.press('Enter');
    if (!placeChecked) {
      placeChecked = true;
      check((await placeOf('.sheet-head')) === box && (await placeOf('[data-testid=continue]')) === button, 'wide screen: after a typed answer, the head is where the answer box was and Continue where Check was');
    }
  } else {
    await page.keyboard.press(String(q.options.indexOf(q.answer) + 1));
  }
  if (q.direction !== 'name' && !(await page.isVisible('.sheet.right'))) check(false, `right answer to ${q.answer} (${q.direction}) marked correct`);
  await page.keyboard.press('Enter');
}
check(cameBack, `missed question (${missedQ.answer}, ${missedQ.direction}) came back 3 questions later`);
check(asked === 12, `practice ended once all 12 questions (3 rounds) were right (${asked} answers after the miss)`);
check(await page.isVisible('.confetti canvas'), 'lesson complete: confetti');
await page.waitForTimeout(700); // mid-animation, for the screenshot
await page.screenshot({ path: SHOTS + '15b-lesson-done-confetti.png' });
const savedLessons = await page.evaluate(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1')).lessons);
check(!!savedLessons['alphabet-1'], 'finishing the lesson is saved');
await page.screenshot({ path: SHOTS + '15-lesson-done.png' });
// The first time, What's next waits behind Next.
await page.getByTestId('show-whats-next').click();
check((await page.getAttribute('[data-testid=next-lesson]', 'data-lesson')) === 'alphabet-2', "lesson complete: What's next is Lesson 2");
await page.keyboard.press('Escape');
await page.locator('.course').waitFor({ timeout: 3000 }).catch(() => {});
check(
  (await page.isVisible('.lesson-tile.done[data-lesson=alphabet-1]')) &&
    (await page.isVisible('.lesson-tile.next[data-lesson=alphabet-2]')),
  'home: Lesson 1 done, Lesson 2 up next',
);
await page.screenshot({ path: SHOTS + '16-home-lessons.png' });
await page.click('[data-lesson=alphabet-2]');
await page.getByRole('button', { name: 'Skip to practice' }).click();
check(await page.isVisible('.question'), 'lesson intro: "Skip to practice" goes straight to the questions');
await page.keyboard.press('Escape');

// ---------- Copy editor: edit a lesson intro in the app, saved to its Markdown file ----------
const copyEndpoint = await fetch(new URL('/__copy', APP)).then((r) => r.status, () => 0);
if (copyEndpoint === 405) {
  const lessonFile = fileURLToPath(new URL('../src/content/lessons/alphabet-1.md', import.meta.url));
  const original = readFileSync(lessonFile, 'utf8');
  const fromFirstLetter = (text) => text.slice(text.indexOf('\n## '));
  // The intro: after the "# Title" line, before the first "## " section.
  const introOf = (text) => text.replace(/\r\n?/g, '\n').split('\n## ')[0].replace(/^\s*# .*\n/, '').trim();
  const originalIntro = introOf(original);
  /**
   * Vite reloads the whole page a moment after a copy file is written. Wait until
   * that's over (no reload for a while), so the next step isn't undone by one.
   * False if the page was still reloading after 20 seconds.
   */
  const untilReloadsStop = async (quiet = 2000) => {
    let last = Date.now();
    let loading = false;
    const onRequest = (r) => {
      if (r.isNavigationRequest() && r.frame() === page.mainFrame()) [loading, last] = [true, Date.now()];
    };
    const onLoad = () => ([loading, last] = [false, Date.now()]);
    page.on('request', onRequest);
    page.on('load', onLoad);
    try {
      for (const t0 = Date.now(); (loading || Date.now() - last < quiet) && Date.now() - t0 < 20_000; ) await page.waitForTimeout(100);
      return !loading && Date.now() - last >= quiet;
    } finally {
      page.off('request', onRequest);
      page.off('load', onLoad);
    }
  };
  /** Put back only the intro (as the editor would), so edits made elsewhere in the file meanwhile survive. */
  const restoreIntro = () =>
    fetch(new URL('/__copy', APP), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: 'lessons/alphabet-1.md', section: null, text: originalIntro }),
    }).then((r) => r.ok);
  try {
    await page.getByRole('button', { name: 'Edit copy' }).click();
    await page.click('[data-lesson=alphabet-1]');
    // The intro's text, not its heading (which opens a rename box of its own).
    const intro = page.locator('[data-testid=lesson-intro] div.copy-editable').first();
    check(await intro.isVisible(), 'edit mode outlines the lesson intro');
    // Near its top, on the first paragraph: a click on the alphabet chart further down is for the chart.
    await intro.click({ position: { x: 12, y: 12 } });
    const editor = page.getByTestId('copy-editor');
    const box = editor.locator('textarea');
    check((await box.inputValue()) === originalIntro, 'the editor opens on the Markdown source from the file');
    await box.fill('## Not allowed');
    check(
      (await editor.getByText(/Use ### or smaller/).isVisible()) && (await editor.getByRole('button', { name: /^Save/ }).isDisabled()),
      'a ## heading is refused before saving',
    );
    await box.fill('An **edited** intro about אָלֶף.');
    check(await editor.locator('.copy-editor-preview strong').isVisible(), 'the editor previews the Markdown');
    await page.screenshot({ path: SHOTS + '19-copy-editor.png' });
    await page.keyboard.press('Control+Enter');
    await page.locator('[data-testid=lesson-intro] strong', { hasText: 'edited' }).waitFor({ timeout: 8000 });
    check(await untilReloadsStop(), 'the page settles after saving (Vite reloads it once the file is written)');
    check(await page.isVisible('[data-testid=lesson-intro]'), 'the saved text appears in place, without leaving the page');
    const saved = readFileSync(lessonFile, 'utf8');
    check(saved.includes('An **edited** intro about אָלֶף.'), 'the edit is written to src/content/lessons/alphabet-1.md');
    check(fromFirstLetter(saved) === fromFirstLetter(original), 'the rest of the file is unchanged');
  } finally {
    if (!(await restoreIntro().catch(() => false))) writeFileSync(lessonFile, original);
  }
  await page.locator('[data-testid=lesson-intro] strong', { hasText: 'edited' }).waitFor({ state: 'detached', timeout: 8000 });
  check(await untilReloadsStop(), 'the page settles after the file is put back');
  check(readFileSync(lessonFile, 'utf8') === original, 'the lesson file is back exactly as it was');
  await page.getByRole('button', { name: /Editing copy/ }).click();
  check(!(await page.isVisible('.copy-editable')), 'turning edit mode off removes the outlines');
  await page.keyboard.press('Escape');
} else {
  console.log('SKIP  copy editor: not running against the dev server');
}

check(errors.length === 0, `no console/page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
await context.close();

// ---------- Phone width + dark mode ----------
const phone = await browser.newContext({ viewport: { width: 375, height: 760 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
if (!AUDIO) await phone.addInitScript(FAKE_SPEECH);
await phone.addInitScript(DAY_ONE_DONE);
const p2 = await phone.newPage();
await p2.goto(APP);
const overflow = async () => p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
await p2.getByTestId('lesson-intro').waitFor();
await p2.keyboard.press('Escape');
await p2.getByTestId('home').or(p2.locator('.course')).first().waitFor();
await p2.locator('.top .brand').click();
await p2.getByTestId('home').waitFor();
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on Home');
await p2.screenshot({ path: SHOTS + '06b-phone-dark-home.png' });
await enterApp(p2);
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on Lessons');
// The section links are icons here, and everything fits on one line.
check(!(await p2.locator('.section-label').first().evaluate((el) => el.offsetWidth > 1)), 'phone width: the section links show only their icons');
check((await p2.locator('.top').boundingBox()).height < 64, 'phone width: the top bar is one line');
const bg = await p2.evaluate(() => getComputedStyle(document.body).backgroundColor);
check(bg === 'rgb(21, 23, 26)', `dark mode background applied (${bg})`);
await p2.screenshot({ path: SHOTS + '06-phone-dark-home.png' });
await p2.goto(new URL('/lessons', APP).href);
await p2.click('[data-lesson=alphabet-2]');
await p2.keyboard.press('Enter');
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on a lesson page');
await p2.screenshot({ path: SHOTS + '17-phone-dark-teach.png' });
{
  // The buttons are pinned to the foot of the screen, with a line over them only when the page scrolls.
  const lined = () => p2.locator('.lesson-foot.pinned').evaluate((el) => getComputedStyle(el).borderTopColor !== 'rgba(0, 0, 0, 0)');
  await p2.setViewportSize({ width: 375, height: 500 });
  await p2.locator('.lesson-foot.over').waitFor();
  check(await lined(), "phone width: a line over a lesson page's pinned buttons when the page scrolls");
  await p2.setViewportSize({ width: 375, height: 1400 });
  await p2.locator('.lesson-foot:not(.over)').waitFor();
  check(!(await lined()), 'phone width: no line over them when it all fits');
  await p2.setViewportSize({ width: 375, height: 760 });
}
await p2.keyboard.press('Escape');
await p2.click('[data-lesson=alphabet-2]');
await p2.getByRole('button', { name: 'Skip to practice' }).click();
await p2.locator('.option').first().click();
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on a lesson question');
await p2.screenshot({ path: SHOTS + '18-phone-dark-question.png' });
await phone.close();

const light = await browser.newContext({ viewport: { width: 375, height: 760 }, colorScheme: 'light' });
if (!AUDIO) await light.addInitScript(FAKE_SPEECH);
await light.addInitScript(DAY_ONE_DONE);
const p3 = await light.newPage();
await p3.goto(APP);
await enterApp(p3);
await p3.screenshot({ path: SHOTS + '09-phone-light-lessons.png' });
await light.close();

// ---------- Day 1's takeover: the only screen until it's done ----------
// In dev tools builds, which is all this can run against, it can be skipped: a link to another page
// stays there, and the verse has its × and Esc. Production has neither, and sends every address to it.
{
  const fresh = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  if (!AUDIO) await fresh.addInitScript(FAKE_SPEECH);
  const p4 = await fresh.newPage();
  const path = () => new URL(p4.url()).pathname;
  /** The × or Esc pressed: off for this tab. Forgotten, so that the next load at Home is taken over again. */
  const forgetSkip = () => p4.evaluate(() => sessionStorage.removeItem('hebrew-flashcards:skip-day-one'));
  await p4.goto(new URL('/lessons', APP).href);
  await p4.getByTestId('votd-start').or(p4.locator('.course')).first().waitFor();
  check(path() === '/lessons', 'day 1 not done: a link to another page still opens that page (dev tools)');
  await p4.goto(APP);
  await p4.getByTestId('votd-start').or(p4.getByTestId('home')).first().waitFor();
  check(path() === '/vocab/verse' && (await p4.getByTestId('votd-close').isVisible()), "day 1 not done: Home opens day 1's verse, with its × (dev tools)");
  await p4.keyboard.press('Escape');
  await p4.getByTestId('home').waitFor({ timeout: 5000 }).catch(() => {});
  check(path() === '/' && (await p4.getByTestId('home').isVisible()), "Esc gets out of day 1's verse, to Home (dev tools)");
  await forgetSkip();
  await p4.goto(APP);
  await p4.getByTestId('votd-close').click();
  await p4.getByTestId('home').waitFor();
  await p4.goto(APP);
  await p4.getByTestId('home').or(p4.getByTestId('votd-start')).first().waitFor();
  check(path() === '/' && !(await savedState(p4)).vocab?.verseDays?.['1'], 'so does its ×, for the rest of the tab: day 1 is still to do, and Home stays after a reload');
  await forgetSkip();
  await p4.goto(APP);
  await p4.getByTestId('votd-start').click();
  // Two plays, each until its words are all in.
  const word = p4.getByTestId('votd-plus');
  for (let i = 0; i < 80 && !(await word.count()); i++) {
    await p4.keyboard.press('ArrowRight');
    await p4.waitForTimeout(500);
  }
  await word.click();
  const choices = p4.getByTestId('votd-options').getByRole('button');
  check((await choices.count()) === 4, "day 1's question has four words to pick from");
  await p4.locator('[data-testid=votd-options] [data-answer=true]').click();
  await p4.waitForTimeout(1500);
  await p4.keyboard.press('Enter');
  await p4.waitForFunction(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1') ?? '{}').vocab?.verseDays?.['1']);
  await p4.goto(new URL('/lessons', APP).href);
  await p4.locator('.course').waitFor();
  check(true, 'once day 1 is done, the app opens where it was asked to');
  const dot = p4.getByTestId('new-word-dot');
  check(await dot.isVisible(), 'a word was collected: the Vocab tab has a dot, still there after a reload');
  await p4.locator('.section-link', { hasText: 'Vocab' }).click();
  await p4.getByTestId('vocab-home').waitFor();
  check((await dot.count()) === 0, 'no dot once the Vocab tab is open');
  await p4.goto(new URL('/lessons', APP).href);
  await p4.locator('.course').waitFor();
  check((await dot.count()) === 0, 'and none after leaving it');

  // Someone who reads whole words types the day's word before they hear the verse.
  await p4.evaluate(() => localStorage.setItem('hebrew-flashcards:vocab-dev', JSON.stringify({ stage: 'words' })));
  await p4.goto(new URL('/vocab/verse/2', APP).href);
  await p4.locator('[data-testid=votd-next]:not([disabled])').click();
  check(await p4.getByTestId('votd-play').isDisabled(), 'after Sight Reading Words, the word comes before the verse is heard');
  await p4.getByTestId('votd-plus').click();
  await p4.getByTestId('word-input').fill('zz');
  await p4.keyboard.press('Enter');
  check((await p4.getByTestId('answer-note').isVisible()) && (await p4.getByTestId('continue').count()) === 0, 'a first miss gets a hint and another try');
  await p4.getByTestId('word-input').fill("'vr");
  await p4.keyboard.press('Enter');
  await p4.getByTestId('continue').click();
  await p4.getByTestId('votd-card-go').click();
  check(await p4.getByTestId('votd-play').isEnabled(), 'then the verse is there to hear');
  await p4.evaluate(() => localStorage.removeItem('hebrew-flashcards:vocab-dev'));
  await fresh.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
