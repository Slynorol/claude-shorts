import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, random, Easing } from "remotion";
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
export const SLOWMO_TOTAL_FRAMES = T(timing.total + 1.0);
const C = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
const Clock: React.FC<{ x: number; y: number; s?: number; angle: number }> = ({ x, y, s = 1, angle }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#soft)">
    <circle r={200} fill="#fff" stroke="#000" strokeWidth={14} />
    {new Array(12).fill(0).map((_, i) => (
      <line key={i} x1={0} y1={-170} x2={0} y2={-145} stroke="#000" strokeWidth={10} transform={`rotate(${i * 30})`} />
    ))}
    <line x1={0} y1={0} x2={0} y2={-100} stroke="#000" strokeWidth={14} strokeLinecap="round" transform={`rotate(${angle / 12})`} />
    <line x1={0} y1={20} x2={0} y2={-160} stroke="#ff2d2d" strokeWidth={8} strokeLinecap="round" transform={`rotate(${angle})`} />
    <circle r={14} fill="#ff2d2d" />
  </g>
);

/** Stick figure with a round head; `flail` animates limbs. */
const Person: React.FC<{ x: number; y: number; s?: number; rot?: number; flail?: number; f: number }> = ({ x, y, s = 1, rot = 0, flail = 0, f }) => {
  const a = Math.sin(f / 2) * 40 * flail;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} filter="url(#soft)">
      <line x1={0} y1={0} x2={0} y2={120} stroke="#4f8cff" strokeWidth={34} strokeLinecap="round" />
      <line x1={0} y1={20} x2={-90} y2={-40 + a} stroke="url(#skin)" strokeWidth={22} strokeLinecap="round" />
      <line x1={0} y1={20} x2={90} y2={-40 - a} stroke="url(#skin)" strokeWidth={22} strokeLinecap="round" />
      <line x1={0} y1={120} x2={-60} y2={230 - a * 0.5} stroke="#333" strokeWidth={24} strokeLinecap="round" />
      <line x1={0} y1={120} x2={60} y2={230 + a * 0.5} stroke="#333" strokeWidth={24} strokeLinecap="round" />
      <circle cx={0} cy={-60} r={52} fill="url(#skin)" stroke="#5a2e18" strokeWidth={7} />
      <ellipse cx={0} cy={-45} rx={12} ry={16 * flail + 4} fill="#3a0b14" />
      {[-1, 1].map((d) => <circle key={d} cx={d * 18} cy={-72} r={9} fill="#fff" stroke="#222" strokeWidth={3} />)}
      {/* wrist display */}
      <rect x={-104} y={-54 + a} width={30} height={22} rx={5} fill="#111" stroke="#4fd1ff" strokeWidth={3} />
    </g>
  );
};

const Tower: React.FC<{ top: number }> = ({ top }) => (
  <g>
    {/* lattice */}
    <rect x={160} y={top} width={160} height={1500 - top} fill="none" stroke="#9fb3c8" strokeWidth={10} />
    {new Array(Math.floor((1500 - top) / 110)).fill(0).map((_, i) => (
      <path key={i} d={`M 160 ${top + i * 110} L 320 ${top + (i + 1) * 110} M 320 ${top + i * 110} L 160 ${top + (i + 1) * 110}`} stroke="#9fb3c8" strokeWidth={6} />
    ))}
    <rect x={150} y={top - 20} width={420} height={26} rx={6} fill="#c8d3de" stroke="#000" strokeWidth={6} />
    {/* net */}
    <path d="M 420 1420 Q 640 1520 860 1420" stroke="#ffffff" strokeWidth={10} fill="#ffffff22" />
    {new Array(8).fill(0).map((_, i) => <line key={i} x1={440 + i * 55} y1={1420} x2={470 + i * 48} y2={1470} stroke="#fff" strokeWidth={4} opacity={0.6} />)}
  </g>
);

