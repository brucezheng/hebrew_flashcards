// Sends the streak reminder email, as it is in template.ts, to one address with
// a made-up streak, to see it in a real inbox. Reads nothing from Firebase.
//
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
if (!/^[^\s@,<>]+@[^\s@,<>]+$/.test(to)) fail('Give one email address to send to.');
if (!Number.isInteger(days) || days < 1) fail('The streak is a whole number of days, 1 or more.');

const { reminderEmail } = await load('./template.ts');
const { resendSender } = await load('./resend.ts');
const send = resendSender(needed('RESEND_API_KEY'), needed('STREAK_EMAIL_FROM'));
await send(to, reminderEmail({ days, name, url: needed('APP_URL') })).catch((e) => fail(`Couldn't send it: ${e.message}`));
console.log(`Sent, with a ${days} day streak.`);
