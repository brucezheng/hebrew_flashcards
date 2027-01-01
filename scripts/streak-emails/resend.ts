// Sends one email with Resend (https://resend.com/docs/api-reference/emails/send-email).
// The only file that knows about Resend, so another provider would only replace this one.

import type { Email } from './template.ts';

export type Send = (to: string, email: Email) => Promise<void>;

export function resendSender(apiKey: string, from: string): Send {
  return async (to, email) => {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, ...email }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return;
    // Resend's message can quote the address, and the logs are public, so only its error's name is given.
    const { name } = (await res.json().catch(() => ({}))) as { name?: unknown };
    throw new Error(`Resend answered ${res.status}${typeof name === 'string' ? ` ${name}` : ''}`);
  };
}
