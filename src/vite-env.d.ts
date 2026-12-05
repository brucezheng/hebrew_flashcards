/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** 'true' = use the local Firebase Emulator Suite instead of the real project. */
  readonly VITE_FIREBASE_EMULATORS?: string;
  /** 'true' = show the dev controls (Unlock all lessons) in a built app; set for the PR previews. */
  readonly VITE_DEV_TOOLS?: string;
}
