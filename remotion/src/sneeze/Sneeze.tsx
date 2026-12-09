import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, random } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import { T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress, makeClock, SceneCut } from "../animated/parts";
import { BFDefs } from "../brainfreeze/BrainFreeze";
import { Face } from "../yawn/Yawn";

const words = wordsData as { text: string; start: number; end: number }[];
const w = makeClock(words);
const line = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const SNEEZE_TOTAL_FRAMES = T(timing.total + 1.0);

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
const Neck: React.FC<{ x: number; y: number; crack?: number }> = ({ x, y, crack = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-110} y={0} width={220} height={420} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} />
    {crack > 0 && (
      <g opacity={crack}>
        <circle cx={0} cy={140} r={120} fill="url(#redglow)" />
        <path d="M -60 90 L -10 140 L -40 170 L 20 220 L 0 250" stroke="#ff2d2d" strokeWidth={12} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    )}
  </g>
);

/** Airway tube (throat / windpipe), optional tear. */
const Tube: React.FC<{ x: number; y: number; s?: number; rings?: boolean; tear?: number; f: number; color?: string }> = ({
  x, y, s = 1, rings = false, tear = 0, f, color = "#ff9db3",
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#soft)">
    <rect x={-150} y={-500} width={300} height={1000} rx={60} fill={color} stroke="#8a2e4c" strokeWidth={10} />
    <rect x={-90} y={-500} width={180} height={1000} fill="#5c1220" opacity={0.55} />
    {rings && new Array(11).fill(0).map((_, i) => <rect key={i} x={-150} y={-470 + i * 90} width={300} height={34} rx={14} fill="#ffd6e0" opacity={0.9} />)}
    {tear > 0 && (
      <g transform={`translate(40 -40) scale(${tear})`}>
        <path d="M -30 -110 L 10 -60 L -25 -20 L 20 30 L -15 70 L 15 120 L 60 70 L 30 20 L 70 -30 L 35 -70 Z" fill="#14040a" stroke="#ff2d2d" strokeWidth={8} />
        {new Array(6).fill(0).map((_, i) => {
          const p = ((f * 0.05 + i / 6) % 1);
          return <circle key={i} cx={30 + p * 160} cy={-60 + i * 25} r={12 * (1 - p)} fill="#bff0ff" opacity={1 - p} />;
        })}
      </g>
    )}
  </g>
);

const Gauge: React.FC<{ x: number; y: number; v: number; s?: number }> = ({ x, y, v, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={150} fill="#111" stroke="#fff" strokeWidth={10} />
    <path d="M -110 50 A 120 120 0 0 1 0 -120" fill="none" stroke="#3bd16f" strokeWidth={22} />
    <path d="M 0 -120 A 120 120 0 0 1 110 50" fill="none" stroke="#ff3b3b" strokeWidth={22} />
    <line x1={0} y1={0} x2={0} y2={-115} stroke="#FFE14D" strokeWidth={14} strokeLinecap="round" transform={`rotate(${interpolate(v, [0, 1], [-110, 110])})`} />
    <circle r={18} fill="#FFE14D" />
  </g>
);

const Spray: React.FC<{ f: number; start: number; x: number; y: number }> = ({ f, start, x, y }) => {
  const t = f - start;
  if (t < 0 || t > 40) return null;
  return (
    <g>
      {new Array(40).fill(0).map((_, i) => {
        const a = (random(`sa${i}`) - 0.5) * 2.2 + Math.PI / 2;
        const sp = 18 + random(`sp${i}`) * 30;
        const d = t * sp * (1 - t / 90);
        return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d * 0.6} r={6 + random(`sr${i}`) * 10} fill="#bff0ff" opacity={(1 - t / 40) * 0.9} />;
      })}
    </g>
  );
};

const Stamp: React.FC<{ f: number; start: number; x: number; y: number; text: string }> = ({ f, start, x, y, text }) => {
  const spr = useSpr();
  if (f < start) return null;
  const p = spr(f, start, 9, 260);
  return (
    <g transform={`translate(${x} ${y}) scale(${2.2 - 1.2 * p}) rotate(-12)`} opacity={p}>
      <rect x={-290} y={-95} width={580} height={190} rx={20} fill="none" stroke="#ff2d2d" strokeWidth={22} />
      <text x={0} y={52} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={140} fill="#ff2d2d">{text}</text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const puff = lerp(f, 0, w("rip"), 0.2, 1);
  const crack = f >= w("rip") ? spr(f, w("rip"), 8, 260) : 0;
  const sh = shake(f, w("rip"), 34, 14);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + f * 0.002})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Neck x={540} y={1000} crack={crack} />
        <Face x={540} y={720} s={1.05} pinch={1} puff={puff} closed={0.2} />
        <Burst f={f} start={w("rip")} x={540} y={1140} size={1.3} color="#ff4d4d" />
      </svg>
      {f >= w("rip") && <BigText text="RIIIP!" x={540} y={260} size={170} color="#ff4d4d" s={spr(f, w("rip"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Build: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const fill = lerp(f, line("build"), line("exit"), 0, 1);
  const breathe = 1 + 0.25 * fill + 0.02 * Math.sin(f / 2);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <path d="M 260 1450 C 240 1050 300 650 540 620 C 780 650 840 1050 820 1450 Z" fill="url(#skin)" stroke="#5a2e18" strokeWidth={10} filter="url(#soft)" />
        <rect x={515} y={600} width={50} height={300} rx={20} fill="#ff9db3" stroke="#8a2e4c" strokeWidth={6} />
        {[-1, 1].map((d) => (
          <ellipse key={d} cx={540 + d * 140} cy={1050} rx={110 * breathe} ry={220 * breathe} fill={`hsl(${interpolate(fill, [0, 1], [340, 0])}, 80%, 65%)`} stroke="#8a2e4c" strokeWidth={8} />
        ))}
        <Gauge x={860} y={450} v={fill} s={0.85} />
      </svg>
      <Label text="PRESSURE BUILDING" x={420} y={330} s={spr(f, w("pressure"))} color="#ff9a9a" />
    </AbsoluteFill>
  );
};

const Exit: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const open = lerp(f, w("escape") - 6, w("escape"), 0, 1);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={760} s={1.1} open={open} closed={1} />
        <Spray f={f} start={w("escape")} x={540} y={950} />
        <Burst f={f} start={w("escape")} x={540} y={950} size={1.2} color="#bff0ff" />
      </svg>
      {f >= w("escape") && <BigText text="ACHOO!" x={540} y={300} size={180} color="#7fd3ff" s={spr(f, w("escape"), 7, 300)} rot={-6} />}
      {f >= w("nose") && <Label text="NOSE" x={300} y={760} s={spr(f, w("nose"))} color="#ffffff" />}
      {f >= w("mouth") && <Label text="MOUTH" x={800} y={1000} s={spr(f, w("mouth"))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

const Block: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const pinch = spr(f, w("pinch"), 10, 200);
  const nowhere = f >= line("nowhere");
  const puff = nowhere ? 1 : lerp(f, w("clamp"), line("nowhere"), 0.1, 0.8);
  const jitter = nowhere ? Math.sin(f * 2.2) * 8 : 0;
  // pressure particles trapped in the head
  const dots = nowhere
    ? new Array(26).fill(0).map((_, i) => {
        const sp = 9 + random(`v${i}`) * 9;
        const bx = ((random(`x${i}`) * 300 + f * sp) % 600);
        const by = ((random(`y${i}`) * 400 + f * sp * 0.8) % 800);
        const x = 240 + (bx < 300 ? bx : 600 - bx) * 2;
        const y = 380 + (by < 400 ? by : 800 - by) * 1.4;
        return <circle key={i} cx={x} cy={y} r={14} fill="#ff4d4d" opacity={0.85} />;
      })
    : null;
  return (
    <AbsoluteFill style={{ transform: `translate(${jitter}px, 0)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={760} s={1.2} pinch={pinch} puff={puff} closed={nowhere ? 0.6 : 0} />
        {dots}
        {nowhere && <Gauge x={880} y={1220} v={0.95 + 0.05 * Math.sin(f)} s={0.6} />}
      </svg>
      {f >= w("clamp") && !nowhere && <BigText text="BLOCKED" x={540} y={290} size={150} color="#ff4d4d" s={spr(f, w("clamp"), 7, 300)} rot={-5} />}
      {nowhere && <BigText text="NOWHERE TO GO" x={540} y={290} size={100} color="#FFE14D" s={spr(f, line("nowhere") + 2, 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Case: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const popped = f >= line("pop");
  const sh = shake(f, w("pop"), 36, 16);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${popped ? lerp(f, line("pop"), line("tear"), 1.1, 1.3) : 1})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Neck x={540} y={980} crack={popped ? spr(f, w("pop"), 8, 260) : 0} />
        <Face x={540} y={700} s={1.0} pinch={1} puff={popped ? 0.3 : 1} shock={popped ? 1 : 0} />
        <Burst f={f} start={w("pop")} x={540} y={1120} size={1.4} />
      </svg>
      {!popped && <BigText text="2018" x={540} y={250} size={190} color="#FFE14D" s={spr(f, w("2018"), 8, 240)} rot={-6} />}
      {!popped && f >= w("england") && <Label text="ENGLAND" x={540} y={420} s={spr(f, w("england"))} color="#ffffff" />}
      {popped && f >= w("pop") && <BigText text="POP!" x={540} y={260} size={190} color="#ff4d4d" s={spr(f, w("pop"), 7, 300)} rot={-8} />}
    </AbsoluteFill>
  );
};

const Tear: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, line("tear"), line("hospital"), 1, 1.15)})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Tube f={f} x={540} y={850} s={0.95} tear={spr(f, w("torn"), 8, 220)} />
      </svg>
      <Label text="BACK OF THE THROAT" x={540} y={300} s={spr(f, line("tear") + 4)} color="#ff9db3" />
      {f >= w("torn") && <BigText text="TORN" x={540} y={460} size={170} color="#ff4d4d" s={spr(f, w("torn"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Hospital: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const days = Math.max(1, Math.min(7, 1 + Math.floor(lerp(f, w("week"), w("tube"), 0, 6.99))));
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <rect x={140} y={1050} width={800} height={120} rx={30} fill="#e9eef3" stroke="#000" strokeWidth={8} />
        <rect x={140} y={1170} width={40} height={150} fill="#9fb3c8" />
        <rect x={900} y={1170} width={40} height={150} fill="#9fb3c8" />
        <Face x={460} y={760} s={0.95} tube={spr(f, w("tube"))} closed={0.7} />
        <g transform="translate(860 560)">
          <rect x={-120} y={-130} width={240} height={260} rx={24} fill="#fff" stroke="#000" strokeWidth={8} />
          <rect x={-120} y={-130} width={240} height={70} rx={24} fill="#ff4d4d" />
          <text x={0} y={90} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={130} fill="#111">{days}</text>
        </g>
      </svg>
      {f >= w("swallow") && f < w("week") && <BigText text="CAN'T SWALLOW" x={540} y={300} size={110} color="#ff4d4d" s={spr(f, w("swallow"), 7, 300)} rot={-4} />}
      {f >= w("week") && <BigText text={`DAY ${days}`} x={540} y={300} size={150} color="#FFE14D" s={spr(f, w("week"), 7, 300)} rot={-4} />}
      {f >= w("tube") && <Label text="FEEDING TUBE" x={430} y={1250} s={spr(f, w("tube"))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

const Case2: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Tube f={f} x={540} y={900} s={0.85} rings tear={spr(f, w("hole"), 8, 220) * 0.8} color="#ffb3c6" />
      </svg>
      <BigText text="2023" x={540} y={260} size={190} color="#FFE14D" s={spr(f, w("2023"), 8, 240)} rot={-6} />
      {f >= w("windpipe") && <Label text="WINDPIPE" x={540} y={430} s={spr(f, w("windpipe"))} color="#ffb3c6" />}
    </AbsoluteFill>
  );
};

const Myth: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const pop = f >= w("eyes") && f < w("myth") ? spr(f, w("eyes"), 6, 260) : 0;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={820} s={1.2} popEyes={pop} shock={pop > 0 ? 1 : 0} />
        <Stamp f={f} start={w("myth")} x={540} y={820} text="MYTH" />
      </svg>
      {f >= w("eyes") && f < w("myth") && <BigText text="EYES POP OUT?" x={540} y={290} size={110} color="#FFE14D" s={spr(f, w("eyes"), 7, 300)} rot={-4} />}
      {f >= w("myth") && <BigText text="NOPE" x={540} y={290} size={170} color="#3bd16f" s={spr(f, w("myth"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const go = w("let");
  const open = lerp(f, go - 5, go + 2, 0, 1);
  const sh = shake(f, go + 2, 28);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={800} s={1.3} open={open} closed={1} puff={f < go ? lerp(f, line("end"), go, 0, 0.6) : 0} />
        <Spray f={f} start={go + 2} x={540} y={1000} />
        <Burst f={f} start={go + 2} x={540} y={1000} size={1.5} color="#bff0ff" />
      </svg>
      {f >= go && <BigText text="LET IT OUT!" x={540} y={290} size={140} color="#7fd3ff" s={spr(f, go, 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 350, C: Hook },
  { start: line("build"), hue: 0, C: Build },
  { start: line("exit"), hue: 200, C: Exit },
  { start: line("block"), hue: 15, C: Block },
  { start: line("case"), hue: 230, C: Case },
  { start: line("tear"), hue: 345, C: Tear },
  { start: line("hospital"), hue: 190, C: Hospital },
  { start: line("case2"), hue: 330, C: Case2 },
  { start: line("myth"), hue: 140, C: Myth },
  { start: line("end"), hue: 200, C: End },
];

export const Sneeze: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), line("nowhere"), line("pop")];
  const pops = [w("rip"), w("escape"), w("pop"), w("torn"), w("myth"), w("let") + 2];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={scene.start}>
        <scene.C f={f} />
      </SceneCut>
      <Captions f={f} words={words} />
      <Progress f={f} total={SNEEZE_TOTAL_FRAMES} />
      <Audio src={staticFile("sneeze/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.3} />
      {cuts.map((c) => (
        <Sequence key={`w${c}`} from={Math.max(0, c - 4)} durationInFrames={15}><Audio src={staticFile("animated/whoosh.mp3")} volume={0.4} /></Sequence>
      ))}
      {pops.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}><Audio src={staticFile("animated/pop.mp3")} volume={0.8} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
