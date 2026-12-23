# Recorded Hebrew audio: Carmit is a placeholder

The Hebrew words in `public/audio/words/` are recorded with Carmit, the macOS Hebrew voice, by `npm run audio` (`scripts/say-audio.mjs`). They are a stopgap until a long-term voice is chosen.

## Why Carmit for now

- **It says a word the same way every time.** A generative voice tried first read Biblical Hebrew differently from run to run: it added syllables (*a-LAF a-LEF A-lef*), moved the stress, and dropped vowels (*dalt* for דָּלֶת). Carmit doesn't change between runs, and a word it misreads can be fixed once with a respelling (`SAY_AS` in the script).
- **It's free and runs on a Mac**, with no API key.

## Why it's temporary

Apple's macOS license covers its system voices. Older versions (for example the [macOS 10.12 license](https://www.apple.com/legal/sla/docs/macOS1012TouchID.pdf)) allow recordings of them only in personal, non-commercial projects and don't allow redistributing those recordings. We haven't checked the current wording. Until we do, treat these recordings as placeholders that may have to come out of the public app.

## Still to decide

The long-term voice, and whether it can be published under its terms. Options include:

- the current macOS license, if it turns out to allow this app's use;
- a cloud text-to-speech voice whose terms allow publishing the audio, such as Google Cloud or Microsoft Azure Hebrew voices (these need an API key);
- a person recording the words.

## Swapping it out

Everything Carmit made is in `public/audio/words/`, and its manifest entries all start with `words/`. To take it out, delete that folder and those entries from `public/audio/manifest.json`. The app then falls back to the browser's speech synthesis. To replace it, write the new files and manifest entries the same way. The app plays whatever the manifest names, so nothing else has to change. `src/audio/manifest.test.ts` checks that every file the manifest names is there.
