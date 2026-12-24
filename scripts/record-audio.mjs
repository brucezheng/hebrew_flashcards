// Record Hebrew words with Avri, one of Microsoft Azure's Hebrew voices, so the app
// plays the same recording every time instead of whatever the browser's speech
// synthesis makes of it. Why Avri, and the terms it comes with: see docs/AUDIO.md.
//
//   npm run audio                  → records every word that is new or changed
//   npm run audio -- <word>…       → records just these again (pointed Hebrew, or a name: dalet)
//   npm run audio -- --all         → records every word again
//   npm run audio -- --play        → plays each word's recording, to listen through them
//   npm run audio -- --list        → lists the words and what is out of date
//
// Recording needs ffmpeg, and an Azure Speech resource on the paid tier (S0). Put its
// key in SPEECH_KEY, and its region in SPEECH_REGION if it isn't eastus. With no
// SPEECH_KEY, requests are sent without one, for a machine whose network adds it.
//
// The recordings go in public/audio/words/ as .m4a (AAC, which every browser
// plays), and public/audio/manifest.json maps each pointed word to its file, so the
// speaker plays it instead of speech synthesis. public/audio/words/sources.json
// keeps what each file was recorded from (the text, sounds, voice and speed); a word
// is recorded again only when one of those changes, so running this again with
// nothing changed does nothing. Files for words no longer in WORDS are deleted,
// with their manifest entries. Other manifest entries are left alone.
//
// Which words: WORDS below, from the app's own data and lesson copy, so a renamed
// letter or a new example word is picked up on the next run: every letter's name,
// every vowel mark's name and example word, the example words in lessons that
// have a play button, and Sight Reading Syllables' words. Add a group there to record more.
//
// How each word sounds: SOUNDS below, in IPA. The voice is given the exact sounds
// rather than left to read the vowel points, which it gets wrong for some biblical
// words (it leaves out vocal Shevas and moves the stress). A new word needs a line
// there before it can be recorded.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const AUDIO = join(ROOT, 'public/audio');
const DIR = 'words';
const OUT = join(AUDIO, DIR);
const MANIFEST = join(AUDIO, 'manifest.json');
const SOURCES = join(OUT, 'sources.json');

const VOICE = 'he-IL-AvriNeural';
/** How fast the voice speaks, against its own normal speed: 80%, since 100% is quick for a learner. */
const SPEED = '-20%';

/** Azure sends 16-bit mono samples at this rate. */
const SAMPLE_RATE = 24000;
/** Quieter than this (of 32768, about -56 dB) is silence. Low, so a soft last sound (the t of בַּת) isn't cut. */
const SILENCE = 50;
/** Silence kept before and after a word, in seconds. Azure leaves about 0.25 and 1, which makes a tap feel slow and leaves gaps when words play in a row. */
const LEAD = 0.05;
const TAIL = 0.2;

/**
 * How each word is said, in IPA, in the Modern Hebrew pronunciation the app teaches,
 * with every vocal Sheva as e. A dot between syllables, ˈ at the start of the stressed
 * one, and a space between words, as in the Hebrew. The letters are the ones Azure
 * takes for Hebrew: ʁ for ר, x for ח and כ, ʔ for א and ע, j for י, t͡s for צ.
 */
