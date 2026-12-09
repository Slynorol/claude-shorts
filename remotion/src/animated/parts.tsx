import React from "react";
import { interpolate, spring, useVideoConfig, random, Sequence, Audio, staticFile } from "remotion";
import wordsData from "./words.json";

export const FPS = 30;
export const T = (s: number) => Math.round(s * FPS);

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const useSpr = () => {
  const { fps } = useVideoConfig();
  return (f: number, start: number, damping = 12, stiffness = 140) =>
    spring({ frame: f - start, fps, config: { damping, stiffness, mass: 0.6 } });
};

export const lerp = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], clamp);

/** Deterministic screen shake that decays after `start`. */
export const shake = (f: number, start: number, strength = 26, len = 12) => {
  const t = f - start;
  if (t < 0 || t > len) return { x: 0, y: 0 };
  const k = (1 - t / len) * strength;
  return { x: (random(`sx${start}-${t}`) - 0.5) * 2 * k, y: (random(`sy${start}-${t}`) - 0.5) * 2 * k };
};

/* ------------------------------------------------------------------ */
/* Background                                                          */
/* ------------------------------------------------------------------ */

export const Background: React.FC<{ f: number; hue: number }> = ({ f, hue }) => {
  const dots = new Array(26).fill(0).map((_, i) => {
    const x = random(`bx${i}`) * 1080;
    const y = ((random(`by${i}`) * 1920 - f * (0.6 + random(`bs${i}`) * 1.4)) % 1920 + 1920) % 1920;
    const r = 2 + random(`br${i}`) * 5;
    return <circle key={i} cx={x} cy={y} r={r} fill="white" opacity={0.08 + random(`bo${i}`) * 0.12} />;
  });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="bg" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor={`hsl(${hue}, 55%, 22%)`} />
          <stop offset="100%" stopColor={`hsl(${hue + 20}, 60%, 5%)`} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#bg)" />
      {dots}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Shared gradients (rendered once per SVG)                            */
/* ------------------------------------------------------------------ */

export const Defs: React.FC = () => (
  <defs>
    <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd3b0" />
      <stop offset="100%" stopColor="#d98b5f" />
    </linearGradient>
    <linearGradient id="bone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#d9cfb8" />
      <stop offset="45%" stopColor="#fffaf0" />
      <stop offset="100%" stopColor="#bfb197" />
    </linearGradient>
    <radialGradient id="fluid" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stopColor="#7fe3ff" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#1d8fd6" stopOpacity={0.75} />
    </radialGradient>
    <radialGradient id="bubble" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#d8f6ff" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0.8} />
    </radialGradient>
    <radialGradient id="redglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ff3b3b" stopOpacity={0.9} />
      <stop offset="100%" stopColor="#ff3b3b" stopOpacity={0} />
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#000" floodOpacity="0.45" />
    </filter>
  </defs>
);

/* ------------------------------------------------------------------ */
/* Fist (stylised, with optional x-ray bones)                          */
/* ------------------------------------------------------------------ */

export const Fist: React.FC<{
  x: number; y: number; s?: number; xray?: number; squeeze?: number; glow?: number;
}> = ({ x, y, s = 1, xray = 0, squeeze = 0, glow = 0 }) => {
  const fingers = [0, 1, 2, 3];
  const outline = "#5a2e18";
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-300 -330)`} filter="url(#soft)">
      {glow > 0 && <circle cx={300} cy={300} r={260} fill="url(#redglow)" opacity={glow} />}
      {/* palm */}
      <rect x={95} y={250} width={410} height={330} rx={110} fill="url(#skin)" stroke={outline} strokeWidth={9} />
      {/* folded fingers */}
      {fingers.map((i) => {
        const fx = 100 + i * 100;
        const lift = squeeze * (i % 2 === 0 ? 10 : -6);
        return (
          <g key={i}>
            <rect x={fx} y={150 + lift} width={98} height={200} rx={48} fill="url(#skin)" stroke={outline} strokeWidth={9} />
            <path d={`M ${fx + 22} ${215 + lift} q 27 -14 54 0`} stroke={outline} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.55} />
          </g>
        );
      })}
      {/* thumb */}
      <rect x={60} y={360} width={330} height={110} rx={55} fill="url(#skin)" stroke={outline} strokeWidth={9} transform={`rotate(-8 225 415)`} />
      {/* x-ray layer */}
      {xray > 0 && (
        <g opacity={xray}>
          <rect x={80} y={130} width={440} height={470} rx={110} fill="#0a2a3a" opacity={0.85} />
          {fingers.map((i) => {
            const fx = 149 + i * 100;
            return (
              <g key={i}>
                <rect x={fx - 20} y={175} width={40} height={130} rx={20} fill="#e8f6ff" />
                <circle cx={fx} cy={175} r={28} fill="#e8f6ff" />
                <rect x={fx - 22} y={330} width={44} height={230} rx={22} fill="#cfe9f7" />
                <circle cx={fx} cy={325} r={30} fill="#e8f6ff" />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Burst / pop effect                                                  */
/* ------------------------------------------------------------------ */

export const Burst: React.FC<{ f: number; start: number; x: number; y: number; size?: number; color?: string }> = ({
  f, start, x, y, size = 1, color = "#ffe14d",
}) => {
  const t = f - start;
  if (t < 0 || t > 18) return null;
  const p = t / 18;
  const r = (40 + p * 220) * size;
  const op = 1 - p;
  const rays = new Array(12).fill(0).map((_, i) => {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const r1 = r * 0.55, r2 = r * 1.05;
    return (
      <line key={i} x1={x + Math.cos(a) * r1} y1={y + Math.sin(a) * r1} x2={x + Math.cos(a) * r2} y2={y + Math.sin(a) * r2}
        stroke={color} strokeWidth={14 * size * (1 - p)} strokeLinecap="round" />
    );
  });
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r * 0.8} fill="none" stroke="white" strokeWidth={10 * size * (1 - p)} />
      {t < 3 && <circle cx={x} cy={y} r={r * 0.6} fill="white" opacity={0.9} />}
      {rays}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Text elements                                                       */
/* ------------------------------------------------------------------ */

export const BigText: React.FC<{
  text: string; x: number; y: number; size: number; color?: string; s?: number; rot?: number; opacity?: number;
}> = ({ text, x, y, size: wanted, color = "#fff", s = 1, rot = 0, opacity = 1 }) => {
  // Shrink headlines that would run off the 1080px frame (Montserrat 800 caps ~0.74em per char).
  const room = 2 * Math.min(x, 1080 - x) - 70;
  const size = Math.min(wanted, room / (Math.max(text.length, 1) * 0.74));
  return (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s}) rotate(${rot}deg)`,
      fontFamily: "Montserrat", fontWeight: 800, fontSize: size, color, whiteSpace: "nowrap", opacity,
      WebkitTextStroke: `${Math.round(size / 9)}px #000`, paintOrder: "stroke fill",
      textShadow: "0 10px 30px rgba(0,0,0,0.6)", letterSpacing: -1,
    }}
  >
    {text}
  </div>
  );
};

