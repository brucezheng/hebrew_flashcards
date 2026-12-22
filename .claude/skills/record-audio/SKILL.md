---
name: record-audio
description: Record the app's Hebrew words with the macOS voice Carmit (npm run audio), listen to them, and fix misread words. Use on a Mac when asked to record, re-record or check the Hebrew audio.
---

# Record Hebrew audio with Carmit

This runs on a Mac only: it needs `say`, `afconvert` and `afplay`, and a Carmit voice
(System Settings → Accessibility → Spoken Content → System voice → Manage Voices;
Enhanced or Premium sounds best). How it works is in the header of
`scripts/say-audio.mjs`.

1. `npm run audio -- --list` shows each word, its file, and whether it is new or changed.
2. `npm run audio` records what is new or changed. With nothing changed it records nothing.
3. Ask the person to listen: `npm run audio -- --play` plays each word in turn and prints it,
   or `npm run audio -- --play dalet` for one. You can't hear them yourself, so don't
   say a recording sounds right.
4. For each word they say is misread, add the pointed word to `SAY_AS` in the script with a
   spelling Carmit reads right (unpointed, respelled, or with `[[slnc 100]]` pauses), run
   `npm run audio` again (only that word is recorded again), and have them listen again.
5. `npm test` checks that every file the manifest names is there.

Commit `public/audio/words/` together with `public/audio/manifest.json`, so the manifest
never names a file that isn't committed. Don't commit recordings until the person has
said the voice's license allows it for this app: Apple's macOS license has limited
system-voice output to personal, non-commercial use.
