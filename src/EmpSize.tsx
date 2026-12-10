// Every Empire Ranked by Size — cada imperio pintado en su máxima extensión, de menor a mayor
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES, PIECES_OF} from './PolyWorld';
import {flagBmp, KOF, COUNTRIES} from './HexWorld';
import DJ from './hw/empsize.json';
const REAL = new Set<number>(COUNTRIES.map((c, i) => (c.cont !== 'XX' ? i : -1)).filter((i) => i >= 0));
const fh = delayRender('empsize-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));
type It = {key: string; n: string; y: string; km: number; col: string; paint: [string, number[] | null][]; rank: number; t0: number; tr: number; tp: number; t1: number; pct: number; c: number[]};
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
const paintEmpire = (ctx: CanvasRenderingContext2D, it: It, prog: number, alpha: number, S4: number, t: number, isCur: boolean) => {
  if (prog <= 0 || alpha <= 0) return;
  const cx = it.c[0] / 4, cy = it.c[1] / 4;
  const R = prog * 2200;
  ctx.save(); ctx.globalAlpha = alpha;
  for (const [code, rc] of it.paint) {
    const k = KOF[code]; if (k === undefined) continue;
    for (const pi of PIECES_OF[k]) {
      const p = PIECES[pi]; if (!p.path) continue;
      ctx.save(); ctx.clip(p.path);
      if (rc) { ctx.beginPath(); ctx.ellipse((rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2, (rc[2] - rc[0]) * 0.6, (rc[3] - rc[1]) * 0.6, 0, 0, Math.PI * 2); ctx.clip(); }
      if (prog < 1) { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip(); }
      const b = p.bbox; ctx.fillStyle = it.col; ctx.fillRect(b[0] / 4 - 2, b[1] / 4 - 2, (b[2] - b[0]) / 4 + 4, (b[3] - b[1]) / 4 + 4);
      // rayas diagonales suaves
      ctx.strokeStyle = shade(it.col, -0.25); ctx.globalAlpha = alpha * 0.35; ctx.lineWidth = 3 / S4 * 2;
      const st = 14 / S4 * 2; ctx.beginPath();
      for (let x = b[0] / 4 - (b[3] - b[1]) / 4; x < b[2] / 4; x += st) { ctx.moveTo(x, b[3] / 4); ctx.lineTo(x + (b[3] - b[1]) / 4, b[1] / 4); }
      ctx.stroke(); ctx.globalAlpha = alpha;
      ctx.restore();
    }
  }
  // contorno brillante
  ctx.save(); ctx.lineWidth = (isCur ? 3.2 : 2) / S4; ctx.strokeStyle = shade(it.col, 0.55); if (isCur) { ctx.shadowColor = it.col; ctx.shadowBlur = 16 + 6 * Math.sin(t * 5); }
  for (const [code, rc] of it.paint) {
    const k = KOF[code]; if (k === undefined) continue;
    for (const pi of PIECES_OF[k]) { const p = PIECES[pi]; if (!p.path) continue; ctx.save(); if (rc) { ctx.beginPath(); ctx.ellipse((rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2, (rc[2] - rc[0]) * 0.6, (rc[3] - rc[1]) * 0.6, 0, 0, Math.PI * 2); ctx.clip(); } if (prog < 1) { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip(); } ctx.stroke(p.path); ctx.restore(); }
  }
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
    ctx.fillStyle = '#8f9aa8'; ctx.fill(p.path);
    const fb = flagBmp(p.k); if (fb) { ctx.save(); ctx.clip(p.path); ctx.globalAlpha = 0.28; ctx.drawImage(fb, b[0] * Q, b[1] * Q, (b[2] - b[0]) * Q, (b[3] - b[1]) * Q); ctx.restore(); }
    ctx.lineWidth = 1.1 / S4; ctx.strokeStyle = '#2a3140'; ctx.stroke(p.path);
  }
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
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gg.addColorStop(0, shade(it.col, 0.45)); gg.addColorStop(1, shade(it.col, -0.2));
      ctx.fillStyle = gg; ctx.shadowColor = '#000a'; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
      drawEyes(ctx, x, y - r * 0.05, r * 0.42, t);
      if (it.rank <= 3) { ctx.font = `${Math.round(r * 1.1)}px Lilita`; ctx.textAlign = 'center'; ctx.fillText('👑', x, y - r * 0.85); }
    }
  }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawWorld(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const fmt = (v: number) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
const Hud: React.FC<{t: number}> = ({t}) => {
  const it = ITEMS.find((x) => t >= x.t0 && t < x.t1); if (!it || t >= D.final) return null;
  const u = ease(clamp((t - it.t0) / 0.3)); const o = 1 - clamp((t - (it.t1 - 0.2)) / 0.2);
  const pg = ease(clamp((t - it.tr) / it.tp)); const km = it.km * pg; const big = it.rank <= 13; const top = it.rank <= 3;
  const done = ITEMS.filter((x) => t >= x.t1).slice(-4).reverse();
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 34, top: 34, width: 640, opacity: u * o, transform: `translateX(${(1 - u) * -60}px)`}}>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 16}}>
          <div style={{...F, fontSize: top ? 150 : big ? 120 : 96, lineHeight: 0.9, color: top ? '#ffd23f' : '#fff', ...stroke('#111', 10)}}>#{it.rank}</div>
        </div>
        <div style={{marginTop: 8, padding: '12px 18px', borderRadius: 18, background: '#0d1628ee', border: `5px solid ${it.col}`, boxShadow: `0 0 28px ${it.col}99`}}>
          <div style={{...F, fontSize: it.n.length > 22 ? 38 : 48, color: '#fff', lineHeight: 1.05}}>{it.n.toUpperCase()}</div>
          <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 24, color: '#c9d3e3'}}>{it.y}</div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6}}>
            <div style={{...F, fontSize: 64, color: '#ffd23f', ...stroke('#000', 5)}}>{fmt(km)}M</div>
            <div style={{...F, fontSize: 28, color: '#fff'}}>km²</div>
          </div>
          <div style={{height: 22, borderRadius: 11, background: '#ffffff22', border: '3px solid #111', overflow: 'hidden', marginTop: 4}}>
            <div style={{width: `${(km / D.maxkm) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${shade(it.col, 0.3)}, ${it.col})`}} />
          </div>
          <div style={{...F, fontSize: 24, color: '#fff', marginTop: 6}}>🌍 {(it.pct * pg).toFixed(1)}% OF EARTH'S LAND</div>
        </div>
      </div>
      {done.length > 0 && !top && (
        <div style={{position: 'absolute', right: 26, bottom: 30, width: 380}}>
          {done.map((d, i) => (
            <div key={d.key} style={{display: 'flex', alignItems: 'center', gap: 10, height: 44, marginTop: 8, padding: '0 12px', borderRadius: 12, background: '#0d1628cc', opacity: 1 - i * 0.18}}>
              <div style={{width: 22, height: 22, borderRadius: 11, background: d.col, border: '3px solid #111'}} />
              <div style={{...F, fontSize: 20, color: '#ffd23f', width: 40}}>#{d.rank}</div>
              <div style={{...F, fontSize: 20, color: '#fff', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{d.n}</div>
              <div style={{...F, fontSize: 20, color: '#fff'}}>{fmt(d.km)}M</div>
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
