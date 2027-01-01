// What the streak reminder job reads and writes in Firebase, with admin access.

import type { Auth } from 'firebase-admin/auth';
import type { DocumentReference, Firestore, Transaction } from 'firebase-admin/firestore';
import { parseReminder, streakAtRisk, wantsStreakEmails } from '../../src/engine/reminder.ts';
import { dayCounts, isMonth, parseSessions, type SessionLog } from '../../src/engine/sessions.ts';

export interface Store {
  /** Accounts whose reminder came due after `from`, up to `to` (epoch ms). */
  due(from: number, to: number): Promise<string[]>;
  /** The account's email address and name, or null if it has no address. */
  recipient(uid: string): Promise<{ email: string; name: string | null } | null>;
  /** How many days their fire has burned, or null if they don't need the reminder: what claim returns, with nothing marked as sent. */
  atRisk(uid: string, now: number): Promise<number | null>;
  /**
   * Look again at whether the account still needs its reminder, right before
   * it's sent, and mark it as sent if so. Returns how many days their fire has
   * burned; null if they've practiced since, it was already sent, they've
   * turned the emails off, or it's no longer due by `now`.
   */
  claim(uid: string, now: number): Promise<number | null>;
}

export function firebaseStore(db: Firestore, auth: Auth): Store {
  const users = db.collection('users');
  /** Reads what a reminder depends on, and returns the day it's for and the streak at risk; null if there's nothing to send. */
  const check = async (t: Transaction, ref: DocumentReference, now: number): Promise<{ day: string; streak: number } | null> => {
    const [user, emails, months] = await Promise.all([t.get(ref), t.get(ref.collection('emails').doc('streak')), t.get(ref.collection('sessions'))]);
    if (!wantsStreakEmails(emails.get('on'))) return null;
    const reminder = parseReminder(user.get('streakReminder'));
    // By day, not time: someone who has travelled can have a new time for a day already sent.
    if (!reminder || user.get('streakReminderSent') === reminder.day) return null;
    // They practiced after the job looked up who was due, which moved it to a later day.
    if (reminder.at > now) return null;
    const log: SessionLog = {};
    for (const month of months.docs) if (isMonth(month.id)) Object.assign(log, parseSessions(month.data()));
    const streak = streakAtRisk(dayCounts(log), reminder.day);
    return streak === null ? null : { day: reminder.day, streak };
  };
  return {
    async due(from, to) {
      const found = await users.where('streakReminder.at', '>', from).where('streakReminder.at', '<=', to).select().get();
      return found.docs.map((d) => d.id);
    },
    async recipient(uid) {
      try {
        const user = await auth.getUser(uid);
        return user.disabled || !user.email ? null : { email: user.email, name: user.displayName ?? null };
      } catch (e) {
        // The account was deleted, and its document left behind.
        if ((e as { code?: string }).code === 'auth/user-not-found') return null;
        throw e;
      }
    },
    atRisk: (uid, now) => db.runTransaction(async (t) => (await check(t, users.doc(uid), now))?.streak ?? null, { readOnly: true }),
    claim(uid, now) {
      const ref = users.doc(uid);
      // A transaction, so two runs at once can't both send it.
      return db.runTransaction(async (t) => {
        const found = await check(t, ref, now);
        if (found) t.update(ref, { streakReminderSent: found.day });
        return found?.streak ?? null;
      });
    },
  };
}
