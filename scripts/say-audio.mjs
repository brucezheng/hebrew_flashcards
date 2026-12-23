// Record Hebrew words with a macOS voice (Carmit by default), so the app plays the
// same recording every time instead of whatever the browser's speech synthesis
// makes of it. Runs on a Mac only. Carmit is a placeholder until a long-term voice
// is chosen, because of Apple's license for its voices: see docs/AUDIO.md.
//
//   npm run audio                  → records every word that is new or changed
//   npm run audio -- <word>…       → records just these again (pointed Hebrew, or a name: dalet)
//   npm run audio -- --all         → records every word again
//   npm run audio -- --play        → plays each word's recording, to listen through them
//   npm run audio -- --list        → lists the words and what is out of date (any OS)
//
// Options: --voice "<name>" (default: the best Carmit installed, Premium, then
// Enhanced, then the plain one) and --rate <words a minute> (default RATE).
//
// The recordings go in public/audio/words/ as .m4a (AAC, which every browser
// plays), and public/audio/manifest.json maps each pointed word to its file, so the
// speaker plays it instead of speech synthesis. public/audio/words/sources.json
// keeps what each file was recorded from (the text, voice and rate); a word is
// recorded again only when one of those changes, so running this again with
// nothing changed does nothing. Files for words no longer in WORDS are deleted,
// with their manifest entries. Other manifest entries are left alone.
//
// Which words: WORDS below, from the app's own data and lesson copy, so a renamed
// letter or a new example word is picked up on the next run: every letter's name,
// every vowel mark's name and example word, and the example words in lessons that
// have a play button. Add a group there to record more.
//
// When the voice misreads a word, give it a spelling it reads right in SAY_AS
// (the pointed word → what to say instead: unpointed, respelled, or with macOS
// speech commands like [[slnc 100]]), then run this again. That word alone is
// recorded again.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const AUDIO = join(ROOT, 'public/audio');
const DIR = 'words';
const OUT = join(AUDIO, DIR);
const MANIFEST = join(AUDIO, 'manifest.json');
const SOURCES = join(OUT, 'sources.json');

/** The speaking rate, in words a minute. macOS speaks at about 175 by default; the app slows speech synthesis to 0.8 of that. */
const RATE = 140;
/** Voices to use, best first: the first one installed wins. */
const VOICES = ['Carmit (Premium)', 'Carmit (Enhanced)', 'Carmit'];