export const Label: React.FC<{ text: string; x: number; y: number; s: number; color: string }> = ({ text, x, y, s, color }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s})`,
      background: color, color: "#000", fontFamily: "Montserrat", fontWeight: 800, fontSize: 46,
      padding: "12px 28px", borderRadius: 999, border: "6px solid #000", boxShadow: "0 12px 0 #000",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

/* ------------------------------------------------------------------ */
/* Karaoke captions                                                    */
/* ------------------------------------------------------------------ */

type W = { text: string; start: number; end: number };
const words = wordsData as W[];

const paginate = (words: W[]): W[][] => {
  const out: W[][] = [];
  let cur: W[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const punct = /[.,?!]$/.test(w.text);
    const gap = next ? next.start - w.end : 1;
    if (cur.length >= 3 || punct || gap > 0.3 || !next) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
};
const defaultPages = paginate(words);
const pageCache = new WeakMap<W[], W[][]>();

export const Captions: React.FC<{ f: number; words?: W[] }> = ({ f, words: custom }) => {
  let pages = defaultPages;
  if (custom) {
    if (!pageCache.has(custom)) pageCache.set(custom, paginate(custom));
    pages = pageCache.get(custom)!;
  }
  const spr = useSpr();
  const t = f / FPS;
  const idx = pages.findIndex((p, i) => t >= p[0].start && (i === pages.length - 1 || t < pages[i + 1][0].start));
  if (idx < 0) return null;
  const page = pages[idx];
  const enter = spr(f, T(page[0].start), 10, 220);
  return (
    <div
      style={{
        position: "absolute", left: 0, right: 0, top: 1360, display: "flex", justifyContent: "center",
        flexWrap: "wrap", gap: "0 44px", padding: "0 50px", transform: `scale(${0.75 + 0.25 * enter})`,
      }}
    >
      {page.map((w, i) => {
        const active = t >= w.start && (i === page.length - 1 ? true : t < page[i + 1].start);
        const pop = active ? 1 + 0.06 * spr(f, T(w.start), 8, 300) : 1;
        return (
          <span
            key={i}
            style={{
              fontFamily: "Montserrat", fontWeight: 800, fontSize: 104, textTransform: "uppercase",
              color: active ? "#FFE14D" : "#FFFFFF", WebkitTextStroke: "14px #000", paintOrder: "stroke fill",
              display: "inline-block", transform: `scale(${pop})`, textShadow: "0 12px 0 rgba(0,0,0,0.55)",
              lineHeight: 1.15,
            }}
          >
            {w.text.replace(/[.,?!]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

export const Progress: React.FC<{ f: number; total: number }> = ({ f, total }) => (
  <div style={{ position: "absolute", left: 0, bottom: 0, height: 14, width: `${(f / total) * 100}%`, background: "#FFE14D" }} />
);

/* ------------------------------------------------------------------ */
/* Retiming                                                            */
/* ------------------------------------------------------------------ */

/**
 * Animation beats are authored against one voiceover's word timings. When the
 * voice is regenerated, map an authored time onto the new recording by
 * interpolating between matching word starts (both lists follow the same script).
 */
export const makeRetimer = (authored: W[], actual: W[]) => {
  const n = Math.min(authored.length, actual.length);
  const a = authored.slice(0, n).map((w) => w.start);
  const b = actual.slice(0, n).map((w) => w.start);
  return (s: number) => {
    if (n < 2) return s;
    if (s <= a[0]) return b[0] + (s - a[0]);
    for (let i = 0; i < n - 1; i++) {
      if (s <= a[i + 1]) {
        const span = a[i + 1] - a[i] || 1e-6;
        return b[i] + ((s - a[i]) / span) * (b[i + 1] - b[i]);
      }
    }
    return b[n - 1] + (s - a[n - 1]);
  };
};

/* ------------------------------------------------------------------ */
/* Word-anchored beats                                                 */
/* ------------------------------------------------------------------ */

const normWord = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, "");

/**
 * Returns a lookup giving the frame a word starts at in the voiceover, so
 * animation beats stay in sync whatever the take's pacing.
 *   const at = makeClock(words); at("pop") ; at("pop", 2) ; at("pop", 1, 0.2)
 * Throws on a missing word so a broken beat fails the render instead of drifting.
 */
export const makeClock = (words: W[]) => {
  const toks = words.map((w) => normWord(w.text));
  return (word: string, n = 1, offset = 0) => {
    const target = normWord(word);
    let c = 0;
    for (let i = 0; i < toks.length; i++) {
      if (toks[i] === target && ++c === n) return T(words[i].start + offset);
    }
    throw new Error(`Word "${word}" (#${n}) not found in voiceover`);
  };
};

