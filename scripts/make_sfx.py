#!/usr/bin/env python3
"""
Synthesize the sound-effect pack used by the animated shorts.

Everything is generated from code (no samples), so there are no licensing
issues. Writes mp3 files to remotion/public/sfx/.

  python3 scripts/make_sfx.py

Effects:
  impact     deep cinematic hit with a sub drop and a short tail (stamps, reveals)
  boom       bigger, longer impact for the main hook
  riser      1.2 s rising tension sweep that lands on a reveal (start it 1.2 s early)
  whoosh     airy swipe for scene cuts
  swoosh     short bright up-swipe for text popping in
  pop        bubbly pop
  ding       bright two-note "correct" chime
  buzz       harsh "wrong" buzzer
  tick       clock tick
  heartbeat  lub-dub, for suspense
  sparkle    quick shimmering arpeggio
  bed        60 s driving music bed (kick, hats, bass, pulse) at 112 BPM
"""
import os
import subprocess
import tempfile

import numpy as np
import soundfile as sf

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "remotion/public/sfx")
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(d * SR)) / SR


def env(n, attack, decay_pow=1.0):
    a = max(1, int(attack * SR))
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    e[a:] = np.linspace(1, 0, n - a) ** decay_pow
    return e


def chirp(f0, f1, d, shape="exp"):
    tt = t(d)
    if shape == "exp":
        f = f0 * (f1 / f0) ** (tt / d)
    else:
        f = f0 + (f1 - f0) * tt / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def bandpass_sweep(x, f0, f1, q=2.0):
    """Time-varying biquad band-pass (RBJ), centre sweeping f0 -> f1."""
    n = len(x)
    fc = f0 * (f1 / f0) ** (np.arange(n) / n)
    y = np.zeros(n)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        w0 = 2 * np.pi * fc[i] / SR
        alpha = np.sin(w0) / (2 * q)
        b0, b2, a0 = alpha, -alpha, 1 + alpha
        a1, a2 = -2 * np.cos(w0), 1 - alpha
        yi = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x[i], y1, yi
        y[i] = yi
    return y


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def reverb(x, mix=0.25, decay=0.45):
    out = np.concatenate([x, np.zeros(int(0.8 * SR))])
    wet = np.zeros_like(out)
    for dl, g in [(0.029, 1.0), (0.037, 0.9), (0.041, 0.85), (0.053, 0.8)]:
        d = int(dl * SR)
        buf = np.zeros_like(out)
        for i in range(d, len(out)):
            buf[i] = out[i - d] + decay * buf[i - d]
        wet += g * buf
    return (1 - mix) * out + mix * wet / 4


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def noise(d):
    return rng.standard_normal(int(d * SR))


def impact(d=1.1, big=False):
    n = int(d * SR)
    sub = chirp(140 if big else 120, 35, d) * env(n, 0.002, 2.5)
    click = lowpass(noise(d), 3000) * env(n, 0.0005, 18)
    body = lowpass(noise(d), 600) * env(n, 0.002, 6)
    x = np.tanh(2.2 * (1.0 * sub + 0.6 * click + 0.5 * body))
    return norm(reverb(x, 0.3 if big else 0.2))


