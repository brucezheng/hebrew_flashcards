// The streak reminder email. A plain placeholder until its design is chosen.

export interface ReminderDetails {
  /** The length of the streak that goes out tonight; can be 1. */
  days: number;
  /** Where the email's button goes. */
  url: string;
}

export interface Email {
  subject: string;
  html: string;
  text: string;
}

export function reminderEmail({ days, url }: ReminderDetails): Email {
  const subject = `Your ${days} day streak is down to embers`;
  const body = 'Your fire is down to embers. Any lesson or round of practice today keeps it going.';
  return {
    subject,
    text: `${body}\n\n${url}\n`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin: 0; padding: 32px 16px; font-family: sans-serif; font-size: 16px; line-height: 1.5;">
    <h1 style="font-size: 22px;">${subject}</h1>
    <p>${body}</p>
    <p><a href="${url}">Practice now</a></p>
  </body>
</html>
`,
  };
}