/** Quick punch-in on every scene change. */
export const SceneCut: React.FC<{ f: number; start: number; children: React.ReactNode }> = ({ f, start, children }) => {
  const spr = useSpr();
  const p = spr(f, start, 14, 200);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${1.12 - 0.12 * p})`}}>
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Sound effects (remotion/public/sfx, made by scripts/make_sfx.py)    */
/* ------------------------------------------------------------------ */

export type SfxName =
  | "impact" | "boom" | "riser" | "whoosh" | "swoosh" | "pop" | "ding" | "buzz" | "tick" | "heartbeat" | "sparkle";

const SFX_LEN: Record<SfxName, number> = {
  impact: 1.9, boom: 2.4, riser: 1.2, whoosh: 0.5, swoosh: 0.2, pop: 0.15, ding: 1.9, buzz: 0.5, tick: 0.05, heartbeat: 0.9, sparkle: 1.7,
};

/** Play an effect so that it *lands* on frame `at` (risers start early and peak on `at`). */
export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number }> = ({ name, at, volume = 0.7 }) => {
  const lead = name === "riser" ? T(SFX_LEN.riser) : name === "whoosh" ? 5 : 0;
  const from = Math.max(0, at - lead);
  return (
    <Sequence from={from} durationInFrames={T(SFX_LEN[name]) + 2} layout="none">
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} />
    </Sequence>
  );
};

/** Radial speed lines that burst out on an impact frame (no full-screen flash). */
export const SpeedLines: React.FC<{ f: number; start: number; cx?: number; cy?: number; color?: string }> = ({
  f, start, cx = 540, cy = 860, color = "#ffffff",
}) => {
  const t = f - start;
  if (t < 0 || t > 12) return null;
  const p = t / 12;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {new Array(28).fill(0).map((_, i) => {
        const a = (i / 28) * Math.PI * 2 + random(`sl${start}${i}`) * 0.2;
        const r1 = 520 + p * 300 + random(`slr${i}`) * 120;
        const r2 = r1 + 240;
        return (
          <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2}
            stroke={color} strokeWidth={10 * (1 - p)} strokeLinecap="round" opacity={0.7 * (1 - p)} />
        );
      })}
    </svg>
  );
};