def riser(d=1.2):
    n = int(d * SR)
    sweep = bandpass_sweep(noise(d), 300, 6000, q=1.5)
    tone = sum(chirp(110 * k, 880 * k, d) / k for k in (1, 2, 3))
    shape = np.linspace(0, 1, n) ** 2.2
    x = (0.8 * norm(sweep) + 0.35 * tone) * shape
    x[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    return norm(x, 0.8)


def whoosh(d=0.5):
    n = int(d * SR)
    x = bandpass_sweep(noise(d), 400, 3500, q=1.2)
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    return norm(x * e, 0.8)


def swoosh(d=0.18):
    n = int(d * SR)
    x = bandpass_sweep(noise(d), 1500, 8000, q=1.5) * env(n, 0.03, 1.5)
    x = norm(x, 0.6) + 0.25 * chirp(500, 2400, d) * env(n, 0.005, 2)
    return norm(x, 0.7)


def pop(d=0.12):
    n = int(d * SR)
    return norm(chirp(900, 180, d) * env(n, 0.001, 3), 0.9)


def ding():
    a = t(0.9)
    out = np.zeros(int(1.1 * SR))
    for start, f in [(0, 1046.5), (0.09, 1568.0)]:
        s = int(start * SR)
        tone = sum(np.sin(2 * np.pi * f * k * a) * (0.6 ** (k - 1)) for k in (1, 2, 3)) * np.exp(-a * 5)
        out[s:s + len(tone)] += tone
    return norm(reverb(out, 0.2))


def buzz(d=0.45):
    a = t(d)
    sq = np.sign(np.sin(2 * np.pi * 98 * a)) + np.sign(np.sin(2 * np.pi * 104 * a))
    return norm(lowpass(sq, 2500) * env(len(a), 0.005, 0.6), 0.7)


def tick(d=0.04):
    n = int(d * SR)
    return norm(chirp(4000, 2500, d) * env(n, 0.0005, 6), 0.6)


def heartbeat():
    out = np.zeros(int(0.9 * SR))
    for start, amp in [(0, 1.0), (0.22, 0.75)]:
        b = chirp(70, 40, 0.18) * env(int(0.18 * SR), 0.004, 3) * amp
        s = int(start * SR)
        out[s:s + len(b)] += b
    return norm(np.tanh(2 * out))


def sparkle():
    out = np.zeros(int(0.9 * SR))
    for i, f in enumerate([1318.5, 1568, 2093, 2637, 3136]):
        a = t(0.35)
        s = int(i * 0.045 * SR)
        tone = np.sin(2 * np.pi * f * a) * np.exp(-a * 12)
        out[s:s + len(tone)] += tone
    return norm(reverb(out, 0.3), 0.6)


def bed(d=60.0, bpm=112):
    n = int(d * SR)
    out = np.zeros(n + SR)
    beat = 60 / bpm
    kick = np.tanh(3 * chirp(150, 45, 0.22) * env(int(0.22 * SR), 0.002, 2.5))
    hat = lowpass(noise(0.05), 9000) - lowpass(noise(0.05), 5000)
    hat = hat * env(len(hat), 0.001, 4) * 0.25
    roots = [55.0, 55.0, 43.65, 49.0]  # A A F G
    i = 0
    tm = 0.0
    while tm < d:
        s = int(tm * SR)
        bar = int(tm / (beat * 4)) % 4
        out[s:s + len(kick)] += 0.9 * kick
        h = int((tm + beat / 2) * SR)
        out[h:h + len(hat)] += hat
        # pulsing bass: 8th notes, slightly detuned saw via harmonics
        for half in (0, 0.5):
            bs = int((tm + half * beat) * SR)
            a = t(beat / 2 * 0.9)
            f = roots[bar]
            saw = sum(np.sin(2 * np.pi * f * k * a) / k for k in range(1, 7))
            note = lowpass(saw, 500) * env(len(a), 0.005, 1.5) * 0.35
            out[bs:bs + len(note)] += note
        i += 1
        tm += beat
    fade = int(2 * SR)
    out = out[:n]
    out[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
    out[-fade:] *= np.linspace(1, 0, fade)
    return norm(out, 0.7)


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    effects = {
        "impact": impact(), "boom": impact(1.6, big=True), "riser": riser(), "whoosh": whoosh(),
        "swoosh": swoosh(), "pop": pop(), "ding": ding(), "buzz": buzz(), "tick": tick(),
        "heartbeat": heartbeat(), "sparkle": sparkle(), "bed": bed(),
    }
    tmp = tempfile.mkdtemp()
    for name, x in effects.items():
        wav = os.path.join(tmp, f"{name}.wav")
        sf.write(wav, x.astype(np.float32), SR)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-b:a", "192k", os.path.join(OUT, f"{name}.mp3")], check=True)
        print(f"{name}: {len(x) / SR:.2f}s")


if __name__ == "__main__":
    main()
