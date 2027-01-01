# Cloud sync with Firebase

Sign in with Google on each device, and your progress (card schedules and settings) follows you between your laptop and your phone.

- **Offline first.** Progress is always saved in the browser first, so the app works offline and while signed out. Changes upload when you're back online, even if you closed the tab in the meantime.
- **Optional.** Without the Firebase settings described below, the app runs local-only: no sign-in screen and no sign-in button.
- **Sign-in screen.** With sync set up, a signed-out device shows only a fullscreen sign-in screen, at whatever address was opened. The address stays, so signing in shows the screen it names. There's no way to use the app without signing in.
- **Free.** The no-cost Spark plan is far more than one learner needs, and you don't need a credit card.

Setup takes about 15 minutes. You'll create a Firebase project, put four values in `.env.local`, and deploy with one command.

---

## 1. Create a Firebase project

1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Name it, e.g. `hebrew-flashcards`. Firebase shows the **project ID** under the name (e.g. `hebrew-flashcards-1a2b3`). Note it; you'll need it below.
4. Turn **Google Analytics off**; the app doesn't use it. Click **Create project**.

## 2. Register the web app and copy its config

1. On the project overview page, click the **Web** icon (`</>`), labelled "Add app".
2. Nickname: `hebrew-flashcards-web`. Leave "Also set up Firebase Hosting" unticked; the repo already contains the hosting config.
3. Click **Register app**. Firebase shows a `firebaseConfig` object like:

   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy…",
     authDomain: "hebrew-flashcards-1a2b3.firebaseapp.com",
     projectId: "hebrew-flashcards-1a2b3",
     storageBucket: "…",
     messagingSenderId: "…",
     appId: "1:1234567890:web:abc123…",
   };
   ```

   You need four of these: `apiKey`, `authDomain`, `projectId` and `appId`. Skip the "Add Firebase SDK" step, since the app already includes the SDK. You can find this config again later under ⚙️ **Project settings → General → Your apps**.

> The web `apiKey` is not a secret. It only identifies the project and ships inside the app's JavaScript. What protects your data is sign-in plus the security rules in step 6. It's still kept out of git, in `.env.local`, to keep the repo tidy.

## 3. Turn on Google sign-in

1. In the left menu: **Build → Authentication → Get started**.
2. On the **Sign-in method** tab, choose **Google**, switch it to **Enable**, and pick your email as the "support email". Click **Save**.
3. Open the **Settings** tab, then **Authorized domains**. `localhost`, `<project-id>.firebaseapp.com` and `<project-id>.web.app` should already be there. If you host the app anywhere else, add that domain here (see [Other hosts](#hosting-somewhere-else)).

## 4. Create the Firestore database

1. **Build → Firestore Database → Create database.**
2. If asked for an edition, choose **Standard**.
3. **Location:** pick one near you (e.g. `nam5` for the US or `eur3` for Europe). This can't be changed later.
4. **Start in production mode**, which denies all access until you deploy the rules in step 6. Click **Create**.

## 5. Configure the app and try it locally

From the project folder:

```sh
cp .env.example .env.local
```

Edit `.env.local` with the four values from step 2:

```sh
VITE_FIREBASE_API_KEY=AIzaSy…
VITE_FIREBASE_AUTH_DOMAIN=hebrew-flashcards-1a2b3.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=hebrew-flashcards-1a2b3
VITE_FIREBASE_APP_ID=1:1234567890:web:abc123…
```

Then link the repo to your project by creating `.firebaserc` (safe to commit):

```json
{ "projects": { "default": "hebrew-flashcards-1a2b3" } }
```

## 6. Deploy the security rules and the app

The Firebase CLI runs through `npx`, so there's nothing to install globally:

```sh
npx firebase-tools login                        # opens a browser once
npm run build                                   # reads .env.local
npx firebase-tools deploy --only firestore:rules,hosting
```

- `firestore:rules` uploads [`firestore.rules`](../firestore.rules), which lets each signed-in user read and write only their own document and session log (and lets the [streak emails'](STREAK_EMAILS.md#unsubscribing) unsubscribe link turn those off without signing in). Until this is deployed, sync fails with `permission-denied`.
- `hosting` uploads `dist/` and prints your URL, e.g. `https://hebrew-flashcards-1a2b3.web.app`.

