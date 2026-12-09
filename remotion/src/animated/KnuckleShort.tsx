import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, random, interpolate } from "remotion";
import { fontFaceCSS } from "../styles/fonts";
import timing from "./timing.json";
import {
  T, FPS, lerp, useSpr, shake, Background, Defs, Fist, Burst, BigText, Label, Captions, Progress,
} from "./parts";

const at = (k: string) => T(timing.lines.find((l) => l.key === k)!.start);
export const TOTAL_FRAMES = T(timing.total + 0.8);

const S = {
  hook: 0, capsule: at("capsule"), fluid: at("fluid"), gas: at("gas"), stretch: at("stretch"),
  pressure: at("pressure"), pop: at("pop"), mri: at("mri"), wait: at("wait"), timer: at("timer"),
  doctor: at("doctor"), result: at("result"), end: at("end"),
};
const POP = T(15.9); // "forms." — the cavitation moment
const W = (s: number) => T(s); // word-timed frame helper

/* Every scene cut gets a quick punch-in so nothing ever sits still. */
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
/* 1. HOOK                                                             */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const sh = shake(f, W(0.16), 30);
  const xray = lerp(f, W(1.6), W(1.8), 0, 1);
  const stamp = spr(f, W(2.08), 9, 260);
  const zoom = 1 + f * 0.004;
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${zoom})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <Fist x={540} y={760} s={1.45} xray={xray} squeeze={f > W(0.16) && f < W(0.5) ? 1 : 0} />
        <Burst f={f} start={W(0.16)} x={540} y={520} size={1.4} />
        {stamp > 0.01 && (
          <g transform={`translate(540 700) scale(${2.2 - 1.2 * stamp}) rotate(-12)`} opacity={stamp}>
            <circle r={230} fill="none" stroke="#ff2d2d" strokeWidth={34} />
            <line x1={-160} y1={-160} x2={160} y2={160} stroke="#ff2d2d" strokeWidth={34} strokeLinecap="round" />
          </g>
        )}
      </svg>
      {f < W(1.6) && <BigText text="POP!" x={540} y={330} size={170} color="#FFE14D" s={spr(f, W(0.16), 7, 300)} rot={-8} />}
      {f >= W(2.08) && <BigText text="NOT BONES" x={540} y={300} size={120} color="#ff4d4d" s={stamp} rot={-4} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 2. THE JOINT (capsule → fluid → gas → stretch → pressure → pop)     */
/* ------------------------------------------------------------------ */
const Joint: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const cx = 540;
  const jy = 720; // joint centre

  // Separation of the bones while the finger is bent/pulled.
  const sep = interpolate(f, [S.stretch + 6, S.stretch + 40, POP, POP + 4], [0, 70, 90, 120], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const capsuleIn = spr(f, S.capsule + 18, 12, 120);
  const fluidIn = lerp(f, S.fluid + 6, S.fluid + 40, 0, 1);
  const gasIn = lerp(f, S.gas + 10, S.gas + 30, 0, 1);
  const bubble = spr(f, POP, 7, 260);

  // Camera per phase
  let cam = { s: 1, x: 0, y: 0, r: 0 };
  if (f < S.fluid) cam = { s: lerp(f, S.capsule, S.capsule + 40, 0.55, 1), x: 0, y: 0, r: lerp(f, S.capsule, S.fluid, -4, 0) };
  else if (f < S.gas) cam = { s: lerp(f, S.fluid, S.gas, 1.05, 1.2), x: 0, y: 0, r: lerp(f, S.fluid, S.gas, 0, 3) };
  else if (f < S.stretch) cam = { s: lerp(f, S.gas, S.gas + 30, 1.3, 2.1), x: 0, y: 0, r: 0 };
  else if (f < S.pressure) cam = { s: lerp(f, S.stretch, S.stretch + 20, 0.85, 0.95), x: 0, y: 40, r: lerp(f, S.stretch, S.pressure, 3, -3) };
  else if (f < S.pop) cam = { s: 1.05, x: -60, y: 0, r: 0 };
  else cam = { s: lerp(f, S.pop, POP, 1.2, 1.7), x: 0, y: 0, r: 0 };
  const sh = shake(f, POP, 40, 16);

  const gy = jy + sep / 2; // gap centre
  const rx = 250;
  const ry = 150 + sep * 0.9;

  // Dissolved gas particles
  const gather = lerp(f, S.pop, POP, 0, 1);
  const dots = new Array(46).fill(0).map((_, i) => {
    const a = random(`ga${i}`) * Math.PI * 2;
    const d = Math.sqrt(random(`gd${i}`));
    let x = cx + Math.cos(a) * d * (rx - 40) + Math.sin(f / 7 + i) * 6;
    let y = gy + Math.sin(a) * d * (ry - 30) + Math.cos(f / 9 + i) * 6;
    x = x + (cx - x) * gather;
    y = y + (gy - y) * gather;
    const vis = f < POP ? gasIn : 0;
    return <circle key={i} cx={x} cy={y} r={7} fill="#fff" opacity={vis * 0.9} />;
  });

  // Pressure gauge
  const gaugeIn = spr(f, S.pressure, 12, 160);
  const needle = interpolate(f, [S.pressure + 4, S.pressure + 36], [60, -60], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ transform: `translate(${cam.x + sh.x}px, ${cam.y + sh.y}px) scale(${cam.s}) rotate(${cam.r}deg)`, transformOrigin: `540px ${jy}px` }}>
      <svg width={1080} height={1920}>
        <Defs />
        {/* finger silhouette behind (skin, translucent) */}
        <rect x={cx - 300} y={-200} width={600} height={2400} rx={300} fill="url(#skin)" opacity={0.18} />
        {/* capsule + fluid */}
        <g opacity={capsuleIn}>
          <ellipse cx={cx} cy={gy} rx={rx * capsuleIn} ry={ry * capsuleIn} fill="url(#fluid)" opacity={fluidIn} />
          <ellipse cx={cx} cy={gy} rx={rx * capsuleIn} ry={ry * capsuleIn} fill="none" stroke="#ff7aa8" strokeWidth={14} strokeDasharray={f < S.fluid ? `${capsuleIn * 1600} 2000` : undefined} />
        </g>
        {dots}
        {/* upper bone (head) */}
        <g filter="url(#soft)">
          <rect x={cx - 105} y={-100} width={210} height={jy - 40 + 100} fill="url(#bone)" />
          <ellipse cx={cx} cy={jy - 50} rx={150} ry={78} fill="url(#bone)" />
        </g>
        {/* lower bone (cup) */}
        <g filter="url(#soft)">
          <path
            d={`M ${cx - 165} ${jy + 20 + sep} Q ${cx} ${jy + 110 + sep} ${cx + 165} ${jy + 20 + sep} L ${cx + 110} ${jy + 260 + sep} L ${cx + 110} 2100 L ${cx - 110} 2100 L ${cx - 110} ${jy + 260 + sep} Z`}
            fill="url(#bone)"
          />
        </g>
        {/* bubble */}
        {f >= POP && (
          <circle cx={cx} cy={gy} r={20 + 70 * bubble} fill="url(#bubble)" stroke="#fff" strokeWidth={6} />
        )}
        <Burst f={f} start={POP} x={cx} y={gy} size={1.3} />
        {/* gauge */}
        {f >= S.pressure && f < S.pop + 10 && (
          <g transform={`translate(860 330) scale(${gaugeIn})`}>
            <circle r={130} fill="#111" stroke="#fff" strokeWidth={10} />
            <path d="M -95 40 A 104 104 0 0 1 95 40" fill="none" stroke="#3bd16f" strokeWidth={20} />
            <path d="M -95 40 A 104 104 0 0 1 -60 -60" fill="none" stroke="#ff3b3b" strokeWidth={20} />
            <line x1={0} y1={0} x2={0} y2={-100} stroke="#FFE14D" strokeWidth={12} strokeLinecap="round" transform={`rotate(${needle})`} />
            <circle r={16} fill="#FFE14D" />
          </g>
        )}
      </svg>
      {/* labels */}
      {f >= S.capsule + 40 && f < S.fluid + 20 && <Label text="JOINT CAPSULE" x={540} y={jy - 330} s={spr(f, S.capsule + 40)} color="#ff7aa8" />}
      {f >= S.fluid + 30 && f < S.gas && <Label text="SYNOVIAL FLUID" x={540} y={jy + 330} s={spr(f, S.fluid + 30)} color="#7fe3ff" />}
      {f >= W(9.6) && f < S.stretch && <Label text="DISSOLVED GAS" x={540} y={jy - 260} s={spr(f, W(9.6))} color="#ffffff" />}
      {f >= S.stretch + 20 && f < S.pressure && <BigText text="⇕ STRETCH" x={540} y={1150} size={90} s={spr(f, S.stretch + 20)} color="#ff7aa8" />}
      {f >= S.pressure && f < S.pop && <BigText text="PRESSURE ↓" x={790} y={560} size={70} s={spr(f, S.pressure + 4)} color="#ff4d4d" />}
      {f >= POP && <BigText text="POP!" x={540} y={jy - 300} size={190} color="#FFE14D" s={spr(f, POP, 7, 300)} rot={-8} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 3. MRI                                                              */
/* ------------------------------------------------------------------ */
const MRI: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const local = f - S.mri;
  const monitor = f >= W(19.1);
  const stamp = spr(f, W(17.5), 9, 240);
  if (!monitor) {
    const slide = lerp(f, S.mri, W(18.9), 900, 0);
    return (
      <AbsoluteFill style={{ transform: `scale(${1 + local * 0.003})` }}>
        <svg width={1080} height={1920}>
          <Defs />
          <rect x={90} y={420} width={900} height={760} rx={140} fill="#e9eef3" stroke="#000" strokeWidth={10} filter="url(#soft)" />
          <circle cx={540} cy={800} r={250} fill="#1b2430" stroke="#9fb3c8" strokeWidth={24} />
          <circle cx={540} cy={800} r={250} fill="none" stroke="#4fd1ff" strokeWidth={6} opacity={0.4 + 0.4 * Math.sin(local / 3)} />
          <g transform={`translate(${540 + slide} 820) rotate(90)`}>
            <Fist x={0} y={0} s={0.55} />
          </g>
        </svg>
        <BigText text="2015" x={540} y={290} size={200} color="#FFE14D" s={stamp} rot={-6} />
      </AbsoluteFill>
    );
  }
  // Monitor view: grayscale scan, scanline, black void appears.
  const m = f - W(19.1);
  const scan = (m * 22) % 900;
  const sep = lerp(f, W(19.8), W(20.1), 0, 60);
  const voidR = spr(f, W(20.1), 7, 260);
  const blink = Math.floor(m / 8) % 2 === 0;
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, W(19.1), S.wait, 1.05, 1.25)})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <rect x={90} y={300} width={900} height={1000} rx={40} fill="#050505" stroke="#666" strokeWidth={16} />
        <g transform="translate(540 800)">
          <rect x={-90} y={-600} width={180} height={540} fill="#bbb" />
          <ellipse cx={0} cy={-70} rx={130} ry={70} fill="#ccc" />
          <path d={`M -140 ${10 + sep} Q 0 ${90 + sep} 140 ${10 + sep} L 90 ${240 + sep} L 90 470 L -90 470 L -90 ${240 + sep} Z`} fill="#aaa" />
          <ellipse cx={0} cy={sep / 2} rx={220} ry={120 + sep} fill="#777" opacity={0.35} />
          {f >= W(20.1) && <ellipse cx={0} cy={sep / 2 + 6} rx={60 * voidR} ry={45 * voidR} fill="#000" stroke="#fff" strokeWidth={3} />}
        </g>
        <rect x={90} y={300 + scan} width={900} height={8} fill="#4fd1ff" opacity={0.6} />
        {blink && <circle cx={170} cy={380} r={18} fill="#ff2d2d" />}
        <text x={205} y={394} fill="#ff2d2d" fontFamily="Montserrat" fontWeight={800} fontSize={42}>REC</text>
        <text x={850} y={394} fill="#4fd1ff" fontFamily="Montserrat" fontWeight={800} fontSize={42} textAnchor="end">MRI</text>
      </svg>
      {f >= W(20.1) && <Label text="← GAS BUBBLE" x={790} y={900} s={spr(f, W(20.3))} color="#ffffff" />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 4. Can't crack twice                                                */
/* ------------------------------------------------------------------ */
const Wait: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const squeeze = f > W(22.9) && f < W(23.6) ? 1 : 0;
  const wobble = squeeze ? Math.sin(f * 2) * 6 : 0;
  const no = spr(f, W(23.75), 8, 260);
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(f, S.wait, S.timer, 1, 1.12)}) rotate(${wobble * 0.3}deg)` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <Fist x={540 + wobble} y={780} s={1.3} squeeze={squeeze} />
      </svg>
      {f >= W(23.1) && f < W(23.75) && <BigText text="..." x={540} y={360} size={180} s={spr(f, W(23.1))} />}
      {f >= W(23.75) && <BigText text="NO POP" x={540} y={360} size={160} color="#ff4d4d" s={no} rot={-6} />}
      {f >= W(23.75) && <BigText text="✗" x={540} y={780} size={520} color="#ff2d2d" s={no} opacity={0.9} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 5. 20-minute timer                                                  */
/* ------------------------------------------------------------------ */
const Timer: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const p = lerp(f, W(25.4), W(27.3), 0, 1);
  const mins = Math.round(p * 20);
  const C = 2 * Math.PI * 300;
  const ringIn = spr(f, S.timer, 12, 160);
  const dots = new Array(30).fill(0).map((_, i) => {
    const a = random(`ta${i}`) * Math.PI * 2;
    const d = Math.sqrt(random(`td${i}`)) * 200;
    const visible = random(`tv${i}`) < p;
    return visible ? <circle key={i} cx={540 + Math.cos(a) * d} cy={780 + Math.sin(a) * d * 0.7} r={9} fill="#fff" opacity={0.9} /> : null;
  });
  return (
    <AbsoluteFill style={{ transform: `scale(${0.7 + 0.3 * ringIn})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <ellipse cx={540} cy={780} rx={230} ry={160} fill="url(#fluid)" />
        <circle cx={540} cy={780} r={300} fill="none" stroke="#ffffff22" strokeWidth={40} />
        <circle cx={540} cy={780} r={300} fill="none" stroke="#FFE14D" strokeWidth={40} strokeDasharray={`${C * p} ${C}`}
          transform="rotate(-90 540 780)" strokeLinecap="round" />
        {dots}
      </svg>
      <BigText text={`${mins} MIN`} x={540} y={780} size={150} s={1 + 0.06 * Math.sin(f / 2)} />
      <BigText text="RECHARGING..." x={540} y={300} size={90} color="#7fe3ff" s={spr(f, S.timer + 6)} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 6. The doctor experiment + result                                   */
