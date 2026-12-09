import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, random, Easing } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import authoredWords from "./authoring_words.json";
import { T, lerp, useSpr, Background, Defs, BigText, Label, Captions, Progress, makeRetimer } from "../animated/parts";
import { Brain, BFDefs } from "../brainfreeze/BrainFreeze";

const words = wordsData as { text: string; start: number; end: number }[];
const at = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
// Beats were authored against the first (Kokoro) take; retime them onto the current voiceover.
const retime = makeRetimer(authoredWords, words);
const W = (s: number) => T(retime(s));
export const YAWN_TOTAL_FRAMES = T(timing.total + 1.0);

const S = {
  hook: 0, oxygen: at("oxygen"), test: at("test"), theory: at("theory"), ac: at("ac"), jaw: at("jaw"), air: at("air"),
  cold: at("cold"), spread: at("spread"), dog: at("dog"), womb: at("womb"), end: at("end"),
};
const C = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/** A yawn curve: ramps open over `rise` frames, holds, closes. */
const yawnCurve = (f: number, start: number, rise = 14, hold = 18, fall = 12) =>
  interpolate(f, [start, start + rise, start + rise + hold, start + rise + hold + fall], [0, 1, 1, 0], { ...C, easing: Easing.inOut(Easing.sin) });

const Cut: React.FC<{ f: number; start: number; children: React.ReactNode }> = ({ f, start, children }) => {
  const spr = useSpr();
  const p = spr(f, start, 14, 200);
  return (
    <AbsoluteFill style={{ transform: `scale(${1.18 - 0.18 * p})`, opacity: Math.min(1, (f - start + 1) / 3) }}>
      {children}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

export const Face: React.FC<{
  x: number; y: number; s?: number; open?: number; closed?: number; hair?: string; mask?: number; pack?: number;
  /** cheeks inflated with held air */ puff?: number; /** fingers pinching nose */ pinch?: number;
  /** happy laugh */ laugh?: number; /** wide eyes + small O mouth */ shock?: number; /** feeding tube */ tube?: number;
  /** cartoon popping eyes */ popEyes?: number;
}> = ({ x, y, s = 1, open = 0, closed, hair = "#3b2416", mask = 0, pack = 0, puff = 0, pinch = 0, laugh = 0, shock = 0, tube = 0, popEyes = 0 }) => {
  const shut = laugh > 0.5 ? 1 : closed ?? Math.min(1, open * 1.2);
  const stretch = open * 40;
  const eyeScale = 1 + 0.25 * shock + 0.9 * popEyes;
  const ol = "#5a2e18";
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${-4 * open})`} filter="url(#soft)">
      <circle cx={-232} cy={10} r={48} fill="url(#skin)" stroke={ol} strokeWidth={8} />
      <circle cx={232} cy={10} r={48} fill="url(#skin)" stroke={ol} strokeWidth={8} />
      <ellipse cx={0} cy={stretch / 2} rx={230 + 30 * puff} ry={265 + stretch / 2} fill="url(#skin)" stroke={ol} strokeWidth={9} />
      {puff > 0 && [-1, 1].map((d) => <circle key={d} cx={d * 150} cy={90} r={50 + 25 * puff} fill="#ff4d6d" opacity={0.35 * puff} />)}
      {laugh > 0 && [-1, 1].map((d) => <circle key={d} cx={d * 150} cy={70} r={42} fill="#ff6f8e" opacity={0.4 * laugh} />)}
      <path d="M -225 -40 C -230 -230 -90 -290 0 -285 C 110 -290 235 -220 225 -40 C 190 -150 90 -190 -10 -180 C -110 -175 -190 -140 -225 -40 Z" fill={hair} />
      {/* brows */}
      {[-1, 1].map((d) => (
        <path key={d} d={`M ${d * 45} ${-110 - open * 22} q ${d * 40} -18 ${d * 85} 0`} stroke={hair} strokeWidth={14} fill="none" strokeLinecap="round" />
      ))}
      {/* eyes */}
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(${d * 85} ${-40 - popEyes * 30}) scale(${eyeScale})`}>
          {laugh > 0.5 ? (
            <path d="M -36 10 q 36 -36 72 0" stroke={ol} strokeWidth={10} fill="none" strokeLinecap="round" />
          ) : shut < 0.85 ? (
            <>
              <ellipse rx={40} ry={40 * (1 - shut) + 3} fill="#fff" stroke={ol} strokeWidth={6} />
              <circle r={Math.max(2, 18 * (1 - shut))} fill="#222" />
            </>
          ) : (
            <path d="M -38 0 q 38 22 76 0" stroke={ol} strokeWidth={9} fill="none" strokeLinecap="round" />
          )}
          {shut > 0.85 && open > 0.6 && <ellipse cx={d * 34} cy={22} rx={6} ry={10} fill="#7fd3ff" />}
        </g>
      ))}
      {/* nose (only when something interacts with it) */}
      {(pinch > 0 || tube > 0) && <ellipse cx={0} cy={40} rx={34} ry={42} fill="url(#skin)" stroke={ol} strokeWidth={7} />}
      {/* mouth */}
      {laugh > 0.05 ? (
        <path d={`M -95 95 Q 0 ${95 + 150 * laugh} 95 95 Z`} fill="#3a0b14" stroke={ol} strokeWidth={8} strokeLinejoin="round" />
      ) : shock > 0.05 ? (
        <ellipse cx={0} cy={130} rx={30} ry={20 + 25 * shock} fill="#3a0b14" stroke={ol} strokeWidth={8} />
      ) : puff > 0.05 ? (
        <path d="M -40 125 q 40 -10 80 0" stroke={ol} strokeWidth={11} fill="none" strokeLinecap="round" />
      ) : open < 0.05 ? (
        <path d="M -45 120 q 45 22 90 0" stroke={ol} strokeWidth={9} fill="none" strokeLinecap="round" />
      ) : (
        <g transform={`translate(0 ${115 + open * 45})`}>
          <ellipse rx={45 + 30 * open} ry={10 + 100 * open} fill="#3a0b14" stroke={ol} strokeWidth={8} />
          {open > 0.3 && <ellipse cx={0} cy={60 * open} rx={40 * open} ry={30 * open} fill="#ff6f8e" />}
          <rect x={-(35 + 20 * open)} y={-(10 + 100 * open) + 2} width={(35 + 20 * open) * 2} height={14} rx={6} fill="#fff" />
        </g>
      )}
      {pinch > 0 && (
        <g opacity={pinch}>
          {[-1, 1].map((d) => (
            <ellipse key={d} cx={d * (60 - 18 * pinch)} cy={48} rx={30} ry={56} fill="url(#skin)" stroke={ol} strokeWidth={7} transform={`rotate(${d * -15} ${d * 50} 48)`} />
          ))}
          <path d="M -60 100 C -80 200 -40 280 40 330" stroke="url(#skin)" strokeWidth={60} fill="none" strokeLinecap="round" />
        </g>
      )}
      {tube > 0 && (
        <g opacity={tube}>
          <path d="M 22 52 C 60 80 120 60 160 120 C 210 200 260 230 330 260" stroke="#e8f4ff" strokeWidth={14} fill="none" strokeLinecap="round" />
          <rect x={10} y={70} width={60} height={24} rx={6} fill="#f4e7c5" transform="rotate(20 40 82)" />
        </g>
      )}
      {mask > 0 && (
        <g opacity={mask} transform={`translate(0 ${140 + open * 40})`}>
          <path d="M -110 0 Q 0 -110 110 0 Q 0 120 -110 0 Z" fill="#bff0d0" fillOpacity={0.75} stroke="#1f8a4c" strokeWidth={8} />
          <path d="M -110 0 L -235 -70 M 110 0 L 235 -70" stroke="#1f8a4c" strokeWidth={8} />
          <path d="M 0 60 C 0 160 120 170 200 230" stroke="#1f8a4c" strokeWidth={16} fill="none" />
        </g>
      )}
      {pack > 0 && (
        <g opacity={pack} transform={`translate(0 ${-175 - (1 - pack) * 80})`}>
          <rect x={-130} y={-50} width={260} height={100} rx={34} fill="#7fd3ff" stroke="#2c6e94" strokeWidth={8} />
          <path d="M -80 -10 l 10 14 l 10 -14 M 60 -10 l 10 14 l 10 -14" stroke="#fff" strokeWidth={6} fill="none" />
        </g>
      )}
    </g>
  );
};

