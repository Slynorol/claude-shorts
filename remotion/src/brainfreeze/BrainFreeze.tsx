import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, random, Easing } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import { T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress } from "../animated/parts";

const words = wordsData as { text: string; start: number; end: number }[];
const at = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
const W = (s: number) => T(s);
export const BF_TOTAL_FRAMES = T(timing.total + 0.9);

const S = {
  hook: 0, cold: at("cold"), shrink: at("shrink"), rush: at("rush"), alarm: at("alarm"), nerve: at("nerve"),
  blame: at("blame"), study: at("study"), artery: at("artery"), shrinkback: at("shrinkback"), fix: at("fix"),
  warm: at("warm"), end: at("end"),
};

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
/* Extra gradients                                                     */
/* ------------------------------------------------------------------ */
export const BFDefs: React.FC = () => (
  <defs>
    <radialGradient id="brain" cx="45%" cy="40%" r="65%">
      <stop offset="0%" stopColor="#ffc4d6" />
      <stop offset="100%" stopColor="#e77fa0" />
    </radialGradient>
    <radialGradient id="brainRed" cx="45%" cy="40%" r="65%">
      <stop offset="0%" stopColor="#ff8080" />
      <stop offset="100%" stopColor="#d61f2c" />
    </radialGradient>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e8fbff" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#7fd3ff" stopOpacity={0.55} />
    </linearGradient>
    <linearGradient id="cone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#e0a35a" />
      <stop offset="100%" stopColor="#b8742f" />
    </linearGradient>
    <radialGradient id="scoop" cx="40%" cy="35%" r="70%">
      <stop offset="0%" stopColor="#f0fbff" />
      <stop offset="100%" stopColor="#8fd8ff" />
    </radialGradient>
    <radialGradient id="warmGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb347" stopOpacity={0.9} />
      <stop offset="100%" stopColor="#ff7a00" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="pain" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ff2d2d" stopOpacity={0.95} />
      <stop offset="100%" stopColor="#ff2d2d" stopOpacity={0} />
    </radialGradient>
  </defs>
);

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

const HEAD =
  "M 330 1250 C 300 1000 240 700 330 520 C 410 360 560 300 680 330 C 790 360 840 450 835 600 L 900 770 " +
  "C 905 790 880 800 850 800 L 855 860 C 858 880 840 885 835 890 C 850 905 855 920 845 935 " +
  "C 830 960 835 990 810 1020 C 770 1060 720 1060 690 1060 L 700 1250 Z";

export const Brain: React.FC<{ cx: number; cy: number; s?: number; red?: number; frozen?: number; jitter?: number }> = ({
  cx, cy, s = 1, red = 0, frozen = 0, jitter = 0,
}) => (
  <g transform={`translate(${cx + jitter} ${cy}) scale(${s})`}>
    <ellipse rx={200} ry={140} fill="url(#brain)" stroke="#8a2e4c" strokeWidth={8} />
    {red > 0 && <ellipse rx={200} ry={140} fill="url(#brainRed)" opacity={red} />}
    {[-110, -40, 30, 100].map((x, i) => (
      <path key={i} d={`M ${x} -100 q 30 40 0 80 q -30 40 0 80`} stroke="#8a2e4c" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7} />
    ))}
    <path d="M -170 0 q 85 -30 170 0 q 85 30 170 0" stroke="#8a2e4c" strokeWidth={7} fill="none" opacity={0.6} />
    {frozen > 0 && (
      <g opacity={frozen}>
        <rect x={-250} y={-190} width={500} height={380} rx={40} fill="url(#ice)" stroke="#e8fbff" strokeWidth={10} />
        <path d="M -200 -150 L -120 -150 M 150 120 L 210 60" stroke="#fff" strokeWidth={12} strokeLinecap="round" />
      </g>
    )}
  </g>
);

const IceCream: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} filter="url(#soft)">
    <path d="M 0 0 L 300 -70 L 300 70 Z" fill="url(#cone)" stroke="#6b3d12" strokeWidth={8} strokeLinejoin="round" />
    <path d="M 80 -20 L 200 30 M 140 -35 L 260 20 M 120 25 L 240 -40" stroke="#6b3d12" strokeWidth={5} opacity={0.5} />
    <circle cx={-10} cy={0} r={95} fill="url(#scoop)" stroke="#2c6e94" strokeWidth={8} />
    <circle cx={-40} cy={-30} r={14} fill="#fff" opacity={0.9} />
  </g>
);

