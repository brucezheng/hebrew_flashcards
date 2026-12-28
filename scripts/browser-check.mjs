// End-to-end check in real Google Chrome (headed, so the OS Hebrew voice is used).
// Usage: npm run dev  (in another terminal), then npm run check:browser, or
//        node scripts/browser-check.mjs [http://localhost:5173]
// With cloud sync configured, it checks only the sign-in screen (there's no way
// in without a Google account), so run it against a dev server without the
// VITE_FIREBASE_* settings for the rest. That drives onboarding, Home, a
// multi-card study session with audio on every card, a practice
// session, the alphabet decks (audio held back until the answer is shown), a
// lesson from start to finish, the in-app copy editor (dev server only), the
// Reference tables, phone width and dark mode. Screenshots go to
// scripts/screenshots/.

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
  for (const path of ['/lessons', '/practice', '/reference', '/lessons/alphabet-1/2', '/legacy']) {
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
await page.waitForFunction(() => window.__speaker?.hasVoice, null, { timeout: 8000 }).catch(() => {});
await page.getByRole('button', { name: 'Settings' }).click();
const voice = await page.textContent('[data-testid=voice-status]');
check(/he[-_]IL/i.test(voice ?? ''), `Hebrew voice detected: ${voice}`);
await page.screenshot({ path: SHOTS + '01b-settings.png' });
await page.keyboard.press('Escape');
check(!(await page.getByTestId('voice-status').isVisible()), 'Esc closes the settings dialog');

// The flashcard decks from an earlier version are at /legacy, and the Reference tables at /reference, out of the top bar.
// Practice is there once a practice is unlocked (unlockedPractices), which a new learner hasn't yet.
check(
  ['Lessons', 'Lessons|Practice'].includes((await page.locator('.section-nav a').allTextContents()).join('|')),
  'top bar sections: Lessons, and Practice once one is unlocked',
);
// Typed into the address bar, as a learner would: a page load, so wait for the voice again.
await page.goto(new URL('/legacy', APP).href);
await page.locator('.deck-list').waitFor();
await page.waitForFunction(() => window.__speaker?.hasVoice, null, { timeout: 8000 }).catch(() => {});
const fontOk = await page.evaluate(async () => {
  await document.fonts.ready;
  return [...document.fonts].some((f) => f.family.includes('Noto Serif Hebrew') && f.status === 'loaded');
});
check(fontOk, 'Noto Serif Hebrew font loaded');

// ---------- Study session: Qal imperfect, all verbs ----------
await page.getByRole('link', { name: /Qal imperfect/ }).click();
const chips = await page.locator('.chip').allTextContents();
check(chips.length === 5, `verb filter chips: ${chips.join(' | ')}`);
await page.getByRole('button', { name: /^Study/ }).click();

const seen = [];
let missedCard = null;
const ROUNDS = 10;
for (let i = 0; i < ROUNDS; i++) {
  const front = (await page.textContent('.card-hebrew')).trim();
  seen.push(front);
  const lang = await page.getAttribute('.card-hebrew', 'lang');
  const dir = await page.getAttribute('.card-hebrew', 'dir');
  if (i === 0) check(lang === 'he' && dir === 'rtl', 'card front has lang="he" dir="rtl"');

  // Audio: alternate keyboard S and clicking the play button.
  const from = await logLength();
  if (i % 2 === 0) await page.keyboard.press('s');
  else await page.click('button.play');
  const sp = await waitForSpeech(front, from);
  check(sp.ok, `card ${i + 1} ${front}: audio started and ended (${sp.log.map((e) => e.type).join(',')})`);

  await page.keyboard.press(' ');
  const backVisible = await page.isVisible('[data-testid=card-back]');
  const back = backVisible ? (await page.textContent('[data-testid=card-back]')).replace(/\s+/g, ' ') : '';
  check(backVisible, `card ${i + 1}: Space reveals answer — ${back.slice(0, 90)}`);
  if (i === 0) await page.screenshot({ path: SHOTS + '02-card-revealed.png' });

  if (i === 1) {
    // Miss this one; it should come back 3 cards later.
    missedCard = front;
    await page.keyboard.press('1');
  } else {
    await page.keyboard.press(i % 3 === 0 ? '3' : '2');
  }
  if (i === 4) {
    const again = (await page.textContent('.card-hebrew')).trim();
    check(again === missedCard, `missed card ${missedCard} came back after 3 cards (got ${again})`);
  }
}

// Rapid re-trigger: S twice in quick succession (cancel → speak) must still play.
{
  const front = (await page.textContent('.card-hebrew')).trim();
  const from = await logLength();
  await page.keyboard.press('s');
  await page.waitForTimeout(80);
  await page.keyboard.press('s');
  const sp = await waitForSpeech(front, from);
  check(sp.ok, `rapid double S on ${front}: second request still plays`);
}

const merged = await page.evaluate(() => {
  const p = JSON.parse(localStorage.getItem('hebrew-flashcards:v1'));
  return Object.keys(p.progress).length;
});
check(merged >= 8, `progress saved to localStorage for ${merged} cards`);

// Esc back to deck, then home
await page.keyboard.press('Escape');
check(await page.locator('.deck-screen').waitFor({ timeout: 5000 }).then(() => true, () => false), 'Esc leaves the session to the deck screen');
await page.keyboard.press('Escape');
check(await page.locator('.deck-list').waitFor({ timeout: 5000 }).then(() => true, () => false), 'Esc again returns to the deck list');

// ---------- Merged homograph card ----------
await page.getByRole('link', { name: /Qal imperfect/ }).click();
await page.locator('.chip', { hasText: 'קָטַל' }).click();
await page.getByRole('button', { name: /^Practice all/ }).click();
let foundMerged = false;
for (let i = 0; i < 10; i++) {
  const front = (await page.textContent('.card-hebrew')).trim();
  await page.keyboard.press(' ');
  if (front === 'תִּקְטֹל'.normalize('NFC')) {
    const back = (await page.textContent('[data-testid=card-back]')).replace(/\s+/g, ' ');
    foundMerged = /she will kill/.test(back) && /you \(m\.s\.\) will kill/.test(back);
    check(foundMerged, `merged card תִּקְטֹל lists both parsings: ${back.slice(0, 120)}`);
    await page.screenshot({ path: SHOTS + '03-merged-card.png' });
  }
  await page.keyboard.press('2');
  if (await page.isVisible('[data-testid=session-done]')) break;
}
check(await page.isVisible('[data-testid=session-done]'), 'practice session over the קָטַל chip finishes (8 merged cards)');

// ---------- Practice mode leaves schedule untouched ----------
const before = await page.evaluate(() => localStorage.getItem('hebrew-flashcards:v1'));
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await page.getByRole('link', { name: /Possessive suffixes/ }).click();
await page.locator('.chip', { hasText: 'סוּס' }).click();
await page.getByRole('button', { name: /^Practice all/ }).click();
for (let i = 0; i < 4; i++) {
  const front = (await page.textContent('.card-hebrew')).trim();
  const from = await logLength();
  await page.keyboard.press('s');
  const sp = await waitForSpeech(front, from);
  check(sp.ok, `practice card ${i + 1} ${front}: audio ok`);
  await page.keyboard.press(' ');
  await page.keyboard.press(String((i % 3) + 1));
}
const after = await page.evaluate(() => localStorage.getItem('hebrew-flashcards:v1'));
check(before === after, 'practice mode did not change saved progress');
await page.screenshot({ path: SHOTS + '04-practice-possessive.png' });

// ---------- Object suffix deck renders ----------
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await page.getByRole('link', { name: /Object suffixes/ }).click();
await page.getByRole('button', { name: /^Study/ }).click();
await page.keyboard.press(' ');
const objBack = (await page.textContent('[data-testid=card-back]')).replace(/\s+/g, ' ');
check(/suffix/.test(objBack), `object-suffix card back: ${objBack.slice(0, 100)}`);
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');

// ---------- Alphabet: the audio is the answer, so it waits for the reveal ----------
/** Horizontal distance (px) from the card's center to the center of the word on its front. */
const offCenter = () =>
  page.evaluate(() => {
    const word = document.querySelector('.card-front > :first-child').getBoundingClientRect();
    const card = document.querySelector('.card').getBoundingClientRect();
    return Math.round(word.left + word.width / 2 - (card.left + card.width / 2));
  });
await page.getByRole('link', { name: /Letters/ }).click();
await page.getByRole('button', { name: /^Practice all/ }).click();
for (let i = 0; i < 3; i++) {
  const front = (await page.textContent('.card-hebrew')).trim();
  check(!(await page.isVisible('button.play')), `letter ${front}: no play button before reveal`);
  const hiddenOff = await offCenter();
  const from = await logLength();
  await page.keyboard.press('s');
  await page.waitForTimeout(300);
  check((await logLength()) === from, `letter ${front}: S does nothing before reveal`);
  await page.keyboard.press(' ');
  const shownOff = await offCenter();
  check(
    Math.abs(hiddenOff) <= 1 && Math.abs(shownOff) <= 1,
    `letter ${front}: centered with the play button hidden and shown (${hiddenOff}px, ${shownOff}px off)`,
  );
  const name = (await page.textContent('[data-testid=card-back] .details .spoken')).trim();
  await page.click('button.play');
  const sp = await waitForSpeech(name, from);
  check(sp.ok, `letter ${front}: play after reveal says its name ${name}`);
  if (i === 0) await page.screenshot({ path: SHOTS + '10-letter-card.png' });
  await page.keyboard.press('2');
}
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');

// Auto-play is in the settings dialog.
const autoPlay = page.getByLabel(/Play audio automatically/);
const setAutoPlay = async (on) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await autoPlay.setChecked(on);
  await page.keyboard.press('Escape');
};
await setAutoPlay(true);
await page.getByRole('link', { name: /Vowels/ }).click();
await page.getByRole('button', { name: /^Practice all/ }).click();
for (let i = 0; i < 3; i++) {
  const front = (await page.textContent('.card-hebrew')).trim();
  const from = await logLength();
  await page.waitForTimeout(400);
  check((await logLength()) === from, `vowel ${front}: auto-play waits for the reveal`);
  await page.keyboard.press(' ');
  const sp = await waitForSpeech(front, from);
  check(sp.ok, `vowel ${front}: auto-play speaks it on reveal`);
  if (i === 0) await page.screenshot({ path: SHOTS + '11-vowel-card.png' });
  await page.keyboard.press('2');
}
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await setAutoPlay(false);

