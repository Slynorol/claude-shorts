# claude-shorts

Standalone interactive shortform video creator. Extracts viral-ready short clips from longform videos using an interactive Claude Code workflow with Remotion-rendered premium captions.

## Architecture

- **Claude Code** is the orchestrator — reads transcripts, scores segments, presents to user interactively
- **faster-whisper** handles GPU-accelerated transcription with word-level timestamps
- **Remotion** renders 1080x1920 vertical video with animated captions (single-pass)
- **FFmpeg** extracts audio, cuts segments (stream copy), and does platform-specific export encoding

## Key Commands

```bash
bash setup.sh          # Install Python + Node dependencies (one-time)
bash install.sh        # Copy skill to ~/.claude/skills/shorts/
```

## Python Virtual Environment

Scripts use `~/.video-skill/` venv if it exists (shared with claude-video), otherwise `~/.shorts-skill/`. Activate before running Python scripts:

```bash
source ~/.video-skill/bin/activate   # or ~/.shorts-skill/bin/activate
```

## Remotion

The Remotion project lives in `remotion/`. After `bash setup.sh`:

```bash
cd remotion && npx remotion preview  # Preview compositions in browser
node remotion/render.mjs             # Headless render (used by pipeline)
```

## Temp Files

Pipeline stores intermediate files in `$SHORTS_TMP` (defaults to `/tmp/claude-shorts/`). Override with `export SHORTS_TMP="/path/to/dir"` for systems with limited `/tmp` space. The directory is created automatically and cleaned between runs.

## Dependencies

- FFmpeg (system) — audio extraction, segment cutting, export encoding
- Python 3.10+ with faster-whisper, mediapipe, numpy, opencv-python
- Node.js 18+ with remotion, @remotion/captions, zod
- NVIDIA GPU recommended (NVENC encoding, CUDA transcription)

## Animated Explainer Shorts

Code-animated shorts (no source video) live in `remotion/src/<name>/` as their own compositions (`KnuckleShort`, `BrainFreeze`, `Yawn`, `Wrinkle`, `Sneeze`, `Tickle`, `Goosebumps`, `Stomach`, `SlowMo`). Shared pieces (background, captions, bursts, retimer, `SceneCut`, `Sfx`, `SpeedLines`) are in `remotion/src/animated/parts.tsx`.

**Sound effects:** `scripts/make_sfx.py` synthesizes a royalty-free pack into `remotion/public/sfx/` (impact, boom, riser, whoosh, swoosh, pop, ding, buzz, tick, heartbeat, sparkle, plus a 60s music `bed`). Place them with `<Sfx name="impact" at={frame} />`; a riser automatically starts early so it peaks on the frame. Put a whoosh on every scene cut. Save impact/boom (with a riser) for the 1–2 biggest moments of a short; use pop, ding, swoosh or buzz for the other reveals.

**Scene cuts:** never fade opacity in on a cut (it flashes a dark frame). `SceneCut` only scales.

**Voiceover: use Kokoro TTS, voice `af_heart`, speed 1.25** (the defaults of `scripts/voiceover.py`; the voice of the BrainFreeze short). Do not switch engine or voice unless the user asks. Other options: `--engine chatterbox` (`--model turbo` for ~3x speed), `--engine edge` (needs a direct connection, not available in cloud sessions). Do not clone real people's voices.

```bash
pip install kokoro-onnx soundfile faster-whisper "av<14"
python3 scripts/voiceover.py --lines remotion/src/<name>/script.json \
  --audio-out remotion/public/<name>/voice.mp3 --data-dir remotion/src/<name>
```

Kokoro model files download to `~/.cache/kokoro` on first run (override with `KOKORO_DIR`). Anchor animation beats to words with `makeClock(words)` so they follow the voiceover's pacing.

The script validates each line with Whisper, retries mismatches, masters the audio and writes `timing.json` + `words.json`. When re-voicing an existing short, keep the old `words.json` as `authoring_words.json` and wrap beat times with `makeRetimer` so animations follow the new take.

Render (cloud container needs the browser path):

```bash
cd remotion && npx remotion render src/index.ts <Composition> out/<name>.mp4 --browser-executable=/opt/pw-browsers/chromium
```
