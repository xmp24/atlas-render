import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import X_lttv2 from './lttv2.json';
const DATA: Record<string, any> = {lttv2: X_lttv2};
export const dblFrames = (v: string) => Math.round((DATA[v] as any).dur * 60);
const W = 1080;
let H = 1440;

let fontsOk = false;
const useFonts = () => {
  const [h] = React.useState(() => (fontsOk ? 0 : delayRender('fonts')));
  React.useEffect(() => {
    if (fontsOk) return;
    Promise.all([
      new FontFace('Inter', `url(${staticFile('dbl/fonts/inter-latin-900-normal.woff2')})`, {weight: '900'}).load(),
      new FontFace('Inter', `url(${staticFile('dbl/fonts/inter-latin-800-normal.woff2')})`, {weight: '800'}).load(),
      new FontFace('Mont', `url(${staticFile('dbl/fonts/montserrat-latin-800-normal.woff2')})`, {weight: '800'}).load(),
      new FontFace('Mont', `url(${staticFile('dbl/fonts/montserrat-latin-700-normal.woff2')})`, {weight: '700'}).load(),
    ]).then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); fontsOk = true; continueRender(h); }).catch(() => continueRender(h));
  }, []);
};

const cl = (u: number) => Math.max(0, Math.min(1, u));
const eout = (u: number) => 1 - Math.pow(1 - u, 3);
const eout2 = (u: number) => 1 - Math.pow(1 - u, 2);
const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// monotone cubic (Fritsch–Carlson) interpolation of column idx over keys [t, ...]
const herm = (keys: number[][], t: number, idx: number, log = false) => {
  const n = keys.length;
  const f = (v: number) => (log ? Math.exp(v) : v);
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => (log ? Math.log(k[idx]) : k[idx]));
  if (n === 1 || t <= xs[0]) return f(ys[0]);
  if (t >= xs[n - 1]) return f(ys[n - 1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-12) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[i] = tau * a * d[i]; m[i + 1] = tau * b * d[i]; }
  }
  let i = 0;
  while (i < n - 2 && t >= xs[i + 1]) i++;
  const hh = xs[i + 1] - xs[i], u = (t - xs[i]) / hh;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  return f(h00 * ys[i] + h10 * hh * m[i] + h01 * ys[i + 1] + h11 * hh * m[i + 1]);
};
const camAt = (keys: number[][], t: number) => ({x: herm(keys, t, 1), y: herm(keys, t, 2), z: herm(keys, t, 3, true), r: herm(keys, t, 4)});
const moveAt = (keys: number[][] | undefined, t: number) => {
  if (!keys) return [0, 0, 0];
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a[0] && t < b[0]) { const u = eio((t - a[0]) / Math.max(1e-6, b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; }
  }
  return keys[keys.length - 1].slice(1);
};
const fmt = (v: number) => v.toFixed(1);
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const scramble = (s: string, seed: number) => s.split('').map((c, i) => (c === ' ' ? ' ' : LET[Math.abs(Math.floor(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453)) % 26])).join('');

