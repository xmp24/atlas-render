import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import MJD from './mj.json';

const D: any = MJD;
export const mjFrames = () => Math.round(D.dur * 60);
const W = 1080, H = 1920;

let fontsOk = false;
const useFonts = () => {
  const [h] = React.useState(() => (fontsOk ? 0 : delayRender('fonts')));
  React.useEffect(() => {
    if (fontsOk) return;
    Promise.all([
      new FontFace('Inter', `url(${staticFile('dbl/fonts/inter-latin-900-normal.woff2')})`, {weight: '900'}).load(),
      new FontFace('Mont', `url(${staticFile('dbl/fonts/montserrat-latin-800-normal.woff2')})`, {weight: '800'}).load(),
      new FontFace('Mont', `url(${staticFile('dbl/fonts/montserrat-latin-700-normal.woff2')})`, {weight: '700'}).load(),
    ]).then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); fontsOk = true; continueRender(h); }).catch(() => continueRender(h));
  }, []);
};

const cl = (u: number) => Math.max(0, Math.min(1, u));
const eout = (u: number) => 1 - Math.pow(1 - cl(u), 3);
const eio = (u: number) => { u = cl(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const eback = (u: number) => { u = cl(u); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (s: number) => { const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const win = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => cl((t - a) / fi) * cl((b - t) / fo);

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

// polyline helpers (bg px)
const plen = (pts: number[][]) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; };
const pAt = (pts: number[][], u: number) => {
  const L = plen(pts), tot = L[L.length - 1], s = cl(u) * tot;
  let i = 0; while (i < pts.length - 2 && L[i + 1] < s) i++;
  const seg = Math.max(1e-6, L[i + 1] - L[i]), k = (s - L[i]) / seg;
  const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], n = Math.hypot(dx, dy) || 1;
  return {x: pts[i][0] + dx * k, y: pts[i][1] + dy * k, tx: dx / n, ty: dy / n};
};
const smoothPath = (pts: number[][]) => {
  if (pts.length < 3) return `M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0]} ${pts[i][1]} ${i === pts.length - 2 ? pts[i + 1][0] : mx} ${i === pts.length - 2 ? pts[i + 1][1] : my}`;
  }
  return d;
};

// storm influence: returns 0..1 strength of a storm item at bg point (x, y), plus storm screen state
const stormState = (sc: any, t: number) => {
  for (const it of sc.items) {
    if (it.type !== 'storm' || t < it.t0 - 0.2 || t > it.t1 + 0.6) continue;
    const u = (t - it.t0) / (it.t1 - it.t0);
    const p = pAt(it.pts, eio(u) * 0.15 + u * 0.85);
    const life = cl((t - it.t0) / 1.0) * cl((it.t1 + 0.6 - t) / 1.2);
    return {x: p.x, y: p.y, r: it.r, life, kind: it.kind};
  }
  return null;
};

// ---------- map items ----------
const Region: React.FC<{it: any; t: number; z: number; id: string; pulse?: boolean}> = ({it, t, z, id, pulse}) => {
  const a = cl((t - it.t0) / 0.45) * cl((it.t1 - t) / 0.3);
  if (a <= 0) return null;
  const glowA = it.glow ? (pulse ? 0.55 + 0.45 * Math.sin(t * 5) : 0.7) : 0;
  return (
    <g opacity={a}>
      <defs><filter id={`g${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={9 / z} /></filter></defs>
      {it.glow ? <path d={it.path} fill="none" stroke={it.color} strokeWidth={10 / z} opacity={glowA} filter={`url(#g${id})`} /> : null}
      <path d={it.path} fill={it.color} opacity={it.op} />
      <path d={it.path} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={3.2 / z} />
      <path d={it.path} fill="none" stroke={it.color} strokeWidth={1.6 / z} opacity={0.95} />
    </g>
  );
};

const Route: React.FC<{it: any; t: number; z: number}> = ({it, t, z}) => {
  const p = eio((t - it.t0) / (it.t1 - it.t0));
  const a = cl((t - it.t0) / 0.2) * cl((it.end - t) / 0.5);
  if (a <= 0 || p <= 0) return null;
  const d = smoothPath(it.pts);
  return (
    <g opacity={a}>
      <mask id={`rm${it.t0}${it.pts.length}`}><path d={d} fill="none" stroke="#fff" strokeWidth={20 / z} pathLength={1000} strokeDasharray={`${p * 1000} 1000`} /></mask>
      <g mask={`url(#rm${it.t0}${it.pts.length})`}>
        <path d={d} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={7 / z} strokeLinecap="round" />
        <path d={d} fill="none" stroke="#ff4a3a" strokeWidth={4 / z} strokeDasharray={`${16 / z} ${11 / z}`} strokeDashoffset={-t * 60 / z} strokeLinecap="round" />
      </g>
    </g>
  );
};

const Junk: React.FC<{x: number; y: number; s: number; flip: boolean; rot: number; op: number; dy?: number}> = ({x, y, s, flip, rot, op, dy = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${flip ? -s : s},${s})`} opacity={op}>
    <ellipse cx={0} cy={12 + dy} rx={58} ry={9} fill="rgba(0,0,0,0.35)" />
    <image href={staticFile('mj/junk.svg')} x={-100} y={-118 + dy} width={200} height={160} />
  </g>
);

const Fleet: React.FC<{it: any; t: number; z: number; sc: any; storm: any}> = ({it, t, z, sc, storm}) => {
  const n = it.n, s = it.size / 200 / z; // ship drawn 200 wide -> size px on screen
  const dur = Math.max(0.01, it.t1 - it.t0);
  const ships: React.ReactNode[] = [], wakes: React.ReactNode[] = [], fx: React.ReactNode[] = [];
  let lead: any = null;
  const appear = cl((t - it.t0 + 0.4) / 0.4);
  if (appear <= 0) return null;
  for (let i = 0; i < n; i++) {
    const r1 = rnd(it.seed * 100 + i), r2 = rnd(it.seed * 200 + i * 3.1), r3 = rnd(it.seed * 300 + i * 7.7);
    const lag = r1 * 0.12 * (it.depart ?? 0.5);
    const u = eio((t - it.t0) / dur * (1 + 0.12) - lag);
    const p = pAt(it.pts, u);
    const lat = (r2 - 0.5) * it.spread * 2, along = (r3 - 0.5) * it.spread * 1.2;
    let x = p.x - p.ty * lat - p.tx * along, y = p.y + p.tx * lat - p.ty * along;
    const moving = u > 0.001 && u < 0.999;
    // storm toss
    let toss = 0, push = 0;
    if (storm) {
      const d = Math.hypot(x - storm.x, y - storm.y) / storm.r;
      toss = storm.life * cl(1.4 - d);
      push = toss;
    }
    const bob = Math.sin(t * (2.2 + r1) + i) * (1.5 + 10 * toss);
    let rot = bob, op = 1, dy = Math.sin(t * 3 + i * 1.7) * 2;
    if (toss > 0 && storm) {
      const ang = Math.atan2(y - storm.y, x - storm.x) + 1.4;
      x += Math.cos(ang) * push * storm.r * 0.05 * Math.sin(t * 1.3 + i);
      y += Math.sin(ang) * push * storm.r * 0.05 * Math.sin(t * 1.3 + i);
    }
    // sinking
    if (it.sink) {
      const order = rnd(it.seed * 400 + i * 5.3);
      const surv = rnd(it.seed * 500 + i * 2.9) < (it.sink.length > 2 ? it.sink[2] : 0.25);
      const ts = lerp(it.sink[0], it.sink[1], order);
      if (!surv && t > ts) {
        const k = cl((t - ts) / 1.3);
        rot = lerp(bob, (r1 > 0.5 ? 1 : -1) * 75, eout(k));
        dy += 70 * k * k;
        op = 1 - k;
        const sk = (t - ts) / 0.9;
        if (sk < 1) fx.push(<circle key={`sp${i}`} cx={x} cy={y} r={(8 + 30 * eout(sk)) / z} fill="none" stroke="#fff" strokeWidth={(3 * (1 - sk)) / z} opacity={1 - sk} />);
        if (k >= 1) continue;
      }
    }
    const flip = p.tx > 0.05;
    if (moving && op > 0.3) {
      const wl = 34 / z;
      wakes.push(<path key={`w${i}`} d={`M${x} ${y + 3 / z} L${x - p.tx * wl - p.ty * wl * 0.3} ${y - p.ty * wl + p.tx * wl * 0.3} M${x} ${y + 3 / z} L${x - p.tx * wl + p.ty * wl * 0.3} ${y - p.ty * wl - p.tx * wl * 0.3}`}
        stroke="rgba(255,255,255,0.55)" strokeWidth={2.2 / z} fill="none" strokeLinecap="round" />);
    }
    ships.push(<Junk key={i} x={x} y={y} s={s * (0.85 + 0.3 * r2)} flip={flip} rot={rot} op={op * appear} dy={dy} />);
    if (i === 0) lead = {x, y};
  }
  // tag
  let tag = null;
  if (it.tag && lead) {
    const a = cl((t - it.t0 - 0.4) / 0.3);
    const c = pAt(it.pts, eio((t - it.t0) / dur));
    tag = (
      <g transform={`translate(${c.x},${c.y - 62 / z}) scale(${(1 / z) * (0.6 + 0.4 * eback(a))})`} opacity={a}>
        <rect x={-110} y={-26} width={220} height={52} rx={26} fill="#c8231a" stroke="#fff" strokeWidth={3} />
        <text x={0} y={11} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={30} fill="#fff">{it.tag}</text>
      </g>
    );
  }
  return <g>{wakes}{ships}{fx}{tag}</g>;
};

const Booms: React.FC<{it: any; t: number; z: number}> = ({it, t, z}) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < it.n; i++) {
    const ts = lerp(it.t0, it.t1 - 0.5, rnd(i * 9.1 + 3));
    const k = (t - ts) / 0.75;
    if (k < 0 || k > 1) continue;
    const a = rnd(i * 4.4) * Math.PI * 2, rr = Math.sqrt(rnd(i * 7.3)) * it.r;
    const x = it.at[0] + Math.cos(a) * rr, y = it.at[1] + Math.sin(a) * rr * 0.6;
    const R = (26 + 30 * rnd(i)) / z;
    out.push(
      <g key={i}>
        <circle cx={x} cy={y} r={R * (0.4 + 1.6 * eout(k))} fill="none" stroke="#fff6d0" strokeWidth={(5 * (1 - k)) / z} opacity={1 - k} />
        <circle cx={x} cy={y} r={R * (0.3 + 0.9 * eout(k * 1.5))} fill="#ffb02e" opacity={cl(1 - k * 1.6)} />
        <circle cx={x} cy={y} r={R * (0.15 + 0.5 * eout(k * 2))} fill="#fff8e0" opacity={cl(1 - k * 2.4)} />
        <circle cx={x} cy={y - R * k} r={R * (0.5 + 0.9 * k)} fill="#2a2420" opacity={0.55 * Math.sin(Math.PI * k)} />
      </g>,
    );
  }
  return <g>{out}</g>;
};

const Storm: React.FC<{it: any; t: number; z: number}> = ({it, t, z}) => {
  if (t < it.t0 - 0.2 || t > it.t1 + 0.6) return null;
  const u = (t - it.t0) / (it.t1 - it.t0);
  const p = pAt(it.pts, eio(u) * 0.15 + u * 0.85);
  const life = cl((t - it.t0) / 1.0) * cl((it.t1 + 0.6 - t) / 1.2);
  const grow = 0.55 + 0.45 * eout((t - it.t0) / 1.6);
  const R = it.r * grow;
  const img = 'mj/typhoon.png';
  const rot = -t * (it.kind === 'small' ? 40 : 55);
  return (
    <g opacity={life * 0.82}>
      <g transform={`translate(${p.x},${p.y}) rotate(${rot * 0.6})`} opacity={0.55}>
        <image href={staticFile(img)} x={-R * 1.15} y={-R * 1.15} width={R * 2.3} height={R * 2.3} />
      </g>
      <g transform={`translate(${p.x},${p.y}) rotate(${rot})`}>
        <image href={staticFile(img)} x={-R} y={-R} width={R * 2} height={R * 2} />
      </g>
    </g>
  );
};

const Wall: React.FC<{it: any; t: number; z: number}> = ({it, t, z}) => {
  const p = eio((t - it.t0) / 1.2);
  if (p <= 0) return null;
  const d = smoothPath(it.pts);
  const da = `${p * 1000} 1000`;
  return (
    <g>
      <path d={d} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={26 / z} pathLength={1000} strokeDasharray={da} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#ffe9a8" strokeWidth={19 / z} pathLength={1000} strokeDasharray={da} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#8d8270" strokeWidth={19 / z} strokeDasharray={`${5 / z} ${7 / z}`} opacity={p >= 1 ? 1 : 0} />
      <path d={d} fill="none" stroke="#fff3c4" strokeWidth={3 / z} pathLength={1000} strokeDasharray={da} opacity={0.6 + 0.4 * Math.sin(t * 6)} />
    </g>
  );
};

const Label: React.FC<{it: any; t: number; z: number}> = ({it, t, z}) => {
  const a = cl((t - it.t0) / 0.3) * cl((it.t1 - t) / 0.3);
  if (a <= 0) return null;
  const s = (0.7 + 0.3 * eback(cl((t - it.t0) / 0.35))) / z;
  return (
    <g transform={`translate(${it.at[0]},${it.at[1]}) scale(${s})`} opacity={a}>
      <text x={0} y={0} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={it.size} fill="#fff" stroke="rgba(0,0,0,0.85)" strokeWidth={6} paintOrder="stroke" letterSpacing={2}>{it.text}</text>
    </g>
  );
};

// ---------- scene ----------
const SceneView: React.FC<{sc: any; t: number; sid: string; xf: any; clean?: boolean}> = ({sc, t, sid, xf, clean}) => {
  const pre = `translate(${xf.x}px,${xf.y}px) translate(${W / 2}px,${H / 2}px) rotate(${xf.r}deg) scale(${xf.s}) translate(${-W / 2}px,${-H / 2}px) `;
  const cam = camAt(sc.cam, t);
  const storm = stormState(sc, t);
  // camera shake on explosions / typhoon
  let sh = 0;
  for (const it of sc.items) if (it.type === 'booms' && t > it.t0 && t < it.t1) sh = Math.max(sh, 5);
  if (storm && storm.kind === 'typhoon') sh = Math.max(sh, 4 * storm.life);
  const shx = sh * (rnd(Math.floor(t * 30)) - 0.5) * 2, shy = sh * (rnd(Math.floor(t * 30) + 0.5) - 0.5) * 2;
  const dk = storm ? storm.life * (storm.kind === 'typhoon' ? 0.45 : 0.3) : 0;
  const bgFilter = `saturate(${0.95 - dk * 0.6}) contrast(1.06) brightness(${0.93 - dk})`;
  const items = sc.items.map((it: any, i: number) => {
    if (it.type === 'region') return <Region key={i} it={it} t={t} z={cam.z} id={`${sid}_${i}`} pulse={sc.glowpulse} />;
    if (it.type === 'route') return <Route key={i} it={it} t={t} z={cam.z} />;
    if (it.type === 'wall') return <Wall key={i} it={it} t={t} z={cam.z} />;
    return null;
  });
  const top = sc.items.map((it: any, i: number) => {
    if (it.type === 'fleet') return <Fleet key={i} it={it} t={t} z={cam.z} sc={sc} storm={storm} />;
    if (it.type === 'booms') return <Booms key={i} it={it} t={t} z={cam.z} />;
    return null;
  });
  const storms = sc.items.map((it: any, i: number) => (it.type === 'storm' ? <Storm key={i} it={it} t={t} z={cam.z} /> : null));
  const labels = sc.items.map((it: any, i: number) => (it.type === 'label' ? <Label key={i} it={it} t={t} z={cam.z} /> : null));
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#0b1118'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: sc.bw, height: sc.bh, transformOrigin: '0 0',
        transform: pre + `translate(${shx}px,${shy}px) translate(${W / 2}px,${H / 2}px) rotate(${cam.r}deg) scale(${cam.z}) translate(${-cam.x}px,${-cam.y}px)`}}>
        <Img src={staticFile(`dbl/${sc.bg}`)} style={{position: 'absolute', left: 0, top: 0, width: sc.bw, height: sc.bh, filter: bgFilter}} />
        <svg width={sc.bw} height={sc.bh} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{items}{storms}{top}{labels}</svg>
      </div>
      {storm ? <StormFX t={t} st={storm} /> : null}
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: pre}}>{clean ? null : <Texts sc={sc} t={t} />}</div>
    </AbsoluteFill>
  );
};

// screen-space rain + lightning while a storm is on
const StormFX: React.FC<{t: number; st: any}> = ({t, st}) => {
  const big = st.kind === 'typhoon';
  const a = st.life * (big ? 1 : 0.6);
  const n = big ? 140 : 70;
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sp = 2600 + 900 * rnd(i * 2.2);
    const x0 = rnd(i * 1.3) * (W + 600) - 300, y0 = ((rnd(i * 5.1) * (H + 300) + t * sp) % (H + 300)) - 150;
    const L = 40 + 50 * rnd(i * 3.3);
    lines.push(<line key={i} x1={x0} y1={y0} x2={x0 - L * 0.35} y2={y0 + L} stroke="rgba(210,225,240,0.5)" strokeWidth={1.6 + rnd(i) * 1.6} />);
  }
  // lightning: seeded strikes
  let flash = 0;
  if (big) {
    for (let k = 0; k < 9; k++) {
      const tk = 0.9 + k * 0.95 + rnd(k * 3.7) * 0.5;
      const dt = t - (tk + (D._g0 || 0));
      const u = t - tk;
      if (u > 0 && u < 0.32) flash = Math.max(flash, (u < 0.05 ? 1 : u < 0.1 ? 0.35 : u < 0.14 ? 0.85 : 1 - u / 0.32) * 0.45 * st.life);
      void dt;
    }
  }
  return (
    <>
      <AbsoluteFill style={{background: `rgba(12,18,30,${0.15 * a})`}} />
      <svg width={W} height={H} style={{position: 'absolute', opacity: a}}>{lines}</svg>
      {flash > 0 ? <AbsoluteFill style={{background: `rgba(225,235,255,${flash})`, mixBlendMode: 'screen'}} /> : null}
    </>
  );
};

const COL: Record<string, string> = {MONGOLS: '#ff3b2f', 'MONGOLS?': '#ff3b2f', JAPAN: '#ffc629', 'JAPAN?': '#ffc629', TYPHOON: '#9fd8ff', KAMIKAZE: '#ffc629', '神風': '#ff3b2f'};
const Texts: React.FC<{sc: any; t: number}> = ({sc, t}) => {
  const out: React.ReactNode[] = [];
  (sc.texts || []).forEach((tx: any, j: number) => {
    if (t < tx.t0 - 0.01 || t > tx.t1 + 0.2) return;
    const u = t - tx.t0;
    const fo = cl((tx.t1 + 0.2 - t) / 0.2);
    let s = 1, op = 1, dy = 0, bl = 0;
    if (tx.anim === 'pop') { s = 0.5 + 0.5 * eback(u / 0.32); op = cl(u / 0.1); }
    else if (tx.anim === 'slam') { s = 1 + 2.2 * (1 - eout(u / 0.22)); op = cl(u / 0.08); bl = 8 * (1 - eout(u / 0.22)); }
    else if (tx.anim === 'drop') { dy = -80 * (1 - eout(u / 0.4)); op = cl(u / 0.2); }
    else if (tx.anim === 'count') { s = 0.6 + 0.4 * eback(u / 0.3); op = cl(u / 0.1); }
    const sx = s * (1 + 0.025 * (u > 0.4 ? Math.min(1, (u - 0.4) / 3) : 0));
    out.push(
      <div key={j} style={{position: 'absolute', left: 0, width: W, top: tx.y + dy, textAlign: 'center', transform: `translateY(-50%) scale(${sx})`, opacity: op * fo, filter: bl > 0.3 ? `blur(${bl}px)` : undefined}}>
        {tx.lines.map((l: any[], i: number) => {
          let txt = l[0];
          if (tx.anim === 'count' && i === 0) txt = Math.round((tx.count || 0) * eout((u - 0.05) / 1.6)).toLocaleString('en-US');
          const parts = String(txt).split(' ');
          return (
            <div key={i} style={{fontFamily: 'Mont', fontWeight: 800, fontSize: l[1], lineHeight: 1.08, whiteSpace: 'nowrap', letterSpacing: l[1] > 80 ? -1 : 0.5,
              color: '#fff', textShadow: '0 6px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.65), 0 3px 6px rgba(0,0,0,0.9)', WebkitTextStroke: l[1] > 60 ? '2px rgba(0,0,0,0.6)' : undefined}}>
              {txt === '神風' ? <Img src={staticFile('mj/kamikaze_kanji.png')} style={{height: l[1] * 1.05, filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.7))'}} />
                : parts.map((p, k) => <span key={k} style={{color: COL[p] || '#fff'}}>{p}{k < parts.length - 1 ? ' ' : ''}</span>)}
            </div>
          );
        })}
      </div>,
    );
  });
  return <>{out}</>;
};

// ---------- overlay (global time) ----------
const Overlay: React.FC<{T: number}> = ({T}) => {
  const ov = D.ov;
  const out: React.ReactNode[] = [];
  ov.portraits.forEach((p: any, i: number) => {
    const a = win(T, p.t0, p.t1, 0.01, 0.2);
    if (a <= 0) return;
    const s = eback((T - p.t0) / 0.35);
    out.push(
      <div key={`p${i}`} style={{position: 'absolute', left: p.x - p.r, top: p.y - p.r, width: p.r * 2, opacity: a, transform: `scale(${s})`, transformOrigin: '50% 50%'}}>
        <div style={{width: p.r * 2, height: p.r * 2, borderRadius: '50%', overflow: 'hidden', border: '7px solid #f2d27a', boxShadow: '0 0 0 4px rgba(0,0,0,0.6), 0 14px 30px rgba(0,0,0,0.7)'}}>
          <Img src={staticFile(`mj/cards/${p.img}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + 0.04 * (T - p.t0)})`}} />
        </div>
        <div style={{marginTop: 10, marginLeft: -60, width: p.r * 2 + 120, textAlign: 'center'}}>
          <span style={{background: '#14110d', color: '#f2d27a', fontFamily: 'Mont', fontWeight: 800, fontSize: 28, padding: '6px 16px', borderRadius: 8, letterSpacing: 1.5, border: '2px solid #f2d27a', whiteSpace: 'nowrap'}}>{p.name}</span>
        </div>
      </div>,
    );
  });
  ov.cards.forEach((c: any, i: number) => {
    const a = win(T, c.t0, c.t1, 0.01, 0.18);
    if (a <= 0) return;
    const u = (T - c.t0);
    const s = 0.6 + 0.4 * eback(u / 0.38);
    const yin = 60 * (1 - eout(u / 0.38));
    out.push(
      <div key={`c${i}`} style={{position: 'absolute', left: c.x - c.w / 2, top: c.y + yin, width: c.w, opacity: a, transform: `translateY(-50%) rotate(${c.rot}deg) scale(${s})`,
        background: '#f4ecd8', padding: 12, paddingBottom: 14, boxShadow: '0 22px 50px rgba(0,0,0,0.75)', borderRadius: 4}}>
        <div style={{overflow: 'hidden'}}>
          <Img src={staticFile(`mj/cards/${c.img}.png`)} style={{display: 'block', width: '100%', transform: `scale(${1.02 + 0.035 * u})`}} />
        </div>
        <div style={{fontFamily: 'Mont', fontWeight: 700, fontSize: 25, color: '#2a2218', textAlign: 'center', marginTop: 10, fontStyle: 'italic'}}>{c.cap}</div>
      </div>,
    );
  });
  ov.stamps.forEach((s: any, i: number) => {
    const a = win(T, s.t0, s.t1, 0.01, 0.15);
    if (a <= 0) return;
    const u = (T - s.t0) / 0.18;
    const sc = 1 + 1.8 * (1 - eout(u));
    out.push(
      <div key={`s${i}`} style={{position: 'absolute', left: 0, width: W, top: s.y, textAlign: 'center', opacity: a * cl(u * 2), transform: `translateY(-50%) rotate(${s.rot}deg) scale(${sc})`}}>
        <span style={{display: 'inline-block', fontFamily: 'Mont', fontWeight: 800, fontSize: 120, color: '#e3241a', border: '12px solid #e3241a', padding: '4px 34px', borderRadius: 14,
          letterSpacing: 6, background: 'rgba(255,240,230,0.12)', textShadow: '0 0 2px rgba(0,0,0,0.3)', boxShadow: '0 0 30px rgba(0,0,0,0.35)'}}>{s.text}</span>
      </div>,
    );
  });
  return <>{out}</>;
};

// word captions: chunks of <=3 words, active word pops and lights up
const CH: any[] = (() => {
  const ws = D.ov.caps as any[];
  const res: any[] = []; let cur: any[] = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const end = /[.,:!?]$/.test(w[2]) || cur.length >= 3 || (i + 1 < ws.length && ws[i + 1][0] - w[1] > 0.35);
    if (end) { res.push(cur); cur = []; }
  });
  if (cur.length) res.push(cur);
  return res.map((c, i) => ({ws: c, t0: c[0][0], t1: i + 1 < res.length ? Math.min(res[i + 1] ? res[i + 1][0][0] : 99, c[c.length - 1][1] + 0.5) : c[c.length - 1][1] + 0.6}));
})();
const Captions: React.FC<{T: number}> = ({T}) => {
  const ch = CH.find((c) => T >= c.t0 - 0.03 && T < c.t1);
  if (!ch) return null;
  const u = (T - ch.t0) / 0.14;
  return (
    <div style={{position: 'absolute', left: 40, width: W - 80, top: 1560, textAlign: 'center', transform: `translateY(-50%) scale(${0.85 + 0.15 * eback(u)})`}}>
      {ch.ws.map((w: any, i: number) => {
        const on = T >= w[0];
        const act = T >= w[0] && T < (ch.ws[i + 1] ? ch.ws[i + 1][0] : ch.t1);
        const txt = w[2].replace(/[.,:!?]$/, '').toUpperCase();
        const col = act ? (w[3] ? '#ffd21f' : '#ffffff') : on ? (w[3] ? '#ffd21f' : '#ffffff') : 'rgba(255,255,255,0.55)';
        const sc = act ? 1 + 0.12 * (1 - eout((T - w[0]) / 0.18)) : 1;
        return (
          <span key={i} style={{display: 'inline-block', margin: '0 16px', fontFamily: 'Mont', fontWeight: 800, fontSize: 70, color: col, transform: `scale(${sc})`,
            WebkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 rgba(0,0,0,0.65)', letterSpacing: 0.5}}>{txt}</span>
        );
      })}
    </div>
  );
};

// ---------- transitions ----------
const TD = 0.13;
const trXf = (tr: any, side: 'out' | 'in', u: number) => {
  const Dd = 0.55 * W;
  const k = tr.kind;
  if (k === 'pan') {
    const n = Math.hypot(tr.dir[0], tr.dir[1]);
    const dx = (tr.dir[0] / n) * Dd, dy = (tr.dir[1] / n) * Dd;
    const f = side === 'out' ? u * u : -(1 - eout(u));
    return {x: dx * f, y: dy * f, s: 1, r: 0, blur: side === 'out' ? u : 1 - u};
  }
  if (k === 'zin') return side === 'out' ? {x: 0, y: 0, s: 1 + 1.6 * u * u, r: 0, blur: u} : {x: 0, y: 0, s: 1.9 - 0.9 * eout(u), r: 0, blur: 1 - u};
  if (k === 'zout') return side === 'out' ? {x: 0, y: 0, s: 1 - 0.3 * u * u, r: 0, blur: u} : {x: 0, y: 0, s: 1.6 - 0.6 * eout(u), r: 0, blur: 1 - u};
  return side === 'out' ? {x: -0.15 * W * u * u, y: 0, s: 1 + 0.5 * u * u, r: 30 * u * u, blur: u} : {x: 0.15 * W * (1 - eout(u)), y: 0, s: 1.5 - 0.5 * eout(u), r: -30 * (1 - eout(u)), blur: 1 - u};
};
const layerAt = (T: number) => {
  const sc = D.scenes;
  for (let i = 0; i < D.trans.length; i++) {
    const tr = D.trans[i];
    if (T >= tr.at - TD && T < tr.at) return {i, xf: trXf(tr, 'out', (T - (tr.at - TD)) / TD)};
    if (T >= tr.at && T < tr.at + TD) return {i: i + 1, xf: trXf(tr, 'in', (T - tr.at) / TD)};
  }
  let i = sc.findIndex((s: any) => T >= s.start && T < s.end);
  if (i < 0) i = T < sc[0].start ? 0 : sc.length - 1;
  return {i, xf: {x: 0, y: 0, s: 1, r: 0, blur: 0}};
};

export const MJShort: React.FC<{audio?: boolean; clean?: boolean}> = ({audio = true, clean = false}) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = frame / fps;
  const L = layerAt(T);
  const inTr = L.xf.blur > 0.02;
  const M = inTr ? 12 : 1;
  const layers: React.ReactNode[] = [];
  for (let k = 0; k < M; k++) {
    const tk = T - (k * 2.0) / fps / M;
    const Lk = k === 0 ? L : layerAt(tk);
    const sc = D.scenes[Lk.i];
    layers.push(
      <AbsoluteFill key={k} style={{opacity: 1 / (k + 1)}}>
        <SceneView sc={sc} t={tk - sc.start} sid={`${Lk.i}_${k}`} xf={Lk.xf} clean={clean} />
      </AbsoluteFill>,
    );
  }
  const fin = cl((D.dur - T) / 0.35);
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: fin}}>{layers}</AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.4) 80%, rgba(0,0,0,0.85) 100%)'}} />
      {clean ? null : <Overlay T={T} />}
      {clean ? null : <Captions T={T} />}
      {audio && D.audio ? <Audio src={staticFile(`mj/${D.audio}`)} /> : null}
    </AbsoluteFill>
  );
};
