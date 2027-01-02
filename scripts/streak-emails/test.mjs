// Sends the streak reminder email, as it is in template.ts, to one address with
// a made-up streak, to see it in a real inbox. Reads nothing from Firebase.
// With no address, it goes to everyone in STREAK_EMAIL_TESTERS.
//
//   npm run streak-emails:test                           → the testers, a 12 day streak
//   npm run streak-emails:test -- you@example.com        → a 12 day streak
//   npm run streak-emails:test -- you@example.com 1      → a 1 day streak
//   npm run streak-emails:test -- you@example.com 12 Miriam   → with a name in the subject
//
// .github/workflows/test-streak-email.yml runs it with no arguments, and the
// address is read from GitHub's own file about the run: an address passed as an
// argument or a variable would show in the logs, which are public.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const load = async (file) => (await runnerImport(fileURLToPath(new URL(file, import.meta.url)), { root: ROOT, configFile: false, logLevel: 'error' })).module;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const needed = (name) => process.env[name] || fail(`${name} isn't set. See docs/STREAK_EMAILS.md.`);

const inputs = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs : undefined;
const to = (process.argv[2] ?? inputs?.to ?? '').trim();
const days = Number(process.argv[3] ?? inputs?.days ?? 12);
const name = process.argv[4] ?? inputs?.name;
if (to && !/^[^\s@,<>]+@[^\s@,<>]+$/.test(to)) fail('Give one email address to send to, or none to send to the testers.');
if (!Number.isInteger(days) || days < 1) fail('The streak is a whole number of days, 1 or more.');

const { reminderEmail, settingsLink } = await load('./template.ts');
const { resendSender } = await load('./resend.ts');
const addresses = to ? [to] : [...new Set(needed('STREAK_EMAIL_TESTERS').split(',').map((a) => a.trim().toLowerCase()).filter(Boolean))];
if (addresses.length === 0) fail('STREAK_EMAIL_TESTERS has no addresses in it.');
// From its own address, hello+test@… for hello@…, so an inbox can tell tests from real reminders. The domain stays the verified one.
const from = needed('STREAK_EMAIL_FROM').replace(/@(?=[^@]*$)/, '+test@');
const send = resendSender(needed('RESEND_API_KEY'), from);
const url = needed('APP_URL');
// It isn't for an account, so its Unsubscribe link opens the page but has nothing to unsubscribe.
const unsubscribe = new URL('/unsubscribe', url).href;
const email = reminderEmail({ days, name, url, unsubscribe, settings: settingsLink(url) });
let failed = 0;
// One email each, so testers don't see each other's addresses, and one that fails doesn't stop the rest.
for (const address of addresses) {
  await send(address, email).catch((e) => {
    failed++;
    console.error(`Couldn't send one: ${e.message}`);
  });
}
console.log(`Sent ${addresses.length - failed} of ${addresses.length} to ${to ? 'the address given' : 'the testers'}, with a ${days} day streak.`);
if (failed > 0) process.exitCode = 1;
