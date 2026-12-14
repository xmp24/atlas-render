// How many people could ACTUALLY fit in each country? (full = 500 people / km2) — multi-country PopFit variant with overflow spill.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES} from './PolyWorld';
import {CODE as CODE_AR, MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/cap_cur.json';

const fh = delayRender('cap-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));

const D: any = DJ;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const EASES = [(u: number) => eOut(u), (u: number) => back(u), (u: number) => ease(u), (u: number) => 1 - Math.pow(1 - u, 5), (u: number) => Math.sin((u * Math.PI) / 2)];
const nf = (v: number) => Math.round(v).toLocaleString('en-US');
const big = (v: number) => (v >= 1e9 ? (v / 1e9).toFixed(2).replace(/\.?0+$/, '') + ' BILLION' : v >= 1e6 ? (v / 1e6 >= 100 ? Math.round(v / 1e6) : (v / 1e6).toFixed(1).replace(/\.0$/, '')) + ' MILLION' : nf(v));

// ---------- person icon ----------
const BODY = [[-0.3, 0.44], [-0.3, 0.15], [-0.24, 0.04], [-0.12, -0.02], [0.12, -0.02], [0.24, 0.04], [0.3, 0.15], [0.3, 0.44]];
const person = (p: Path2D, x: number, y: number, r: number) => {
  r = Math.max(r, 0.0005);
  p.moveTo(x + 0.19 * r, y - 0.25 * r); p.arc(x, y - 0.25 * r, 0.19 * r, 0, Math.PI * 2); p.closePath();
  BODY.forEach(([a, b], i) => { if (i === 0) p.moveTo(x + a * r, y + b * r); else p.lineTo(x + a * r, y + b * r); }); p.closePath();
};
const CROWD: number[][] = (() => { const R = 45; const pts: number[][] = []; for (let r = -R; r <= R; r++) for (let c = -R; c <= R; c++) pts.push([c + (r % 2 ? 0.5 : 0), r * 1.18]); pts.sort((a, b) => a[0] * a[0] + a[1] * a[1] - (b[0] * b[0] + b[1] * b[1]) || a[1] - b[1] || a[0] - b[0]); return pts.slice(0, 3000); })();

// ---------- segments ----------
const SEGS: any[] = D.segs;
SEGS.forEach((s: any, i: number) => {
  s.i = i; const IC = s.icons; s.SUFX = new Float64Array(s.ni + 1); s.SUFY = new Float64Array(s.ni + 1);
  for (let q = s.ni - 1; q >= 0; q--) { s.SUFX[q] = s.SUFX[q + 1] + IC[q][0]; s.SUFY[q] = s.SUFY[q + 1] + IC[q][1]; }
  s.over = s.pop > s.cap; s.cx = (s.hb[0] + s.hb[2]) / 2; s.cy = (s.hb[1] + s.hb[3]) / 2;
});
const hostPath = (s: any) => { if (!s._hp && typeof Path2D !== 'undefined') { s._hp = new Path2D(); (s.pcs as number[]).forEach((i) => { const p = PIECES[i]; if (p && p.path) s._hp.addPath(p.path); }); } return s._hp as Path2D; };
const gridPath = (s: any) => { if (!s._g) { s._g = new Path2D(); for (const [x, y] of s.icons) person(s._g, x, y, s.sp); } return s._g as Path2D; };
const EV: any[] = D.ev;
EV.forEach((e: any, idx: number) => {
  e.idx = idx;
  if (e.fit && !e.spill) { e.i0 = Math.ceil(e.s0 - 0.5); e.i1 = Math.max(e.i0, Math.ceil(e.s1 - 0.5)); e.frac = e.s1 - e.s0; }
  e.flyT = 0.4 + 0.3 * hash(idx * 3 + 1); e.icT = 0.3 + 0.25 * hash(idx * 5 + 2); e.arc = (hash(idx * 11 + 3) - 0.5) * 2;
  e.ez = EASES[Math.floor(hash(idx * 13 + 4) * EASES.length)]; e.from = hash(idx * 7 + 9) < 0.5 ? -1 : 1;
  if (e.parts) { const tot = e.parts.reduce((a: number, p: number[]) => a + (p[2] - p[1]), 0) || 1; let acc = 0; e.cum = e.parts.map((p: number[]) => { acc += (p[2] - p[1]) / tot; return acc; }); }
});
const segAt = (t: number) => { let r = -1; for (const s of SEGS) if (t >= s.t0) r = s.i; return r; };
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  return st;
};
const segState = (t: number) => {
  const si = segAt(t); const s = SEGS[si]; if (!s) return null;
  const evs = EV.filter((e) => e.seg === si && t >= e.t);
  let filled = 0, cnt = 0, people = 0, spillU = 0; let cur: any = null; let nofit: any = null;
  for (const e of evs) {
    if (e.spill) { spillU = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); continue; }
    if (e.fit && t >= e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); filled = Math.max(filled, e.i0 + Math.floor((e.i1 - e.i0) * u)); if (!e.self) cnt = e.cnt; people = e.p0 + (e.p1 - e.p0) * u; }
    if (!e.fit && t >= e.nofit && t < e.t1 + 0.4) nofit = e;
    if (!e.self) cur = e;
  }
  if (s.over) people = s.cap + (s.pop - s.cap) * spillU;
  return {s, si, evs, filled, cnt, people, pct: (people / s.cap) * 100, cur, nofit, spillU};
};
// ---------- per-event caches ----------
const partRange = (e: any, p: number[], vis: number) => [Math.max(e.i0, Math.ceil(p[1] - 0.5)), Math.min(Math.ceil(p[2] - 0.5), e.i0 + vis)];
const packPaths = (e: any, IC: number[][], sp: number, vis: number, cells: boolean) => {
  const full = vis >= e.i1 - e.i0; const key = cells ? '_pc' : '_pp';
  if (full && e[key]) return e[key];
  const out = e.parts.map((p: number[]) => { const [a, b] = partRange(e, p, vis); if (b <= a) return null; const P = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = a; i < b; i++) { const [x, y] = IC[i]; if (cells) P.rect(x - sp * 0.52, y - sp * 0.62, sp * 1.04, sp * 1.24); else person(P, x, y, sp * 1.02); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return {k: p[0], P, bx: [x0 - sp, y0 - sp, x1 + sp, y1 + sp]}; });
  if (full) e[key] = out; return out;
};
const crowdPos = (e: any, q: number, cx: number, cy: number, sp: number) => { const o = CROWD[Math.min(q, CROWD.length - 1)]; return [cx + o[0] * sp * e.sc, cy + o[1] * sp * e.sc]; };
const partOfQ = (e: any, q: number) => { const f = (q + 0.5) / Math.max(1, e.shown); for (let j = 0; j < e.cum.length; j++) if (f <= e.cum[j]) return j; return e.cum.length - 1; };
const crowdPaths = (e: any, sp: number, upTo: number) => {
  const full = upTo >= e.shown; if (full && e._cp) return e._cp;
  const r = sp * e.sc * (e.nI < 1 ? Math.max(0.35, Math.sqrt(e.nI)) : 1);
  const ps: Path2D[] = e.parts.map(() => new Path2D());
  for (let q = 0; q < upTo; q++) { const [x, y] = crowdPos(e, q, 0, 0, sp); person(ps[partOfQ(e, q)], x, y, r); }
  const out = ps.map((P, j) => ({k: e.parts[j][0], P})); if (full) e._cp = out; return out;
};
const stageAt = (e: any, t: number) => {
  const u = clamp((t - e.t) / e.flyT); const k = e.ez(u);
  let x = e.sx, y = e.sy + e.from * (e.rad * 2 + 300 * 0) * 0; const dy = e.from * (e.rad * 3 + 40); y = e.sy + dy * (1 - k);
  if (!e.fit && t > e.t1) { const v = clamp((t - e.t1) / 0.6); x -= v * v * (e.rad * 8 + 200); }
  if (!e.fit && t > e.nofit && t < e.t1) x += Math.sin(t * 55) * e.rad * 0.06 * (1 - clamp((t - e.nofit) / 0.7));
  return {x, y};
};
const coverK = (ctx: CanvasRenderingContext2D, k: number, b: number[], fallback = '#888') => { const fl = flagK(k); if (fl) drawCover(ctx, fl, b[0], b[1], b[2] - b[0], b[3] - b[1]); else { ctx.fillStyle = MAINCOL[k] || fallback; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); } };

