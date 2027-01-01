import { describe, expect, it } from 'vitest';
import { LATEST_MS, parseTesters, sendDueReminders } from './job.ts';
import type { Store } from './store.ts';
import type { Email } from './template.ts';

const KEY = 'k'.repeat(32);

/** Runs the job with these accounts due: uid → address, and the streak at risk (null once there's no need), and the name. */
async function run(due: Record<string, { email: string | null; streak: number | null; name?: string }>, { testers = 'a@example.com, B@example.com', failing = '', dryRun = false } = {}) {
  const claimed: string[] = [];
  const sent: { to: string; email: Email }[] = [];
  const lines: string[] = [];
  let asked: number[] = [];
  const store: Store = {
    due: async (from, to) => ((asked = asked.length ? asked : [from, to]), Object.keys(due)),
    recipient: async (uid) => (due[uid].email ? { email: due[uid].email, name: due[uid].name ?? null } : null),
    atRisk: async (uid) => due[uid].streak,
    claim: async (uid) => {
      claimed.push(uid);
      const days = due[uid].streak;
      return days === null ? null : { days, unsubscribeKey: KEY };
    },
  };
  const failed = await sendDueReminders({
    store,
    send: async (to, email) => {
      if (to === failing) throw new Error('Resend answered 500');
      sent.push({ to, email });
    },
    testers: parseTesters(testers),
    url: 'https://app.example',
    now: 1_000_000_000,
    dryRun,
    log: (l) => lines.push(l),
  });
  return { failed, claimed, sent, log: lines.join('\n'), asked };
}

describe('sendDueReminders', () => {
  it('emails the length of the streak at risk, with a way back to the app', async () => {
    const { sent, failed, asked } = await run({ a: { email: 'a@example.com', streak: 12 } });
    expect(asked).toEqual([1_000_000_000 - LATEST_MS, 1_000_000_000]);
    expect(failed).toBe(0);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('a@example.com');
    expect(sent[0].email.text).toContain('12 day');
    expect(sent[0].email.html).toContain('https://app.example');
    expect(sent[0].email.text).toContain('https://app.example');
    expect(sent[0].email.html).toContain('href="https://app.example/settings"');
    expect(sent[0].email.text).toContain(`Unsubscribe: https://app.example/unsubscribe?id=a&key=${KEY}`);
  });

  it('has their name in the subject, and never in the log', async () => {
    const { sent, log } = await run({ a: { email: 'a@example.com', streak: 3, name: 'Miriam Levi' }, b: { email: 'b@example.com', streak: 3 } });
    expect(sent.map((s) => s.email.subject)).toEqual(['Miriam, your Hebrew learning streak is about to end!', 'Your Hebrew learning streak is about to end!']);
    expect(log).not.toContain('Miriam');
  });

  it("doesn't email someone who has practiced since, or was already sent it", async () => {
    expect((await run({ a: { email: 'a@example.com', streak: null } })).sent).toEqual([]);
  });

  it("emails only the testers, and doesn't mark anyone else's as sent", async () => {
    const { sent, claimed } = await run({ x: { email: 'x@example.com', streak: 3 }, none: { email: null, streak: 3 }, b: { email: 'b@example.com', streak: 3 } });
    expect(sent.map((s) => s.to)).toEqual(['b@example.com']);
    expect(claimed).toEqual(['b']);
  });

  it('emails nobody with no testers set', async () => {
    for (const testers of ['', ' , ']) expect((await run({ a: { email: 'a@example.com', streak: 3 }, none: { email: '', streak: 3 } }, { testers })).sent).toEqual([]);
  });

  it('only logs what it would send in a dry run, with addresses masked', async () => {
    const { sent, claimed, log } = await run({ a: { email: 'a@example.com', streak: 12 }, b: { email: 'b@example.com', streak: null }, x: { email: 'x@example.com', streak: 3 } }, { dryRun: true });
    expect(sent).toEqual([]);
    expect(claimed).toEqual([]);
    expect(log).toContain('Would email a***@*** about a fire that has burned for 12 days.');
    expect(log).toContain('3 due: 1 would be sent, 1 not needed (practiced since, already sent, or turned off), 1 not on the testers list');
    expect(log).not.toContain('example.com');
  });

  it('carries on past one that fails, and never logs who', async () => {
    const { sent, failed, log } = await run({ a: { email: 'a@example.com', streak: 3 }, b: { email: 'b@example.com', streak: 3 } }, { failing: 'a@example.com' });
    expect(failed).toBe(1);
    expect(sent.map((s) => s.to)).toEqual(['b@example.com']);
    expect(log).toContain('Resend answered 500');
    expect(log).not.toContain('@');
  });
});
