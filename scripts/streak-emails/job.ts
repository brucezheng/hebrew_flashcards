// The hourly job: email everyone whose streak reminder has come due. See docs/STREAK_EMAILS.md.

import type { Send } from './resend.ts';
import type { Store } from './store.ts';
import { reminderEmail } from './template.ts';

/** The latest a reminder still goes out after it's due (6 PM), as the job can start late or miss an hour. By 11 PM the day is nearly over. */
export const LATEST_MS = 5 * 60 * 60 * 1000;

export interface JobOptions {
  store: Store;
  send: Send;
  /** The only addresses that get email, until learners can opt in and unsubscribe. */
  testers: ReadonlySet<string>;
  /** The app's address, for the email's button. */
  url: string;
  now: number;
  log: (line: string) => void;
}

/** STREAK_EMAIL_TESTERS: addresses separated by commas. */
export const parseTesters = (list: string | undefined): Set<string> =>
  new Set((list ?? '').split(',').map((a) => a.trim().toLowerCase()).filter(Boolean));

/**
 * Returns how many couldn't be sent. Each is marked as sent before it's sent,
 * so one that fails isn't tried again: a missed reminder matters less than the
 * same one twice. Logs only counts and errors, never who: the logs are public.
 */
export async function sendDueReminders({ store, send, testers, url, now, log }: JobOptions): Promise<number> {
  const due = await store.due(now - LATEST_MS, now);
  let sent = 0;
  let notTesters = 0;
  let notNeeded = 0;
  let failed = 0;
  for (const uid of due) {
    try {
      const email = await store.emailOf(uid);
      if (!email || !testers.has(email.toLowerCase())) {
        notTesters++;
        continue;
      }
      const days = await store.claim(uid, now);
      if (days === null) {
        notNeeded++;
        continue;
      }
      await send(email, reminderEmail({ days, url }));
      sent++;
    } catch (e) {
      failed++;
      log(`Couldn't send one: ${describe(e)}`);
    }
  }
  log(`${due.length} due: ${sent} sent, ${notNeeded} practiced since or already sent, ${notTesters} not on the testers list, ${failed} failed.`);
  return failed;
}

/** An error without its message when that could name someone: Firebase's can quote a path with the account's id. */
function describe(e: unknown): string {
  if (!(e instanceof Error)) return 'unknown error';
  if (e.name === 'TimeoutError') return 'Resend took too long to answer';
  const { code } = e as { code?: unknown };
  return code === undefined ? e.message : `Firebase error ${String(code)}`;
}
