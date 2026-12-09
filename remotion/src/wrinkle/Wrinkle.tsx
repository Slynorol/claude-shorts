import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, random } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import { T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress, makeClock, SceneCut } from "../animated/parts";
import { Brain, BFDefs } from "../brainfreeze/BrainFreeze";

const words = wordsData as { text: string; start: number; end: number }[];
const w = makeClock(words);
const line = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const WRINKLE_TOTAL_FRAMES = T(timing.total + 1.0);
const C = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/* ------------------------------------------------------------------ */
/* Fingertip (palm side) with wrinkles                                  */
/* ------------------------------------------------------------------ */
const Finger: React.FC<{ x: number; y: number; s?: number; wr?: number; rot?: number; id?: string; flow?: number; f?: number }> = ({
  x, y, s = 1, wr = 0, rot = 0, id = "a", flow = 0, f = 0,
}) => {
  const lines = new Array(8).fill(0).map((_, i) => {
    const yy = -200 + i * 46;
    const amp = 10 * wr;
    let d = `M -95 ${yy}`;
    for (let k = 0; k <= 8; k++) d += ` Q ${-95 + k * 23.75 - 11} ${yy + (k % 2 ? amp : -amp)} ${-95 + (k + 1) * 23.75} ${yy}`;
    return <path key={i} d={d} stroke="#8a4a2a" strokeWidth={6 * wr + 0.01} fill="none" opacity={0.75 * wr} strokeLinecap="round" />;
  });
  const drops = flow > 0
    ? new Array(10).fill(0).map((_, i) => {
        const yy = -200 + (i % 8) * 46;
        const p = ((f * 0.04 + random(`dp${id}${i}`)) % 1);
        const side = i % 2 ? 1 : -1;
        return <circle key={i} cx={side * (20 + p * 160)} cy={yy} r={9} fill="#7fd3ff" opacity={flow * (1 - p)} />;
      })
    : null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} filter="url(#soft)">
      <clipPath id={`fc${id}`}>
        <rect x={-110} y={-260} width={220} height={560} rx={110} />
      </clipPath>
      <rect x={-110} y={-260} width={220} height={560} rx={110} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} />
      <rect x={-110} y={-260} width={220} height={560} rx={110} fill="#c9b6ff" opacity={0.18 * wr} />
      <g clipPath={`url(#fc${id})`}>{lines}</g>
      {drops}
    </g>
  );
};

const Water: React.FC<{ f: number; top: number }> = ({ f, top }) => {
  let d = `M 0 ${top}`;
  for (let x = 0; x <= 1080; x += 60) d += ` L ${x} ${top + Math.sin(x / 90 + f / 6) * 12}`;
  d += " L 1080 1920 L 0 1920 Z";
  return <path d={d} fill="#2f8fd6" opacity={0.55} />;
};