const WristDisplay: React.FC<{ f: number; s?: number; fast?: boolean }> = ({ f, s = 1, fast = true }) => {
  const n = fast ? Math.floor(random(`n${f}`) * 90 + 10) : 42;
  return (
    <g transform={`translate(540 860) scale(${s})`} filter="url(#soft)">
      <rect x={-120} y={-420} width={240} height={840} rx={60} fill="#333" />
      <rect x={-260} y={-200} width={520} height={400} rx={60} fill="#1a1a1a" stroke="#000" strokeWidth={12} />
      <rect x={-220} y={-160} width={440} height={320} rx={30} fill="#06210d" />
      <text x={0} y={70} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={200} fill="#3bff7a" opacity={fast ? 0.6 + 0.4 * random(`o${f}`) : 1}
        style={{ filter: "drop-shadow(0 0 12px #3bff7a)" }}>{n}</text>
    </g>
  );
};

const FilmStrip: React.FC<{ f: number; frames: number; y: number; speed: number; color?: string }> = ({ f, frames, y, speed, color = "#FFE14D" }) => {
  const wdt = 1400 / frames;
  return (
    <g>
      <rect x={-100} y={y - 120} width={1300} height={240} fill="#111" />
      {new Array(frames + 2).fill(0).map((_, i) => {
        const x = ((i * wdt - f * speed) % (wdt * (frames + 2)) + wdt * (frames + 2)) % (wdt * (frames + 2)) - wdt;
        return (
          <g key={i}>
            <rect x={x + 8} y={y - 80} width={wdt - 16} height={160} rx={10} fill={color} opacity={0.85} />
            <rect x={x + wdt / 2 - 10} y={y - 110} width={20} height={16} rx={4} fill="#fff" />
            <rect x={x + wdt / 2 - 10} y={y + 94} width={20} height={16} rx={4} fill="#fff" />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const slow = interpolate(f, [w("slow") - 4, w("slow") + 20], [1, 0.08], C);
  // integrate clock speed so the hand decelerates smoothly
  let angle = 0;
  for (let i = 0; i < f; i++) angle += 9 * interpolate(i, [w("slow") - 4, w("slow") + 20], [1, 0.08], C);
  const ghosts = f >= w("slow") ? [3, 2, 1] : [];
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + f * 0.002})`, filter: `saturate(${0.5 + 0.5 * slow})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {ghosts.map((g) => <g key={g} opacity={0.12 * (4 - g)} transform={`translate(${-g * 18} 0)`}><Face x={540} y={980} s={0.8} shock={1} /></g>)}
        <Face x={540} y={980} s={0.8} shock={1} />
        <Clock x={540} y={420} s={0.9} angle={angle} />
      </svg>
      {f >= w("slow") && <BigText text="S L O W . . ." x={540} y={1680} size={100} color="#7fd3ff" s={spr(f, w("slow"), 10, 120)} />}
      {f >= w("scary") && <BigText text="SCARY MOMENT" x={540} y={720 - 40} size={90} color="#ff4d4d" s={spr(f, w("scary"), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Question: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <g transform={`translate(540 860) scale(${spr(f, line("q") + 2)})`} filter="url(#soft)">
          <rect x={-230} y={-300} width={460} height={600} rx={30} fill="#f4f7fa" stroke="#000" strokeWidth={10} />
          <rect x={-90} y={-330} width={180} height={70} rx={16} fill="#9fb3c8" stroke="#000" strokeWidth={8} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={-170} y1={-180 + i * 110} x2={170} y2={-180 + i * 110} stroke="#9fb3c8" strokeWidth={12} strokeLinecap="round" />)}
          <path d="M -170 -200 l 30 30 l 50 -60" stroke="#3bd16f" strokeWidth={14} fill="none" opacity={0} />
        </g>
      </svg>
      <BigText text="IS IT REAL?" x={540} y={300} size={150} color="#FFE14D" s={spr(f, w("real"), 7, 300)} rot={-5} />
    </AbsoluteFill>
  );
};

const Drop: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const start = w("dropped");
  const land = w("net");
  const p = interpolate(f, [start, land], [0, 1], { ...C, easing: Easing.in(Easing.quad) });
  const bounce = f > land ? Math.sin((f - land) / 2.5) * 30 * Math.exp(-(f - land) / 10) : 0;
  const y = interpolate(p, [0, 1], [250, 1380]) - bounce;
  const x = interpolate(p, [0, 1], [450, 640]);
  const sh = shake(f, land, 30);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Tower top={330} />
        {p > 0.05 && p < 1 && new Array(5).fill(0).map((_, i) => <line key={i} x1={x - 60 + i * 30} y1={y - 260} x2={x - 60 + i * 30} y2={y - 120} stroke="#fff" strokeWidth={6} opacity={0.5} />)}
        <Person x={x} y={y} s={0.9} f={f} flail={p > 0 && p < 1 ? 1 : 0.2} rot={p * 20} />
      </svg>
      <BigText text="100 FT" x={850} y={330} size={130} color="#FFE14D" s={spr(f, line("drop") + 2, 7, 300)} rot={-6} />
      {f >= w("net") && <Label text="INTO A NET" x={640} y={1560 - 300} s={spr(f, w("net"))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

const Watch: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const testScene = f >= line("test");
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, line("watch"), line("result"), 1, 1.15)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <WristDisplay f={f} s={1.1} />
      </svg>
      {!testScene && f >= w("flashing") && <BigText text="TOO FAST TO READ" x={540} y={300} size={100} color="#3bff7a" s={spr(f, w("flashing"), 7, 300)} rot={-4} />}
      {testScene && <BigText text="READ IT MID-FALL?" x={540} y={300} size={96} color="#FFE14D" s={spr(f, line("test") + 2, 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Result: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const p = spr(f, w("couldn't"), 8, 260);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <WristDisplay f={f} s={0.9} />
        <g transform={`translate(540 860) scale(${2.2 - 1.2 * p}) rotate(-12)`} opacity={p}>
          <circle r={260} fill="none" stroke="#ff2d2d" strokeWidth={36} />
          <line x1={-180} y1={-180} x2={180} y2={180} stroke="#ff2d2d" strokeWidth={36} strokeLinecap="round" />
        </g>
      </svg>
      <BigText text="NOPE" x={540} y={300} size={190} color="#ff4d4d" s={p} rot={-6} />
    </AbsoluteFill>
  );
};

const Guess: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const real = spr(f, w("fall") , 12, 120);
  const felt = spr(f, w("third"), 10, 120);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <rect x={180} y={1200 - 420 * real} width={280} height={420 * real} rx={20} fill="#9fb3c8" stroke="#000" strokeWidth={8} />
        <rect x={620} y={1200 - 570 * felt} width={280} height={570 * felt} rx={20} fill="#ff4d4d" stroke="#000" strokeWidth={8} />
        <line x1={130} y1={1202} x2={950} y2={1202} stroke="#fff" strokeWidth={8} />
      </svg>
      <BigText text="HOW LONG?" x={540} y={300} size={140} color="#ffffff" s={spr(f, w("asked"), 7, 300)} rot={-4} />
      <Label text="REAL" x={320} y={1270} s={real} color="#9fb3c8" />
      <Label text="FELT" x={760} y={1270} s={felt} color="#ff9a9a" />
      {f >= w("third") && <BigText text="+⅓ LONGER" x={760} y={540} size={90} color="#FFE14D" s={spr(f, w("third"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Memory: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const amyg = f >= line("amygdala");
  const replay = f >= line("replay");
  const glow = amyg ? 0.6 + 0.4 * Math.sin(f / 3) : 0;
  const recBlink = Math.floor(f / 8) % 2 === 0;
  if (replay) {
    return (
      <AbsoluteFill>
        <svg width={1080} height={1920}><Defs /><BFDefs />
          <FilmStrip f={f} frames={9} y={820} speed={3} />
          <g transform="translate(540 820)" opacity={0.9}>
            <circle r={110} fill="#000000aa" />
            <path d="M -35 -55 L 60 0 L -35 55 Z" fill="#fff" />
          </g>
        </svg>
        <BigText text="REPLAY" x={540} y={300} size={160} color="#FFE14D" s={spr(f, w("replay"), 7, 300)} rot={-5} />
        {f >= w("longer", 2) && <BigText text="FEELS LONGER" x={540} y={1150} size={110} color="#ff9a9a" s={spr(f, w("longer", 2), 7, 300)} rot={-4} />}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={540} cy={700} s={1.35} />
        {amyg && (
          <g>
            <ellipse cx={600} cy={760} rx={46} ry={30} fill="#FFE14D" stroke="#8a6d00" strokeWidth={6} />
            <ellipse cx={600} cy={760} rx={90} ry={70} fill="#FFE14D" opacity={0.3 * glow} />
            <FilmStrip f={f} frames={Math.round(lerp(f, w("records"), w("detail") + 10, 4, 14))} y={1130} speed={6} color="#7fd3ff" />
            {recBlink && <circle cx={150} cy={480} r={22} fill="#ff2d2d" />}
            <text x={190} y={496} fill="#ff2d2d" fontFamily="Montserrat" fontWeight={800} fontSize={48}>REC</text>
          </g>
        )}
      </svg>
      {!amyg && <BigText text="IT'S MEMORY" x={540} y={300} size={140} color="#FFE14D" s={spr(f, w("memory"), 7, 300)} rot={-5} />}
      {!amyg && f >= w("trick") && <Label text="A BRAIN TRICK" x={540} y={1050} s={spr(f, w("trick"))} color="#ffffff" />}
      {amyg && f >= w("amygdala") && <Label text="AMYGDALA" x={800} y={600} s={spr(f, w("amygdala"))} color="#FFE14D" />}
      {amyg && f >= w("detail") && <BigText text="EXTRA DETAIL" x={540} y={300} size={130} color="#7fd3ff" s={spr(f, w("detail"), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const ghosts = [4, 3, 2, 1];
  const sway = Math.sin(f / 10) * 120;
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - line("end")) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {ghosts.map((g) => (
          <g key={g} opacity={0.14 * (5 - g)}>
            <Face x={540 + Math.sin((f - g * 5) / 10) * 120} y={860} s={0.8} shock={1} />
          </g>
        ))}
        <Face x={540 + sway} y={860} s={0.8} shock={1} />
      </svg>
      <BigText text="SLOW MOTION" x={540} y={300} size={140} color="#FFE14D" s={spr(f, w("motion"), 7, 300)} rot={-5} />
      {f >= w("over") && <Label text="...AFTER IT'S OVER" x={540} y={450} s={spr(f, w("over"))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 230, C: Hook },
  { start: line("q"), hue: 200, C: Question },
  { start: line("drop"), hue: 210, C: Drop },
  { start: line("watch"), hue: 140, C: Watch },
  { start: line("result"), hue: 350, C: Result },
  { start: line("guess"), hue: 260, C: Guess },
  { start: line("memory"), hue: 290, C: Memory },
  { start: line("end"), hue: 230, C: End },
];

export const SlowMo: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), line("test"), line("amygdala"), line("replay")];
  const flicker = new Array(14).fill(0).map((_, i) => w("flashing") + i * 3);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={Math.max(...cuts.filter((c) => c <= f), 0)}>
        <scene.C f={f} />
      </SceneCut>
      <SpeedLines f={f} start={w("net")} />
      <SpeedLines f={f} start={w("couldn't")} color="#ff4d4d" />
      <Captions f={f} words={words} />
      <Progress f={f} total={SLOWMO_TOTAL_FRAMES} />

      <Audio src={staticFile("slowmo/voice.mp3")} />
      <Audio src={staticFile("sfx/bed.mp3")} volume={0.15} />
      {cuts.map((c) => <Sfx key={`w${c}`} name="whoosh" at={c} volume={0.45} />)}
      <Sfx name="heartbeat" at={2} volume={0.7} />
      <Sfx name="boom" at={w("slow")} volume={0.6} />
      <Sfx name="heartbeat" at={w("scary")} volume={0.6} />
      <Sfx name="swoosh" at={w("real")} />
      <Sfx name="riser" at={w("net")} volume={0.6} />
      <Sfx name="impact" at={w("net")} volume={0.9} />
      {flicker.map((t) => <Sfx key={`t${t}`} name="tick" at={t} volume={0.45} />)}
      <Sfx name="riser" at={w("couldn't")} volume={0.5} />
      <Sfx name="buzz" at={w("couldn't")} volume={0.5} />
      <Sfx name="impact" at={w("couldn't")} volume={0.6} />
      <Sfx name="pop" at={w("fall")} />
      <Sfx name="swoosh" at={w("third")} />
      <Sfx name="ding" at={w("third") + 4} volume={0.5} />
      <Sfx name="impact" at={w("memory")} volume={0.7} />
      <Sfx name="sparkle" at={w("amygdala")} volume={0.5} />
      <Sfx name="swoosh" at={w("replay")} />
      <Sfx name="boom" at={w("motion")} volume={0.6} />
    </AbsoluteFill>
  );
};
