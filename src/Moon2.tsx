// Who Would Rule the Moon? V2 — detailed stylised Moon globe that unwraps into a Mollweide map, 7 phases, rockets, alliances, final count
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES} from './PolyWorld';
import {MAINCOL, CODE as CODE_AR} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/moon2.json';

type Tex = {w: number; h: number; d: Uint8ClampedArray};
const fh = delayRender('moon2-assets');
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; });
const toTex = (im: HTMLImageElement): Tex | null => { if (!im.width) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d')!; x.drawImage(im, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data}; };
let MOLL: HTMLImageElement | null = null, EARTHIMG: HTMLImageElement | null = null, EQ4: Tex | null = null, EQ2: Tex | null = null;
let EUFLAG: HTMLCanvasElement | null = null;
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  loadImg(staticFile('moon2/moon_moll.jpg')).then((i) => { MOLL = i; }),
  loadImg(staticFile('moon2/moon_eq4k.jpg')).then((i) => { EQ4 = toTex(i); }),
  loadImg(staticFile('moon2/moon_eq2k.jpg')).then((i) => { EQ2 = toTex(i); }),
  loadImg(staticFile('earth2k.jpg')).then((i) => { EARTHIMG = i; }),
  loadImg(staticFile('wflags/eu.svg')).then((i) => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; c.getContext('2d')!.drawImage(i, 0, 0, 900, 600); EUFLAG = c; }),
]).then(() => continueRender(fh)).catch(() => continueRender(fh));

const D: any = DJ;
const W = 1920, H = 1080;
const OX = D.OX, OY = D.OY, MW = D.MW, MH = D.MH;
const ECX = OX + MW / 2, ECY = OY + MH / 2, EA = MW / 2, EB = MH / 2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const CT: any[] = D.countries; const NC = CT.length;
const COL = CT.map((c) => (c.c === 'EU' ? '#1f3c9c' : MAINCOL[c.k] || '#888'));
const FLAG = (c: number) => (CT[c].c === 'EU' ? EUFLAG : flagK(CT[c].k));
const POLYS: number[][][] = D.polys; const NCELL = POLYS.length;
const TL: number[][][] = D.tl; const EDGES: number[][] = D.edges;
const IN = D.intro; const T0 = D.T0;
const ADJ: number[][] = Array.from({length: NCELL}, () => []);
for (const e of EDGES) { ADJ[e[0]].push(e[1]); ADJ[e[1]].push(e[0]); }
const CBX = POLYS.map((pl) => [Math.min(...pl.map((p) => p[0])), Math.min(...pl.map((p) => p[1])), Math.max(...pl.map((p) => p[0])), Math.max(...pl.map((p) => p[1]))]);
const CCX = POLYS.map((pl) => pl.reduce((a, p) => a + p[0], 0) / pl.length), CCY = POLYS.map((pl) => pl.reduce((a, p) => a + p[1], 0) / pl.length);
const interior = (own: Int16Array) => {
  const dist = new Int16Array(NCELL).fill(-1); const q: number[] = [];
  for (let i = 0; i < NCELL; i++) { if (own[i] < 0) continue; let edge = ADJ[i].length < 3; for (const j of ADJ[i]) if (own[j] !== own[i]) { edge = true; break; } if (edge) { dist[i] = 0; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of ADJ[i]) if (own[j] === own[i] && dist[j] < 0) { dist[j] = dist[i] + 1; q.push(j); } }
  const best = new Int32Array(NC).fill(-1);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (best[o] < 0 || dist[i] > dist[best[o]]) best[o] = i; }
  return best;
};
const ELL = (() => { if (typeof Path2D === 'undefined') return null as any; const p = new Path2D(); p.ellipse(ECX, ECY, EA, EB, 0, 0, Math.PI * 2); return p; })();

// ---------- camera (kept inside the oval map) ----------
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  const s = st.s * 0.985; let cx = st.x, cy = st.y;
  if (s > 1.02) {
    const hw = W / 2 / s, hh = H / 2 / s;
    cx = clamp(cx, ECX - EA - 20 + hw, ECX + EA + 20 - hw); cy = clamp(cy, ECY - EB - 20 + hh, ECY + EB + 20 - hh);
    if (2 * hw > MW + 40) cx = ECX; if (2 * hh > MH + 40) cy = ECY;
    // keep the view centre inside a shrunken ellipse so we never stare at empty space
    const a2 = Math.max(1, EA - hw * 0.62), b2 = Math.max(1, EB - hh * 0.62);
    const dx = (cx - ECX) / a2, dy = (cy - ECY) / b2, r = Math.hypot(dx, dy);
    if (r > 1) { cx = ECX + (cx - ECX) / r; cy = ECY + (cy - ECY) / r; }
  }
  return {cx, cy, s};
};
const toScr = (cam: any, x: number, y: number) => [(x - cam.cx) * cam.s + W / 2, (y - cam.cy) * cam.s + H / 2];

// ---------- ownership ----------
let CELLP: Path2D[] | null = null;
const cellP = () => {
  if (!CELLP) CELLP = POLYS.map((pl) => { const p = new Path2D(); pl.forEach(([x, y], i) => (i ? p.lineTo(x + OX, y + OY) : p.moveTo(x + OX, y + OY))); p.closePath(); return p; });
  return CELLP;
};
const WG: number[] = D.w;
const ownerAt = (t: number) => {
  const own = new Int16Array(NCELL).fill(-1); const since = new Float32Array(NCELL);
  for (let i = 0; i < NCELL; i++) { const tl = TL[i]; for (let q = 0; q < tl.length; q++) { if (tl[q][0] <= t) { own[i] = tl[q][1]; since[i] = tl[q][0]; } else break; } }
  return {own, since};
};
const shareOf = (own: Int16Array) => { const s = new Float64Array(NC); let tot = 0; for (let i = 0; i < NCELL; i++) if (own[i] >= 0) { s[own[i]] += WG[i]; tot += WG[i]; } return {s, tot}; };

