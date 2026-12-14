// Atlas of War SHORT: How Many Countries Fit in the ATLANTIC OCEAN? (vertical, equal-area Equal Earth map)
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES} from './PolyWorld';
import {CODE as CODE_AR} from './HexWorld';
import {COUNTRIES, MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/atlsh.json';
import LANDJ from './hw/atlsh_land.json';

const fh = delayRender('fit-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));

const D: any = DJ;
const W = 1080, H = 1920;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
// per-country easing families so no two countries move the same way
const EASES = [(u: number) => eOut(u), (u: number) => back(u), (u: number) => ease(u), (u: number) => 1 - Math.pow(1 - u, 5), (u: number) => Math.sin((u * Math.PI) / 2)];

// ---------- geometry ----------
const HX: number[][] = (D.hex as number[][]).map(([x, y]) => [x / 4, y / 4]);
const NH = HX.length; const HR = D.hr / 4;
const hexPath = (p: Path2D, x: number, y: number, r: number) => { for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k; const px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (k === 0) p.moveTo(px, py); else p.lineTo(px, py); } p.closePath(); };
let GRID: Path2D | null = null;
const grid = () => { if (!GRID && typeof Path2D !== 'undefined') { GRID = new Path2D(); for (const [x, y] of HX) hexPath(GRID, x, y, HR * 0.985); } return GRID!; };
const SUFX = new Float64Array(NH + 1), SUFY = new Float64Array(NH + 1);
for (let i = NH - 1; i >= 0; i--) { SUFX[i] = SUFX[i + 1] + HX[i][0]; SUFY[i] = SUFY[i + 1] + HX[i][1]; }
let INDIA: Path2D | null = null;
let LAND: {path: Path2D; b4: number[]}[] | null = null;
const land = () => { if (!LAND) LAND = (LANDJ as any[]).map((p) => ({path: new Path2D(p.d), b4: p.b.map((v: number) => v * 4)})); return LAND; };
const india = () => { if (!INDIA && typeof Path2D !== 'undefined') { INDIA = new Path2D(D.hostD); } return INDIA!; };

type Ev = any;
const EV: Ev[] = D.ev;
EV.forEach((e: Ev, idx: number) => {
  e.idx = idx; e.h = hash(idx + 7);
  if (e.fit) { e.i0 = Math.ceil(e.s0 - 0.5); e.i1 = Math.max(e.i0, Math.ceil(e.s1 - 0.5)); e.frac = (e.s1 - e.s0); }
  e.bcx = (e.b[0] + e.b[2]) / 2; e.bcy = (e.b[1] + e.b[3]) / 2;
  e.flyT = 0.45 + 0.4 * hash(idx * 3 + 1);            // shape travel time
  e.hexT = 0.28 + 0.3 * hash(idx * 5 + 2);            // each hex flight time
  e.arc = (hash(idx * 11 + 3) - 0.5) * 2;              // arc direction/height
  e.ez = EASES[Math.floor(hash(idx * 13 + 4) * EASES.length)];
  e.spin = (hash(idx * 17 + 5) - 0.5) * 0.5;
});
const ROUNDS: any[] = D.rounds;
const roundAt = (t: number) => { let r = -1; for (const x of ROUNDS) if (t >= x.t) r = x.i; return r; };
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  return {cx: st.x, cy: st.y, s: st.s};
};
// state of the current round at time t
const roundState = (t: number) => {
  const r = roundAt(t); const evs = EV.filter((e) => e.r === r && t >= e.t);
  let filled = 0, cnt = 0, pct = 0; let cur: Ev | null = null; let nofit: Ev | null = null;
  for (const e of evs) {
    if (e.fit && t >= e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); filled = Math.max(filled, e.i0 + Math.floor((e.i1 - e.i0) * u)); cnt = e.cnt; pct = e.pct; }
    if (!e.fit && t >= e.nofit && t < e.t1 + 0.4) nofit = e;
    cur = e;
  }
  if (cnt) { const last = evs.filter((e) => e.fit && t >= e.tp).pop(); if (last) { const u = clamp((t - last.tp) / Math.max(0.05, last.te - last.tp)); const prevPct = last.pct - (last.a / D.inA) * 100; pct = prevPct + (last.pct - prevPct) * u; } }
  return {r, evs, filled, cnt, pct, cur, nofit};
};

