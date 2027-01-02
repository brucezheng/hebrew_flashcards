# Streak emails

When a learner's fire is down to embers, practicing that day is the last chance to keep their streak. That evening they get one email about it, unless they've already practiced.

**For now only the testers get email** (`STREAK_EMAIL_TESTERS`, below). Before anyone else can, the Firestore rules have to be deployed, or the Unsubscribe link won't work (see [Unsubscribing](#unsubscribing)).

## How it works

1. **The app saves when the reminder is due.** As it saves a finished lesson or round, it also writes `streakReminder: { day, at }` to `users/{uid}`: the day the fire will be down to embers if nothing more is finished, and 6 PM that day. Practicing again moves it later. If a device that was offline puts back an older one, the next device to sync corrects it. The learner's own device works it out, so nothing has to know their time zone. The rules are in [`src/engine/reminder.ts`](../src/engine/reminder.ts).
2. **A GitHub Actions job looks for reminders that are due**, every hour ([`streak-emails.yml`](../.github/workflows/streak-emails.yml), running [`scripts/streak-emails/`](../scripts/streak-emails)). It asks Firestore only for reminders from the last 5 hours, so it never reads every account. An older one was missed, and its day is nearly over.
3. **It checks again right before sending.** It works out the streak from the account's session log, with the app's own code. If they've practiced since, or turned the emails off, nothing is sent.
4. **It marks the reminder as sent, then sends it** with [Resend](https://resend.com). `streakReminderSent` in `users/{uid}` is the day it was for, so running the job twice can't send it twice. An email that fails isn't tried again: a missed reminder matters less than a repeated one.

A learner can write anything to their own document, so they could change when their own reminder is due. That only affects their own email.

Practice that hasn't synced (finished offline, say) isn't seen, so that learner can get a reminder they don't need.

The email itself is [`template.ts`](../scripts/streak-emails/template.ts). Its subject starts with the learner's first name, from their Google account, and works without one if the account has no name. Resend is only in [`resend.ts`](../scripts/streak-emails/resend.ts).

The email's Hebrew and its lamp are images in `public/images/email/`, since email apps can't load the app's Hebrew font and Gmail doesn't show SVG. The email loads them from the live app, so a new image has to be deployed before an email can show it, and one that's been sent shouldn't be renamed or deleted. To redraw them, run `node scripts/streak-emails/images.mjs`.

## Turning them off

A signed-in learner turns the emails on or off in Settings, with "Email me when my streak is about to go out". It's saved as `on`, true or false, in `users/{uid}/emails/streak`, for all their devices. The switch shows once the Firestore rules for that document are deployed, by hand: `npx firebase-tools deploy --only firestore:rules`. The email's Reminder settings link goes to `/settings`, which opens the app with Settings showing.

Someone who hasn't chosen gets the emails. To send them only to people who turn them on, set `STREAK_EMAILS_DEFAULT` to `false` in [`src/engine/reminder.ts`](../src/engine/reminder.ts).

### Unsubscribing

The email's Unsubscribe link works without signing in. It opens `/unsubscribe`, which asks first, since mail scanners open every link in an email, then turns the emails off.

There's no server behind it, so it needs no paid Firebase plan. The link carries a random key, which the job makes the first time it emails someone and saves as `unsubscribeKey` in `users/{uid}/emails/streak`. Only they and the job can read it. The page writes that key as `on` there, in place of true or false, which counts as off, and [`firestore.rules`](../firestore.rules) lets someone signed out make that one change and no other, only with the right key. They can turn the emails back on in Settings.

**The rules are deployed by hand**, once, after a change to them: `npx firebase-tools deploy --only firestore:rules`. Until then the page says the link isn't working.

The email also has a `List-Unsubscribe` header with the same link, so an inbox can show its own unsubscribe button. That opens the page too. Unsubscribing straight from the inbox in one click (`List-Unsubscribe-Post`) would need a server that takes a POST. Gmail [requires it](https://support.google.com/a/answer/81126) only from senders of more than 5,000 emails a day.

## Turning it on

In the GitHub repository, under **Settings → Secrets and variables → Actions**:

| Name | Kind | What it is |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_STREAK_EMAILS` | Secret | The JSON key of a service account with two roles: **Cloud Datastore User** and **Firebase Authentication Viewer** |
| `RESEND_API_KEY` | Secret | A Resend key with "Sending access" |
| `STREAK_EMAIL_TESTERS` | Secret | The addresses that may get email, separated by commas. With none, nobody does |
| `STREAK_EMAILS` | Variable | `on` to run the job. Without it, the job skips itself |

The sender is `Learn Biblical Hebrew <hello@updates.learnbiblicalhebrew.app>`, set as `STREAK_EMAIL_FROM` in both workflows, [`streak-emails.yml`](../.github/workflows/streak-emails.yml) and [`test-streak-email.yml`](../.github/workflows/test-streak-email.yml). The name before the `@` can be anything, but the address has to be at the exact domain verified in Resend, `updates.learnbiblicalhebrew.app`. The DMARC record for `learnbiblicalhebrew.app` tells mail providers to reject anything else, so an email from an address at `learnbiblicalhebrew.app` itself wouldn't arrive.

To stop the emails, delete `STREAK_EMAILS` or set it to anything else.

The repository's logs are public, so the job logs how many emails it sent and never to whom.

## Dry run

To see what the job would send, without sending anything or marking anything as sent: on GitHub, **Actions → Streak emails → Run workflow**, with "Only log what would be sent" ticked, as it is to begin with. It needs only `FIREBASE_SERVICE_ACCOUNT_STREAK_EMAILS` and `STREAK_EMAIL_TESTERS`, so it works before Resend is set up and before `STREAK_EMAILS` is `on`.

It logs a line for each email, with only the first letter of the address (`b***@*** about a fire that has burned for 12 days`), then how many more reminders, everyone's, come due in the next 4 days. The testers list applies to the emails, as it does for real. Unticked, Run workflow sends what's due right away, if `STREAK_EMAILS` is `on`.

## Good to know

- GitHub can start a scheduled job late, or skip an hour when it's busy. The 5 hours allow for that.
- GitHub turns off scheduled jobs in a public repository after 60 days with no commits. It emails first, and the job can be turned back on from the Actions tab.
- Resend's free plan sends at most 100 emails a day.

## Sending a test email

To see the email in a real inbox: on GitHub, **Actions → Test streak email → Run workflow**. Leave the address blank to send it to everyone in `STREAK_EMAIL_TESTERS`, or give one address, which doesn't have to be on that list. It sends the email in `template.ts` with a made-up streak, 12 days unless you change it. Give a name to see it in the subject, as learners do; the test doesn't look one up. It needs `RESEND_API_KEY`, and doesn't use Firebase. As the email isn't for an account, its Unsubscribe link opens the page but says it isn't working.

Tests come from their own address, with `+test` added to the sender's: `hello+test@updates.learnbiblicalhebrew.app`. Filter on it to keep them apart from real reminders. In Gmail, search for `from:hello+test@updates.learnbiblicalhebrew.app`.

To try a change to the email before it's merged, pick its branch under "Use workflow from". Its images come from the live app, so new ones show only once they're deployed. The address isn't logged.

From a terminal, with `RESEND_API_KEY`, `STREAK_EMAIL_FROM` and `APP_URL` set: `npm run streak-emails:test -- you@example.com`, or with no address and `STREAK_EMAIL_TESTERS` set.
