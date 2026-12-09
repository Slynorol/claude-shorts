import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, random } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import {
  T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress, makeClock, SceneCut, Sfx, SpeedLines,
} from "../animated/parts";
import { Brain, BFDefs } from "../brainfreeze/BrainFreeze";
import { Face } from "../yawn/Yawn";

const words = wordsData as { text: string; start: number; end: number }[];
const w = makeClock(words);
const line = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const GOOSE_TOTAL_FRAMES = T(timing.total + 1.0);
const C = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** Forearm with goosebumps; `bumps` 0..1 raises them (staggered). */
const Arm: React.FC<{ f: number; bumps: number; y?: number; s?: number }> = ({ f, bumps, y = 860, s = 1 }) => (
  <g transform={`translate(540 ${y}) scale(${s}) rotate(-8)`} filter="url(#soft)">
    <rect x={-560} y={-170} width={1120} height={340} rx={170} fill="url(#skin)" stroke="#5a2e18" strokeWidth={10} />
    {new Array(46).fill(0).map((_, i) => {
      const x = -480 + random(`ax${i}`) * 960;
      const yy = -120 + random(`ay${i}`) * 240;
      const k = interpolate(bumps * 1.6 - random(`ad${i}`) * 0.6, [0, 1], [0, 1], C);
      return (
        <g key={i} transform={`translate(${x} ${yy})`}>
          <circle r={4 + 14 * k} fill="#e8a27a" stroke="#b9714c" strokeWidth={2 + 2 * k} />
          <line x1={0} y1={0} x2={18 * (1 - k)} y2={-6 - 26 * k} stroke="#5a2e18" strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    })}
  </g>
);

/** Skin cross-section with hair follicles; `pull` 0..1 contracts the muscles. */
const Follicles: React.FC<{ pull: number }> = ({ pull }) => (
  <g>
    <rect x={0} y={900} width={1080} height={700} fill="#f0b493" />
    <rect x={0} y={900} width={1080} height={70} fill="#f6c9a8" />
    {[220, 540, 860].map((x) => {
      const ang = interpolate(pull, [0, 1], [-50, 0]);
      const bump = 40 * pull;
      return (
        <g key={x}>
          <ellipse cx={x} cy={905} rx={90} ry={bump + 2} fill="#f6c9a8" stroke="#5a2e18" strokeWidth={6} />
          <ellipse cx={x} cy={1180} rx={34} ry={60} fill="#c9845f" stroke="#5a2e18" strokeWidth={6} />
          <g transform={`translate(${x} 1150) rotate(${ang})`}>
            <line x1={0} y1={0} x2={0} y2={-480} stroke="#3b2416" strokeWidth={14} strokeLinecap="round" />
          </g>
          {/* arrector pili muscle */}
          <path d={`M ${x + 20} 1150 Q ${x + 110 - 30 * pull} ${1080 - 10 * pull} ${x + 170 - 60 * pull} ${980 + 20 * pull}`}
            stroke="#d61f2c" strokeWidth={22 + 16 * pull} fill="none" strokeLinecap="round" />
        </g>
      );
    })}
  </g>
);

/** Side-view cat. fluff: fur stands out; arch: scared posture; tail: bottle-brush puff. */
const Cat: React.FC<{ f: number; fluff?: number; arch?: number; tail?: number; warm?: number; s?: number; x?: number }> = ({
  f, fluff = 0, arch = 0, tail = 0, warm = 0, s = 1, x = 540,
}) => {
  const cx = -30, cy = 0;
  const rx = 230 + 30 * arch, ry = 120 + 50 * arch;
  const strands = new Array(70).fill(0).map((_, i) => {
    const a = (i / 70) * Math.PI * 2;
    const px = cx + Math.cos(a) * rx, py = cy - 40 * arch * Math.max(0, -Math.sin(a)) + Math.sin(a) * ry;
    const len = 18 + 55 * fluff + 6 * Math.sin(f / 3 + i);
    return <line key={i} x1={px} y1={py} x2={px + Math.cos(a) * len} y2={py + Math.sin(a) * len} stroke="#6f7480" strokeWidth={9} strokeLinecap="round" />;
  });
  const tailW = 34 + 90 * tail;
  return (
    <g transform={`translate(${x} 1000) scale(${s})`} filter="url(#soft)">
      {warm > 0 && <ellipse cx={cx} cy={cy} rx={rx + 80} ry={ry + 80} fill="url(#warmGlow)" opacity={warm} />}
      {/* legs */}
      {[-170, -90, 70, 150].map((lx) => <rect key={lx} x={lx - 22} y={60 - 30 * arch} width={44} height={200 + 40 * arch} rx={20} fill="#9aa0ab" stroke="#3d4048" strokeWidth={7} />)}
      {/* tail */}
      <path d="M -250 -20 C -380 -60 -400 -260 -320 -330" stroke="#3d4048" strokeWidth={tailW + 14} fill="none" strokeLinecap="round" />
      <path d="M -250 -20 C -380 -60 -400 -260 -320 -330" stroke="#9aa0ab" strokeWidth={tailW} fill="none" strokeLinecap="round" />
      {tail > 0.2 && new Array(18).fill(0).map((_, i) => {
        const p = i / 17;
        const tx = interpolate(p, [0, 0.5, 1], [-250, -385, -320]);
        const ty = interpolate(p, [0, 0.5, 1], [-20, -150, -330]);
        const a = random(`ta${i}`) * Math.PI * 2;
        return <line key={i} x1={tx} y1={ty} x2={tx + Math.cos(a) * tailW * 0.75} y2={ty + Math.sin(a) * tailW * 0.75} stroke="#6f7480" strokeWidth={8} strokeLinecap="round" opacity={tail} />;
      })}
      {strands}
      <path d={`M ${cx - rx} ${cy} Q ${cx} ${cy - ry - 90 * arch} ${cx + rx} ${cy} Q ${cx} ${cy + ry} ${cx - rx} ${cy} Z`} fill="#9aa0ab" stroke="#3d4048" strokeWidth={9} />
      {/* head */}
      <g transform={`translate(${220 + 10 * arch} ${-110 - 20 * arch})`}>
        <path d="M -80 -60 L -60 -170 L -10 -90 Z M 80 -60 L 60 -170 L 10 -90 Z" fill="#9aa0ab" stroke="#3d4048" strokeWidth={8} strokeLinejoin="round" />
        <circle r={110} fill="#9aa0ab" stroke="#3d4048" strokeWidth={9} />
        {[-1, 1].map((d) => (
          <g key={d} transform={`translate(${d * 42} -15)`}>
            <ellipse rx={22 + 8 * arch} ry={26 + 8 * arch} fill="#e8f060" stroke="#222" strokeWidth={5} />
            <ellipse rx={6 + 8 * arch} ry={20} fill="#111" />
          </g>
        ))}
        <path d="M -12 30 L 12 30 L 0 44 Z" fill="#ff8fa3" />
        {arch > 0.4 ? (
          <path d="M -30 62 Q 0 40 30 62 L 22 78 L 12 66 L 0 80 L -12 66 L -22 78 Z" fill="#fff" stroke="#222" strokeWidth={4} />
        ) : (
          <path d="M -24 56 q 12 12 24 0 q 12 12 24 0" stroke="#222" strokeWidth={5} fill="none" />
        )}
        {[-1, 1].map((d) => <path key={`w${d}`} d={`M ${d * 40} 40 l ${d * 90} -10 M ${d * 40} 52 l ${d * 90} 10`} stroke="#eee" strokeWidth={3} />)}
      </g>
    </g>
  );
};

/** Fur halo behind a face (the hairy ancestor). */
const FurHalo: React.FC<{ x: number; y: number; s: number; f: number; amount: number }> = ({ x, y, s, f, amount }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={amount}>
    <ellipse rx={300} ry={330} fill="#6b3d1e" />
    {new Array(60).fill(0).map((_, i) => {
      const a = (i / 60) * Math.PI * 2;
      const r = 290 + 10 * Math.sin(i * 3);
      const len = (40 + 20 * Math.sin(f / 4 + i)) * amount;
      return <line key={i} x1={Math.cos(a) * r} y1={Math.sin(a) * r * 1.1} x2={Math.cos(a) * (r + len)} y2={Math.sin(a) * (r + len) * 1.1} stroke="#6b3d1e" strokeWidth={16} strokeLinecap="round" />;
    })}
  </g>
);

const Note: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = "#FFE14D" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={-20} cy={40} rx={28} ry={20} fill={color} stroke="#000" strokeWidth={5} transform="rotate(-20 -20 40)" />
    <rect x={2} y={-60} width={12} height={100} fill={color} stroke="#000" strokeWidth={4} />
    <path d="M 8 -60 q 40 10 40 50" stroke={color} strokeWidth={12} fill="none" />
  </g>
);

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const ancestors = f >= w("ancestors");
  const sh = shake(f, 0, 30);
  if (!ancestors) {
    return (
      <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + f * 0.003})` }}>
        <svg width={1080} height={1920}><Defs />
          <Arm f={f} bumps={lerp(f, 0, 18, 0, 1)} />
        </svg>
        <BigText text="GOOSEBUMPS" x={540} y={330} size={140} color="#FFE14D" s={spr(f, 0, 7, 300)} rot={-5} />
        {f >= w("leftover") && <Label text="A LEFTOVER?" x={540} y={1150} s={spr(f, w("leftover"))} color="#ffffff" />}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, w("ancestors"), line("cold"), 1, 1.1)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <FurHalo x={540} y={800} s={1.05} f={f} amount={spr(f, w("ancestors"), 10, 160)} />
        <Face x={540} y={800} s={1.05} hair="#6b3d1e" />
      </svg>
      <BigText text="FURRY ANCESTORS" x={540} y={300} size={110} color="#ffb347" s={spr(f, w("ancestors"), 7, 300)} rot={-4} />
    </AbsoluteFill>
  );
};

const Cold: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const pull = spr(f, w("pull"), 9, 200);
  const flakes = new Array(16).fill(0).map((_, i) => (
    <text key={i} x={random(`cx${i}`) * 1080} y={((f * (4 + random(`cs${i}`) * 4) + random(`cy${i}`) * 900) % 900)} fontSize={60} fill="#e8fbff" opacity={0.75} textAnchor="middle">✱</text>
  ));
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        {flakes}
        <Follicles pull={pull} />
      </svg>
      <BigText text="COLD!" x={540} y={300} size={170} color="#7fd3ff" s={spr(f, w("cold"), 7, 300)} rot={-5} />
      {f >= w("muscles") && <Label text="TINY MUSCLE" x={760} y={1280} s={spr(f, w("muscles"))} color="#ff9a9a" />}
      {f >= w("pull") && <Label text="HAIR STANDS UP" x={540} y={470} s={spr(f, w("pull"))} color="#FFE14D" />}
    </AbsoluteFill>
  );
};

/** Cat for fur / scared / cat lines. */
const CatScene: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const fluff = spr(f, w("fluffs"), 10, 160);
  const warm = f >= w("warm") ? lerp(f, w("warm"), w("warm") + 15, 0, 0.9) * (f < line("scared") ? 1 : 0) : 0;
  const scared = f >= line("scared");
  const arch = scared ? spr(f, w("bigger"), 8, 220) : 0;
  const tail = f >= line("cat") ? spr(f, w("puffs"), 8, 220) : 0;
  const sh = shake(f, w("bigger"), 26);
  const zoom = scared ? 1 + 0.25 * arch : 1;
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${zoom})`, transformOrigin: "540px 1000px" }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Cat f={f} fluff={Math.max(fluff, arch, tail)} arch={arch} tail={tail} warm={warm} s={1} />
      </svg>
      {!scared && f >= w("warm") && <Label text="WARM AIR TRAPPED" x={540} y={560} s={spr(f, w("warm"))} color="#ffb347" />}
      {!scared && <BigText text="FLUFF!" x={540} y={330} size={160} color="#FFE14D" s={spr(f, w("fluffs"), 7, 300)} rot={-5} />}
      {scared && f < line("cat") && f >= w("bigger") && <BigText text="LOOK BIGGER" x={540} y={330} size={130} color="#ff4d4d" s={spr(f, w("bigger"), 7, 300)} rot={-5} />}
      {f >= w("puffs") && <BigText text="BOTTLE BRUSH" x={540} y={330} size={120} color="#FFE14D" s={spr(f, w("puffs"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Us: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const furGone = 1 - lerp(f, w("lost"), w("lost") + 18, 0, 1);
  const useless = f >= line("useless");
  if (useless) {
    return (
      <AbsoluteFill style={{ transform: `scale(${1.05 + 0.04 * Math.sin(f / 2)})` }}>
        <svg width={1080} height={1920}><Defs />
          <Arm f={f} bumps={1} s={0.95} />
        </svg>
        <BigText text="BUMPY SKIN" x={540} y={330} size={150} color="#FFE14D" s={spr(f, w("bumpy"), 7, 300)} rot={-6 + Math.sin(f / 2) * 3} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <FurHalo x={540} y={820} s={1.0} f={f} amount={furGone} />
        {furGone > 0 && furGone < 1 && new Array(14).fill(0).map((_, i) => {
          const t = (f - w("lost")) * (8 + random(`fd${i}`) * 6);
          return <line key={i} x1={240 + i * 45} y1={560 + t} x2={260 + i * 45} y2={610 + t} stroke="#6b3d1e" strokeWidth={14} strokeLinecap="round" opacity={furGone} />;
        })}
        <Face x={540} y={820} s={1.0} />
      </svg>
      {f >= w("lost") && <Label text="FUR: GONE" x={330} y={330} s={spr(f, w("lost"))} color="#ff9a9a" />}
      {f >= w("kept") && <Label text="REFLEX: KEPT" x={750} y={460} s={spr(f, w("kept"))} color="#3bd16f" />}
    </AbsoluteFill>
  );
};

const Music: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const vibe = f >= w("music") ? 1 : 0;
  const notes = vibe
    ? new Array(8).fill(0).map((_, i) => {
        const p = ((f - w("music")) * 0.02 + i / 8) % 1;
        return <Note key={i} x={540 + Math.sin(i * 2.3 + p * 6) * 380} y={1300 - p * 1000} s={0.9} color={["#FFE14D", "#7fd3ff", "#ff9db3"][i % 3]} />;
      })
    : null;
  return (
    <AbsoluteFill style={{ transform: `rotate(${vibe ? Math.sin(f / 6) * 2 : 0}deg)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {notes}
        <Face x={540} y={820} s={1.05} closed={vibe ? 1 : 0} />
        {/* headphones */}
        <g opacity={spr(f, w("music"))}>
          <path d="M 270 800 C 270 420 810 420 810 800" stroke="#222" strokeWidth={34} fill="none" />
          <rect x={220} y={740} width={90} height={170} rx={34} fill="#ff4d4d" stroke="#000" strokeWidth={8} />
          <rect x={770} y={740} width={90} height={170} rx={34} fill="#ff4d4d" stroke="#000" strokeWidth={8} />
        </g>
      </svg>
      {f < w("music") && <BigText text="THE WEIRD PART" x={540} y={300} size={120} color="#ff9db3" s={spr(f, w("weird"), 7, 300)} rot={-4} />}
      {f >= w("music") && <BigText text="FROM MUSIC?!" x={540} y={300} size={140} color="#FFE14D" s={spr(f, w("music"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Dopamine: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const flood = lerp(f, w("flood"), w("dopamine") + 20, 0, 1);
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.1 * flood})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={540} cy={820} s={1.5} />
        <ellipse cx={540} cy={820} rx={330} ry={230} fill="#FFE14D" opacity={0.3 * flood + 0.08 * Math.sin(f / 3) * flood} />
        {new Array(60).fill(0).map((_, i) => {
          if (random(`dv${i}`) > flood) return null;
          const a = random(`da${i}`) * Math.PI * 2;
          const d = Math.sqrt(random(`dd${i}`));
          return <circle key={i} cx={540 + Math.cos(a) * d * 280 + Math.sin(f / 4 + i) * 6} cy={820 + Math.sin(a) * d * 190} r={11} fill="#FFE14D" stroke="#b38f00" strokeWidth={3} />;
        })}
      </svg>
      <BigText text="DOPAMINE" x={540} y={330} size={160} color="#FFE14D" s={spr(f, w("dopamine"), 7, 300)} rot={-5} />
    </AbsoluteFill>
  );
};

const Chills: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const wave = lerp(f, w("chills") - 6, w("chills") + 14, 0, 1);
  const shiver = Math.sin(f * 2.4) * 5 * wave;
  return (
    <AbsoluteFill style={{ transform: `translate(${shiver}px, 0)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={560} s={0.75} closed={1} />
        <Arm f={f} bumps={wave} y={1100} s={0.85} />
      </svg>
      {f >= w("chills") && <BigText text="CHILLS!" x={540} y={180} size={150} color="#7fd3ff" s={spr(f, w("chills"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - line("end")) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <FurHalo x={540} y={820} s={1.05} f={f} amount={spr(f, w("hairy"), 10, 160)} />
        <Face x={540} y={820} s={1.05} hair="#6b3d1e" laugh={f >= w("thank") ? 1 : 0} />
        <Burst f={f} start={w("ancestors", 2)} x={540} y={500} size={1.3} color="#ffb347" />
      </svg>
      {f >= w("thank") && <BigText text="THANKS, ANCESTORS!" x={540} y={290} size={96} color="#ffb347" s={spr(f, w("thank"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 25, C: Hook },
  { start: line("cold"), hue: 205, C: Cold },
  { start: line("fur"), hue: 30, C: CatScene },
  { start: line("us"), hue: 270, C: Us },
  { start: line("music"), hue: 300, C: Music },
  { start: line("dopamine"), hue: 50, C: Dopamine },
  { start: line("chills"), hue: 200, C: Chills },
  { start: line("end"), hue: 25, C: End },
];

export const Goosebumps: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), w("ancestors"), line("scared"), line("cat"), line("useless")];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={Math.max(...cuts.filter((c) => c <= f), 0)}>
        <scene.C f={f} />
      </SceneCut>
      <SpeedLines f={f} start={w("bigger")} />
      <SpeedLines f={f} start={w("music")} color="#FFE14D" />
      <Captions f={f} words={words} />
      <Progress f={f} total={GOOSE_TOTAL_FRAMES} />

      <Audio src={staticFile("goosebumps/voice.mp3")} />
      <Audio src={staticFile("sfx/bed.mp3")} volume={0.16} />
      {cuts.map((c) => <Sfx key={`w${c}`} name="whoosh" at={c} volume={0.45} />)}
      <Sfx name="boom" at={0} volume={0.8} />
      <Sfx name="swoosh" at={w("leftover")} />
      <Sfx name="impact" at={w("ancestors")} volume={0.7} />
      <Sfx name="tick" at={w("pull")} volume={0.6} />
      <Sfx name="pop" at={w("pull") + 3} />
      <Sfx name="sparkle" at={w("fluffs")} volume={0.5} />
      <Sfx name="riser" at={w("bigger")} volume={0.5} />
      <Sfx name="impact" at={w("bigger")} volume={0.8} />
      <Sfx name="boom" at={w("puffs")} volume={0.6} />
      <Sfx name="buzz" at={w("lost")} volume={0.35} />
      <Sfx name="ding" at={w("kept")} volume={0.5} />
      <Sfx name="pop" at={w("bumpy")} />
      <Sfx name="riser" at={w("music")} volume={0.55} />
      <Sfx name="impact" at={w("music")} volume={0.8} />
      <Sfx name="sparkle" at={w("dopamine")} volume={0.6} />
      <Sfx name="heartbeat" at={w("chills") - 10} volume={0.6} />
      <Sfx name="swoosh" at={w("chills")} />
      <Sfx name="ding" at={w("thank")} volume={0.6} />
    </AbsoluteFill>
  );
};
