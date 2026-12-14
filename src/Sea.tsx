// What If Sea Levels Rose 100 Meters? — real elevation (ETOPO1) flood on the flag map, live counters and ranking
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {geoNaturalEarth1, geoPath} from 'd3-geo';
import {mesh} from 'topojson-client';
import {PIECES, MAINPIECE} from './PolyWorld';
import {CODE, MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import WJ from './world.json';
import TOPO from './worldtopo.json';
import DJ from './hw/sea.json';

const D: any = DJ;
const W = 1920, H = 1080;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const eOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
const back = (u: number) => { u = clamp(u); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };

// ---------- assets ----------
const fh = delayRender('sea-assets', {timeoutInMilliseconds: 120000});
let LVD: Uint8Array | null = null; const RW = 3840, RH = 2160;
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  new Promise<void>((res) => {
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = RW; c.height = RH; const x = c.getContext('2d')!; x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, RW, RH).data; LVD = new Uint8Array(RW * RH); for (let i = 0; i < RW * RH; i++) LVD[i] = d[i * 4]; res();
    }; im.onerror = () => res(); im.src = staticFile('sea/SeaLevel.png');
  }),
]).then(() => continueRender(fh)).catch(() => continueRender(fh));

const SKIP0 = new Set(['XG', 'XC', 'QF', 'QI', 'QM', 'AQ']);
const SKIP = {has: (c: string) => !c || SKIP0.has(c) || c[0] === 'Y'};
const LAND = typeof Path2D !== 'undefined' ? new Path2D() : null;
if (LAND) for (const p of PIECES) if (p.path && !SKIP.has(CODE[p.k])) LAND.addPath(p.path);
const pr = (WJ as any).pr;
const COAST = (() => {
  if (typeof Path2D === 'undefined') return null;
  const pj = geoNaturalEarth1().scale(pr.scale).translate(pr.translate);
  const g = mesh(TOPO as any, (TOPO as any).objects.countries, (a: any, b: any) => a === b && a.properties.code !== 'AQ');
  return new Path2D(geoPath(pj)(g as any) || '');
})();

// faces: deep interior point of each country's main piece
type Info = {lp: number[]; e: number; k: number};
const INFO: Record<string, Info> = {};
(() => {
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; const cx = cv ? cv.getContext('2d') : null;
  CODE.forEach((c: string, k: number) => {
    if (SKIP.has(c) || !D.cs[c]) return; const mp = MAINPIECE[k]; if (mp == null || mp < 0) return; const p = PIECES[mp]; const b = p.bbox.map((v: number) => v / 4);
    if ((b[2] - b[0]) * (b[3] - b[1]) < 4) return;
    let lp = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], best = -1;
    if (cx && p.path) {
      const N = 26; const pts: number[][] = []; const out: number[][] = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = b[0] + (b[2] - b[0]) * i / N, y = b[1] + (b[3] - b[1]) * j / N; (cx.isPointInPath(p.path, x, y) ? pts : out).push([x, y]); }
      for (let i = -1; i <= N + 1; i++) { out.push([b[0] + (b[2] - b[0]) * i / N, b[1] - 1]); out.push([b[0] + (b[2] - b[0]) * i / N, b[3] + 1]); out.push([b[0] - 1, b[1] + (b[3] - b[1]) * i / N]); out.push([b[2] + 1, b[1] + (b[3] - b[1]) * i / N]); }
      for (const q of pts) { let m = 1e9; for (const o of out) { const d = (q[0] - o[0]) ** 2 + (q[1] - o[1]) ** 2; if (d < m) m = d; } if (m > best) { best = m; lp = q; } }
    }
    INFO[c] = {lp, e: clamp(Math.sqrt(Math.max(best, 1)) * 0.42, 1.0, 9), k};
  });
})();

