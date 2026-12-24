// Onboarding: what a learner goes through the first time they open the app.
//
//   1. The sign-in screen (if cloud sync is set up and they're signed out),
//      even if they chose "Continue without signing in" before.
//   2. Then straight into `lessonId`, if the app was opened at Home. Opened at
//      any other address (a link to a lesson, say), that screen shows instead,
//      since it's what was asked for, and onboarding counts as done all the same.
//
// It counts as done once that lesson (or the linked screen) opens, and the
// version is saved and synced. Raise `version` after changing onboarding, and
// everyone goes through it again, except those who next open the app at an
// address other than Home.

export const ONBOARDING = {
  version: 1,
  lessonId: 'welcome',
} as const;
