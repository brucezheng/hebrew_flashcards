// End-to-end check of cloud sync against the local Firebase emulators.
//
//   npx firebase-tools emulators:start --project demo-hebrew --only auth,firestore
//   VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_AUTH_DOMAIN=demo-hebrew.firebaseapp.com \
//     VITE_FIREBASE_PROJECT_ID=demo-hebrew VITE_FIREBASE_APP_ID=demo-app \
//     VITE_FIREBASE_EMULATORS=true npx vite --port 5180
//   node scripts/sync-check.mjs http://localhost:5180
//
// Two isolated browser profiles ("laptop" and "phone") sign in as the same
// emulator Google account and check that finished lessons and settings move
// between them, including a lesson finished offline before the tab was closed.
// Then checks that firestore.rules keeps each user's document private, and what an
// email's unsubscribe link can change.

import { chromium } from 'playwright';

const APP = process.argv[2] ?? 'http://localhost:5180';
const EMAIL = 'learner@example.com';

const results = [];
const check = (ok, msg) => {
  results.push({ ok, msg });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
};

// Start from empty emulators so the lesson counts below are exact on every run.
const PROJECT = 'demo-hebrew';
await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });

const browser = await chromium.launch({ channel: 'chrome' });

async function device(name, viewport, { skipSignIn = true } = {}) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(DAY_ONE_DONE);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] page error: ${e}`));
  await page.goto(APP);
  // A signed-out device opens on the sign-in screen; these devices start by learning signed out.
  // Continuing goes into the onboarding lesson; leave it for the home screen.
  if (skipSignIn) {
    await page.getByRole('button', { name: 'Continue without signing in' }).click({ timeout: 15000 });
    await page.getByTestId('lesson-intro').waitFor();
    await page.keyboard.press('Escape');
  }
  return { name, context, page };
}

/**
 * Day 1's verse already done, on a device with nothing saved: until it is, it takes
 * over the app in dev tools builds, ahead of everything checked here.
 */
const DAY_ONE_DONE = () => {
  const key = 'hebrew-flashcards:v1';
  if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ vocab: { words: {}, collected: {}, verseDays: { 1: { at: 1, on: '2026-01-01' } } } }));
};

/** Open Settings (sign-in, sync status and the settings themselves) from the header's gear. */
async function openSettings(page) {
  if (!(await page.getByTestId('settings').isVisible())) await page.getByRole('button', { name: 'Settings' }).click();
}

/** Close Settings if open, and open Lessons from the top bar. */
async function openLessons(page) {
  if (await page.getByTestId('settings').isVisible()) await page.keyboard.press('Escape');
  await page.locator('.section-nav').getByRole('link', { name: 'Lessons' }).click();
  await page.locator('.course').waitFor();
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

/** The lessons finished on this device, as saved. */
const lessonsOf = async (page) =>
  Object.keys(await page.evaluate(() => JSON.parse(localStorage.getItem('hebrew-flashcards:v1') ?? '{"lessons":{}}').lessons ?? {}));

/** Go through a lesson, answering every question right. */
async function finishLesson({ page }, lessonId) {
  await openLessons(page);
  await page.click(`[data-lesson=${lessonId}]`);
  await page.getByRole('button', { name: 'Skip to practice' }).click();
  for (let i = 0; i < 40 && !(await page.getByTestId('lesson-done').count()); i++) {
    const answer = await page.getAttribute('.question', 'data-answer');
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

// Laptop: finish a lesson, then sign in (progress made before signing in is uploaded).
const laptop = await device('laptop', { width: 1100, height: 800 });
await finishLesson(laptop, 'alphabet-1');
await signIn(laptop);
check((await lessonsOf(laptop.page)).join() === 'alphabet-1', 'laptop finished a lesson before signing in, then synced');

// Phone: already has its own finished lesson, then signs in.
const phone = await device('phone', { width: 390, height: 800 });
await finishLesson(phone, 'alphabet-2');
await signIn(phone);
const merged = await waitFor(async () => (await lessonsOf(phone.page)).length === 2);
check(merged, 'phone merged: its own lesson + the laptop’s');
check(
  await waitFor(async () => (await lessonsOf(laptop.page)).length === 2),
  'laptop received the phone’s lesson live (no reload)',
);
check(
  await waitFor(() => laptop.page.locator('.lesson-tile.done[data-lesson=alphabet-2]').isVisible()),
  'the lesson finished on the phone shows as done on the laptop',
);

// A new device signs in straight from the sign-in screen.
const tablet = await device('tablet', { width: 820, height: 1000 }, { skipSignIn: false });
await tablet.page.getByRole('button', { name: 'Sign in with Google' }).waitFor({ timeout: 15000 });
check(await tablet.page.getByTestId('sign-in-screen').isVisible(), 'a new signed-out device opens on the sign-in screen');
await signIn(tablet);
check(
  await waitFor(async () => (await lessonsOf(tablet.page)).length === 2),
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
await phone.page.getByLabel('Speech rate').selectOption('1');
check(
  await waitFor(async () => (await laptop.page.getByLabel('Speech rate').inputValue()) === '1'),
  'settings change on phone appears on laptop',
);

// Offline on the laptop: finish a lesson, close the tab while offline, reopen online.
await laptop.context.setOffline(true);
await finishLesson(laptop, 'alphabet-3');
// The app waits ~0.8 s after the last change before writing, so give it a moment.
await openSettings(laptop.page);
const offlineMsg = await waitFor(() => laptop.page.getByText(/Offline: progress is saved/).isVisible(), 5000);
check(offlineMsg, 'laptop shows the offline message after finishing a lesson offline');
await laptop.page.close();
await laptop.context.setOffline(false);
const reopened = await laptop.context.newPage();
await reopened.goto(APP);
await openSettings(reopened);
await reopened.getByText(/Synced at/).waitFor({ timeout: 15000 });
check(true, 'laptop reopened: still signed in, synced');
check(
  await waitFor(async () => (await lessonsOf(phone.page)).length === 3),
  'a lesson finished offline (tab closed before syncing) reached the phone after reopening',
);

// Sign out clears this device's progress, and signing in again brings it back.
await openSettings(phone.page);
await phone.page.getByRole('button', { name: 'Sign out' }).click();
await phone.page.getByRole('button', { name: 'Sign in with Google' }).waitFor();
check(await waitFor(async () => (await lessonsOf(phone.page)).length === 0), 'signing out clears the progress on the device');
check(await phone.page.getByTestId('sign-in-screen').isVisible(), 'after signing out, the sign-in screen shows again');
await phone.page.screenshot({ path: 'scripts/screenshots/sync-phone-signed-out.png' });
await reopened.screenshot({ path: 'scripts/screenshots/sync-laptop-synced.png' });
await signIn(phone);
check(await waitFor(async () => (await lessonsOf(phone.page)).length === 3), 'signing in again brings the progress back');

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

// A streak email's unsubscribe link: signed out, its key can turn the emails off and do nothing else.
const emailsUrl = (uid) => `${docUrl(uid)}/emails/streak`;
const write = (url, fields, token) =>
  fetch(`${url}?${Object.keys(fields).map((f) => `updateMask.fieldPaths=${f}`).join('&')}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ fields }),
  });