const piecesPath = (e: Ev) => { if (!e._p && typeof Path2D !== 'undefined' && e.pd) { e._p = new Path2D(e.pd); } if (!e._p && typeof Path2D !== 'undefined') { e._p = new Path2D(); for (const i of e.pcs) { const p = PIECES[i]; if (p && p.path) e._p.addPath(p.path); } } return e._p as Path2D; };
const ownPath = (e: Ev, n: number) => { // path of the first n owned hexes (cached when complete)
  if (n >= e.i1 - e.i0 && e._own) return e._own as Path2D;
  const p = new Path2D(); for (let i = e.i0; i < e.i0 + n; i++) hexPath(p, HX[i][0], HX[i][1], HR * 1.04);
  if (n >= e.i1 - e.i0) e._own = p; return p;
};
const ownBox = (e: Ev) => { if (!e._bx) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = e.i0; i < e.i1; i++) { x0 = Math.min(x0, HX[i][0]); y0 = Math.min(y0, HX[i][1]); x1 = Math.max(x1, HX[i][0]); y1 = Math.max(y1, HX[i][1]); } e._bx = [x0 - HR, y0 - HR, x1 + HR, y1 + HR]; } return e._bx; };

// where the staged shape is at time t (world units) and its scale
const shapeAt = (e: Ev, t: number) => {
  const u = clamp((t - e.t) / e.flyT); const k = e.ez(u);
  const tx = e.sx, ty = e.sy; const ts = e.f * e.zoom;
  const x0 = e.ox ?? e.bcx, y0 = e.oy ?? e.bcy; const x = x0 + (tx - x0) * k, y = y0 + (ty - y0) * k;
  const lift = Math.sin(Math.PI * clamp(u)) * e.arc * 60;
  const s = Math.exp(Math.log(Math.max(0.05, 1)) + (Math.log(ts) - Math.log(Math.max(0.05, 1))) * eOut(u));
  return {x: x + lift * 0.3, y: y - Math.abs(lift), s, u};
};

