// Every Empire Ranked by Size — cada imperio pintado en su máxima extensión, de menor a mayor
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES, PIECES_OF} from './PolyWorld';
import {flagBmp, KOF, COUNTRIES} from './HexWorld';
import DJ from './hw/empsize.json';
import GJ from './hw/empgeo.json';
import {flagK, drawCover, EXTRA} from './flagfit';
import {MAINPIECE} from './PolyWorld';
const REAL = new Set<number>(COUNTRIES.map((c, i) => (c.cont !== 'XX' ? i : -1)).filter((i) => i >= 0));
const fh = delayRender('empsize-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));
// banderas históricas de cada imperio (public/empflags/<key>.svg) rasterizadas a 900x600 para dibujarlas tipo "cover"
const EF = new Map<string, HTMLCanvasElement>();
if (typeof document !== 'undefined') {
  const hf = delayRender('empsize-flags');
  Promise.all((DJ as any).items.map((it: any) => new Promise<void>((res) => {
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; c.getContext('2d')!.drawImage(im, 0, 0, 900, 600); EF.set(it.key, c); res(); }; im.onerror = () => res(); im.src = staticFile(`empflags/${it.key}.svg`);
  }))).then(() => continueRender(hf));
}
type It = {b: number[]; key: string; n: string; y: string; km: number; col: string; rank: number; t0: number; tr: number; tp: number; t1: number; pct: number; c: number[]};
const D: any = DJ; const ITEMS: It[] = D.items;
const W = 1920, H = 1080;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const back = (u: number) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  return {cx: st.x, cy: st.y, s: st.s};
};
const shade = (hex: string, f: number) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const m = (v: number) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return `rgb(${m(r)},${m(g)},${m(b)})`; };
const drawEyes = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number) => {
  const gap = e * 0.62; const blink = (t % 3.7) < 0.12 ? 0.15 : 1;
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.translate(x + sgn * gap, y);
    ctx.beginPath(); ctx.ellipse(0, 0, e * 0.5, e * 0.58 * blink, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(1.5, e * 0.1); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = e * 0.24; ctx.beginPath(); ctx.arc(-sgn * e * 0.08, e * 0.04, pr, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.arc(-sgn * e * 0.08 - pr * 0.35, e * 0.04 - pr * 0.4, pr * 0.3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, e * 0.17); ctx.beginPath(); ctx.moveTo(-sgn * e * 0.55, -e * 0.78); ctx.lineTo(sgn * e * 0.5, -e * 0.42); ctx.stroke();
    ctx.restore();
  }
};
const GP = new Map<string, Path2D>();
const geoPath = (k: string) => { let p = GP.get(k); if (!p && typeof Path2D !== 'undefined') { p = new Path2D((GJ as any)[k].d); GP.set(k, p); } return p!; };
// componentes grandes de cada imperio (colonias, continentes): cada uno lleva su propia bandera completa
type Comp = {p: Path2D; b: number[]};
const GC = new Map<string, Comp[]>();
const geoComps = (k: string): Comp[] => {
  let r = GC.get(k); if (r) return r; r = [];
  if (typeof Path2D === 'undefined') return r;
  const subs = ((GJ as any)[k].d as string).split('M').filter((x) => x.length > 2);
  const cs = subs.map((sp) => { const pts = sp.replace('Z', '').split('L').map((q) => q.split(',').map(Number));
    let a = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x * y2 - x2 * y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return {d: 'M' + sp, a: Math.abs(a / 2), b: [x0, y0, x1, y1]}; });
  const mx = Math.max(...cs.map((c) => c.a));
  if (cs.length > 1) r = cs.filter((c) => c.a >= mx * 0.08).sort((p, q) => q.a - p.a).slice(0, 14).map((c) => ({p: new Path2D(c.d), b: c.b}));
  GC.set(k, r); return r;
};
const paintEmpire = (ctx: CanvasRenderingContext2D, it: It, prog: number, alpha: number, S4: number, t: number, isCur: boolean) => {
  if (prog <= 0 || alpha <= 0) return;
  const G = (GJ as any)[it.key]; const p = geoPath(it.key); if (!p) return;
  const cx = it.b[0] / 4, cy = it.b[1] / 4; const bx = G.bbox;
  const R = prog * Math.hypot(bx[2] - bx[0], bx[3] - bx[1]) * 1.05 + 1;
  ctx.save(); ctx.globalAlpha = alpha;
  if (prog < 1) { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip(); }
  // relleno con la bandera histórica (cover sobre la caja del imperio) + luz suave para dar volumen
  ctx.save(); ctx.clip(p, 'evenodd');
  ctx.fillStyle = it.col; ctx.fillRect(bx[0] - 2, bx[1] - 2, bx[2] - bx[0] + 4, bx[3] - bx[1] + 4);
  const fl = EF.get(it.key); if (fl) { drawCover(ctx, fl, bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
    for (const c of geoComps(it.key)) { ctx.save(); ctx.clip(c.p); drawCover(ctx, fl, c.b[0], c.b[1], c.b[2] - c.b[0], c.b[3] - c.b[1]); ctx.restore(); } }
  const g = ctx.createLinearGradient(bx[0], bx[1], bx[2], bx[3]); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g; ctx.fillRect(bx[0] - 2, bx[1] - 2, bx[2] - bx[0] + 4, bx[3] - bx[1] + 4);
  // sombra interior para dar volumen
  ctx.lineWidth = 9 / S4; ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.stroke(p);
  ctx.restore();
  // contorno: halo de color + línea clara
  ctx.save(); ctx.lineJoin = 'round';
  if (isCur) { ctx.shadowColor = shade(it.col, 0.3); ctx.shadowBlur = 24 + 8 * Math.sin(t * 4); ctx.lineWidth = 9 / S4; ctx.strokeStyle = '#111'; ctx.stroke(p); }
  ctx.lineWidth = (isCur ? 4.5 : 3) / S4; ctx.strokeStyle = isCur ? '#fff' : shade(it.col, 0.62); ctx.stroke(p);
  ctx.shadowBlur = 0; ctx.lineWidth = 1.4 / S4; ctx.strokeStyle = '#111c'; ctx.stroke(p);
  ctx.restore(); ctx.restore();
};
const drawWorld = (ctx: CanvasRenderingContext2D, t: number) => {
  const cam = camAt(t); const s = cam.s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1200); g.addColorStop(0, '#2463b8'); g.addColorStop(1, '#0f2f66'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ox = W / 2 - cam.cx * s, oy = H / 2 - cam.cy * s;
  ctx.setTransform(s * 4, 0, 0, s * 4, ox, oy); const S4 = s * 4; const Q = 0.25;
  const vx0 = cam.cx - W / 2 / s, vx1 = cam.cx + W / 2 / s, vy0 = cam.cy - H / 2 / s, vy1 = cam.cy + H / 2 / s;
  for (const p of PIECES) {
    if (p.k === undefined || !p.path || !REAL.has(p.k)) continue;
    const b = p.bbox; if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    ctx.fillStyle = '#9aa5b3'; ctx.fill(p.path);
    const ff = flagK(p.k); if (ff) { const mp = PIECES[MAINPIECE[p.k]]; const bb = mp && (mp === p || p.area > mp.area * 0.25) ? mp.bbox : b; ctx.save(); ctx.clip(p.path); ctx.globalAlpha = 0.3; drawCover(ctx, ff, bb[0] * Q, bb[1] * Q, (bb[2] - bb[0]) * Q, (bb[3] - bb[1]) * Q); ctx.restore(); }
    ctx.lineWidth = 1.1 / S4; ctx.strokeStyle = '#2a3140'; ctx.stroke(p.path);
  }
  for (const xp of EXTRA) { if (!xp.path) continue; const b = xp.bbox; if (b[2] * 4 < vx0 || b[0] * 4 > vx1 || b[3] * 4 < vy0 || b[1] * 4 > vy1) continue;
    ctx.fillStyle = '#9aa5b3'; ctx.fill(xp.path); const ok = xp.owner ? KOF[xp.owner] : undefined; if (ok !== undefined) { const ff = flagK(ok); if (ff) { ctx.save(); ctx.clip(xp.path); ctx.globalAlpha = 0.3; drawCover(ctx, ff, b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.restore(); } }
    ctx.lineWidth = 1.1 / S4; ctx.strokeStyle = '#2a3140'; ctx.stroke(xp.path); }
  const ci = ITEMS.findIndex((it) => t >= it.t0 && t < it.t1);
  // anterior que se desvanece
  const prevI = ci > 0 ? ci - 1 : ci < 0 ? ITEMS.findIndex((it) => t < it.t0) - 1 : -1;
  if (prevI >= 0) { const pv = ITEMS[prevI]; const a = 1 - clamp((t - pv.t1) / 0.5); paintEmpire(ctx, pv, 1, a * 0.9, S4, t, false); }
  if (ci >= 0) { const it = ITEMS[ci]; paintEmpire(ctx, it, ease(clamp((t - it.tr) / it.tp)), 1, S4, t, true); }
  // bola del imperio
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (ci >= 0) {
    const it = ITEMS[ci]; const u = back(clamp((t - it.tr - it.tp * 0.7) / 0.4)); if (u > 0.01) {
      const x = (it as any).b[0] * s + ox, y = (it as any).b[1] * s + oy; const r = (it.rank <= 3 ? 90 : it.rank <= 13 ? 70 : 52) * u;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = it.col; ctx.shadowColor = '#000a'; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0;
      ctx.save(); ctx.clip(); const fb = EF.get(it.key); if (fb) drawCover(ctx, fb, x - r * 1.0, y - r, r * 2.0, r * 2);
      const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.05); gg.addColorStop(0, 'rgba(255,255,255,0.4)'); gg.addColorStop(0.45, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = gg; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
      ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
      drawEyes(ctx, x, y - r * 0.05, r * 0.42, t);
      if (it.rank <= 3) { ctx.font = `${Math.round(r * 1.1)}px Lilita`; ctx.textAlign = 'center'; ctx.fillText('👑', x, y - r * 0.85); }
    }
  }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawWorld(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const fmt = (v: number) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
const REFS: [string, string, number][] = [['FR', 'FRANCE', 0.55], ['EG', 'EGYPT', 1.0], ['MX', 'MEXICO', 1.96], ['IN', 'INDIA', 3.29], ['AU', 'AUSTRALIA', 7.69], ['US', 'THE USA', 9.83], ['RU', 'RUSSIA', 17.1]];
const compare = (km: number) => { let best = REFS[0]; for (const r of REFS) if (r[2] <= km * 1.15) best = r; const x = km / best[2]; return {c: best[0], n: best[1], x: x < 1.15 ? '≈' : `${x.toFixed(1)}×`}; };
const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < 3.2 || t >= D.final) return null;
  const it = ITEMS.find((x) => t >= x.t0 && x.t1 > t) || [...ITEMS].reverse().find((x) => t >= x.t1);
  if (!it) return null;
  const live = t >= it.t0 && t < it.t1;
  const u = ease(clamp((t - it.t0) / 0.3)); const o = live ? 1 - clamp((t - (it.t1 - 0.2)) / 0.2) : 0;
  const pg = ease(clamp((t - it.tr) / it.tp)); const km = it.km * pg; const big = it.rank <= 13; const top = it.rank <= 3;
  const cmp = compare(it.km); const cv = clamp((t - it.tr - it.tp) / 0.35);
  const done = ITEMS.filter((x) => t >= x.t1).slice(-5).reverse();
  const N = ITEMS.length;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 18, left: 0, width: '100%', textAlign: 'center', ...F, fontSize: 30, color: '#fff', ...stroke('#111', 5)}}>
        👑 EVERY EMPIRE RANKED BY SIZE <span style={{color: '#ffd23f'}}>· {it.rank} / {N}</span>
      </div>
      <div style={{position: 'absolute', left: 300, right: 300, top: 62, height: 10, borderRadius: 5, background: '#ffffff26', border: '2px solid #111'}}>
        <div style={{width: `${((N - it.rank + pg) / N) * 100}%`, height: '100%', borderRadius: 5, background: 'linear-gradient(90deg,#ffd23f,#ff7a00)'}} />
      </div>
      <div style={{position: 'absolute', left: 30, top: 96, width: 650, opacity: u * o, transform: `translateX(${(1 - u) * -70}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{...F, fontSize: top ? 150 : big ? 118 : 92, lineHeight: 0.9, color: top ? '#ffd23f' : '#fff', ...stroke('#111', 10)}}>#{it.rank}</div>
          {top && <div style={{fontSize: 86, transform: `scale(${back(clamp((t - it.t0 - 0.3) / 0.4))})`}}>{it.rank === 1 ? '🥇' : it.rank === 2 ? '🥈' : '🥉'}</div>}
        </div>
        <div style={{marginTop: 8, padding: '14px 20px 16px', borderRadius: 20, background: 'linear-gradient(160deg,#13203aee,#0a1222f2)', border: `5px solid ${it.col}`, boxShadow: `0 0 30px ${it.col}99, inset 0 0 0 2px #ffffff18`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <Img src={staticFile(`empflags/${it.key}.svg`)} style={{width: 57, height: 38, flexShrink: 0, objectFit: 'cover', borderRadius: 6, border: '3px solid #111', boxShadow: `0 0 12px ${it.col}`}} />
            <div style={{...F, fontSize: it.n.length > 24 ? 34 : it.n.length > 18 ? 40 : 48, color: '#fff', lineHeight: 1.05}}>{it.n.toUpperCase()}</div>
          </div>
          <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 24, color: '#c9d3e3', marginTop: 2}}>📅 {it.y}</div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 8}}>
            <div style={{...F, fontSize: 70, color: '#ffd23f', ...stroke('#000', 6)}}>{fmt(km)}M</div>
            <div style={{...F, fontSize: 30, color: '#fff'}}>km²</div>
          </div>
          <div style={{position: 'relative', height: 24, borderRadius: 12, background: '#ffffff1f', border: '3px solid #111', overflow: 'hidden', marginTop: 4}}>
            <div style={{width: `${(km / D.maxkm) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${shade(it.col, 0.35)}, ${it.col})`, boxShadow: `0 0 10px ${it.col}`}} />
            <div style={{position: 'absolute', right: 8, top: -1, ...F, fontSize: 18, color: '#fff9'}}>#1 = {fmt(D.maxkm)}M</div>
          </div>
          <div style={{display: 'flex', gap: 12, marginTop: 10, alignItems: 'center', flexWrap: 'wrap'}}>
            <div style={{...F, fontSize: 24, color: '#111', background: '#7fdcff', padding: '4px 12px', borderRadius: 10}}>🌍 {(it.pct * pg).toFixed(1)}% OF ALL LAND</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 8, ...F, fontSize: 24, color: '#111', background: '#ffd23f', padding: '4px 12px', borderRadius: 10, opacity: cv, transform: `scale(${back(cv)})`}}>
              <Img src={staticFile(`wflags/${cmp.c.toLowerCase()}.svg`)} style={{width: 34, height: 23, objectFit: 'cover', border: '2px solid #111', borderRadius: 3}} />
              {cmp.x} {cmp.n}
            </div>
          </div>
        </div>
      </div>
      {done.length > 0 && !top && (
        <div style={{position: 'absolute', right: 24, bottom: 26, width: 400, padding: '10px 12px', borderRadius: 16, background: '#0a1222cc', border: '3px solid #ffffff22'}}>
          <div style={{...F, fontSize: 22, color: '#ffd23f', textAlign: 'center', marginBottom: 2}}>ALREADY RANKED</div>
          {done.map((d, i) => (
            <div key={d.key} style={{display: 'flex', alignItems: 'center', gap: 8, height: 40, marginTop: 6, opacity: 1 - i * 0.14}}>
              <div style={{...F, fontSize: 19, color: '#ffd23f', width: 40}}>#{d.rank}</div>
              <Img src={staticFile(`empflags/${d.key}.svg`)} style={{width: 33, height: 22, flexShrink: 0, objectFit: 'cover', borderRadius: 3, border: '2px solid #111'}} />
              <div style={{flex: 1, minWidth: 0}}>
                <div style={{...F, fontSize: 18, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{d.n}</div>
                <div style={{height: 7, borderRadius: 4, background: '#ffffff1a', overflow: 'hidden'}}><div style={{width: `${Math.max(3, (d.km / D.maxkm) * 100)}%`, height: '100%', background: d.col}} /></div>
              </div>
              <div style={{...F, fontSize: 18, color: '#fff', width: 58, textAlign: 'right'}}>{fmt(d.km)}M</div>
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
const Titles: React.FC<{t: number}> = ({t}) => {
  const tt = (D.titles as [number, string][]).find(([t0]) => t >= t0 && t < t0 + 2.6);
  const intro = t < 3.4;
  const fin = t >= D.q;
  if (!tt && !intro && !fin) return null;
  if (intro) {
    const a = back(clamp(t / 0.45)), b = back(clamp((t - 0.4) / 0.45)), o = 1 - clamp((t - 3.0) / 0.4);
    return (<AbsoluteFill style={{opacity: o}}><div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center'}}>
      <div style={{...F, fontSize: 104, color: '#fff', ...stroke('#111', 12), transform: `scale(${a})`}}>EVERY EMPIRE</div>
      <div style={{...F, fontSize: 140, color: '#ffd23f', ...stroke('#111', 14), transform: `scale(${b})`}}>RANKED BY SIZE</div></div></AbsoluteFill>);
  }
  if (fin) {
    const u = back(clamp((t - D.q) / 0.4));
    return (<AbsoluteFill><AbsoluteFill style={{background: `rgba(5,10,25,${0.5 * clamp((t - D.q) / 0.4)})`}} /><div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12)}}>WHICH EMPIRE</div>
      <div style={{...F, fontSize: 124, color: '#ffd23f', ...stroke('#111', 14)}}>SHOULD BE #1?</div>
      <div style={{...F, fontSize: 48, color: '#fff', ...stroke('#111', 6), marginTop: 10}}>👇 COMMENT BELOW 👇</div></div></AbsoluteFill>);
  }
  const [t0, txt] = tt!; const u = back(clamp((t - t0) / 0.4)); const o = 1 - clamp((t - t0 - 2.2) / 0.4);
  return (<AbsoluteFill style={{opacity: o}}><AbsoluteFill style={{background: 'rgba(5,10,25,0.35)'}} /><div style={{position: 'absolute', top: 380, width: '100%', textAlign: 'center', ...F, fontSize: 170, color: '#ffd23f', ...stroke('#111', 16), transform: `scale(${u})`}}>{txt}</div></AbsoluteFill>);
};
export const EmpSize: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#123a7a'}}><MapCanvas t={t} /><Hud t={t} /><Titles t={t} /></AbsoluteFill>); };
export const empSizeFrames = (fps: number) => Math.round(D.dur * fps);