const Dog: React.FC<{ x: number; y: number; s?: number; open?: number }> = ({ x, y, s = 1, open = 0 }) => {
  const ol = "#3d2210";
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${-6 * open})`} filter="url(#soft)">
      <ellipse cx={-185} cy={10} rx={60} ry={130} fill="#6b3d1e" stroke={ol} strokeWidth={8} transform="rotate(18 -185 10)" />
      <ellipse cx={185} cy={10} rx={60} ry={130} fill="#6b3d1e" stroke={ol} strokeWidth={8} transform="rotate(-18 185 10)" />
      <ellipse rx={200} ry={215} fill="#c98a4b" stroke={ol} strokeWidth={9} />
      <ellipse cx={0} cy={90 + open * 20} rx={120} ry={90 + open * 25} fill="#f1d3a8" stroke={ol} strokeWidth={8} />
      {[-1, 1].map((d) =>
        open > 0.5 ? (
          <path key={d} d={`M ${d * 75 - 28} -50 q 28 18 56 0`} stroke={ol} strokeWidth={9} fill="none" strokeLinecap="round" />
        ) : (
          <circle key={d} cx={d * 75} cy={-50} r={22} fill="#222" />
        ),
      )}
      <ellipse cx={0} cy={45} rx={40} ry={28} fill="#222" />
      {open > 0.05 ? (
        <g transform={`translate(0 ${120 + open * 30})`}>
          <ellipse rx={35 + 25 * open} ry={10 + 75 * open} fill="#3a0b14" stroke={ol} strokeWidth={6} />
          <ellipse cy={45 * open} rx={30 * open} ry={30 * open} fill="#ff6f8e" />
        </g>
      ) : (
        <path d="M -40 115 q 20 20 40 0 q 20 20 40 0" stroke={ol} strokeWidth={7} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

const O2: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <circle cx={-26} r={34} fill="#ff4d4d" stroke="#000" strokeWidth={5} />
    <circle cx={26} r={34} fill="#ff4d4d" stroke="#000" strokeWidth={5} />
    <text x={0} y={12} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={34} fill="#fff">O2</text>
  </g>
);

const Thermo: React.FC<{ x: number; y: number; v: number }> = ({ x, y, v }) => {
  const col = `hsl(${interpolate(v, [0, 1], [205, 0])}, 85%, 55%)`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-34} y={-260} width={68} height={300} rx={34} fill="#111" stroke="#fff" strokeWidth={6} />
      <circle cy={60} r={60} fill={col} stroke="#fff" strokeWidth={6} />
      <rect x={-20} y={30 - 270 * v} width={40} height={270 * v + 10} rx={20} fill={col} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = interpolate(f, [W(0.5), W(2.3), W(2.9)], [0, 1, 0.9], C);
  const zoom = lerp(f, 0, S.oxygen, 1.0, 1.25);
  const count = f < W(1.0) ? "3" : f < W(1.6) ? "2" : f < W(2.2) ? "1" : "";
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={800} s={1.35} open={open} />
      </svg>
      {count && <BigText key={count} text={count} x={540} y={300} size={220} color="#FFE14D" s={spr(f, count === "3" ? 0 : count === "2" ? W(1.0) : W(1.6), 7, 300)} />}
      {!count && <BigText text="TOO LATE" x={540} y={300} size={150} color="#ff4d4d" s={spr(f, W(2.2), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Oxygen: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = yawnCurve(f, W(4.72), 10, 50, 12);
  const mols = new Array(10).fill(0).map((_, i) => {
    const start = W(4.72) + i * 5;
    const p = lerp(f, start, start + 26, 0, 1);
    const sx = random(`ox${i}`) < 0.5 ? -80 : 1160;
    const sy = 400 + random(`oy${i}`) * 700;
    const x = interpolate(p, [0, 1], [sx, 540]);
    const y = interpolate(p, [0, 1], [sy, 1000]);
    return p > 0 && p < 1 ? <O2 key={i} x={x} y={y} s={1.1 - 0.6 * p} /> : null;
  });
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={820} s={1.15} open={open} />
        {mols}
      </svg>
      <Label text="OLD THEORY" x={540} y={260} s={spr(f, W(3.28))} color="#ffffff" />
      {f >= W(6.5) && <BigText text="+ OXYGEN?" x={540} y={410} size={100} color="#ff4d4d" s={spr(f, W(6.5), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Test: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = yawnCurve(f, W(10.12), 10, 26, 10);
  const stamp = spr(f, W(10.88), 8, 260);
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.test, S.theory, 1, 1.12)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <g filter="url(#soft)">
          <rect x={790} y={1000} width={150} height={360} rx={60} fill="#2ecc71" stroke="#0f5b30" strokeWidth={9} />
          <rect x={835} y={950} width={60} height={60} rx={10} fill="#999" stroke="#333" strokeWidth={6} />
          <text x={865} y={1200} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={56} fill="#fff">O2</text>
        </g>
        <Face x={470} y={800} s={1.05} open={open} mask={spr(f, S.test + 4)} />
        {f >= W(10.88) && (
          <g transform={`translate(540 760) scale(${2.2 - 1.2 * stamp}) rotate(-12)`} opacity={stamp}>
            <rect x={-330} y={-95} width={660} height={190} rx={20} fill="none" stroke="#ff2d2d" strokeWidth={22} />
            <text x={0} y={52} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={140} fill="#ff2d2d">BUSTED</text>
          </g>
        )}
      </svg>
      <Label text="100% PURE OXYGEN" x={540} y={260} s={spr(f, W(8.92))} color="#2ecc71" />
      {f >= W(10.32) && f < W(10.88) && <BigText text="STILL YAWNING" x={540} y={410} size={100} color="#FFE14D" s={spr(f, W(10.32), 7, 300)} />}
    </AbsoluteFill>
  );
};

const Theory: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const wob = f >= W(13.54) ? Math.sin(f * 0.9) * 6 : 0;
  return (
    <AbsoluteFill style={{ transform: `rotate(${wob * 0.4}deg) scale(${lerp(f, S.theory, S.ac, 1, 1.15)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={540} cy={820} s={1.4} />
      </svg>
      <BigText text="NEW THEORY" x={540} y={300} size={115} color="#FFE14D" s={spr(f, W(12.32), 7, 300)} rot={-5} />
      {f >= W(13.54) && <BigText text="?!" x={540 + wob * 3} y={820} size={320} color="#fff" s={spr(f, W(13.54), 6, 300)} rot={wob} />}
    </AbsoluteFill>
  );
};