// ---------- stars ----------
const STARS = Array.from({length: 560}, (_, i) => [hash(i * 3 + 1) * 3200 - 640, hash(i * 3 + 2) * 2000 - 460, 0.4 + 1.6 * Math.pow(hash(i * 3 + 3), 3), hash(i * 7)]);
const drawSpace = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, zs = 1) => {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.5, 1300); g.addColorStop(0, '#16203d'); g.addColorStop(1, '#04060d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, ph] of STARS) {
    let X = ((x - px) % 3200 + 3200) % 3200 - 640, Y = ((y - py) % 2000 + 2000) % 2000 - 460;
    X = W / 2 + (X - W / 2) * zs; Y = H / 2 + (Y - H / 2) * zs;
    if (X < -5 || X > W + 5 || Y < -5 || Y > H + 5) continue;
    ctx.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph * 20)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};

// ---------- rocket ----------
const drawRocket = (ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, sc: number, c: number, flame: number, t: number) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  if (flame > 0) {
    const L = (14 + 10 * Math.abs(Math.sin(t * 40 + c))) * flame;
    const fg = ctx.createLinearGradient(0, 18, 0, 18 + L); fg.addColorStop(0, '#fff6c2'); fg.addColorStop(0.4, '#ffb21e'); fg.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-6, 17); ctx.quadraticCurveTo(0, 18 + L * 1.25, 6, 17); ctx.closePath(); ctx.fill();
  }
  const col = COL[c];
  ctx.fillStyle = col; ctx.strokeStyle = '#151515'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, 2); ctx.lineTo(s * 17, 18); ctx.lineTo(s * 8, 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const body = new Path2D(); body.moveTo(0, -32); body.quadraticCurveTo(10, -20, 9, -8); body.lineTo(9, 15); body.lineTo(-9, 15); body.lineTo(-9, -8); body.quadraticCurveTo(-10, -20, 0, -32); body.closePath();
  ctx.fillStyle = '#f5f5f2'; ctx.fill(body);
  ctx.save(); ctx.clip(body); ctx.fillStyle = col; ctx.fillRect(-12, -34, 24, 16);
  const fl = FLAG(c); if (fl) drawCover(ctx, fl, -9, 1, 18, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(3, -34, 8, 50); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = '#151515'; ctx.stroke(body);
  ctx.beginPath(); ctx.arc(0, -8, 4.2, 0, Math.PI * 2); ctx.fillStyle = '#7fd0ff'; ctx.fill(); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#666'; ctx.fillRect(-5, 15, 10, 3);
  ctx.restore();
};
const EARTH_SCR = [150, 930];

// ---------- earth (intro) ----------
const drawEarthMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const upU = ease(clamp((t - IN.up) / 2.2));
  const z = 1.0 + 0.1 * clamp(t / IN.up);
  ctx.save(); ctx.globalAlpha = 1 - clamp((upU - 0.6) / 0.4);
  ctx.translate(W / 2, H / 2 + upU * 1150); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = '#3f93d4'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const heat = clamp((t - 0.3) / 3.0) * 0.45;
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox; if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const fl = flagK(p.k); ctx.save(); ctx.clip(p.path); ctx.fillStyle = MAINCOL[p.k] || '#ccc'; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (fl) drawCover(ctx, fl, b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (heat > 0) { ctx.fillStyle = `rgba(220,30,30,${heat})`; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4); }
    ctx.restore(); ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke(p.path);
  }
  const dens = clamp(t / 3.5); const nd = Math.floor(dens * 1500); const MT = ctx.getTransform();
  for (let i = 0; i < nd; i++) {
    const p = PIECES[Math.floor(hash(i * 13 + 5) * PIECES.length)]; if (!p || !p.path) continue; const b = p.bbox;
    if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const x = (b[0] + (b[2] - b[0]) * hash(i * 7 + 1)) / 4, y = (b[1] + (b[3] - b[1]) * hash(i * 7 + 2)) / 4;
    { const q = MT.transformPoint({x, y}); if (!ctx.isPointInPath(p.path, q.x, q.y)) continue; }
    ctx.fillStyle = 'rgba(20,20,20,0.75)'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

// ---------- detailed globe that unwraps into the Mollweide map ----------
let OFF: HTMLCanvasElement | null = null;
const LX = -0.45, LY = 0.38, LZ = 0.81;
const renderGlobe = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, k: number, lon0: number, shadeK: number) => {
  const T = rx < 400 && EQ2 ? EQ2 : EQ4 || EQ2; if (!T) return;
  const x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(W, Math.ceil(cx + rx + 1)), y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(H, Math.ceil(cy + ry + 1));
  const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  if (!OFF) { OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; }
  const oc = OFF.getContext('2d')!; const img = oc.createImageData(w, h); const o = img.data;
  const tw = T.w, th = T.h, td = T.d; const PI = Math.PI, aa = Math.min(rx, ry);
  for (let py = 0; py < h; py++) {
    const v = (y0 + py + 0.5 - cy) / ry; if (v <= -1 || v >= 1) continue;
    const thM = Math.asin(-v); const latM = Math.asin(clamp((2 * thM + Math.sin(2 * thM)) / PI, -1, 1)); const cM = Math.cos(thM);
    const latO = Math.asin(-v); const lat = latO + (latM - latO) * k;
    const tyf = (0.5 - lat / PI) * (th - 1); const ty = Math.max(0, Math.min(th - 1, Math.round(tyf)));
    const row = ty * tw;
    for (let px = 0; px < w; px++) {
      const u = (x0 + px + 0.5 - cx) / rx; const r2 = u * u + v * v; if (r2 >= 1) continue;
      const z = Math.sqrt(1 - r2);
      const lonO = Math.atan2(u, z); const lonM = (PI * u) / Math.max(cM, 1e-4);
      const lon = (lonO + lon0) * (1 - k) + lonM * k;
      let tx = Math.round(((lon / (2 * PI) + 0.5) % 1 + 1) % 1 * (tw - 1));
      const si = (row + tx) * 4; const di = (py * w + px) * 4;
      let sh = 1;
      if (shadeK > 0) { const lam = Math.max(0, u * LX + -v * LY + z * LZ); sh = 1 - shadeK * (0.62 - 0.62 * Math.pow(lam, 0.75)) ; }
      o[di] = td[si] * sh; o[di + 1] = td[si + 1] * sh; o[di + 2] = td[si + 2] * sh;
      o[di + 3] = 255 * clamp((1 - Math.sqrt(r2)) * aa * 1.2);
    }
  }
  oc.clearRect(0, 0, w, h); oc.putImageData(img, 0, 0);
  ctx.drawImage(OFF, 0, 0, w, h, x0, y0, w, h);
};
const drawEarthIcon = (ctx: CanvasRenderingContext2D, t: number, a: number) => {
  if (a <= 0) return; const [x, y] = EARTH_SCR; const R = Math.max(1, 56 * back(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 2);
  const hg = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.35); hg.addColorStop(0, 'rgba(110,180,255,0.5)'); hg.addColorStop(1, 'rgba(110,180,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, R * 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.save(); ctx.clip();
  if (EARTHIMG) { const iw = EARTHIMG.width, ih = EARTHIMG.height; const off = ((t * 0.02) % 1) * iw; ctx.drawImage(EARTHIMG, off, 0, iw / 2, ih, x - R, y - R, 2 * R, 2 * R); if (off + iw / 2 > iw) ctx.drawImage(EARTHIMG, 0, 0, iw / 2, ih, x - R + (iw - off) / (iw / 2) * 2 * R, y - R, 2 * R, 2 * R); }
  const sg = ctx.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); sg.addColorStop(0, 'rgba(255,255,255,0.15)'); sg.addColorStop(0.75, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = sg; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = '24px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText('EARTH', x, y + R + 28); ctx.fillStyle = '#fff'; ctx.fillText('EARTH', x, y + R + 28);
  ctx.restore();
};
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, angry: boolean, c: number) => {
  const blink = ((t + c * 0.7) % 4.3) < 0.12 ? 0.15 : 1; const gap = e * 0.95;
  for (const sgn of [-1, 1]) {
    const ex = x + sgn * gap * 0.8, ey = y; const ry = e * 0.8 * blink;
    ctx.beginPath(); ctx.ellipse(ex, ey, e * 0.55, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(2, e * 0.13); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = e * 0.3; const lk = Math.sin(t * 0.7 + c) * e * 0.12; ctx.beginPath(); ctx.arc(ex + lk, ey + e * 0.08, pr, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + lk - pr * 0.35, ey - pr * 0.3, pr * 0.32, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    if (angry) { ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2.5, e * 0.18); ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.moveTo(ex - sgn * e * 0.55, ey - e * 1.05); ctx.lineTo(ex + sgn * e * 0.4, ey - e * 0.7); ctx.stroke(); }
  }
};
const drawCrown = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-30, 10); ctx.lineTo(-34, -22); ctx.lineTo(-15, -4); ctx.lineTo(0, -30); ctx.lineTo(15, -4); ctx.lineTo(34, -22); ctx.lineTo(30, 10); ctx.closePath();
  ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke();
  for (const [cx, cy] of [[-34, -22], [0, -30], [34, -22]]) { ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.restore();
};
const drawMoonTex = (ctx: CanvasRenderingContext2D) => {
  if (!MOLL) { ctx.fillStyle = '#c8c6be'; ctx.fill(ELL); return; }
  ctx.save(); ctx.clip(ELL); ctx.drawImage(MOLL, OX, OY, MW, MH); ctx.restore();
};