const SOUNDS = {
  'אָדָם': 'ʔa.ˈdam',
  'אָלֶף': 'ˈʔa.lef',
  'אֲנִי': 'ʔa.ˈni',
  'עַיִן': 'ˈʔa.jin',
  'בָּרָא': 'ba.ˈʁa',
  'בַּת': 'ˈbat',
  'בַּיּוֹם': 'ba.ˈjom',
  'בֵּן': 'ˈben',
  'בְּרִית': 'be.ˈʁit',
  'בֵּית': 'ˈbet',
  'דָּלֶת': 'ˈda.let',
  'דָלֶת': 'ˈda.let',
  'אֱלֹהִים': 'ʔe.lo.ˈhim',
  'פֵא': 'ˈfe',
  'פֵא סוֹפִית': 'ˈfe so.ˈfit',
  'גִּימֶל': 'ˈgi.mel',
  'גִימֶל': 'ˈgi.mel',
  'הָאָרֶץ': 'ha.ˈʔa.ʁet͡s',
  'הָאוֹר': 'ha.ˈʔoʁ',
  'חֲטַף קָמָץ': 'xa.ˈtaf ka.ˈmat͡s',
  'חֲטַף פַּתַח': 'xa.ˈtaf pa.ˈtax',
  'חֲטַף סֶגּוֹל': 'xa.ˈtaf se.ˈgol',
  'הֵא': 'ˈhe',
  'חֵית': 'ˈxet',
  'חִירִיק': 'xi.ˈʁik',
  'חֳדָשִׁים': 'xo.da.ˈʃim',
  'חוֹלָם': 'xo.ˈlam',
  'חוֹלָם וָו': 'xo.ˈlam ˈvav',
  'אִישׁ': 'ˈʔiʃ',
  'כַּף': 'ˈkaf',
  'כַּף סוֹפִית': 'ˈkaf so.ˈfit',
  'קָמָץ': 'ka.ˈmat͡s',
  'כַף': 'ˈxaf',
  'כַף סוֹפִית': 'ˈxaf so.ˈfit',
  'קוֹף': 'ˈkof',
  'כֹּהֵן': 'ko.ˈhen',
  'קֻבּוּץ': 'ku.ˈbut͡s',
  'לָמֶד': 'ˈla.med',
  'מֶלֶךְ': 'ˈme.lex',
  'מֵם': 'ˈmem',
  'מֵם סוֹפִית': 'ˈmem so.ˈfit',
  'מִשְׁפָּט': 'miʃ.ˈpat',
  'נוּן': 'ˈnun',
  'נוּן סוֹפִית': 'ˈnun so.ˈfit',
  'פַּתַח': 'pa.ˈtax',
  'פֵּא': 'ˈpe',
  'פֵּא סוֹפִית': 'ˈpe so.ˈfit',
  'רֵישׁ': 'ˈʁeʃ',
  'רוּחַ': 'ˈʁu.ax',
  'סָמֶךְ': 'ˈsa.mex',
  'סֶגּוֹל': 'se.ˈgol',
  'שָׁנָה': 'ʃa.ˈna',
  'שְׁוָא': 'ʃe.ˈva',
  'שִׁין': 'ˈʃin',
  'שֻׁלְחָן': 'ʃul.ˈxan',
  'שׁוּרוּק': 'ʃu.ˈʁuk',
  'שִׂין': 'ˈsin',
  'סוּסֶיךָ': 'su.ˈse.xa',
  'תָּו': 'ˈtav',
  'תָו': 'ˈtav',
  'טֵית': 'ˈtet',
  'צָדֵי': 't͡sa.ˈde',
  'צָדֵי סוֹפִית': 't͡sa.ˈde so.ˈfit',
  'צֵירֵי': 't͡se.ˈʁe',
  'וָו': 'ˈvav',
  'בֵית': 'ˈvet',
  'יָד': 'ˈjad',
  'יוֹד': 'ˈjod',
  'יוֹם': 'ˈjom',
  'זַיִן': 'ˈza.jin',
  'בְּרֵאשִׁית': 'be.ʁe.ˈʃit',
  'מַבְדִּיל': 'mav.ˈdil',
  'הַמְּאֹרֹת': 'ha.me.ʔo.ˈʁot',
  'וַיְהִי': 'vaj.ˈhi',
  'דֶּרֶךְ': 'ˈde.ʁex',
  'יִשְׁרְצוּ': 'jiʃ.ʁe.ˈt͡su',
  'לָיְלָה': 'ˈlaj.la',
  'שֹׁפְטֵי': 'ʃo.fe.ˈte',
  'הַמַּיִם': 'ha.ˈma.jim',
  'וַיֹּאמֶר': 'va.ˈjo.mer',
  'וַיִּקְרָא': 'va.jik.ˈʁa',
  'רְשָׁעִים': 'ʁe.ʃa.ˈʔim',
  'צַדִּיקִים': 't͡sa.di.ˈkim',
  'לְמִינֵהוּ': 'le.mi.ˈne.hu',
  'וַיַּבְדֵּל': 'va.jav.ˈdel',
  'הַגְּדֹלִים': 'ha.ge.do.ˈlim',
  'אַשְׁרֵי': 'ʔaʃ.ˈʁe',
  'לְמֶמְשֶׁלֶת': 'le.mem.ˈʃe.let',
  'הָרֹמֶשֶׂת': 'ha.ʁo.ˈme.set',
  'וַיַּרְא': 'va.ˈjaʁ',
};

