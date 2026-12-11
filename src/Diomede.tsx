import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, spring, useVideoConfig} from 'remotion';
import GEO from './dio_geo.json';
import TL from './dio_tl.json';

const FPS = 60;
export const DIO_FRAMES = Math.round((TL.end + 1.6) * FPS);
const C: Record<string, number> = TL.cue as any;
type P = [number, number];
const G: any = GEO;

const LAYERS = [
  {src: 'dio/L1.jpg', ext: [-1500, 1500, -2667, 2667]},
  {src: 'dio/L2.jpg', ext: [-70, 70, -124.4, 124.4]},
  {src: 'dio/L3.jpg', ext: [-8, 8, -14.22, 14.22]},
];

// ---------- camera ----------
type K = [number, number, number, number]; // t, cx, cy, wkm
const KEYS: K[] = [
  [0, 0, 0, 3000], [2.18, 0, 0, 3000],
  [3.5, 0, -20, 1450],
  [C.right, 30, -10, 1700],
  [C.alaska - 0.3, 60, 0, 2150],
  [C.sit, 20, 0, 1900],
  [C.sit + 1.0, 0.6, 0.9, 55],
  [C.little1 - 0.3, 0.6, 0.9, 34],
  [C.little1 + 0.6, 3.4, 2.9, 9.2],
  [C.and3 - 0.1, 3.2, 2.8, 8.2],
  [C.km + 0.3, -0.6, 1.0, 15],
  [C.big1 + 0.6, -2.7, -0.3, 12.5],
  [C.but - 0.1, -2.5, 0, 11.6],
  [C.idl + 0.3, -0.3, 0.6, 16.5],
  [C.sunday - 0.2, -0.3, 0.7, 15.8],
  [C.yesterday - 0.4, -0.3, 0.8, 15.0],
  [C.winter, -0.2, 0.9, 14.2],
  [C.walk, 0.4, 1.3, 12.6],
  [C.during + 0.2, 0.4, 1.3, 12.0],
  [C.cold + 0.9, 2, 0, 150],
  [C.soviets - 0.2, 6, 0, 128],
  [C.soviets + 0.8, -2.7, -0.4, 12.5],
  [C.then - 0.2, -2.3, 0, 11.2],
  [C.y1987 + 0.5, 1.2, 1.6, 9.4],
  [C.swam, 1.3, 1.5, 8.4],
  [C.hours2 + 0.2, 0.6, 1.1, 8.6],
  [C.months - 0.2, 0.6, 1.1, 9.4],
  [C.gorbachev, 0, -20, 1700],
  [C.two - 0.3, 20, -10, 1500],
  [C.two + 0.8, -0.3, 0.8, 15.5],
  [C.would, -0.3, 0.8, 14.2],
  [TL.end + 1.6, -0.3, 0.8, 13.4],
];
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const camAt = (t: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0])));
  const e = eio(u);
  const zoomIn = b[3] < a[3] * 0.5, zoomOut = b[3] > a[3] * 2;
  const ec = zoomIn ? 1 - Math.pow(1 - u, 3) * (1 - u) : zoomOut ? Math.pow(u, 3) : e;
  const lw = Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * e;
  return {cx: a[1] + (b[1] - a[1]) * ec, cy: a[2] + (b[2] - a[2]) * ec, w: Math.exp(lw)};
};

// ---------- helpers ----------
const pop = (f: number, t0: number, fps = FPS) =>
  t0 * fps > f ? 0 : spring({frame: f - t0 * fps, fps, config: {damping: 11, stiffness: 170, mass: 0.6}});
