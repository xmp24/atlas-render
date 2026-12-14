// Who Would Rule the Moon? V4 (V3 + Jordi's V4 fixes: no Earth intro, smoothed faces, full outlines, whole flags) — flat cartoon Moon with a face that unwraps into an organic rectangular map,
// seas as dead zones, buildings that grow everywhere, rocket strikes, unions, top-5 count.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/moon5.json';

type Tex = {w: number; h: number; d: Uint8ClampedArray};
const fh = delayRender("moon5-assets");
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; });
const toTex = (im: HTMLImageElement): Tex | null => { if (!im.width) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d')!; x.drawImage(im, 0, 0); return {w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data}; };
let MAPIMG: HTMLImageElement | null = null, EARTHIMG: HTMLImageElement | null = null, EQ: Tex | null = null;
const VFLAG: Record<string, HTMLCanvasElement> = {};
const VURL: Record<string, string> = {};
const fsvg = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const coverOn = (x: CanvasRenderingContext2D, im: CanvasImageSource & {width: number; height: number}, X: number, Y: number, w: number, h: number) => { const iw = (im as any).naturalWidth || im.width, ih = (im as any).naturalHeight || im.height; const s = Math.max(w / iw, h / ih); x.drawImage(im, X + (w - iw * s) / 2, Y + (h - ih * s) / 2, iw * s, ih * s); };
// V5: the flag keeps its proportions (at most 1.15x stretch), covers the smoothed core box of the territory and its edge
// pixels are extended outwards (clamp-to-edge), so odd-shaped territories are filled without a giant or deformed flag
const drawFit = (ctx: CanvasRenderingContext2D, img: any, x: number, y: number, w: number, h: number) => {
  if (!img) return; const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (!iw || !ih || w <= 0 || h <= 0) return;
  const A = w / h, F = iw / ih; const r = Math.max(1 / 1.15, Math.min(1.15, A / F)); const G = F * r;
  let dw: number, dh: number; if (G > A) { dh = h; dw = h * G; } else { dw = w; dh = w / G; }
  const X = x + (w - dw) / 2, Y = y + (h - dh) / 2, E = 3000, i2 = 2;
  ctx.drawImage(img, X, Y, dw, dh);
  ctx.drawImage(img, i2, 0, 1, ih, X - E, Y, E + 0.6, dh); ctx.drawImage(img, iw - i2 - 1, 0, 1, ih, X + dw - 0.6, Y, E, dh);
  ctx.drawImage(img, 0, i2, iw, 1, X, Y - E, dw, E + 0.6); ctx.drawImage(img, 0, ih - i2 - 1, iw, 1, X, Y + dh - 0.6, dw, E);
  ctx.drawImage(img, i2, i2, 1, 1, X - E, Y - E, E + 0.6, E + 0.6); ctx.drawImage(img, iw - i2 - 1, i2, 1, 1, X + dw - 0.6, Y - E, E, E + 0.6);
  ctx.drawImage(img, i2, ih - i2 - 1, 1, 1, X - E, Y + dh - 0.6, E + 0.6, E); ctx.drawImage(img, iw - i2 - 1, ih - i2 - 1, 1, 1, X + dw - 0.6, Y + dh - 0.6, E, E);
};
const star = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); };
const makeUnionFlags = async () => {
  const L = await Promise.all(['in', 'id', 'eu'].map((c) => loadImg(fsvg(c))));
  const [inn, idd, eu] = L;
  // India + Indonesia: diagonal split + emblem
  { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d')!;
    x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(900, 0); x.lineTo(0, 600); x.closePath(); x.clip(); coverOn(x, inn, 0, 0, 900, 600); x.restore();
    x.save(); x.beginPath(); x.moveTo(900, 0); x.lineTo(900, 600); x.lineTo(0, 600); x.closePath(); x.clip(); coverOn(x, idd, 0, 0, 900, 600); x.restore();
    x.beginPath(); x.moveTo(900, 0); x.lineTo(0, 600); x.lineWidth = 22; x.strokeStyle = '#111'; x.stroke();
    x.beginPath(); x.arc(450, 300, 150, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 22; x.strokeStyle = '#111'; x.stroke();
    x.strokeStyle = '#0a3aa8'; x.lineWidth = 10; x.beginPath(); x.arc(450, 300, 95, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; x.beginPath(); x.moveTo(450, 300); x.lineTo(450 + Math.cos(a) * 95, 300 + Math.sin(a) * 95); x.lineWidth = 4; x.stroke(); }
    VFLAG.II = c; VURL.II = c.toDataURL('image/png'); }
  { const c = document.createElement('canvas'); c.width = 900; c.height = 600; coverOn(c.getContext('2d')!, eu, 0, 0, 900, 600); VFLAG.EU = c; VURL.EU = fsvg('eu'); }
};
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  loadImg(staticFile('moon4/moon_map.jpg')).then((i) => { MAPIMG = i; }),
  loadImg(staticFile('moon4/moon_eq.jpg')).then((i) => { EQ = toTex(i); }),
  loadImg(staticFile('earth2k.jpg')).then((i) => { EARTHIMG = i; }),
  makeUnionFlags(),
]).then(() => continueRender(fh)).catch(() => continueRender(fh));

const D: any = DJ;
const W = 1920, H = 1080;
const OX = D.OX, OY = D.OY, MW = D.MW, MH = D.MH;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const CT: any[] = D.countries; const NC = CT.length;
const VCOL: Record<string, string> = {EU: '#1f3c9c', II: '#ff8f1f'};
const COL = CT.map((c) => VCOL[c.c] || MAINCOL[c.k] || '#888');
const FLAG = (c: number): any => VFLAG[CT[c].c] || flagK(CT[c].k);
const POLYS: number[][][] = D.polys; const NCELL = POLYS.length;
const TL: number[][][] = D.tl; const EDGES: number[][] = D.edges; const CEN: number[][] = D.cen;
const IN = D.intro; const T0 = D.T0;
const ADJ: number[][] = Array.from({length: NCELL}, () => []);
for (const e of EDGES) { if (!ADJ[e[0]].includes(e[1])) { ADJ[e[0]].push(e[1]); ADJ[e[1]].push(e[0]); } }
const CST: number[] = D.cst;
const CEDGES: number[][] = D.cedges; const FTR: Record<string, [number, number[]][]> = D.ftr; const OHZ: number = D.ohz;
const trackAt = (c: number, t: number): number[] | null => {
  const segs = FTR[String(c)]; if (!segs) return null;
  for (const [s0, a] of segs) { const n = a.length / 7; const u = (t - s0) * OHZ; if (u < 0 || u > n - 1 + 0.6) continue;
    const k = Math.min(n - 1, Math.floor(u)), k2 = Math.min(n - 1, k + 1), f = clamp(u - k); const o: number[] = [];
    for (let q = 0; q < 7; q++) o.push(a[k * 7 + q] + (a[k2 * 7 + q] - a[k * 7 + q]) * f); return o; }
  return null;
};
const FADE = 0.55;
const LASTBOX: Record<number, number[]> = {};
// smoothed flag box from the track (centred moving average computed in build5.py); remembered after a country disappears
const flagBox = (c: number, t: number, live: number[] | null): number[] | null => {
  const tr = trackAt(c, t); if (tr) { const b = [tr[3], tr[4], tr[5], tr[6]]; LASTBOX[c] = b; return b; }
  if (live && live[2] > live[0]) { const cx = (live[0] + live[2]) / 2, cy = (live[1] + live[3]) / 2, hw = Math.max(28, (live[2] - live[0]) / 2), hh = Math.max(19, (live[3] - live[1]) / 2); return [cx - hw, cy - hh, cx + hw, cy + hh]; }
  return LASTBOX[c] || null;
};
const CBX = POLYS.map((pl) => [Math.min(...pl.map((p) => p[0])), Math.min(...pl.map((p) => p[1])), Math.max(...pl.map((p) => p[0])), Math.max(...pl.map((p) => p[1]))]);
const mkPath = (pts: number[][], close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x + OX, y + OY) : p.moveTo(x + OX, y + OY))); if (close) p.closePath(); return p; };
const DOM = typeof Path2D !== 'undefined' ? mkPath(D.dom) : (null as any);
const COAST = typeof Path2D !== 'undefined' ? (() => { const p = new Path2D(); for (const r of D.coast as number[][][]) p.addPath(mkPath(r)); return p; })() : (null as any);
const interior = (own: Int16Array) => {
  const dist = new Int16Array(NCELL).fill(-1); const q: number[] = [];
  for (let i = 0; i < NCELL; i++) { if (own[i] < 0) continue; let edge = ADJ[i].length < 3 || CST[i] === 1; for (const j of ADJ[i]) if (own[j] !== own[i]) { edge = true; break; } if (edge) { dist[i] = 0; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of ADJ[i]) if (own[j] === own[i] && dist[j] < 0) { dist[j] = dist[i] + 1; q.push(j); } }
  const best = new Int32Array(NC).fill(-1);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (best[o] < 0 || dist[i] > dist[best[o]] || (dist[i] === dist[best[o]] && hash(i) > hash(best[o]))) best[o] = i; }
  return {best, dist};
};

// ---------- camera (kept over the landmass) ----------
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  // gentle drift so a held shot is never frozen
  const dk = clamp((t - IN.settle) / 3); // slow breathing camera: a held shot is never frozen
  const s = st.s * (1 + dk * (0.02 * Math.sin(t * 0.31) + 0.008 * Math.sin(t * 0.83))); let cx = st.x + dk * 10 * Math.sin(t * 0.19), cy = st.y + dk * 6 * Math.cos(t * 0.15);
  if (s > 1.02) {
    const hw = W / 2 / s, hh = H / 2 / s;
    cx = clamp(cx, OX - 110 + hw, OX + MW + 110 - hw); cy = clamp(cy, OY - 70 + hh, OY + MH + 70 - hh);
    if (2 * hw > MW + 60) cx = OX + MW / 2; if (2 * hh > MH + 60) cy = OY + MH / 2;
  } else { cx = OX + MW / 2 + (cx - OX - MW / 2) * 0.2; cy = OY + MH / 2 + (cy - OY - MH / 2) * 0.2; }
  return {cx, cy, s};
};
const toScr = (cam: any, x: number, y: number) => [(x - cam.cx) * cam.s + W / 2, (y - cam.cy) * cam.s + H / 2];

