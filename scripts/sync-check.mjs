// End-to-end check of cloud sync against the local Firebase emulators.
//
//   npx firebase-tools emulators:start --project demo-hebrew --only auth,firestore
//   VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_AUTH_DOMAIN=demo-hebrew.firebaseapp.com \
//     VITE_FIREBASE_PROJECT_ID=demo-hebrew VITE_FIREBASE_APP_ID=demo-app \
//     VITE_FIREBASE_EMULATORS=true npx vite --port 5180
//   node scripts/sync-check.mjs http://localhost:5180
//
// Two isolated browser profiles ("laptop" and "phone") sign in as the same
// emulator Google account and check that progress and settings move between
// them (finished lessons too), including changes made offline before the tab
// was closed. Then checks
// that firestore.rules keeps each user's document private.

import { chromium } from 'playwright';

const APP = process.argv[2] ?? 'http://localhost:5180';
const EMAIL = 'learner@example.com';

const results = [];
const check = (ok, msg) => {
  results.push({ ok, msg });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
};

// Start from empty emulators so the card counts below are exact on every run.
const PROJECT = 'demo-hebrew';
await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });

const browser = await chromium.launch({ channel: 'chrome' });

async function device(name, viewport, { skipSignIn = true } = {}) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] page error: ${e}`));
  await page.goto(APP);
  // A signed-out device opens on the sign-in screen; these devices start by studying signed out.
  // Continuing goes into the onboarding lesson; leave it for the home screen.
  if (skipSignIn) {
    await page.getByRole('button', { name: 'Continue without signing in' }).click({ timeout: 15000 });
    await page.getByTestId('lesson-intro').waitFor();
    await page.keyboard.press('Escape');
  }
  return { name, context, page };
}

/** Open Settings (sign-in, sync status and the settings themselves) from the header's gear. */
async function openSettings(page) {
  if (!(await page.getByTestId('settings').isVisible())) await page.getByRole('button', { name: 'Settings' }).click();
}

/** Close Settings if open, and go back to the home screen's Legacy tab (the flashcard decks). */
async function openDecks(page) {
  if (await page.getByTestId('settings').isVisible()) await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Legacy' }).click();
}

/**
 * Sign in through the emulator's Google popup, from the sign-in screen if it's
 * showing, otherwise from Settings. `landing` is what to wait for afterwards;
 * by default, "Synced at" in Settings.
 */
async function signIn({ page }, { email = EMAIL, landing } = {}) {
  // Wait for the first render: the sign-in screen, or the app with its gear.
  const signInScreen = page.getByTestId('sign-in-screen');
  await signInScreen.or(page.getByTestId('settings-button')).first().waitFor({ timeout: 15000 });
  if (!(await signInScreen.isVisible())) await openSettings(page);
  await page.getByRole('button', { name: 'Sign in with Google' }).click({ timeout: 15000 });
  const popup = await page.waitForEvent('popup');
  await popup.waitForLoadState();
  const existing = popup.getByText(email);
  if (await existing.count()) {
    await existing.first().click();
  } else {
    await popup.getByText('Add new account').click();
    await popup.locator('#email-input').fill(email);
    await popup.locator('#display-name-input').fill('Learner');
    await popup.locator('#sign-in').click();
  }
  if (landing) return landing.waitFor({ timeout: 15000 });
  // From the sign-in screen, signing in opens the app with Settings closed.
  await page.getByTestId('settings-button').waitFor({ timeout: 15000 });
  await openSettings(page);
  await page.getByText(/Synced at/).waitFor({ timeout: 15000 });
}

const progressOf = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1') ?? '{"progress":{}}').progress);

async function gradeCards({ page }, deck, n) {
  await openDecks(page);
  await page.getByRole('button', { name: new RegExp(deck) }).click();
  await page.getByRole('button', { name: /^Study/ }).click();
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(' ');
    await page.keyboard.press('2');
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
}

/** Go through a lesson, answering every question right. */
async function finishLesson({ page }, lessonId) {
  await page.click(`[data-lesson=${lessonId}]`);
  await page.getByRole('button', { name: 'Skip to practice' }).click();
  for (let i = 0; i < 40 && !(await page.getByTestId('lesson-done').count()); i++) {
    const answer = await page.getAttribute('.quiz-card', 'data-answer');
    const options = await page.locator('.option').evaluateAll((els) => els.map((e) => e.dataset.item));
    await page.keyboard.press(String(options.indexOf(answer) + 1));
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Escape');
}

async function waitFor(fn, timeout = 10000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

// Laptop: study 3 cards, then sign in (progress made before signing in is uploaded).
const laptop = await device('laptop', { width: 1100, height: 800 });
await gradeCards(laptop, 'Qal perfect', 3);
await signIn(laptop);
const laptopIds = Object.keys(await progressOf(laptop.page));
check(laptopIds.length === 3, `laptop studied 3 cards before signing in, then synced`);

// Phone: already has its own progress on a different deck, then signs in.
const phone = await device('phone', { width: 390, height: 800 });
await gradeCards(phone, 'Basic nouns', 2);
await signIn(phone);
const merged = await waitFor(async () => Object.keys(await progressOf(phone.page)).length === 5);
check(merged, 'phone merged: its 2 noun cards + the laptop’s 3 verb cards');
check(
  await waitFor(async () => Object.keys(await progressOf(laptop.page)).length === 5),
  'laptop received the phone’s 2 cards live (no reload)',
);

// A new device signs in straight from the sign-in screen.
const tablet = await device('tablet', { width: 820, height: 1000 }, { skipSignIn: false });
await tablet.page.getByRole('button', { name: 'Sign in with Google' }).waitFor({ timeout: 15000 });
check(await tablet.page.getByTestId('sign-in-screen').isVisible(), 'a new signed-out device opens on the sign-in screen');
await signIn(tablet);
check(
  await waitFor(async () => Object.keys(await progressOf(tablet.page)).length === 5),
  'signing in from the sign-in screen opens the app with the synced progress',
);
check(
  (await tablet.page.isVisible('.course')) && !(await tablet.page.getByTestId('lesson-intro').isVisible()),
  'an account that already onboarded on another device skips the onboarding lesson',
);
await tablet.context.close();

// A brand-new account signing in from the sign-in screen goes straight into the first lesson.
const newcomer = await device('newcomer', { width: 820, height: 1000 }, { skipSignIn: false });
await signIn(newcomer, { email: 'newcomer@example.com', landing: newcomer.page.getByTestId('lesson-intro') });
check(/Welcome/.test(await newcomer.page.textContent('h2')), 'a new account signs in, then lands in the Welcome lesson');
await newcomer.context.close();

// Settings sync live.
await openSettings(phone.page);
await openSettings(laptop.page);
await phone.page.getByLabel('New cards per session').fill('7');
check(
  await waitFor(async () => (await laptop.page.getByLabel('New cards per session').inputValue()) === '7'),
  'settings change on phone appears on laptop',
);

// A lesson finished on the laptop shows as done on the phone.
await laptop.page.keyboard.press('Escape');
await phone.page.keyboard.press('Escape');
await finishLesson(laptop, 'alphabet-1');
check(
  await waitFor(() => phone.page.locator('.lesson-tile.done[data-lesson=alphabet-1]').isVisible()),
  'lesson finished on the laptop shows as done on the phone',
);

// Offline on the laptop: study, close the tab while offline, reopen online.
await laptop.context.setOffline(true);
await gradeCards(laptop, 'Qal imperfect', 2);
// The app waits ~0.8 s after the last change before writing, so give it a moment.
await openSettings(laptop.page);
const offlineMsg = await waitFor(() => laptop.page.getByText(/Offline: progress is saved/).isVisible(), 5000);
check(offlineMsg, 'laptop shows the offline message after studying offline');
await laptop.page.close();
await laptop.context.setOffline(false);
const reopened = await laptop.context.newPage();
await reopened.goto(APP);
await openSettings(reopened);
await reopened.getByText(/Synced at/).waitFor({ timeout: 15000 });
check(true, 'laptop reopened: still signed in, synced');
check(
  await waitFor(async () => Object.keys(await progressOf(phone.page)).length === 7),
  'cards studied offline (tab closed before syncing) reached the phone after reopening',
);

// Newer grade wins: phone re-grades a card the laptop already graded.
const [someId] = laptopIds;
const before = (await progressOf(reopened))[someId];
await openDecks(phone.page);
await phone.page.getByRole('button', { name: /Qal perfect/ }).click();
await phone.page.getByRole('button', { name: /^Practice all/ }).click();
// Practice mode doesn't change the schedule, so nothing should sync.
await phone.page.keyboard.press(' ');
await phone.page.keyboard.press('3');
await phone.page.keyboard.press('Escape');
await phone.page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 2000));
check(
  JSON.stringify((await progressOf(reopened))[someId]) === JSON.stringify(before),
  'practice mode on the phone changed nothing on the laptop',
);

// Sign out keeps local progress.
await openSettings(phone.page);
await phone.page.getByRole('button', { name: 'Sign out' }).click();
await phone.page.getByRole('button', { name: 'Sign in with Google' }).waitFor();
check(Object.keys(await progressOf(phone.page)).length === 7, 'signing out keeps progress on the device');
check(await phone.page.getByTestId('sign-in-screen').isVisible(), 'after signing out, the sign-in screen shows again');
await phone.page.screenshot({ path: 'scripts/screenshots/sync-phone-signed-out.png' });
await reopened.screenshot({ path: 'scripts/screenshots/sync-laptop-synced.png' });

await browser.close();

// Security rules (firestore.rules): a user can write their own document but
// not read someone else's, and signed-out requests are refused.
async function emulatorUser(email) {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'secret123', returnSecureToken: true }),
  });
  const { localId, idToken } = await r.json();
  return { uid: localId, token: idToken };
}
const docUrl = (uid) => `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}`;
const alice = await emulatorUser('alice@example.com');
const bob = await emulatorUser('bob@example.com');
const ownWrite = await fetch(docUrl(alice.uid), {
  method: 'PATCH',
  headers: { Authorization: `Bearer ${alice.token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { settingsUpdatedAt: { integerValue: '1' } } }),
});
check(ownWrite.status === 200, `rules: a user can write their own document (HTTP ${ownWrite.status})`);
const otherRead = await fetch(docUrl(alice.uid), { headers: { Authorization: `Bearer ${bob.token}` } });
check(otherRead.status === 403, `rules: another user cannot read it (HTTP ${otherRead.status})`);
const anonRead = await fetch(docUrl(alice.uid));
check(anonRead.status === 403, `rules: a signed-out request cannot read it (HTTP ${anonRead.status})`);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