You can test before deploying hosting: with the rules deployed, `npm run dev`, open <http://localhost:5173>, and click **Sign in with Google** on the sign-in screen. You should land on the home screen, and Settings (the gear in the top bar) should show "Synced at …".

To publish later changes, run `npm run build && npx firebase-tools deploy --only hosting`. If you change `firestore.rules`, deploy `firestore:rules` as well.

> Vite bakes the `VITE_FIREBASE_*` values into the build. Build on a machine that has `.env.local`, or in CI with those values set as environment variables.

## 7. Use it on your phone

1. Open the `https://<project-id>.web.app` URL on your phone.
2. Tap **Sign in with Google** (on the sign-in screen, or in Settings, under the gear in the top bar, if you skipped it) and use the same Google account as on your laptop.
3. Optional: **Share → Add to Home Screen** (iOS) or **⋮ → Add to Home screen** (Android) gives it an app icon.

Progress you made before signing in on a device is merged in, not thrown away.

---

## Optional: allow only your account

The default rules already keep each person's data private. Anyone with a Google account could still sign in and create their own (empty) document, though. To allow only your own account, edit [`firestore.rules`](../firestore.rules):

```
allow read, write: if request.auth != null
                   && request.auth.uid == uid
                   && request.auth.token.email == "you@gmail.com";
```

Then run `npx firebase-tools deploy --only firestore:rules`.

## Optional: develop against local emulators

You can work on sync without touching your real data. This needs Java 11+ for the Firestore emulator.

```sh
# terminal 1
npx firebase-tools emulators:start --project demo-hebrew --only auth,firestore

# terminal 2
VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_AUTH_DOMAIN=demo-hebrew.firebaseapp.com \
VITE_FIREBASE_PROJECT_ID=demo-hebrew VITE_FIREBASE_APP_ID=demo-app \
VITE_FIREBASE_EMULATORS=true npx vite --port 5180

# terminal 3: automated laptop + phone sync test
node scripts/sync-check.mjs http://localhost:5180
```

In emulator mode, "Sign in with Google" opens a fake account picker, and data disappears when the emulators stop. `demo-` project IDs need no Firebase login.

## Preview environments for pull requests

