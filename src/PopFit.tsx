// How many PEOPLE fit inside X? — host silhouette filled with person icons; flag-coloured crowds pack in.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES} from './PolyWorld';
import {CODE as CODE_AR, MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/pop_cur.json';

const fh = delayRender('pop-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));

const D: any = DJ;
const S: any = D.S;
const ROT: number = D.rot || 0; const CR = Math.cos(-ROT), SR = Math.sin(-ROT);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const EASES = [(u: number) => eOut(u), (u: number) => back(u), (u: number) => ease(u), (u: number) => 1 - Math.pow(1 - u, 5), (u: number) => Math.sin((u * Math.PI) / 2)];
const nf = (v: number) => Math.round(v).toLocaleString(D.lang === 'en' ? 'en-US' : 'de-DE');
const fmtS = (s: string, o: Record<string, any>) => s.replace(/\{(\w+)\}/g, (_, k) => String(o[k]));

// ---------- geometry ----------
const IC: number[][] = D.icons; const NI = IC.length; const SP: number = D.sp;
// screen-frame offset -> world offset
const so = (x: number, y: number) => [x * CR - y * SR, x * SR + y * CR];
const BODY = [[-0.3, 0.44], [-0.3, 0.15], [-0.24, 0.04], [-0.12, -0.02], [0.12, -0.02], [0.24, 0.04], [0.3, 0.15], [0.3, 0.44]];
const person = (p: Path2D, x: number, y: number, r: number) => {
  r = Math.max(r, 0.001);
  const [hx, hy] = so(0, -0.25 * r); p.moveTo(x + hx + 0.19 * r, y + hy); p.arc(x + hx, y + hy, 0.19 * r, 0, Math.PI * 2); p.closePath();
  BODY.forEach(([a, b], i) => { const [ox, oy] = so(a * r, b * r); if (i === 0) p.moveTo(x + ox, y + oy); else p.lineTo(x + ox, y + oy); }); p.closePath();
};
let GRID: Path2D | null = null;
const grid = () => { if (!GRID && typeof Path2D !== 'undefined') { GRID = new Path2D(); for (const [x, y] of IC) person(GRID, x, y, SP); } return GRID!; };
const SUFX = new Float64Array(NI + 1), SUFY = new Float64Array(NI + 1);
for (let i = NI - 1; i >= 0; i--) { SUFX[i] = SUFX[i + 1] + IC[i][0]; SUFY[i] = SUFY[i + 1] + IC[i][1]; }
let HOSTP: Path2D | null = null;
const hostPath = () => { if (!HOSTP && typeof Path2D !== 'undefined') { HOSTP = new Path2D(); (D.hostPcs as number[]).forEach((i) => { const p = PIECES[i]; if (p && p.path) HOSTP!.addPath(p.path); }); } return HOSTP!; };
// crowd offsets (screen frame, spacing units), compact disk
const CROWD: number[][] = (() => { const R = 45; const pts: number[][] = []; for (let r = -R; r <= R; r++) for (let c = -R; c <= R; c++) pts.push([c + (r % 2 ? 0.5 : 0), r * 1.18]); pts.sort((a, b) => a[0] * a[0] + a[1] * a[1] - (b[0] * b[0] + b[1] * b[1]) || a[1] - b[1] || a[0] - b[0]); return pts.slice(0, 3000); })();

type Ev = any;
const EV: Ev[] = D.ev;
EV.forEach((e: Ev, idx: number) => {
  e.idx = idx;
  if (e.fit) { e.i0 = Math.ceil(e.s0 - 0.5); e.i1 = Math.max(e.i0, Math.ceil(e.s1 - 0.5)); e.frac = e.s1 - e.s0; }
  e.flyT = 0.4 + 0.3 * hash(idx * 3 + 1); e.icT = 0.3 + 0.25 * hash(idx * 5 + 2); e.arc = (hash(idx * 11 + 3) - 0.5) * 2;
  e.ez = EASES[Math.floor(hash(idx * 13 + 4) * EASES.length)];
  e.from = hash(idx * 7 + 9) < 0.5 ? -1 : 1; // arrive from top or bottom of the stage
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
  return st;
};
const roundState = (t: number) => {
  const r = roundAt(t); const evs = EV.filter((e) => e.r === r && t >= e.t);
  let filled = 0, cnt = 0, pct = 0, people = 0; let cur: Ev | null = null; let nofit: Ev | null = null;
  for (const e of evs) {
    if (e.fit && t >= e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); filled = Math.max(filled, e.i0 + Math.floor((e.i1 - e.i0) * u)); cnt = e.cnt; const p0 = e.s0 * D.nper; people = p0 + (e.p) * u; pct = (people / D.hp) * 100; }
    if (!e.fit && t >= e.nofit && t < e.t1 + 0.4) nofit = e;
    cur = e;
  }
  return {r, evs, filled, cnt, pct, people, cur, nofit};
};
const ownPath = (e: Ev, n: number) => {
  if (n >= e.i1 - e.i0 && e._own) return e._own as Path2D;
  const p = new Path2D(); for (let i = e.i0; i < e.i0 + n; i++) person(p, IC[i][0], IC[i][1], SP * 1.02);
  if (n >= e.i1 - e.i0) e._own = p; return p;
};
const ownCells = (e: Ev, n: number) => {
  if (n >= e.i1 - e.i0 && e._cells) return e._cells as Path2D;
  const p = new Path2D(); const w = SP * 0.52, h = SP * 0.62;
  for (let i = e.i0; i < e.i0 + n; i++) { const [x, y] = IC[i]; const a = so(-w, -h), b = so(w, -h), c = so(w, h), d = so(-w, h); p.moveTo(x + a[0], y + a[1]); p.lineTo(x + b[0], y + b[1]); p.lineTo(x + c[0], y + c[1]); p.lineTo(x + d[0], y + d[1]); p.closePath(); }
  if (n >= e.i1 - e.i0) e._cells = p; return p;
};
const ownBox = (e: Ev) => { if (!e._bx) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = e.i0; i < e.i1; i++) { x0 = Math.min(x0, IC[i][0]); y0 = Math.min(y0, IC[i][1]); x1 = Math.max(x1, IC[i][0]); y1 = Math.max(y1, IC[i][1]); } e._bx = [x0 - SP, y0 - SP, x1 + SP, y1 + SP]; } return e._bx; };
// crowd icon world position (q-th icon) for stage centre (cx,cy)
const crowdPos = (e: Ev, q: number, cx: number, cy: number) => { const o = CROWD[Math.min(q, CROWD.length - 1)]; const [ox, oy] = so(o[0] * SP * e.sc, o[1] * SP * e.sc); return [cx + ox, cy + oy]; };
const crowdPath = (e: Ev) => { if (!e._cp) { const p = new Path2D(); for (let q = 0; q < e.shown; q++) { const [x, y] = crowdPos(e, q, 0, 0); person(p, x, y, SP * e.sc * (e.nI < 1 ? Math.max(0.35, Math.sqrt(e.nI)) : 1)); } e._cp = p; } return e._cp as Path2D; };
// stage centre at time t
let STAGE: number[] | null = null; // override (short): world position of the staging spot
const stageAt = (e: Ev, t: number) => {
  const u = clamp((t - e.t) / e.flyT); const k = e.ez(u);
  if (STAGE) { const sx = STAGE[0], sy = STAGE[1]; const [dx, dy] = so(0, (e.rad * 2 + 200)); let x = sx + dx * (1 - k), y = sy + dy * (1 - k);
    if (!e.fit && t > e.t1) { const v = clamp((t - e.t1) / 0.6); const [ax, ay] = so(0, v * v * 600); x += ax; y += ay; }
    if (!e.fit && t > e.nofit && t < e.t1) { const [ax] = so(Math.sin(t * 55) * 1.5, 0); x += ax; }
    return {x, y, u}; }
  const [dx, dy] = so(0, e.from * (e.rad * 2 + 300)); // come from off-screen above/below
  let x = e.sx + dx * (1 - k), y = e.sy + dy * (1 - k);
  if (!e.fit && t > e.t1) { const v = clamp((t - e.t1) / 0.6); const [ax, ay] = so(-v * v * 1600, 0); x += ax; y += ay; }
  if (!e.fit && t > e.nofit && t < e.t1) { const [ax] = so(Math.sin(t * 55) * 2.5 * (1 - clamp((t - e.nofit) / 0.7)), 0); x += ax; }
  return {x, y, u};
};