const fadeOut = (t: number, t1: number, d = 0.35) => (t1 <= 0 ? 1 : interpolate(t, [t1 - d, t1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
const vis = (t: number, t0: number, t1: number) => t >= t0 && (t1 <= 0 || t < t1);
const pathD = (pts: number[][]) => 'M' + pts.map((p) => `${p[0]},${p[1]}`).join('L') + 'Z';
const lineD = (pts: number[][]) => 'M' + pts.map((p) => `${p[0]},${p[1]}`).join('L');

const FONT = `@font-face{font-family:'InterD';font-weight:600;src:url(${staticFile('dio/inter-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:'InterD';font-weight:800;src:url(${staticFile('dio/inter-latin-800-normal.woff2')}) format('woff2');}
@font-face{font-family:'InterD';font-weight:900;src:url(${staticFile('dio/inter-latin-900-normal.woff2')}) format('woff2');}`;

const clampX = (x: number, text: string, size: number, s: number, extra = 0) => {
  const hw = (text.length * size * 0.64 + extra) * 0.5 * Math.max(s, 0.6);
  const lo = 540 - 540 / 1.13 + 20, hi = 540 + 540 / 1.13 - 20;
  return Math.max(lo + hw, Math.min(hi - hw, x));
};
const Chip: React.FC<{x: number; y: number; s: number; text: string; icon?: string; bg?: string; fg?: string; size?: number; glow?: string; rot?: number}> = ({x, y, s, text, icon, bg = 'rgba(12,22,30,0.82)', fg = '#fff', size = 46, glow, rot = 0}) => {
  if (s <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: clampX(x, text, size, s, icon ? size * 1.4 : size), top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`, display: 'flex', alignItems: 'center', gap: size * 0.3,
      padding: `${size * 0.26}px ${size * 0.5}px`, borderRadius: size * 0.42, background: bg, color: fg, fontFamily: 'InterD', fontWeight: 800, fontSize: size, whiteSpace: 'nowrap',
      boxShadow: `0 ${size * 0.12}px ${size * 0.5}px rgba(0,0,0,0.45)${glow ? `, 0 0 ${size * 0.6}px ${glow}` : ''}`, border: '2px solid rgba(255,255,255,0.18)', letterSpacing: -0.5}}>
      {icon ? <Img src={staticFile(icon)} style={{width: size * 1.05, height: size * 1.05}} /> : null}
      <span>{text}</span>
    </div>
  );
};

const Label: React.FC<{x: number; y: number; s: number; text: string; size?: number; color?: string; glow?: string}> = ({x, y, s, text, size = 64, color = '#fff', glow}) => {
  if (s <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: clampX(x, text, size, s), top: y, transform: `translate(-50%,-50%) scale(${s})`, fontFamily: 'InterD', fontWeight: 800, fontSize: size, color, whiteSpace: 'nowrap', letterSpacing: -1,
      textShadow: `0 3px 10px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)${glow ? `, 0 0 22px ${glow}, 0 0 44px ${glow}` : ''}`}}>{text}</div>
  );
};

const Icon: React.FC<{x: number; y: number; s: number; src: string; size: number; rot?: number; op?: number}> = ({x, y, s, src, size, rot = 0, op = 1}) =>
  s <= 0.001 ? null : (
    <Img src={staticFile(src)} style={{position: 'absolute', left: x, top: y, width: size, height: size, opacity: op, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`,
      filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.55))'}} />
  );

export const Diomede: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const cam = camAt(t);
  const prev = camAt(Math.max(0, t - 1 / fps));
  const s = 1080 / cam.w;
  const vz = Math.abs(Math.log(cam.w / prev.w)) * fps;
  const vp = Math.hypot(cam.cx - prev.cx, cam.cy - prev.cy) * s;
  const blur = Math.min(7, vz * 1.1 + vp * 0.06);
  const W2S = (p: P | number[]): [number, number] => [540 + (p[0] - cam.cx) * s, 960 + (p[1] - cam.cy) * s];

  // layer alphas
  const a2 = interpolate(cam.w, [140, 260], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const a3 = interpolate(cam.w, [17, 26], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const a1 = 1;
  const globeOn = t < 2.4;
  const gIdx = Math.min(131, Math.floor(f));
  const gAlpha = interpolate(t, [2.0, 2.18], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const layerEl = (L: typeof LAYERS[number], a: number, i: number) => {
    if (a <= 0.001) return null;
    const [x0, x1, y0, y1] = L.ext;
    const [sx, sy] = W2S([x0, -y1]);
    const w = (x1 - x0) * s, h = (y1 - y0) * s;
    if (sx > 1300 || sy > 2200 || sx + w < -200 || sy + h < -300) return null;
    return <Img key={i} src={staticFile(L.src)} style={{position: 'absolute', left: sx, top: sy, width: w, height: h, opacity: a}} />;
  };

  // ---- overlay states
  const T = C;
  const sw = 1 / s; // world units per px
  const g = `translate(540 960) scale(${s}) translate(${-cam.cx} ${-cam.cy})`;
  const countriesA = Math.max(
    interpolate(t, [T.alaska - 0.5, T.alaska, T.sit + 0.4, T.sit + 0.8], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
    interpolate(t, [T.gorbachev - 0.3, T.gorbachev + 0.3, T.two, T.two + 0.4], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
  );
  const littleA = interpolate(t, [T.little1, T.little1 + 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (cam.w < 60 ? 1 : 0);
  const bigA = interpolate(t, [T.big1, T.big1 + 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (cam.w < 60 ? 1 : 0);
  const idlP = interpolate(t, [T.idl - 0.2, T.idl + 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const iceP = interpolate(t, [T.winter + 0.3, T.ice + 0.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}) *
    interpolate(t, [T.during + 0.3, T.during + 0.9], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const curtainA = interpolate(t, [T.cold + 0.5, T.curtain, T.soviets, T.soviets + 0.6], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const swimP = interpolate(t, [T.swam - 0.3, T.hours2 + 0.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const routeA = interpolate(t, [T.swam - 0.6, T.swam - 0.3, T.months + 0.5, T.months + 0.9], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const A = G.pts.swimA, B = G.pts.swimB;
  const ctrl = [(A[0] + B[0]) / 2 + 0.2, (A[1] + B[1]) / 2 + 0.9];
  const bez = (u: number) => [
    (1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * ctrl[0] + u * u * B[0],
    (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * ctrl[1] + u * u * B[1]];
  const routePts = Array.from({length: 41}, (_, i) => bez(i / 40));
  const swimPos = bez(swimP);

  const idlX = (G.idl as number[][]).find(() => true) ? 1.02 : 1.02; // IDL x in strait (km)
  const [idlSX] = W2S([1.02, 0]);

  // houses
  const vil = G.pts.village as number[];
  const houseOff = [[0, 0], [0.22, -0.18], [-0.12, 0.25], [0.3, 0.2], [0.1, -0.42], [-0.05, 0.55]];
  const bb = G.pts.bigbase as number[];
  const bigHouseOff = [[0.4, 0.3], [0.7, -0.2], [0.2, -0.6], [0.9, 0.5]];

  // ruler
  const R0 = [1.93, 2.35], R1 = [0.23, 1.05];
  const rulerP = interpolate(t, [T.and3, T.km + 0.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const rulerA = interpolate(t, [T.big1 + 0.6, T.but], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // tilt
  const tilt = 9;

  // captions
  const cap = (TL.caps as any[]).find((c) => t >= c[0] && t < c[1]);
  const capS = cap ? interpolate(t, [cap[0], cap[0] + 0.08], [0.92, 1], {extrapolateRight: 'clamp'}) : 0;

  const L = (x: number, y: number) => W2S([x, y]);
  const lit = G.pts.little as number[];
  const bigC = G.pts.big as number[];

  return (
    <AbsoluteFill style={{background: '#0b2a34', overflow: 'hidden'}}>
      <style>{FONT}</style>
      <AbsoluteFill style={{zIndex: 1, transform: `perspective(2000px) rotateX(${tilt}deg) scale(1.13)`, transformOrigin: '50% 62%', filter: blur > 0.4 ? `blur(${blur.toFixed(2)}px)` : undefined}}>
        {/* map layers */}
        {a2 < 0.999 ? layerEl(LAYERS[0], a1, 0) : null}
        {a3 < 0.999 ? layerEl(LAYERS[1], a2, 1) : null}
        {layerEl(LAYERS[2], a3, 2)}
        {globeOn ? <Img src={staticFile(`dio/globe/g${String(gIdx).padStart(4, '0')}.jpg`)} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: gAlpha}} /> : null}

        {/* vector overlays */}
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <defs>
            <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
            <filter id="gl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
            <filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={9 * sw} /></filter>
            <filter id="icef" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="4" seed="4" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <pattern id="crk" width="160" height="160" patternUnits="userSpaceOnUse">
              <path d="M0 40 L50 55 L90 20 L160 48 M60 160 L70 100 L120 90 L150 130 M20 160 L30 110 L0 90" stroke="rgba(120,170,200,0.55)" strokeWidth="2.2" fill="none" />
            </pattern>
            <linearGradient id="split" x1="0" x2="1">
              <stop offset="0" stopColor="rgba(230,40,40,0.38)" /><stop offset="0.5" stopColor="rgba(0,0,0,0)" /><stop offset="1" stopColor="rgba(40,110,255,0.38)" />
            </linearGradient>
          </defs>

          {/* countries glow (regional) */}
          {countriesA > 0.01 ? (
            <g transform={g} opacity={countriesA}>
              {G.RUS.map((r: number[][], i: number) => <path key={'r' + i} d={pathD(r)} fill="rgba(235,40,40,0.42)" stroke="rgba(255,90,90,0.95)" strokeWidth={2.4 * sw} />)}
              {G.USA.map((r: number[][], i: number) => <path key={'u' + i} d={pathD(r)} fill="rgba(40,120,255,0.42)" stroke="rgba(110,180,255,0.95)" strokeWidth={2.4 * sw} />)}
              <g filter="url(#glw)">
                {G.RUS.map((r: number[][], i: number) => <path key={'rg' + i} d={pathD(r)} fill="none" stroke="rgba(255,60,60,0.9)" strokeWidth={7 * sw} />)}
                {G.USA.map((r: number[][], i: number) => <path key={'ug' + i} d={pathD(r)} fill="none" stroke="rgba(70,150,255,0.9)" strokeWidth={7 * sw} />)}
              </g>
            </g>
          ) : null}

          {/* ice curtain split tint */}
          {curtainA > 0.01 ? (() => {
            const idl = G.idl as number[][];
            const leftP = [...idl, [-9000, idl[idl.length - 1][1]], [-9000, idl[0][1]]];
            const rightP = [...idl, [9000, idl[idl.length - 1][1]], [9000, idl[0][1]]];
            return (
              <g transform={g} opacity={curtainA}>
                <path d={pathD(leftP)} fill="rgba(230,40,40,0.26)" />
                <path d={pathD(rightP)} fill="rgba(40,110,255,0.26)" />
              </g>
            );
          })() : null}

          {/* ice bridge: textured ice growing from both coasts, masked around the islands */}
          {iceP > 0.01 ? (
            <g transform={g}>
              <mask id="icem" maskUnits="userSpaceOnUse" x={-40} y={-40} width={80} height={80}>
                <g filter="url(#icef)">
                  <circle cx={2.6} cy={2.0} r={0.3 + iceP * 7.5} fill="white" />
                  <circle cx={-1.6} cy={0.4} r={0.3 + iceP * 7.5} fill="white" />
                  <circle cx={0.6} cy={1.4} r={Math.max(0, iceP - 0.3) * 10} fill="white" />
                </g>
                {G.little.concat(G.big).map((r: number[][], i: number) => <path key={i} d={pathD(r)} fill="black" />)}
              </mask>
              <image href={staticFile('dio/ice.jpg')} x={-12} y={-12} width={24} height={24} preserveAspectRatio="none" mask="url(#icem)" opacity={0.96} />
              <g mask="url(#icem)">
                <rect x={-40} y={-40} width={80} height={80} fill="rgba(120,200,255,0.10)" />
              </g>
            </g>
          ) : null}

          {/* island glows */}
          {littleA > 0.01 ? (
            <g transform={g} opacity={littleA}>
              {G.little.map((r: number[][], i: number) => <path key={i} d={pathD(r)} fill={`rgba(60,140,255,${0.13 * (1 - iceP)})`} stroke="#9cd0ff" strokeWidth={4 * sw} />)}
              <g filter="url(#glw)">{G.little.map((r: number[][], i: number) => <path key={i} d={pathD(r)} fill="none" stroke="#3d8bff" strokeWidth={12 * sw} />)}</g>
            </g>
          ) : null}
          {bigA > 0.01 ? (
            <g transform={g} opacity={bigA}>
              {G.big.map((r: number[][], i: number) => <path key={i} d={pathD(r)} fill={`rgba(255,60,50,${0.13 * (1 - iceP)})`} stroke="#ffb0a8" strokeWidth={4 * sw} />)}
              <g filter="url(#glw)">{G.big.map((r: number[][], i: number) => <path key={i} d={pathD(r)} fill="none" stroke="#ff3b30" strokeWidth={12 * sw} />)}</g>
            </g>
          ) : null}

          {/* pulse rings on the two islands */}
          {vis(t, T.sit - 0.2, T.little1 + 0.4) ? (
            [lit, bigC].map((p, i) => {
              const ph = ((t - T.sit) * 1.4 + i * 0.3) % 1;
              const [x, y] = W2S(p);
              return <circle key={i} cx={x} cy={y} r={20 + ph * 90} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={5} opacity={(1 - ph) * interpolate(t, [T.sit - 0.2, T.sit + 0.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />;
            })
          ) : null}

          {/* ruler */}
          {rulerP > 0.01 && rulerA > 0.01 ? (() => {
            const [x0, y0] = W2S(R0), [x1, y1] = W2S(R1);
            const xe = x0 + (x1 - x0) * rulerP, ye = y0 + (y1 - y0) * rulerP;
            return (
              <g opacity={rulerA}>
                <line x1={x0} y1={y0} x2={xe} y2={ye} stroke="#fff" strokeWidth={7} strokeLinecap="round" />
                <line x1={x0} y1={y0} x2={xe} y2={ye} stroke="#fff" strokeWidth={14} strokeLinecap="round" opacity={0.4} filter="url(#gl2)" />
                <circle cx={x0} cy={y0} r={12} fill="#fff" />
                {rulerP > 0.98 ? <circle cx={x1} cy={y1} r={12} fill="#fff" /> : null}
              </g>
            );
          })() : null}

          {/* International Date Line */}

          {/* swim route */}
          {routeA > 0.01 ? (() => {
            const pts = routePts.map((p) => W2S(p));
            const n = Math.max(2, Math.round(swimP * 40) + 1);
            return (
              <g opacity={routeA}>
                <path d={lineD(pts)} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={5} strokeDasharray="4 14" strokeLinecap="round" />
                <path d={lineD(pts.slice(0, n))} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
                <path d={lineD(pts.slice(0, n))} fill="none" stroke="#7fd1ff" strokeWidth={18} strokeLinecap="round" opacity={0.5} filter="url(#gl2)" />
              </g>
            );
          })() : null}

          {/* swim ripples */}
          {vis(t, T.swam - 0.3, T.hours2 + 0.6) ? [0, 1, 2].map((k) => {
            const ph = ((t * 1.6 + k / 3) % 1);
            const [x, y] = W2S(swimPos);
            return <ellipse key={k} cx={x} cy={y + 18} rx={30 + ph * 70} ry={(30 + ph * 70) * 0.45} fill="none" stroke="white" strokeWidth={3} opacity={(1 - ph) * 0.7} />;
          }) : null}
        </svg>

        {/* IDL reveal: draw the line progressively with a clip */}
        {idlP > 0.01 ? (
          <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, clipPath: `inset(0 0 ${Math.max(0, (1 - idlP) * 100)}% 0)`}}>
            <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
              <defs><filter id="gl3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter></defs>
              <path d={lineD((G.idl as number[][]).map((p) => W2S(p)))} fill="none" stroke="#ffd23f" strokeWidth={22} opacity={0.55 + 0.4 * curtainA} filter="url(#gl3)" />
              <path d={lineD((G.idl as number[][]).map((p) => W2S(p)))} fill="none" stroke="#fff1a8" strokeWidth={7} strokeDasharray="30 18" strokeLinecap="round" />
            </svg>
          </div>
        ) : null}

        {/* ---------- HTML overlays (labels, icons, chips) ---------- */}
        {/* hook arrow at strait */}
        {vis(t, 2.6, T.right + 0.6) ? (() => {
          const [x, y] = W2S([0, 0]);
          const sc = pop(f, 2.7) * fadeOut(t, T.right + 0.6);
          const bob = Math.sin(t * 7) * 8;
          return (
            <>
              <div style={{position: 'absolute', left: x, top: y, width: 26, height: 26, borderRadius: 13, background: '#ff3b30', transform: `translate(-50%,-50%) scale(${sc})`, boxShadow: '0 0 24px 10px rgba(255,59,48,0.7)'}} />
              <svg width={120} height={120} style={{position: 'absolute', left: x - 120 + bob, top: y - 125 - bob, transform: `scale(${sc})`, transformOrigin: '100% 100%'}}>
                <path d="M10 10 L95 95 M95 95 L95 45 M95 95 L45 95" stroke="white" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" style={{filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.6))'}} />
              </svg>
              <Chip x={x + 10} y={y - 190} s={pop(f, T.tomorrow) * fadeOut(t, T.right + 0.6)} text="TOMORROW?" icon="dio/cal.svg" bg="rgba(255,255,255,0.95)" fg="#10202a" size={50} />
            </>
          );
        })() : null}

        {/* region labels */}
        {(() => {
          const ra = countriesA * (vis(t, T.gorbachev - 0.5, T.two + 0.5) ? 0 : 1);
          const [ax, ay] = W2S(G.pts.alaska), [rx, ry] = W2S(G.pts.russia), [bx, by] = W2S([0, -70]);
          return (
            <>
              <Label x={ax - 60} y={ay} s={ra * pop(f, T.alaska)} text="ALASKA" size={84} glow="rgba(60,140,255,0.9)" />
              <Label x={rx} y={ry} s={ra * pop(f, T.russia)} text="RUSSIA" size={84} glow="rgba(255,60,60,0.9)" />
              <Label x={bx} y={by - 40} s={pop(f, T.bering) * fadeOut(t, T.sit + 0.6)} text="Bering Strait" size={58} />
              {vis(t, T.gorbachev - 0.5, T.two + 0.5) ? (
                <>
                  <Label x={ax - 60} y={ay} s={countriesA} text="USA" size={90} glow="rgba(60,140,255,0.9)" />
                  <Label x={rx} y={ry} s={countriesA} text="USSR" size={90} glow="rgba(255,60,60,0.9)" />
                </>
              ) : null}
            </>
          );
        })()}

        {/* island labels */}
        {(() => {
          const lA = littleA * (vis(t, 0, T.yesterday + 0.1) ? 1 : 0);
          const bA = bigA * (vis(t, 0, T.tomorrowI + 0.1) ? 1 : 0);
          const [lx, ly] = W2S([lit[0], lit[1] - 2.3]);
          const [gx, gy] = W2S([bigC[0], bigC[1] - 5.0]);
          const [lx2, ly2] = W2S([lit[0], lit[1] + 2.6]);
          const [gx2, gy2] = W2S([bigC[0], bigC[1] + 5.2]);
          const yA = vis(t, T.yesterday, T.during + 0.6) ? pop(f, T.yesterday) * fadeOut(t, T.during + 0.6) : 0;
          const tA = vis(t, T.tomorrowI, T.during + 0.6) ? pop(f, T.tomorrowI) * fadeOut(t, T.during + 0.6) : 0;
          const late = vis(t, T.two, T.would + 0.3) ? pop(f, T.two + 0.2) * fadeOut(t, T.would + 0.3) : 0;
          const late2 = vis(t, T.countries - 0.1, T.would + 0.3) ? pop(f, T.countries) * fadeOut(t, T.would + 0.3) : 0;
          return (
            <>
              <Label x={lx} y={ly} s={lA * pop(f, T.little1) * fadeOut(t, T.sunday)} text="Little Diomede" size={62} glow="rgba(60,140,255,0.8)" />
              <Label x={gx} y={gy} s={bA * pop(f, T.big1) * fadeOut(t, T.monday)} text="Big Diomede" size={62} glow="rgba(255,60,60,0.8)" />
              <Chip x={lx} y={ly + 78} s={vis(t, T.belongs, T.and3 + 0.3) ? pop(f, T.belongs) * fadeOut(t, T.and3 + 0.3) : 0} text="USA" icon="dio/us.svg" size={40} />
              <Chip x={gx} y={gy + 78} s={vis(t, T.russian, T.but + 0.6) ? pop(f, T.russian) * fadeOut(t, T.but + 0.6) : 0} text="RUSSIA" icon="dio/ru.svg" size={40} />
              <Label x={lx} y={ly} s={yA} text="YESTERDAY ISLAND" size={58} color="#bfe1ff" glow="rgba(60,140,255,0.9)" />
              <Label x={gx} y={gy} s={tA} text="TOMORROW ISLAND" size={58} color="#ffd2cc" glow="rgba(255,60,60,0.9)" />
              <Label x={lx2} y={ly2} s={late} text="USA" size={70} glow="rgba(60,140,255,0.9)" />
              <Label x={gx2} y={gy2} s={late2} text="RUSSIA" size={70} glow="rgba(255,60,60,0.9)" />
            </>
          );
        })()}

        {/* 80 people + houses */}
        {(() => {
          const [px, py] = W2S([lit[0] + 0.2, lit[1] + 2.5]);
          const sc = vis(t, T.eighty, T.and3 + 0.4) ? pop(f, T.eighty) * fadeOut(t, T.and3 + 0.4) : 0;
          return <Chip x={px} y={py} s={sc} text="≈ 80 people" icon="dio/people.svg" size={46} />;
        })()}
        {houseOff.map((o, i) => {
          const t0 = T.eighty + 0.25 + i * 0.09;
          const [x, y] = W2S([vil[0] + o[0] * 0.8, vil[1] + o[1] * 0.8]);
          const sc = vis(t, t0, T.cold + 0.8) ? pop(f, t0) * fadeOut(t, T.cold + 0.8) : 0;
          return <Icon key={i} x={x} y={y} s={sc} src={i % 2 ? 'dio/house.svg' : 'dio/house2.svg'} size={Math.max(34, Math.min(70, s * 0.45))} />;
        })}

        {/* ruler label */}
        {rulerP > 0.6 ? (() => {
          const m = [(R0[0] + R1[0]) / 2, (R0[1] + R1[1]) / 2];
          const [x, y] = W2S(m);
          return <Chip x={x + 10} y={y + 75} s={pop(f, T.km) * rulerA} text="3.8 km" size={48} bg="rgba(255,255,255,0.96)" fg="#10202a" />;
        })() : null}

        {/* IDL label */}
        {(() => {
          const [x, y] = W2S([1.02, -6.4]);
          const sc = vis(t, T.idl, T.during + 0.4) ? pop(f, T.idl + 0.3) * fadeOut(t, T.during + 0.4) : 0;
          return <Chip x={x} y={Math.max(330, y)} s={sc} text="International Date Line" size={40} bg="rgba(255,214,64,0.95)" fg="#2a2000" glow="rgba(255,214,64,0.7)" />;
        })()}

        {/* day/time chips */}
        {(() => {
          const [lx, ly] = W2S([lit[0], lit[1] - 2.3]);
          const [gx, gy] = W2S([bigC[0], bigC[1] - 5.0]);
          const sA = vis(t, T.sunday, T.yesterday - 0.2) ? pop(f, T.sunday) * fadeOut(t, T.yesterday - 0.2) : 0;
          const mA = vis(t, T.monday, T.yesterday - 0.2) ? pop(f, T.monday) * fadeOut(t, T.yesterday - 0.2) : 0;
          const hA = vis(t, T.h21, T.yesterday - 0.2) ? pop(f, T.h21) * fadeOut(t, T.yesterday - 0.2) : 0;
          const [cx, cy] = W2S([1.02, 3.9]);
          return (
            <>
              <Chip x={lx} y={ly} s={sA} text="SUN · 3:00 PM" icon="dio/sun.svg" size={50} bg="rgba(20,70,160,0.92)" glow="rgba(60,140,255,0.7)" />
              <Chip x={gx} y={Math.max(430, gy)} s={mA} text="MON · 12:00 PM" icon="dio/cal.svg" size={50} bg="rgba(170,30,30,0.92)" glow="rgba(255,60,60,0.7)" />
              <Chip x={cx} y={cy} s={hA} text="+21 HOURS" icon="dio/clock.svg" size={66} bg="rgba(255,255,255,0.96)" fg="#10202a" rot={-3} />
            </>
          );
        })()}

        {/* ice icons + footprints + illegal */}
        {[[-0.2, -1.5], [2.6, -0.2], [0.6, 3.4], [-1.4, 2.6]].map((o, i) => {
          const t0 = T.freezes + 0.15 * i;
          const [x, y] = W2S(o);
          const sc = vis(t, t0, T.walk) ? pop(f, t0) * fadeOut(t, T.walk) : 0;
          return <Icon key={i} x={x} y={y} s={sc} src="dio/snow.svg" size={70} rot={t * 40 + i * 30} />;
        })}
        {Array.from({length: 7}, (_, i) => {
          const u = i / 6;
          const p = [1.93 + (0.23 - 1.93) * u, 2.35 + (1.05 - 2.35) * u + (i % 2 ? 0.12 : -0.12)];
          const t0 = T.walk + 0.1 + i * 0.2;
          const [x, y] = W2S(p);
          const sc = vis(t, t0, T.during + 0.5) ? pop(f, t0) * fadeOut(t, T.during + 0.5) : 0;
          return <Icon key={i} x={x} y={y} s={sc} src="dio/feet.svg" size={64} rot={Math.atan2(1.05 - 2.35, 0.23 - 1.93) * 180 / Math.PI + 90} />;
        })}
        {(() => {
          const sc = vis(t, T.illegal - 0.1, T.during + 0.5) ? pop(f, T.illegal - 0.05) * fadeOut(t, T.during + 0.5) : 0;
          const [x, y] = W2S([1.0, 1.6]);
          return (
            <>
              <Icon x={x} y={y - 40} s={sc} src="dio/ban.svg" size={230} />
              <Chip x={x} y={y + 120} s={sc} text="ILLEGAL" size={62} bg="rgba(220,30,30,0.95)" glow="rgba(255,40,40,0.8)" rot={-4} />
            </>
          );
        })()}

        {/* cold war */}
        {(() => {
          const sc = vis(t, T.cold - 0.2, T.soviets + 0.4) ? pop(f, T.cold) * fadeOut(t, T.soviets + 0.4) : 0;
          const ic = vis(t, T.curtain - 0.1, T.soviets + 0.4) ? pop(f, T.curtain) * fadeOut(t, T.soviets + 0.4) : 0;
          return (
            <>
              <Chip x={540} y={420} s={sc} text="COLD WAR · 1947–1991" size={54} bg="rgba(235,225,205,0.96)" fg="#2a2010" />
              <Label x={idlSX} y={760} s={ic} text="ICE CURTAIN" size={88} glow="rgba(255,255,255,0.7)" />
            </>
          );
        })()}

        {/* soviets moved everyone off big diomede: houses leave */}
        {bigHouseOff.map((o, i) => {
          const t0 = T.soviets + 0.1 + i * 0.08;
          const leave = interpolate(t, [T.everyone + 0.1, T.everyone + 1.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
          const [x, y] = W2S([bb[0] + o[0] - leave * 9, bb[1] + o[1]]);
          const sc = vis(t, t0, T.everyone + 1.3) ? pop(f, t0) * (1 - leave * 0.6) : 0;
          return <Icon key={i} x={x} y={y} s={sc} src="dio/house.svg" size={62} op={1 - leave} />;
        })}
        {(() => {
          const [x, y] = W2S([bb[0] + 0.5, bb[1]]);
          const sc = vis(t, T.border - 0.1, T.then + 0.3) ? pop(f, T.border) * fadeOut(t, T.then + 0.3) : 0;
          return (
            <>
              <Icon x={x - 50} y={y} s={sc} src="dio/guard.svg" size={110} />
              <Chip x={x + 10} y={y + 120} s={sc} text="Border guards only" size={44} bg="rgba(170,30,30,0.92)" />
            </>
          );
        })()}

        {/* 1987 swim */}
        {(() => {
          const yr = vis(t, T.y1987 - 0.1, T.swam) ? pop(f, T.y1987) * fadeOut(t, T.swam) : 0;
          const sim = vis(t, T.swimmer - 0.1, T.months + 0.5) ? pop(f, T.swimmer) * fadeOut(t, T.months + 0.5) : 0;
          const nm = vis(t, T.lynne, T.freezing) ? pop(f, T.lynne) * fadeOut(t, T.freezing) : 0;
          const th = vis(t, T.freezing - 0.6, T.swam + 0.6) ? pop(f, T.freezing - 0.5) * fadeOut(t, T.swam + 0.6) : 0;
          const st = vis(t, T.hours2 - 0.9, T.months + 0.4) ? pop(f, T.hours2 - 0.8) * fadeOut(t, T.months + 0.4) : 0;
          const [x, y] = W2S(swimPos);
          return (
            <>
              <Chip x={540} y={430} s={yr} text="1987" size={110} bg="rgba(255,255,255,0.96)" fg="#10202a" />
              <Icon x={x} y={y} s={sim} src="dio/swim.svg" size={120} rot={Math.sin(t * 6) * 6} />
              <Chip x={x} y={y - 120} s={nm} text="Lynne Cox" icon="dio/us.svg" size={46} />
              <Chip x={x} y={y - 120} s={th} text="≈ 3 °C · 38 °F" icon="dio/therm.svg" size={46} bg="rgba(20,90,170,0.92)" />
              <Chip x={540} y={430} s={st} text="2 h 16 min" icon="dio/stopwatch.svg" size={60} bg="rgba(255,255,255,0.96)" fg="#10202a" />
            </>
          );
        })()}

        {/* treaty */}
        {(() => {
          const [x, y] = W2S([0, 0]);
          const hs = vis(t, T.praised ?? T.gorbachev + 0.4, T.two) ? pop(f, T.gorbachev + 0.5) * fadeOut(t, T.two) : 0;
          const tr = vis(t, T.treaty - 0.1, T.two) ? pop(f, T.treaty) * fadeOut(t, T.two) : 0;
          return (
            <>
              <Icon x={x} y={y - 20} s={hs} src="dio/hand.svg" size={190} rot={Math.sin(t * 5) * 5} />
              <Chip x={x} y={y + 150} s={tr} text="Treaty · Dec 1987" size={50} bg="rgba(255,255,255,0.96)" fg="#10202a" />
            </>
          );
        })()}

        {/* one day */}
        {(() => {
          const sc = vis(t, T.day - 0.2, T.would + 0.3) ? pop(f, T.day - 0.1) * fadeOut(t, T.would + 0.3) : 0;
          const [x, y] = W2S([1.02, 1.0]);
          return <Chip x={x} y={y} s={sc} text="1 DAY APART" icon="dio/cal.svg" size={60} bg="rgba(255,214,64,0.96)" fg="#2a2000" glow="rgba(255,214,64,0.8)" />;
        })()}
      </AbsoluteFill>


      {/* vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,10,15,0.5) 100%)', pointerEvents: 'none'}} />

      {/* final question */}
      <AbsoluteFill style={{zIndex: 40}}>{(() => {
        const sc = vis(t, T.would - 0.05, 0) ? pop(f, T.would) : 0;
        return (
          <>
            <Icon x={540} y={760} s={sc} src="dio/swim.svg" size={200} rot={Math.sin(t * 6) * 6} />
            <Chip x={540} y={960} s={sc} text="Would you swim it?" icon="dio/question.svg" size={70} bg="rgba(255,255,255,0.97)" fg="#10202a" />
          </>
        );
      })()}</AbsoluteFill>

      {/* captions */}
      {cap ? (
        <div style={{position: 'absolute', zIndex: 50, left: 0, right: 0, top: 1335, textAlign: 'center', fontFamily: 'InterD', fontWeight: 600, fontSize: 50, color: '#fff',
          textShadow: '0 2px 8px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9)', transform: `scale(${capS})`, letterSpacing: -0.3}}>{cap[2]}</div>
      ) : null}
    </AbsoluteFill>
  );
};
