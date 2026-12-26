# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "onnxruntime"]
# ///
"""Find when each syllable starts in the recordings of the words the `syllables` demo shows and
Sight Reading Syllables asks, so each syllable can light up as it's said (src/data/syllableTimes.json).

  uv run scripts/syllable-times.py

Run it after `npm run audio` records one of those words again, or a lesson or the practice gets a new one.
A word with no times still plays; its syllables just don't step.

Azure doesn't send timings with a recording, so this lines each recording up with its sounds
(from public/audio/words/sources.json) using a speech model, Meta's MMS forced aligner. It
needs ffmpeg, and downloads the model (320 MB, CC BY-NC 4.0) to ~/.cache the first time.
"""

import json
import re
import subprocess
import unicodedata
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime

ROOT = Path(__file__).resolve().parent.parent
WORDS = ROOT / "public/audio/words"
OUT = ROOT / "src/data/syllableTimes.json"
MODEL = "https://huggingface.co/onnx-community/mms-300m-1130-forced-aligner-ONNX/resolve/2100fb247d8e43962eef24491597fbeb8b469531"
CACHE = Path.home() / ".cache/hebrew-flashcards"
RATE = 16000
SILENCE = np.zeros(RATE // 2, np.float32)

# The model reads plain letters: how each IPA sound in SOUNDS (scripts/record-audio.mjs) is spelled for it.
SPELLED = {"t͡s": "ts", "ʃ": "sh", "x": "kh", "ʁ": "r", "j": "y", "ʔ": "'", "ˈ": ""}


def download(name):
    path = CACHE / name.replace("/", "-")
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")
        urllib.request.urlretrieve(f"{MODEL}/{name}", part)
        part.rename(path)
    return path


def timed_words():
    """The words lessons show with the demo (`demo:syllables?word=הָאָרֶץ`), Sight Reading Syllables' words, and Full
    Sight Reading's: every word in the pointed banks, a kamats katan (U+05C7) shown as the Kamats it's written as."""
    found = set(json.loads((ROOT / "src/data/syllableReadingWords.json").read_text("utf8")))
    for file in (ROOT / "src/content").rglob("*.md"):
        found |= set(re.findall(r"demo:syllables\?word=([^)&\s]+)", file.read_text("utf8")))
    for bank in ("vowelWords.ts", "exceptionWords.ts"):
        code = (ROOT / "src/data" / bank).read_text("utf8")
        found |= {w.replace("\u05C7", "\u05B8") for pair in re.findall(r"word: '([\u0590-\u05FF]+)'|\['([\u0590-\u05FF]+)'", code) for w in pair if w}
    # God's name isn't read by its letters, so the app shows no syllables for it to light up.
    return {unicodedata.normalize("NFC", w) for w in found} - {unicodedata.normalize("NFC", "יְהוָה")}


def samples(file):
    cmd = ["ffmpeg", "-v", "error", "-i", str(file), "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)


def align(log_probs, tokens):
    """The frame each token starts at, on the likeliest path through the tokens with blanks (0) between them."""
    states = [0]
    for t in tokens:
        states += [t, 0]
    frames, count = len(log_probs), len(states)
    score = np.full((frames, count), -np.inf)
    came_from = np.zeros((frames, count), int)
    score[0, :2] = log_probs[0, states[:2]]
    for f in range(1, frames):
        for s in range(count):
            before = [s, s - 1] if s else [s]
            # A blank can be skipped, except between two of the same letter.
            if s > 1 and states[s] != 0 and states[s] != states[s - 2]:
                before.append(s - 2)
            best = max(before, key=lambda b: score[f - 1, b])
            score[f, s] = score[f - 1, best] + log_probs[f, states[s]]
            came_from[f, s] = best
    s = count - 1 if score[-1, -1] > score[-1, -2] else count - 2
    path = []
    for f in range(frames - 1, -1, -1):
        path.append(s)
        s = came_from[f, s]
    path.reverse()
    return [path.index(2 * i + 1) for i in range(len(tokens))]


def main():
    vocab = json.loads(download("vocab.json").read_text())
    model = onnxruntime.InferenceSession(str(download("onnx/model_int8.onnx")))
    wanted = timed_words()
    times = {}
    for file, source in json.loads((WORDS / "sources.json").read_text("utf8")).items():
        if source["text"] not in wanted:
            continue
        tokens, starts_syllable = [], []
        for i, syllable in enumerate(re.split(r"[. ]", source["sounds"])):
            for ipa, letters in SPELLED.items():
                syllable = syllable.replace(ipa, letters)
            # A syllable with no letter of its own after the first is a furtive Patah's (ˈʁu.ax): the app shows it
            # with the syllable before it (`ruaẖ`), so it's timed with that one.
            if i == 0 or not re.match(r"ˈ?[aeiou]", syllable):
                starts_syllable.append(len(tokens))
            tokens += [vocab[c] for c in syllable]
        audio = np.concatenate([SILENCE, samples(WORDS / file), SILENCE])
        audio = (audio - audio.mean()) / np.sqrt(audio.var() + 1e-7)
        logits = model.run(None, {model.get_inputs()[0].name: audio[None]})[0][0]
        log_probs = logits - np.logaddexp.reduce(logits, axis=1, keepdims=True)
        frame = len(audio) / RATE / len(logits)
        starts = align(log_probs, tokens)
        times[source["text"]] = [round(max(0, starts[i] * frame - len(SILENCE) / RATE), 2) for i in starts_syllable]
        print(source["text"], source["sounds"], times[source["text"]])
    for word in sorted(wanted - times.keys()):
        print(f"{word}: no recording yet (npm run audio)")
    lines = [f"  {json.dumps(w, ensure_ascii=False)}: {json.dumps(t)}" for w, t in sorted(times.items())]
    OUT.write_text("{\n" + ",\n".join(lines) + "\n}\n", "utf8")


main()