const drawWorld = (ctx: CanvasRenderingContext2D, t: number) => {
  const cam = camAt(t); const s = cam.s; const S4 = s * 4;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fbcdc'); g.addColorStop(1, '#7aaed3'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ox = W / 2 - cam.cx * s, oy = H / 2 - cam.cy * s;
  ctx.setTransform(S4, 0, 0, S4, ox, oy);
  const vx0 = cam.cx - W / 2 / s, vx1 = cam.cx + W / 2 / s, vy0 = cam.cy - H / 2 / s, vy1 = cam.cy + H / 2 / s;
  // land
  for (const p of land()) {
    const b = p.b4; if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    ctx.fillStyle = '#f3ead2'; ctx.fill(p.path); ctx.lineWidth = 1.2 / S4; ctx.strokeStyle = '#c4b590'; ctx.stroke(p.path);
  }
  const st = roundState(t);
  const IP = india();
  // India: flag during title, then green with hex grid
  const greenU = clamp((t - D.greenT) / 1.2);
  ctx.save(); ctx.clip(IP);
  const ib = D.ib.map((v: number) => v);
  { const gi = ctx.createLinearGradient(ib[0], ib[1], ib[2], ib[3]); gi.addColorStop(0, '#2f9bf0'); gi.addColorStop(1, '#1559c4'); ctx.fillStyle = gi; ctx.fillRect(ib[0] - 5, ib[1] - 5, ib[2] - ib[0] + 10, ib[3] - ib[1] + 10);
    const sh = 0.5 + 0.5 * Math.sin(t * 2.2); ctx.fillStyle = `rgba(255,255,255,${0.05 + 0.04 * sh})`; for (let k = 0; k < 7; k++) { const yy = ib[1] + ((k * 137 + t * 9) % (ib[3] - ib[1])); ctx.fillRect(ib[0], yy, ib[2] - ib[0], 1.2); } }
  if (greenU > 0) {
    ctx.save(); const R = greenU * (ib[2] - ib[0]) * 1.6; ctx.beginPath(); ctx.arc(ib[0], (ib[1] + ib[3]) / 2, R, 0, Math.PI * 2); ctx.clip();
    ctx.lineWidth = 1.1 / S4; ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.stroke(grid());
    ctx.restore();
  }
  // packed flags of this round
  const hlast = ROUNDS.find((x) => x.i === st.r);
  const resetU = hlast ? clamp((t - hlast.t) / 0.5) : 1;
  for (const e of st.evs) {
    if (!e.fit || t < e.tp) continue;
    const n = e.i1 - e.i0; const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); const vis = Math.floor(n * u);
    const fl = flagK(e.k);
    if (n > 0 && vis > 0) {
      const bx = ownBox(e); ctx.save(); ctx.clip(ownPath(e, vis)); ctx.fillStyle = MAINCOL[e.k] || '#888'; ctx.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
      if (fl) drawCover(ctx, fl, bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
      ctx.restore();
    } else if (n === 0 && t >= e.te - 0.05) {
      // smaller than one hex: mini hex
      const j = Math.min(NH - 1, Math.max(0, Math.floor(e.s0))); const rr = HR * Math.max(0.3, Math.sqrt(Math.min(1, e.frac))) * back(clamp((t - e.te + 0.05) / 0.3));
      const p = new Path2D(); const jx = (hash(e.idx) - 0.5) * HR * 0.8, jy = (hash(e.idx + 99) - 0.5) * HR * 0.8; hexPath(p, HX[j][0] + jx, HX[j][1] + jy, rr);
      ctx.save(); ctx.clip(p); if (fl) drawCover(ctx, fl, HX[j][0] + jx - rr, HX[j][1] + jy - rr, rr * 2, rr * 2); ctx.restore();
      ctx.lineWidth = 0.6 / S4; ctx.strokeStyle = '#222'; ctx.stroke(p);
    }
  }
  // hex texture over flags
  ctx.lineWidth = 0.9 / S4; ctx.strokeStyle = 'rgba(0,0,0,0.22)'; if (st.filled > 0 || greenU > 0) ctx.stroke(grid());
  ctx.restore();
  ctx.lineWidth = 6 / S4; ctx.strokeStyle = '#ffffff'; ctx.stroke(IP); ctx.lineWidth = 2.6 / S4; ctx.strokeStyle = '#0d3f86'; ctx.stroke(IP);
  void resetU;

  // flying hexes (each country with its own flight time + arc)
  for (const e of st.evs) {
    if (!e.fit || t < e.tp - 0.6 || t > e.te + 0.6) continue;
    const n = Math.max(1, e.i1 - e.i0); const sh = shapeAt(e, e.tp);
    const col = MAINCOL[e.k] || '#999';
    for (let q = 0; q < n; q++) {
      const tj = e.tp + (e.te - e.tp) * (q / n); const u = (t - (tj - e.hexT)) / e.hexT; if (u <= 0 || u >= 1) continue;
      const i = Math.min(NH - 1, e.i0 + q);
      const hq = hash(e.idx * 1000 + q); const sx0 = sh.x + (hq - 0.5) * (e.b[2] - e.b[0]) * sh.s * 0.8, sy0 = sh.y + (hash(q * 7 + e.idx) - 0.5) * (e.b[3] - e.b[1]) * sh.s * 0.8;
      const k = e.ez(u); const x = sx0 + (HX[i][0] - sx0) * k, y = sy0 + (HX[i][1] - sy0) * k - Math.sin(Math.PI * u) * (8 + 14 * Math.abs(e.arc));
      const p = new Path2D(); hexPath(p, x, y, HR * (0.7 + 0.3 * u)); ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = 0.5 / S4; ctx.strokeStyle = '#0006'; ctx.stroke(p);
    }
  }
  // staged country shapes
  for (const e of st.evs) {
    const end = e.fit ? e.te : e.t1 + 0.6; if (t > end) continue;
    const sh = shapeAt(e, t);
    let a = 1; let sc = sh.s;
    if (e.fit && t > e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); a = 1 - u; sc *= 1 - 0.25 * u; }
    let ox2 = 0, oy2 = 0;
    if (!e.fit && t > e.t1) { const u = clamp((t - e.t1) / 0.6); ox2 = -u * u * 3000; a = 1 - u; }
    if (!e.fit && t > e.nofit && t < e.t1) { ox2 += Math.sin(t * 60) * 3 * (1 - clamp((t - e.nofit) / 0.6)); }
    const bob = Math.sin(t * 3 + e.idx) * 2 * (1 - clamp((t - e.t) / 2));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(sh.x + ox2, sh.y + oy2 + bob); ctx.rotate(e.spin * (1 - sh.u)); ctx.scale(sc, sc); ctx.translate(-e.bcx, -e.bcy);
    const P = (e.pcs.length || e.pd) ? piecesPath(e) : (() => { const q = new Path2D(); hexPath(q, e.bcx, e.bcy, (e.b[2] - e.b[0]) / 2); return q; })(); const fl = flagK(e.k);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = MAINCOL[e.k] || '#999'; ctx.fill(P); ctx.restore();
    ctx.save(); ctx.clip(P); if (fl) drawCover(ctx, fl, e.b[0], e.b[1], e.b[2] - e.b[0], e.b[3] - e.b[1]);
    if (!e.fit && t > e.nofit) { ctx.fillStyle = `rgba(230,30,30,${0.25 + 0.15 * Math.sin(t * 10)})`; ctx.fillRect(e.b[0], e.b[1], e.b[2] - e.b[0], e.b[3] - e.b[1]); }
    ctx.restore();
    ctx.lineWidth = 2.2 / (S4 * sc); ctx.strokeStyle = '#fff'; ctx.stroke(P); ctx.lineWidth = 1 / (S4 * sc); ctx.strokeStyle = '#111'; ctx.stroke(P);
    ctx.restore();
  }
  // India's face (centroid of the free space)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (greenU > 0.6) {
    const F = Math.min(NH - 1, st.filled); const free = NH - F; const cx = SUFX[F] / free, cy = SUFY[F] / free;
    const X = cx * S4 + ox, Y = cy * S4 + oy;
    const e = clamp(Math.sqrt(free) * HR * S4 * 0.13, 10, 46) * clamp((greenU - 0.6) / 0.4);
    drawFace(ctx, X, Y, e, t, st);
  }
  // zoom labels for tiny countries
  for (const e of st.evs) { if (e.zoom <= 1 || t > (e.fit ? e.tp : e.t1)) continue; const sh = shapeAt(e, t); if (sh.u < 0.9) continue;
    const X = sh.x * S4 + ox, Y = (sh.y + (e.b[3] - e.b[1]) * sh.s * 0.5) * S4 + oy + 22;
    ctx.font = '26px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText(`ZOOM ×${e.zoom}`, X, Y); ctx.fillStyle = '#ffd23f'; ctx.fillText(`ZOOM ×${e.zoom}`, X, Y); }
};
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, st: any) => {
  const pct = st.pct; const scared = !!st.nofit; const worry = clamp((pct - 55) / 35);
  const blink = (t % 4.1) < 0.12 ? 0.15 : 1; const gap = e * 1.15;
  const look = st.cur ? -1 : 0;
  // blush
  ctx.fillStyle = 'rgba(255,110,140,0.45)'; for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sgn * gap * 1.25, y + e * 0.95, e * 0.45, e * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }
  for (const sgn of [-1, 1]) {
    const ex = x + sgn * gap / 2 * 1.6, ey = y; const ry = e * (scared ? 1.0 : 0.85) * blink;
    ctx.beginPath(); ctx.ellipse(ex, ey, e * 0.62, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(2, e * 0.13); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = e * (scared ? 0.22 : 0.34); ctx.beginPath(); ctx.arc(ex + look * e * 0.18, ey + e * 0.08, pr, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + look * e * 0.18 - pr * 0.35, ey + e * 0.08 - pr * 0.4, pr * 0.32, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    if (worry > 0.05 || scared) { ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, e * 0.16); ctx.strokeStyle = '#111'; const w = scared ? 1 : worry; ctx.beginPath(); ctx.moveTo(ex - sgn * e * 0.55, ey - e * (0.95 + 0.1 * w)); ctx.lineTo(ex + sgn * e * 0.35, ey - e * (0.95 + 0.35 * w)); ctx.stroke(); }
  }
  // mouth
  ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, e * 0.14);
  if (scared) { ctx.beginPath(); ctx.ellipse(x, y + e * 1.35, e * 0.28, e * 0.36, 0, 0, Math.PI * 2); ctx.fillStyle = '#5a1010'; ctx.fill(); ctx.stroke(); }
  else if (worry > 0.4) { ctx.beginPath(); ctx.moveTo(x - e * 0.4, y + e * 1.35); for (let k = 0; k <= 4; k++) ctx.lineTo(x - e * 0.4 + k * e * 0.2, y + e * 1.35 + (k % 2 ? -1 : 1) * e * 0.08); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(x, y + e * 1.05, e * 0.35, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  // sweat
  if (worry > 0.55 || scared) { const k = (t * 1.3) % 1; const sx = x + gap * 1.5, sy = y - e * 0.6 + k * e * 1.2; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(sx, sy - e * 0.35); ctx.quadraticCurveTo(sx + e * 0.22, sy, sx, sy + e * 0.12); ctx.quadraticCurveTo(sx - e * 0.22, sy, sx, sy - e * 0.35); ctx.fillStyle = '#7fd3ff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawWorld(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD (vertical) ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const nf = (v: number) => Math.round(v).toLocaleString('en-US');
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < D.introEnd - 0.3 || t >= D.endT) return null;
  const st = roundState(t);
  const o = clamp((t - D.introEnd + 0.3) / 0.4);
  const pct = Math.max(0, st.nofit ? st.nofit.pct : st.pct); const full = pct >= 99.99;
  const barCol = st.nofit ? '#e53935' : pct > 90 ? '#ff9800' : '#43c943';
  const cur = st.cur; const curU = cur ? back(clamp((t - cur.t) / 0.35)) : 0;
  const queue = EV.filter((e) => e.t > t).slice(0, 4);
  const pulse = st.cur && st.cur.fit && t >= st.cur.tp && t < st.cur.tp + 0.25 ? 1 + 0.12 * Math.sin(((t - st.cur.tp) / 0.25) * Math.PI) : 1;
  const left = st.nofit ? st.nofit.left : D.inA * (1 - Math.min(100, pct) / 100);
  const pctTxt = pct >= 99.99 ? (Math.floor(pct * 1e6) / 1e6).toFixed(6) : pct < 10 ? pct.toFixed(2) : pct.toFixed(1);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: 70, right: 70, top: 128, padding: '12px 22px 14px', borderRadius: 18, background: '#fff', border: '5px solid #111', boxShadow: '0 7px 0 #111'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div><span style={{...F, fontSize: 24, color: '#fff', background: '#1e63d6', padding: '2px 10px', borderRadius: 8}}>BIGGEST FIRST</span>
            <div style={{...F, fontSize: 36, color: '#111', whiteSpace: 'nowrap', marginTop: 4}}>INSIDE THE ATLANTIC</div></div>
          <div style={{...F, fontSize: 92, lineHeight: 0.9, color: '#111', transform: `scale(${pulse})`}}>{st.cnt}</div>
        </div>
        <div style={{position: 'relative', height: 44, marginTop: 8, borderRadius: 11, background: '#e9e9e9', border: '4px solid #111', overflow: 'hidden'}}>
          <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: barCol}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 31, lineHeight: '37px', color: '#111'}}>{st.nofit ? `${pct.toFixed(1)} % · DOESN'T FIT!` : `${pctTxt} % FULL${full ? '!' : ''}`}</div>
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 23, color: '#555', marginTop: 6}}><span>{nf(left)} km² left</span><span>⬢ 1 HEX = 40,000 km²</span></div>
      </div>
      <div style={{position: 'absolute', left: 40, top: 1528, display: 'flex', alignItems: 'flex-start'}}>
        {cur && <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 18px', borderRadius: 14, background: cur.fit ? '#fff7d6' : '#ffe0e0', border: '5px solid #111', boxShadow: '0 6px 0 #111', transform: `scale(${curU})`, transformOrigin: 'left top'}}>
          <Img src={flagSrc(cur.c)} style={{width: 90, height: 60, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} />
          <div><div style={{...F, fontSize: cur.n.length > 12 ? 34 : 42, color: '#111', lineHeight: 1}}>{cur.n.toUpperCase()}</div>
            <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 24, color: '#444'}}>{cur.a < 10 ? cur.a.toFixed(2) : nf(cur.a)} km²</div></div>
          <div style={{...F, fontSize: 36, color: '#fff', background: cur.fit ? '#2fae3a' : '#e53935', borderRadius: 999, width: 54, height: 54, textAlign: 'center', lineHeight: '54px', border: '4px solid #111'}}>{cur.fit ? '✓' : '✗'}</div>
        </div>}
      </div>
      {queue.length > 0 && <div style={{position: 'absolute', right: 40, top: 1536, display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 12px', borderRadius: 14, background: '#fff', border: '5px solid #111', boxShadow: '0 6px 0 #111', alignItems: 'center'}}>
        <span style={{...F, fontSize: 20, color: '#777'}}>NEXT</span>
        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>{queue.slice(0, 3).map((e, i) => <Img key={e.idx} src={flagSrc(e.c)} style={{width: 60 - i * 8, height: 40 - i * 5, objectFit: 'cover', border: '2px solid #111', borderRadius: 4, opacity: 1 - i * 0.15}} />)}</div>
      </div>}
    </AbsoluteFill>
  );
};