// ---------- ownership ----------
let CELLP: Path2D[] | null = null;
const cellP = () => { if (!CELLP) CELLP = POLYS.map((pl) => mkPath(pl)); return CELLP; };
const WG: number[] = D.w;
const DEL: Record<string, number> = {}; for (const [c, q, d] of (D.tdl as number[][])) DEL[c + '_' + q] = d;
const ETL: number[][] = TL.map((tl, i) => tl.map((e, q) => { let te = e[0] + (DEL[i + '_' + q] || 0); if (q + 1 < tl.length) te = Math.min(te, tl[q + 1][0] - 0.01); return te; }));
const ownerAt = (t: number) => {
  const own = new Int16Array(NCELL).fill(-1); const since = new Float32Array(NCELL); const prev = new Int16Array(NCELL).fill(-1);
  for (let i = 0; i < NCELL; i++) { const tl = TL[i], et = ETL[i]; for (let q = 0; q < tl.length; q++) { if (et[q] <= t) { prev[i] = own[i]; own[i] = tl[q][1]; since[i] = et[q]; } else break; } }
  return {own, since, prev};
};
const shareOf = (own: Int16Array) => { const s = new Float64Array(NC); let tot = 0; for (let i = 0; i < NCELL; i++) if (own[i] >= 0) { s[own[i]] += WG[i]; tot += WG[i]; } return {s, tot}; };

