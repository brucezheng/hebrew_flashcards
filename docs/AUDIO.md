# Recorded Hebrew audio

The Hebrew words in `public/audio/words/` are recorded with Avri (`he-IL-AvriNeural`), one of Microsoft Azure's Hebrew text-to-speech voices, at 80% of its normal speed. `npm run audio` (`scripts/record-audio.mjs`) makes them.

## Why Avri

- **It says exactly the sounds it's given.** Each word goes to the voice in IPA (`SOUNDS` in the script), not as pointed Hebrew to work out. From vowel points alone it gets some biblical words wrong: it leaves out the vocal Sheva of בְּרֵאשִׁית `bereshit`, and stresses the end of חֹשֶׁךְ `ẖoshekh`.
- **A recording doesn't change.** Each word is recorded once and saved, so a learner hears the same thing every time.
- **80% speed**, because the voice's normal speed is quick for someone still learning the letters.

It replaced Carmit, the macOS Hebrew voice, a placeholder whose license may not allow publishing recordings of it.

## Azure's terms

- **Use the paid tier (S0), not the free one (F0).** Microsoft's [Product Terms](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/EAEAS) are reported to give the right to publish the audio only to paid-tier customers. We have this from answers on Microsoft's forum ([one example](https://learn.microsoft.com/answers/a/12933078)), not from reading the terms themselves.
- **Say that the voice is synthetic.** Microsoft's [code of conduct](https://learn.microsoft.com/en-us/legal/ai-code-of-conduct) asks for this. The app says so in Settings (`settings.recorded-voice` in `src/content/ui.md`). Keep that line as long as these recordings are in the app.

## Recording

You need ffmpeg and an Azure Speech resource. Put its key in `SPEECH_KEY`, and its region in `SPEECH_REGION` if it isn't `eastus`. Never commit the key.

```sh
SPEECH_KEY=… npm run audio     # record what is new or changed
npm run audio -- --list        # what is new, changed or recorded, and how each word is said
npm run audio -- --play dalet  # listen to one (leave the name out for all of them)
```

A new word needs a line in `SOUNDS` first; the script stops and names any word without one. To fix how a word is said, change its line and run the script again: only that word is recorded again. When its sounds are right but the voice still gets it wrong, give it something else to say in `GIVEN`, and pick by ear. It hums an ה that closes a syllable, whatever it's given, so in the words in `WHISPERED` the script turns that ה into breath.

Behind a proxy, add `NODE_USE_ENV_PROXY=1` so Node uses it.

## When each syllable starts

Playing a word in the `syllables` demo, Sight Reading Syllables or Full Sight Reading (or a missed word in Reading Practice) lights up each syllable as it's said, from the times in `src/data/syllableTimes.json`. After recording one of those words again, or adding one to a lesson, to `src/data/syllableReadingWords.json` or to a pointed word bank (`src/data/vowelWords.ts`, `src/data/exceptionWords.ts`, `src/data/creationWords.ts`, `src/data/psalmPhrases.ts`, `src/data/genesisPhrases.ts`), run:

```sh
uv run scripts/syllable-times.py
```

It lines each recording up with its sounds using a speech model that runs on your machine (a 320 MB download the first time, licensed for non-commercial use), since Azure doesn't send times with a recording. A word with no times still plays, without the steps.

## Whole verses

Each verse the reading practices read (The Creation Narrative, Psalms 1 and 2) is recorded whole too, so its verse page says it the way a verse is read aloud rather than word after word (the `verses` group in the script). A verse's sounds are its words' sounds from `SOUNDS`, so nothing needs adding for one; a word before a maqaf (עַל־פְּנֵי) is given without its stress, so the two run together, unless its stress is on an א or ע right after another consonant (זַרְעוֹ־בוֹ), since the voice then drops the stop between them. A verse added to `src/data/phrases.ts` or `src/data/psalmPhrases.ts` is recorded on the next run. So are the verse of the day's verses that no reading practice reads (`src/data/dayVerses.ts`), with each of their words on its own, and the vocab words and the verses that show them in use (`src/data/vocabWords.ts`), though the words in those verses need lines in `SOUNDS`, since no practice asks them. The verses only the Bible reader reads (`src/data/genesisPhrases.ts`) are recorded with each of their words too, in the `readerPassages` group. Then `uv run scripts/syllable-times.py` works out when each of its words starts (`src/data/verseTimes.json`), so each word and its English light up as it's said. A verse with no recording or no times plays its words one after another.

How each verse is read is in `scripts/verse-direction.mjs`, a phrase at a time: its speed, its pitch from start to end, how loud it is, and the pause after it, with a few words on what it's going for ("Slow, loud and firm: a command, then a long wait"). Phrases end where the cantillation marks (te'amim) divide the verse, and the rest follows what the verse says. The pitch stays close to the voice's own and comes down at the end of every phrase, since a high voice, or one that ends on a rise, sounds like a question; what matters most is said slower and louder instead. Only a verse that really asks something (Psalm 2:1) or asks partway through (Genesis 3:11) rises, at the end of the question (`asks`). A verse with no direction is read evenly, with a short pause at its main one, between its halves (`VERSE_PAUSE`).

Changing a phrase's numbers records its verse again on the next run; changing only the words that describe it doesn't. Azure takes these as hints rather than orders, so the script checks two things:

- **Pauses.** Avri stops for about 450 ms at a comma whatever it's asked, so the script sets each pause itself, by cutting or adding silence (`setPauses`). It stops with an error if the recording doesn't have as many pauses as the verse has phrases to part.
- **Pitch.** In some verses Avri ignores every pitch it's given. The script compares each verse with a flat reading, and if they're the same it moves all the pitches by a tenth of a semitone or so until it follows them (`synthesizeDirected`).

## Readings

A verse can be read aloud by a person instead. Genesis 1:3 is: it was read aloud, put through ElevenLabs' voice changer (its voice Roee), and the best of four takes was cut out and turned up to the same loudness as Avri's verses (-19.7 LUFS). Settings says so, next to the line about Avri.

Readings live in `public/audio/readings/`, with `sources.json` there saying which verse each one is and when each of its words starts. `npm run audio` never records a verse that has a reading, and points the manifest at the reading. `uv run scripts/syllable-times.py` copies a reading's word times into `src/data/verseTimes.json` rather than working them out, since they were checked by hand; the aligner can be off on a person's reading (it put אֱלֹהִים half a second early in one take). `src/audio/manifest.test.ts` checks that each reading is in the manifest with its times.

Any verse can have one, the verse of the day's included: it takes over from Avri's recording with nothing else to change. To add one: cut the take, match its loudness (`ffmpeg -af loudnorm=print_format=summary` measures it), save it as `public/audio/readings/<verse>.m4a`, and add it to `sources.json` with its word starts. Then run `npm run audio` (it needs no key when nothing else is new) and `uv run scripts/syllable-times.py`, or make the same two changes to `public/audio/manifest.json` and `src/data/verseTimes.json` by hand.

## Changing the voice

Set `VOICE` and `SPEED` in the script and run it again: every word counts as changed. The app plays whatever `public/audio/manifest.json` names, so nothing else has to change. A word with no recording falls back to the browser's speech synthesis. `src/audio/manifest.test.ts` checks that every file the manifest names is there.