// ---------- one shape (flag clipped to country) ----------
const FlagShape: React.FC<{id: string; d: string; flag: string; bb: number[]; z: number; z0: number; mode?: string; op?: number}> = ({id, d, flag, bb, z, z0, mode = 'flag', op = 1}) => {
  const P = 640 / z0;
  // flag rect: allow a moderate stretch (up to 1.6x), then crop (cover) instead of stretching further
  const bw = Math.max(1, bb[2]), bh = Math.max(1, bb[3]), fa = 4 / 3;
  const ad = Math.min(fa * 1.6, Math.max(fa / 1.6, bw / bh));
  const sc2 = Math.max(bw / ad, bh);
  const fr = [bb[0] + (bw - sc2 * ad) / 2, bb[1] + (bh - sc2) / 2, sc2 * ad, sc2];
  return (
    <g opacity={op}>
      <defs>
        <clipPath id={`c${id}`}><path d={d} /></clipPath>
        <filter id={`b${id}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={5 / z} /></filter>
        <pattern id={`gw${id}`} patternUnits="userSpaceOnUse" width={P} height={P}><image href={staticFile('dbl/grunge_w.png')} width={P} height={P} /></pattern>
        <pattern id={`gd${id}`} patternUnits="userSpaceOnUse" width={P * 1.3} height={P * 1.3}><image href={staticFile('dbl/grunge_d.png')} width={P * 1.3} height={P * 1.3} /></pattern>
      </defs>
      <path d={d} fill="#000" opacity={0.55} transform={`translate(${2 / z},${5 / z})`} filter={`url(#b${id})`} />
      <g clipPath={`url(#c${id})`}>
        {mode === 'flag' ? <image href={staticFile(`dbl/flags/${flag}.svg`)} x={fr[0]} y={fr[1]} width={fr[2]} height={fr[3]} preserveAspectRatio="none" />
          : <rect x={bb[0] - 10} y={bb[1] - 10} width={bb[2] + 20} height={bb[3] + 20} fill="#eef0f2" opacity={mode === 'white' ? 0.95 : 0.4} />}
        <rect x={bb[0] - 50} y={bb[1] - 50} width={bb[2] + 100} height={bb[3] + 100} fill={`url(#gd${id})`} opacity={0.55} />
        <rect x={bb[0] - 50} y={bb[1] - 50} width={bb[2] + 100} height={bb[3] + 100} fill={`url(#gw${id})`} opacity={0.75} />
      </g>
      <path d={d} fill="none" stroke="rgba(0,0,0,0.5)" strokeWidth={2.2 / z} />
      <path d={d} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1 / z} transform={`translate(${-0.8 / z},${-0.8 / z})`} />
    </g>
  );
};

// ---------- scene ----------
const SceneView: React.FC<{sc: any; t: number; style: string; sid: string; xf: any}> = ({sc, t, style, sid, xf}) => {
  const pre = `translate(${xf.x}px,${xf.y}px) translate(${W / 2}px,${H / 2}px) rotate(${xf.r}deg) scale(${xf.s}) translate(${-W / 2}px,${-H / 2}px) `;
  const cam = camAt(sc.cam, t);
  if (sc.tilt) cam.r += sc.tilt[Math.max(0, Math.min(sc.tilt.length - 1, Math.round(t * 60)))];
  const z0 = sc.cam[0][3];
  const dark = sc.dark && t >= sc.dark[0] && t < sc.dark[1];
  const bgFilter = dark ? 'grayscale(1) brightness(0.6) contrast(1.1)' : 'saturate(0.9) contrast(1.06) brightness(0.93)';
  const items = sc.items.map((it: any, i: number) => {
    if (it.show && !(t >= it.show[0] && t < it.show[1])) return null;
    const mv = moveAt(it.move, t);
    let d = it.path, bb = it.bb;
    if (it.type === 'morph') {
      let e: number;
      if (it.prog) {
        const f = Math.max(0, Math.min(it.prog.length - 1, t * 60));
        const i0 = Math.floor(f), i1 = Math.min(it.prog.length - 1, i0 + 1);
        e = lerp(it.prog[i0], it.prog[i1], f - i0);
      } else if (it.pulses) {
        // expand – brake – expand – brake ... (each pulse fast start, soft stop)
        const tot = it.pulses.reduce((s0: number, q: number[]) => s0 + q[2], 0);
        e = it.pulses.reduce((s0: number, q: number[]) => s0 + q[2] * eout(cl((t - q[0]) / q[1])), 0) / tot;
      } else e = eout2(cl((t - it.t0) / (it.t1 - it.t0)));
      const k = Math.round(e * (it.steps.length - 1));
      d = it.steps[k];
      bb = it.bb0.map((v: number, j: number) => lerp(v, it.bb1[j], e));
    }
    if (it.trim) bb = [bb[0], bb[1] + bb[3] * it.trim, bb[2], bb[3] * (1 - it.trim)];
    let mode = 'flag';
    if (it.blink) {
      const b = it.blink; // [tFlag]
      const u = t - b[0];
      mode = u < 0.2 ? 'white' : u < 0.4 ? 'faint' : u < 0.5 ? 'white' : u < 0.6 ? 'faint' : 'flag';
    }
    return <g key={i} transform={`translate(${mv[0]},${mv[1]})`}><FlagShape id={`${sid}_${i}`} d={d} flag={it.flag} bb={bb} z={cam.z} z0={z0} mode={mode} /></g>;
  });
  const flash = sc.flash !== undefined ? (t < sc.flash - 0.05 ? 0 : t < sc.flash ? (t - sc.flash + 0.05) / 0.05 : Math.max(0, 1 - eout((t - sc.flash) / 0.32))) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#0b1118'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: sc.bw, height: sc.bh, transformOrigin: '0 0',
        transform: pre + `translate(${W / 2}px,${H / 2}px) rotate(${cam.r}deg) scale(${cam.z}) translate(${-cam.x}px,${-cam.y}px)`}}>
        <Img src={staticFile(`dbl/${sc.bg}`)} style={{position: 'absolute', left: 0, top: 0, width: sc.bw, height: sc.bh, filter: bgFilter}} />
        <svg width={sc.bw} height={sc.bh} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{items}</svg>
      </div>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: pre}}><Texts sc={sc} t={t} style={style} /></div>
      {flash > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, rgba(255,255,255,${flash}) 35%, rgba(235,235,235,${flash * 0.85}) 100%)`}} /> : null}
    </AbsoluteFill>
  );
};

const Texts: React.FC<{sc: any; t: number; style: string}> = ({sc, t, style}) => {
  const out: React.ReactNode[] = [];
  if (sc.title && (sc.titleEnd === undefined || t < sc.titleEnd)) {
    if (style === 's1') {
      const n = sc.title.length;
      const fs = Math.min(134, 1010 / (n * 0.74));
      const s = 1 + 0.06 * (1 - eout(cl(t / 0.35)));
      out.push(<div key="ti" style={{position: 'absolute', left: 0, width: W, top: 190 - fs * 0.55, textAlign: 'center', transform: `scale(${s})`,
        fontFamily: 'Inter', fontWeight: 900, fontSize: fs, letterSpacing: -fs * 0.035, lineHeight: 1.1, whiteSpace: 'nowrap',
        background: 'linear-gradient(180deg,#ffffff 25%,#d9d9d9 55%,#9a9a9a 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
        filter: 'drop-shadow(0px 6px 5px rgba(0,0,0,0.7)) drop-shadow(0 0 1px rgba(0,0,0,0.6))'}}>{sc.title}</div>);
    } else {
      const reveal = sc.reveal ?? 0.58;
      const txt = t < reveal ? scramble(sc.title, Math.floor(t * 10) + sc.title.length * 7) : sc.title;
      out.push(<div key="ti" style={{position: 'absolute', left: 0, width: W, top: 128, textAlign: 'center', fontFamily: 'Mont', fontWeight: 800, fontSize: 112,
        color: '#fff', letterSpacing: 1, whiteSpace: 'nowrap', textShadow: '0 5px 8px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.6)'}}>{txt}</div>);
    }
  }
  const c = sc.counter;
  if (c && t >= c.t0 && (sc.titleEnd === undefined || t < sc.titleEnd)) {
    const p = cl((t - c.t0) / (c.t1 - c.t0));
    const txt = c.kind === 'text' ? c.text : `${c.kind}: ${c.dec !== undefined ? (c.v * eout(p)).toFixed(c.dec) : fmt(c.v * eout(p))}%${c.suf || ''}`;
    const col = c.col || (c.kind === 'Gained' ? '#3de443' : '#e5141d');
    const a = cl((t - c.t0) / 0.08);
    const cfs = Math.min(76, Math.floor(76 * 24 / Math.max(24, [...txt].length)));
    out.push(<div key="co" style={{position: 'absolute', left: 0, width: W, top: 262, textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: cfs, color: col, opacity: a,
      letterSpacing: -0.5, whiteSpace: 'nowrap', textShadow: '0 3px 4px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.7)', transform: `scale(${0.92 + 0.08 * a})`}}>{txt}</div>);
  }
  if (sc.bigtitle) {
    const u = eout(cl(t / (sc.bigIn ?? 0.6)));
    const s = 1 + 5.5 * (1 - u);
    const bl = 10 * (1 - u);
    const fam = style === 's1' ? 'Inter' : 'Mont';
    const fs = style === 's1' ? 60 : 66;
    out.push(<div key="bt" style={{position: 'absolute', left: 0, width: W, top: (style === 's1' ? 700 : 600) + (H - 1440) / 2, textAlign: 'center', fontFamily: fam, fontWeight: 800, fontSize: fs, lineHeight: 1.22,
      color: '#fff', opacity: cl(t / 0.08), transform: `scale(${s})`, filter: `blur(${bl}px)`, textShadow: '0 4px 8px rgba(0,0,0,0.8)', whiteSpace: 'nowrap'}}>
      {sc.bigtitle.map((l: string, i: number) => <div key={i}>{l}</div>)}</div>);
    if (sc.sub && t >= sc.sub.t0) {
      out.push(<div key="sb" style={{position: 'absolute', left: 0, width: W, top: 790 + (H - 1440) / 2, textAlign: 'center', fontFamily: 'Mont', fontWeight: 700, fontSize: 25, lineHeight: 1.3,
        color: '#fff', opacity: cl((t - sc.sub.t0) / 0.15), textShadow: '0 2px 5px rgba(0,0,0,0.9)'}}>{sc.sub.lines.map((l: string, i: number) => <div key={i}>{l}</div>)}</div>);
    }
  }
  if (sc.pop) {
    const P = sc.pop;
    const a = cl(t / 0.1);
    const u = eout(cl(t / 0.35));
    const n = Math.round(P.num * u);
    const txt = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const sh = '0 4px 6px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9), 0 0 1px #000';
    out.push(<div key="pl" style={{position: 'absolute', left: 0, width: W, top: 150, textAlign: 'center', fontFamily: 'Mont', fontWeight: 800, fontSize: 70, color: P.col,
      letterSpacing: -0.5, whiteSpace: 'nowrap', opacity: a, transform: `scale(${1 + 0.08 * (1 - u)})`, textShadow: sh, WebkitTextStroke: '2px rgba(0,0,0,0.55)'}}>{P.label}</div>);
    out.push(<div key="pn" style={{position: 'absolute', left: 0, width: W, top: 240, textAlign: 'center', fontFamily: 'Mont', fontWeight: 800, fontSize: 66, color: '#fff',
      whiteSpace: 'nowrap', opacity: a, textShadow: sh}}>{txt}</div>);
    if (P.rank) {
      const ru = eout(cl((t - 0.15) / 0.3));
      out.push(<div key="pr" style={{position: 'absolute', left: 0, width: W, top: 338, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 120, color: '#ffd21f',
        opacity: cl((t - 0.15) / 0.08), transform: `scale(${1 + 0.6 * (1 - ru)})`, textShadow: '0 6px 8px rgba(0,0,0,0.85), 0 0 3px #000'}}>#{P.rank}</div>);
    }
  }
  return <>{out}</>;
};

// ---------- transitions ----------
const TD = 0.12;
const trXf = (tr: any, side: 'out' | 'in', u: number) => {
  // returns screen transform for the moving scene
  const D = 0.55 * W;
  const k = tr.kind;
  if (k === 'pan') {
    const n = Math.hypot(tr.dir[0], tr.dir[1]);
    const dx = (tr.dir[0] / n) * D, dy = (tr.dir[1] / n) * D;
    const f = side === 'out' ? u * u : -(1 - eout(u));
    return {x: dx * f, y: dy * f, s: 1, r: 0, blur: side === 'out' ? u : 1 - u};
  }
  if (k === 'zin') return side === 'out' ? {x: 0, y: 0, s: 1 + 1.6 * u * u, r: 0, blur: u} : {x: 0, y: 0, s: 1.9 - 0.9 * eout(u), r: 0, blur: 1 - u};
  if (k === 'zout') return side === 'out' ? {x: 0, y: 0, s: 1 - 0.3 * u * u, r: 0, blur: u} : {x: 0, y: 0, s: 1.6 - 0.6 * eout(u), r: 0, blur: 1 - u};
  // spin
  return side === 'out' ? {x: -0.15 * W * u * u, y: 0, s: 1 + 0.5 * u * u, r: 30 * u * u, blur: u} : {x: 0.15 * W * (1 - eout(u)), y: 0, s: 1.5 - 0.5 * eout(u), r: -30 * (1 - eout(u)), blur: 1 - u};
};

const layerAt = (D: any, T: number) => {
  const sc = D.scenes;
  for (let i = 0; i < D.trans.length; i++) {
    const tr = D.trans[i];
    if (T >= tr.at - TD && T < tr.at) return {i: i, xf: trXf(tr, 'out', (T - (tr.at - TD)) / TD)};
    if (T >= tr.at && T < tr.at + TD) return {i: i + 1, xf: trXf(tr, 'in', (T - tr.at) / TD)};
  }
  let i = sc.findIndex((s: any) => T >= s.start && T < s.end);
  if (i < 0) i = T < sc[0].start ? 0 : sc.length - 1;
  return {i, xf: {x: 0, y: 0, s: 1, r: 0, blur: 0}};
};

export const DblShort: React.FC<{v: string; audio?: boolean}> = ({v, audio = true}) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const D = DATA[v];
  H = D.h || 1440;
  const T = frame / fps;
  const L = layerAt(D, T);
  const inTr = L.xf.blur > 0.02;
  const M = inTr ? 14 : 1;
  const layers: React.ReactNode[] = [];
  for (let k = 0; k < M; k++) {
    const tk = T - (k * 2.0) / fps / M;
    const Lk = k === 0 ? L : layerAt(D, tk);
    const sc = D.scenes[Lk.i];
    const xf = Lk.xf;
    layers.push(
      <AbsoluteFill key={k} style={{opacity: 1 / (k + 1)}}>
        <SceneView sc={sc} t={tk - sc.start} style={D.style} sid={`${Lk.i}_${k}`} xf={xf} />
      </AbsoluteFill>,
    );
  }
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {layers}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 72% 62% at 50% 52%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.42) 78%, rgba(0,0,0,0.85) 100%)'}} />
      {audio && D.audio ? <Audio src={staticFile(`dbl/${D.audio}`)} /> : null}
    </AbsoluteFill>
  );
};
