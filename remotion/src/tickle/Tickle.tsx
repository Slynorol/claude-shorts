import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import { T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress, makeClock, SceneCut } from "../animated/parts";
import { Brain, BFDefs } from "../brainfreeze/BrainFreeze";
import { Face } from "../yawn/Yawn";

const words = wordsData as { text: string; start: number; end: number }[];
const w = makeClock(words);
const line = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const TICKLE_TOTAL_FRAMES = T(timing.total + 1.0);

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
const Hand: React.FC<{ x: number; y: number; s?: number; rot?: number; wiggle?: number; f?: number; ghost?: boolean }> = ({
  x, y, s = 1, rot = 0, wiggle = 0, f = 0, ghost = false,
}) => {
  const fill = ghost ? "none" : "url(#skin)";
  const stroke = ghost ? "#ffe14d" : "#5a2e18";
  const dash = ghost ? "18 14" : undefined;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} filter={ghost ? undefined : "url(#soft)"}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-120 + i * 62} y={-230 + Math.sin(f / 2 + i) * 18 * wiggle} width={56} height={200} rx={28} fill={fill} stroke={stroke} strokeWidth={8} strokeDasharray={dash} />
      ))}
      <rect x={-130} y={-80} width={260} height={220} rx={70} fill={fill} stroke={stroke} strokeWidth={8} strokeDasharray={dash} />
      <rect x={110} y={-40} width={56} height={150} rx={28} fill={fill} stroke={stroke} strokeWidth={8} strokeDasharray={dash} transform="rotate(30 138 35)" />
    </g>
  );
};

const Feather: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M 0 0 C 40 -120 120 -220 230 -260 C 200 -150 120 -40 0 0 Z" fill="#fff" stroke="#9fb3c8" strokeWidth={5} />
    {new Array(7).fill(0).map((_, i) => <path key={i} d={`M ${30 + i * 28} ${-30 - i * 33} l ${40 - i * 3} ${-10 + i * 2}`} stroke="#c9d6e3" strokeWidth={4} />)}
    <path d="M -30 30 L 230 -260" stroke="#9fb3c8" strokeWidth={6} />
  </g>
);

const Laughs: React.FC<{ f: number; start: number; x: number; y: number }> = ({ f, start, x, y }) =>
  f < start ? null : (
    <g>
      {[0, 1, 2].map((i) => {
        const t = (f - start - i * 6) % 30;
        if (t < 0) return null;
        return (
          <text key={i} x={x + (i - 1) * 190} y={y - t * 4} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={70}
            fill="#FFE14D" stroke="#000" strokeWidth={8} paintOrder="stroke" opacity={1 - t / 30} transform={`rotate(${(i - 1) * 12} ${x + (i - 1) * 190} ${y})`}>
            HA
          </text>
        );
      })}
    </g>
  );