const KEY = 'k'.repeat(32);
const text = (stringValue) => ({ stringValue });
const made = await write(emailsUrl(alice.uid), { unsubscribeKey: text(KEY) }, alice.token);
check(made.status === 200, `rules: a user can write their own email settings (HTTP ${made.status})`);
for (const [what, url, fields, token] of [
  ['the wrong key', emailsUrl(alice.uid), { on: text('x'.repeat(32)) }],
  ['turning the emails on', emailsUrl(alice.uid), { on: { booleanValue: true } }],
  ['the right key with another change', emailsUrl(alice.uid), { on: text(KEY), other: text('x') }],
  ['a new key', emailsUrl(alice.uid), { on: text('x'.repeat(32)), unsubscribeKey: text('x'.repeat(32)) }],
  ['an account with no key', emailsUrl(bob.uid), { on: text(KEY) }],
  ['the right key on their progress', docUrl(alice.uid), { on: text(KEY) }],
  ['another user turning the emails on', emailsUrl(alice.uid), { on: { booleanValue: true } }, bob.token],
]) {
  const { status } = await write(url, fields, token);
  check(status === 403, `rules: unsubscribing is refused with ${what} (HTTP ${status})`);
}
const emailsRead = await fetch(emailsUrl(alice.uid));
check(emailsRead.status === 403, `rules: a signed-out request cannot read email settings (HTTP ${emailsRead.status})`);
const unsubscribed = await write(emailsUrl(alice.uid), { on: text(KEY) });
check(unsubscribed.status === 200, `rules: the right key unsubscribes, signed out (HTTP ${unsubscribed.status})`);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
