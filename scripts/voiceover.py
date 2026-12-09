#!/usr/bin/env python3
"""
Generate an energetic narrator voiceover for animated shorts with Chatterbox TTS.

Every line is generated separately, transcribed back with faster-whisper and
regenerated if the words do not match the script (Chatterbox occasionally
drops or invents words). The lines are then joined, mastered for a punchy,
close-mic sound, and word-level timestamps are written for karaoke captions.

Usage:
  python3 scripts/voiceover.py --lines script.json --audio-out remotion/public/<name>/voice.mp3 \
      --data-dir remotion/src/<name>

  script.json: [["key", "Line of narration."], ...]

Outputs:
  <audio-out>              mastered voiceover (mp3 or wav, by extension)
  <data-dir>/timing.json   {"lines": [{key, text, start, dur}], "total": seconds}
  <data-dir>/words.json    [{text, start, end}] word timings for captions

Options:
  --ref PATH          reference voice clip (default: assets/voices/narrator_ref.wav)
  --exaggeration F    emotion intensity, 0.25-2.0 (default 1.0; higher = more dramatic)
  --cfg F             pacing/guidance, lower = faster delivery (default 0.3)
  --gap F             silence between lines in seconds (default 0.12)
  --retries N         regeneration attempts per line on mismatch (default 3)
  --device cpu|cuda   default: cuda if available
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from difflib import SequenceMatcher

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(text: str) -> list[str]:
    text = text.lower().replace("’", "'")
    text = re.sub(r"(\d+)", lambda m: m.group(1), text)
    return re.findall(r"[a-z0-9']+", text)


def similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, norm(a), norm(b)).ratio()


def align_to_script(words: list[dict], script: str) -> list[dict]:
    """Replace transcribed word text with the script's own words (keeps timings)."""
    ref = script.split()
    a = [" ".join(norm(w["text"])) for w in words]
    b = [" ".join(norm(r)) for r in ref]
    for op, i1, i2, j1, j2 in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                words[i1 + k]["text"] = ref[j1 + k]
    return words


def trim(wav: np.ndarray, sr: int) -> np.ndarray:
    idx = np.where(np.abs(wav) > 0.01)[0]
    if len(idx) == 0:
        return wav
    return wav[max(0, idx[0] - int(0.02 * sr)): idx[-1] + int(0.06 * sr)]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--lines", required=True)
    ap.add_argument("--audio-out", required=True)
    ap.add_argument("--data-dir", required=True)
    ap.add_argument("--ref", default=os.path.join(ROOT, "assets/voices/narrator_ref.wav"))
    ap.add_argument("--exaggeration", type=float, default=1.0)
    ap.add_argument("--cfg", type=float, default=0.3)
    ap.add_argument("--gap", type=float, default=0.12)
    ap.add_argument("--retries", type=int, default=3)
    ap.add_argument("--device", default=None)
    args = ap.parse_args()

    import torch
    import soundfile as sf
    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel

    device = args.device or ("cuda" if torch.cuda.is_available() else "cpu")
    lines = json.load(open(args.lines))
    tts = ChatterboxTTS.from_pretrained(device=device)
    asr = WhisperModel("small.en", device="cuda" if device == "cuda" else "cpu",
                       compute_type="float16" if device == "cuda" else "int8")
    sr = tts.sr

    def transcribe(path: str, words: bool = False):
        segs, _ = asr.transcribe(path, word_timestamps=words, beam_size=5)
        return list(segs)

    tmp = tempfile.mkdtemp(prefix="voiceover-")
    chunks, meta, t = [], [], 0.0
    for i, (key, text) in enumerate(lines):
        best = (-1.0, None)
        for attempt in range(1, args.retries + 1):
            torch.manual_seed(1000 * i + attempt)
            wav = tts.generate(text, audio_prompt_path=args.ref,
                               exaggeration=args.exaggeration, cfg_weight=args.cfg)
            wav = trim(wav.squeeze(0).cpu().numpy(), sr)
            path = os.path.join(tmp, f"{i:02d}.wav")
            sf.write(path, wav, sr)
            heard = " ".join(s.text for s in transcribe(path))
            score = similarity(text, heard)
            print(f"[{key}] attempt {attempt}: {score:.2f}  heard: {heard.strip()}", file=sys.stderr)
            if score > best[0]:
                best = (score, wav)
            if score >= 0.92:
                break
        if best[0] < 0.92:
            print(f"WARNING: [{key}] best match only {best[0]:.2f}; check this line", file=sys.stderr)
        wav = best[1]
        dur = len(wav) / sr
        meta.append({"key": key, "text": text, "start": round(t, 3), "dur": round(dur, 3)})
        chunks += [wav, np.zeros(int(args.gap * sr), dtype=wav.dtype)]
        t += dur + args.gap

    raw = os.path.join(tmp, "raw.wav")
    sf.write(raw, np.concatenate(chunks), sr)

    # Mastering: clean lows, add presence, compress hard, normalise loud.
    mastered = os.path.join(tmp, "mastered.wav")
    chain = ("highpass=f=80,equalizer=f=3500:t=q:w=1.2:g=4,equalizer=f=250:t=q:w=1:g=-2,"
             "acompressor=threshold=-20dB:ratio=4:attack=5:release=80:makeup=4,"
             "loudnorm=I=-14:TP=-1.5:LRA=7,alimiter=limit=0.89:level=false")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", chain, "-ar", "44100", mastered], check=True)

    os.makedirs(os.path.dirname(os.path.abspath(args.audio_out)), exist_ok=True)
    enc = ["-b:a", "192k"] if args.audio_out.endswith(".mp3") else []
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mastered, *enc, args.audio_out], check=True)

    words = [
        {"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)}
        for s in transcribe(mastered, words=True) for w in s.words
    ]
    words = align_to_script(words, " ".join(text for _, text in lines))
    os.makedirs(args.data_dir, exist_ok=True)
    json.dump({"lines": meta, "total": round(t, 3)}, open(os.path.join(args.data_dir, "timing.json"), "w"), indent=1)
    json.dump(words, open(os.path.join(args.data_dir, "words.json"), "w"))
    print(json.dumps({"total": round(t, 3), "lines": len(meta), "words": len(words)}))


if __name__ == "__main__":
    main()