const drawWorld = (ctx: CanvasRenderingContext2D, t: number, W: number, H: number, VS: number, fc: boolean) => {
  const cam = fc ? {x: D.vcam.x, y: D.vcam.y + 0 * t, s: D.vcam.s} : camAt(t); const s = cam.s * VS;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb0e6'); g.addColorStop(1, '#3f93d4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.rotate(ROT); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
  const RR = Math.max(W, H) / s; const vx0 = cam.x - RR, vx1 = cam.x + RR, vy0 = cam.y - RR, vy1 = cam.y + RR;
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox.map((v: number) => v / 4); if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    if (b[2] - b[0] > 900 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    ctx.fillStyle = '#f3ead2'; ctx.fill(p.path); ctx.lineWidth = 1.1 / s; ctx.strokeStyle = '#c4b590'; ctx.stroke(p.path);
  }
  const st = roundState(t); const HP = hostPath(); const hb = D.hb;
  // icons pop in during intro "unit" card
  const unitC = (D.cards as any[]).find((c) => c.k === 'unit'); const popU = unitC ? clamp((t - unitC.t0) / 2.2) : 1;
  const greenU = clamp((t - 4.2) / 1.0);
  ctx.save(); ctx.clip(HP);
  if (greenU < 1 && D.hostK >= 0) { const fl = flagK(D.hostK); if (fl) drawCover(ctx, fl, hb[0], hb[1], hb[2] - hb[0], hb[3] - hb[1]); }
  if (greenU < 1 && D.hostParts) { for (const [k, pcs, b] of D.hostParts as any[]) { const pp = new Path2D(); for (const i of pcs) { const q = PIECES[i]; if (q && q.path) pp.addPath(q.path); } ctx.save(); ctx.clip(pp); const fl = flagK(k); if (fl) drawCover(ctx, fl, b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.restore(); ctx.lineWidth = 0.8 / s; ctx.strokeStyle = '#333'; ctx.stroke(pp); } }
  if (greenU > 0) {
    ctx.save(); ctx.globalAlpha = greenU; ctx.fillStyle = '#4cb848'; ctx.fillRect(hb[0] - 5, hb[1] - 5, hb[2] - hb[0] + 10, hb[3] - hb[1] + 10); ctx.restore();
  }
  ctx.restore();
  // empty person icons
  if (popU > 0) {
    if (popU < 1) { const n = Math.floor(NI * popU); const p = new Path2D(); for (let i = 0; i < n; i++) person(p, IC[i][0], IC[i][1], SP); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(p); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(grid()); }
  }
  // packed crowds
  ctx.save(); ctx.clip(HP);
  for (const e of st.evs) {
    if (!e.fit || t < e.tp) continue;
    const n = e.i1 - e.i0; const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); const vis = Math.floor(n * u); const fl = flagK(e.k);
    if (n > 0 && vis > 0) {
      const bx = ownBox(e);
      ctx.save(); ctx.clip(ownCells(e, vis)); ctx.fillStyle = MAINCOL[e.k] || '#888'; ctx.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
      if (fl) drawCover(ctx, fl, bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]); ctx.fillStyle = 'rgba(20,20,30,0.38)'; ctx.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]); ctx.restore();
      ctx.save(); ctx.clip(ownPath(e, vis)); if (fl) drawCover(ctx, fl, bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]); ctx.restore();
    } else if (n === 0 && t >= e.te - 0.05) {
      const j = Math.min(NI - 1, Math.max(0, Math.floor(e.s0))); const rr = SP * Math.max(0.35, Math.sqrt(Math.min(1, e.frac))) * back(clamp((t - e.te + 0.05) / 0.3));
      const jx = (hash(e.idx) - 0.5) * SP * 0.5, jy = (hash(e.idx + 99) - 0.5) * SP * 0.4; const p = new Path2D(); person(p, IC[j][0] + jx, IC[j][1] + jy, rr);
      ctx.save(); ctx.clip(p); if (fl) drawCover(ctx, fl, IC[j][0] + jx - rr * 0.4, IC[j][1] + jy - rr * 0.5, rr * 0.8, rr); else { ctx.fillStyle = MAINCOL[e.k] || '#888'; ctx.fill(p); } ctx.restore();
    }
  }
  ctx.restore();
  ctx.lineWidth = 2.6 / s; ctx.strokeStyle = '#1f6b1f'; ctx.stroke(HP);
  // flying icons
  for (const e of st.evs) {
    if (!e.fit || t < e.tp - 0.6 || t > e.te + 0.6) continue;
    const n = Math.max(1, e.i1 - e.i0); const sg = stageAt(e, e.tp); const col = MAINCOL[e.k] || '#999';
    const p = new Path2D(); let any = false;
    for (let q = 0; q < n; q++) {
      const tj = e.tp + (e.te - e.tp) * (q / n); const u = (t - (tj - e.icT)) / e.icT; if (u <= 0 || u >= 1) continue;
      const i = Math.min(NI - 1, e.i0 + q); const [x0, y0] = crowdPos(e, Math.min(q, e.shown - 1), sg.x, sg.y);
      const k = e.ez(u); const [lx, ly] = so(0, -Math.sin(Math.PI * u) * SP * (3 + 4 * Math.abs(e.arc)));
      person(p, x0 + (IC[i][0] - x0) * k + lx, y0 + (IC[i][1] - y0) * k + ly, SP * (e.nI < 1 ? Math.max(0.35, Math.sqrt(e.nI)) : 1)); any = true;
    }
    if (any) { ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = 0.6 / s; ctx.strokeStyle = '#0007'; ctx.stroke(p); }
  }
  // staged crowds
  for (const e of st.evs) {
    const end = e.fit ? e.te : e.t1 + 0.6; if (t > end) continue;
    const sg = stageAt(e, t); let a = 1;
    let hideFrom = e.shown;
    if (e.fit && t > e.tp) { const u = clamp((t - e.tp) / Math.max(0.05, e.te - e.tp)); hideFrom = Math.floor(e.shown * (1 - u)); }
    if (!e.fit && t > e.t1) a = 1 - clamp((t - e.t1) / 0.6);
    if (hideFrom <= 0) continue;
    const bob = Math.sin(t * 3 + e.idx) * SP * 0.3 * (1 - clamp((t - e.t) / 2));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(sg.x, sg.y + bob);
    let P: Path2D;
    if (hideFrom >= e.shown) P = crowdPath(e); else { P = new Path2D(); for (let q = 0; q < hideFrom; q++) { const [x, y] = crowdPos(e, q, 0, 0); person(P, x, y, SP * e.sc); } }
    const R = e.rad * 1.05; const fl = flagK(e.k);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.fillStyle = 'rgba(15,25,45,0.28)'; ctx.fill(); ctx.lineWidth = 1.5 / s; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([4 / s, 4 / s]); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; ctx.fillStyle = MAINCOL[e.k] || '#999'; ctx.fill(P); ctx.restore();
    ctx.save(); ctx.clip(P); ctx.rotate(-ROT); if (fl) drawCover(ctx, fl, -R, -R * 0.7, 2 * R, 1.4 * R);
    if (!e.fit && t > e.nofit) { ctx.fillStyle = `rgba(230,30,30,${0.28 + 0.15 * Math.sin(t * 10)})`; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
    ctx.restore();
    ctx.lineWidth = 0.5 / s; ctx.strokeStyle = '#000a'; ctx.stroke(P);
    ctx.restore();
  }
  // host face at centroid of free space
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (greenU > 0.6 && t > 4.6) {
    const F = Math.min(NI - 1, st.filled); const free = NI - F; const cx = SUFX[F] / free, cy = SUFY[F] / free;
    const dx = (cx - cam.x) * s, dy = (cy - cam.y) * s; const X = W / 2 + dx * Math.cos(ROT) - dy * Math.sin(ROT), Y = H / 2 + dx * Math.sin(ROT) + dy * Math.cos(ROT);
    const ee = clamp(Math.sqrt(free) * SP * s * 0.075, 9, 40) * clamp((greenU - 0.6) / 0.4);
    drawFace(ctx, X, Y, ee, t, st);
  }
};
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, st: any) => {
  const pct = st.pct; const scared = !!st.nofit; const worry = clamp((pct - 55) / 35);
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
const MapCanvas: React.FC<{t: number; W: number; H: number; VS: number; fc: boolean}> = ({t, W, H, VS, fc}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawWorld(c.getContext('2d')!, t, W, H, VS, fc); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 5px 0 #111', borderRadius: 14} as const;
const PersonSvg: React.FC<{size: number; col?: string}> = ({size, col = '#111'}) => (<svg width={size} height={size} viewBox="-0.5 -0.5 1 1" style={{verticalAlign: 'middle'}}><circle cx={0} cy={-0.25} r={0.19} fill={col} /><path d={'M' + BODY.map(([a, b]) => `${a},${b}`).join('L') + 'Z'} fill={col} /></svg>);
const Hud: React.FC<{t: number; v: boolean}> = ({t, v}) => {
  if (t < D.introEnd - 0.3 || t >= D.endT) return null;
  const st = roundState(t); const rd = ROUNDS.find((x) => x.i === st.r);
  const o = clamp((t - D.introEnd + 0.3) / 0.4);
  const pct = Math.max(0, st.nofit ? st.nofit.pct : st.pct); const full = pct >= 99.95;
  const barCol = st.nofit ? '#e53935' : pct > 90 ? '#ff9800' : '#43c943';
  const cur = st.cur; const curU = cur ? back(clamp((t - cur.t) / 0.35)) : 0;
  const queue = rd ? EV.filter((e) => e.r === st.r && e.t > t).slice(0, 4) : [];
  const pulse = cur && cur.fit && t >= cur.tp && t < cur.tp + 0.25 ? 1 + 0.12 * Math.sin(((t - cur.tp) / 0.25) * Math.PI) : 1;
  const freeP = st.nofit ? st.nofit.left : D.hp - st.people;
  const pctTxt = (p: number) => (p < 10 ? p.toFixed(2) : p.toFixed(1)).replace('.', D.lang === 'en' ? '.' : ',');
  const counter = (<div style={{...box, width: v ? 640 : 360, padding: '10px 16px 12px'}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 8}}>{D.hostK >= 0 && <Img src={flagSrc(D.host)} style={{width: 40, height: 27, objectFit: 'cover', border: '2px solid #111', borderRadius: 4}} />}<div style={{...F, fontSize: 24, color: '#111'}}>{D.hudName}</div></div>
      <div style={{...F, fontSize: 50, lineHeight: 0.9, color: '#111', transform: `scale(${pulse})`}}>{st.cnt}</div>
    </div>
    <div style={{position: 'relative', height: 30, marginTop: 6, borderRadius: 9, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden'}}>
      <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: barCol}} />
      <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 21, lineHeight: '25px', color: '#111'}}>{st.nofit ? `${pctTxt(pct)} % · ${S.nofit}!` : `${pctTxt(pct)} % ${S.full}${full ? '!' : ''}`}</div>
    </div>
    <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 17, color: '#555', marginTop: 5, display: 'flex', justifyContent: 'space-between'}}><span>{nf(st.nofit ? D.hp - st.nofit.left : st.people)} / {nf(D.hp)}</span><span style={{color: '#2f8f2f'}}>{nf(freeP)} {S.free}</span></div>
  </div>);
  const roundLbl = rd && (<div style={{...box, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 12}}>
    <span style={{...F, fontSize: 24, color: '#fff', background: '#1e63d6', padding: '2px 10px', borderRadius: 8}}>{rd.title}</span>
    <span style={{...F, fontSize: 26, color: '#111'}}>{rd.sub}</span></div>);
  const unit = (<div style={{...box, padding: '8px 12px', borderRadius: 12, ...F, fontSize: 20, color: '#111', textAlign: 'center', lineHeight: 1.1}}>1 <PersonSvg size={26} /> =<br /><span style={{fontSize: 18}}>{nf(D.nper)}</span></div>);
  const curCard = cur && (<div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', ...box, borderRadius: 12, background: cur.fit ? '#fff7d6' : '#ffe0e0', transform: `scale(${curU})`, transformOrigin: v ? 'center bottom' : 'left bottom'}}>
    <Img src={flagSrc(cur.c)} style={{width: 72, height: 48, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} />
    <div><div style={{...F, fontSize: cur.n.length > 16 ? 26 : 32, color: '#111', lineHeight: 1}}>{cur.n.toUpperCase()}</div>
      <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 19, color: '#444'}}>{nf(cur.p)} {S.people.toLowerCase()}</div></div>
    <div style={{...F, fontSize: 30, color: '#fff', background: cur.fit ? '#2fae3a' : '#e53935', borderRadius: 999, width: 44, height: 44, textAlign: 'center', lineHeight: '44px', border: '3px solid #111'}}>{cur.fit ? '✓' : '✗'}</div>
  </div>);
  if (v) return (<AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', top: 150, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>{roundLbl}{counter}</div>
    <div style={{position: 'absolute', bottom: 300, width: '100%', display: 'flex', justifyContent: 'center', gap: 12, alignItems: 'flex-end'}}>{unit}{curCard}</div>
  </AbsoluteFill>);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: 22, top: 20}}>{roundLbl}</div>
      <div style={{position: 'absolute', right: 22, top: 20}}>{counter}</div>
      <div style={{position: 'absolute', left: 22, bottom: 22, display: 'flex', gap: 12, alignItems: 'flex-end'}}>{unit}{curCard}</div>
      {queue.length > 0 && <div style={{position: 'absolute', right: 22, bottom: 22, display: 'flex', gap: 10, padding: '8px 12px', ...box, borderRadius: 12, alignItems: 'center'}}>
        <span style={{...F, fontSize: 18, color: '#777'}}>{S.next}</span>
        {queue.map((e, i) => <Img key={e.idx} src={flagSrc(e.c)} style={{width: 54 - i * 6, height: 36 - i * 4, objectFit: 'cover', border: '2px solid #111', borderRadius: 4, opacity: 1 - i * 0.15}} />)}
      </div>}
    </AbsoluteFill>
  );
};