const AC: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const inS = spr(f, W(15.28), 10, 180);
  const wind = new Array(7).fill(0).map((_, i) => {
    const off = ((f * 14 + i * 60) % 420);
    return <path key={i} d={`M ${300 + i * 80} ${1080 + off * 0.2} q 20 ${40 + off * 0.3} 0 ${80 + off * 0.4}`} stroke="#bff0ff" strokeWidth={10} fill="none" strokeLinecap="round" opacity={inS * (1 - off / 420)} />;
  });
  const flakes = new Array(14).fill(0).map((_, i) => {
    const x = 160 + random(`fx${i}`) * 760;
    const y = 300 + ((f * (3 + random(`fs${i}`) * 3) + random(`fy${i}`) * 1200) % 1200);
    return <text key={i} x={x} y={y} fontSize={50} fill="#e8fbff" opacity={inS * 0.8} textAnchor="middle">✱</text>;
  });
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {flakes}
        <Brain cx={540} cy={760} s={1.2} />
        <g transform={`translate(540 ${1010 + (1 - inS) * 300})`} opacity={inS} filter="url(#soft)">
          <rect x={-300} y={-70} width={600} height={140} rx={30} fill="#f4f7fa" stroke="#000" strokeWidth={9} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={-250} y1={-30 + i * 22} x2={250} y2={-30 + i * 22} stroke="#9fb3c8" strokeWidth={8} />)}
          <circle cx={250} cy={-40} r={10} fill="#3bd16f" />
        </g>
        {wind}
      </svg>
      <Label text="BRAIN AIR CONDITIONER" x={540} y={300} s={spr(f, W(15.28))} color="#7fd3ff" />
    </AbsoluteFill>
  );
};