// ---------- captions (voice) ----------
const Caps: React.FC<{t: number}> = ({t}) => {
  const c = (D.caps as any[]).find((x) => t >= x[0] && t < x[1]); if (!c) return null;
  if ((D.cards as any[]).some((k) => (k.k === 'final' || k.k === 'title') && t >= k.t0 && t < k.t1)) return null;
  const u = clamp((t - c[0]) / 0.12);
  return <div style={{position: 'absolute', top: 1385, left: 40, right: 40, textAlign: 'center', ...F, fontSize: 70, lineHeight: 1.05, color: '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 6px 0 #111', transform: `scale(${0.85 + 0.15 * u})`, opacity: u} as any}>{c[2]}</div>;
};

// ---------- cards ----------
const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  for (const c of D.cards as any[]) {
    if (t < c.t0 || t >= c.t1) continue;
    const u = c.t0 === 0 ? 1 : back(clamp((t - c.t0) / 0.35)); const o = 1 - clamp((t - c.t1 + 0.3) / 0.3);
    const key = c.k + c.t0;
    if (c.k === 'title') { const u2 = c.t0 === 0 ? 1 : back(clamp((t - 0.2) / 0.35)); const wob = 1 + 0.03 * Math.sin(t * 7);
      out.push(<AbsoluteFill key={key} style={{opacity: o}}><div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', lineHeight: 1.02}}>
      <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 13), transform: `scale(${u})`}}>HOW MANY</div>
      <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 13), transform: `scale(${u})`}}>COUNTRIES FIT IN</div>
      <div style={{...F, fontSize: 112, color: '#ffd23f', ...stroke('#111', 14), transform: `scale(${u2 * wob})`}}>THE ATLANTIC?</div></div></AbsoluteFill>); }
    if (c.k === 'stats') out.push(<AbsoluteFill key={key} style={{opacity: o}}><div style={{position: 'absolute', top: 150, left: '50%', transform: `translateX(-50%) scale(${u})`, padding: '18px 34px', borderRadius: 22, background: '#fff', border: '6px solid #111', boxShadow: '0 8px 0 #111', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{...F, fontSize: 48, color: '#1e63d6'}}>🌊 ATLANTIC OCEAN</div>
      <div style={{...F, fontSize: 84, color: '#111', lineHeight: 1}}>{nf(D.inA)} km²</div>
      <div style={{...F, fontSize: 32, color: '#2f8f2f', marginTop: 4}}>1 HEX = 40,000 km² · {nf(D.nh)} HEXAGONS</div></div></AbsoluteFill>);
    if (c.k === 'nofit') { const dk = clamp((t - c.t0) / 0.3) * o; out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.35 * dk})`}} /><div style={{position: 'absolute', top: 1000, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '16px 34px 20px', borderRadius: 22, background: '#fff', border: '6px solid #111', boxShadow: '0 9px 0 #111', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}><Img src={flagSrc(c.c)} style={{width: 96, height: 64, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} /><div style={{...F, fontSize: 58, color: '#e53935', lineHeight: 1}}>{c.a}</div></div>
      <div style={{...F, fontSize: 40, color: '#111', marginTop: 8}}>{c.b}</div>{c.lf && <div style={{...F, fontSize: 32, color: '#2f8f2f'}}>{c.lf}</div>}</div></AbsoluteFill>); }
    if (c.k === 'answer') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.42 * o})`}} /><div style={{position: 'absolute', top: 520, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '22px 46px 28px', borderRadius: 26, background: '#fff', border: '7px solid #111', boxShadow: '0 10px 0 #111', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{...F, fontSize: 48, color: '#1e63d6'}}>THE ANSWER</div>
      <div style={{...F, fontSize: 150, color: '#2fae3a', lineHeight: 1, ...stroke('#111', 7)}}>{c.n}</div>
      <div style={{...F, fontSize: 74, color: '#111', lineHeight: 1}}>COUNTRIES FIT</div>
      <div style={{...F, fontSize: 40, color: '#111', marginTop: 6}}>IN THE ATLANTIC 🌊</div>
      <div style={{...F, fontSize: 46, color: '#fff', background: '#e53935', borderRadius: 14, padding: '4px 18px', marginTop: 12, border: '4px solid #111', transform: `scale(${back(clamp((t - c.t0 - 0.9) / 0.35))})`}}>ONLY 1 km² LEFT!</div></div></AbsoluteFill>);
    if (c.k === 'all') { const g = eOut(clamp((t - c.t0 - 0.35) / 1.4)); out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.42 * o})`}} /><div style={{position: 'absolute', top: 560, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, width: 900, padding: '22px 34px 26px', borderRadius: 26, background: '#fff', border: '7px solid #111', boxShadow: '0 10px 0 #111', textAlign: 'center'}}>
      <div style={{...F, fontSize: 60, color: '#111'}}>ALL 195 COUNTRIES</div>
      <div style={{...F, fontSize: 30, color: '#555'}}>{nf(D.allA)} km²</div>
      <div style={{position: 'relative', height: 64, margin: '14px 0 6px', borderRadius: 14, background: '#e9e9e9', border: '4px solid #111', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(1, (g * D.allA) / D.inA) * (100 / 1.64)}%`, background: '#2f8fe8'}} />
        <div style={{position: 'absolute', left: `${100 / 1.64}%`, top: 0, bottom: 0, width: `${Math.max(0, (g * D.allA) / D.inA - 1) * (100 / 1.64)}%`, background: '#e53935'}} />
        <div style={{position: 'absolute', left: `${100 / 1.64}%`, top: -4, bottom: -4, width: 5, background: '#111'}} />
        <div style={{position: 'absolute', inset: 0, ...F, fontSize: 40, lineHeight: '58px', color: '#111'}}>{Math.round(g * 164)}%</div></div>
      <div style={{...F, fontSize: 70, color: '#e53935', lineHeight: 1.05}}>= 1.64 ATLANTICS</div></div></AbsoluteFill>); }
    if (c.k === 'final') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.5 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: 560, width: '100%', textAlign: 'center', transform: `scale(${u})`, lineHeight: 1.05}}>
      <div style={{...F, fontSize: 100, color: '#fff', ...stroke('#111', 13)}}>HOW MANY FIT</div>
      <div style={{...F, fontSize: 112, color: '#ffd23f', ...stroke('#111', 14)}}>SMALLEST FIRST?</div>
      <div style={{...F, fontSize: 60, color: '#fff', ...stroke('#111', 8), marginTop: 18}}>👇 COMMENT! 👇</div></div></AbsoluteFill>);
  }
  for (const c of D.call as any[]) {
    if (t < c.t0 || t >= c.t1) continue; const u = back(clamp((t - c.t0) / 0.3)); const o = 1 - clamp((t - c.t1 + 0.3) / 0.3);
    const bg = c.col === 'g' ? '#7be07b' : c.col === 'o' ? '#ffb74d' : '#ffd23f';
    out.push(<div key={'c' + c.t0} style={{position: 'absolute', top: 410, left: '50%', opacity: o, transform: `translateX(-50%) rotate(-1.5deg) scale(${u})`, padding: '10px 26px', borderRadius: 16, background: bg, border: '5px solid #111', boxShadow: '0 7px 0 #111', ...F, fontSize: 48, color: '#111', whiteSpace: 'nowrap'}}>{c.txt}</div>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const AtlFit: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#7aaed3'}}><MapCanvas t={t} /><Hud t={t} /><Cards t={t} /><Caps t={t} /></AbsoluteFill>); };
export const atlFitFrames = (fps: number) => Math.round(D.dur * fps);