// ---------- timeline helpers ----------
const LEVK: number[][] = D.lev;
export const levelAt = (t: number) => {
  let v = 0;
  for (let i = 0; i + 1 < LEVK.length; i++) { const [t0, a] = LEVK[i], [t1, b] = LEVK[i + 1]; if (t >= t0) v = t >= t1 ? b : a + (b - a) * ease((t - t0) / Math.max(1e-6, t1 - t0)); }
  return v;
};
const LEV: number[] = D.LEV;
const lerpArr = (arr: number[], L: number) => {
  if (L <= 0) return arr[0]; for (let i = 1; i < LEV.length; i++) if (L <= LEV[i]) { const u = (L - LEV[i - 1]) / (LEV[i] - LEV[i - 1]); return arr[i - 1] + (arr[i] - arr[i - 1]) * u; }
  return arr[arr.length - 1];
};
const CAMS: any[] = D.cams; const CAMD = D.cam; const [VX, VY] = D.view;
const camAt = (t: number) => {
  const k0 = CAMD[CAMS[0][1]]; let st = {x: k0[0], y: k0[1], s: k0[2]};
  for (let i = 1; i < CAMS.length; i++) {
    const [tk, key] = CAMS[i]; if (t < tk) break; const k = CAMD[key]; const dl = Math.abs(Math.log(k[2] / st.s)); const dur = 0.75 + Math.min(0.5, dl * 0.18);
    const u = ease((t - tk) / dur); st = {x: st.x + (k[0] - st.x) * u, y: st.y + (k[1] - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(k[2]) - Math.log(st.s)) * u)};
  }
  const z = 1 + 0.03 * Math.sin(t * 0.33);
  return {cx: st.x + Math.sin(t * 0.21) * 3 / st.s, cy: st.y + Math.cos(t * 0.17) * 3 / st.s, s: st.s * z};
};
const flagOn = (name: string, t: number) => (D.flags as any[]).find((f) => f[0] === name && t >= f[1] - 0.2 && t < f[2] + 0.4);

