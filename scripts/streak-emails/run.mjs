// Sends the streak reminders that are due. Run every hour by
// .github/workflows/streak-emails.yml; what it needs set is in docs/STREAK_EMAILS.md.
//
//   npm run streak-emails
//   npm run streak-emails -- --dry-run   → only logs what would be sent

import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { runnerImport } from 'vite';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
/** Vite runs the TypeScript, as it's shared with the app. */
const load = async (file) => (await runnerImport(fileURLToPath(new URL(file, import.meta.url)), { root: ROOT, configFile: false, logLevel: 'error' })).module;

const needed = (name) => {
  const value = process.env[name];
  if (!value) {
    console.error(`${name} isn't set. See docs/STREAK_EMAILS.md.`);
    process.exit(1);
  }
  return value;
};

// Anything else (a misspelled --dry-run, say) would send for real.
const args = process.argv.slice(2);
// npm keeps the flag for itself when the -- before it is left out, and says so here.
const dryRun = args.includes('--dry-run') || process.env.npm_config_dry_run === 'true';
if (args.some((a) => a !== '--dry-run')) {
  console.error(`Unknown option in: ${args.join(' ')}`);
  process.exit(1);
}

const { parseTesters, sendDueReminders } = await load('./job.ts');
const { firebaseStore } = await load('./store.ts');
const { resendSender } = await load('./resend.ts');

// With the emulators there's no key, only a project.
const emulated = process.env.FIRESTORE_EMULATOR_HOST;
initializeApp(emulated ? { projectId: 'demo-hebrew' } : { credential: cert(JSON.parse(needed('FIREBASE_SERVICE_ACCOUNT'))) });

const failed = await sendDueReminders({
  store: firebaseStore(getFirestore(), getAuth()),
  // A dry run works before Resend is set up.
  send: dryRun ? async () => {} : resendSender(needed('RESEND_API_KEY'), needed('STREAK_EMAIL_FROM')),
  testers: parseTesters(process.env.STREAK_EMAIL_TESTERS),
  url: needed('APP_URL'),
  now: Date.now(),
  dryRun,
  log: console.log,
});
// A failed run is what tells us: GitHub emails about it.
if (failed > 0) process.exitCode = 1;
