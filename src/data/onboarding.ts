// Onboarding: what a learner goes through the first time they open the app.
//
//   1. The sign-in screen (if cloud sync is set up and they're signed out),
//      even if they chose "Continue without signing in" before.
//   2. Then straight into `lessonId`.
//
// It counts as done once that lesson opens, and the version they went through is
// saved and synced. Raise `version` after changing onboarding, and everyone goes
// through it again.

export const ONBOARDING = {
  version: 1,
  lessonId: 'welcome',
} as const;