// ---------- Course outline, and the Welcome reading lesson ----------
// Up from the deck list: Home, then the top bar's Lessons.
await page.keyboard.press('Escape');
await page.getByTestId('home').waitFor();
check(new URL(page.url()).pathname === '/', 'Esc from the deck list goes home');
await page.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
await page.locator('.course').waitFor();
check(new URL(page.url()).pathname === '/lessons', 'the top bar\'s Lessons opens /lessons');
const outline = await page.locator('.course .section-title').allTextContents();
const statuses = await page.locator('.course .section-title .section-status').allTextContents();
check(
  // Structure only (numbers, each with lessons and none done yet), so renaming a section or adding a lesson doesn't break this.
  outline.length === 7 &&
    /^Section 0/.test(outline[0]) &&
    /^Section 1/.test(outline[1]) &&
    /^1\.1/.test(outline[2]) &&
    /^1\.2/.test(outline[3]) &&
    /^1\.3/.test(outline[4]) &&
    /^1\.4/.test(outline[5]) &&
    /^1\.5/.test(outline[6]) &&
    statuses.length === 7 &&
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
    const name = (await page.textContent('.teach-card .teach-hebrew-name')).trim();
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

// ---------- Reference ----------
// Out of the top bar: typed into the address bar, so wait for the voice again.
await page.goto(new URL('/reference', APP).href);
await page.locator('.reference').waitFor();
await page.waitForFunction(() => window.__speaker?.hasVoice, null, { timeout: 8000 }).catch(() => {});
for (const tab of ['Alphabet', 'Nouns', 'Verbs', 'Possessive suffixes', 'Object suffixes']) {
  await page.getByRole('tab', { name: tab }).click();
  const words = page.locator('main button.spoken');
  const n = await words.count();
  const pick = [0, Math.floor(n / 2), n - 1];
  for (const k of pick) {
    const w = words.nth(k);
    const text = (await w.textContent()).trim();
    const from = await logLength();
    await w.click();
    const sp = await waitForSpeech(text, from);
    check(sp.ok, `Reference/${tab}: click ${text} plays (${n} clickable words)`);
  }
  await page.screenshot({ path: SHOTS + `05-reference-${tab.split(' ')[0].toLowerCase()}.png`, fullPage: true });
}
await page.getByRole('tab', { name: 'Verbs' }).click();
const firstTable = (await page.locator('.paradigm table').first().textContent()).replace(/\s+/g, ' ');
check(firstTable.includes('קָטְלוּ'.normalize('NFC')) && firstTable.includes('3cp'), 'verb paradigm table shows 3cp spanning rows');

check(errors.length === 0, `no console/page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
await context.close();

// ---------- Phone width + dark mode ----------
const phone = await browser.newContext({ viewport: { width: 375, height: 760 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
if (!AUDIO) await phone.addInitScript(FAKE_SPEECH);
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
await p2.goto(new URL('/legacy', APP).href);
await p2.getByRole('link', { name: /Qal perfect/ }).click();
await p2.getByRole('button', { name: /^Study/ }).click();
await p2.getByRole('button', { name: /Show answer/ }).click();
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on a card');
await p2.screenshot({ path: SHOTS + '07-phone-dark-card.png' });
// Up from the card: its deck, the deck list, then home.
await p2.keyboard.press('Escape');
await p2.keyboard.press('Escape');
await p2.keyboard.press('Escape');
await p2.getByTestId('home').waitFor();
await p2.goto(new URL('/reference', APP).href);
await p2.getByRole('tab', { name: 'Possessive suffixes' }).click();
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on Reference (tables scroll inside their box)');
await p2.screenshot({ path: SHOTS + '08-phone-dark-reference.png' });
await p2.getByRole('tab', { name: 'Alphabet' }).click();
check((await overflow()) <= 0, 'phone width: no horizontal page scroll on the Alphabet tables');
await p2.screenshot({ path: SHOTS + '12-phone-dark-alphabet.png', fullPage: true });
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
const p3 = await light.newPage();
await p3.goto(APP);
await enterApp(p3);
await p3.goto(new URL('/legacy', APP).href);
await p3.getByRole('link', { name: /Basic nouns/ }).click();
await p3.getByRole('button', { name: /^Study/ }).click();
await p3.keyboard.press(' ');
await p3.screenshot({ path: SHOTS + '09-phone-light-noun.png' });
await light.close();

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