const drawWorld = (ctx: CanvasRenderingContext2D, t: number, W: number, H: number) => {
  const cam = camAt(t); const s = cam.s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb0e6'); g.addColorStop(1, '#3f93d4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
  const RR = Math.max(W, H) / s; const vx0 = cam.x - RR, vx1 = cam.x + RR, vy0 = cam.y - RR, vy1 = cam.y + RR;
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox.map((v: number) => v / 4); if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    if (b[2] - b[0] > 900 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    ctx.fillStyle = '#f3ead2'; ctx.fill(p.path); ctx.lineWidth = 1.1 / s; ctx.strokeStyle = '#c4b590'; ctx.stroke(p.path);
  }
  const st = segState(t);
  if (!st) { // intro: India + USA highlighted
    for (const [k, , , , pcs] of D.tease as any[]) { const pp = new Path2D(); for (const i of pcs) { const q = PIECES[i]; if (q && q.path) pp.addPath(q.path); }
      ctx.save(); ctx.clip(pp); const b = [1e9, 1e9, -1e9, -1e9]; for (const i of pcs) { const bb = PIECES[i].bbox.map((v: number) => v / 4); b[0] = Math.min(b[0], bb[0]); b[1] = Math.min(b[1], bb[1]); b[2] = Math.max(b[2], bb[2]); b[3] = Math.max(b[3], bb[3]); }
      coverK(ctx, k, b); ctx.restore(); ctx.lineWidth = 2.2 / s; ctx.strokeStyle = '#111'; ctx.stroke(pp); }
    return;
  }
  const S = st.s; const IC = S.icons; const SP = S.sp; const HP = hostPath(S); const hb = S.hb;
  const capC = (D.cards as any[]).find((c) => (c.k === 'cap' || c.k === 'grid') && c.seg === S.i); const tGrid = capC ? capC.t0 : S.t0 + 1;
  const greenU = clamp((t - tGrid - 0.25) / 0.35); const popU = clamp((t - tGrid) / 1.2);
  ctx.save(); ctx.clip(HP);
  if (greenU < 1) coverK(ctx, S.k, hb);
  if (greenU > 0) { ctx.globalAlpha = greenU; ctx.fillStyle = '#4cb848'; ctx.fillRect(hb[0] - 5, hb[1] - 5, hb[2] - hb[0] + 10, hb[3] - hb[1] + 10); ctx.globalAlpha = 1; }
  ctx.restore();
  if (popU > 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; if (popU < 1) { const n = Math.floor(S.ni * popU); const p = new Path2D(); for (let i = 0; i < n; i++) person(p, IC[i][0], IC[i][1], SP); ctx.fill(p); } else ctx.fill(gridPath(S)); }
  // packed crowds (flag mosaic)
  for (const e of st.evs) {
    if (!e.fit || e.spill || t < e.tp) continue;
    const n = e.i1 - e.i0; const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); const vis = Math.floor(n * u);
    if (n > 0 && vis > 0) {
      for (const c of packPaths(e, IC, SP, vis, true)) { if (!c) continue; ctx.save(); ctx.clip(c.P); coverK(ctx, c.k, c.bx); ctx.fillStyle = 'rgba(20,20,30,0.38)'; ctx.fillRect(c.bx[0], c.bx[1], c.bx[2] - c.bx[0], c.bx[3] - c.bx[1]); ctx.restore(); }
      for (const c of packPaths(e, IC, SP, vis, false)) { if (!c) continue; ctx.save(); ctx.clip(c.P); coverK(ctx, c.k, c.bx); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(c.bx[0], c.bx[1], c.bx[2] - c.bx[0], c.bx[3] - c.bx[1]); ctx.restore(); }
    } else if (n === 0 && t >= e.te - 0.05) {
      const j = Math.min(S.ni - 1, Math.max(0, Math.floor(e.s0))); const rr = SP * Math.max(0.35, Math.sqrt(Math.min(1, e.frac))) * back(clamp((t - e.te + 0.05) / 0.3));
      const jx = (hash(e.idx) - 0.5) * SP * 0.5, jy = (hash(e.idx + 99) - 0.5) * SP * 0.4; const p = new Path2D(); person(p, IC[j][0] + jx, IC[j][1] + jy, rr);
      ctx.save(); ctx.clip(p); coverK(ctx, e.k, [IC[j][0] + jx - rr * 0.4, IC[j][1] + jy - rr * 0.5, IC[j][0] + jx + rr * 0.4, IC[j][1] + jy + rr * 0.5]); ctx.restore();
    }
  }
  const overNow = S.over && st.spillU > 0;
  ctx.lineWidth = 2.6 / s; ctx.strokeStyle = '#1f6b1f'; ctx.stroke(HP);
  if (false) { // inside turns red-hot
    ctx.save(); ctx.clip(HP); ctx.fillStyle = `rgba(230,30,30,${0.22 + 0.1 * Math.sin(t * 9)})`; ctx.fillRect(hb[0] - 5, hb[1] - 5, hb[2] - hb[0] + 10, hb[3] - hb[1] + 10); ctx.restore();
  }
  // overflow spill
  if (S.over && st.spillU > 0) {
    const N = S.spill.length; const vis = Math.floor(N * eOut(st.spillU)); const P = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let q = 0; q < vis; q++) { const [x, y] = S.spill[q]; const age = clamp((vis - q) / Math.max(8, N * 0.04)); const r = SP * (0.4 + 0.6 * back(age)); person(P, x, y, r); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (vis > 0) { const b = [x0 - SP, y0 - SP, x1 + SP, y1 + SP];
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.fillStyle = MAINCOL[S.k] || '#888'; ctx.fill(P); ctx.restore();
      ctx.save(); ctx.clip(P); coverK(ctx, S.k, b); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.restore();
      ctx.lineWidth = 0.6 / s; ctx.strokeStyle = '#000a'; ctx.stroke(P); }
  }
  // flying icons
  for (const e of st.evs) {
    if (!e.fit || e.self || e.spill || t < e.tp - 0.6 || t > e.te + 0.6) continue;
    const n = Math.max(1, e.i1 - e.i0); const sg = stageAt(e, e.tp); const ps: Path2D[] = e.parts.map(() => new Path2D()); let any = false;
    const step = Math.max(1, Math.floor(n / 900));
    for (let q = 0; q < n; q += step) {
      const tj = e.tp + (e.te - e.tp) * (q / n); const u = (t - (tj - e.icT)) / e.icT; if (u <= 0 || u >= 1) continue;
      const i = Math.min(S.ni - 1, e.i0 + q); const cq = Math.min(Math.floor((q / n) * e.shown), e.shown - 1); const [x0, y0] = crowdPos(e, cq, sg.x, sg.y, SP);
      const k = e.ez(u); const ly = -Math.sin(Math.PI * u) * SP * (3 + 4 * Math.abs(e.arc));
      person(ps[partOfQ(e, cq)], x0 + (IC[i][0] - x0) * k, y0 + (IC[i][1] - y0) * k + ly, SP * (e.nI < 1 ? Math.max(0.35, Math.sqrt(e.nI)) : 1)); any = true;
    }
    if (any) ps.forEach((P, j) => { ctx.fillStyle = MAINCOL[e.parts[j][0]] || '#999'; ctx.fill(P); ctx.lineWidth = 0.6 / s; ctx.strokeStyle = '#0007'; ctx.stroke(P); });
  }
  // staged crowds
  for (const e of st.evs) {
    if (e.self || e.spill) continue;
    const end = e.fit ? e.te : e.t1 + 0.6; if (t > end) continue;
    const sg = stageAt(e, t); let a = 1; let hideFrom = e.shown;
    if (e.fit && t > e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); hideFrom = Math.floor(e.shown * (1 - u)); }
    if (!e.fit && t > e.t1) a = 1 - clamp((t - e.t1) / 0.6);
    if (hideFrom <= 0) continue;
    const bob = Math.sin(t * 3 + e.idx) * SP * 0.3 * (1 - clamp((t - e.t) / 2));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(sg.x, sg.y + bob);
    const R = e.rad * 1.05;
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.fillStyle = 'rgba(15,25,45,0.28)'; ctx.fill(); ctx.lineWidth = 1.5 / s; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([4 / s, 4 / s]); ctx.stroke(); ctx.restore();
    const cps = crowdPaths(e, SP, hideFrom);
    for (const c of cps) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = MAINCOL[c.k] || '#999'; ctx.fill(c.P); ctx.restore();
      ctx.save(); ctx.clip(c.P); coverK(ctx, c.k, [-R, -R * 0.7, R, R * 0.7]);
      if (!e.fit && t > e.nofit) { ctx.fillStyle = `rgba(230,30,30,${0.28 + 0.15 * Math.sin(t * 10)})`; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
      ctx.restore(); ctx.lineWidth = 0.5 / s; ctx.strokeStyle = '#000a'; ctx.stroke(c.P);
    }
    ctx.restore();
  }
  // face
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (popU > 0.6) {
    const F = Math.min(S.ni, st.filled); const free = S.ni - F; let cx: number, cy: number; let ee: number;
    if (free >= 3 && !overNow) { cx = S.SUFX[F] / free; cy = S.SUFY[F] / free; ee = clamp(Math.sqrt(free) * SP * s * 0.075, 9, 40); }
    else { cx = S.cx; cy = S.cy; ee = clamp(Math.sqrt(S.ni) * SP * s * 0.06, 9, 34); }
    const X = W / 2 + (cx - cam.x) * s, Y = H / 2 + (cy - cam.y) * s;
    drawFace(ctx, X, Y, ee * clamp((popU - 0.6) / 0.4), t, st, overNow || free < 3);
  }
};
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, st: any, panic: boolean) => {
  if (e < 1) return;
  const pct = st.pct; const scared = !!st.nofit || panic; const worry = clamp((pct - 55) / 35);
  const blink = (t % 4.1) < 0.12 ? 0.15 : 1; const gap = e * 1.15; const look = st.cur ? -1 : 0;
  ctx.fillStyle = 'rgba(255,110,140,0.45)'; for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sgn * gap * 1.25, y + e * 0.95, e * 0.45, e * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }
  for (const sgn of [-1, 1]) {
    const ex = x + (sgn * gap / 2) * 1.6, ey = y; const ry = e * (scared ? 1.0 : 0.85) * blink;
    ctx.beginPath(); ctx.ellipse(ex, ey, e * 0.62, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(2, e * 0.13); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = e * (scared ? 0.22 : 0.34); ctx.beginPath(); ctx.arc(ex + look * e * 0.18, ey + e * 0.08, pr, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + look * e * 0.18 - pr * 0.35, ey + e * 0.08 - pr * 0.4, pr * 0.32, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    if (worry > 0.05 || scared) { ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, e * 0.16); ctx.strokeStyle = '#111'; const w = scared ? 1 : worry; ctx.beginPath(); ctx.moveTo(ex - sgn * e * 0.55, ey - e * (0.95 + 0.1 * w)); ctx.lineTo(ex + sgn * e * 0.35, ey - e * (0.95 + 0.35 * w)); ctx.stroke(); }
  }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, e * 0.14);
  if (scared) { ctx.beginPath(); ctx.ellipse(x, y + e * 1.35, e * 0.28, e * 0.36, 0, 0, Math.PI * 2); ctx.fillStyle = '#5a1010'; ctx.fill(); ctx.stroke(); }
  else if (worry > 0.4) { ctx.beginPath(); ctx.moveTo(x - e * 0.4, y + e * 1.35); for (let k = 0; k <= 4; k++) ctx.lineTo(x - e * 0.4 + k * e * 0.2, y + e * 1.35 + (k % 2 ? -1 : 1) * e * 0.08); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(x, y + e * 1.05, e * 0.35, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  if (worry > 0.55 || scared) { const k = (t * 1.3) % 1; const sx = x + gap * 1.5, sy = y - e * 0.6 + k * e * 1.2; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(sx, sy - e * 0.35); ctx.quadraticCurveTo(sx + e * 0.22, sy, sx, sy + e * 0.12); ctx.quadraticCurveTo(sx - e * 0.22, sy, sx, sy - e * 0.35); ctx.fillStyle = '#7fd3ff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
};
const MapCanvas: React.FC<{t: number; W: number; H: number}> = ({t, W, H}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawWorld(c.getContext('2d')!, t, W, H); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const FR = {fontFamily: 'Fredoka', fontWeight: 700} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 5px 0 #111', borderRadius: 14} as const;
const PersonSvg: React.FC<{size: number; col?: string}> = ({size, col = '#111'}) => (<svg width={size} height={size} viewBox="-0.5 -0.5 1 1" style={{verticalAlign: 'middle'}}><circle cx={0} cy={-0.25} r={0.19} fill={col} /><path d={'M' + BODY.map(([a, b]) => `${a},${b}`).join('L') + 'Z'} fill={col} /></svg>);
const Flag: React.FC<{c: string; w: number; mem?: string[]}> = ({c, w, mem}) => (c ? <Img src={flagSrc(c)} style={{width: w, height: w * 0.667, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} />
  : <div style={{display: 'flex', gap: 3}}>{(mem || []).filter((m) => m !== 'TERR').slice(0, 3).map((m) => <Img key={m} src={flagSrc(m)} style={{width: w * 0.5, height: w * 0.5 * 0.667, objectFit: 'cover', border: '2px solid #111', borderRadius: 3}} />)}</div>);
const pctTxt = (p: number) => (p < 10 ? p.toFixed(2) : p < 100 ? p.toFixed(1) : Math.round(p).toLocaleString('en-US'));
const Hud: React.FC<{t: number}> = ({t}) => {
  const st = segState(t); if (!st) return null; const S = st.s;
  const capC = (D.cards as any[]).find((c) => (c.k === 'cap' || c.k === 'grid') && c.seg === S.i); if (!capC || t < capC.t0) return null;
  const o = clamp((t - capC.t0) / 0.4) * (1 - clamp((t - S.t1 + 0.25) / 0.25));
  const pct = Math.max(0, st.nofit ? st.nofit.pct : st.pct); const overP = pct > 100.001;
  const barCol = st.nofit || overP ? '#e53935' : pct > 90 ? '#ff9800' : '#43c943';
  const cur = st.cur; const curU = cur ? back(clamp((t - cur.t) / 0.35)) : 0;
  const peopleNow = st.nofit ? S.cap - st.nofit.left + st.nofit.p : st.people;
  const free = S.cap - peopleNow;
  const queue = EV.filter((e) => e.seg === S.i && !e.self && !e.spill && e.t > t).slice(0, 4);
  const counter = (<div style={{...box, width: 440, padding: '10px 16px 12px'}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 8}}><Img src={flagSrc(S.h)} style={{width: 40, height: 27, objectFit: 'cover', border: '2px solid #111', borderRadius: 4}} /><div style={{...F, fontSize: S.n.length > 12 ? 20 : 24, color: '#111'}}>INSIDE {S.n.toUpperCase()}</div></div>
      <div style={{...F, fontSize: 50, lineHeight: 0.9, color: '#111'}}>{st.cnt}</div>
    </div>
    <div style={{position: 'relative', height: 30, marginTop: 6, borderRadius: 9, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden'}}>
      <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: barCol}} />
      <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 21, lineHeight: '25px', color: '#111'}}>{st.nofit ? `${pctTxt(pct)} % · DOESN'T FIT!` : `${pctTxt(pct)} % FULL${pct >= 99.95 ? '!' : ''}`}</div>
    </div>
    <div style={{...FR, fontSize: 15, color: '#555', marginTop: 5, display: 'flex', justifyContent: 'space-between', whiteSpace: 'nowrap', gap: 8}}><span>{nf(peopleNow)} / {nf(S.cap)}</span>{free >= 0 ? <span style={{color: '#2f8f2f'}}>{nf(free)} free</span> : <span style={{color: '#e53935'}}>{nf(-free)} too many</span>}</div>
  </div>);
  const roundLbl = (<div style={{...box, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 12}}>
    <span style={{...F, fontSize: 24, color: '#fff', background: '#1e63d6', padding: '2px 10px', borderRadius: 8}}>COUNTRY {S.i + 1}</span>
    <span style={{...F, fontSize: 26, color: '#111'}}>{S.n.toUpperCase()}</span></div>);
  const unit = (<div style={{...box, padding: '8px 12px', borderRadius: 12, ...F, fontSize: 20, color: '#111', textAlign: 'center', lineHeight: 1.1}}>1 <PersonSvg size={26} /> =<br /><span style={{fontSize: 18}}>{nf(S.nper)}</span></div>);
  const curCard = cur && (<div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', ...box, borderRadius: 12, background: cur.fit ? '#fff7d6' : '#ffe0e0', transform: `scale(${curU})`, transformOrigin: 'left bottom'}}>
    <Flag c={cur.c} w={72} mem={cur.mem} />
    <div><div style={{...F, fontSize: cur.n.length > 16 ? 26 : 32, color: '#111', lineHeight: 1}}>{cur.n.toUpperCase()}</div>
      <div style={{...FR, fontSize: 19, color: '#444'}}>{nf(cur.p)} people</div></div>
    <div style={{...F, fontSize: 30, color: '#fff', background: cur.fit ? '#2fae3a' : '#e53935', borderRadius: 999, width: 44, height: 44, textAlign: 'center', lineHeight: '44px', border: '3px solid #111'}}>{cur.fit ? '✓' : '✗'}</div>
  </div>);
  return (<AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 22, top: 20}}>{roundLbl}</div>
    <div style={{position: 'absolute', right: 22, top: 20}}>{counter}</div>
    <div style={{position: 'absolute', left: 22, bottom: 22, display: 'flex', gap: 12, alignItems: 'flex-end'}}>{unit}{curCard}</div>
    {queue.length > 0 && <div style={{position: 'absolute', right: 22, bottom: 22, display: 'flex', gap: 10, padding: '8px 12px', ...box, borderRadius: 12, alignItems: 'center'}}>
      <span style={{...F, fontSize: 18, color: '#777'}}>NEXT</span>
      {queue.map((e, i) => <Img key={e.idx} src={flagSrc(e.c || (e.mem || []).find((m: string) => m !== 'TERR') || 'un')} style={{width: 54 - i * 6, height: 36 - i * 4, objectFit: 'cover', border: '2px solid #111', borderRadius: 4, opacity: 1 - i * 0.15}} />)}
    </div>}
  </AbsoluteFill>);
};