const Stamp: React.FC<{ f: number; start: number; x: number; y: number }> = ({ f, start, x, y }) => {
  const spr = useSpr();
  const p = spr(f, start, 9, 260);
  if (f < start) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${2.2 - 1.2 * p}) rotate(-12)`} opacity={p}>
      <circle r={200} fill="none" stroke="#ff2d2d" strokeWidth={32} />
      <line x1={-140} y1={-140} x2={140} y2={140} stroke="#ff2d2d" strokeWidth={32} strokeLinecap="round" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const wr = lerp(f, 0, line("twist"), 0.2, 1);
  const sh = shake(f, w("up"), 24);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + f * 0.002})` }}>
      <svg width={1080} height={1920}><Defs />
        {[-1, 0, 1].map((i) => <Finger key={i} id={`h${i}`} x={540 + i * 250} y={900 + Math.abs(i) * 60} s={0.9} wr={wr} rot={i * 6} />)}
        <Water f={f} top={1000} />
        {f >= w("soak") && f < w("up") && new Array(8).fill(0).map((_, i) => {
          const p = ((f - w("soak")) / 12 + i / 8) % 1;
          return <path key={i} d={`M ${300 + i * 70} ${1250 - p * 300} l 0 -40 l -14 14 m 14 -14 l 14 14`} stroke="#bff0ff" strokeWidth={8} fill="none" opacity={1 - p} />;
        })}
        <Stamp f={f} start={w("up")} x={540} y={850} />
      </svg>
      {f >= w("soak") && f < w("up") && <BigText text="SOAKING IT UP?" x={540} y={330} size={100} color="#7fd3ff" s={spr(f, w("soak"), 7, 300)} rot={-5} />}
      {f >= w("up") && <BigText text="NOPE" x={540} y={330} size={170} color="#ff4d4d" s={spr(f, w("up"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Twist: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const bolt = lerp(f, w("brain"), w("brain") + 14, 0, 1);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Brain cx={540} cy={450} s={0.9} red={bolt > 0.9 ? 0.3 + 0.2 * Math.sin(f / 3) : 0} />
        <path d="M 540 580 L 500 720 L 580 760 L 520 950" stroke="#ffe14d" strokeWidth={18} fill="none" strokeLinejoin="round" strokeLinecap="round"
          strokeDasharray={`${560 * bolt} 600`} style={{ filter: "drop-shadow(0 0 16px #ffe14d)" }} />
        <Finger id="t" x={540} y={1240} s={0.8} wr={lerp(f, w("brain") + 14, line("proof"), 0.2, 1)} />
      </svg>
      {f >= w("purpose") && <BigText text="ON PURPOSE" x={540} y={170} size={130} color="#FFE14D" s={spr(f, w("purpose"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Proof: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const cut = lerp(f, w("damaged"), w("damaged") + 10, 0, 1);
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, line("proof"), line("how"), 1, 1.1)})` }}>
      <svg width={1080} height={1920}><Defs />
        <Finger id="pl" x={300} y={850} s={0.85} wr={1} />
        <Finger id="pr" x={780} y={850} s={0.85} wr={0} />
        {/* nerves */}
        <path d="M 300 1300 L 300 1050" stroke="#ffe14d" strokeWidth={14} strokeLinecap="round" />
        <path d="M 780 1300 L 780 1190" stroke="#ffe14d" strokeWidth={14} strokeLinecap="round" opacity={cut} />
        <path d="M 780 1150 L 780 1050" stroke="#ffe14d" strokeWidth={14} strokeLinecap="round" opacity={0.3 + 0.7 * (1 - cut)} />
        {cut > 0 && <path d="M 745 1150 l 70 40 M 815 1150 l -70 40" stroke="#ff2d2d" strokeWidth={14} strokeLinecap="round" opacity={cut} />}
        <Water f={f} top={1000} />
      </svg>
      <Label text="NORMAL" x={300} y={360} s={spr(f, line("proof") + 6)} color="#3bd16f" />
      <Label text="NERVE DAMAGE" x={780} y={360} s={spr(f, w("damaged"))} color="#ff9a9a" />
      {f >= w("all") && <BigText text="NO WRINKLES" x={780} y={520} size={70} color="#ff4d4d" s={spr(f, w("all"), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

/** Skin cross-section: vessels shrink, surface gets pulled into folds. */
const Section: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const signal = lerp(f, w("nerves", 2), w("nerves", 2) + 30, 0, 1);
  const shrink = lerp(f, w("shrink"), w("shrink") + 12, 0, 1);
  const pull = lerp(f, line("pull") + 4, w("wrinkles", 2), 0, 1);
  const vx = [200, 410, 620, 830];
  let top = "M -20 720";
  for (let x = -20; x <= 1100; x += 20) {
    const dip = vx.reduce((acc, v) => acc + Math.exp(-((x - v) ** 2) / 3000) * 110 * pull, 0);
    top += ` L ${x} ${720 + dip}`;
  }
  const zoom = f >= line("pull") ? lerp(f, line("pull"), line("why"), 1.0, 1.15) : 1;
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
      <svg width={1080} height={1920}><Defs />
        <rect x={0} y={760} width={1080} height={700} fill="#e9a3a3" />
        <path d={`${top} L 1100 900 L -20 900 Z`} fill="#f4c49c" />
        <path d={top} stroke="#5a2e18" strokeWidth={10} fill="none" />
        {vx.map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy={1050} rx={70 - 40 * shrink} ry={55 - 30 * shrink} fill="#d61f2c" stroke="#7a0e1c" strokeWidth={8} />
            {new Array(3).fill(0).map((_, k) => <circle key={k} cx={x - 20 + k * 20} cy={1050 + Math.sin(f / 4 + k + i) * 10 * (1 - shrink)} r={7 * (1 - shrink) + 2} fill="#ffd0d0" />)}
          </g>
        ))}
        <path d="M -20 1250 C 300 1180 700 1300 1100 1220" stroke="#ffe14d" strokeWidth={14} fill="none" strokeDasharray={`${1200 * signal} 1300`} style={{ filter: "drop-shadow(0 0 12px #ffe14d)" }} />
        {pull > 0.05 && vx.map((x) => <path key={x} d={`M ${x} 600 l 0 ${60 * pull} m -22 -22 l 22 22 l 22 -22`} stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" opacity={pull} />)}
      </svg>
      <Label text="SKIN" x={180} y={640} s={spr(f, line("how") + 6)} color="#f4c49c" />
      {f >= w("vessels") && <Label text="BLOOD VESSELS" x={540} y={1150} s={spr(f, w("vessels"))} color="#ff9a9a" />}
      {f >= w("shrink") && f < line("pull") && <BigText text="SHRINK!" x={540} y={320} size={160} color="#FFE14D" s={spr(f, w("shrink"), 7, 300)} rot={-5} />}
      {f >= w("wrinkles", 2) && <BigText text="WRINKLES" x={540} y={320} size={150} color="#FFE14D" s={spr(f, w("wrinkles", 2), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Why: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        <Finger id="y" x={540} y={850} s={1.1} wr={1} rot={Math.sin(f / 5) * 8} />
      </svg>
      <BigText text="WHY?" x={540} y={330} size={220} color="#FFE14D" s={spr(f, w("why"), 7, 300)} rot={-6 + Math.sin(f / 3) * 3} />
    </AbsoluteFill>
  );
};

const Tire: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const tireIn = spr(f, line("tires") + 2, 10, 160);
  const spin = f * 3;
  const channel = f >= line("channel");
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        <g transform={`translate(${channel ? -400 : 290} 820) scale(${tireIn})`} filter="url(#soft)">
          <circle r={220} fill="#222" stroke="#000" strokeWidth={10} />
          {new Array(16).fill(0).map((_, i) => (
            <rect key={i} x={-14} y={-222} width={28} height={50} fill="#444" transform={`rotate(${i * 22.5 + spin})`} />
          ))}
          <circle r={110} fill="#9aa6b2" stroke="#555" strokeWidth={10} />
        </g>
        <Finger id="r" f={f} x={channel ? 540 : 790} y={850} s={channel ? 1.2 : 0.8} wr={1} flow={channel ? lerp(f, line("channel"), line("channel") + 15, 0, 1) : 0} />
      </svg>
      {!channel && f >= w("grooves") && <Label text="SAME TRICK" x={540} y={350} s={spr(f, w("grooves"))} color="#ffffff" />}
      {channel && f >= w("water", 2) && <Label text="WATER CHANNELS" x={540} y={330} s={spr(f, w("water", 2))} color="#7fd3ff" />}
      {channel && f >= w("grip") && <BigText text="GRIP ↑" x={540} y={1250} size={140} color="#3bd16f" s={spr(f, w("grip"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Study: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const start = w("moved");
  const lanes = [
    { label: "SMOOTH", y: 620, every: 16, color: "#ff9a9a" },
    { label: "WRINKLY", y: 1060, every: 11, color: "#3bd16f" },
  ];
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        {lanes.map((ln) => {
          const t = Math.max(0, f - start);
          const moved = Math.min(12, Math.floor(t / ln.every));
          const prog = (t % ln.every) / ln.every;
          return (
            <g key={ln.label}>
              {[220, 860].map((bx) => <path key={bx} d={`M ${bx - 130} ${ln.y} Q ${bx} ${ln.y + 170} ${bx + 130} ${ln.y}`} fill="#ffffff22" stroke="#fff" strokeWidth={8} />)}
              {new Array(12).fill(0).map((_, i) => {
                const done = i < moved;
                const flying = i === moved && f >= start && moved < 12;
                const x = done ? 820 + (i % 4) * 26 : flying ? interpolate(prog, [0, 1], [240, 840]) : 180 + (i % 4) * 26;
                const y = flying ? ln.y + 30 - Math.sin(prog * Math.PI) * 160 : ln.y + 40 + Math.floor(i / 4) * 22 - 40;
                return <circle key={i} cx={x} cy={y} r={20} fill={`hsl(${i * 30}, 80%, 60%)`} stroke="#000" strokeWidth={4} />;
              })}
              <text x={540} y={ln.y + 150} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={64} fill={ln.color}>{`${ln.label}: ${moved}`}</text>
            </g>
          );
        })}
      </svg>
      <Label text="WET MARBLE TEST" x={540} y={300} s={spr(f, line("study") + 4)} color="#7fd3ff" />
      {f >= w("faster") && <BigText text="FASTER!" x={540} y={1380} size={130} color="#3bd16f" s={spr(f, w("faster"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Toes: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const glow = 0.5 + 0.5 * Math.sin(f / 4);
  const hand = spr(f, line("toes") + 2);
  const foot = spr(f, w("toes"));
  const tips: [number, number][] = [[-150, -260], [-55, -310], [45, -300], [140, -250]];
  const toeTips: [number, number][] = [[-110, -230], [-45, -255], [15, -250], [70, -235], [118, -205]];
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs />
        <g transform={`translate(300 900) scale(${hand})`} filter="url(#soft)">
          <rect x={-200} y={-60} width={400} height={360} rx={120} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} />
          {tips.map(([x, y], i) => <rect key={i} x={x - 42} y={y} width={84} height={300} rx={42} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} />)}
          <rect x={150} y={20} width={80} height={220} rx={40} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} transform="rotate(35 190 130)" />
          {tips.map(([x, y], i) => <circle key={i} cx={x} cy={y + 45} r={46} fill="#7fd3ff" opacity={0.5 * glow} />)}
        </g>
        <g transform={`translate(790 980) scale(${foot})`} filter="url(#soft)">
          <ellipse cx={0} cy={60} rx={160} ry={280} fill="url(#skin)" stroke="#5a2e18" strokeWidth={9} />
          {toeTips.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 46 : 34 - i * 2} fill="url(#skin)" stroke="#5a2e18" strokeWidth={8} />)}
          {toeTips.map(([x, y], i) => <circle key={`g${i}`} cx={x} cy={y} r={44} fill="#7fd3ff" opacity={0.5 * glow} />)}
        </g>
      </svg>
      {f >= w("grab") && <Label text="GRAB" x={300} y={1340} s={spr(f, w("grab"))} color="#FFE14D" />}
      {f >= w("walk") && <Label text="WALK" x={790} y={1340} s={spr(f, w("walk"))} color="#FFE14D" />}
      <BigText text="ONLY HERE" x={540} y={320} size={130} color="#7fd3ff" s={spr(f, w("only"), 7, 300)} rot={-5} />
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const rain = new Array(30).fill(0).map((_, i) => {
    const x = random(`rx${i}`) * 1080;
    const y = ((f * 26 + random(`ry${i}`) * 1900) % 1900) - 100;
    return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 50} stroke="#bff0ff" strokeWidth={6} opacity={0.6} strokeLinecap="round" />;
  });
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - line("end")) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs />
        {rain}
        <Finger id="e" f={f} x={540} y={880} s={1.25} wr={1} flow={1} />
        <Burst f={f} start={w("tires")} x={540} y={600} size={1.3} color="#7fd3ff" />
      </svg>
      {f >= w("tires") && <BigText text="RAIN TIRES" x={540} y={320} size={150} color="#FFE14D" s={spr(f, w("tires"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 205, C: Hook },
  { start: line("twist"), hue: 270, C: Twist },
  { start: line("proof"), hue: 215, C: Proof },
  { start: line("how"), hue: 350, C: Section },
  { start: line("why"), hue: 45, C: Why },
  { start: line("tires"), hue: 220, C: Tire },
  { start: line("study"), hue: 160, C: Study },
  { start: line("toes"), hue: 200, C: Toes },
  { start: line("end"), hue: 205, C: End },
];

export const Wrinkle: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), line("pull"), line("channel")];
  const pops = [w("up"), w("purpose"), w("shrink"), w("grip"), w("tires")];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={scene.start}>
        <scene.C f={f} />
      </SceneCut>
      <Captions f={f} words={words} />
      <Progress f={f} total={WRINKLE_TOTAL_FRAMES} />
      <Audio src={staticFile("wrinkle/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.3} />
      {cuts.map((c) => (
        <Sequence key={`w${c}`} from={Math.max(0, c - 4)} durationInFrames={15}><Audio src={staticFile("animated/whoosh.mp3")} volume={0.4} /></Sequence>
      ))}
      {pops.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}><Audio src={staticFile("animated/pop.mp3")} volume={0.8} /></Sequence>
      ))}
      <Sequence from={w("faster")} durationInFrames={20}><Audio src={staticFile("animated/ding.mp3")} volume={0.6} /></Sequence>
    </AbsoluteFill>
  );
};