const Jaw: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = interpolate(f, [S.jaw, W(18.16)], [0, 1], C);
  const flow = lerp(f, W(18.98), W(19.4), 0, 1);
  const dash = (f * 18) % 120;
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.jaw, S.air, 1.05, 1.2)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={820} s={1.2} open={open} />
        {[-1, 1].map((d) => (
          <path key={d} d={`M ${540 + d * 150} 1200 C ${540 + d * 330} 1050 ${540 + d * 330} 650 ${540 + d * 120} 470`}
            stroke="#ff2d2d" strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray="60 60" strokeDashoffset={d * -dash + 0}
            opacity={flow} style={{ filter: "drop-shadow(0 0 10px #ff2d2d)" }} />
        ))}
      </svg>
      {f >= W(17.68) && <BigText text="STRETCH!" x={540} y={290} size={150} color="#FFE14D" s={spr(f, W(17.68), 7, 300)} rot={-5} />}
      {f >= W(18.98) && <Label text="BLOOD PUMPING ↑" x={540} y={440} s={spr(f, W(18.98))} color="#ff9a9a" />}
    </AbsoluteFill>
  );
};

const Air: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = yawnCurve(f, S.air, 8, 90, 14);
  const cool = lerp(f, W(22.42), W(24.2), 0, 1);
  const streams = new Array(6).fill(0).map((_, i) => {
    const p = ((f - S.air) * 0.03 + i / 6) % 1;
    const x = interpolate(p, [0, 1], [180 + i * 140, 540]);
    const y = interpolate(p, [0, 1], [1450, 1020]);
    return f >= W(21.16) ? <circle key={i} cx={x} cy={y} r={26 * (1 - p) + 6} fill="#bff0ff" opacity={0.85 * (1 - p * 0.6)} /> : null;
  });
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={460} y={830} s={1.0} open={open} />
        {streams}
        <Thermo x={900} y={760} v={1 - cool * 0.7} />
      </svg>
      {f >= W(21.16) && f < W(22.42) && <BigText text="GULP!" x={460} y={300} size={160} color="#7fd3ff" s={spr(f, W(21.16), 7, 300)} rot={-5} />}
      {f >= W(22.42) && <BigText text="BRAIN TEMP ↓" x={540} y={300} size={110} color="#7fd3ff" s={spr(f, W(22.42), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Cold: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const pack = spr(f, W(26.66), 10, 160);
  const bars = spr(f, W(28.02), 12, 120);
  const fewer = spr(f, W(28.82), 8, 200);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={700} s={0.95} pack={pack} />
        {f >= W(28.02) && (
          <g transform="translate(0 0)" opacity={bars}>
            <rect x={200} y={1260 - 300 * bars} width={260} height={300 * bars} rx={18} fill="#ff4d4d" stroke="#000" strokeWidth={8} />
            <rect x={620} y={1260 - 70 * fewer} width={260} height={70 * fewer} rx={18} fill="#7fd3ff" stroke="#000" strokeWidth={8} />
            <line x1={150} y1={1262} x2={930} y2={1262} stroke="#fff" strokeWidth={8} />
          </g>
        )}
      </svg>
      <Label text="REAL STUDY" x={540} y={230} s={spr(f, W(25.14))} color="#ffffff" />
      {f >= W(28.02) && <Label text="NO PACK" x={330} y={1310} s={bars} color="#ff9a9a" />}
      {f >= W(28.02) && <Label text="COLD PACK" x={750} y={1310} s={bars} color="#7fd3ff" />}
    </AbsoluteFill>
  );
};

const Spread: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const hairs = ["#3b2416", "#d9a441", "#111", "#8a3a1a", "#555", "#3b2416", "#d9a441", "#111", "#8a3a1a"];
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {new Array(9).fill(0).map((_, i) => {
          const r = Math.floor(i / 3), c = i % 3;
          const x = 200 + c * 340, y = 430 + r * 380;
          const d = Math.abs(r - 1) + Math.abs(c - 1);
          const start = W(30.02) + d * 9;
          return <Face key={i} x={x} y={y} s={0.48 * spr(f, S.spread + i * 2)} open={yawnCurve(f, start, 8, 20, 10)} hair={hairs[i]} />;
        })}
      </svg>
      {f >= W(30.48) && <BigText text="CONTAGIOUS" x={540} y={170} size={120} color="#3bd16f" s={spr(f, W(30.48), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const DogScene: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.dog, S.womb, 1, 1.1)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={290} y={820} s={0.72} open={yawnCurve(f, W(33.3), 10, 24, 10)} />
        <Dog x={800} y={840} s={0.78} open={yawnCurve(f, W(34.02), 10, 28, 10)} />
      </svg>
      {f >= W(34.02) && <BigText text="CAUGHT IT!" x={540} y={330} size={130} color="#FFE14D" s={spr(f, W(34.02), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Womb: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = yawnCurve(f, W(36.08), 10, 24, 10);
  const grain = new Array(70).fill(0).map((_, i) => {
    const a = Math.PI / 2 + (random(`ga${i}-${Math.floor(f / 3)}`) - 0.5) * 1.2;
    const d = 150 + random(`gd${i}-${Math.floor(f / 3)}`) * 650;
    return <circle key={i} cx={540 + Math.cos(a) * d} cy={260 + Math.sin(a) * d} r={3 + random(`gr${i}`) * 4} fill="#fff" opacity={0.12} />;
  });
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.womb, S.end, 1, 1.12)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <path d="M 540 260 L 980 1060 A 900 900 0 0 1 100 1060 Z" fill="#0d0d0d" stroke="#444" strokeWidth={6} />
        {grain}
        <g transform="translate(560 780)" opacity={spr(f, S.womb + 2)} style={{ filter: "grayscale(1) brightness(1.4) contrast(0.9)" }}>
          <path d="M 40 60 C 220 80 240 300 60 330 C -80 350 -140 230 -60 150" fill="#bdbdbd" />
          <Face x={-40} y={-40} s={0.42} open={open} hair="#bdbdbd" />
        </g>
        <text x={160} y={330} fontFamily="Montserrat" fontWeight={800} fontSize={36} fill="#9ad">ULTRASOUND</text>
      </svg>
      <Label text="INSIDE THE WOMB" x={540} y={1200} s={spr(f, W(36.68))} color="#ffffff" />
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = interpolate(f, [W(38.6), W(39.3)], [0, 1], C);
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - S.end) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={820} s={1.4} open={open} />
      </svg>
      {f >= W(38.88) && <BigText text="DID YOU YAWN?" x={540} y={300} size={96} color="#FFE14D" s={spr(f, W(38.88), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Composition                                                         */
/* ------------------------------------------------------------------ */
const scenes: { start: number; end: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: S.hook, end: S.oxygen, hue: 250, C: Hook },
  { start: S.oxygen, end: S.test, hue: 0, C: Oxygen },
  { start: S.test, end: S.theory, hue: 150, C: Test },
  { start: S.theory, end: S.ac, hue: 280, C: Theory },
  { start: S.ac, end: S.jaw, hue: 195, C: AC },
  { start: S.jaw, end: S.air, hue: 350, C: Jaw },
  { start: S.air, end: S.cold, hue: 205, C: Air },
  { start: S.cold, end: S.spread, hue: 220, C: Cold },
  { start: S.spread, end: S.dog, hue: 140, C: Spread },
  { start: S.dog, end: S.womb, hue: 30, C: DogScene },
  { start: S.womb, end: S.end, hue: 230, C: Womb },
  { start: S.end, end: YAWN_TOTAL_FRAMES, hue: 250, C: End },
];

export const Yawn: React.FC = () => {
  const f = useCurrentFrame();
  const scene = scenes.find((s) => f >= s.start && f < s.end) ?? scenes[scenes.length - 1];
  const impacts = [W(2.2), W(10.88), W(13.54), W(17.68), W(34.02)];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <Cut f={f} start={scene.start}>
        <scene.C f={f} />
      </Cut>
      <Captions f={f} words={words} />
      <Progress f={f} total={YAWN_TOTAL_FRAMES} />

      <Audio src={staticFile("yawn/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.3} />
      {scenes.slice(1).map((s) => (
        <Sequence key={`w${s.start}`} from={Math.max(0, s.start - 4)} durationInFrames={15}>
          <Audio src={staticFile("animated/whoosh.mp3")} volume={0.4} />
        </Sequence>
      ))}
      {impacts.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}>
          <Audio src={staticFile("animated/pop.mp3")} volume={0.8} />
        </Sequence>
      ))}
      {[0, W(1.0), W(1.6)].map((t) => (
        <Sequence key={`t${t}`} from={t} durationInFrames={3}>
          <Audio src={staticFile("animated/tick.mp3")} volume={0.7} />
        </Sequence>
      ))}
      <Sequence from={W(28.82)} durationInFrames={20}>
        <Audio src={staticFile("animated/ding.mp3")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