/** The pointed word → what the voice is given instead, for words it misreads as written. */
const SAY_AS = {
  // 'דָּלֶת': 'דאלט',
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
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stderr}`);
  return r.stdout;
}

function installedVoices() {
  // Lines like: Carmit (Enhanced)   he_IL    # שלום, שמי כרמית.
  return run('say', ['-v', '?'])
    .split('\n')
    .map((line) => line.match(/^(.+?)\s{2,}([a-z]{2,3}[_-]\w+)\s+#/))
    .filter(Boolean)
    .map(([, name, lang]) => ({ name: name.trim(), lang }));
}

function pickVoice(wanted) {
  const voices = installedVoices();
  if (wanted) {
    if (!voices.some((v) => v.name === wanted)) throw new Error(`No voice "${wanted}". Installed Hebrew voices: ${hebrew(voices)}`);
    return wanted;
  }
  const found = VOICES.find((name) => voices.some((v) => v.name === name));
  if (!found) {
    throw new Error(
      `No Carmit voice installed (Hebrew voices: ${hebrew(voices)}). Add one under System Settings → Accessibility → ` +
        'Spoken Content → System voice → Manage Voices, or pass --voice.',
    );
  }
  return found;
}

/** The voice --list compares recordings against: the one a run here would record with. Where that can't be known (off a Mac, or with no Carmit installed) it is null, and the voice isn't compared. */
function listVoice(wanted, onMac) {
  if (wanted || !onMac) return wanted;
  try {
    return pickVoice(null);
  } catch {
    return null;
  }
}

const hebrew = (voices) => voices.filter((v) => /^(he|iw)/i.test(v.lang)).map((v) => v.name).join(', ') || 'none';

/** Record one word to public/audio/words/<file>: say to AIFF, then afconvert to AAC. */
function record(say, file, voice, rate, tmp) {
  const aiff = join(tmp, 'word.aiff');
  run('say', ['-v', voice, '-r', String(rate), '-o', aiff], say);
  run('afconvert', [aiff, join(OUT, file), '-f', 'm4af', '-d', 'aac']);
}

function parseArgs(argv) {
  const opts = { all: false, play: false, list: false, voice: null, rate: RATE, only: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') opts.all = true;
    else if (a === '--play') opts.play = true;
    else if (a === '--list') opts.list = true;
    else if (a === '--voice') opts.voice = argv[++i];
    else if (a === '--rate') opts.rate = Number(argv[++i]);
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else opts.only.push(a);
  }
  if (!(opts.rate > 0)) throw new Error('--rate takes a number of words a minute');
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  // Every word, once each, with its file.
  const words = new Map();
  for (const group of Object.values(WORDS)) {
    for (const { text, name } of await group()) {
      const key = nfc(text);
      if (!words.has(key)) words.set(key, { text: key, say: nfc(SAY_AS[text] ?? SAY_AS[key] ?? key), file: await fileName(key, name) });
    }
  }
  // A word on the command line is pointed Hebrew, a file name, or the name before its hash (dalet: both Dalets).
  const matches = (w, o) => w.text === nfc(o) || w.file === o || w.file.replace(/-[0-9a-f]{6}\.m4a$/, '') === o.replace(/\.m4a$/, '');
  for (const o of opts.only) {
    if (![...words.values()].some((w) => matches(w, o))) throw new Error(`"${o}" isn't one of the words to record (see --list)`);
  }
  const picked = (w) => opts.only.some((o) => matches(w, o));

  const sources = readJson(SOURCES);
  const onMac = process.platform === 'darwin';
  const voice = opts.list ? listVoice(opts.voice, onMac) : onMac ? pickVoice(opts.voice) : opts.voice;
  const isCurrent = (w) => {
    const s = sources[w.file];
    return s && s.text === w.text && s.say === w.say && (!voice || s.voice === voice) && s.rate === opts.rate && existsSync(join(OUT, w.file));
  };

  if (opts.list) {
    for (const w of words.values()) {
      const state = isCurrent(w) ? 'recorded' : sources[w.file] ? 'changed' : 'new';
      console.log(`${state.padEnd(9)} ${w.file.padEnd(24)} ${w.text}${w.say !== w.text ? `  (says ${w.say})` : ''}`);
    }
    return;
  }
  if (!onMac) throw new Error('Recording needs macOS (say and afconvert). --list works anywhere.');

  if (opts.play) {
    for (const w of words.values()) {
      if (opts.only.length && !picked(w)) continue;
      if (!existsSync(join(OUT, w.file))) continue;
      console.log(`${w.file.padEnd(24)} ${w.text}`);
      run('afplay', [join(OUT, w.file)]);
    }
    return;
  }

  mkdirSync(OUT, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'say-audio-'));
  const manifest = readJson(MANIFEST);
  let recorded = 0;
  try {
    for (const w of words.values()) {
      const redo = opts.only.length ? picked(w) : opts.all || !isCurrent(w);
      if (redo) {
        console.log(`recording ${w.file.padEnd(24)} ${w.text}${w.say !== w.text ? `  (says ${w.say})` : ''}`);
        record(w.say, w.file, voice, opts.rate, tmp);
        sources[w.file] = { text: w.text, say: w.say, voice, rate: opts.rate };
        recorded++;
      }
      manifest[w.text] = `${DIR}/${w.file}`;
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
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
    console.log(`Recorded ${recorded} of ${words.size} words with ${voice} at ${opts.rate} words a minute${removed ? `; removed ${removed} no longer used` : ''}.`);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
