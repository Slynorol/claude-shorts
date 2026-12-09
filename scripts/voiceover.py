#!/usr/bin/env python3
"""
Generate a narrator voiceover for animated shorts.

Engines:
  kokoro (default)  Kokoro TTS, voice af_heart at speed 1.25. Runs offline on CPU, fast.
  chatterbox        Chatterbox TTS cloned from a reference clip. Expressive.
                    --model original (default): supports --exaggeration, ~20s per line on CPU.
                    --model turbo: ~3x faster, but ignores --exaggeration/--cfg.
                    Lines are regenerated if Whisper hears different words.
  edge              Microsoft Edge neural voices via the edge-tts package
                    (voice en-US-GuyNeural). Needs a direct internet connection:
                    it streams over a WebSocket, which some proxies block.

Every line is generated separately, transcribed back with faster-whisper and
(for chatterbox) regenerated if the words do not match the script. The lines are then joined, mastered for a punchy,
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
  --engine NAME       kokoro (default), chatterbox or edge
  --model NAME        chatterbox model: original (default) or turbo
  --voice NAME        voice name (default: af_heart for kokoro, en-US-GuyNeural for edge)
                      list Edge voices with: edge-tts --list-voices
  --rate PCT          edge speaking rate, e.g. +10% (default +10%)
  --pitch HZ          edge pitch shift, e.g. +0Hz (default +0Hz)
  --speed F           kokoro speaking speed (default 1.25)
  --kokoro-dir DIR    where the Kokoro model files live; downloaded if missing
                      (default: $KOKORO_DIR or ~/.cache/kokoro)
  --ref PATH          chatterbox reference voice clip (default: assets/voices/narrator_ref.wav)
  --exaggeration F    chatterbox emotion intensity, 0.25-2.0 (default 1.0; higher = more dramatic)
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


KOKORO_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
KOKORO_FILES = ("kokoro-v1.0.onnx", "voices-v1.0.bin")


def edge_engine(args):
    import asyncio
    import edge_tts
    import soundfile as sf

    voice = args.voice or "en-US-GuyNeural"
    tmp = tempfile.mkdtemp(prefix="edge-")

    def gen(text: str, seed: int):
        mp3, wav = os.path.join(tmp, "line.mp3"), os.path.join(tmp, "line.wav")
        asyncio.run(edge_tts.Communicate(text, voice, rate=args.rate, pitch=args.pitch).save(mp3))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ac", "1", "-ar", "24000", wav], check=True)
        data, sr = sf.read(wav, dtype="float32")
        return data, sr

    return gen, 1  # same text gives the same audio


def kokoro_engine(args):
    import urllib.request
    from kokoro_onnx import Kokoro

    d = os.path.expanduser(args.kokoro_dir)
    os.makedirs(d, exist_ok=True)
    for name in KOKORO_FILES:
        path = os.path.join(d, name)
        if not os.path.exists(path):
            print(f"Downloading {name} ...", file=sys.stderr)
            urllib.request.urlretrieve(KOKORO_URL + name, path)
    k = Kokoro(os.path.join(d, KOKORO_FILES[0]), os.path.join(d, KOKORO_FILES[1]))
    voice = args.voice or "af_heart"
    lang = "en-gb" if voice.startswith("b") else "en-us"

    def gen(text: str, seed: int):
        wav, sr = k.create(text, voice=voice, speed=args.speed, lang=lang)
        return np.asarray(wav, dtype=np.float32), sr

    return gen, 1  # deterministic: retrying gives the same audio


def chatterbox_engine(args):
    import torch

    device = args.device or ("cuda" if torch.cuda.is_available() else "cpu")
    if device == "cpu":
        torch.set_num_threads(os.cpu_count() or 4)
    if args.model == "turbo":
        from chatterbox.tts_turbo import ChatterboxTurboTTS

        tts = ChatterboxTurboTTS.from_pretrained(device=device)
        # norm_loudness=False: its float64 loudness path crashes on CPU; we master later anyway.
        tts.prepare_conditionals(args.ref, norm_loudness=False)
        kwargs = {"norm_loudness": False}
    else:
        from chatterbox.tts import ChatterboxTTS

        tts = ChatterboxTTS.from_pretrained(device=device)
        tts.prepare_conditionals(args.ref, exaggeration=args.exaggeration)  # once, not per line
        kwargs = {"exaggeration": args.exaggeration, "cfg_weight": args.cfg}

    def gen(text: str, seed: int):
        torch.manual_seed(seed)
        wav = tts.generate(text, **kwargs)
        return wav.squeeze(0).cpu().numpy(), tts.sr

    return gen, args.retries


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--lines", required=True)
    ap.add_argument("--audio-out", required=True)
    ap.add_argument("--data-dir", required=True)
    ap.add_argument("--engine", choices=["kokoro", "chatterbox", "edge"], default="kokoro")
    ap.add_argument("--model", choices=["original", "turbo"], default="original")
    ap.add_argument("--voice", default=None)
    ap.add_argument("--rate", default="+10%")
    ap.add_argument("--pitch", default="+0Hz")
    ap.add_argument("--speed", type=float, default=1.25)
    ap.add_argument("--kokoro-dir", default=os.environ.get("KOKORO_DIR", "~/.cache/kokoro"))
    ap.add_argument("--ref", default=os.path.join(ROOT, "assets/voices/narrator_ref.wav"))
    ap.add_argument("--exaggeration", type=float, default=1.0)
    ap.add_argument("--cfg", type=float, default=0.3)
    ap.add_argument("--gap", type=float, default=0.12)
    ap.add_argument("--retries", type=int, default=3)
    ap.add_argument("--device", default=None)
    args = ap.parse_args()

    import soundfile as sf
    from faster_whisper import WhisperModel

    lines = json.load(open(args.lines))
    engines = {"edge": edge_engine, "kokoro": kokoro_engine, "chatterbox": chatterbox_engine}
    gen, retries = engines[args.engine](args)
    asr = WhisperModel("small.en", device="cpu", compute_type="int8")
    sr = 24000

    def transcribe(path: str, words: bool = False):
        segs, _ = asr.transcribe(path, word_timestamps=words, beam_size=5)
        return list(segs)

    tmp = tempfile.mkdtemp(prefix="voiceover-")
    chunks, meta, t = [], [], 0.0
    for i, (key, text) in enumerate(lines):
        best = (-1.0, None)
        for attempt in range(1, retries + 1):
            wav, sr = gen(text, 1000 * i + attempt)
            wav = trim(wav, sr)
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