// ---------- stars ----------
const STARS = Array.from({length: 560}, (_, i) => [hash(i * 3 + 1) * 3200 - 640, hash(i * 3 + 2) * 2000 - 460, 0.4 + 1.6 * Math.pow(hash(i * 3 + 3), 3), hash(i * 7)]);
const drawSpace = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, zs = 1) => {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.5, 1300); g.addColorStop(0, '#1a2550'); g.addColorStop(1, '#060915');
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
  const upU = ease(clamp((t - IN.up) / 1.6));
  const z = 1.0 + 0.1 * clamp(t / IN.up);
  ctx.save(); ctx.globalAlpha = 1 - clamp((upU - 0.25) / 0.35);
  ctx.translate(W / 2, H / 2 + upU * 1150); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = '#3f93d4'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const heat = clamp((t - 0.6) / 1.6) * 0.5;
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox; if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const fl = flagK(p.k); ctx.save(); ctx.clip(p.path); ctx.fillStyle = MAINCOL[p.k] || '#ccc'; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (fl) drawCover(ctx, fl, b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (heat > 0) { ctx.fillStyle = `rgba(220,30,30,${heat})`; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4); }
    ctx.restore(); ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke(p.path);
  }
  const dens = clamp(t / 2.2); const nd = Math.floor(dens * 1500); const MT = ctx.getTransform();
  for (let i = 0; i < nd; i++) {
    const p = PIECES[Math.floor(hash(i * 13 + 5) * PIECES.length)]; if (!p || !p.path) continue; const b = p.bbox;
    if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const x = (b[0] + (b[2] - b[0]) * hash(i * 7 + 1)) / 4, y = (b[1] + (b[3] - b[1]) * hash(i * 7 + 2)) / 4;
    { const q = MT.transformPoint({x, y}); if (!ctx.isPointInPath(p.path, q.x, q.y)) continue; }
    ctx.fillStyle = 'rgba(20,20,20,0.75)'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

// ---------- flat cartoon globe that unwraps into the rectangular map ----------
let OFF: HTMLCanvasElement | null = null;
const LX = -0.5, LY = 0.42, LZ = 0.76;
// k=0 sphere (orthographic), k=1 rectangle (cylindrical equal-area). The outline morphs through a squircle.
const renderGlobe = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, k: number, lon0: number, shadeK: number) => {
  const T = EQ; if (!T) return;
  const x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(W, Math.ceil(cx + rx + 1)), y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(H, Math.ceil(cy + ry + 1));
  const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  if (!OFF) { OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; }
  const oc = OFF.getContext('2d')!; const img = oc.createImageData(w, h); const o = img.data;
  const tw = T.w, th = T.h, td = T.d; const PI = Math.PI; const p = 2 + 34 * k * k; const aa = Math.min(rx, ry);
  for (let py = 0; py < h; py++) {
    const v = (y0 + py + 0.5 - cy) / ry; if (v <= -1 || v >= 1) continue; const av = Math.abs(v);
    for (let px = 0; px < w; px++) {
      const u = (x0 + px + 0.5 - cx) / rx; const au = Math.abs(u);
      const np = Math.pow(Math.pow(au, p) + Math.pow(av, p), 1 / p); if (np >= 1) continue;
      const ne = Math.sqrt(u * u + v * v) || 1e-6; const sc = np / ne; const du = u * sc, dv = v * sc;
      const z = Math.sqrt(Math.max(0, 1 - du * du - dv * dv));
      const lonO = Math.atan2(du, z) + lon0, latO = Math.asin(clamp(-dv, -1, 1));
      const lonM = PI * u, latM = Math.asin(clamp(-v, -1, 1));
      const lon = lonO * (1 - k) + lonM * k, lat = latO * (1 - k) + latM * k;
      const ty = Math.max(0, Math.min(th - 1, Math.round((0.5 - lat / PI) * (th - 1))));
      const tx = Math.round((((lon / (2 * PI) + 0.5) % 1) + 1) % 1 * (tw - 1));
      const si = (ty * tw + tx) * 4; const di = (py * w + px) * 4;
      let sh = 1;
      if (shadeK > 0) { const lam = du * LX + -dv * LY + z * LZ; const toon = lam > 0.18 ? 1 : lam > -0.1 ? 0.86 : 0.74; const rim = np > 0.93 ? 0.9 : 1; sh = 1 - shadeK * (1 - toon * rim); }
      o[di] = td[si] * sh; o[di + 1] = td[si + 1] * sh; o[di + 2] = td[si + 2] * sh;
      o[di + 3] = 255 * clamp((1 - np) * aa * 1.2);
    }
  }
  oc.clearRect(0, 0, w, h); oc.putImageData(img, 0, 0);
  ctx.drawImage(OFF, 0, 0, w, h, x0, y0, w, h);
};
// countryball-style face for the Moon
const drawMoonFace = (ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, t: number, a: number) => {
  if (a <= 0) return;
  const scared = ease(clamp((t - IN.launch - 0.4) / 1.4)); const look = -0.35 * scared + 0.18 * Math.sin(t * 0.9) * (1 - scared) + 0.06 * Math.sin(t * 2.1) * scared;
  ctx.save(); ctx.globalAlpha = a;
  const blink = (t % 3.1) < 0.1 && scared < 0.5 ? 0.12 : 1;
  for (const s of [-1, 1]) {
    const ex = cx + s * R * 0.3, ey = cy - R * 0.12; const er = R * (0.17 + 0.03 * scared);
    ctx.beginPath(); ctx.ellipse(ex, ey, er * 0.82, er * 1.05 * blink, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = R * 0.028; ctx.strokeStyle = '#141414'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = er * (0.5 - 0.12 * scared);
    ctx.beginPath(); ctx.arc(ex + look * er * 0.6, ey + er * 0.12, pr, 0, Math.PI * 2); ctx.fillStyle = '#141414'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + look * er * 0.6 - pr * 0.35, ey + er * 0.12 - pr * 0.35, pr * 0.33, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    // brows: calm -> worried
    ctx.lineCap = 'round'; ctx.lineWidth = R * 0.035; ctx.strokeStyle = '#141414'; ctx.beginPath();
    const by = ey - er * 1.35; ctx.moveTo(ex - s * er * 0.9, by + er * 0.15 * (1 - scared) - er * 0.35 * scared); ctx.lineTo(ex + s * er * 0.6, by - er * 0.1 + er * 0.2 * scared); ctx.stroke();
  }
  // mouth: grin -> small worried "o"
  ctx.lineWidth = R * 0.03; ctx.strokeStyle = '#141414'; ctx.lineCap = 'round';
  if (scared < 0.5) { ctx.beginPath(); ctx.arc(cx, cy + R * 0.2, R * 0.16 * (1 - scared), 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.3, R * 0.07, R * 0.09, 0, 0, Math.PI * 2); ctx.fillStyle = '#5a2020'; ctx.fill(); ctx.stroke();
    const sw = (t * 0.8) % 1; ctx.globalAlpha = a * (1 - sw); ctx.beginPath(); const sx = cx + R * 0.58, sy = cy - R * 0.3 + sw * R * 0.25; ctx.moveTo(sx, sy - R * 0.08); ctx.quadraticCurveTo(sx + R * 0.06, sy + R * 0.02, sx, sy + R * 0.05); ctx.quadraticCurveTo(sx - R * 0.06, sy + R * 0.02, sx, sy - R * 0.08); ctx.fillStyle = '#8fd3ff'; ctx.fill(); ctx.lineWidth = R * 0.012; ctx.stroke(); }
  // blush
  ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#ff8a8a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.48, cy + R * 0.12, R * 0.09, R * 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
};
const drawEarthIcon = (ctx: CanvasRenderingContext2D, t: number, a: number) => {
  if (a <= 0) return; const [x, y] = EARTH_SCR; const R = Math.max(1, 56 * back(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 2);
  const hg = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.35); hg.addColorStop(0, 'rgba(110,180,255,0.5)'); hg.addColorStop(1, 'rgba(110,180,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, R * 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.save(); ctx.clip();
  if (EARTHIMG) { const iw = EARTHIMG.width, ih = EARTHIMG.height; const off = ((t * 0.02) % 1) * iw; ctx.drawImage(EARTHIMG, off, 0, iw / 2, ih, x - R, y - R, 2 * R, 2 * R); if (off + iw / 2 > iw) ctx.drawImage(EARTHIMG, 0, 0, iw / 2, ih, x - R + (iw - off) / (iw / 2) * 2 * R, y - R, 2 * R, 2 * R); }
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

// ---------- buildings (isometric cartoon models) ----------
const shade = (hex: string, f: number) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const m = (v: number) => Math.round(clamp(f > 0 ? v + (255 - v) * f : v * (1 + f), 0, 255)); return `rgb(${m(r)},${m(g)},${m(b)})`; };
const isoBox = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, d: number, h: number, top: string, left: string, right: string) => {
  // footprint diamond centred at (x,y); w along +x-axis, d along +y-axis (iso 2:1)
  const ax = w * 0.5, ay = w * 0.25, bx = d * 0.5, by = d * 0.25;
  const T = [[x, y - ay - by - h], [x + ax, y - by - h + ay - ay], [x + ax - bx, y + ay - by - h + by], [x - bx, y + by - h - ay + ay]];
  // left face
  ctx.beginPath(); ctx.moveTo(x - bx, y - ay + by); ctx.lineTo(x + ax - bx, y + by); ctx.lineTo(x + ax - bx, y + by - h); ctx.lineTo(x - bx, y - ay + by - h); ctx.closePath(); ctx.fillStyle = left; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + ax - bx, y + by); ctx.lineTo(x + ax, y); ctx.lineTo(x + ax, y - h); ctx.lineTo(x + ax - bx, y + by - h); ctx.closePath(); ctx.fillStyle = right; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - bx, y - ay + by - h); ctx.lineTo(x, y - ay - h); ctx.lineTo(x + ax, y - h); ctx.lineTo(x + ax - bx, y + by - h); ctx.closePath(); ctx.fillStyle = top; ctx.fill(); ctx.stroke();
  return T;
};
const drawBuilding = (ctx: CanvasRenderingContext2D, X: number, Y: number, S: number, type: number, col: string, grow: number, t: number, seed: number) => {
  // S = footprint size in px. grow 0..1 reveals the model bottom-up behind scaffolding
  ctx.save(); ctx.translate(X, Y);
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, S * 0.06); ctx.strokeStyle = '#1b1b22';
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(S * 0.08, S * 0.1, S * 0.62, S * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  const Hm = S * 1.4; const reveal = clamp(grow * 1.15);
  ctx.save(); ctx.beginPath(); ctx.rect(-S * 2, Hm * (1 - reveal) - Hm * 1.3 + S * 0.35, S * 4, Hm * 2.2); ctx.clip();
  const light = shade(col, 0.35), dark = shade(col, -0.3);
  if (type === 0) { // base dome hut
    isoBox(ctx, 0, S * 0.12, S * 1.0, S * 1.0, S * 0.12, '#cfd3da', '#9aa0ab', '#b5bac3');
    ctx.beginPath(); ctx.ellipse(0, -S * 0.02, S * 0.45, S * 0.22, 0, Math.PI, 0); ctx.arc(0, -S * 0.02, S * 0.45, 0, Math.PI, true); ctx.closePath();
    const g = ctx.createLinearGradient(-S * 0.4, -S * 0.5, S * 0.4, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b9c3d1'); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-S * 0.14, -S * 0.22, S * 0.1, 0, Math.PI * 2); ctx.fillStyle = '#7fd0ff'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(S * 0.12, -S * 0.2, S * 0.18, S * 0.2); ctx.strokeRect(S * 0.12, -S * 0.2, S * 0.18, S * 0.2);
  } else if (type === 1) { // rocket launch pad
    isoBox(ctx, 0, S * 0.15, S * 1.1, S * 1.1, S * 0.14, '#8d939e', '#5f646d', '#767b85');
    ctx.fillStyle = '#e0a12a'; ctx.fillRect(S * 0.2, -S * 1.05, S * 0.08, S * 1.1); ctx.strokeRect(S * 0.2, -S * 1.05, S * 0.08, S * 1.1);
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(S * 0.2, -S * 0.95 + k * S * 0.25); ctx.lineTo(S * 0.06, -S * 0.85 + k * S * 0.25); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-S * 0.06, -S * 1.25); ctx.quadraticCurveTo(S * 0.1, -S * 1.05, S * 0.08, -S * 0.75); ctx.lineTo(S * 0.08, -S * 0.05); ctx.lineTo(-S * 0.2, -S * 0.05); ctx.lineTo(-S * 0.2, -S * 0.75); ctx.quadraticCurveTo(-S * 0.22, -S * 1.05, -S * 0.06, -S * 1.25); ctx.closePath();
    ctx.fillStyle = '#f7f7f4'; ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(-S * 0.2, -S * 0.42, S * 0.28, S * 0.16); ctx.strokeRect(-S * 0.2, -S * 0.42, S * 0.28, S * 0.16);
    ctx.beginPath(); ctx.moveTo(-S * 0.06, -S * 1.25); ctx.quadraticCurveTo(S * 0.06, -S * 1.12, S * 0.07, -S * 1.0); ctx.lineTo(-S * 0.19, -S * 1.0); ctx.quadraticCurveTo(-S * 0.18, -S * 1.12, -S * 0.06, -S * 1.25); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.stroke();
  } else if (type === 2) { // habitat module (lying cylinder)
    isoBox(ctx, 0, S * 0.12, S * 1.2, S * 0.7, S * 0.1, '#cfd3da', '#9aa0ab', '#b5bac3');
    ctx.beginPath(); ctx.moveTo(-S * 0.55, -S * 0.25); ctx.lineTo(S * 0.35, -S * 0.02 - S * 0.25); ctx.arc(S * 0.35, -S * 0.27 + S * 0.25 - S * 0.25, S * 0.25, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-S * 0.55, S * 0.25 - S * 0.25 + S * 0.0); ctx.closePath();
    ctx.beginPath(); ctx.rect(-S * 0.55, -S * 0.55, S * 0.95, S * 0.5); ctx.fillStyle = '#eef1f5'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(S * 0.4, -S * 0.3, S * 0.12, S * 0.25, 0, 0, Math.PI * 2); ctx.fillStyle = '#c9d0da'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(-S * 0.55, -S * 0.36, S * 0.95, S * 0.1); ctx.strokeRect(-S * 0.55, -S * 0.36, S * 0.95, S * 0.1);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-S * 0.38 + k * S * 0.24, -S * 0.46, S * 0.05, 0, Math.PI * 2); ctx.fillStyle = (Math.floor(t * 2 + seed + k) % 5) ? '#ffe27a' : '#7fd0ff'; ctx.fill(); ctx.stroke(); }
  } else if (type === 3) { // mining rig / drill
    isoBox(ctx, 0, S * 0.15, S * 1.0, S * 1.0, S * 0.1, '#9b8b74', '#6e604d', '#84745f');
    ctx.beginPath(); ctx.moveTo(-S * 0.35, -S * 0.02); ctx.lineTo(0, -S * 1.15); ctx.lineTo(S * 0.35, -S * 0.02); ctx.moveTo(0, -S * 1.15); ctx.lineTo(0, -S * 0.02); ctx.lineWidth = Math.max(1.4, S * 0.08); ctx.strokeStyle = '#3a3a44'; ctx.stroke();
    ctx.lineWidth = Math.max(1, S * 0.06); ctx.strokeStyle = '#1b1b22';
    const bob = Math.sin(t * 6 + seed) * S * 0.08; ctx.fillStyle = col; ctx.fillRect(-S * 0.12, -S * 0.75 + bob, S * 0.24, S * 0.3); ctx.strokeRect(-S * 0.12, -S * 0.75 + bob, S * 0.24, S * 0.3);
    ctx.beginPath(); ctx.moveTo(-S * 0.05, -S * 0.45 + bob); ctx.lineTo(0, -S * 0.15 + bob); ctx.lineTo(S * 0.05, -S * 0.45 + bob); ctx.fillStyle = '#ddd'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(S * 0.45, S * 0.1, S * 0.22, S * 0.12, 0, Math.PI, 0); ctx.fillStyle = '#5d6b7a'; ctx.fill(); ctx.stroke();
  } else if (type === 4) { // radar dish
    isoBox(ctx, 0, S * 0.12, S * 0.8, S * 0.8, S * 0.25, '#cfd3da', '#9aa0ab', '#b5bac3');
    ctx.fillStyle = '#6b707a'; ctx.fillRect(-S * 0.05, -S * 0.6, S * 0.1, S * 0.5); ctx.strokeRect(-S * 0.05, -S * 0.6, S * 0.1, S * 0.5);
    const a = Math.sin(t * 0.8 + seed) * 0.6; ctx.save(); ctx.translate(0, -S * 0.7); ctx.rotate(-0.5 + a * 0.3); ctx.scale(Math.cos(a) * 0.7 + 0.3, 1);
    ctx.beginPath(); ctx.ellipse(0, 0, S * 0.5, S * 0.32, 0, 0, Math.PI * 2); ctx.fillStyle = '#f2f4f7'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, S * 0.3, S * 0.18, 0, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, S * 0.08); ctx.stroke();
    ctx.restore(); ctx.beginPath(); ctx.arc(0, -S * 0.7, S * 0.06, 0, Math.PI * 2); ctx.fillStyle = (Math.floor(t * 3 + seed) % 2) ? '#ff4d4d' : '#ffd23f'; ctx.fill();
  } else { // solar station
    for (let k = 0; k < 3; k++) {
      const px = -S * 0.5 + k * S * 0.42, py = S * 0.05 - k * S * 0.08;
      ctx.fillStyle = '#6b707a'; ctx.fillRect(px - S * 0.03, py - S * 0.28, S * 0.06, S * 0.28);
      ctx.beginPath(); ctx.moveTo(px - S * 0.22, py - S * 0.28); ctx.lineTo(px + S * 0.18, py - S * 0.42); ctx.lineTo(px + S * 0.26, py - S * 0.2); ctx.lineTo(px - S * 0.14, py - S * 0.06); ctx.closePath();
      ctx.fillStyle = '#2f5fd0'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - S * 0.02, py - S * 0.35); ctx.lineTo(px + S * 0.06, py - S * 0.13); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(0.8, S * 0.03); ctx.stroke(); ctx.lineWidth = Math.max(1, S * 0.06); ctx.strokeStyle = '#1b1b22';
    }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(S * 0.5, -S * 0.05, S * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // scaffolding + dust while it is being built
  if (grow < 1) {
    const sa = 1 - clamp((grow - 0.75) / 0.25);
    ctx.globalAlpha = sa; ctx.strokeStyle = '#d99a2b'; ctx.lineWidth = Math.max(1, S * 0.05);
    const top = -Hm * clamp(grow * 1.2) + S * 0.2;
    for (const sx of [-0.55, 0.55]) { ctx.beginPath(); ctx.moveTo(sx * S, S * 0.2); ctx.lineTo(sx * S, top); ctx.stroke(); }
    for (let yy = S * 0.2; yy > top; yy -= S * 0.3) { ctx.beginPath(); ctx.moveTo(-0.55 * S, yy); ctx.lineTo(0.55 * S, yy - S * 0.15); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 5; k++) { const u = clamp(grow * 1.4 - k * 0.08); if (u <= 0 || u >= 1) continue; const ang = hash(seed * 7 + k) * Math.PI * 2;
      ctx.globalAlpha = 0.55 * (1 - u); ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.arc(Math.cos(ang) * S * 0.7 * u, S * 0.15 + Math.sin(ang) * S * 0.25 * u, S * (0.12 + 0.25 * u), 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
};
const BLD: number[][] = D.bld; const STRK: number[][] = D.strk;
const WALLS: number[][] = D.walls; const TROOP: number[][] = D.troop;
const WUP = (D.wunits as number[][][]).map((pls) => { let len = 0, mx = 0, my = 0, n = 0; const p = typeof Path2D !== 'undefined' ? new Path2D() : (null as any);
  for (const pl of pls) { for (let q = 0; q + 1 < pl.length; q += 2) { if (p) (q ? p.lineTo(pl[q] + OX, pl[q + 1] + OY) : p.moveTo(pl[q] + OX, pl[q + 1] + OY)); mx += pl[q]; my += pl[q + 1]; n++; if (q + 3 < pl.length) len += Math.hypot(pl[q + 2] - pl[q], pl[q + 3] - pl[q + 1]); } }
  return {p, pls, len: len || 1, mx: mx / (n || 1), my: my / (n || 1)}; });
const explosion = (ctx: CanvasRenderingContext2D, X: number, Y: number, u: number, R: number) => {
  if (u < 0 || u > 1) return;
  const r = R * (0.3 + 0.9 * eOut(u)); ctx.globalAlpha = 1 - u;
  const g = ctx.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#ffb21e'); g.addColorStop(0.7, 'rgba(230,70,20,0.85)'); g.addColorStop(1, 'rgba(120,30,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.fill();
  if (u > 0.25) { ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.arc(X + r * 0.2, Y - r * 0.5 * u, r * 0.55, 0, Math.PI * 2); ctx.fill(); }
  // shockwave ring + debris
  ctx.globalAlpha = 0.7 * (1 - u); ctx.strokeStyle = '#fff2c4'; ctx.lineWidth = Math.max(1, R * 0.08 * (1 - u)); ctx.beginPath(); ctx.arc(X, Y, R * (0.4 + 1.3 * eOut(u)), 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1 - u; ctx.fillStyle = '#3b3530';
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + X * 0.01; const d = R * 1.1 * eOut(u); ctx.beginPath(); ctx.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.7 - R * 0.6 * u * (1 - u) * 4, Math.max(1, R * 0.07), 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
};

// ---------- main draw ----------
const drawAll = (ctx: CanvasRenderingContext2D, t: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // V5 intro: slow rise, gentle push-in, few rockets, then ONE continuous morph: the globe grows to the map's height
  // and the flat map is revealed from the globe outwards (crossfade), everything zooming the same way. No squash, no pop.
  const ZD = IN.flat - IN.zoom;                       // 2.6 s
  const zU = ease(clamp((t - IN.zoom) / 1.3));        // globe growth
  const rev = ease(clamp((t - IN.zoom - 1.0) / 1.4)); // map reveal (starts once the globe has grown)
  const sett = ease(clamp((t - IN.zoom - 1.0) / (IN.settle - IN.zoom - 1.0)));
  const zMap = 1.07 - 0.07 * sett;                     // shared slow settle zoom
  const inMap = t >= IN.zoom + 1.0;
  const cam0 = camAt(t);
  const cam = t < IN.settle + 0.05 ? {cx: OX + MW / 2, cy: OY + MH / 2, s: zMap} : cam0;
  drawSpace(ctx, t, inMap ? (cam.cx - 960) * 0.25 + t * 2 : t * 3, inMap ? (cam.cy - 540) * 0.25 : t * 0.6, t < IN.zoom ? 1 + 0.05 * clamp(t / IN.zoom) : 1.05);
  let GL: number[] | null = null;
  if (t < IN.flat + 0.1) {
    const rise = ease(clamp((t - IN.up) / 3.4));
    const push = 1 + 0.08 * ease(clamp((t - 1.0) / Math.max(1, IN.zoom - 1.0)));
    const R0 = 330 * push; const cx0 = 960, cy0 = 560 + (1 - rise) * 760;
    const Rt = (MH / 2) * zMap;
    const ry = R0 + (Rt - R0) * zU; const rx = ry;
    const cx = cx0, cy = cy0 + (540 - cy0) * zU;
    const lon0 = -0.4 * (1 - ease(clamp(t / IN.zoom)));
    const ga = 1 - ease(clamp((t - IN.zoom - 1.6) / 0.8));
    if (inMap) GL = [cx, cy, rx, ry, lon0];
    if (!inMap) { ctx.save(); ctx.globalAlpha = ga;
    const hg = ctx.createRadialGradient(cx, cy, ry * 0.95, cx, cy, ry * 1.3); hg.addColorStop(0, `rgba(200,215,255,${0.3 * (1 - zU)})`); hg.addColorStop(1, 'rgba(190,205,255,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.3, ry * 1.3, 0, 0, Math.PI * 2); ctx.fill();
    renderGlobe(ctx, cx, cy, rx, ry, 0, lon0, 1 - zU);
    ctx.beginPath(); ctx.arc(cx, cy, ry, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = '#2a2f3d'; ctx.globalAlpha = ga * (1 - zU); ctx.stroke();
    ctx.restore(); }
    drawMoonFace(ctx, cx, cy, ry, t, (1 - clamp((t - IN.zoom) / 0.6)) * clamp((t - IN.up - 1.2) / 1.0));
    // a few rockets, launched one by one, slow arcs
    for (let r = 0; r < 6; r++) {
      const t0 = IN.launch + r * 0.55, u2 = clamp((t - t0) / 2.5); if (u2 <= 0 || u2 >= 1) continue;
      const c = [0, 1, 2, 3, 4, 17][r]; const a = (r / 6) * Math.PI * 1.2 - 0.85;
      const ex = cx + Math.cos(a) * ry * 0.8, ey = cy + Math.sin(a) * ry * 0.7;
      const sx = EARTH_SCR[0], sy = EARTH_SCR[1]; const kk = ease(u2);
      const qx = (sx + ex) / 2 - 120, qy = Math.min(sy, ey) - 200;
      const bx = (1 - kk) * (1 - kk) * sx + 2 * (1 - kk) * kk * qx + kk * kk * ex, by = (1 - kk) * (1 - kk) * sy + 2 * (1 - kk) * kk * qy + kk * kk * ey;
      const dx = 2 * (1 - kk) * (qx - sx) + 2 * kk * (ex - qx), dy = 2 * (1 - kk) * (qy - sy) + 2 * kk * (ey - qy);
      ctx.save(); ctx.globalAlpha = clamp(u2 * 6) * clamp((1 - u2) * 8); drawRocket(ctx, bx, by, Math.atan2(dy, dx) + Math.PI / 2, 0.95, c, 1, t); ctx.restore();
    }
  }
  if (t >= IN.launch - 1.2 && t < IN.zoom + 0.8) drawEarthIcon(ctx, t, clamp((t - IN.launch + 1.2) / 0.8) * (1 - clamp((t - IN.zoom) / 0.6)));
  if (!inMap) return;
  const mapA = 1;
  if (rev < 1) { // reveal the flat map from the globe outwards
    ctx.save(); const k = rev; const ery = (MH / 2) * zMap * (1 + 0.65 * k), erx = (MH / 2) * zMap * (1 + (MW / MH * 1.45 - 1) * k);
    ctx.beginPath(); ctx.ellipse(960, 540, erx, ery, 0, 0, Math.PI * 2); ctx.clip();
  }
  // ---------------- moon map ----------------
  ctx.save(); ctx.globalAlpha = mapA; ctx.setTransform(cam.s, 0, 0, cam.s, W / 2 - cam.cx * cam.s, H / 2 - cam.cy * cam.s);
  ctx.save(); ctx.shadowColor = 'rgba(190,205,255,0.5)'; ctx.shadowBlur = 40 * cam.s; ctx.fillStyle = '#c9c3b4'; ctx.fill(DOM); ctx.restore();
  ctx.save(); ctx.clip(DOM); if (MAPIMG) ctx.drawImage(MAPIMG, OX, OY, MW, MH); ctx.restore();
  const {own, since, prev} = ownerAt(t); const CP = cellP();
  const rankCard = (D.cards as any[]).find((c) => c.k === 'rank' && t >= c.t0 && t < c.t1);
  const paths: (Path2D | null)[] = new Array(NC).fill(null); const fresh = new Path2D(); let nf = 0;
  const BB = Array.from({length: NC}, () => [1e9, 1e9, -1e9, -1e9]);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (!paths[o]) paths[o] = new Path2D(); paths[o]!.addPath(CP[i]); if (t - since[i] < 0.3) { fresh.addPath(CP[i]); nf++; }
    const b = BB[o], cb = CBX[i]; if (cb[0] < b[0]) b[0] = cb[0]; if (cb[1] < b[1]) b[1] = cb[1]; if (cb[2] > b[2]) b[2] = cb[2]; if (cb[3] > b[3]) b[3] = cb[3]; }
  for (let c = 0; c < NC; c++) {
    const P = paths[c]; if (!P) continue; const fb = flagBox(c, t, BB[c]); const fl = FLAG(c);
    ctx.save(); ctx.clip(P); ctx.fillStyle = COL[c]; ctx.fillRect(BB[c][0] + OX - 2, BB[c][1] + OY - 2, BB[c][2] - BB[c][0] + 4, BB[c][3] - BB[c][1] + 4);
    if (fl) { ctx.globalAlpha = 0.95 * mapA; drawFit(ctx, fl, fb[0] + OX - 1, fb[1] + OY - 1, fb[2] - fb[0] + 2, fb[3] - fb[1] + 2); }
    if (MAPIMG) { ctx.globalAlpha = 0.2 * mapA; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(MAPIMG, OX, OY, MW, MH); }
    ctx.restore();
    // cover hairline gaps between the country's own cells
    ctx.save(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(0,0,0,0)'; ctx.restore();
  }
  // progressive conquest: each newly taken cell fades from the old owner's flag to the new one
  { const fp: (Path2D | null)[] = new Array(NC).fill(null); const fa: number[] = new Array(NC).fill(0);
    for (let i = 0; i < NCELL; i++) { const age = t - since[i]; if (own[i] < 0 || prev[i] < 0 || age >= FADE) continue; const p = prev[i]; if (!fp[p]) fp[p] = new Path2D(); fp[p]!.addPath(CP[i]); fa[p] = Math.max(fa[p], 1 - age / FADE); }
    for (let p = 0; p < NC; p++) { if (!fp[p]) continue;
      for (const [lo, hi] of [[0.66, 1.01], [0.33, 0.66], [0, 0.33]]) {
        const sub = new Path2D(); let any = false;
        for (let i = 0; i < NCELL; i++) { if (prev[i] !== p || own[i] < 0) continue; const age = t - since[i]; if (age >= FADE) continue; const a = 1 - age / FADE; if (a >= lo && a < hi) { sub.addPath(CP[i]); any = true; } }
        if (!any) continue; const fb = flagBox(p, t, null); const fl = FLAG(p);
        ctx.save(); ctx.clip(sub); ctx.globalAlpha = (lo + hi) / 2 * mapA; ctx.fillStyle = COL[p]; ctx.fillRect(OX - 50, OY - 50, MW + 100, MH + 100);
        if (fl && fb) drawFit(ctx, fl, fb[0] + OX, fb[1] + OY, fb[2] - fb[0], fb[3] - fb[1]);
        ctx.restore();
      } } }
  if (nf) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff'; ctx.fill(fresh); ctx.globalAlpha = 1; }
  // borders: thick dark line between countries, thinner one toward free land; the coast stays navy
  const bp = new Path2D();
  for (const e of EDGES) { const a = own[e[0]], b = own[e[1]]; if (a === b) continue;
    bp.moveTo(e[2] + OX, e[3] + OY); for (let q = 4; q + 1 < e.length; q += 2) bp.lineTo(e[q] + OX, e[q + 1] + OY); }
  for (const e of CEDGES) { if (own[e[0]] < 0) continue;
    bp.moveTo(e[1] + OX, e[2] + OY); for (let q = 3; q + 1 < e.length; q += 2) bp.lineTo(e[q] + OX, e[q + 1] + OY); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.0 / cam.s; ctx.strokeStyle = '#1c3f73'; ctx.stroke(COAST);
  ctx.lineWidth = 3.2 / cam.s; ctx.strokeStyle = 'rgba(240,244,255,0.85)'; ctx.stroke(DOM);
  ctx.lineWidth = 6.2 / cam.s; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke(bp);
  ctx.lineWidth = 4.2 / cam.s; ctx.strokeStyle = '#0d0d14'; ctx.stroke(bp);
  // ---------- V5: border walls (built segment by segment, blown up in attacks) ----------
  { const full = new Path2D(); let nfull = 0; const ww = Math.max(6.0 / cam.s, 3.4);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const w of WALLS) {
      const [tb, tx, u, side, war, h] = w; if (t < tb || t > tx + 0.8) continue;
      const P = WUP[u];
      if (t < tx) {
        const g = clamp((t - tb) / 0.45);
        if (g >= 1) { full.addPath(P.p); nfull++; continue; }
        // partial wall + builder dust at the head
        const L = P.len * g; let acc = 0; const pp = new Path2D(); let hx = 0, hy = 0;
        for (const pl of P.pls) { for (let q = 0; q + 3 < pl.length; q += 2) { const dx = pl[q + 2] - pl[q], dy = pl[q + 3] - pl[q + 1]; const sl = Math.hypot(dx, dy); if (acc >= L) break; const f = Math.min(1, (L - acc) / (sl || 1)); pp.moveTo(pl[q] + OX, pl[q + 1] + OY); hx = pl[q] + OX + dx * f; hy = pl[q + 1] + OY + dy * f; pp.lineTo(hx, hy); acc += sl; } }
        ctx.lineWidth = ww + 2.4 / cam.s; ctx.strokeStyle = '#22232b'; ctx.stroke(pp); ctx.lineWidth = ww; ctx.strokeStyle = '#a7adb6'; ctx.stroke(pp);
        ctx.globalAlpha = 0.6 * (1 - g); ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(hx, hy, (3 + 5 * g) / Math.sqrt(cam.s) * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COL[side]; ctx.globalAlpha = 1; ctx.fillRect(hx - 1.6 / cam.s * 2, hy - 1.6 / cam.s * 2, 6.4 / cam.s, 6.4 / cam.s);
        continue;
      }
      // destroyed: broken pieces fly apart, fade out
      const u2 = (t - tx) / 0.8; ctx.globalAlpha = 1 - u2;
      ctx.setLineDash([2.2, 3.2]); ctx.lineDashOffset = u2 * 6; ctx.lineWidth = ww; ctx.strokeStyle = war ? '#5b5f66' : '#a7adb6'; ctx.stroke(P.p); ctx.setLineDash([]);
      if (war && h % 3 === 0) { ctx.globalAlpha = 1; explosion(ctx, P.mx + OX, P.my + OY, u2, 16 / Math.sqrt(cam.s)); }
      ctx.globalAlpha = 1;
    }
    if (nfull) {
      ctx.lineWidth = ww + 2.4 / cam.s; ctx.strokeStyle = '#22232b'; ctx.stroke(full);
      ctx.lineWidth = ww; ctx.strokeStyle = '#a7adb6'; ctx.stroke(full);
      ctx.setLineDash([ww * 0.5, ww * 0.5]); ctx.lineWidth = ww * 0.45; ctx.strokeStyle = '#e4e7ec'; ctx.stroke(full); ctx.setLineDash([]);
    }
    ctx.restore(); }
  if (rankCard && paths[rankCard.c]) {
    const u = clamp((t - rankCard.t0) / 0.35) * (1 - clamp((t - rankCard.t1 + 0.3) / 0.3));
    const m = new Path2D(); m.rect(OX - 80, OY - 80, MW + 160, MH + 160); m.addPath(paths[rankCard.c]!);
    ctx.save(); ctx.clip(DOM); ctx.fillStyle = `rgba(5,8,20,${0.55 * u})`; ctx.fill(m, 'evenodd'); ctx.restore();
    const fp = new Path2D(); for (const e of EDGES) { const a = own[e[0]] === rankCard.c, b = own[e[1]] === rankCard.c; if (a !== b) { fp.moveTo(e[2] + OX, e[3] + OY); for (let q = 4; q + 1 < e.length; q += 2) fp.lineTo(e[q] + OX, e[q + 1] + OY); } }
    for (const e of CEDGES) { if (own[e[0]] !== rankCard.c) continue; fp.moveTo(e[1] + OX, e[2] + OY); for (let q = 3; q + 1 < e.length; q += 2) fp.lineTo(e[q] + OX, e[q + 1] + OY); }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5 / cam.s; ctx.strokeStyle = `rgba(255,215,64,${u})`; ctx.stroke(fp); ctx.restore();
  }
  const activeWar = new Set<number>();
  for (const w of D.wars as any[]) { if (t < w.t0 - 0.2 || t > w.t1 + 0.6) continue; activeWar.add(w.a); activeWar.add(w.d); }
  // conquest bursts (war) / golden glow (unions)
  for (let i = 0; i < NCELL; i++) {
    const age = t - since[i]; if (own[i] < 0 || age > 0.9 || prev[i] < 0) continue;
    const isMerge = (D.merges as any[]).some((m) => m.to === own[i] && m.m.includes(prev[i]));
    const cx = CEN[i][0] + OX, cy = CEN[i][1] + OY;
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
  // ---------- buildings (screen space, sorted back to front) ----------
  const bs = clamp(15 * Math.pow(cam.s, 0.85), 10, 34);
  const vis: number[][] = [];
  for (let k = 0; k < BLD.length; k++) {
    const [b0, b1, cell, ty] = BLD[k]; if (t < b0 || (b1 >= 0 && t > b1 + 0.9)) continue;
    const [X, Y] = toScr(cam, CEN[cell][0] + OX, CEN[cell][1] + OY); if (X < -60 || X > W + 60 || Y < -80 || Y > H + 60) continue;
    vis.push([Y, X, k]);
  }
  // watchtowers on the walls
  for (let k = 0; k < WALLS.length; k++) { const [tb, tx, u, side, war, h] = WALLS[k]; if (h % 5 !== 0 || t < tb + 0.2 || t > tx + 0.9) continue;
    const P = WUP[u]; const [X, Y] = toScr(cam, P.mx + OX, P.my + OY); if (X < -60 || X > W + 60 || Y < -80 || Y > H + 60) continue; vis.push([Y, X, -(k + 1)]); }
  vis.sort((a, b) => a[0] - b[0]);
  ctx.save(); ctx.globalAlpha = 1;
  for (const [Y, X, k] of vis) {
    if (k < 0) { const [tb, tx, u, side, war] = WALLS[-k - 1]; const ts = bs * 0.62;
      if (t >= tx) { if (war) explosion(ctx, X, Y - ts, (t - tx) / 0.9, ts * 2.2); continue; }
      const g = clamp((t - tb - 0.2) / 0.7); ctx.save(); ctx.translate(X, Y); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, ts * 0.07); ctx.strokeStyle = '#1b1b22';
      const hh = ts * 1.5 * eOut(g); isoBox(ctx, 0, 0, ts * 0.8, ts * 0.8, hh, '#c9ced6', '#8d939e', '#a9aeb7');
      isoBox(ctx, 0, -hh, ts * 1.05, ts * 1.05, ts * 0.22 * g, shade(COL[side], 0.2), shade(COL[side], -0.3), COL[side]);
      if (g > 0.6) { ctx.beginPath(); ctx.moveTo(0, -hh - ts * 0.3); ctx.lineTo(0, -hh - ts * 1.0); ctx.stroke(); const fl = FLAG(side); if (fl) { const wv = Math.sin(t * 3 + tb) * 0.06; ctx.save(); ctx.transform(1, wv, 0, 1, 0, 0); drawCover(ctx, fl, 0, -hh - ts * 1.0, ts * 0.6, ts * 0.38); ctx.restore(); } }
      ctx.restore(); continue; }
    const [b0, b1, cell, ty] = BLD[k]; const o = own[cell];
    if (b1 >= 0 && t >= b1) { const u = (t - b1) / 0.9; explosion(ctx, X, Y - bs * 0.3, u, bs * 1.6); ctx.globalAlpha = 0.7 * (1 - u); ctx.fillStyle = '#3b3b42'; ctx.beginPath(); ctx.ellipse(X, Y, bs * 0.5, bs * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; continue; }
    const grow = clamp((t - b0) / 0.9);
    drawBuilding(ctx, X, Y, bs, ty, o >= 0 ? COL[o] : '#999', grow, t, k);
  }
  ctx.restore();
  // ---------- rocket strikes ----------
  for (const s of STRK) {
    const [s0, s1, x0, y0, x1, y1, a] = s; if (t < s0 || t > s1 + 0.7) continue;
    const [A0, A1] = toScr(cam, x0 + OX, y0 + OY), [B0, B1] = toScr(cam, x1 + OX, y1 + OY);
    if (Math.max(A0, B0) < -50 || Math.min(A0, B0) > W + 50 || Math.max(A1, B1) < -200 || Math.min(A1, B1) > H + 50) continue;
    const dist = Math.hypot(B0 - A0, B1 - A1); const hgt = Math.min(260, dist * 0.55 + 40);
    const P = (u: number) => [A0 + (B0 - A0) * u, A1 + (B1 - A1) * u - hgt * 4 * u * (1 - u)];
    if (t <= s1) {
      const u = (t - s0) / (s1 - s0);
      ctx.save(); ctx.lineCap = 'round';
      for (let q = 1; q < 14; q++) { const uu = Math.max(0, u - q * 0.025); const [px, py] = P(uu); ctx.globalAlpha = 0.35 * (1 - q / 14); ctx.fillStyle = '#eeeeee'; ctx.beginPath(); ctx.arc(px, py, 2 + q * 0.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; const [px, py] = P(u), [qx, qy] = P(Math.min(1, u + 0.02)); const ang = Math.atan2(qy - py, qx - px);
      ctx.translate(px, py); ctx.rotate(ang); const sc = clamp(cam.s * 0.8, 0.8, 1.6); ctx.scale(sc, sc);
      ctx.fillStyle = '#ffb21e'; ctx.beginPath(); ctx.moveTo(-9, -2.5); ctx.lineTo(-17 - 4 * Math.sin(t * 50), 0); ctx.lineTo(-9, 2.5); ctx.fill();
      ctx.fillStyle = '#f2f2f2'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(4, -3.5); ctx.lineTo(-9, -3.5); ctx.lineTo(-9, 3.5); ctx.lineTo(4, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL[a]; ctx.fillRect(-7, -3.5, 4, 7);
      ctx.restore();
    } else explosion(ctx, B0, B1, (t - s1) / 0.7, clamp(26 * cam.s, 22, 60));
  }
  // ---------- V5: troops / drones crossing the border on every capture ----------
  { const us = clamp(Math.sqrt(cam.s) * 0.9, 0.75, 1.5);
    for (const q of TROOP) {
      const [ta, sx, sy, dx, dy, a, ty] = q; if (t < ta - 0.95 || t > ta + 0.45) continue;
      const [A0, A1] = toScr(cam, sx + OX, sy + OY), [B0, B1] = toScr(cam, dx + OX, dy + OY);
      if (Math.max(A0, B0) < -40 || Math.min(A0, B0) > W + 40 || Math.max(A1, B1) < -40 || Math.min(A1, B1) > H + 40) continue;
      if (t >= ta) { explosion(ctx, B0, B1, (t - ta) / 0.45, 14 * us); continue; }
      const u = ease(clamp((t - ta + 0.95) / 0.95)); const x = A0 + (B0 - A0) * u, y = A1 + (B1 - A1) * u; const ang = Math.atan2(B1 - A1, B0 - A0);
      ctx.save(); ctx.globalAlpha = clamp((t - ta + 0.95) / 0.15); ctx.translate(x, y); ctx.scale(us, us); ctx.lineWidth = 1.6; ctx.strokeStyle = '#111';
      if (ty === 1) { // drone
        const bob = Math.sin(t * 9 + sx) * 2; ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 9, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.translate(0, -6 + bob); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(-8, 8); ctx.lineTo(8, -8); ctx.lineWidth = 2.4; ctx.stroke();
        for (const [px, py] of [[-8, -8], [8, 8], [-8, 8], [8, -8]]) { ctx.beginPath(); ctx.ellipse(px, py, 5, 5 * Math.abs(Math.sin(t * 40 + px)), 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(220,220,230,0.7)'; ctx.fill(); }
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fillStyle = COL[a]; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(1.5, 0, 1.4, 0, Math.PI * 2); ctx.fillStyle = '#ff3b30'; ctx.fill();
      } else if (ty === 2) { // squad of soldiers
        for (let k = 0; k < 3; k++) { const ox = -k * 7 * Math.cos(ang) + (k - 1) * 4 * Math.sin(ang), oy = -k * 7 * Math.sin(ang) - (k - 1) * 4 * Math.cos(ang); const st = Math.abs(Math.sin(t * 14 + k)) * 2;
          ctx.fillStyle = COL[a]; ctx.beginPath(); ctx.ellipse(ox, oy - st, 3.2, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4b5320'; ctx.beginPath(); ctx.arc(ox, oy - 5 - st, 2.6, Math.PI, 0); ctx.fill(); ctx.stroke(); }
      } else { // tank
        ctx.rotate(ang); for (let k = 1; k < 4; k++) { ctx.globalAlpha = 0.25 * (1 - k / 4); ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.arc(-10 - k * 5, 0, 3 + k, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1;
        ctx.fillStyle = '#2d2d33'; ctx.fillRect(-10, -7.5, 20, 15); ctx.strokeRect(-10, -7.5, 20, 15);
        ctx.fillStyle = COL[a]; ctx.fillRect(-8, -5.5, 16, 11); ctx.strokeRect(-8, -5.5, 16, 11);
        ctx.fillStyle = '#333'; ctx.fillRect(2, -1.3, 11, 2.6); ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fillStyle = shade(COL[a], -0.25); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } }
  // ---------- faces + names (screen space, no overlaps) ----------
  const ncell = new Int32Array(NC); for (let i = 0; i < NCELL; i++) if (own[i] >= 0) ncell[own[i]]++;
  const crownCard = (D.cards as any[]).find((q) => q.k === 'rank' && q.pos === 1);
  const lead = crownCard && t >= crownCard.t0 ? crownCard.c : -1;
  const order = Array.from({length: NC}, (_, c) => c).filter((c) => ncell[c] >= 3 && trackAt(c, t)).sort((a, b) => ncell[b] - ncell[a]);
  const boxes: number[][] = [];
  const hit = (b: number[]) => boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
  for (const c of order) {
    const tr = trackAt(c, t)!; let [X, Y] = toScr(cam, tr[0] + OX, tr[1] + OY); if (X < -80 || X > W + 80 || Y < -80 || Y > H + 80) continue;
    let e = clamp(tr[2] * cam.s, 7, 42);   // position and size are smoothed over time (no jumping eyes)
    const nm = CT[c].c === 'II' ? 'INDIA + INDONESIA' : CT[c].c === 'LU' ? 'LATIN AMERICAN UNION' : CT[c].n.toUpperCase();
    let fs = Math.round(clamp(e * 0.85, 13, 32));
    ctx.font = `${fs}px Lilita`; let tw = ctx.measureText(nm).width;
    X = clamp(X, tw / 2 + 14, W - tw / 2 - 14); Y = clamp(Y, e + 16, H - e * 1.2 - fs - 14);
    const faceB = [X - e * 1.4, Y - e, X + e * 1.4, Y + e];
    if (hit(faceB)) { e = Math.max(6, e * 0.7); const fb2 = [X - e * 1.4, Y - e, X + e * 1.4, Y + e]; if (hit(fb2)) continue; }
    drawFace(ctx, X, Y, e, t, activeWar.has(c), c); boxes.push([X - e * 1.4, Y - e, X + e * 1.4, Y + e]);
    if (c === lead) drawCrown(ctx, X, Y - e * 1.7, clamp(e / 22, 0.6, 1.4) * back(clamp((t - crownCard.t0) / 0.5)));
    let lb = [X - tw / 2 - 3, Y + e * 1.2, X + tw / 2 + 3, Y + e * 1.2 + fs + 2];
    if (hit(lb)) { fs = Math.max(12, Math.round(fs * 0.8)); ctx.font = `${fs}px Lilita`; tw = ctx.measureText(nm).width; lb = [X - tw / 2 - 3, Y - e * 1.25 - fs - 2, X + tw / 2 + 3, Y - e * 1.25]; if (hit(lb)) continue; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3.5, fs * 0.2); ctx.strokeStyle = '#111'; ctx.strokeText(nm, X, lb[1] + 1); ctx.fillStyle = '#fff'; ctx.fillText(nm, X, lb[1] + 1); ctx.textBaseline = 'alphabetic';
    boxes.push(lb);
  }
  // war arrows
  const acc = Array.from({length: NC}, () => [0, 0, 0]);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; acc[o][0] += CEN[i][0]; acc[o][1] += CEN[i][1]; acc[o][2] += 1; }
  for (const w of D.wars as any[]) {
    if (w.silent || t < w.t0 || t > w.t1) continue;
    const a = acc[w.a], d = acc[w.d]; if (a[2] < 1 || d[2] < 1) continue;
    // arrow from the attacker side of the front to the defender side
    let fx = 0, fy = 0, fn = 0; for (const e of EDGES) { if ((own[e[0]] === w.a && own[e[1]] === w.d) || (own[e[1]] === w.a && own[e[0]] === w.d)) { fx += e[2]; fy += e[3]; fn++; } }
    if (!fn) continue; fx /= fn; fy /= fn;
    const ax0 = a[0] / a[2], ay0 = a[1] / a[2], dx0 = d[0] / d[2], dy0 = d[1] / d[2];
    const ux = dx0 - ax0, uy = dy0 - ay0, ul = Math.hypot(ux, uy) || 1;
    const L = 70 / cam.s + 40;
    const [ax, ay] = toScr(cam, fx - ux / ul * L * 0.6 + OX, fy - uy / ul * L * 0.6 + OY), [ex2, ey2] = toScr(cam, fx + ux / ul * L * 0.6 + OX, fy + uy / ul * L * 0.6 + OY);
    const u = clamp((t - w.t0) / 0.5); const ex = ax + (ex2 - ax) * eOut(u), ey = ay + (ey2 - ay) * eOut(u);
    const ang = Math.atan2(ey - ay, ex - ax);
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 10; ctx.stroke();
    ctx.translate(ex, ey); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -16); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
  }
  // landing rockets
  for (const [c, t0, tl] of D.rock as number[][]) {
    if (t < t0 || t > tl + 0.05) continue;
    const u = clamp((t - t0) / (tl - t0)); const [ex, ey] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    const side = c % 2 ? -1 : 1; const sx = ex + side * 420, sy = -140;
    let x, y, ang;
    if (u < 0.75) {
      const k = ease(u / 0.75); const tx = ex, ty = ey - 120; const qx = ex + side * 60, qy = Math.min(sy, ty) + 40;
      x = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * qx + k * k * tx; y = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * qy + k * k * ty;
      const dx = 2 * (1 - k) * (qx - sx) + 2 * k * (tx - qx), dy = 2 * (1 - k) * (qy - sy) + 2 * k * (ty - qy);
      ang = Math.atan2(dy, dx) + Math.PI / 2; const fl = 1 - clamp((u - 0.62) / 0.13); ang = ang * fl;
      for (let q = 1; q < 10; q++) { const kk = Math.max(0, k - q * 0.025); const px = (1 - kk) * (1 - kk) * sx + 2 * (1 - kk) * kk * qx + kk * kk * tx, py = (1 - kk) * (1 - kk) * sy + 2 * (1 - kk) * kk * qy + kk * kk * ty; ctx.globalAlpha = 0.3 * (1 - q / 10); ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(px, py, 4 + q * 1.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else { const k = eOut((u - 0.75) / 0.25); x = ex; y = ey - 120 * (1 - k); ang = 0; }
    drawRocket(ctx, x, y - 22, ang, 1.5, c, u > 0.75 ? 1.4 : 0.8, t);
  }
  // landing flags (only while the country still holds its landing cell)
  for (let c = 0; c < NC; c++) {
    const L = CT[c].land; if (!L || t < L || ncell[c] === 0) continue; const u = back(clamp((t - L - 0.1) / 0.4));
    const [X, Y] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    if (X < -50 || X > W + 50 || Y < -50 || Y > H + 50) continue;
    let siteCell = -1, bd = 1e9; for (let i = 0; i < NCELL; i++) { if (own[i] !== c) continue; const dd = Math.abs(CEN[i][0] - CT[c].site[0]) + Math.abs(CEN[i][1] - CT[c].site[1]); if (dd < bd) { bd = dd; siteCell = i; } }
    if (bd > 2) continue;
    const s = clamp(cam.s * 0.7, 0.55, 1.3) * u; const fl = FLAG(c);
    ctx.save(); ctx.translate(X, Y); ctx.scale(s, s); ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    if (fl) { const wv = Math.sin(t * 3 + c) * 1.5; drawCover(ctx, fl, 1, -34 + wv * 0.3, 24, 15); ctx.lineWidth = 1.5; ctx.strokeRect(1, -34 + wv * 0.3, 24, 15); }
    ctx.restore();
  }
  if (rev < 1) ctx.restore();
  // the globe dissolves on top of the opaque map (same size, same centre): one continuous morph
  if (GL && rev < 1) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - rev; renderGlobe(ctx, GL[0], GL[1], GL[2], GL[3], 0, GL[4], 0); ctx.restore(); }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawAll(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => VURL[c] || staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 5px 0 #111', borderRadius: 14} as const;
const nf = (v: number) => Math.round(v).toLocaleString('en-US');
const SHORT: Record<string, string> = {EU: 'EU', LU: 'LATAM UNION', II: 'INDIA+INDONESIA', GB: 'UK', SA: 'SAUDI ARABIA'};
const nameOf = (c: number) => (CT[c].c === 'II' ? 'INDIA + INDONESIA' : CT[c].n.toUpperCase());
const yearAt = (t: number) => { const K = D.yk as number[][]; if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return Math.floor(K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
const FlagI: React.FC<{c: number; w: number; h: number; b?: number}> = ({c, w, h, b = 3}) => <Img src={flagSrc(CT[c].c)} style={{width: w, height: h, objectFit: 'cover', border: `${b}px solid #111`, borderRadius: 5, flexShrink: 0}} />;
const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < T0 - 0.3) return null;
  const o = ease(clamp((t - T0 + 0.3) / 1.0));
  const ph = (D.phases as any[]).filter((p) => t >= p[0] - 0.05).pop();
  const inFinal = t > D.tFull - 0.2;
  const {own} = ownerAt(t); const {s, tot} = shareOf(own);
  const top = Array.from({length: NC}, (_, c) => c).filter((c) => s[c] > 0).sort((a, b) => s[b] - s[a]).slice(0, 5);
  const pct = tot * 100;
  const po = ph ? clamp((t - ph[0] - 2.2) / 0.3) : 0;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {ph && <div style={{position: 'absolute', left: 20, top: 20, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px 6px 8px', ...box, background: '#111', border: '4px solid #ffd23f', boxShadow: '0 5px 0 #000', opacity: po, transform: `scale(${0.7 + 0.3 * back(po)})`, transformOrigin: 'left top'}}>
        <div style={{...F, fontSize: 22, color: '#111', background: '#ffd23f', borderRadius: 8, padding: '2px 10px'}}>PHASE {ph[1]}/7</div>
        <div style={{...F, fontSize: 24, color: '#fff', whiteSpace: 'nowrap'}}>{ph[2]}</div></div>}
      {top.length > 0 && !inFinal && <div style={{position: 'absolute', left: 20, top: 84, width: 300, padding: '8px 12px', ...box}}>
        <div style={{...F, fontSize: 20, color: '#111', marginBottom: 4}}>WHO RULES THE MOON?</div>
        {top.map((c, i) => <div key={c} style={{display: 'flex', alignItems: 'center', gap: 7, height: 30}}>
          <div style={{...F, fontSize: 18, width: 18, color: '#777'}}>{i + 1}</div>
          <FlagI c={c} w={32} h={21} b={2} />
          <div style={{...F, fontSize: 16, flex: 1, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{SHORT[CT[c].c] || CT[c].n.toUpperCase()}</div>
          <div style={{...F, fontSize: 18, color: '#1e63d6'}}>{(s[c] * 100).toFixed(1)}%</div></div>)}
      </div>}
      {!inFinal && <div style={{position: 'absolute', right: 20, top: 20, width: 320, padding: '8px 16px 12px', ...box}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{...F, fontSize: 23, color: '#111'}}>🌕 MOON CLAIMED</div>
          <div style={{...F, fontSize: 30, color: '#111'}}>{yearAt(t)}</div></div>
        <div style={{position: 'relative', height: 28, marginTop: 4, borderRadius: 9, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden'}}>
          <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: pct > 90 ? '#ff9800' : '#43c943'}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 20, lineHeight: '23px', color: '#111'}}>{pct.toFixed(1)} %</div></div>
        <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 15, color: '#555', marginTop: 4}}>{nf(37930000 * Math.max(0, 1 - tot))} km² of land still free</div>
      </div>}
    </AbsoluteFill>);
};
const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  const card = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const u = back(clamp((t - t0) / 0.32)); const o = 1 - clamp((t - t1 + 0.25) / 0.25); out.push(<React.Fragment key={key}>{el(u, o)}</React.Fragment>); };
  const soft = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const a = ease(clamp((t - t0) / 0.9)); const o = a * (1 - ease(clamp((t - t1 + 0.7) / 0.7))); out.push(<React.Fragment key={key}>{el(0.96 + 0.04 * a, o)}</React.Fragment>); };
  soft('title', IN.up + 1.4, IN.zoom - 0.2, (u, o) => <div style={{position: 'absolute', top: 26, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 88, color: '#fff', ...stroke('#111', 12), lineHeight: 1}}>WHO WOULD RULE</div><div style={{...F, fontSize: 112, color: '#ffd23f', ...stroke('#111', 14), lineHeight: 1.05}}>THE MOON?</div></div>);
  soft('km', IN.up + 3.6, IN.launch + 0.6, (u, o) => <div style={{position: 'absolute', bottom: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 36px', ...box, textAlign: 'center'}}>
    <div style={{...F, fontSize: 52, color: '#111'}}>🌕 37,930,000 km² OF EMPTY LAND</div></div>);
  soft('go', IN.launch + 0.9, IN.zoom + 0.5, (u, o) => <div style={{position: 'absolute', bottom: 40, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 92, color: '#fff', ...stroke('#111', 12)}}>🚀 30 COUNTRIES</div><div style={{...F, fontSize: 72, color: '#ffd23f', ...stroke('#111', 10)}}>ONLY ONE CAN RULE IT</div></div>);
  for (const c of D.cards as any[]) {
    if (c.k === 'mapintro') card('mi', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 30px', ...box, ...F, fontSize: 38, color: '#111', whiteSpace: 'nowrap'}}>🚀 LAND FIRST → CLAIM THE LAND AROUND YOU</div>);
    if (c.k === 'sea') card('sea', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 30px', ...box, background: '#dff1ff', ...F, fontSize: 40, color: '#0d3f8a', whiteSpace: 'nowrap'}}>🌊 SEAS = DEAD ZONES · NOBODY CAN CLAIM THEM</div>);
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
      <div style={{...F, fontSize: 40, color: '#c62828', whiteSpace: 'nowrap'}}>⚔️ {(SHORT[CT[c.a].c] || CT[c.a].n.toUpperCase())} ATTACKS {(SHORT[CT[c.d].c] || CT[c.d].n.toUpperCase())}</div>
      <FlagI c={c.d} w={72} h={48} /></div>);
    if (c.k === 'merge') card('m' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#e3f5e1'}}>
      <FlagI c={c.d} w={72} h={48} />
      <div style={{...F, fontSize: 40, color: '#1b7a2a', whiteSpace: 'nowrap'}}>🤝 {CT[c.d].n.toUpperCase()} JOINS {CT[c.a].n.toUpperCase()}</div>
      <FlagI c={c.a} w={72} h={48} /></div>);
    if (c.k === 'union') card('un' + c.t0, c.t0, c.t1 + 0.6, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', ...box, background: '#e3ecff'}}>
      {(c.m as number[]).map((q, i) => <div key={q} style={{transform: `scale(${back(clamp((t - c.t0 - i * 0.25) / 0.3))})`}}><FlagI c={q} w={60} h={40} /></div>)}
      <div style={{...F, fontSize: 38, color: '#1f3c9c', whiteSpace: 'nowrap'}}>{CT[c.a].c === 'MX' ? '🤝 JOIN MEXICO' : `🤝 JOIN = ${nameOf(c.a)}`}</div>
      <div style={{transform: `scale(${back(clamp((t - c.t0 - 0.25 * (c.m as number[]).length - 0.2) / 0.35))})`}}><FlagI c={c.a} w={84} h={56} /></div></div>);
    if (c.k === 'refuse') card('rf' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#ffe3e0'}}>
      <FlagI c={c.a} w={72} h={48} />
      <div style={{...F, fontSize: 40, color: '#c62828', whiteSpace: 'nowrap'}}>🚫 BRAZIL ✕ ARGENTINA: NO UNION</div>
      <FlagI c={c.d} w={72} h={48} /></div>);
    if (c.k === 'three') card('th' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '10px 26px 14px', ...box, textAlign: 'center'}}>
      <div style={{...F, fontSize: 40, color: '#111', whiteSpace: 'nowrap'}}>3 LATIN POWERS</div>
      <div style={{display: 'flex', gap: 22, justifyContent: 'center', marginTop: 6}}>{(c.m as number[]).map((q, i) => <div key={q} style={{transform: `scale(${back(clamp((t - c.t0 - 0.2 - i * 0.3) / 0.35))})`, textAlign: 'center'}}><FlagI c={q} w={84} h={56} /><div style={{...F, fontSize: 24, color: '#111'}}>{CT[q].n.toUpperCase()}</div></div>)}</div></div>);
    if (c.k === 'pact') card('pa' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 24px', ...box, background: '#e3f5e1'}}>
      {(c.m as number[]).map((q) => <FlagI key={q} c={q} w={66} h={44} />)}
      <div style={{...F, fontSize: 38, color: '#1b7a2a', whiteSpace: 'nowrap'}}>🤝 TEAM UP AGAINST</div>
      <FlagI c={c.d} w={66} h={44} /></div>);
    if (c.k === 'war2') card('w2' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 24px', ...box, background: '#ffe3e0'}}>
      <FlagI c={c.a} w={66} h={44} /><FlagI c={c.b} w={66} h={44} />
      <div style={{...F, fontSize: 40, color: '#c62828', whiteSpace: 'nowrap'}}>⚔️ BRAZIL + MEXICO ATTACK ARGENTINA</div>
      <FlagI c={c.d} w={66} h={44} /></div>);
    if (c.k === 'ww') card('ww', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 120, color: '#e53935', ...stroke('#111', 14)}}>MOON WORLD WAR</div>
      <div style={{...F, fontSize: 56, color: '#fff', ...stroke('#111', 8)}}>THE BATTLE FOR CHINA</div></div>);
    if (c.k === 'elim') card('el' + c.c, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px', ...box, background: '#2a0b0b', border: '4px solid #ff3b30'}}>
      <div style={{position: 'relative'}}><div style={{filter: 'grayscale(1)'}}><FlagI c={c.c} w={84} h={56} /></div>
        <div style={{position: 'absolute', inset: 0, ...F, fontSize: 64, lineHeight: '56px', textAlign: 'center', color: '#ff3b30', ...stroke('#111', 6)}}>✕</div></div>
      <div><div style={{...F, fontSize: 46, color: '#fff', lineHeight: 1, whiteSpace: 'nowrap'}}>{nameOf(c.c)} HAS FALLEN</div>
        <div style={{...F, fontSize: 26, color: '#ff6b5e', letterSpacing: 2}}>ELIMINATED FROM THE MOON</div></div></div>);
    if (c.k === 'update') card('u' + c.y, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '8px 30px', ...box, background: '#ffd23f', ...F, fontSize: 48, color: '#111'}}>📅 YEAR {c.y}</div>);
    if (c.k === 'count') card('cnt', c.t0, c.t1, (u, o) => {
      const rows = c.rows as number[][]; const mx = rows[0][1];
      return <div style={{position: 'absolute', left: '50%', top: 170, width: 900, opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '18px 26px 22px', ...box}}>
        <div style={{...F, fontSize: 44, color: '#111', textAlign: 'center', marginBottom: 8}}>🌕 FINAL COUNT · YEAR 2100</div>
        {rows.map(([q, p], i) => { const g = eOut(clamp((t - c.t0 - 0.2 - i * 0.1) / 1.2)); return <div key={q} style={{display: 'flex', alignItems: 'center', gap: 12, height: 62}}>
          <FlagI c={q} w={66} h={44} />
          <div style={{...F, fontSize: 28, width: 330, color: '#111', whiteSpace: 'nowrap'}}>{nameOf(q)}</div>
          <div style={{flex: 1, height: 34, background: '#eee', border: '3px solid #111', borderRadius: 9, overflow: 'hidden'}}><div style={{width: `${(p / mx) * 100 * g}%`, height: '100%', background: COL[q], borderRight: g > 0.02 ? '3px solid #111' : 'none'}} /></div>
          <div style={{...F, fontSize: 32, width: 96, textAlign: 'right', color: '#1e63d6'}}>{(p * g).toFixed(1)}%</div></div>; })}
      </div>; });
    if (c.k === 'rank') card('r' + c.pos, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', right: 40, top: 40, opacity: o, transform: `scale(${u})`, transformOrigin: 'right top', padding: '14px 30px 20px', ...box, textAlign: 'center', minWidth: 430, background: c.pos === 1 ? '#fff7d6' : '#fff'}}>
      {c.pos === 1 && <div style={{...F, fontSize: 44, color: '#fff', background: '#e53935', border: '4px solid #111', borderRadius: 10, padding: '0 16px', marginBottom: 6}}>👑 NEW LEADER</div>}
      <div style={{...F, fontSize: 90, color: c.pos === 1 ? '#e0a100' : '#1e63d6', lineHeight: 1}}>#{c.pos}</div>
      <FlagI c={c.c} w={150} h={100} b={4} />
      <div style={{...F, fontSize: CT[c.c].n.length > 16 ? 40 : 50, color: '#111', lineHeight: 1.1, whiteSpace: 'nowrap'}}>{nameOf(c.c)}</div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f'}}>{c.pct.toFixed(1)}% OF THE MOON</div>
      <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 22, color: '#555'}}>{nf(c.km)} km²</div></div>);
    if (c.k === 'final') card('fin', c.t0, c.t1 + 1, (u) => <AbsoluteFill><AbsoluteFill style={{background: `rgba(5,8,20,${0.5 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 100, color: '#fff', ...stroke('#111', 12)}}>WHO WOULD REALLY</div>
      <div style={{...F, fontSize: 120, color: '#ffd23f', ...stroke('#111', 14)}}>RULE THE MOON?</div>
      <div style={{...F, fontSize: 50, color: '#fff', ...stroke('#111', 6)}}>👇 COMMENT! 👇</div></div></AbsoluteFill>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const Moon5: React.FC<{clean?: boolean}> = ({clean}) => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#060915'}}><MapCanvas t={t} />{!clean && <Hud t={t} />}{!clean && <Cards t={t} />}</AbsoluteFill>); };
export const moon5Frames = (fps: number) => Math.round(D.dur * fps);
