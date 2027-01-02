// The streak reminder email: that the streak is about to end, two words of Hebrew
// about the altar's fire, which "shall not go out", and the learner's own fire,
// down to embers.
//
// Email apps read far less HTML than browsers do, so this keeps to what they all
// show: tables, styles on each element, and PNG images (drawn by images.mjs).

export interface ReminderDetails {
  /** How many days the fire that goes out tonight has burned; can be 1. */
  days: number;
  /** The learner's name as their account has it, if it has one. The subject uses the first name. */
  name?: string | null;
  /** The app's address: where the button goes, and where the images are. */
  url: string;
  /** Where the footer's links go. Each shows only when it's given. */
  unsubscribe?: string;
  settings?: string;
}

/** Where the app's settings open by themselves (openSettingsLink in src/router/router.tsx). */
export const settingsLink = (url: string) => new URL('/settings', url).href;

export interface Email {
  subject: string;
  html: string;
  text: string;
  /** Extra email headers. */
  headers?: Record<string, string>;
}

/** The images are drawn on this color too (images.mjs). */
const BACKGROUND = '#17120f';
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

const subjectFor = (name?: string | null) => {
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${first}, your Hebrew learning streak is about to end!` : 'Your Hebrew learning streak is about to end!';
};
/** What inboxes show after the subject. */
const PREVIEW = 'Do a lesson or practice tonight to keep your fire going.';
const HEADER = 'Your streak is about to end!';
const HEBREW = 'לֹא תִכְבֶּה';
const TRANSLIT = 'lo tikhbe';
const TRANSLATION = '“it shall not go out”';
// 6:5 in Hebrew Bibles. The next verse says it again, but without the dagesh.
const SOURCE = 'Leviticus 6:12';
const BUTTON = 'Keep your fire going';
const WHY = 'Learn Biblical Hebrew sends this when your streak is about to end.';

export function reminderEmail({ days, name, url, unsubscribe, settings }: ReminderDetails): Email {
  const image = (file: string) => new URL(`/images/email/${file}`, url).href;
  const burned = `Your fire has burned for ${days} ${days === 1 ? 'day' : 'days'}.`;
  const tonight = 'Tonight it will extinguish unless you do a lesson or practice.';
  const links = [
    { label: 'Unsubscribe', href: unsubscribe },
    { label: 'Reminder settings', href: settings },
  ].filter((l): l is { label: string; href: string } => !!l.href);

  /** One centered row of the email, with space above it. */
  const row = (above: number, style: string, content: string) => `
          <tr>
            <td align="center" style="padding: ${above}px 0 0; font-family: ${FONT}; ${style}">${content}</td>
          </tr>`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${HEADER}</title>
  </head>
  <body style="margin: 0; padding: 0; background: ${BACKGROUND};">
    <div style="display: none; max-height: 0; overflow: hidden;">${PREVIEW}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BACKGROUND}" style="background: ${BACKGROUND};">
      <tr>
        <td align="center" style="padding: 28px 24px 36px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 520px;">${[
            row(0, 'font-size: 16px; line-height: 24px; font-weight: 600; color: #cfc3b4;', `<span lang="he" dir="rtl" style="font-family: 'Noto Serif Hebrew', 'Times New Roman', serif; font-size: 19px; font-weight: 400; color: #e3a47e;">עִבְרִית</span>&nbsp; Learn Biblical Hebrew`),
            row(32, 'color: #ffffff;', `<h1 style="margin: 0; font-size: 38px; line-height: 44px; font-weight: 700;">${HEADER}</h1>`),
            row(22, 'font-size: 40px; line-height: 1.3; color: #ffd9a8;', `<div lang="he" dir="rtl"><img src="${image('lo-tikhbe.png')}" width="220" height="81" alt="${HEBREW}" style="display: block; width: 100%; max-width: 220px; height: auto; margin: 0 auto; border: 0;"></div>`),
            row(4, 'font-size: 18px; line-height: 26px; color: #f1e9de;', `<span style="font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 16px; color: #e3a47e;">${TRANSLIT}</span>&nbsp; ${TRANSLATION}`),
            row(4, 'font-size: 14px; line-height: 21px; color: #b3a698;', SOURCE),
            row(8, 'font-size: 14px; line-height: 21px; color: #b3a698;', `<img src="${image('lamp-embers.png')}" width="270" height="248" alt="An oil lamp, down to its embers" style="display: block; width: 100%; max-width: 270px; height: auto; margin: 0 auto; border: 0;">`),
            row(10, 'font-size: 18px; line-height: 27px; color: #f1e9de;', `<div style="max-width: 400px;"><strong>${burned}</strong><br>${tonight}</div>`),
            row(24, '', `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#f47a35" style="border-radius: 8px;"><a href="${url}" style="display: block; padding: 14px 56px; font-family: ${FONT}; font-size: 17px; line-height: 24px; font-weight: 700; color: #1c110a; text-decoration: none;">${BUTTON}</a></td></tr></table>`),
            row(44, 'font-size: 13px; line-height: 21px; color: #b3a698;', [WHY, links.map((l) => `<a href="${l.href.replaceAll('&', '&amp;')}" style="color: #cfc3b4;">${l.label}</a>`).join(' &nbsp;·&nbsp; ')].filter(Boolean).join('<br>')),
          ].join('')}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  const text = [HEADER, `${HEBREW}\n${TRANSLIT} ${TRANSLATION}\n${SOURCE}`, `${burned}\n${tonight}`, `${BUTTON}: ${url}`, [WHY, ...links.map((l) => `${l.label}: ${l.href}`)].join('\n')].join('\n\n') + '\n';
  // Lets an inbox show its own unsubscribe button, which opens the same page.
  const headers = unsubscribe ? { 'List-Unsubscribe': `<${unsubscribe}>` } : undefined;
  return { subject: subjectFor(name), html, text, ...(headers && { headers }) };
}