// ---------- main draw ----------
const drawAll = (ctx: CanvasRenderingContext2D, t: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const inMap = t >= IN.flat;
  const cam = camAt(t);
  // intro zoom: stars rush outward while we dive toward the Moon
  const zU = ease(clamp((t - IN.zoom) / (IN.flat - IN.zoom)));
  drawSpace(ctx, t, inMap ? (cam.cx - 960) * 0.25 : t * 6, inMap ? (cam.cy - 540) * 0.25 : 0, inMap ? 1 : 1 + 0.5 * zU);
  if (t < IN.up + 2.6) drawEarthMap(ctx, t);
  if (t >= IN.up && t < IN.flat + 0.3) {
    const rise = eOut(clamp((t - IN.up) / 2.0));
    const cx = 960, cy0 = 520 + (1 - rise) * 900;
    const R0 = 335;
    // zoom: radius grows to the map's half-height, then the globe unwraps into the oval
    const zr = ease(clamp((t - IN.zoom) / 0.9)); const k = ease(clamp((t - IN.zoom - 0.5) / (IN.flat - IN.zoom - 0.5)));
    const ry = R0 + (EB * 0.985 - R0) * zr, rx = ry + (EA * 0.985 - ry) * k;
    const cy = cy0 + (540 - cy0) * zr;
    const lon0 = -0.9 * (1 - ease(clamp((t - IN.up) / (IN.zoom + 0.5 - IN.up))));
    // halo
    ctx.save(); const hg = ctx.createRadialGradient(cx, cy, ry * 0.95, cx, cy, ry * 1.3); hg.addColorStop(0, `rgba(190,205,255,${0.28 * (1 - k)})`); hg.addColorStop(1, 'rgba(190,205,255,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.3, ry * 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    renderGlobe(ctx, cx, cy, rx, ry, k, lon0, 1 - k);
    if (k > 0.98 && t < IN.flat + 0.3) { ctx.save(); ctx.globalAlpha = clamp((t - IN.flat + 0.2) / 0.3); ctx.restore(); }
    // decorative launches from Earth
    if (t >= IN.go && t < IN.zoom + 0.4) {
      for (let r = 0; r < 9; r++) {
        const t0 = IN.go + r * 0.42, u2 = clamp((t - t0) / 2.2); if (u2 <= 0 || u2 >= 1) continue;
        const c = [0, 1, 2, 3, 4, 14, 17, 5, 9][r]; const a = (r / 9) * Math.PI * 1.3 - 0.9;
        const ex = cx + Math.cos(a) * ry * 0.75, ey = cy + Math.sin(a) * ry * 0.65;
        const sx = EARTH_SCR[0], sy = EARTH_SCR[1]; const kk = eOut(u2);
        const qx = (sx + ex) / 2 - 120, qy = Math.min(sy, ey) - 200;
        const bx = (1 - kk) * (1 - kk) * sx + 2 * (1 - kk) * kk * qx + kk * kk * ex, by = (1 - kk) * (1 - kk) * sy + 2 * (1 - kk) * kk * qy + kk * kk * ey;
        const dx = 2 * (1 - kk) * (qx - sx) + 2 * kk * (ex - qx), dy = 2 * (1 - kk) * (qy - sy) + 2 * kk * (ey - qy);
        drawRocket(ctx, bx, by, Math.atan2(dy, dx) + Math.PI / 2, 1.1, c, 1, t);
      }
    }
  }
  if (t >= IN.up + 0.8 && t < IN.zoom + 0.6) drawEarthIcon(ctx, t, clamp((t - IN.up - 0.8) / 0.6) * (1 - clamp((t - IN.zoom) / 0.5)));
  if (!inMap) return;
  // ---------------- moon map ----------------
  ctx.save(); ctx.setTransform(cam.s, 0, 0, cam.s, W / 2 - cam.cx * cam.s, H / 2 - cam.cy * cam.s);
  ctx.save(); ctx.shadowColor = 'rgba(190,205,255,0.45)'; ctx.shadowBlur = 46 * cam.s; ctx.fillStyle = '#9aa0b0'; ctx.fill(ELL); ctx.restore();
  drawMoonTex(ctx);
  const {own, since} = ownerAt(t); const CP = cellP();
  const rankCard = (D.cards as any[]).find((c) => c.k === 'rank' && t >= c.t0 && t < c.t1);
  const paths: (Path2D | null)[] = new Array(NC).fill(null); const fresh = new Path2D(); let nf = 0;
  const BB = Array.from({length: NC}, () => [1e9, 1e9, -1e9, -1e9]);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (!paths[o]) paths[o] = new Path2D(); paths[o]!.addPath(CP[i]); if (t - since[i] < 0.35) { fresh.addPath(CP[i]); nf++; }
    const b = BB[o], cb = CBX[i]; if (cb[0] < b[0]) b[0] = cb[0]; if (cb[1] < b[1]) b[1] = cb[1]; if (cb[2] > b[2]) b[2] = cb[2]; if (cb[3] > b[3]) b[3] = cb[3]; }
  for (let c = 0; c < NC; c++) {
    const P = paths[c]; if (!P) continue; const fb = BB[c]; const fl = FLAG(c);
    ctx.save(); ctx.clip(P); ctx.fillStyle = COL[c]; ctx.fillRect(fb[0] + OX - 2, fb[1] + OY - 2, fb[2] - fb[0] + 4, fb[3] - fb[1] + 4);
    if (fl) { ctx.globalAlpha = 0.94; drawCover(ctx, fl, fb[0] + OX, fb[1] + OY, fb[2] - fb[0], fb[3] - fb[1]); }
    if (MOLL) { ctx.globalAlpha = 0.26; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(MOLL, OX, OY, MW, MH); }
    ctx.restore();
  }
  if (nf) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(fresh); }
  // borders: between countries (dark) and country/free land (dark, thinner); never along the map rim
  const bp = new Path2D(); const wp = new Path2D();
  for (const e of EDGES) { const a = own[e[0]], b = own[e[1]]; if (a === b) continue; const tgt = a >= 0 && b >= 0 ? bp : wp; tgt.moveTo(e[2] + OX, e[3] + OY); tgt.lineTo(e[4] + OX, e[5] + OY); }
  ctx.lineCap = 'round'; ctx.lineWidth = 2.6 / cam.s; ctx.strokeStyle = 'rgba(15,15,20,0.9)'; ctx.stroke(bp);
  ctx.lineWidth = 2.0 / cam.s; ctx.strokeStyle = 'rgba(25,25,30,0.75)'; ctx.stroke(wp);
  // oval rim
  ctx.lineWidth = 3 / cam.s; ctx.strokeStyle = 'rgba(235,240,255,0.75)'; ctx.stroke(ELL);
  if (rankCard && paths[rankCard.c]) {
    const u = clamp((t - rankCard.t0) / 0.4) * (1 - clamp((t - rankCard.t1 + 0.3) / 0.3));
    const m = new Path2D(); m.rect(OX - 60, OY - 60, MW + 120, MH + 120); m.addPath(paths[rankCard.c]!);
    ctx.save(); ctx.clip(ELL); ctx.fillStyle = `rgba(5,8,20,${0.55 * u})`; ctx.fill(m, 'evenodd'); ctx.restore();
    const fp = new Path2D(); for (const e of EDGES) { const a = own[e[0]] === rankCard.c, b = own[e[1]] === rankCard.c; if (a !== b) { fp.moveTo(e[2] + OX, e[3] + OY); fp.lineTo(e[4] + OX, e[5] + OY); } }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5 / cam.s; ctx.strokeStyle = `rgba(255,215,64,${u})`; ctx.stroke(fp); ctx.restore();
  }
  const activeWar = new Set<number>();
  for (const w of D.wars as any[]) { if (t < w.t0 - 0.2 || t > w.t1 + 0.6) continue; activeWar.add(w.a); activeWar.add(w.d); }
  for (let i = 0; i < NCELL; i++) {
    const age = t - since[i]; if (own[i] < 0 || age > 0.9 || TL[i].length < 2) continue;
    if (TL[i][0][0] >= since[i]) continue;
    // merges glow green-gold instead of exploding
    const prev = TL[i].filter((q) => q[0] < since[i]).pop(); const isMerge = (D.merges as any[]).some((m) => m.to === own[i] && prev && m.m.includes(prev[1]) && since[i] >= m.t0 - 0.01 && since[i] <= m.t1 + 0.05);
    const cx = CCX[i] + OX, cy = CCY[i] + OY;
    const u = age / 0.9; const r = (6 + 18 * eOut(u)) / Math.sqrt(cam.s) * 1.2;
    ctx.globalAlpha = (1 - u) * (isMerge ? 0.7 : 1); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    if (isMerge) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffe680'); g.addColorStop(1, 'rgba(255,230,120,0)'); }
    else { g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ff9b1f'); g.addColorStop(1, 'rgba(200,40,0,0)'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }
  for (let c = 0; c < NC; c++) {
    const L = CT[c].land; if (!L || t < L) continue; const [sx, sy] = CT[c].site; const X = sx + OX, Y = sy + OY;
    const du = (t - L) / 1.0; if (du < 1) { ctx.globalAlpha = 1 - du; ctx.strokeStyle = '#eee'; ctx.lineWidth = 3 / cam.s; ctx.beginPath(); ctx.ellipse(X, Y, (8 + 60 * eOut(du)) / cam.s * 1.5, (4 + 22 * eOut(du)) / cam.s * 1.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  ctx.restore();
  // faces + names (screen space)
  const acc = Array.from({length: NC}, () => [0, 0, 0]);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; acc[o][0] += CCX[i]; acc[o][1] += CCY[i]; acc[o][2] += 1; }
  const INT = interior(own);
  const leader = (D.cards as any[]).find((c) => (c.k === 'rank' && c.pos === 1) || c.k === 'final');
  const crownOn = leader && t >= (D.cards as any[]).find((c) => c.k === 'rank' && c.pos === 1)?.t0;
  const lead = crownOn ? (D.cards as any[]).find((c) => c.k === 'rank' && c.pos === 1).c : -1;
  for (let c = 0; c < NC; c++) {
    const n = acc[c][2]; if (n < 6) continue; const bi = INT[c]; if (bi < 0) continue; const bx = CCX[bi], by = CCY[bi];
    const [X, Y] = toScr(cam, bx + OX, by + OY); if (X < -100 || X > W + 100 || Y < -100 || Y > H + 100) continue;
    const e = clamp(Math.sqrt(n) * 1.1 * cam.s, 7, 34);
    drawFace(ctx, X, Y, e, t, activeWar.has(c), c);
    if (c === lead) drawCrown(ctx, X, Y - e * 1.7, clamp(e / 22, 0.6, 1.4) * back(clamp((t - (D.cards as any[]).find((q) => q.k === 'rank' && q.pos === 1).t0) / 0.5)));
    if (e > 10) { const nm = CT[c].n.toUpperCase(); ctx.font = `${Math.round(clamp(e * 0.95, 13, 30))}px Lilita`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.strokeText(nm, X, Y + e * 1.9); ctx.fillStyle = '#fff'; ctx.fillText(nm, X, Y + e * 1.9); }
  }
  for (const w of D.wars as any[]) {
    if (w.silent || t < w.t0 || t > w.t1) continue;
    const a = acc[w.a], d = acc[w.d]; if (a[2] < 1 || d[2] < 1) continue;
    const [ax, ay] = toScr(cam, a[0] / a[2] + OX, a[1] / a[2] + OY), [dx, dy] = toScr(cam, d[0] / d[2] + OX, d[1] / d[2] + OY);
    const u = clamp((t - w.t0) / 0.6); const ex = ax + (dx - ax) * 0.8 * eOut(u), ey = ay + (dy - ay) * 0.8 * eOut(u);
    const ang = Math.atan2(ey - ay, ex - ax);
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 10; ctx.stroke();
    ctx.translate(ex, ey); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -16); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
  }
  // rockets fall from the sky toward their landing site
  for (const [c, t0, tl] of D.rock as number[][]) {
    if (t < t0 || t > tl + 0.05) continue;
    const u = clamp((t - t0) / (tl - t0)); const [ex, ey] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    const side = c % 2 ? -1 : 1; const sx = ex + side * 420, sy = -140;
    let x, y, ang;
    if (u < 0.75) {
      const k = ease(u / 0.75); const tx = ex, ty = ey - 120; const qx = ex + side * 60, qy = Math.min(sy, ty) + 40;
      x = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * qx + k * k * tx; y = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * qy + k * k * ty;
      const dx = 2 * (1 - k) * (qx - sx) + 2 * k * (tx - qx), dy = 2 * (1 - k) * (qy - sy) + 2 * k * (ty - qy);
      // nose points along travel, then flips upright for the powered landing
      ang = Math.atan2(dy, dx) + Math.PI / 2; const fl = 1 - clamp((u - 0.62) / 0.13); ang = ang * fl;
      for (let q = 1; q < 10; q++) { const kk = Math.max(0, k - q * 0.025); const px = (1 - kk) * (1 - kk) * sx + 2 * (1 - kk) * kk * qx + kk * kk * tx, py = (1 - kk) * (1 - kk) * sy + 2 * (1 - kk) * kk * qy + kk * kk * ty; ctx.globalAlpha = 0.3 * (1 - q / 10); ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(px, py, 4 + q * 1.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else { const k = eOut((u - 0.75) / 0.25); x = ex; y = ey - 120 * (1 - k); ang = 0; }
    drawRocket(ctx, x, y - 22, ang, 1.5, c, u > 0.75 ? 1.4 : 0.8, t);
  }
  for (let c = 0; c < NC; c++) {
    const L = CT[c].land; if (!L || t < L) continue; const u = back(clamp((t - L - 0.1) / 0.4)); const [X, Y] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    if (X < -50 || X > W + 50 || Y < -50 || Y > H + 50) continue;
    const s = clamp(cam.s * 0.7, 0.55, 1.3) * u; const fl = FLAG(c);
    ctx.save(); ctx.translate(X, Y); ctx.scale(s, s); ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    if (fl) { const wv = Math.sin(t * 3 + c) * 1.5; drawCover(ctx, fl, 1, -34 + wv * 0.3, 24, 15); ctx.lineWidth = 1.5; ctx.strokeRect(1, -34 + wv * 0.3, 24, 15); }
    ctx.restore();
  }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawAll(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 5px 0 #111', borderRadius: 14} as const;
const nf = (v: number) => Math.round(v).toLocaleString('en-US');
const yearAt = (t: number) => { const K = D.yk as number[][]; if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return Math.floor(K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
const FlagI: React.FC<{c: number; w: number; h: number; b?: number}> = ({c, w, h, b = 3}) => <Img src={flagSrc(CT[c].c)} style={{width: w, height: h, objectFit: 'cover', border: `${b}px solid #111`, borderRadius: 5, flexShrink: 0}} />;
const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < T0 - 0.5) return null;
  const o = clamp((t - T0 + 0.5) / 0.5);
  const ph = (D.phases as any[]).filter((p) => t >= p[0] - 0.05).pop();
  const inFinal = t > D.tFull - 0.2;
  const {own} = ownerAt(t); const {s, tot} = shareOf(own);
  const top = Array.from({length: NC}, (_, c) => c).filter((c) => s[c] > 0).sort((a, b) => s[b] - s[a]).slice(0, 5);
  const pct = tot * 100;
  const po = ph ? clamp((t - ph[0] - 2.4) / 0.3) : 0;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {ph && <div style={{position: 'absolute', left: 20, top: 20, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px 6px 8px', ...box, background: '#111', border: '4px solid #ffd23f', boxShadow: '0 5px 0 #000', opacity: po, transform: `scale(${0.7 + 0.3 * back(po)})`, transformOrigin: 'left top'}}>
        <div style={{...F, fontSize: 22, color: '#111', background: '#ffd23f', borderRadius: 8, padding: '2px 10px'}}>PHASE {ph[1]}/7</div>
        <div style={{...F, fontSize: 24, color: '#fff', whiteSpace: 'nowrap'}}>{ph[2]}</div></div>}
      {top.length > 0 && !inFinal && <div style={{position: 'absolute', left: 20, top: 84, width: 268, padding: '8px 12px', ...box}}>
        <div style={{...F, fontSize: 20, color: '#111', marginBottom: 4}}>WHO RULES THE MOON?</div>
        {top.map((c, i) => <div key={c} style={{display: 'flex', alignItems: 'center', gap: 7, height: 30}}>
          <div style={{...F, fontSize: 18, width: 18, color: '#777'}}>{i + 1}</div>
          <FlagI c={c} w={32} h={21} b={2} />
          <div style={{...F, fontSize: 17, flex: 1, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{CT[c].c === 'EU' ? 'EU' : CT[c].n.toUpperCase()}</div>
          <div style={{...F, fontSize: 18, color: '#1e63d6'}}>{(s[c] * 100).toFixed(1)}%</div></div>)}
      </div>}
      {!inFinal && <div style={{position: 'absolute', right: 20, top: 20, width: 320, padding: '8px 16px 12px', ...box}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{...F, fontSize: 23, color: '#111'}}>🌕 MOON CLAIMED</div>
          <div style={{...F, fontSize: 30, color: '#111'}}>{yearAt(t)}</div></div>
        <div style={{position: 'relative', height: 28, marginTop: 4, borderRadius: 9, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden'}}>
          <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: pct > 90 ? '#ff9800' : '#43c943'}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 20, lineHeight: '23px', color: '#111'}}>{pct.toFixed(1)} %</div></div>
        <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 15, color: '#555', marginTop: 4}}>{nf(37930000 * Math.max(0, 1 - tot))} km² still free</div>
      </div>}
    </AbsoluteFill>);
};
const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  if (t < IN.up + 0.6) {
    const pop = 8e9 + 3e9 * eOut(clamp(t / 2.4)); const yr = 2025 + Math.round(35 * eOut(clamp(t / 2.4)));
    const o = 1 - clamp((t - IN.up) / 0.5);
    out.push(<div key="pop" style={{position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)', opacity: o, padding: '10px 34px 14px', ...box, textAlign: 'center'}}>
      <div style={{...F, fontSize: 30, color: '#1e63d6'}}>YEAR {yr}</div>
      <div style={{...F, fontSize: 64, color: '#111', lineHeight: 1}}>{nf(pop)}</div>
      <div style={{...F, fontSize: 24, color: '#555'}}>PEOPLE ON EARTH</div></div>);
    if (t >= 2.6) { const u = back(clamp((t - 2.6) / 0.35)); out.push(<div key="full" style={{position: 'absolute', top: 470, width: '100%', textAlign: 'center', transform: `rotate(-6deg) scale(${u})`, ...F, fontSize: 150, color: '#e53935', ...stroke('#fff', 10), opacity: o}}>EARTH IS FULL</div>); }
  }
  const card = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const u = back(clamp((t - t0) / 0.35)); const o = 1 - clamp((t - t1 + 0.3) / 0.3); out.push(<React.Fragment key={key}>{el(u, o)}</React.Fragment>); };
  card('title', IN.up + 0.9, IN.moon, (u, o) => <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12), lineHeight: 1}}>WHO WOULD RULE</div><div style={{...F, fontSize: 120, color: '#ffd23f', ...stroke('#111', 14), lineHeight: 1.05}}>THE MOON?</div></div>);
  card('e4', IN.moon + 0.3, IN.facts, (u, o) => <div style={{position: 'absolute', bottom: 46, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 36px', ...box, textAlign: 'center'}}>
    <div style={{...F, fontSize: 56, color: '#111'}}>🌕 37,930,000 km²</div><div style={{...F, fontSize: 32, color: '#2f8f2f'}}>BIGGER THAN ALL OF AFRICA</div></div>);
  card('m1', IN.facts, IN.who, (u, o) => <div style={{position: 'absolute', bottom: 46, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', gap: 14}}>
    {[['🪶', '1/6 GRAVITY'], ['💨', 'NO AIR'], ['🧊', 'ICE AT THE POLES'], ['☀️', '14-DAY DAYS']].map(([i, s2], k) => <div key={k} style={{padding: '10px 18px', ...box, ...F, fontSize: 30, color: '#111', whiteSpace: 'nowrap', transform: `scale(${back(clamp((t - IN.facts - k * 0.8) / 0.35))})`}}>{i} {s2}</div>)}</div>);
  card('who', IN.who, IN.go, (u, o) => <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 110, color: '#ffd23f', ...stroke('#111', 14)}}>WHO WILL RULE IT?</div></div>);
  card('go', IN.go, IN.zoom + 0.3, (u, o) => <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12)}}>🚀 28 COUNTRIES · 7 PHASES</div><div style={{...F, fontSize: 64, color: '#ffd23f', ...stroke('#111', 10)}}>ONLY ONE WINNER</div></div>);
  for (const c of D.cards as any[]) {
    if (c.k === 'mapintro') card('mi', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 30px', ...box, ...F, fontSize: 36, color: '#111', whiteSpace: 'nowrap'}}>🚀 LAND FIRST → CLAIM THE LAND AROUND YOU</div>);
    if (c.k === 'phase') card('ph' + c.n, c.t0, c.t1, (u, o) => <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 395, left: 0, right: 0, height: 290, background: 'linear-gradient(90deg, rgba(5,8,20,0) 0%, rgba(5,8,20,0.82) 22%, rgba(5,8,20,0.82) 78%, rgba(5,8,20,0) 100%)', transform: `scaleY(${clamp((t - c.t0) / 0.25)})`}} />
      <div style={{position: 'absolute', top: 410, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
        <div style={{display: 'inline-block', ...F, fontSize: 54, color: '#111', background: '#ffd23f', border: '5px solid #111', borderRadius: 14, padding: '2px 28px', boxShadow: '0 6px 0 #111'}}>PHASE {c.n}</div>
        <div style={{...F, fontSize: 118, color: '#fff', ...stroke('#111', 14), lineHeight: 1.15, whiteSpace: 'nowrap'}}>{c.title}</div>
        <div style={{display: 'flex', justifyContent: 'center', gap: 10, marginTop: 4}}>{[1, 2, 3, 4, 5, 6, 7].map((q) => <div key={q} style={{width: 46, height: 12, borderRadius: 6, border: '3px solid #111', background: q < c.n ? '#ffd23f' : q === c.n ? (Math.floor(t * 4) % 2 ? '#fff' : '#ffd23f') : '#555'}} />)}</div>
      </div></AbsoluteFill>);
    if (c.k === 'land') card('l' + c.t0 + c.c, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 34, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px', ...box}}>
      <FlagI c={c.c} w={90} h={60} />
      <div><div style={{...F, fontSize: 46, color: '#111', lineHeight: 1, whiteSpace: 'nowrap'}}>{CT[c.c].n.toUpperCase()} HAS LANDED</div>
        <div style={{...F, fontSize: 24, color: '#1e63d6'}}>COUNTRY #{c.n} ON THE MOON 🚀</div></div></div>);
    if (c.k === 'war') card('w' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#ffe3e0'}}>
      <FlagI c={c.a} w={72} h={48} />
      <div style={{...F, fontSize: 40, color: '#c62828', whiteSpace: 'nowrap'}}>⚔️ {CT[c.a].n.toUpperCase()} ATTACKS {CT[c.d].n.toUpperCase()}</div>
      <FlagI c={c.d} w={72} h={48} /></div>);
    if (c.k === 'merge') card('m' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#e3f5e1'}}>
      <FlagI c={c.d} w={72} h={48} />
      <div style={{...F, fontSize: 40, color: '#1b7a2a', whiteSpace: 'nowrap'}}>🤝 {CT[c.d].n.toUpperCase()} JOINS {CT[c.a].n.toUpperCase()}</div>
      <FlagI c={c.a} w={72} h={48} /></div>);
    if (c.k === 'union') card('un' + c.t0, c.t0, c.t1 + 0.8, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', ...box, background: '#e3ecff'}}>
      {(c.m as number[]).map((q, i) => <div key={q} style={{transform: `scale(${back(clamp((t - c.t0 - i * 0.25) / 0.3))})`}}><FlagI c={q} w={60} h={40} /></div>)}
      <div style={{...F, fontSize: 40, color: '#1f3c9c', whiteSpace: 'nowrap'}}>🤝 = EUROPEAN UNION</div>
      <div style={{transform: `scale(${back(clamp((t - c.t0 - 1.4) / 0.35))})`}}><FlagI c={c.a} w={72} h={48} /></div></div>);
    if (c.k === 'ww') card('ww', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 120, color: '#e53935', ...stroke('#111', 14)}}>MOON WORLD WAR</div></div>);
    if (c.k === 'update') card('u' + c.y, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '8px 30px', ...box, background: '#ffd23f', ...F, fontSize: 48, color: '#111'}}>📅 YEAR {c.y}</div>);
    if (c.k === 'count') card('cnt', c.t0, c.t1, (u, o) => {
      const rows = c.rows as number[][]; const mx = rows[0][1];
      return <div style={{position: 'absolute', left: '50%', top: 150, width: 860, opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '18px 26px 22px', ...box}}>
        <div style={{...F, fontSize: 44, color: '#111', textAlign: 'center', marginBottom: 8}}>🌕 FINAL COUNT · YEAR 2100</div>
        {rows.map(([q, p], i) => { const g = eOut(clamp((t - c.t0 - 0.3 - i * 0.12) / 1.6)); return <div key={q} style={{display: 'flex', alignItems: 'center', gap: 12, height: 62}}>
          <FlagI c={q} w={66} h={44} />
          <div style={{...F, fontSize: 30, width: 260, color: '#111', whiteSpace: 'nowrap'}}>{CT[q].n.toUpperCase()}</div>
          <div style={{flex: 1, height: 34, background: '#eee', border: '3px solid #111', borderRadius: 9, overflow: 'hidden'}}><div style={{width: `${(p / mx) * 100 * g}%`, height: '100%', backgroundImage: `url(${flagSrc(CT[q].c)})`, backgroundSize: 'cover', backgroundPosition: 'left center', borderRight: g > 0.02 ? '3px solid #111' : 'none'}} /></div>
          <div style={{...F, fontSize: 32, width: 96, textAlign: 'right', color: '#1e63d6'}}>{(p * g).toFixed(1)}%</div></div>; })}
      </div>; });
    if (c.k === 'rank') card('r' + c.pos, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', right: 40, top: 40, opacity: o, transform: `scale(${u})`, transformOrigin: 'right top', padding: '14px 30px 20px', ...box, textAlign: 'center', minWidth: 430, background: c.pos === 1 ? '#fff7d6' : '#fff'}}>
      {c.pos === 1 && <div style={{...F, fontSize: 44, color: '#fff', background: '#e53935', border: '4px solid #111', borderRadius: 10, padding: '0 16px', marginBottom: 6}}>👑 NEW LEADER</div>}
      <div style={{...F, fontSize: 90, color: c.pos === 1 ? '#e0a100' : '#1e63d6', lineHeight: 1}}>#{c.pos}</div>
      <FlagI c={c.c} w={150} h={100} b={4} />
      <div style={{...F, fontSize: 50, color: '#111', lineHeight: 1.1, whiteSpace: 'nowrap'}}>{CT[c.c].n.toUpperCase()}</div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f'}}>{c.pct.toFixed(1)}% OF THE MOON</div>
      <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 22, color: '#555'}}>{nf(c.km)} km²</div></div>);
    if (c.k === 'final') card('fin', c.t0, c.t1 + 1, (u) => <AbsoluteFill><AbsoluteFill style={{background: `rgba(5,8,20,${0.55 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 100, color: '#fff', ...stroke('#111', 12)}}>WHO WOULD REALLY</div>
      <div style={{...F, fontSize: 120, color: '#ffd23f', ...stroke('#111', 14)}}>RULE THE MOON?</div>
      <div style={{...F, fontSize: 50, color: '#fff', ...stroke('#111', 6)}}>👇 COMMENT! 👇</div></div></AbsoluteFill>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const Moon2: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#04060d'}}><MapCanvas t={t} /><Hud t={t} /><Cards t={t} /></AbsoluteFill>); };
export const moon2Frames = (fps: number) => Math.round(D.dur * fps);