// ---------- cards ----------
const CONTC: Record<string, string> = {EU: '#3b6fe0', NA: '#e0473b', AF: '#e8a21c', ME: '#8a4fd1', OC: '#1fb5a8', AS: '#f06292', SA: '#43a047'};
const Cards: React.FC<{t: number; v: boolean}> = ({t, v}) => {
  const out: React.ReactNode[] = []; const mid = v ? 760 : 380; const topY = v ? 470 : 70; const cw = v ? 980 : 900;
  for (const c of D.cards as any[]) {
    if (t < c.t0 || t >= c.t1) continue;
    const u = back(clamp((t - c.t0) / 0.35)); const o = 1 - clamp((t - c.t1 + 0.3) / 0.3); const key = c.k + c.t0;
    const center = (y: number, extra: any = {}) => ({position: 'absolute', top: y, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, ...extra} as any);
    if (c.k === 'title' && !v) out.push(<AbsoluteFill key={key} style={{opacity: o}}><div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center'}}>
      <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12), transform: `scale(${u})`}}>{D.title[0]}</div>
      <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12), transform: `scale(${back(clamp((t - c.t0 - 0.15) / 0.35))})`}}>{D.title[1]}</div>
      <div style={{...F, fontSize: 130, color: '#ffd23f', ...stroke('#111', 14), transform: `scale(${back(clamp((t - c.t0 - 0.3) / 0.35))})`}}>{D.title[2]}</div></div></AbsoluteFill>);
    if (c.k === 'stats') out.push(<AbsoluteFill key={key}><div style={center(topY, {padding: '16px 34px', ...box, borderRadius: 18, border: '5px solid #111', textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{...F, fontSize: 40, color: '#1e63d6'}}>{fmtS(S.has, {h: D.hostName.toUpperCase()})}</div>
      <div style={{...F, fontSize: v ? 76 : 88, color: '#111', lineHeight: 1}}>{nf(D.hp)}</div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f'}}>{S.people}</div></div></AbsoluteFill>);
    if (c.k === 'unit') out.push(<AbsoluteFill key={key}><div style={center(topY, {padding: '14px 30px', ...box, borderRadius: 18, border: '5px solid #111', textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{...F, fontSize: v ? 50 : 58, color: '#111'}}>1 <PersonSvg size={v ? 56 : 64} col="#2f8f2f" /> = {nf(D.nper)} {S.people}</div>
      <div style={{...F, fontSize: 34, color: '#555'}}>{fmtS(S.icons, {n: nf(Math.floor(D.ni * clamp((t - c.t0) / 2.2)))})}</div></div></AbsoluteFill>);
    if (c.k === 'comment') out.push(<AbsoluteFill key={key}><div style={center(topY, {padding: '16px 30px', ...box, background: '#ffd23f', borderRadius: 18, border: '5px solid #111', textAlign: 'center', width: v ? 900 : undefined, transform: `translateX(-50%) rotate(-2deg) scale(${u})`})}>
      <div style={{...F, fontSize: 50, color: '#111'}}>{S.guess} 🤔</div>
      <div style={{...F, fontSize: 28, color: '#111'}}>{S.guess2}</div></div></AbsoluteFill>);
    if (c.k === 'round') out.push(<AbsoluteFill key={key}><div style={center(mid, {padding: '14px 44px 20px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', minWidth: v ? 0 : 620, width: v ? 940 : undefined})}>
      <div style={{...F, fontSize: 40, color: '#1e63d6'}}>{c.a}</div>
      <div style={{...F, fontSize: c.b.length > 18 ? 62 : 78, color: '#111', lineHeight: 1}}>{c.b}</div></div></AbsoluteFill>);
    if (c.k === 'nofit') { const dk = clamp((t - c.t0) / 0.3) * o; out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.35 * dk})`}} /><div style={center(v ? 520 : 118, {padding: '14px 36px 18px', ...box, border: '6px solid #111', boxShadow: '0 9px 0 #111', borderRadius: 20, textAlign: 'center', whiteSpace: 'nowrap'})}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}><Img src={flagSrc(c.c)} style={{width: 84, height: 56, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} /><div style={{...F, fontSize: c.a.length > 14 ? 50 : 60, color: '#e53935', lineHeight: 1}}>{c.a.toUpperCase()}: {S.nofit}</div></div>
      <div style={{...F, fontSize: v ? 38 : 40, color: '#111', marginTop: 6}}>{fmtS(S.over, {x: nf(c.over)})}</div>{c.first && <div style={{...F, fontSize: 28, color: '#2f8f2f'}}>{fmtS(S.onlyLeft, {x: nf(c.left)})}</div>}</div></AbsoluteFill>); }
    if (c.k === 'answer') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.4 * o})`}} /><div style={center(v ? 600 : 290, {padding: '20px 50px 26px', ...box, border: '7px solid #111', boxShadow: '0 10px 0 #111', borderRadius: 24, textAlign: 'center', whiteSpace: v ? 'normal' : 'nowrap', width: v ? 960 : undefined})}>
      <div style={{...F, fontSize: 44, color: '#1e63d6'}}>{S.answer}</div>
      <div style={{...F, fontSize: v ? 120 : 150, color: '#2fae3a', lineHeight: 1, ...stroke('#111', 6)}}>{c.n} {S.countries}</div>
      <div style={{...F, fontSize: 46, color: '#111'}}>{fmtS(S.answerSub, {h: D.hostName.toUpperCase()})}</div></div></AbsoluteFill>);
    if (c.k === 'cont') { const rows = D.contRows as [string, number][]; const mx = Math.max(...rows.map((r) => r[1]));
      out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.4 * o})`}} /><div style={center(v ? 480 : 150, {width: cw, padding: '18px 34px 24px', ...box, border: '6px solid #111', borderRadius: 22})}>
        <div style={{...F, fontSize: 46, color: '#111', textAlign: 'center', marginBottom: 10}}>{fmtS(S.fromT, {n: D.answerN})}</div>
        {rows.map(([k, n], i) => { const g = eOut(clamp((t - c.t0 - 0.3 - i * 0.12) / 0.6)); return (<div key={k} style={{display: 'flex', alignItems: 'center', gap: 12, height: 52}}>
          <div style={{...F, fontSize: 26, width: 320, color: '#111'}}>{S.cont[k] || k}</div>
          <div style={{flex: 1, height: 32, background: '#eee', borderRadius: 8, border: '3px solid #111', overflow: 'hidden'}}><div style={{width: `${(n / mx) * 100 * g}%`, height: '100%', background: CONTC[k] || '#888'}} /></div>
          <div style={{...F, fontSize: 30, width: 50, textAlign: 'right'}}>{Math.round(n * g)}</div></div>); })}
      </div></AbsoluteFill>); }
    if (c.k === 'final') out.push(<AbsoluteFill key={key}><AbsoluteFill style={{background: `rgba(15,25,45,${0.5 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: v ? 700 : 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12)}}>{S.finalA}</div>
      <div style={{...F, fontSize: v ? 96 : 112, color: '#ffd23f', ...stroke('#111', 14)}}>{S.finalB}</div>
      <div style={{...F, fontSize: 50, color: '#fff', ...stroke('#111', 6), marginTop: 6}}>{S.comment}</div></div></AbsoluteFill>);
  }
  for (const c of D.call as any[]) {
    if (t < c.t0 || t >= c.t1) continue; const u = back(clamp((t - c.t0) / 0.3)); const o = 1 - clamp((t - c.t1 + 0.3) / 0.3);
    out.push(<div key={'c' + c.t0} style={{position: 'absolute', top: v ? 520 : 120, left: '50%', opacity: o, transform: `translateX(-50%) rotate(-1.5deg) scale(${u})`, padding: '10px 26px', borderRadius: 14, background: '#7be07b', border: '4px solid #111', boxShadow: '0 6px 0 #111', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{...F, fontSize: 46, color: '#111'}}>{S.allfit}</div><div style={{...F, fontSize: 30, color: '#111'}}>{fmtS(S.room, {x: nf(c.left)})}</div></div>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const PopFit: React.FC<{v?: boolean; tt?: number; noHud?: boolean; short?: boolean}> = ({v = false, tt, noHud = false, short = false}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = tt !== undefined ? tt : f / fps;
  const W = v ? 1080 : 1920, H = v ? 1920 : 1080;
  if (short && v) { const s = D.vcam.s; const [ox, oy] = so(0 / s, (1770 - H / 2) / s); STAGE = [D.vcam.x + ox, D.vcam.y + oy]; } else STAGE = null;
  return (<AbsoluteFill style={{background: '#4fa3df'}}><MapCanvas t={t} W={W} H={H} VS={1} fc={v} />{!noHud && <Hud t={t} v={v} />}{!short && <Cards t={t} v={v} />}</AbsoluteFill>);
};
export const popFrames = (fps: number) => Math.round(D.dur * fps);