Each open pull request gets its own copy of the app on a Firebase Hosting [preview channel](https://firebase.google.com/docs/hosting/test-preview-deploy), built by [`.github/workflows/preview.yml`](../.github/workflows/preview.yml):

- **Deploy.** Opening a PR, or pushing to it, runs the tests, builds, and deploys to the channel `pr-<number>`. A bot comments the URL on the PR, e.g. `https://hebrew-flashcards-a49f6--pr-12-abc123.web.app`. The URL stays the same across pushes.
- **Cleanup.** Closing or merging the PR deletes the channel. A channel also expires 30 days after its last deploy, in case cleanup is missed. The site holds at most 50 preview channels; if a deploy fails with `channel quota reached`, list them with `npx firebase-tools hosting:channel:list` and delete the ones for closed PRs with `npx firebase-tools hosting:channel:delete pr-<number>`.
- **Forks.** PRs from forks don't get repository secrets, so they get no preview.
- **Same secrets as production.** The workflow uses the `VITE_FIREBASE_*` and `FIREBASE_SERVICE_ACCOUNT_HEBREW_FLASHCARDS_A49F6` secrets that `deploy.yml` already uses. Nothing new needs setting up.

> Previews use the **production** Firestore database. Signing in on a preview reads and writes your real progress, so be careful when trying a PR that changes sync. To try sync safely, use the [local emulators](#optional-develop-against-local-emulators).

If Google sign-in on a preview fails with `unauthorized-domain`, add that preview's domain under **Authentication → Settings → Authorized domains**. Wildcards aren't accepted, so each PR's domain has to be added separately. Everything except sign-in works without this.

To try a preview (or `npm run dev`) without signing in, use **Continue without signing in** on the sign-in screen. It appears after the 2-second splash, even if the sign-in check is still running, and lasts until the tab is closed. Signed out, progress stays in that browser. It only skips the screen: if the browser turns out to be signed in already, sync carries on as usual. It comes with the other dev tools (`VITE_DEV_TOOLS=true`), so production builds leave it out.

## Hosting somewhere else

Firebase Hosting is the easiest choice because its domains are already authorized for sign-in. To host elsewhere, for example GitHub Pages at `https://brucezheng.github.io/hebrew_flashcards/`:

1. Add the domain (`brucezheng.github.io`) under **Authentication → Settings → Authorized domains**.
2. Serve the app under that path by adding `base: '/hebrew_flashcards/'` to `vite.config.ts`.
3. Build with the `VITE_FIREBASE_*` values available, e.g. as GitHub Actions secrets passed as environment variables to `npm run build`.

Sign-in on iPhone is more fragile on other hosts (see below).

## Troubleshooting

| Symptom | Fix |
|---|---|
| No sign-in screen and no "Sign in with Google" button | The `VITE_FIREBASE_*` values weren't present at build or dev-server start. Check `.env.local`, then restart `npm run dev` or rebuild. |
| `Sign-in failed: unauthorized-domain` | Add the domain you're browsing on under Authentication → Settings → Authorized domains. |
| `Sync error: permission-denied` | The rules aren't deployed, or you changed them to allow only an email that doesn't match. Run `npx firebase-tools deploy --only firestore:rules`, then press **Retry**. |
| Stuck on "Connecting…" | The Firestore database hasn't been created (step 4), or the browser is offline. |
| "Offline: progress is saved…" stays on | Normal while offline. It syncs automatically when the connection returns. |
| Pop-up blocked | The app falls back to a full-page redirect. If that loops on iPhone Safari, set `VITE_FIREBASE_AUTH_DOMAIN=<project-id>.web.app` (your hosting domain), rebuild and redeploy. Then in Google Cloud Console → APIs & Services → Credentials, open the "Web client (auto created by Google Service)" OAuth client and add `https://<project-id>.web.app/__/auth/handler` to **Authorized redirect URIs**. |

## How sync works

- **Storage:** one Firestore document per user, `users/{uid}`:
  ```
  lessons: { "<lesson id>": { completedAt }, … }
  practice: { "<lesson id>": { rounds, missed, updatedAt, reading? }, … }
  onboarding: { version, at }
  settings: { speechRate, autoPlay }
  settingsUpdatedAt, updatedAt
  streakReminder: { day, at }, streakReminderSent
  ```
  The last line is for the [streak emails](STREAK_EMAILS.md). Whether someone gets them, and the key in their unsubscribe link, are in `users/{uid}/emails/streak`: `{ on, unsubscribeKey }`.
  Documents from before the flashcard decks were removed also have `progress`, each card's schedule, which the app no longer reads or writes.
- **Session log:** every finished lesson and round of practice is a session, kept in one document per month at `users/{uid}/sessions/{YYYY-MM}` (session id → `{ id, day, at, kind, lessonId, durationMs?, words? }`), about 150 bytes each. The streak is computed from it. Sessions are only ever added, so two devices' logs merge by putting both together, and the rules refuse any write that changes or removes one. If the session rules aren't deployed, the rest still syncs and the streak counts this device's sessions only (the console says `Session log not synced`).
- **Merging:** a lesson finished on either device counts as finished. Each practice record and the settings carry an `updatedAt` timestamp, and the newer side wins, judged by each device's clock. The higher onboarding version wins.
- **Writing:** after each change (batched over about a second, and again when the tab is hidden), the app writes only what Firestore doesn't already have, or has older. Anything unsent stays in localStorage and goes up on the next connection.
- **Signing out** clears the device's progress and shows the sign-in screen again, so another account starts from its own. Signing in again brings the progress back. Anything that hadn't synced is kept on the device for that account until then.
- **Code:** merge rules are in [`src/engine/sync.ts`](../src/engine/sync.ts) (unit-tested in `sync.test.ts`). Firebase wiring is in [`src/cloud/cloud.ts`](../src/cloud/cloud.ts).
