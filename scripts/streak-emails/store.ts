// What the streak reminder job reads and writes in Firebase, with admin access.

import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { parseReminder, streakAtRisk } from '../../src/engine/reminder.ts';
import { dayCounts, isMonth, parseSessions, type SessionLog } from '../../src/engine/sessions.ts';

export interface Store {
  /** Accounts whose reminder came due after `from`, up to `to` (epoch ms). */
  due(from: number, to: number): Promise<string[]>;
  /** The account's email address, if it has one. */
  emailOf(uid: string): Promise<string | null>;
  /**
   * Look again at whether the account still needs its reminder, right before
   * it's sent, and mark it as sent if so. Returns how many days their fire has
   * burned; null if they've practiced since, or it was already sent, or it's
   * no longer due by `now`.
   */
  claim(uid: string, now: number): Promise<number | null>;
}

export function firebaseStore(db: Firestore, auth: Auth): Store {
  const users = db.collection('users');
  return {
    async due(from, to) {
      const found = await users.where('streakReminder.at', '>', from).where('streakReminder.at', '<=', to).select().get();
      return found.docs.map((d) => d.id);
    },
    async emailOf(uid) {
      try {
        const user = await auth.getUser(uid);
        return user.disabled ? null : (user.email ?? null);
      } catch (e) {
        // The account was deleted, and its document left behind.
        if ((e as { code?: string }).code === 'auth/user-not-found') return null;
        throw e;
      }
    },
    claim(uid, now) {
      const ref = users.doc(uid);
      // A transaction, so two runs at once can't both send it.
      return db.runTransaction(async (t) => {
        const [user, months] = await Promise.all([t.get(ref), t.get(ref.collection('sessions'))]);
        const reminder = parseReminder(user.get('streakReminder'));
        // By day, not time: someone who has travelled can have a new time for a day already sent.
        if (!reminder || user.get('streakReminderSent') === reminder.day) return null;
        // They practiced after the job looked up who was due, which moved it to a later day.
        if (reminder.at > now) return null;
        const log: SessionLog = {};
        for (const month of months.docs) if (isMonth(month.id)) Object.assign(log, parseSessions(month.data()));
        const streak = streakAtRisk(dayCounts(log), reminder.day);
        if (streak !== null) t.update(ref, { streakReminderSent: reminder.day });
        return streak;
      });
    },
  };
}