/* ------------------------------------------------------------------ */
const Doctor: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  if (f < W(28.95)) {
    const glow = 0.6 + 0.4 * Math.sin(f / 3);
    return (
      <AbsoluteFill style={{ transform: `scale(${lerp(f, S.doctor, W(28.95), 1.1, 1.3)})` }}>
        <svg width={1080} height={1920}>
          <Defs />
          <Fist x={540} y={800} s={1.3} glow={glow} />
        </svg>
        <BigText text="ARTHRITIS?" x={540} y={330} size={140} color="#ff4d4d" s={spr(f, W(28.2), 8, 240)} rot={-4} />
      </AbsoluteFill>
    );
  }
  const years = Math.round(lerp(f, W(29.4), W(32.2), 0, 60));
  const cracks = Math.round(lerp(f, W(29.4), W(32.2), 0, 36500));
  const result = f >= S.result;
  const check = spr(f, W(33.18), 8, 260);
  const pulse = !result && Math.floor((f - W(29.4)) / 6) % 2 === 0 && f > W(29.4);
  const crackFrames = new Array(10).fill(0).map((_, i) => W(29.4) + i * 8);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <Defs />
        <Fist x={290} y={830} s={0.78} squeeze={pulse ? 1 : 0} />
        <Fist x={790} y={830} s={0.78} />
        {!result && crackFrames.map((cf) => <Burst key={cf} f={f} start={cf} x={290} y={680} size={0.6} />)}
        {result && (
          <>
            {[290, 790].map((x) => (
              <g key={x} transform={`translate(${x} 830) scale(${check})`}>
                <circle r={130} fill="#2ecc71" stroke="#000" strokeWidth={10} />
                <path d="M -60 0 L -15 45 L 65 -50" stroke="#fff" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))}
          </>
        )}
      </svg>
      <Label text="CRACKED" x={290} y={1120} s={spr(f, W(29.36))} color="#FFE14D" />
      <Label text="NEVER" x={790} y={1120} s={spr(f, W(30.4))} color="#ffffff" />
      {!result && <BigText text={`YEAR ${years}`} x={540} y={300} size={130} s={spr(f, W(29.0))} />}
      {!result && f > W(29.4) && <BigText text={`${cracks.toLocaleString("en-US")} CRACKS`} x={540} y={450} size={70} color="#FFE14D" />}
      {result && <BigText text="0 ARTHRITIS" x={540} y={360} size={140} color="#2ecc71" s={spr(f, S.result, 8, 240)} rot={-4} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 7. End                                                              */
/* ------------------------------------------------------------------ */
const End: React.FC<{ f: number }> = ({ f }) => {
  const spr = useSpr();
  const sh = shake(f, W(34.92), 34);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + (f - S.end) * 0.002})` }}>
      <svg width={1080} height={1920}>
        <Defs />
        <Fist x={540} y={800} s={1.45} squeeze={f > W(34.92) && f < W(35.3) ? 1 : 0} />
        <Burst f={f} start={W(34.92)} x={420} y={560} size={1.2} />
        <Burst f={f} start={W(34.98)} x={660} y={560} size={1.0} color="#7fe3ff" />
      </svg>
      {f >= W(34.92) && <BigText text="CRACK AWAY" x={540} y={330} size={115} color="#FFE14D" s={spr(f, W(34.92), 7, 300)} rot={-6} />}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Composition                                                         */
/* ------------------------------------------------------------------ */
const scenes: { start: number; end: number; hue: number; C: React.FC<{ f: number }> }[] = [
  { start: S.hook, end: S.capsule, hue: 210, C: Hook },
  { start: S.capsule, end: S.mri, hue: 225, C: Joint },
  { start: S.mri, end: S.wait, hue: 195, C: MRI },
  { start: S.wait, end: S.timer, hue: 260, C: Wait },
  { start: S.timer, end: S.doctor, hue: 200, C: Timer },
  { start: S.doctor, end: S.end, hue: 340, C: Doctor },
  { start: S.end, end: TOTAL_FRAMES, hue: 45, C: End },
];

// Hard cuts inside long scenes also get a whoosh + punch-in.
const cutFrames = [S.capsule, S.fluid, S.gas, S.stretch, S.pressure, S.pop, S.mri, W(19.1), S.wait, S.timer, S.doctor, W(28.95), S.result, S.end];

export const KnuckleShort: React.FC = () => {
  const f = useCurrentFrame();
  const scene = scenes.find((s) => f >= s.start && f < s.end) ?? scenes[scenes.length - 1];
  const lastCut = [...cutFrames].reverse().find((c) => f >= c) ?? 0;
  const ticks = new Array(20).fill(0).map((_, i) => Math.round(W(25.4) + (i / 20) * (W(27.3) - W(25.4))));
  const pops = [W(0.16), POP, W(34.92)];
  const crackPops = new Array(10).fill(0).map((_, i) => W(29.4) + i * 8);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <style>{fontFaceCSS}</style>
      <Background f={f} hue={scene.hue} />
      <Cut f={f} start={lastCut}>
        <scene.C f={f} />
      </Cut>
      <Captions f={f} />
      <Progress f={f} total={TOTAL_FRAMES} />

      <Audio src={staticFile("animated/voice.mp3")} />
      <Audio src={staticFile("animated/bed.mp3")} volume={0.35} />
      {cutFrames.map((c) => (
        <Sequence key={`w${c}`} from={Math.max(0, c - 4)} durationInFrames={15}>
          <Audio src={staticFile("animated/whoosh.mp3")} volume={0.45} />
        </Sequence>
      ))}
      {pops.map((p) => (
        <Sequence key={`p${p}`} from={p} durationInFrames={10}>
          <Audio src={staticFile("animated/pop.mp3")} volume={0.9} />
        </Sequence>
      ))}
      {crackPops.map((p) => (
        <Sequence key={`c${p}`} from={p} durationInFrames={10}>
          <Audio src={staticFile("animated/pop.mp3")} volume={0.25} />
        </Sequence>
      ))}
      {ticks.map((t) => (
        <Sequence key={`t${t}`} from={t} durationInFrames={3}>
          <Audio src={staticFile("animated/tick.mp3")} volume={0.5} />
        </Sequence>
      ))}
      <Sequence from={W(33.18)} durationInFrames={20}>
        <Audio src={staticFile("animated/ding.mp3")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const KNUCKLE_FPS = FPS;