/** Vessels along the palate. width: thickness; heat: 0 cold-blue → 1 hot-red. */
const Vessels: React.FC<{ f: number; width: number; heat: number; pulse?: boolean }> = ({ f, width, heat, pulse }) => {
  const color = `hsl(${interpolate(heat, [0, 1], [210, 355])}, 85%, ${interpolate(heat, [0, 1], [60, 52])}%)`;
  const p = pulse ? 1 + 0.25 * Math.max(0, Math.sin(f / 2.2)) : 1;
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${600 + i * 10} ${838 - i * 12} C 660 ${820 - i * 14} 720 ${850 - i * 12} 820 ${836 - i * 10}`}
          stroke={color} strokeWidth={width * p * (1 - i * 0.2)} fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
};

const Head: React.FC<{
  f: number; brainRed?: number; vesselW?: number; heat?: number; pulse?: boolean; nerve?: number;
  foreheadPain?: number; tongueUp?: number; warmth?: number; frost?: number; cream?: { x: number; y: number } | null;
}> = ({ f, brainRed = 0, vesselW = 12, heat = 1, pulse = false, nerve = 0, foreheadPain = 0, tongueUp = 0, warmth = 0, frost = 0, cream = null }) => {
  const nerveLen = 620;
  const jitter = brainRed > 0.5 ? Math.sin(f * 2.3) * 6 : 0;
  return (
    <g>
      <path d={HEAD} fill="url(#skin)" stroke="#5a2e18" strokeWidth={10} filter="url(#soft)" />
      {/* brain window */}
      <Brain cx={555} cy={570} s={0.95} red={brainRed} jitter={jitter} />
      {/* mouth cavity */}
      <path d="M 580 850 C 640 820 760 820 840 860 L 840 910 C 760 940 640 940 580 905 Z" fill="#5c1220" stroke="#3a0b14" strokeWidth={6} />
      {/* palate (roof of mouth) */}
      <path d="M 580 850 C 640 820 760 820 840 860" stroke="#ff9db3" strokeWidth={14} fill="none" strokeLinecap="round" />
      <Vessels f={f} width={vesselW} heat={heat} pulse={pulse} />
      {frost > 0 && (
        <g opacity={frost}>
          {new Array(9).fill(0).map((_, i) => (
            <g key={i} transform={`translate(${620 + i * 24} ${828 - Math.abs(Math.sin(i * 1.7)) * 10})`} stroke="#ffffff" strokeWidth={3} strokeLinecap="round">
              <line x1={-7} y1={0} x2={7} y2={0} /><line x1={-4} y1={-6} x2={4} y2={6} /><line x1={-4} y1={6} x2={4} y2={-6} />
            </g>
          ))}
        </g>
      )}
      {/* tongue */}
      <path d={`M 600 ${920 - tongueUp * 50} C 660 ${880 - tongueUp * 50} 760 ${880 - tongueUp * 50} 820 ${905 - tongueUp * 35} L 820 925 C 740 940 660 940 600 920 Z`}
        fill="#ff6f8e" stroke="#a32a4a" strokeWidth={6} />
      {warmth > 0 && <ellipse cx={710} cy={850} rx={170} ry={80} fill="url(#warmGlow)" opacity={warmth} />}
      {/* trigeminal nerve: palate → forehead */}
      {nerve > 0 && (
        <path d="M 700 835 C 720 760 690 700 760 640 C 800 600 790 540 770 470"
          stroke="#ffe14d" strokeWidth={12} fill="none" strokeLinecap="round"
          strokeDasharray={`${nerveLen * nerve} ${nerveLen}`} style={{ filter: "drop-shadow(0 0 12px #ffe14d)" }} />
      )}
      {foreheadPain > 0 && (
        <g opacity={foreheadPain}>
          <circle cx={780} cy={470} r={120 + 15 * Math.sin(f / 2)} fill="url(#pain)" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M ${830 + i * 30} ${380 + i * 40} l 40 -20 l -15 30 l 45 -15`} stroke="#ff2d2d" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>
      )}
      {cream && <IceCream x={cream.x} y={cream.y} s={0.75} rot={-8} />}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 1. HOOK                                                             */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const freezeIn = spr(f, W(0.2), 10, 180);
  const shatter = W(1.32);
  const frozen = f < shatter ? freezeIn : 0;
  const panic = f >= W(2.18) ? lerp(f, W(2.18), W(2.4), 0, 1) : 0;
  const sh = shake(f, shatter, 30);
  const jitter = panic ? Math.sin(f * 2.5) * 12 : 0;
  const shards = f >= shatter && f < shatter + 20
    ? new Array(14).fill(0).map((_, i) => {
        const a = random(`sa${i}`) * Math.PI * 2;
        const d = (f - shatter) * (18 + random(`sd${i}`) * 20);
        return <rect key={i} x={540 + Math.cos(a) * d} y={760 + Math.sin(a) * d} width={34} height={22} fill="url(#ice)" stroke="#fff" strokeWidth={3}
          transform={`rotate(${(f - shatter) * 25 + i * 30} ${540 + Math.cos(a) * d} ${760 + Math.sin(a) * d})`} opacity={1 - (f - shatter) / 20} />;
      })
    : null;
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + f * 0.0015})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <BFDefs />
        <Brain cx={540} cy={760} s={1.5} frozen={frozen} red={panic} jitter={jitter} />
        {shards}
        <Burst f={f} start={shatter} x={540} y={760} size={1.6} color="#bff0ff" />
        {panic > 0 && [0, 1, 2].map((i) => (
          <path key={i} d={`M ${300 + i * 240} ${480 - (i % 2) * 40} q 20 40 0 60 q -20 -20 0 -60`} fill="#7fd3ff" opacity={0.9}
            transform={`translate(0 ${((f - W(2.18)) * 4) % 60})`} />
        ))}
      </svg>
      {f < shatter && f >= W(0.2) && <BigText text="FROZEN?" x={540} y={330} size={150} color="#bff0ff" s={freezeIn} rot={-5} />}
      {f >= shatter && f < W(2.18) && <BigText text="NOPE" x={540} y={330} size={170} color="#ff4d4d" s={spr(f, shatter, 7, 300)} rot={-6} />}
      {f >= W(2.18) && <BigText text="PANIC!" x={540} y={330} size={180} color="#ff4d4d" s={spr(f, W(2.18), 7, 300)} rot={-6 + Math.sin(f) * 3} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 2. HEAD (cold → shrink → rush → alarm → nerve → blame)              */
/* ------------------------------------------------------------------ */
const HeadScene: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  // Smooth camera: focus point + zoom keyframes
  const ks = [S.cold, S.cold + 30, S.shrink, S.shrink + 20, S.alarm, S.alarm + 15, S.nerve, S.nerve + 20, S.blame, S.blame + 15, S.study];
  const ez = { easing: Easing.inOut(Easing.cubic), extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
  const zoom = interpolate(f, ks, [1.0, 1.05, 1.05, 2.3, 2.3, 1.0, 1.0, 1.45, 1.45, 1.7, 1.75], ez);
  const fx = interpolate(f, ks, [600, 640, 640, 715, 715, 600, 600, 720, 720, 760, 760], ez);
  const fy = interpolate(f, ks, [780, 820, 820, 850, 850, 760, 760, 660, 660, 540, 540], ez);
  const sh = shake(f, S.rush + 8, 22, 14);
  const sh2 = shake(f, W(17.56), 26, 14);

  const creamX = interpolate(f, [S.cold, W(4.46)], [1300, 820], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const vesselW = interpolate(f, [S.shrink, W(7.12), W(7.4), S.rush + 6, S.rush + 16, S.alarm], [12, 12, 4, 4, 24, 20], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const heat = interpolate(f, [S.shrink, W(7.4), S.rush + 6, S.rush + 16], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const frost = interpolate(f, [W(4.46), W(5.0), S.rush + 6, S.rush + 20], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const brainRed = f >= S.alarm ? 0.4 + 0.4 * Math.abs(Math.sin(f / 4)) : 0;
  const nerve = lerp(f, W(14.48), W(16.46), 0, 1);
  const pain = f >= W(16.46) ? spr(f, W(16.46), 10, 200) : 0;

  return (
    <AbsoluteFill style={{ transform: `translate(${540 - fx * zoom + sh.x + sh2.x}px, ${760 - fy * zoom + sh.y + sh2.y}px) scale(${zoom})`, transformOrigin: "0 0" }}>
      <svg width={1080} height={1920} style={{ overflow: "visible" }}>
        <Defs />
        <BFDefs />
        <Head f={f} cream={f < S.alarm ? { x: creamX, y: 870 } : null} vesselW={vesselW} heat={heat} pulse={f >= S.rush + 16 && f < S.nerve}
          frost={frost} brainRed={f >= S.alarm && f < S.nerve ? brainRed : f >= S.nerve ? 0.25 : 0} nerve={nerve} foreheadPain={pain} />
        <Burst f={f} start={W(4.46)} x={800} y={850} size={0.7} color="#bff0ff" />
      </svg>
    </AbsoluteFill>
  );
};

/* Overlays for head scene are drawn in screen space so they stay crisp & readable. */
const HeadOverlay: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      {f >= W(4.46) && f < S.shrink && <BigText text="ICE COLD" x={540} y={330} size={150} color="#bff0ff" s={spr(f, W(4.46), 8, 260)} rot={-5} />}
      {f >= W(7.12) && f < S.rush && <Label text="BLOOD VESSELS SHRINK" x={540} y={330} s={spr(f, W(7.12))} color="#7fd3ff" />}
      {f >= W(8.92) && f < S.alarm && <BigText text="WHOOSH!" x={540} y={330} size={150} color="#ff4d4d" s={spr(f, W(8.92), 7, 300)} rot={-6} />}
      {f >= W(13.56) && f < S.nerve && <BigText text="⚠ DANGER ⚠" x={540} y={300} size={120} color="#ffe14d" s={spr(f, W(13.56), 7, 300)} opacity={Math.floor(f / 5) % 2 ? 1 : 0.6} />}
      {f >= W(14.48) && f < S.blame && <Label text="TRIGEMINAL NERVE" x={540} y={320} s={spr(f, W(14.48))} color="#ffe14d" />}
      {f >= W(18.08) && <BigText text="WRONG SPOT!" x={540} y={300} size={130} color="#ff4d4d" s={spr(f, W(18.08), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 3. STUDY (2012)                                                     */
/* ------------------------------------------------------------------ */
const Study: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const stamp = spr(f, W(19.04), 8, 240);
  const sip = f >= W(21.58);
  const people = [260, 540, 820];
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.study, S.artery, 1, 1.12)})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <BFDefs />
        {people.map((x, i) => {
          const shiver = sip ? Math.sin(f * 2 + i) * 5 : 0;
          const inS = spr(f, S.study + 6 + i * 4);
          return (
            <g key={x} transform={`translate(${x + shiver} 860) scale(${0.95 * inS})`}>
              {/* body */}
              <rect x={-110} y={110} width={220} height={260} rx={90} fill={["#4f8cff", "#ff7aa8", "#3bd16f"][i]} stroke="#000" strokeWidth={8} />
              {/* head */}
              <circle r={115} fill="url(#skin)" stroke="#5a2e18" strokeWidth={8} />
              <circle cx={-38} cy={-15} r={13} fill="#222" />
              <circle cx={38} cy={-15} r={13} fill="#222" />
              {sip ? (
                <path d="M -40 50 q 40 -25 80 0" stroke="#222" strokeWidth={9} fill="none" strokeLinecap="round" />
              ) : (
                <path d="M -35 40 q 35 30 70 0" stroke="#222" strokeWidth={9} fill="none" strokeLinecap="round" />
              )}
              {/* cup + straw */}
              <rect x={70} y={120} width={90} height={130} rx={14} fill="url(#ice)" stroke="#2c6e94" strokeWidth={6} />
              <line x1={115} y1={120} x2={20} y2={45} stroke="#ff4d4d" strokeWidth={10} strokeLinecap="round" />
              {sip && <circle cx={0} cy={-140} r={30 + 6 * Math.sin(f / 2 + i)} fill="#7fd3ff" opacity={0.85} />}
            </g>
          );
        })}
      </svg>
      <BigText text="2012" x={540} y={330} size={200} color="#FFE14D" s={stamp} rot={-6} />
      {f >= W(20.48) && <Label text="REAL EXPERIMENT" x={540} y={500} s={spr(f, W(20.48))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 4. ARTERY swell → shrink back                                       */
/* ------------------------------------------------------------------ */
const Artery: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const swell = interpolate(f, [W(24.6), W(25.2), W(26.88), W(27.4)], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const w = 70 + 120 * swell;
  const pulse = swell > 0.5 ? 1 + 0.06 * Math.sin(f / 2) : 1;
  const painLevel = swell;
  const sh = shake(f, W(25.66), 22, 12);
  // Graph of blood flow over time, drawn progressively.
  const pts = new Array(60).fill(0).map((_, i) => {
    const fr = S.artery + (i / 59) * (S.fix - S.artery);
    const v = interpolate(fr, [W(24.6), W(25.2), W(26.88), W(27.4)], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { x: 140 + i * 13.5, y: 1200 - v * 180, fr };
  });
  const drawn = pts.filter((p) => p.fr <= f);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px)` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <BFDefs />
        {/* artery tube */}
        <g transform={`translate(0 700) scale(1 ${pulse})`}>
          <path d={`M -50 0 C 300 -60 700 60 1130 0`} stroke="#7a0e1c" strokeWidth={w + 24} fill="none" strokeLinecap="round" />
          <path d={`M -50 0 C 300 -60 700 60 1130 0`} stroke="#e8343f" strokeWidth={w} fill="none" strokeLinecap="round" />
          <path d={`M -50 ${-w / 4} C 300 ${-60 - w / 4} 700 ${60 - w / 4} 1130 ${-w / 4}`} stroke="#ff9a9a" strokeWidth={w * 0.15} fill="none" strokeLinecap="round" opacity={0.6} />
          {new Array(10).fill(0).map((_, i) => {
            const x = ((i * 120 + f * (8 + swell * 14)) % 1200) - 60;
            return <ellipse key={i} cx={x} cy={Math.sin(x / 170) * 20} rx={22} ry={12} fill="#ffd0d0" opacity={0.8} />;
          })}
        </g>
        {/* blood flow graph */}
        <rect x={110} y={980} width={860} height={260} rx={24} fill="#000000aa" stroke="#ffffff55" strokeWidth={4} />
        <polyline points={drawn.map((p) => `${p.x},${p.y}`).join(" ")} stroke="#ff4d4d" strokeWidth={10} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {/* pain meter */}
        <g transform="translate(960 300)">
          <rect x={-40} y={-200} width={80} height={400} rx={40} fill="#111" stroke="#fff" strokeWidth={6} />
          <rect x={-28} y={188 - 376 * painLevel} width={56} height={376 * painLevel} rx={28} fill="#ff2d2d" />
        </g>
      </svg>
      <Label text="BRAIN ARTERY" x={420} y={330} s={spr(f, S.artery + 4)} color="#ff9a9a" />
      {f >= W(25.66) && f < S.shrinkback && <BigText text="OUCH!" x={420} y={500} size={150} color="#ff4d4d" s={spr(f, W(25.66), 7, 300)} rot={-6} />}
      {f >= W(28.18) && <BigText text="PAIN: GONE" x={480} y={500} size={120} color="#3bd16f" s={spr(f, W(28.18), 7, 300)} rot={-4} />}
      <BigText text="PAIN" x={960} y={540} size={44} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 5. FIX: tongue to roof of mouth                                     */
/* ------------------------------------------------------------------ */
const Fix: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const tongueUp = spr(f, W(30.48), 10, 160);
  const warmth = lerp(f, W(32.36), W(33.2), 0, 1);
  const frost = 1 - lerp(f, W(33.9), W(34.6), 0, 1);
  const zoom = interpolate(f, [S.fix, S.fix + 20, S.warm, S.warm + 20], [1.0, 2.1, 2.1, 2.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const fx = interpolate(f, [S.fix, S.fix + 20], [600, 715], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fy = interpolate(f, [S.fix, S.fix + 20], [780, 860], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${540 - fx * zoom}px, ${760 - fy * zoom}px) scale(${zoom})`, transformOrigin: "0 0" }}>
        <svg width={1080} height={1920} style={{ overflow: "visible" }}>
          <Defs />
          <BFDefs />
          <Head f={f} tongueUp={tongueUp} warmth={warmth} frost={frost} vesselW={12} heat={0.3 + 0.7 * warmth} />
        </svg>
      </AbsoluteFill>
      {f < S.warm && <BigText text="THE FIX:" x={540} y={300} size={140} color="#3bd16f" s={spr(f, S.fix + 4, 7, 300)} rot={-5} />}
      {f >= W(30.48) && f < S.warm && <Label text="TONGUE ↑ ROOF OF MOUTH" x={540} y={460} s={spr(f, W(30.48))} color="#ff9db3" />}
      {f >= W(32.36) && <BigText text="WARMING UP" x={540} y={300} size={120} color="#ffb347" s={spr(f, W(32.36), 7, 300)} rot={-4} />}
      {f >= W(34.18) && <Label text="FREEZE: MELTED" x={540} y={460} s={spr(f, W(34.18))} color="#3bd16f" />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 6. END                                                              */
/* ------------------------------------------------------------------ */
const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const bob = Math.sin(f / 6) * 14;
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - S.end) * 0.002})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <BFDefs />
        <g transform={`translate(540 ${820 + bob}) rotate(-90)`}>
          <IceCream x={0} y={0} s={1.6} />
        </g>
      </svg>
      {f >= W(35.86) && <BigText text="EAT SLOWER" x={540} y={330} size={130} color="#7fd3ff" s={spr(f, W(35.86), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Composition                                                         */
/* ------------------------------------------------------------------ */
const scenes: { start: number; end: number; hue: number; C: React.FC<{ f: number }>; overlay?: React.FC<{ f: number }> }[] = [
  { start: S.hook, end: S.cold, hue: 200, C: Hook },
  { start: S.cold, end: S.study, hue: 215, C: HeadScene, overlay: HeadOverlay },
  { start: S.study, end: S.artery, hue: 185, C: Study },
  { start: S.artery, end: S.fix, hue: 350, C: Artery },
  { start: S.fix, end: S.end, hue: 160, C: Fix },
  { start: S.end, end: BF_TOTAL_FRAMES, hue: 200, C: End },
];

const cutFrames = [S.cold, S.shrink, S.rush, S.alarm, S.nerve, S.blame, S.study, S.artery, S.shrinkback, S.fix, S.warm, S.end];
const punchCuts = new Set([S.cold, S.study, S.artery, S.fix, S.end]); // only real scene changes get the punch-in

export const BrainFreeze: React.FC = () => {
  const f = useCurrentFrame();
  const scene = scenes.find((s) => f >= s.start && f < s.end) ?? scenes[scenes.length - 1];
  const lastCut = [...cutFrames].filter((c) => punchCuts.has(c)).reverse().find((c) => f >= c) ?? 0;
  const Overlay = scene.overlay;
  const impacts = [W(1.32), W(4.46), W(8.92), W(17.56), W(25.66)];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <Cut f={f} start={lastCut}>
        <scene.C f={f} />
      </Cut>
      {Overlay && <Overlay f={f} />}
      <Captions f={f} words={words} />
      <Progress f={f} total={BF_TOTAL_FRAMES} />

      <Audio src={staticFile("brainfreeze/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.3} />
      {cutFrames.map((c) => (
        <Sequence key={`w${c}`} from={Math.max(0, c - 4)} durationInFrames={15}>
          <Audio src={staticFile("animated/whoosh.mp3")} volume={0.4} />
        </Sequence>
      ))}
      {impacts.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}>
          <Audio src={staticFile("animated/pop.mp3")} volume={0.8} />
        </Sequence>
      ))}
      {[W(28.18), W(34.18)].map((d) => (
        <Sequence key={`d${d}`} from={d} durationInFrames={20}>
          <Audio src={staticFile("animated/ding.mp3")} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