const Check: React.FC<{ x: number; y: number; p: number; ok: boolean }> = ({ x, y, p, ok }) => (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <circle r={90} fill={ok ? "#2ecc71" : "#ff2d2d"} stroke="#000" strokeWidth={8} />
    {ok ? (
      <path d="M -42 0 L -10 32 L 46 -36" stroke="#fff" strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M -36 -36 L 36 36 M 36 -36 L -36 36" stroke="#fff" strokeWidth={20} strokeLinecap="round" />
    )}
  </g>
);

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const bored = f >= w("work");
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + f * 0.002})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={540} y={760} s={1.15} closed={bored ? 0.45 : 0} />
        <Hand x={330 + Math.sin(f / 3) * 20} y={1150} s={0.8} rot={20} wiggle={1} f={f} />
      </svg>
      {f >= w("tickle") && f < w("work") && <BigText text="TICKLE TICKLE..." x={540} y={290} size={100} color="#FFE14D" s={spr(f, w("tickle"), 7, 300)} rot={-4} />}
      {bored && f < w("reason") && <BigText text="NOTHING." x={540} y={290} size={150} color="#ffffff" s={spr(f, w("work"), 7, 300)} rot={-4} />}
      {f >= w("reason") && <BigText text="HERE'S WHY" x={540} y={290} size={140} color="#FFE14D" s={spr(f, w("reason"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Predict: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const real = lerp(f, w("feel") - 10, w("feel") + 8, 0, 1);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={540} cy={430} s={0.85} />
        <g opacity={spr(f, w("predicts"))}>
          <ellipse cx={540} cy={950} rx={330} ry={260} fill="#ffffff18" stroke="#fff" strokeWidth={8} strokeDasharray="20 16" />
          <circle cx={540} cy={620} r={22} fill="#fff" />
          <circle cx={540} cy={670} r={32} fill="#fff" />
          <Hand x={540} y={980} s={0.9} ghost />
        </g>
        <g opacity={real}>
          <Hand x={540} y={980 + (1 - real) * 300} s={0.9} />
        </g>
        {f >= w("feel") + 8 && <Check x={850} y={1200} p={spr(f, w("feel") + 8)} ok />}
      </svg>
      {f >= w("predicts") && <Label text="BRAIN'S PREDICTION" x={540} y={1300} s={spr(f, w("predicts"))} color="#FFE14D" />}
    </AbsoluteFill>
  );
};

const Cerebellum: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const glow = f >= w("cerebellum") ? 0.6 + 0.4 * Math.sin(f / 3) : 0;
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, line("cerebellum"), line("cancel"), 1, 1.2)})`, transformOrigin: "380px 900px" }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={560} cy={760} s={1.45} />
        <g transform="translate(330 1010)">
          <ellipse rx={170} ry={100} fill="#e77fa0" stroke="#8a2e4c" strokeWidth={9} />
          {[-50, -15, 20, 55].map((y) => <path key={y} d={`M -140 ${y * 0.9} Q 0 ${y * 0.9 + 25} 140 ${y * 0.9}`} stroke="#8a2e4c" strokeWidth={6} fill="none" />)}
          <ellipse rx={190} ry={120} fill="#ffe14d" opacity={0.35 * glow} />
        </g>
      </svg>
      {f >= w("cerebellum") && <Label text="CEREBELLUM" x={330} y={1240} s={spr(f, w("cerebellum"))} color="#FFE14D" />}
      {f >= w("forecast") && <BigText text="FORECAST" x={540} y={330} size={140} color="#7fd3ff" s={spr(f, w("forecast"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Cancel: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const level = interpolate(f, [w("volume"), w("coming")], [1, 0.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lit = Math.round(level * 8);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        <g transform="translate(220 840)">
          <path d="M -60 -60 L 0 -60 L 80 -140 L 80 140 L 0 60 L -60 60 Z" fill="#fff" stroke="#000" strokeWidth={8} />
          {lit > 2 && <path d="M 120 -60 Q 160 0 120 60" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" />}
          {lit > 5 && <path d="M 160 -110 Q 230 0 160 110" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" />}
        </g>
        {new Array(8).fill(0).map((_, i) => (
          <rect key={i} x={460 + i * 62} y={1000 - i * 40 - 40} width={44} height={i * 40 + 40} rx={10} fill={i < lit ? "#3bd16f" : "#ffffff22"} />
        ))}
      </svg>
      <BigText text="TOUCH VOLUME" x={540} y={320} size={110} color="#ffffff" s={spr(f, line("cancel") + 2, 7, 300)} />
      {f >= w("coming") && <BigText text="MUTED" x={680} y={1180} size={130} color="#ff4d4d" s={spr(f, w("coming"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Surprise: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const no = w("surprise", 2);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={280} y={820} s={0.62} closed={0.4} />
        <Hand x={180 + Math.sin(f / 3) * 12} y={1080} s={0.45} rot={20} wiggle={1} f={f} />
        <Face x={800} y={820} s={0.62} laugh={1} hair="#d9a441" />
        <Hand x={910 + Math.sin(f / 2.5) * 14} y={1080} s={0.45} rot={-20} wiggle={1} f={f} />
        <Laughs f={f} start={line("surprise") + 6} x={800} y={560} />
        {f >= no && <Check x={280} y={1300} p={spr(f, no)} ok={false} />}
        {f >= no && <Check x={800} y={1300} p={spr(f, no + 4)} ok />}
      </svg>
      <Label text="YOU" x={280} y={430} s={spr(f, line("surprise") + 2)} color="#ffffff" />
      <Label text="SOMEONE ELSE" x={800} y={430} s={spr(f, line("surprise") + 6)} color="#FFE14D" />
      {f >= w("surprise") && <BigText text="SURPRISE!" x={540} y={240} size={130} color="#FFE14D" s={spr(f, w("surprise"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/** Robot arm + joystick; also hosts delay and "it works" beats. */
const Robot: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const delayOn = f >= line("delay");
  const works = f >= line("works");
  const stick = Math.sin(f / 5) * 25;
  const lagged = delayOn ? Math.sin((f - 6) / 5) * 25 : stick;
  const a1 = -40 + lagged * 0.6;
  const a2 = 50 + lagged;
  const sh = works ? Math.sin(f * 2) * 6 : 0;
  // stopwatch sweep to a fifth of a second
  const sweep = lerp(f, w("fifth") - 4, w("second") + 6, 0, 72);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {/* person with joystick */}
        <Face x={230 + sh} y={640} s={0.5} laugh={works ? 1 : 0} closed={works ? 1 : 0.3} />
        <g transform="translate(230 1010)">
          <rect x={-90} y={0} width={180} height={70} rx={20} fill="#333" stroke="#000" strokeWidth={6} />
          <line x1={0} y1={0} x2={Math.sin((stick * Math.PI) / 180) * 120} y2={-110} stroke="#555" strokeWidth={18} strokeLinecap="round" />
          <circle cx={Math.sin((stick * Math.PI) / 180) * 120} cy={-110} r={28} fill="#ff4d4d" stroke="#000" strokeWidth={6} />
        </g>
        {/* robot arm */}
        <g transform="translate(760 1350)">
          <rect x={-110} y={0} width={220} height={80} rx={16} fill="#9fb3c8" stroke="#000" strokeWidth={8} />
          <g transform={`rotate(${a1})`}>
            <rect x={-30} y={-320} width={60} height={320} rx={24} fill="#c8d3de" stroke="#000" strokeWidth={8} />
            <circle r={40} fill="#ffb347" stroke="#000" strokeWidth={8} />
            <g transform={`translate(0 -320) rotate(${a2})`}>
              <rect x={-24} y={-260} width={48} height={260} rx={20} fill="#c8d3de" stroke="#000" strokeWidth={8} />
              <circle r={34} fill="#ffb347" stroke="#000" strokeWidth={8} />
              <Feather x={0} y={-250} rot={-30} s={0.7} />
            </g>
          </g>
        </g>
        {works && <Laughs f={f} start={line("works")} x={230} y={420} />}
        {delayOn && !works && (
          <g transform="translate(540 380)">
            <circle r={130} fill="#fff" stroke="#000" strokeWidth={10} />
            <rect x={-20} y={-165} width={40} height={36} rx={8} fill="#000" />
            <path d={`M 0 0 L 0 -110 A 110 110 0 0 1 ${110 * Math.sin((sweep * Math.PI) / 180)} ${-110 * Math.cos((sweep * Math.PI) / 180)} Z`} fill="#ff4d4d" opacity={0.6} />
            <line x1={0} y1={0} x2={110 * Math.sin((sweep * Math.PI) / 180)} y2={-110 * Math.cos((sweep * Math.PI) / 180)} stroke="#000" strokeWidth={10} strokeLinecap="round" />
          </g>
        )}
      </svg>
      {!delayOn && <BigText text="TICKLE ROBOT" x={540} y={290} size={130} color="#FFE14D" s={spr(f, w("robot"), 7, 300)} rot={-5} />}
      {!delayOn && f >= w("controlled") && <Label text="YOU CONTROL IT" x={540} y={450} s={spr(f, w("controlled"))} color="#ffffff" />}
      {delayOn && !works && f >= w("fifth") && <BigText text="0.2 SEC DELAY" x={540} y={640} size={100} color="#ff4d4d" s={spr(f, w("fifth"), 7, 300)} rot={-4} />}
      {works && <BigText text="IT TICKLES!" x={540} y={250} size={140} color="#3bd16f" s={spr(f, w("suddenly"), 7, 300)} rot={-6} />}
      {works && f >= w("off") && f < w("suddenly") && <Label text="PREDICTION: WRONG" x={540} y={250} s={spr(f, w("off"))} color="#ff9a9a" />}
    </AbsoluteFill>
  );
};

const Shove: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const own = spr(f, w("own") - 4, 12, 120);
  const them = spr(f, w("harder"), 10, 140);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        <rect x={180} y={1250 - 220 * own} width={260} height={220 * own} rx={18} fill="#9fb3c8" stroke="#000" strokeWidth={8} />
        <rect x={640} y={1250 - 520 * them} width={260} height={520 * them} rx={18} fill="#ff4d4d" stroke="#000" strokeWidth={8} />
        <line x1={130} y1={1252} x2={950} y2={1252} stroke="#fff" strokeWidth={8} />
        <path d="M 210 640 l 120 0 m -40 -40 l 40 40 l -40 40" stroke="#fff" strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <BigText text="SAME PUSH" x={540} y={290} size={130} color="#ffffff" s={spr(f, w("shove"), 7, 300)} rot={-4} />
      <Label text="YOURS" x={310} y={1310} s={spr(f, w("own") - 4)} color="#9fb3c8" />
      <Label text="THEIRS" x={770} y={1310} s={spr(f, w("harder"))} color="#ff9a9a" />
      {f >= w("harder") && <BigText text="FEELS HARDER" x={540} y={450} size={100} color="#ff4d4d" s={spr(f, w("harder"), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const go = w("friend");
  const laugh = f >= go ? 1 : 0;
  const sh = shake(f, go, 20);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + (f - line("end")) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Face x={380} y={820} s={0.85} laugh={laugh} closed={laugh ? 1 : 0} />
        <Face x={850} y={760} s={0.55} hair="#d9a441" />
        <Hand x={640 + Math.sin(f / 2) * 16} y={1120} s={0.55} rot={-30} wiggle={1} f={f} />
        <Laughs f={f} start={go} x={380} y={500} />
        <Burst f={f} start={go} x={560} y={1050} size={0.9} />
      </svg>
      {f >= go && <BigText text="GET A FRIEND" x={540} y={260} size={130} color="#FFE14D" s={spr(f, go, 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 45, C: Hook },
  { start: line("predict"), hue: 270, C: Predict },
  { start: line("cerebellum"), hue: 290, C: Cerebellum },
  { start: line("cancel"), hue: 220, C: Cancel },
  { start: line("surprise"), hue: 45, C: Surprise },
  { start: line("robot"), hue: 195, C: Robot },
  { start: line("shove"), hue: 350, C: Shove },
  { start: line("end"), hue: 45, C: End },
];

export const Tickle: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), line("delay"), line("works")];
  const pops = [w("work"), w("coming"), w("surprise", 2), w("suddenly"), w("harder"), w("friend")];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={scene.start}>
        <scene.C f={f} />
      </SceneCut>
      <Captions f={f} words={words} />
      <Progress f={f} total={TICKLE_TOTAL_FRAMES} />
      <Audio src={staticFile("tickle/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.3} />
      {cuts.map((c) => (
        <Sequence key={`w${c}`} from={Math.max(0, c - 4)} durationInFrames={15}><Audio src={staticFile("animated/whoosh.mp3")} volume={0.4} /></Sequence>
      ))}
      {pops.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}><Audio src={staticFile("animated/pop.mp3")} volume={0.8} /></Sequence>
      ))}
      {new Array(6).fill(0).map((_, i) => (
        <Sequence key={`t${i}`} from={w("fifth") - 4 + i * 3} durationInFrames={3}><Audio src={staticFile("animated/tick.mp3")} volume={0.6} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