// ---------- map ----------
let FLC: HTMLCanvasElement | null = null;
const drawFlood = (cam: {cx: number; cy: number; s: number}, L: number, t: number): HTMLCanvasElement | null => {
  if (!LVD || L <= 0.02) return null;
  if (!FLC) { FLC = document.createElement('canvas'); FLC.width = W; FLC.height = H; }
  const x = FLC.getContext('2d')!; const img = x.createImageData(W, H); const px = img.data;
  const thr = L * 2; const k = 2 / cam.s; let cnt = 0; // raster px per screen px
  const rx0 = (cam.cx - VX / cam.s) * 2 - 0.5;
  for (let Y = 0; Y < H; Y++) {
    const ry = (cam.cy + (Y - VY) / cam.s) * 2 - 0.5; if (ry < 0 || ry >= RH - 1) continue;
    const y0 = Math.floor(ry), fy = ry - y0; const r0 = y0 * RW, r1 = r0 + RW;
    const ou = Y / H; const oR = 42 + (23 - 42) * ou, oG = 111 + (74 - 111) * ou, oB = 181 + (133 - 181) * ou; // ocean gradient
    let rx = rx0;
    for (let X = 0; X < W; X++, rx += k) {
      if (rx < 0 || rx >= RW - 1) continue;
      const x0 = rx | 0; const q00 = LVD[r0 + x0], q10 = LVD[r0 + x0 + 1], q01 = LVD[r1 + x0], q11 = LVD[r1 + x0 + 1];
      if (q00 > thr + 2 && q10 > thr + 2 && q01 > thr + 2 && q11 > thr + 2) continue;
      const fx = rx - x0; const a0 = q00 + (q10 - q00) * fx, a1 = q01 + (q11 - q01) * fx; const v = a0 + (a1 - a0) * fy;
      const d = thr - v + 0.5; const g = (Math.abs((q10 - q00) * (1 - fy) + (q11 - q01) * fy) + Math.abs(a1 - a0)) * k + 0.04;
      const al = clamp(d / (g * 1.3) + 0.5); if (al <= 0) continue;
      const dm = d * 0.5; const sh = 0.32 + 0.5 * clamp(1 - dm / 12); // new water stays a bit lighter than the old ocean
      const wx = cam.cx + (X - VX) / cam.s, wy = cam.cy + (Y - VY) / cam.s;
      const rip = Math.sin(wx * 1.7 + wy * 0.9 + t * 0.9) * Math.sin(wx * 0.6 - wy * 1.3 - t * 0.6) * 3.5;
      let R = oR + (70 - oR) * sh + rip, G = oG + (170 - oG) * sh + rip, B = oB + (222 - oB) * sh + rip;
      const fo = clamp(1 - d / (g * 4.5)); if (fo > 0) { R += (235 - R) * fo * 0.55; G += (248 - G) * fo * 0.55; B += (255 - B) * fo * 0.55; }
      const i = (Y * W + X) * 4; px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = 238 * al; cnt++;
    }
  }
  x.putImageData(img, 0, 0); return FLC;
};
const fearOf = (c: string, L: number) => { const s = D.cs[c]; if (!s) return {f: 0, a: 0}; return {f: lerpArr(s.f, L), a: lerpArr(s.a, L)}; };
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, i: number, f: number, a: number) => {
  const lvl = f < 0.015 ? 0 : f < 0.08 ? 1 : f < 0.25 ? 2 : 3; const drown = a > 0.85;
  const sh = lvl >= 3 ? Math.sin(t * 38 + i) * e * 0.07 : lvl === 2 ? Math.sin(t * 22 + i) * e * 0.03 : 0; x += sh;
  const blink = ((t + i * 0.7) % 4.3) < 0.11 ? 0.12 : 1; const gap = e * 0.78; const ew = e * 0.5 * (1 + lvl * 0.06), eh = e * 0.72 * (1 + lvl * 0.1);
  ctx.lineJoin = 'round';
  for (const sg of [-1, 1]) {
    const ex = x + sg * gap; ctx.beginPath(); ctx.ellipse(ex, y, ew, eh * (drown ? 0.15 : blink), 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = e * 0.13; ctx.strokeStyle = '#111'; ctx.stroke();
    if (!drown && blink > 0.5) {
      ctx.save(); ctx.clip(); const pr2 = e * (0.3 - lvl * 0.045); const lk = lvl >= 2 ? Math.sin(t * 6 + i) * e * 0.18 : Math.sin(t * 0.8 + i) * e * 0.1;
      ctx.beginPath(); ctx.arc(ex + lk, y + e * 0.05, pr2, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lk - pr2 * 0.35, y - pr2 * 0.3, pr2 * 0.33, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    }
    if (lvl >= 1) { // worried brows (inner end up)
      ctx.beginPath(); const by = y - eh - e * (0.25 + lvl * 0.06); ctx.moveTo(ex - sg * ew * 1.0, by - sg * 0 + e * 0.05 * lvl); ctx.lineTo(ex + sg * ew * 0.9, by - e * 0.12 * lvl);
      ctx.lineWidth = e * 0.16; ctx.strokeStyle = '#111'; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  const my = y + eh + e * 0.45;
  if (drown) { for (let b = 0; b < 3; b++) { const u = ((t * 0.9 + b * 0.33 + i * 0.1) % 1); ctx.beginPath(); ctx.arc(x + Math.sin(u * 9 + b) * e * 0.4, my - u * e * 2.6, e * (0.14 + 0.1 * b), 0, Math.PI * 2); ctx.globalAlpha = 1 - u; ctx.lineWidth = e * 0.08; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.globalAlpha = 1; } return; }
  ctx.beginPath();
  if (lvl === 0) { ctx.arc(x, my - e * 0.35, e * 0.32, 0.2 * Math.PI, 0.8 * Math.PI); ctx.lineWidth = e * 0.13; ctx.strokeStyle = '#111'; ctx.stroke(); }
  else if (lvl === 1) { ctx.moveTo(x - e * 0.3, my); ctx.quadraticCurveTo(x, my - e * 0.12, x + e * 0.3, my + e * 0.04); ctx.lineWidth = e * 0.13; ctx.strokeStyle = '#111'; ctx.stroke(); }
  else { const mw = lvl === 2 ? 0.2 : 0.3, mh = lvl === 2 ? 0.2 : 0.38; ctx.ellipse(x, my, e * mw, e * mh, 0, 0, Math.PI * 2); ctx.fillStyle = '#3a0d0d'; ctx.fill(); ctx.lineWidth = e * 0.11; ctx.strokeStyle = '#111'; ctx.stroke(); }
  if (lvl >= 2) { // sweat drop
    const sx = x + gap + ew * 1.3, sy = y - eh * 0.6 + ((t * 0.7 + i * 0.13) % 1) * e * 0.9; ctx.beginPath(); ctx.moveTo(sx, sy - e * 0.35); ctx.quadraticCurveTo(sx + e * 0.22, sy, sx, sy + e * 0.12); ctx.quadraticCurveTo(sx - e * 0.22, sy, sx, sy - e * 0.35);
    ctx.fillStyle = '#9fdcff'; ctx.fill(); ctx.lineWidth = e * 0.06; ctx.strokeStyle = '#1b4f7a'; ctx.stroke();
  }
};
const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a6fb5'); g.addColorStop(1, '#174a85'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const cam = camAt(t); const L = levelAt(t);
  ctx.save(); ctx.translate(VX, VY); ctx.scale(cam.s, cam.s); ctx.translate(-cam.cx, -cam.cy);
  const lw = 1 / cam.s;
  const vx0 = cam.cx - VX / cam.s, vx1 = cam.cx + (W - VX) / cam.s, vy0 = cam.cy - VY / cam.s, vy1 = cam.cy + (H - VY) / cam.s;
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = lw * 1.2; const gs = cam.s > 4 ? 10 : 40;
  for (let x = Math.floor(vx0 / gs) * gs; x < vx1; x += gs) { ctx.beginPath(); ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); ctx.stroke(); }
  for (let y = Math.floor(vy0 / gs) * gs; y < vy1; y += gs) { ctx.beginPath(); ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); ctx.stroke(); }
  const vis: any[] = [];
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox; const x0 = b[0] / 4, y0 = b[1] / 4, x1 = b[2] / 4, y1 = b[3] / 4;
    if (x1 < vx0 || x0 > vx1 || y1 < vy0 || y0 > vy1 || SKIP.has(CODE[p.k])) continue; vis.push(p);
    ctx.save(); ctx.clip(p.path); ctx.fillStyle = MAINCOL[p.k] || '#ccc'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const fl = flagK(p.k); if (fl) { const mp = PIECES[MAINPIECE[p.k]]; const bb = mp ? mp.bbox : b; drawCover(ctx, fl, bb[0] / 4, bb[1] / 4, (bb[2] - bb[0]) / 4, (bb[3] - bb[1]) / 4); }
    ctx.restore();
  }
  ctx.lineWidth = lw * 1.1; ctx.strokeStyle = '#111'; for (const p of vis) ctx.stroke(p.path);
  // flood (screen-space raster, clipped to land)
  const fc = drawFlood(cam, L, t);
  if (fc && LAND) { ctx.save(); ctx.clip(LAND); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fc, 0, 0); ctx.restore(); }
  // today's coastline as a ghost line once water has moved in
  if (COAST && L > 0.3) { ctx.save(); ctx.globalAlpha = clamp(L / 3) * 0.9; ctx.setLineDash([9 * lw, 6 * lw]); ctx.lineWidth = lw * 2.4; ctx.strokeStyle = '#f2fbff'; ctx.stroke(COAST); ctx.restore(); }
  ctx.restore();
  // cities
  const S = (x: number, y: number) => [(x - cam.cx) * cam.s + VX, (y - cam.cy) * cam.s + VY];
  for (const c of D.cities as any[]) {
    const [X, Y] = S(c.x, c.y); if (X < -50 || X > W + 50 || Y < -50 || Y > H + 50) continue;
    const dt = t - c.t; if (dt < -9 || cam.s < 2.2) continue;
    ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    if (dt < 0) {
      const o = clamp((dt + 9) / 0.5); ctx.globalAlpha = o;
      ctx.beginPath(); ctx.arc(X, Y, 9, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke();
      ctx.beginPath(); ctx.arc(X, Y, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#e53935'; ctx.fill();
      ctx.font = '30px Lilita'; ctx.lineWidth = 7; ctx.strokeStyle = '#111'; ctx.strokeText(c.n, X, Y - 20); ctx.fillStyle = '#fff'; ctx.fillText(c.n, X, Y - 20);
    } else {
      for (let r = 0; r < 3; r++) { const u = (dt * 0.8 + r / 3) % 1; if (dt < 3) { ctx.globalAlpha = (1 - u) * clamp(1 - dt / 3); ctx.beginPath(); ctx.arc(X, Y, 10 + u * 60, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#eaf6ff'; ctx.stroke(); } }
      ctx.globalAlpha = 1; const pop = back(dt / 0.35);
      ctx.translate(X, Y); ctx.scale(pop, pop);
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(5, 5); ctx.moveTo(5, -5); ctx.lineTo(-5, 5); ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = '30px Lilita'; ctx.lineWidth = 7; ctx.strokeStyle = '#111'; ctx.globalAlpha = clamp(1 - (dt - 6) / 1); ctx.strokeText(c.n, 0, -22); ctx.fillStyle = '#ffd5d5'; ctx.fillText(c.n, 0, -22);
      for (let b = 0; b < 6 && dt < 2.5; b++) { const u = clamp(dt / 2.5); const bx = (hash(b + c.x) - 0.5) * 40, by = -u * (30 + 40 * hash(b * 7 + c.y)); ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(bx, by, 3 + 4 * hash(b * 3), 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    }
    ctx.restore();
  }
  // faces
  let i = 0;
  for (const c in INFO) {
    i++; const I = INFO[c]; const ep = I.e * cam.s; if (ep < 5) continue;
    const [X, Y] = S(I.lp[0], I.lp[1]); if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) continue;
    const {f, a} = fearOf(c, L); drawFace(ctx, X, Y, Math.min(ep, 34), t, i, f, a);
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,30,0.42)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawMap(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const FR = {fontFamily: 'Fredoka', fontWeight: 700} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 6px 0 #111', borderRadius: 16} as const;
const FlagI: React.FC<{c: string; w: number; h?: number}> = ({c, w, h}) => <Img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{width: w, height: h || w * 0.66, objectFit: 'cover', border: '2px solid #111', borderRadius: 4, flexShrink: 0}} />;
const fmtPeople = (p: number) => p >= 1e9 ? `${(p / 1e9).toFixed(2)} BILLION` : p >= 1e7 ? `${Math.round(p / 1e6)} MILLION` : p >= 1e5 ? `${(p / 1e6).toFixed(1)} MILLION` : `${Math.round(p / 1000) * 1000}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fmtKm = (a: number) => `${(Math.round(a / 1000) * 1000).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} km²`;
const fmtL = (L: number) => L < 9.95 ? L.toFixed(1) : `${Math.round(L)}`;
const HOOKEND = D.marks.hookEnd; const TEND = D.dur;

const TopBar: React.FC<{t: number}> = ({t}) => {
  const L = levelAt(t); const ga = lerpArr(D.ga, L), gp = lerpArr(D.gp, L); const o = clamp((t - 0.2) / 0.4) * (1 - clamp((t - D.marks.ask + 0.2) / 0.3));
  const pulse = flagOn('hudpulse', t) ? 1 + 0.06 * Math.max(0, Math.sin(t * 9)) : 1;
  const rising = (D.lev as number[][]).some((k, i) => i + 1 < D.lev.length && t >= k[0] && t <= D.lev[i + 1][0] && D.lev[i + 1][1] !== k[1]);
  const cell = (label: string, val: string, col: string, w: number) => <div style={{...box, padding: '4px 18px 6px', width: w, transform: `scale(${pulse})`}}>
    <div style={{...F, fontSize: 20, color: '#555', lineHeight: 1.1}}>{label}</div><div style={{...F, fontSize: 44, color: col, lineHeight: 1}}>{val}</div></div>;
  return <div style={{position: 'absolute', top: 18, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16, opacity: o}}>
    <div style={{...box, padding: '4px 22px 6px', width: 330, background: rising ? '#dff1ff' : '#fff', transform: `scale(${pulse})`}}>
      <div style={{...F, fontSize: 20, color: '#555', lineHeight: 1.1}}>SEA LEVEL</div>
      <div style={{...F, fontSize: 58, color: '#1e63d6', lineHeight: 0.95}}>+{fmtL(L)} <span style={{fontSize: 36}}>METERS</span></div></div>
    {cell('LAND LOST', fmtKm(ga), '#111', 380)}
    {cell('PEOPLE DISPLACED', fmtPeople(gp), '#e53935', 420)}
  </div>;
};
const MARKS = [1, 5, 10, 25, 50, 70, 100];
const Gauge: React.FC<{t: number}> = ({t}) => {
  const L = levelAt(t); const o = clamp((t - 0.4) / 0.4) * (1 - clamp((t - D.marks.ask + 0.2) / 0.3)); const TH = 640, TOP = 200;
  const yOf = (v: number) => TOP + TH - Math.sqrt(v / 100) * TH; // sqrt scale so small steps stay readable
  const hl70 = flagOn('gauge70', t); const hyp = flagOn('hyp', t);
  return <div style={{position: 'absolute', left: 0, top: 0, opacity: o}}>
    <div style={{position: 'absolute', left: 40, top: TOP - 14, width: 54, height: TH + 28, ...box, borderRadius: 30, overflow: 'hidden', padding: 0}}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: TH + 14 - (yOf(L) - TOP), background: 'linear-gradient(#5fb4e8,#1e5aa0)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: yOf(70) - TOP + 14, height: yOf(70) - yOf(100), transform: 'translateY(-100%)', background: 'repeating-linear-gradient(45deg,rgba(229,57,53,0.0) 0 8px,rgba(229,57,53,0.35) 8px 14px)'}} />
    </div>
    {MARKS.map((m) => { const y = yOf(m); const on = L >= m - 0.01; const is70 = m === 70;
      return <div key={m} style={{position: 'absolute', left: 102, top: y - 16, display: 'flex', alignItems: 'center', gap: 6}}>
        <div style={{width: 14, height: 4, background: '#111'}} />
        <div style={{...F, fontSize: 26, color: on ? '#ffd23f' : '#fff', ...stroke('#111', 6)}}>{m}m</div>
        {is70 && <div style={{...F, fontSize: 17, color: '#fff', background: '#e53935', border: '3px solid #111', borderRadius: 8, padding: '0 6px', transform: `scale(${hl70 ? 1.25 + 0.08 * Math.sin(t * 8) : 1})`, transformOrigin: 'left center'}}>ALL ICE MELTED</div>}
        {m === 100 && <div style={{...F, fontSize: 17, color: '#111', background: '#ffd23f', border: '3px solid #111', borderRadius: 8, padding: '0 6px', transform: `scale(${hyp ? 1.25 + 0.08 * Math.sin(t * 8) : 1})`, transformOrigin: 'left center'}}>HYPOTHETICAL</div>}
      </div>; })}
  </div>;
};
const RANKC = Object.keys(D.cs).filter((c) => D.cs[c].p);
const rankAt = (L: number) => RANKC.map((c) => ({c, v: lerpArr(D.cs[c].p, L)})).sort((a, b) => b.v - a.v);
const Ranking: React.FC<{t: number}> = ({t}) => {
  if (t < 1.0) return null; const L = levelAt(t); const o = clamp((t - 1.0) / 0.4) * (1 - clamp((t - D.marks.ask + 0.2) / 0.3)); if (L < 0.3 && t > HOOKEND) return null;
  const pos: Record<string, number> = {}; const N = 6;
  for (let j = 0; j < 6; j++) { const r = rankAt(levelAt(t - j * 0.08)); r.forEach((x, idx) => { pos[x.c] = (pos[x.c] || 0) + idx / 6; }); }
  const cur = rankAt(L); const RHh = 62;
  return <div style={{position: 'absolute', right: 22, top: 150, width: 380, opacity: o * clamp(L / 0.6), padding: '10px 12px 12px', ...box}}>
    <div style={{...F, fontSize: 27, color: '#111', lineHeight: 1}}>MOST PEOPLE DISPLACED</div>
    <div style={{position: 'relative', height: RHh * N, marginTop: 8, overflow: 'hidden'}}>
      {cur.slice(0, N + 2).map((x) => { const r = pos[x.c]; if (r > N - 0.05) return null; const top1 = cur[0].c === x.c;
        return <div key={x.c} style={{position: 'absolute', left: 0, right: 0, top: r * RHh, height: RHh - 6, opacity: clamp(N - 0.05 - r), display: 'flex', alignItems: 'center', gap: 9, padding: '0 8px', borderRadius: 10, background: top1 ? '#ffe680' : '#f2f4f7', border: '3px solid ' + (top1 ? '#111' : 'transparent')}}>
          <div style={{...F, fontSize: 24, width: 24, color: '#555', textAlign: 'right'}}>{Math.round(r) + 1}</div><FlagI c={x.c} w={48} h={32} />
          <div style={{...F, fontSize: 23, flex: 1, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{(D.cs[x.c].n || x.c).toUpperCase()}</div>
          <div style={{...F, fontSize: 25, color: '#e53935'}}>{x.v >= 1e8 ? `${Math.round(x.v / 1e6)}M` : `${(x.v / 1e6).toFixed(1)}M`}</div></div>; })}
    </div>
  </div>;
};
const StepCard: React.FC<{t: number}> = ({t}) => {
  const s = (D.steps as any[]).find((x) => t >= x[0] && t < x[0] + 2.0); if (!s) return null;
  const dt = t - s[0]; const u = back(dt / 0.35); const o = 1 - clamp((dt - 1.7) / 0.3);
  const sub = s[1] === 70 ? 'ALL THE ICE ON EARTH' : s[1] === 100 ? 'HYPOTHETICAL EXTREME' : `STEP ${s[2]} OF 7`;
  return <div style={{position: 'absolute', top: 330, width: '100%', display: 'flex', justifyContent: 'center', opacity: o}}>
    <div style={{transform: `scale(${u}) rotate(-3deg)`, textAlign: 'center'}}>
      <div style={{...F, fontSize: 190, lineHeight: 1, color: '#5fd0ff', ...stroke('#0b2a4a', 18)}}>+{s[1]} M</div>
      <div style={{...F, fontSize: 48, color: '#fff', ...stroke('#111', 9), marginTop: -6}}>{sub}</div></div></div>;
};
const CityChips: React.FC<{t: number}> = ({t}) => {
  const act = (D.cities as any[]).filter((c) => t >= c.t && t < c.t + 2.6).slice(-3);
  return <div style={{position: 'absolute', bottom: 40, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14}}>
    {act.map((c) => { const dt = t - c.t; const u = back(dt / 0.3); const o = 1 - clamp((dt - 2.3) / 0.3);
      return <div key={c.n} style={{...box, display: 'flex', alignItems: 'center', gap: 12, padding: '8px 18px', opacity: o, transform: `translateY(${(1 - u) * 60}px)`}}>
        <FlagI c={c.c} w={60} h={40} /><div><div style={{...F, fontSize: 36, color: '#111', lineHeight: 1}}>{c.n}</div>
          <div style={{...FR, fontSize: 19, color: '#1e63d6', lineHeight: 1.2}}>{c.e != null ? (c.e < 0 ? `${-c.e} m BELOW SEA LEVEL` : `≈ ${c.e} m above the sea`) : c.cn}</div></div>
        <div style={{...F, fontSize: 26, color: '#fff', background: '#e53935', border: '3px solid #111', borderRadius: 10, padding: '2px 10px', transform: 'rotate(-4deg)'}}>UNDERWATER</div></div>; })}
  </div>;
};
const Vanish: React.FC<{t: number}> = ({t}) => {
  const v = (D.vanish as any[]).find((x) => t >= x.t && t < x.t + 3.4); if (!v) return null;
  const dt = t - v.t; const u = back(dt / 0.35); const o = 1 - clamp((dt - 3.1) / 0.3); const surv = v.k === 'survive';
  const sink = surv ? 0.55 * clamp(dt / 1.6) : clamp((dt - 0.5) / 1.6); const R = 120;
  return <div style={{position: 'absolute', left: 215, top: 300, opacity: o}}>
    <div style={{...box, width: 470, padding: '14px 20px 18px', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{position: 'relative', width: 300, height: 240, margin: '0 auto', overflow: 'hidden', borderRadius: 18, background: 'linear-gradient(#bfe6ff,#e8f6ff)'}}>
        <div style={{position: 'absolute', left: 150 - R, top: 20 + sink * 220 + Math.sin(dt * 5) * 4, width: R * 2, height: R * 2, borderRadius: '50%', overflow: 'hidden', border: '6px solid #111'}}>
          <Img src={staticFile(`wflags/${v.c.toLowerCase()}.svg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          {[-1, 1].map((sg) => <div key={sg} style={{position: 'absolute', left: R + sg * 44 - 24, top: R - 40, width: 48, height: 64, borderRadius: '50%', background: '#fff', border: '5px solid #111'}}>
            <div style={{position: 'absolute', left: 13, top: 20, width: 16, height: 16, borderRadius: '50%', background: '#111'}} /></div>)}
          <div style={{position: 'absolute', left: R - 18, top: R + 40, width: 36, height: 44, borderRadius: '50%', background: '#3a0d0d', border: '5px solid #111'}} />
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 + (surv ? 20 : 30) * clamp(dt), background: 'linear-gradient(rgba(60,150,220,0.92),rgba(20,70,140,0.97))', borderTop: '5px solid #eaf6ff'}} />
        {Array.from({length: 7}).map((_, b) => { const q = ((dt * 0.8 + b / 7) % 1); return <div key={b} style={{position: 'absolute', left: 60 + hash(b) * 180, bottom: 20 + q * 200, width: 10 + hash(b + 3) * 12, height: 10 + hash(b + 3) * 12, borderRadius: '50%', border: '3px solid #fff', opacity: (1 - q) * clamp(dt - 0.5)}} />; })}
      </div>
      <div style={{...F, fontSize: v.n.length > 12 ? 40 : 50, color: '#111', lineHeight: 1.1, marginTop: 8}}>{v.n}</div>
      <div style={{...FR, fontSize: 22, color: '#1e63d6'}}>{v.sub}</div>
      <div style={{...F, fontSize: 34, color: '#fff', background: surv ? '#1e9a4a' : '#e53935', border: '4px solid #111', borderRadius: 12, display: 'inline-block', padding: '2px 16px', marginTop: 8, transform: `rotate(-4deg) scale(${back((dt - 0.9) / 0.3)})`}}>{surv ? 'ONLY ~3 M LEFT' : v.c === 'GM' ? 'ALMOST GONE' : 'ERASED FROM THE MAP'}</div>
    </div></div>;
};
const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = []; const M = D.marks;
  const card = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const u = back((t - t0) / 0.35); const o = 1 - clamp((t - t1 + 0.3) / 0.3); out.push(<React.Fragment key={key}>{el(u, o)}</React.Fragment>); };
  card('title', 0, M.hookRise + 6.0, (u, o) => <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 86, color: '#fff', ...stroke('#111', 13), lineHeight: 1}}>WHAT IF SEA LEVELS ROSE</div>
    <div style={{...F, fontSize: 150, color: '#5fd0ff', ...stroke('#0b2a4a', 17), lineHeight: 1.05}}>100 METERS?</div></div>);
  card('rw', M.rewind, M.rewind + 1.4, (u, o) => <AbsoluteFill style={{opacity: o}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg,rgba(255,255,255,0.06) 0 2px,rgba(0,0,0,0) 2px 6px)'}} />
    <div style={{position: 'absolute', top: 380, width: '100%', textAlign: 'center', ...F, fontSize: 120, color: '#fff', ...stroke('#111', 14), transform: `scale(${u})`}}>◀◀ REWIND</div></AbsoluteFill>);
  const fg = flagOn('ghost', t); if (fg) card('gh', fg[1], fg[2] + 0.3, (u, o) => <div style={{position: 'absolute', bottom: 46, width: '100%', display: 'flex', justifyContent: 'center', opacity: o}}>
    <div style={{...box, padding: '8px 22px', display: 'flex', alignItems: 'center', gap: 14, transform: `scale(${u})`}}>
      <svg width="90" height="14"><line x1="2" y1="7" x2="88" y2="7" stroke="#1e63d6" strokeWidth="5" strokeDasharray="12 8" /></svg>
      <div style={{...F, fontSize: 34, color: '#111'}}>= TODAY'S COASTLINE</div></div></div>);
  const nm = flagOn('newmap', t); if (nm) card('nm', nm[1], nm[2] + 0.4, (u, o) => <div style={{position: 'absolute', bottom: 50, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 96, color: '#ffd23f', ...stroke('#111', 12)}}>THE NEW WORLD MAP</div></div>);
  card('ask', M.ask - 0.1, TEND + 1, (u) => <AbsoluteFill>
    <AbsoluteFill style={{background: 'rgba(8,25,50,0.45)'}} />
    <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 118, color: '#fff', ...stroke('#111', 14), lineHeight: 1}}>WHICH CITY WOULD</div>
      <div style={{...F, fontSize: 140, color: '#5fd0ff', ...stroke('#0b2a4a', 16), lineHeight: 1.05}}>YOU SAVE FIRST?</div>
      <div style={{...F, fontSize: 54, color: '#ffd23f', ...stroke('#111', 8), marginTop: 10}}>COMMENT BELOW!</div></div></AbsoluteFill>);
  return <AbsoluteFill>{out}</AbsoluteFill>;
};
const Source: React.FC<{t: number}> = ({t}) => t > HOOKEND && t < D.marks.ask ? <div style={{position: 'absolute', left: 22, bottom: 12, ...FR, fontSize: 15, color: 'rgba(255,255,255,0.8)', textShadow: '0 1px 3px #000'}}>Elevation: NOAA ETOPO1 · Population: NASA SEDAC GPW v4 · No sea walls · Estimates</div> : null;

export const Sea: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#174a85'}}><MapCanvas t={t} /><Gauge t={t} /><TopBar t={t} /><Ranking t={t} /><Vanish t={t} /><CityChips t={t} /><StepCard t={t} /><Cards t={t} /><Source t={t} /></AbsoluteFill>); };
export const seaFrames = (fps: number) => Math.round(D.dur * fps);
