// The hourly job: email everyone whose streak reminder has come due. See docs/STREAK_EMAILS.md.

import { unsubscribeUrl } from '../../src/engine/reminder.ts';
import type { Send } from './resend.ts';
import type { Store } from './store.ts';
import { reminderEmail, settingsLink } from './template.ts';

/** The latest a reminder still goes out after it's due (6 PM), as the job can start late or miss an hour. By 11 PM the day is nearly over. */
export const LATEST_MS = 5 * 60 * 60 * 1000;

/** How far ahead a dry run counts: the hottest fire is down to embers 3 days on, and its reminder is that evening. */
const AHEAD_DAYS = 4;

export interface JobOptions {
  store: Store;
  send: Send;
  /** The only addresses that get email, until it's opened up to everyone. */
  testers: ReadonlySet<string>;
  /** The app's address, for the email's button. */
  url: string;
  now: number;
  /** Only log what would be sent: send nothing, and mark nothing as sent. */
  dryRun?: boolean;
  log: (line: string) => void;
}

/** STREAK_EMAIL_TESTERS: addresses separated by commas. */
export const parseTesters = (list: string | undefined): Set<string> =>
  new Set((list ?? '').split(',').map((a) => a.trim().toLowerCase()).filter(Boolean));

/**
 * Returns how many couldn't be sent. Each is marked as sent before it's sent,
 * so one that fails isn't tried again: a missed reminder matters less than the
 * same one twice. Logs only counts and errors, never who (a dry run gives each
 * address's first letter): the logs are public.
 */
export async function sendDueReminders({ store, send, testers, url, now, dryRun = false, log }: JobOptions): Promise<number> {
  const due = await store.due(now - LATEST_MS, now);
  let sent = 0;
  let notTesters = 0;
  let notNeeded = 0;
  let failed = 0;
  for (const uid of due) {
    try {
      const to = await store.recipient(uid);
      if (!to || !testers.has(to.email.toLowerCase())) {
        notTesters++;
        continue;
      }
      if (dryRun) {
        const days = await store.atRisk(uid, now);
        if (days === null) {
          notNeeded++;
          continue;
        }
        log(`Would email ${masked(to.email)} about a fire that has burned for ${days} ${days === 1 ? 'day' : 'days'}.`);
      } else {
        const claimed = await store.claim(uid, now);
        if (claimed === null) {
          notNeeded++;
          continue;
        }
        const unsubscribe = unsubscribeUrl(url, { uid, key: claimed.unsubscribeKey });
        await send(to.email, reminderEmail({ days: claimed.days, name: to.name, url, unsubscribe, settings: settingsLink(url) }));
      }
      sent++;
    } catch (e) {
      failed++;
      log(`Couldn't send one: ${describe(e)}`);
    }
  }
  log(`${due.length} due: ${sent} ${dryRun ? 'would be sent' : 'sent'}, ${notNeeded} not needed (practiced since, already sent, or turned off), ${notTesters} not on the testers list, ${failed} failed.`);
  // Everyone's, not only testers'. Most hours nothing is due, so this shows whether reminders are being saved at all.
  if (dryRun) log(`${(await store.due(now, now + AHEAD_DAYS * 24 * 60 * 60 * 1000)).length} more come due in the next ${AHEAD_DAYS} days, if they don't practice first.`);
  return failed;
}

/** Enough of an address for the person whose it is to know it. */
const masked = (email: string) => `${email[0]}***@***`;

/** An error without its message when that could name someone: Firebase's can quote a path with the account's id. */
function describe(e: unknown): string {
  if (!(e instanceof Error)) return 'unknown error';
  if (e.name === 'TimeoutError') return 'Resend took too long to answer';
  const { code } = e as { code?: unknown };
  return code === undefined ? e.message : `Firebase error ${String(code)}`;
}