// ---------- cards ----------
const Cards: React.FC<{t: number; W: number; H: number}> = ({t, W, H}) => {
  const out: React.ReactNode[] = [];
  for (const c of D.cards as any[]) {
    if (t < c.t0 || t >= c.t1) continue;
    const u = back(clamp((t - c.t0) / 0.35)); const o = 1 - clamp((t - c.t1 + 0.25) / 0.25); const key = c.k + c.t0;
    const center = (y: number, extra: any = {}) => ({position: 'absolute', top: y, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, ...extra} as any);
    const S = c.seg !== undefined ? SEGS[c.seg] : null;
    if (c.k === 'title') out.push(<AbsoluteFill key={key} style={{opacity: o}}><div style={{position: 'absolute', top: 30, width: '100%', textAlign: 'center'}}>
      <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12), transform: `scale(${u})`, lineHeight: 1.05}}>HOW FULL IS</div>
      <div style={{...F, fontSize: 130, color: '#ffd23f', ...stroke('#111', 14), transform: `scale(${back(clamp((t - c.t0 - 0.15) / 0.35))})`, lineHeight: 1.05}}>EVERY COUNTRY?</div></div></AbsoluteFill>);
    if (c.k === 'round') out.push(<AbsoluteFill key={key}><div style={center(380, {padding: '14px 44px 20px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', minWidth: 620})}>
      <div style={{...F, fontSize: 40, color: '#1e63d6'}}>{c.a}</div>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18}}>{S && <Img src={flagSrc(S.h)} style={{width: 96, height: 64, objectFit: 'cover', border: '4px solid #111', borderRadius: 6}} />}<div style={{...F, fontSize: c.b.length > 18 ? 62 : 78, color: '#111', lineHeight: 1}}>{c.b}</div></div></div></AbsoluteFill>);
    if (c.k === 'stats' && S) out.push(<AbsoluteFill key={key}><div style={center(70, {padding: '16px 34px', ...box, borderRadius: 18, border: '5px solid #111', textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{...F, fontSize: 40, color: '#1e63d6'}}>{S.n.toUpperCase()} IS</div>
      <div style={{...F, fontSize: 88, color: '#111', lineHeight: 1}}>{pctTxt(c.pct)}%</div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f'}}>FULL</div></div></AbsoluteFill>);
    if (c.k === 'tease') { const cam = camAt(t);
      for (const [, code, lab, , ] of D.tease as any[]) { const [wx, wy] = D.tpos[code]; const X = W / 2 + (wx - cam.x) * cam.s, Y = H / 2 + (wy - cam.y) * cam.s; const wob = 50 + 45 * Math.sin(t * (code === 'IN' ? 5 : 3.3) + (code === 'IN' ? 0 : 2));
        out.push(<div key={key + code} style={{position: 'absolute', left: X, top: Y + 40, opacity: o, transform: `translateX(-50%) scale(${u})`, ...box, padding: '10px 16px', width: 300}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}><div style={{display: 'flex', gap: 8, alignItems: 'center'}}><Img src={flagSrc(code)} style={{width: 46, height: 31, objectFit: 'cover', border: '2px solid #111', borderRadius: 4}} /><span style={{...F, fontSize: 32}}>{lab}</span></div><span style={{...F, fontSize: 44, color: '#e53935'}}>?%</span></div>
          <div style={{height: 26, marginTop: 6, borderRadius: 8, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden', position: 'relative'}}><div style={{width: `${wob}%`, height: '100%', background: '#ffb300'}} /><div style={{position: 'absolute', inset: 0, ...F, fontSize: 20, textAlign: 'center', lineHeight: '21px'}}>? ? ? FULL ? ? ?</div></div></div>); } }
    if (c.k === 'rule') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.35 * o})`}} /><div style={center(250, {padding: '20px 44px 24px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 22, textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{...F, fontSize: 44, color: '#1e63d6'}}>THE RULE</div>
      <div style={{...F, fontSize: 86, color: '#111', lineHeight: 1.05}}>FULL = {D.rule} <PersonSvg size={84} col="#2f8f2f" /> / KM²</div>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 8}}><Img src={flagSrc('NL')} style={{width: 66, height: 44, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} /><span style={{...F, fontSize: 40, color: '#555'}}>≈ AS PACKED AS THE NETHERLANDS</span></div>
      <div style={{...FR, fontSize: 26, color: '#777', marginTop: 6}}>LIMIT = TOTAL AREA × {D.rule}</div></div></AbsoluteFill>);
    if (c.k === 'stitle' && S) out.push(<AbsoluteFill key={key}><div style={center(70, {padding: '14px 40px 18px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18}}><Img src={flagSrc(S.h)} style={{width: 96, height: 64, objectFit: 'cover', border: '4px solid #111', borderRadius: 6}} /><div style={{...F, fontSize: S.n.length > 12 ? 70 : 84, color: '#111', lineHeight: 1}}>{S.n.toUpperCase()}</div></div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f', marginTop: 6}}>{nf(S.pop)} PEOPLE</div></div></AbsoluteFill>);
    if (c.k === 'cap' && S) { const k2 = clamp((t - c.t0 - 0.5) / 0.4);
      out.push(<AbsoluteFill key={key}><div style={center(70, {padding: '14px 36px 18px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap'})}>
        <div style={{...F, fontSize: 40, color: '#555'}}>{nf(S.area)} KM² × {D.rule} =</div>
        <div style={{...F, fontSize: 30, color: '#1e63d6', opacity: k2}}>LIMIT</div>
        <div style={{...F, fontSize: 78, color: '#111', lineHeight: 1, opacity: k2, transform: `scale(${0.8 + 0.2 * back(k2)})`}}>{nf(S.cap)}</div></div></AbsoluteFill>); }
    if (c.k === 'q') { const pulse = 1 + 0.05 * Math.sin((t - c.t0) * 12);
      out.push(<AbsoluteFill key={key}><div style={center(80, {padding: '14px 40px 18px', ...box, background: '#ffd23f', border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap', transform: `translateX(-50%) rotate(-2deg) scale(${u * pulse})`})}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}><Flag c={c.c || ''} w={84} mem={EV.find((e) => e.seg === c.seg && e.n === c.n)?.mem} /><div style={{...F, fontSize: c.n.length > 14 ? 54 : 66, color: '#111', lineHeight: 1}}>WILL {c.n.toUpperCase()} FIT?</div></div>
      </div></AbsoluteFill>); }
    if (c.k === 'nofit') { const dk = clamp((t - c.t0) / 0.3) * o; out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.3 * dk})`}} /><div style={center(96, {padding: '14px 36px 18px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}>{c.c && <Img src={flagSrc(c.c)} style={{width: 84, height: 56, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} />}<div style={{...F, fontSize: c.a.length > 14 ? 50 : 60, color: '#e53935', lineHeight: 1}}>{c.a.toUpperCase()}: DOESN'T FIT</div></div>
      <div style={{...F, fontSize: 40, color: '#111', marginTop: 6}}>{nf(c.over)} PEOPLE TOO MANY</div><div style={{...F, fontSize: 28, color: '#2f8f2f'}}>only {nf(c.left)} people of space left</div></div></AbsoluteFill>); }
    if (c.k === 'over' && S) { const dk = clamp((t - c.t0) / 0.3) * o; out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.35 * dk})`}} /><div style={center(118, {padding: '14px 36px 18px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}><Img src={flagSrc(S.h)} style={{width: 84, height: 56, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} /><div style={{...F, fontSize: 60, color: '#e53935', lineHeight: 1}}>{S.n.toUpperCase()}: OVER FULL!</div></div>
      <div style={{...F, fontSize: 40, color: '#111', marginTop: 6}}>{nf(c.over)} PEOPLE TOO MANY</div></div></AbsoluteFill>); }
    if (c.k === 'verdict') out.push(<div key={key} style={{position: 'absolute', top: 120, left: '50%', opacity: o, transform: `translateX(-50%) rotate(-1.5deg) scale(${u})`, padding: '10px 26px', borderRadius: 14, background: S && S.over ? '#ff8a80' : '#7be07b', border: '4px solid #111', boxShadow: '0 6px 0 #111', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{...F, fontSize: 46, color: '#111'}}>{c.txt}</div>{c.free > 0 && <div style={{...F, fontSize: 30, color: '#111'}}>{nf(c.free)} PEOPLE STILL FREE</div>}</div>);
    if (c.k === 'final') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.5 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12)}}>WHICH ONE</div>
      <div style={{...F, fontSize: 112, color: '#ffd23f', ...stroke('#111', 14)}}>SHOCKED YOU MOST?</div>
      <div style={{...F, fontSize: 54, color: '#fff', ...stroke('#111', 6), marginTop: 6}}>👇 COMMENT! 👇</div></div></AbsoluteFill>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const CapFit: React.FC<{tt?: number}> = ({tt}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = tt !== undefined ? tt : f / fps;
  return (<AbsoluteFill style={{background: '#4fa3df'}}><MapCanvas t={t} W={1920} H={1080} /><Hud t={t} /><Cards t={t} W={1920} H={1080} /></AbsoluteFill>);
};
export const capFrames = (fps: number) => Math.round(D.dur * fps);
