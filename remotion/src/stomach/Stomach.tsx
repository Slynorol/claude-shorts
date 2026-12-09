import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, random } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import wordsData from "./words.json";
import {
  T, lerp, useSpr, shake, Background, Defs, Burst, BigText, Label, Captions, Progress, makeClock, SceneCut, Sfx, SpeedLines,
} from "../animated/parts";
import { BFDefs } from "../brainfreeze/BrainFreeze";
import { Face } from "../yawn/Yawn";

const words = wordsData as { text: string; start: number; end: number }[];
const w = makeClock(words);
const line = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const STOMACH_TOTAL_FRAMES = T(timing.total + 1.0);
const C = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
const Steak: React.FC<{ x: number; y: number; melt: number; s?: number }> = ({ x, y, melt, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s * (1 - 0.6 * melt)}, ${s * (1 - 0.75 * melt)})`} opacity={1 - melt * 0.8} filter="url(#soft)">
    <path d="M -230 -60 C -220 -170 120 -190 230 -90 C 300 -20 250 120 120 140 C -40 170 -260 120 -230 -60 Z" fill="#c0392b" stroke="#5c1a12" strokeWidth={10} />
    <path d="M -150 -40 C -80 -90 40 -60 120 -100 M -170 50 C -60 10 60 70 180 20" stroke="#f7e3d0" strokeWidth={16} fill="none" strokeLinecap="round" />
    <ellipse cx={170} cy={-20} rx={34} ry={44} fill="#f7e3d0" stroke="#5c1a12" strokeWidth={6} />
  </g>
);

const Bubbles: React.FC<{ f: number; x: number; y: number; wdt: number; h: number; n?: number; color?: string }> = ({ f, x, y, wdt, h, n = 18, color = "#b6ff7a" }) => (
  <g>
    {new Array(n).fill(0).map((_, i) => {
      const p = ((f * (0.012 + random(`bs${i}`) * 0.02) + random(`bo${i}`)) % 1);
      return <circle key={i} cx={x + random(`bx${i}`) * wdt + Math.sin(f / 5 + i) * 8} cy={y + h - p * h} r={6 + random(`br${i}`) * 14} fill="none" stroke={color} strokeWidth={4} opacity={1 - p} />;
    })}
  </g>
);

const StomachOrgan: React.FC<{ x: number; y: number; s?: number; red?: number; f: number }> = ({ x, y, s = 1, red = 0, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#soft)">
    <path d="M -60 -320 L -40 -200 C -260 -180 -300 120 -120 230 C 40 320 300 220 300 60 C 300 -40 200 -60 150 0 C 110 50 60 -40 40 -200 L 60 -320 Z"
      fill={`hsl(345, ${60 + 30 * red}%, ${72 - 22 * red}%)`} stroke="#8a2e4c" strokeWidth={12} strokeLinejoin="round" />
    <path d="M -150 60 C -100 160 60 200 200 120" stroke="#8a2e4c" strokeWidth={6} fill="none" opacity={0.5} />
    {red > 0 && <ellipse cx={20} cy={80} rx={240} ry={170} fill="url(#pain)" opacity={red * (0.6 + 0.3 * Math.sin(f / 3))} />}
  </g>
);

/** Cross-section of the stomach wall: cells, mucus layer, acid above. */
const Wall: React.FC<{ f: number; mucus: number; gap?: number; hole?: number; bicarb?: number; swap?: number; bacteria?: number }> = ({
  f, mucus, gap = 0, hole = 0, bicarb = 0, swap = 0, bacteria = 0,
}) => {
  const cells = new Array(9).fill(0).map((_, i) => {
    const x = 20 + i * 120;
    const replaced = random(`rc${i}`) < swap;
    const fresh = replaced ? interpolate((swap - random(`rc${i}`)) * 6, [0, 1], [0, 1], C) : 1;
    return (
      <g key={i} transform={`translate(${x} ${1080 + (1 - fresh) * 140})`}>
        <rect width={110} height={150} rx={26} fill={replaced ? "#ffb3c6" : "#f28aa5"} stroke="#8a2e4c" strokeWidth={7} />
        <circle cx={55} cy={80} r={20} fill="#8a2e4c" opacity={0.6} />
      </g>
    );
  });
  const drops = new Array(16).fill(0).map((_, i) => {
    const x = 60 + random(`ax${i}`) * 960;
    const fall = ((f * (2 + random(`af${i}`) * 3) + random(`ay${i}`) * 300) % 300);
    const hitsMucus = mucus > 0.5 && !(gap > 0 && Math.abs(x - 540) < 160 * gap);
    const limit = hitsMucus ? 860 : 1080;
    const y = Math.min(560 + fall * 2, limit);
    const neutral = hitsMucus && bicarb > 0 && y >= limit - 4;
    return <circle key={i} cx={x} cy={y} r={14} fill={neutral ? "#9fb3c8" : "#7dff4d"} stroke="#2f7a12" strokeWidth={4} opacity={neutral ? 0.5 : 0.95} />;
  });
  let mucusPath = "M 0 880";
  for (let x = 0; x <= 1080; x += 40) mucusPath += ` L ${x} ${880 + Math.sin(x / 70 + f / 8) * 14}`;
  mucusPath += " L 1080 1080 L 0 1080 Z";
  return (
    <g>
      <rect x={0} y={420} width={1080} height={460} fill="#7dff4d" opacity={0.18} />
      <text x={60} y={500} fontFamily="Montserrat" fontWeight={800} fontSize={44} fill="#b6ff7a">ACID</text>
      {drops}
      <g opacity={mucus}>
        <path d={mucusPath} fill="#f3f0c7" opacity={0.85} />
        {gap > 0 && <rect x={540 - 160 * gap} y={860} width={320 * gap} height={220} fill="#14040a" opacity={0.9} />}
        {bicarb > 0 && new Array(20).fill(0).map((_, i) => (
          <circle key={i} cx={30 + i * 54} cy={940 + Math.sin(f / 4 + i) * 30} r={10} fill="#4f8cff" opacity={bicarb} />
        ))}
      </g>
      {cells}
      {hole > 0 && <ellipse cx={540} cy={1130} rx={120 * hole} ry={70 * hole} fill="#14040a" stroke="#ff2d2d" strokeWidth={8} />}
      {bacteria > 0 && new Array(7).fill(0).map((_, i) => {
        const bx = 120 + i * 140 + Math.sin(f / 6 + i) * 20;
        return (
          <g key={i} transform={`translate(${bx} ${900 + Math.cos(f / 5 + i) * 15}) rotate(${Math.sin(f / 8 + i) * 25}) scale(${bacteria})`}>
            <rect x={-40} y={-18} width={80} height={36} rx={18} fill="#3bd16f" stroke="#0f5b30" strokeWidth={5} />
            {[0, 1, 2].map((k) => <path key={k} d={`M 40 ${-8 + k * 8} q 20 ${Math.sin(f / 2 + k) * 14} 40 0`} stroke="#0f5b30" strokeWidth={4} fill="none" />)}
          </g>
        );
      })}
    </g>
  );
};

const Doctor: React.FC<{ x: number; y: number; s?: number; f: number; drink?: number; sick?: number; laugh?: number }> = ({ x, y, s = 1, f, drink = 0, sick = 0, laugh = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -260 560 C -260 380 -150 330 0 330 C 150 330 260 380 260 560 Z" fill="#fff" stroke="#000" strokeWidth={9} />
    <path d="M -40 340 L 0 450 L 40 340" fill="#4f8cff" stroke="#000" strokeWidth={6} />
    <path d="M -110 360 C -150 460 -60 520 -20 480" stroke="#333" strokeWidth={10} fill="none" />
    <Face x={0} y={0} s={1} hair="#a7a7a7" puff={sick * 0.6} shock={sick > 0.5 ? 0 : 0} laugh={laugh} closed={drink > 0.4 ? 1 : 0} />
    {sick > 0 && <ellipse cx={0} cy={20} rx={230} ry={265} fill="#7dff4d" opacity={0.25 * sick} />}
  </g>
);

const Cup: React.FC<{ x: number; y: number; rot?: number; f: number }> = ({ x, y, rot = 0, f }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} filter="url(#soft)">
    <path d="M -80 -110 L 80 -110 L 60 110 L -60 110 Z" fill="#e8fbff" fillOpacity={0.6} stroke="#2c6e94" strokeWidth={8} />
    <path d="M -74 -50 L 74 -50 L 60 108 L -60 108 Z" fill="#7dff4d" opacity={0.7} />
    {[0, 1, 2].map((i) => <rect key={i} x={-40 + i * 30} y={-10 + Math.sin(f / 4 + i) * 20} width={26} height={12} rx={6} fill="#0f5b30" />)}
  </g>
);

const Medal: React.FC<{ x: number; y: number; s: number; f: number }> = ({ x, y, s, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#soft)">
    <path d="M -90 -330 L -30 -90 L 30 -90 L 90 -330 L 40 -330 L 0 -180 L -40 -330 Z" fill="#4f8cff" stroke="#000" strokeWidth={8} />
    <g transform={`scale(${Math.cos(f / 10)}, 1)`}>
      <circle r={170} fill="#f5c542" stroke="#8a6d00" strokeWidth={14} />
      <circle r={120} fill="none" stroke="#8a6d00" strokeWidth={6} />
      <text y={30} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={80} fill="#8a6d00" transform={`scale(${Math.cos(f / 10) < 0 ? -1 : 1}, 1)`}>NOBEL</text>
    </g>
  </g>
);

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const meat = f >= w("meat");
  const melt = lerp(f, w("steak") - 6, w("stomach", 2), 0, 1);
  const sh = shake(f, w("meat"), 32);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + f * 0.002})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {!meat && (
          <>
            <rect x={0} y={600} width={1080} height={800} fill="#7dff4d" opacity={0.28} />
            <Steak x={540} y={900} melt={melt} s={1.4} />
            <Bubbles f={f} x={100} y={600} wdt={880} h={760} n={26} />
          </>
        )}
        {meat && <StomachOrgan x={540} y={880} s={1.25} f={f} red={0.3} />}
      </svg>
      {!meat && <BigText text="STOMACH ACID" x={540} y={320} size={130} color="#b6ff7a" s={spr(f, 0, 7, 300)} rot={-5} />}
      {meat && <BigText text="ALSO MEAT!" x={540} y={300} size={160} color="#ff4d4d" s={spr(f, w("meat"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Why: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <StomachOrgan x={540} y={900} s={1.15} f={f} />
        <Bubbles f={f} x={350} y={820} wdt={380} h={260} n={10} />
      </svg>
      <BigText text="WHY DOESN'T IT" x={540} y={260} size={100} color="#ffffff" s={spr(f, line("why") + 2, 7, 300)} />
      <BigText text="EAT ITSELF?" x={540} y={400} size={140} color="#FFE14D" s={spr(f, w("digest"), 7, 300)} rot={-5} />
    </AbsoluteFill>
  );
};

/** Wall section for mucus / bicarb / replace / ulcer / proof. */
const WallScene: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const mucus = spr(f, w("mucus"), 12, 140);
  const bicarb = f >= w("chemical") ? lerp(f, w("chemical"), w("chemical") + 12, 0, 1) : 0;
  const replaceOn = f >= line("replace") && f < line("ulcer");
  const swap = replaceOn ? lerp(f, w("replaced"), w("days") + 20, 0, 1) : f >= line("ulcer") ? 1 : 0;
  const ulcer = f >= line("ulcer");
  const gap = ulcer ? lerp(f, w("breaks"), w("breaks") + 15, 0, 1) : 0;
  const hole = ulcer ? spr(f, w("holes"), 9, 200) : 0;
  const sh = shake(f, w("ulcer"), 30);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${ulcer ? 1.08 : 1})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Wall f={f} mucus={mucus} bicarb={bicarb} swap={swap} gap={gap} hole={hole} />
      </svg>
      {f < line("ulcer") && f >= w("mucus") && <Label text="MUCUS SHIELD" x={540} y={1300} s={spr(f, w("mucus"))} color="#f3f0c7" />}
      {f >= w("neutralizes") && f < line("replace") && <BigText text="NEUTRALIZED" x={540} y={330} size={120} color="#4f8cff" s={spr(f, w("neutralizes"), 7, 300)} rot={-4} />}
      {replaceOn && f >= w("replaced") && <BigText text="NEW CELLS" x={540} y={330} size={140} color="#ffb3c6" s={spr(f, w("replaced"), 7, 300)} rot={-4} />}
      {replaceOn && f >= w("days") && <Label text="EVERY FEW DAYS" x={540} y={470} s={spr(f, w("days"))} color="#ffffff" />}
      {ulcer && f >= w("holes") && f < w("ulcer") && <BigText text="BURNING HOLES" x={540} y={330} size={120} color="#ff4d4d" s={spr(f, w("holes"), 7, 300)} rot={-4} />}
      {ulcer && f >= w("ulcer") && <BigText text="ULCER" x={540} y={330} size={190} color="#ff4d4d" s={spr(f, w("ulcer"), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

const Blame: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {f < w("stress") + 4 && (
          <g transform={`translate(540 820) scale(${spr(f, line("blame") + 1, 9, 220) * (1 - spr(f, w("stress") - 4, 14, 260))})`} filter="url(#soft)">
            <rect x={-230} y={-210} width={460} height={420} rx={36} fill="#fff" stroke="#000" strokeWidth={12} />
            <rect x={-230} y={-210} width={460} height={110} rx={36} fill="#ff4d4d" stroke="#000" strokeWidth={12} />
            <text y={110} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={150} fill="#111">
              {Math.round(lerp(f, line("blame"), w("stress"), 1900, 1983))}
            </text>
          </g>
        )}
        <g transform={`translate(290 860) scale(${spr(f, w("stress"))})`}>
          <Face x={0} y={0} s={0.6} shock={1} />
          {[0, 1].map((i) => <path key={i} d={`M ${120 + i * 40} ${-150 + ((f * 3 + i * 30) % 60)} q 14 24 0 36 q -14 -12 0 -36`} fill="#7fd3ff" />)}
        </g>
        <g transform={`translate(800 860) scale(${spr(f, w("spicy"))}) rotate(${Math.sin(f / 3) * 8})`}>
          <path d="M -40 -150 C 60 -150 120 -40 90 120 C 70 230 -20 230 -40 140 C -60 40 -100 -60 -40 -150 Z" fill="#e8342f" stroke="#6b0f0c" strokeWidth={10} />
          <path d="M -40 -150 C -40 -200 0 -220 30 -230" stroke="#2e8b3a" strokeWidth={20} fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <BigText text="BLAMED:" x={540} y={300} size={140} color="#ffffff" s={spr(f, w("blamed"), 7, 300)} rot={-4} />
      {f >= w("stress") && <Label text="STRESS?" x={290} y={1170} s={spr(f, w("stress"))} color="#7fd3ff" />}
      {f >= w("spicy") && <Label text="SPICY FOOD?" x={800} y={1170} s={spr(f, w("spicy"))} color="#ff9a9a" />}
    </AbsoluteFill>
  );
};

const Marshall: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const drink = lerp(f, w("drank"), w("drank") + 20, 0, 1);
  const sick = f >= line("sick") ? lerp(f, line("sick"), w("inflamed"), 0, 1) : 0;
  const sickScene = f >= line("sick");
  const sh = shake(f, w("inflamed"), 24);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px)` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {!sickScene && (
          <>
            <Doctor x={480} y={720} s={0.95} f={f} drink={drink} />
            <Cup x={interpolate(drink, [0, 1], [820, 560])} y={interpolate(drink, [0, 1], [1000, 900])} rot={interpolate(drink, [0, 1], [0, -70])} f={f} />
          </>
        )}
        {sickScene && (
          <>
            <Doctor x={300} y={620} s={0.65} f={f} sick={sick} />
            <StomachOrgan x={760} y={1000} s={0.75} f={f} red={sick} />
          </>
        )}
      </svg>
      {!sickScene && <BigText text="1984" x={540} y={250} size={190} color="#FFE14D" s={spr(f, w("1984"), 8, 240)} rot={-6} />}
      {!sickScene && f >= w("barry") && <Label text="DR. BARRY MARSHALL" x={540} y={420} s={spr(f, w("barry"))} color="#ffffff" />}
      {!sickScene && f >= w("drank") && <BigText text="GULP!" x={800} y={700} size={120} color="#b6ff7a" s={spr(f, w("drank"), 7, 300)} rot={8} />}
      {sickScene && f >= w("inflamed") && <BigText text="INFLAMED" x={540} y={260} size={150} color="#ff4d4d" s={spr(f, w("inflamed"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

const Proof: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const bact = spr(f, w("bacteria", 2), 10, 160);
  const gap = lerp(f, w("weakening"), w("shield", 2) + 10, 0, 0.8);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        <Wall f={f} mucus={1} bacteria={bact} gap={gap} />
      </svg>
      <Label text="H. PYLORI BACTERIA" x={540} y={300} s={bact} color="#3bd16f" />
      {f >= w("weakening") && <BigText text="SHIELD BROKEN" x={540} y={1300} size={110} color="#ff4d4d" s={spr(f, w("weakening"), 7, 300)} rot={-4} />}
    </AbsoluteFill>
  );
};

const Nobel: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const end = f >= line("end");
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + (f - line("nobel")) * 0.0015})` }}>
      <svg width={1080} height={1920}><Defs /><BFDefs />
        {end && <Doctor x={540} y={620} s={0.8} f={f} laugh={1} />}
        <Medal x={end ? 540 : 540} y={end ? 1160 : 860} s={(end ? 0.6 : 1.3) * spr(f, w("nobel"), 9, 160)} f={f} />
        <Burst f={f} start={w("nobel")} x={540} y={860} size={1.6} color="#f5c542" />
      </svg>
      {!end && f >= w("nobel") && <BigText text="NOBEL PRIZE" x={540} y={300} size={150} color="#f5c542" s={spr(f, w("nobel"), 7, 300)} rot={-5} />}
      {!end && f >= w("prize") && <Label text="2005" x={540} y={450} s={spr(f, w("prize"))} color="#ffffff" />}
      {end && f >= w("point") && <BigText text="POINT PROVEN" x={540} y={240} size={130} color="#FFE14D" s={spr(f, w("point"), 7, 300)} rot={-5} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const scenes: { start: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: 0, hue: 100, C: Hook },
  { start: line("why"), hue: 330, C: Why },
  { start: line("mucus"), hue: 90, C: WallScene },
  { start: line("blame"), hue: 20, C: Blame },
  { start: line("marshall"), hue: 220, C: Marshall },
  { start: line("proof"), hue: 120, C: Proof },
  { start: line("nobel"), hue: 45, C: Nobel },
];

export const Stomach: React.FC = () => {
  const f = useCurrentFrame();
  const idx = scenes.findIndex((s, i) => f >= s.start && (i === scenes.length - 1 || f < scenes[i + 1].start));
  const scene = scenes[Math.max(0, idx)];
  const cuts = [...scenes.slice(1).map((s) => s.start), w("meat"), line("replace"), line("ulcer"), line("sick"), line("end")];
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <SceneCut f={f} start={Math.max(...cuts.filter((c) => c <= f), 0)}>
        <scene.C f={f} />
      </SceneCut>
      <SpeedLines f={f} start={w("meat")} color="#ff4d4d" />
      <SpeedLines f={f} start={w("ulcer")} color="#ff4d4d" />
      <SpeedLines f={f} start={w("nobel")} color="#f5c542" />
      <Captions f={f} words={words} />
      <Progress f={f} total={STOMACH_TOTAL_FRAMES} />

      <Audio src={staticFile("stomach/voice.mp3")} />
      <Audio src={staticFile("sfx/bed.mp3")} volume={0.16} />
      {cuts.map((c) => <Sfx key={`w${c}`} name="whoosh" at={c} volume={0.45} />)}
      <Sfx name="boom" at={0} volume={0.7} />
      {[0, 8, 16, 24].map((d) => <Sfx key={`b${d}`} name="pop" at={w("steak") + d} volume={0.4} />)}
      <Sfx name="riser" at={w("meat")} volume={0.5} />
      <Sfx name="impact" at={w("meat")} volume={0.85} />
      <Sfx name="swoosh" at={w("digest")} />
      <Sfx name="swoosh" at={w("mucus")} />
      <Sfx name="sparkle" at={w("neutralizes")} volume={0.5} />
      <Sfx name="pop" at={w("replaced")} />
      <Sfx name="tick" at={w("days")} />
      <Sfx name="heartbeat" at={w("breaks")} volume={0.6} />
      <Sfx name="impact" at={w("ulcer")} volume={0.85} />
      <Sfx name="buzz" at={w("stress")} volume={0.35} />
      <Sfx name="buzz" at={w("spicy")} volume={0.35} />
      <Sfx name="riser" at={w("1984")} volume={0.5} />
      <Sfx name="impact" at={w("1984")} volume={0.7} />
      <Sfx name="pop" at={w("drank") + 6} />
      <Sfx name="heartbeat" at={w("inflamed") - 6} volume={0.6} />
      <Sfx name="impact" at={w("weakening")} volume={0.6} />
      <Sfx name="riser" at={w("nobel")} volume={0.55} />
      <Sfx name="boom" at={w("nobel")} volume={0.7} />
      <Sfx name="sparkle" at={w("nobel") + 4} volume={0.6} />
      <Sfx name="ding" at={w("point")} volume={0.6} />
    </AbsoluteFill>
  );
};
