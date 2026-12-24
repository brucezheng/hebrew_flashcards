---
name: record-audio
description: Record the app's Hebrew words with the Azure voice Avri (npm run audio), have someone listen, and fix misread words. Use when asked to record, re-record or check the Hebrew audio, or after adding a word with a play button.
---

# Record Hebrew audio with Avri

This needs ffmpeg and an Azure Speech key in `SPEECH_KEY` (or a network that adds the
key to requests; there, and behind any proxy, set `NODE_USE_ENV_PROXY=1`). Never print
or commit the key, or ask for it in chat. How it works is in the header of
`scripts/record-audio.mjs`, and why this voice in `docs/AUDIO.md`.

1. `npm run audio -- --list` shows each word, its file, how it is said, and whether it is
   new, changed or has no sounds yet.
2. For a word with no sounds, add it to `SOUNDS` in the script, in IPA. Follow the
   word's `translit` in the app: Modern Hebrew sounds, a vocal Sheva as e, a silent one left out.
3. `npm run audio` records what is new or changed. With nothing changed it records nothing.
4. Ask the person to listen: `npm run audio -- --play` plays each word in turn and prints it,
   or `npm run audio -- --play dalet` for one. You can't hear them yourself, so don't
   say a recording sounds right.
5. For each word they say is misread, change its line in `SOUNDS`, run `npm run audio`
   again (only that word is recorded again), and have them listen again.
6. If a recorded word is one a lesson shows with `demo:syllables?word=`, or one in
   `src/data/syllableReadingWords.json` (Sight Reading Syllables), run
   `uv run scripts/syllable-times.py`, so its syllables light up in time with the new recording.
7. `npm test` checks that every file the manifest names is there.

Commit `public/audio/words/` together with `public/audio/manifest.json` (and
`src/data/syllableTimes.json`, if it changed), so the manifest
never names a file that isn't committed.