/** The words to record, by group. Each is { text: pointed Hebrew, name: a transliteration for the file name (optional) }. */
const WORDS = {
  /** Every letter's name, as the letter pages, quick checks and charts say it. */
  async letters() {
    const { courseLetters } = await load('/src/data/alphabet.ts');
    return courseLetters.flatMap((l) => [
      { text: l.hebrewName, name: l.nameTranslit },
      ...(l.taught?.hebrewName ? [{ text: l.taught.hebrewName, name: l.taught.nameTranslit ?? l.nameTranslit }] : []),
    ]);
  },
  /** Every vowel mark's name, as the vowel lessons say it, and each vowel's example word (the Reference tables). */
  async vowels() {
    const { vowels } = await load('/src/data/alphabet.ts');
    return vowels.flatMap((v) => [
      ...(v.hebrewName ? [{ text: v.hebrewName, name: v.nameTranslit }] : []),
      ...(v.example ? [{ text: v.example.word, name: v.example.translit }] : []),
    ]);
  },
  /** The example words in lesson copy that have a play button: `demo:syllables?word=הָאָרֶץ`. */
  async examples() {
    const dir = join(ROOT, 'src/content');
    return readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.md'))
      .flatMap((file) => [...readFileSync(join(dir, file), 'utf8').matchAll(/!\[([^\]]*)\]\(demo:syllables\?word=([^)&\s]+)/g)])
      // The alt text starts with the word and its transliteration: ![הָאָרֶץ ha'arets split into…]
      .map(([, alt, word]) => ({ text: decodeURIComponent(word), name: alt.match(/^\S+\s+([a-zẖ'-]+)/i)?.[1] }));
  },
  /** Sight Reading Syllables' words, which play after every answer. */
  async syllableReading() {
    const words = JSON.parse(readFileSync(join(ROOT, 'src/data/syllableReadingWords.json'), 'utf8'));
    return Object.entries(words).map(([text, split]) => ({ text, name: split.replaceAll('-', '') }));
  },
};

async function load(path) {
  const { module } = await runnerImport(path, { root: ROOT, configFile: false, logLevel: 'error' });
  return module;
}

const nfc = (s) => s.normalize('NFC');

/** Each bare letter's transliteration, for file names of words with no name given. */
let letterTranslit = null;

async function consonants(text) {
  if (!letterTranslit) {
    const { letters } = await load('/src/data/alphabet.ts');
    letterTranslit = new Map(letters.map((l) => [stripPoints(l.letter), (l.taught?.translit ?? l.translit).replace("'", '')]));
  }
  return [...stripPoints(text)].map((c) => letterTranslit.get(c) ?? (c === ' ' ? '-' : '')).join('');
}

const stripPoints = (s) => s.normalize('NFD').replace(/[\u0591-\u05C7]/g, '');

/** A file name that reads as the word and is unique to its exact spelling: dalet-3f9a2c.m4a. */
async function fileName(text, name) {
  const slug = (name ?? (await consonants(text)))
    .normalize('NFD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const hash = createHash('sha1').update(nfc(text)).digest('hex').slice(0, 6);
  return `${slug || 'word'}-${hash}.m4a`;
}

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

function writeJson(path, value) {
  const sorted = Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
}

function run(cmd, args, input) {
  const r = spawnSync(cmd, args, { input, encoding: 'utf8' });
  if (r.error) throw new Error(r.error.code === 'ENOENT' ? `${cmd} isn't installed.` : `${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stderr}`);
  return r.stdout;
}

/** The request for one word: each Hebrew word in it with its own sounds. */
function ssml({ text, sounds }) {
  const words = text.split(' ');
  const said = sounds.split(' ');
  if (words.length !== said.length) throw new Error(`SOUNDS for ${text} needs one group of sounds for each of its ${words.length} words`);
  const body = words.map((w, i) => `<phoneme alphabet="ipa" ph="${said[i]}">${w}</phoneme>`).join(' ');
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="he-IL"><voice name="${VOICE}"><prosody rate="${SPEED}">${body}</prosody></voice></speak>`;
}

/** The voice saying one word, as raw samples. Waits and tries again when Azure says it's too many at once. */
async function synthesize(word) {
  const region = process.env.SPEECH_REGION ?? 'eastus';
  const key = process.env.SPEECH_KEY;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'raw-24khz-16bit-mono-pcm',
        'User-Agent': 'record-audio',
        ...(key ? { 'Ocp-Apim-Subscription-Key': key } : {}),
      },
      body: ssml(word),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 401) throw new Error('Azure refused the key (401). Set SPEECH_KEY, and SPEECH_REGION if the resource isn\'t in eastus.');
    if (res.status !== 429 || attempt === 5) throw new Error(`Azure answered ${res.status} for ${word.text}: ${await res.text()}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
  }
}

/** The samples without the silence around the word, but for LEAD and TAIL. */
function trim(pcm, text) {
  const samples = Math.floor(pcm.length / 2);
  const loud = (i) => Math.abs(pcm.readInt16LE(i * 2)) > SILENCE;
  let start = 0;
  while (start < samples && !loud(start)) start++;
  if (start === samples) throw new Error(`Azure sent only silence for ${text}`);
  let end = samples;
  while (!loud(end - 1)) end--;
  start = Math.max(0, start - LEAD * SAMPLE_RATE);
  end = Math.min(samples, end + TAIL * SAMPLE_RATE);
  return pcm.subarray(start * 2, end * 2);
}

/** Record one word to public/audio/words/<file>. */
async function record(word) {
  const pcm = trim(await synthesize(word), word.text);
  const input = ['-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '1', '-i', 'pipe:0'];
  run('ffmpeg', ['-v', 'error', '-y', ...input, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(OUT, word.file)], pcm);
}

function play(path) {
  if (process.platform === 'darwin') run('afplay', [path]);
  else run('ffplay', ['-v', 'error', '-nodisp', '-autoexit', path]);
}

function parseArgs(argv) {
  const opts = { all: false, play: false, list: false, only: [] };
  for (const a of argv) {
    if (a === '--all') opts.all = true;
    else if (a === '--play') opts.play = true;
    else if (a === '--list') opts.list = true;
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else opts.only.push(a);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const soundsOf = new Map(Object.entries(SOUNDS).map(([text, sounds]) => [nfc(text), sounds]));

  // Every word, once each, with its file.
  const words = new Map();
  for (const group of Object.values(WORDS)) {
    for (const { text, name } of await group()) {
      const key = nfc(text);
      if (!words.has(key)) words.set(key, { text: key, sounds: soundsOf.get(key), file: await fileName(key, name) });
    }
  }
  // A word on the command line is pointed Hebrew, a file name, or the name before its hash (dalet: both Dalets).
  const matches = (w, o) => w.text === nfc(o) || w.file === o || w.file.replace(/-[0-9a-f]{6}\.m4a$/, '') === o.replace(/\.m4a$/, '');
  for (const o of opts.only) {
    if (![...words.values()].some((w) => matches(w, o))) throw new Error(`"${o}" isn't one of the words to record (see --list)`);
  }
  const picked = (w) => opts.only.some((o) => matches(w, o));

  const sources = readJson(SOURCES);
  const isCurrent = (w) => {
    const s = sources[w.file];
    return s && s.text === w.text && s.sounds === w.sounds && s.voice === VOICE && s.speed === SPEED && existsSync(join(OUT, w.file));
  };

  if (opts.list) {
    for (const w of words.values()) {
      const state = !w.sounds ? 'no sounds' : isCurrent(w) ? 'recorded' : sources[w.file] ? 'changed' : 'new';
      console.log(`${state.padEnd(9)} ${w.file.padEnd(24)} ${w.text}  ${w.sounds ?? ''}`);
    }
    return;
  }

  if (opts.play) {
    for (const w of words.values()) {
      if (opts.only.length && !picked(w)) continue;
      if (!existsSync(join(OUT, w.file))) continue;
      console.log(`${w.file.padEnd(24)} ${w.text}`);
      play(join(OUT, w.file));
    }
    return;
  }

  const unsaid = [...words.values()].filter((w) => !w.sounds);
  if (unsaid.length) throw new Error(`Add how these are said to SOUNDS in scripts/record-audio.mjs first: ${unsaid.map((w) => w.text).join(', ')}`);

  mkdirSync(OUT, { recursive: true });
  const manifest = readJson(MANIFEST);
  let recorded = 0;
  try {
    for (const w of words.values()) {
      const redo = opts.only.length ? picked(w) : opts.all || !isCurrent(w);
      if (redo) {
        console.log(`recording ${w.file.padEnd(24)} ${w.text}  ${w.sounds}`);
        await record(w);
        sources[w.file] = { text: w.text, sounds: w.sounds, voice: VOICE, speed: SPEED };
        recorded++;
      }
      if (existsSync(join(OUT, w.file))) manifest[w.text] = `${DIR}/${w.file}`;
    }
  } finally {
    // Save what was recorded even if a later word failed, so it isn't recorded again.
    const keep = new Set([...words.values()].map((w) => w.file));
    let removed = 0;
    for (const file of readdirSync(OUT)) {
      if (file.endsWith('.m4a') && !keep.has(file)) {
        rmSync(join(OUT, file));
        removed++;
      }
    }
    for (const file of Object.keys(sources)) if (!keep.has(file)) delete sources[file];
    for (const [text, file] of Object.entries(manifest)) {
      if (file.startsWith(`${DIR}/`) && !keep.has(file.slice(DIR.length + 1))) delete manifest[text];
    }
    writeJson(SOURCES, sources);
    writeJson(MANIFEST, manifest);
    console.log(`Recorded ${recorded} of ${words.size} words with ${VOICE}${removed ? `; removed ${removed} no longer used` : ''}.`);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
