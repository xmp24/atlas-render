// Who Would Rule the Moon? — countries land with rockets and claim the Moon map
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES} from './PolyWorld';
import {MAINCOL, CODE as CODE_AR} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/moon.json';

const fh = delayRender('moon-assets');
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; });
let MOONIMG: HTMLImageElement | null = null, EARTHIMG: HTMLImageElement | null = null;
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  loadImg(staticFile('moon3k.jpg')).then((i) => { MOONIMG = i; }),
  loadImg(staticFile('earth2k.jpg')).then((i) => { EARTHIMG = i; }),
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
const COL = CT.map((c) => MAINCOL[c.k] || '#888');
const POLYS: number[][][] = D.polys; const NCELL = POLYS.length; const WG: number[] = D.w;
const TL: number[][][] = D.tl; const EDGES: number[][] = D.edges;
const IN = D.intro; const T0 = D.T0;
const ADJ: number[][] = Array.from({length: NCELL}, () => []);
for (const e of EDGES) { ADJ[e[0]].push(e[1]); ADJ[e[1]].push(e[0]); }
const CCX = POLYS.map((pl) => pl.reduce((a, p) => a + p[0], 0) / pl.length), CCY = POLYS.map((pl) => pl.reduce((a, p) => a + p[1], 0) / pl.length);
// deepest cell of each country (farthest from its border), so faces sit inside
const interior = (own: Int16Array) => {
  const dist = new Int16Array(NCELL).fill(-1); const q: number[] = [];
  for (let i = 0; i < NCELL; i++) { if (own[i] < 0) continue; let edge = ADJ[i].length < 3; for (const j of ADJ[i]) if (own[j] !== own[i]) { edge = true; break; } if (edge) { dist[i] = 0; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of ADJ[i]) if (own[j] === own[i] && dist[j] < 0) { dist[j] = dist[i] + 1; q.push(j); } }
  const best = new Int32Array(NC).fill(-1);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (best[o] < 0 || dist[i] > dist[best[o]]) best[o] = i; }
  return best;
};

// ---------- camera ----------
const camAt = (t: number) => {
  const K = D.cam as number[][]; let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i]; if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u)};
  }
  // the map is shown at 0.98 so space is visible around it
  const s = st.s * 0.985; let cx = st.x, cy = st.y;
  if (s > 1.02) { const hw = W / 2 / s, hh = H / 2 / s; const m = 18;
    cx = MW + 2 * m > 2 * hw ? clamp(cx, OX - m + hw, OX + MW + m - hw) : OX + MW / 2;
    cy = MH + 2 * m > 2 * hh ? clamp(cy, OY - m + hh, OY + MH + m - hh) : OY + MH / 2; }
  return {cx, cy, s};
};
const toScr = (cam: any, x: number, y: number) => [(x - cam.cx) * cam.s + W / 2, (y - cam.cy) * cam.s + H / 2];

// ---------- ownership ----------
let CELLP: Path2D[] | null = null;
const cellP = () => {
  if (!CELLP) CELLP = POLYS.map((pl) => { const p = new Path2D(); pl.forEach(([x, y], i) => (i ? p.lineTo(x + OX, y + OY) : p.moveTo(x + OX, y + OY))); p.closePath(); return p; });
  return CELLP;
};
const ownerAt = (t: number) => {
  const own = new Int16Array(NCELL).fill(-1); const since = new Float32Array(NCELL);
  for (let i = 0; i < NCELL; i++) { const tl = TL[i]; for (let q = 0; q < tl.length; q++) { if (tl[q][0] <= t) { own[i] = tl[q][1]; since[i] = tl[q][0]; } else break; } }
  return {own, since};
};
const shareOf = (own: Int16Array) => { const s = new Float64Array(NC); let tot = 0; for (let i = 0; i < NCELL; i++) if (own[i] >= 0) { s[own[i]] += WG[i]; tot += WG[i]; } return {s, tot}; };

// ---------- stars ----------
const STARS = Array.from({length: 520}, (_, i) => [hash(i * 3 + 1) * 3200 - 640, hash(i * 3 + 2) * 2000 - 460, 0.4 + 1.6 * Math.pow(hash(i * 3 + 3), 3), hash(i * 7)]);
const drawSpace = (ctx: CanvasRenderingContext2D, t: number, cam: any) => {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.5, 1300); g.addColorStop(0, '#141b33'); g.addColorStop(1, '#04060d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const px = cam ? (cam.cx - 960) * 0.25 : 0, py = cam ? (cam.cy - 540) * 0.25 : 0;
  for (const [x, y, r, ph] of STARS) {
    const X = ((x - px) % 3200 + 3200) % 3200 - 640, Y = ((y - py) % 2000 + 2000) % 2000 - 460; if (X < -5 || X > W + 5 || Y < -5 || Y > H + 5) continue;
    ctx.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph * 20)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};

// ---------- rocket ----------
const drawRocket = (ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, sc: number, c: number, flame: number, t: number) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  // flame
  if (flame > 0) {
    const L = (14 + 10 * Math.abs(Math.sin(t * 40 + c))) * flame;
    const fg = ctx.createLinearGradient(0, 18, 0, 18 + L); fg.addColorStop(0, '#fff6c2'); fg.addColorStop(0.4, '#ffb21e'); fg.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-6, 17); ctx.quadraticCurveTo(0, 18 + L * 1.25, 6, 17); ctx.closePath(); ctx.fill();
  }
  const col = COL[c];
  // fins
  ctx.fillStyle = col; ctx.strokeStyle = '#151515'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, 2); ctx.lineTo(s * 17, 18); ctx.lineTo(s * 8, 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // body
  const body = new Path2D(); body.moveTo(0, -32); body.quadraticCurveTo(10, -20, 9, -8); body.lineTo(9, 15); body.lineTo(-9, 15); body.lineTo(-9, -8); body.quadraticCurveTo(-10, -20, 0, -32); body.closePath();
  ctx.fillStyle = '#f5f5f2'; ctx.fill(body);
  ctx.save(); ctx.clip(body); ctx.fillStyle = col; ctx.fillRect(-12, -34, 24, 16);
  const fl = flagK(CT[c].k); if (fl) drawCover(ctx, fl, -9, 1, 18, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(3, -34, 8, 50); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = '#151515'; ctx.stroke(body);
  ctx.beginPath(); ctx.arc(0, -8, 4.2, 0, Math.PI * 2); ctx.fillStyle = '#7fd0ff'; ctx.fill(); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#666'; ctx.fillRect(-5, 15, 10, 3);
  ctx.restore();
};
const EARTH_SCR = [118, 112];

// ---------- earth (intro) ----------
const FULLK = ['US', 'CN', 'IN', 'BR', 'RU', 'NG', 'ID', 'DE', 'AU', 'MX', 'EG'];
const drawEarthMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const upU = ease(clamp((t - IN.up) / 3.2));
  const z = 1.0 + 0.12 * clamp(t / IN.up);
  ctx.save(); ctx.globalAlpha = 1 - clamp((upU - 0.6) / 0.4);
  ctx.translate(W / 2, H / 2 + upU * 1150); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = '#3f93d4'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const heat = clamp((t - IN.p2) / (IN.full - IN.p2)) * 0.42;
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox; if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const fl = flagK(p.k); ctx.save(); ctx.clip(p.path); ctx.fillStyle = MAINCOL[p.k] || '#ccc'; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (fl) drawCover(ctx, fl, b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    if (heat > 0) { ctx.fillStyle = `rgba(220,30,30,${heat})`; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4); }
    ctx.restore(); ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke(p.path);
  }
  // crowd dots
  const dens = clamp((t - IN.p1) / (IN.full - IN.p1));
  const nd = Math.floor(dens * 1400); const MT = ctx.getTransform();
  for (let i = 0; i < nd; i++) {
    const p = PIECES[Math.floor(hash(i * 13 + 5) * PIECES.length)]; if (!p || !p.path) continue; const b = p.bbox;
    if (b[2] - b[0] > 3600 || ['XG', 'XC', 'QF', 'QI', 'QM'].includes(CODE_AR[p.k])) continue;
    const x = (b[0] + (b[2] - b[0]) * hash(i * 7 + 1)) / 4, y = (b[1] + (b[3] - b[1]) * hash(i * 7 + 2)) / 4;
    { const q = MT.transformPoint({x, y}); if (!ctx.isPointInPath(p.path, q.x, q.y)) continue; }
    ctx.fillStyle = 'rgba(20,20,20,0.75)'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

// ---------- main draw ----------
const drawAll = (ctx: CanvasRenderingContext2D, t: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const inMoon = t >= IN.flat;
  const cam = camAt(t);
  drawSpace(ctx, t, inMoon ? cam : null);
  if (t < IN.up + 3.4) drawEarthMap(ctx, t);
  // globe phase
  if (t >= IN.moon - 0.2 && t < IN.flat + 1.7) {
    const u = back(clamp((t - IN.moon) / 1.0));
    const flatU = ease(clamp((t - IN.flat) / 1.6));
    const R = Math.max(1, 330 * u); const cx = 960, cy = 540;
    if (MOONIMG && flatU < 1) {
      ctx.save(); ctx.globalAlpha = 1 - flatU;
      // halo
      const hg = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25); hg.addColorStop(0, 'rgba(200,210,255,0.25)'); hg.addColorStop(1, 'rgba(200,210,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      const iw = MOONIMG.width, ih = MOONIMG.height; const rot = (t - IN.moon) * 0.012 * iw;
      ctx.drawImage(MOONIMG, iw * 0.25 + rot, 0, iw * 0.5, ih, cx - R, cy - R, 2 * R, 2 * R);
      const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R * 1.05); sg.addColorStop(0, 'rgba(255,255,255,0.12)'); sg.addColorStop(0.7, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = sg; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      ctx.restore();
    }
    if (flatU > 0) {
      // globe unwraps into the flat map
      const x0 = cx - R + (OX - (cx - R)) * flatU, y0 = cy - R + (OY - (cy - R)) * flatU;
      const w = 2 * R + (MW - 2 * R) * flatU, h = 2 * R + (MH - 2 * R) * flatU;
      ctx.save(); ctx.globalAlpha = flatU; drawMoonTex(ctx, x0, y0, w, h); ctx.restore();
    }
    // decorative launches from earth
    if (t >= IN.go && t < IN.flat) {
      for (let r = 0; r < 7; r++) {
        const t0 = IN.go + r * 0.45, u2 = clamp((t - t0) / 2.6); if (u2 <= 0 || u2 >= 1) continue;
        const c = [0, 1, 2, 3, 4, 14, 17][r]; const a = (r / 7) * Math.PI * 1.2 - 0.3;
        const ex = cx + Math.cos(a) * R * 0.7, ey = cy + Math.sin(a) * R * 0.6;
        const sx = EARTH_SCR[0], sy = EARTH_SCR[1]; const k = eOut(u2);
        const qx = (sx + ex) / 2 + 200, qy = Math.min(sy, ey) - 160;
        const bx = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * qx + k * k * ex, by = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * qy + k * k * ey;
        const dx = 2 * (1 - k) * (qx - sx) + 2 * k * (ex - qx), dy = 2 * (1 - k) * (qy - sy) + 2 * k * (ey - qy);
        drawRocket(ctx, bx, by, Math.atan2(dy, dx) + Math.PI / 2, 1.1, c, 1, t);
      }
    }
  }
  if (t >= IN.go - 0.5) drawEarthIcon(ctx, t, clamp((t - IN.go + 0.5) / 0.6));
  if (!inMoon || t < IN.flat + 1.6) return;
  // ---------------- moon map ----------------
  ctx.save(); ctx.setTransform(cam.s, 0, 0, cam.s, W / 2 - cam.cx * cam.s, H / 2 - cam.cy * cam.s);
  // glow around the map
  ctx.save(); ctx.shadowColor = 'rgba(190,205,255,0.35)'; ctx.shadowBlur = 40 * cam.s; ctx.fillStyle = '#999'; ctx.fillRect(OX, OY, MW, MH); ctx.restore();
  drawMoonTex(ctx, OX, OY, MW, MH);
  const {own, since} = ownerAt(t); const CP = cellP();
  const rankCard = (D.cards as any[]).find((c) => c.k === 'rank' && t >= c.t0 && t < c.t1);
  // territories
  const paths: (Path2D | null)[] = new Array(NC).fill(null); const fresh = new Path2D(); let nf = 0;
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; if (!paths[o]) paths[o] = new Path2D(); paths[o]!.addPath(CP[i]); if (t - since[i] < 0.35) { fresh.addPath(CP[i]); nf++; } }
  for (let c = 0; c < NC; c++) {
    const P = paths[c]; if (!P) continue; const fb = CT[c].fb; const fl = flagK(CT[c].k);
    ctx.save(); ctx.clip(P); ctx.fillStyle = COL[c]; ctx.fillRect(fb[0] + OX - 2, fb[1] + OY - 2, fb[2] - fb[0] + 4, fb[3] - fb[1] + 4);
    if (fl) { ctx.globalAlpha = 0.92; drawCover(ctx, fl, fb[0] + OX, fb[1] + OY, fb[2] - fb[0], fb[3] - fb[1]); }
    if (MOONIMG) { ctx.globalAlpha = 0.3; ctx.globalCompositeOperation = 'multiply'; drawMoonTex(ctx, OX, OY, MW, MH); }
    ctx.restore();
  }
  if (nf) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(fresh); }
  // borders
  const bp = new Path2D(); const wp = new Path2D();
  for (const e of EDGES) { const a = own[e[0]], b = own[e[1]]; if (a === b) continue; if (a < 0 && b < 0) continue; const tgt = a >= 0 && b >= 0 ? bp : wp; tgt.moveTo(e[2] + OX, e[3] + OY); tgt.lineTo(e[4] + OX, e[5] + OY); }
  ctx.lineCap = 'round'; ctx.lineWidth = 2.6 / cam.s; ctx.strokeStyle = 'rgba(15,15,20,0.9)'; ctx.stroke(bp);
  ctx.lineWidth = 2.0 / cam.s; ctx.strokeStyle = 'rgba(25,25,30,0.75)'; ctx.stroke(wp);
  // map frame
  ctx.lineWidth = 2 / cam.s; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.strokeRect(OX, OY, MW, MH);
  // focus during ranking
  if (rankCard && paths[rankCard.c]) {
    const u = clamp((t - rankCard.t0) / 0.4) * (1 - clamp((t - rankCard.t1 + 0.3) / 0.3));
    const m = new Path2D(); m.rect(OX - 50, OY - 50, MW + 100, MH + 100); m.addPath(paths[rankCard.c]!);
    ctx.save(); ctx.fillStyle = `rgba(5,8,20,${0.55 * u})`; ctx.fill(m, 'evenodd'); ctx.restore();
    const fp = new Path2D(); for (const e of EDGES) { const a = own[e[0]] === rankCard.c, b = own[e[1]] === rankCard.c; if (a !== b) { fp.moveTo(e[2] + OX, e[3] + OY); fp.lineTo(e[4] + OX, e[5] + OY); } }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5 / cam.s; ctx.strokeStyle = `rgba(255,215,64,${u})`; ctx.stroke(fp); ctx.restore();
  }
  // war effects
  const activeWar = new Set<number>();
  for (const w of D.wars as any[]) {
    if (t < w.t0 - 0.2 || t > w.t1 + 0.6) continue; activeWar.add(w.a); activeWar.add(w.d);
  }
  for (let i = 0; i < NCELL; i++) {
    const age = t - since[i]; if (own[i] < 0 || age > 0.9 || TL[i].length < 2) continue;
    if (TL[i][0][0] >= since[i]) continue; // first claim, not a capture
    const pl = POLYS[i]; let cx = 0, cy = 0; for (const p of pl) { cx += p[0]; cy += p[1]; } cx = cx / pl.length + OX; cy = cy / pl.length + OY;
    const u = age / 0.9; const r = (6 + 18 * eOut(u)) / Math.sqrt(cam.s) * 1.2;
    ctx.globalAlpha = 1 - u; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ff9b1f'); g.addColorStop(1, 'rgba(200,40,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }
  // landing sites, dust
  for (let c = 0; c < NC; c++) {
    const L = CT[c].land; if (!L || t < L) continue; const [sx, sy] = CT[c].site; const X = sx + OX, Y = sy + OY;
    const du = (t - L) / 1.0; if (du < 1) { ctx.globalAlpha = 1 - du; ctx.strokeStyle = '#eee'; ctx.lineWidth = 3 / cam.s; ctx.beginPath(); ctx.ellipse(X, Y, (8 + 60 * eOut(du)) / cam.s * 1.5, (4 + 22 * eOut(du)) / cam.s * 1.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  ctx.restore();
  // faces + names (screen space)
  const {s: sh} = shareOf(own);
  const acc = Array.from({length: NC}, () => [0, 0, 0]);
  for (let i = 0; i < NCELL; i++) { const o = own[i]; if (o < 0) continue; const pl = POLYS[i]; const w = 1; acc[o][0] += pl[0][0] * w; acc[o][1] += pl[0][1] * w; acc[o][2] += w; }
  const INT = interior(own);
  for (let c = 0; c < NC; c++) {
    const n = acc[c][2]; if (n < 6) continue; const bi = INT[c]; if (bi < 0) continue; const bx = CCX[bi], by = CCY[bi];
    const [X, Y] = toScr(cam, bx + OX, by + OY); if (X < -100 || X > W + 100 || Y < -100 || Y > H + 100) continue;
    const e = clamp(Math.sqrt(n) * 1.15 * cam.s, 7, 34);
    drawFace(ctx, X, Y, e, t, activeWar.has(c), c);
    if (e > 10) { ctx.font = `${Math.round(clamp(e * 0.95, 13, 30))}px Lilita`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.strokeText(CT[c].n.toUpperCase(), X, Y + e * 1.9); ctx.fillStyle = '#fff'; ctx.fillText(CT[c].n.toUpperCase(), X, Y + e * 1.9); }
  }
  void sh;
  // war arrows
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
  // rockets
  for (const [c, t0, tl] of D.rock as number[][]) {
    if (t < t0 || t > tl + 0.05) continue;
    const u = clamp((t - t0) / (tl - t0)); const [ex, ey] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    const sx = EARTH_SCR[0], sy = EARTH_SCR[1];
    let x, y, ang;
    if (u < 0.78) {
      const k = ease(u / 0.78); const tx = ex, ty = ey - 120; const qx = (sx + tx) / 2 + 120, qy = Math.min(sy, ty) - 220;
      x = (1 - k) * (1 - k) * sx + 2 * (1 - k) * k * qx + k * k * tx; y = (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * qy + k * k * ty;
      const dx = 2 * (1 - k) * (qx - sx) + 2 * k * (tx - qx), dy = 2 * (1 - k) * (qy - sy) + 2 * k * (ty - qy);
      ang = Math.atan2(dy, dx) + Math.PI / 2; const fl = 1 - clamp((u - 0.7) / 0.08); ang = ang * fl;
      // trail
      for (let q = 1; q < 10; q++) { const kk = Math.max(0, k - q * 0.025); const px = (1 - kk) * (1 - kk) * sx + 2 * (1 - kk) * kk * qx + kk * kk * tx, py = (1 - kk) * (1 - kk) * sy + 2 * (1 - kk) * kk * qy + kk * kk * ty; ctx.globalAlpha = 0.35 * (1 - q / 10); ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(px, py, 4 + q * 1.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else { const k = eOut((u - 0.78) / 0.22); x = ex; y = ey - 120 * (1 - k); ang = 0; }
    drawRocket(ctx, x, y - 22, ang, 1.5, c, u > 0.78 ? 1.3 : 1, t);
  }
  // planted flags
  for (let c = 0; c < NC; c++) {
    const L = CT[c].land; if (!L || t < L) continue; const u = back(clamp((t - L - 0.1) / 0.4)); const [X, Y] = toScr(cam, CT[c].site[0] + OX, CT[c].site[1] + OY);
    if (X < -50 || X > W + 50 || Y < -50 || Y > H + 50) continue;
    const s = clamp(cam.s * 0.7, 0.55, 1.3) * u; const fl = flagK(CT[c].k);
    ctx.save(); ctx.translate(X, Y); ctx.scale(s, s); ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    if (fl) { const wv = Math.sin(t * 3 + c) * 1.5; drawCover(ctx, fl, 1, -34 + wv * 0.3, 24, 15); ctx.lineWidth = 1.5; ctx.strokeRect(1, -34 + wv * 0.3, 24, 15); }
    ctx.restore();
  }
};
const drawMoonTex = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  if (!MOONIMG) { ctx.fillStyle = '#a8a8a8'; ctx.fillRect(x, y, w, h); return; }
  const iw = MOONIMG.width, ih = MOONIMG.height; const sy0 = ih * (10 / 180), sh = ih * (160 / 180);
  ctx.drawImage(MOONIMG, 0, sy0, iw, sh, x, y, w, h);
};
const drawEarthIcon = (ctx: CanvasRenderingContext2D, t: number, a: number) => {
  if (a <= 0) return; const [x, y] = EARTH_SCR; const R = Math.max(1, 50 * back(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 2);
  const hg = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.35); hg.addColorStop(0, 'rgba(110,180,255,0.5)'); hg.addColorStop(1, 'rgba(110,180,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, R * 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.save(); ctx.clip();
  if (EARTHIMG) { const iw = EARTHIMG.width, ih = EARTHIMG.height; const off = ((t * 0.02) % 1) * iw; ctx.drawImage(EARTHIMG, off, 0, iw / 2, ih, x - R, y - R, 2 * R, 2 * R); if (off + iw / 2 > iw) ctx.drawImage(EARTHIMG, 0, 0, iw / 2, ih, x - R + (iw - off) / (iw / 2) * 2 * R, y - R, 2 * R, 2 * R); }
  const sg = ctx.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); sg.addColorStop(0, 'rgba(255,255,255,0.15)'); sg.addColorStop(0.75, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = sg; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = '22px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText('EARTH', x, y + R + 26); ctx.fillStyle = '#fff'; ctx.fillText('EARTH', x, y + R + 26);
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
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawAll(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 5px 0 #111', borderRadius: 14} as const;
const nf = (v: number) => Math.round(v).toLocaleString('en-US');
const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < T0 + 0.5 || t > D.tFull + 0.5) return null;
  const o = clamp((t - T0 - 0.5) / 0.5);
  const {own} = ownerAt(t); const {s, tot} = shareOf(own);
  const top = Array.from({length: NC}, (_, c) => c).filter((c) => s[c] > 0).sort((a, b) => s[b] - s[a]).slice(0, 5);
  const year = Math.floor(2060 + 40 * clamp((t - T0) / (D.tFull - T0)));
  const pct = tot * 100;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {top.length > 0 && <div style={{position: 'absolute', left: 20, top: 190, width: 300, padding: '10px 14px', ...box}}>
        <div style={{...F, fontSize: 22, color: '#111', marginBottom: 6}}>WHO RULES THE MOON?</div>
        {top.map((c, i) => <div key={c} style={{display: 'flex', alignItems: 'center', gap: 8, height: 34}}>
          <div style={{...F, fontSize: 20, width: 22, color: '#777'}}>{i + 1}</div>
          <Img src={flagSrc(CT[c].c)} style={{width: 36, height: 24, objectFit: 'cover', border: '2px solid #111', borderRadius: 3}} />
          <div style={{...F, fontSize: 20, flex: 1, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden'}}>{CT[c].n.toUpperCase()}</div>
          <div style={{...F, fontSize: 20, color: '#1e63d6'}}>{(s[c] * 100).toFixed(1)}%</div></div>)}
      </div>}
      <div style={{position: 'absolute', right: 20, top: 20, width: 330, padding: '10px 16px 14px', ...box}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{...F, fontSize: 24, color: '#111'}}>🌕 MOON CLAIMED</div>
          <div style={{...F, fontSize: 30, color: '#111'}}>{year}</div></div>
        <div style={{position: 'relative', height: 30, marginTop: 6, borderRadius: 9, background: '#e9e9e9', border: '3px solid #111', overflow: 'hidden'}}>
          <div style={{width: `${Math.min(100, pct)}%`, height: '100%', background: pct > 90 ? '#ff9800' : '#43c943'}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', ...F, fontSize: 21, lineHeight: '25px', color: '#111'}}>{pct.toFixed(1)} %</div></div>
        <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 15, color: '#555', marginTop: 5}}>{nf(37930000 * (1 - tot))} km² still free</div>
      </div>
    </AbsoluteFill>);
};
const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  // intro overlays
  if (t < IN.moon) {
    const yr = t < IN.p2 ? 1800 : t < IN.e1 ? 1800 + Math.round(225 * eOut(clamp((t - IN.p2) / 2.2))) : 2025 + Math.round(35 * eOut(clamp((t - IN.e1) / 2.5)));
    const pop = t < IN.p2 ? 1e9 * clamp(t / 0.8) : t < IN.e1 ? 1e9 + 7e9 * eOut(clamp((t - IN.p2) / 2.2)) : 8e9 + 3e9 * eOut(clamp((t - IN.e1) / 2.5));
    const o = 1 - clamp((t - IN.up) / 0.6);
    out.push(<div key="pop" style={{position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)', opacity: o, padding: '10px 34px 14px', ...box, textAlign: 'center'}}>
      <div style={{...F, fontSize: 30, color: '#1e63d6'}}>YEAR {yr}</div>
      <div style={{...F, fontSize: 64, color: '#111', lineHeight: 1}}>{nf(pop)}</div>
      <div style={{...F, fontSize: 24, color: '#555'}}>PEOPLE ON EARTH</div></div>);
    if (t >= IN.full && t < IN.up + 0.5) {
      const u = back(clamp((t - IN.full) / 0.35));
      out.push(<div key="full" style={{position: 'absolute', top: 470, left: '50%', transform: `translateX(-50%) rotate(-6deg) scale(${u})`, ...F, fontSize: 150, color: '#e53935', ...stroke('#fff', 10), opacity: 1 - clamp((t - IN.up) / 0.5)}}>EARTH IS FULL</div>);
    }
  }
  const card = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const u = back(clamp((t - t0) / 0.35)); const o = 1 - clamp((t - t1 + 0.3) / 0.3); out.push(<React.Fragment key={key}>{el(u, o)}</React.Fragment>); };
  card('e4', IN.moon + 0.6, IN.facts, (u, o) => <div style={{position: 'absolute', bottom: 70, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 36px', ...box, textAlign: 'center'}}>
    <div style={{...F, fontSize: 56, color: '#111'}}>🌕 37,930,000 km²</div><div style={{...F, fontSize: 32, color: '#2f8f2f'}}>BIGGER THAN ALL OF AFRICA</div></div>);
  card('m1', IN.facts, IN.who, (u, o) => <div style={{position: 'absolute', bottom: 60, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', gap: 16}}>
    {[['🪶', '1/6 GRAVITY'], ['💨', 'NO AIR'], ['🧊', 'ICE AT THE POLES'], ['☀️', '14-DAY DAYS']].map(([i, s2], k) => <div key={k} style={{padding: '10px 18px', ...box, ...F, fontSize: 30, color: '#111', transform: `scale(${back(clamp((t - IN.facts - k * 0.9) / 0.35))})`}}>{i} {s2}</div>)}</div>);
  card('who', IN.who, IN.flat, (u, o) => <div style={{position: 'absolute', top: 60, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 110, color: '#ffd23f', ...stroke('#111', 14)}}>WHO WILL RULE IT?</div></div>);
  for (const c of D.cards as any[]) {
    if (c.k === 'mapintro') card('mi', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '12px 30px', ...box, ...F, fontSize: 36, color: '#111', whiteSpace: 'nowrap'}}>🚀 LAND FIRST → CLAIM THE LAND AROUND YOU</div>);
    if (c.k === 'land') card('l' + c.t0 + c.c, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', bottom: 34, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px', ...box}}>
      <Img src={flagSrc(CT[c.c].c)} style={{width: 90, height: 60, objectFit: 'cover', border: '3px solid #111', borderRadius: 6}} />
      <div><div style={{...F, fontSize: 46, color: '#111', lineHeight: 1}}>{CT[c.c].n.toUpperCase()} HAS LANDED</div>
        <div style={{...F, fontSize: 24, color: '#1e63d6'}}>COUNTRY #{c.n} ON THE MOON 🚀</div></div></div>);
    if (c.k === 'war') card('w' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#ffe3e0'}}>
      <Img src={flagSrc(CT[c.a].c)} style={{width: 72, height: 48, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} />
      <div style={{...F, fontSize: 40, color: '#c62828', whiteSpace: 'nowrap'}}>⚔️ {CT[c.a].n.toUpperCase()} ATTACKS {CT[c.d].n.toUpperCase()}</div>
      <Img src={flagSrc(CT[c.d].c)} style={{width: 72, height: 48, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} /></div>);
    if (c.k === 'merge') card('m' + c.t0, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', ...box, background: '#e3f5e1'}}>
      <Img src={flagSrc(CT[c.d].c)} style={{width: 72, height: 48, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} />
      <div style={{...F, fontSize: 40, color: '#1b7a2a', whiteSpace: 'nowrap'}}>🤝 {CT[c.d].n.toUpperCase()} JOINS {CT[c.a].n.toUpperCase()}</div>
      <Img src={flagSrc(CT[c.a].c)} style={{width: 72, height: 48, objectFit: 'cover', border: '3px solid #111', borderRadius: 5}} /></div>);
    if (c.k === 'ww') card('ww', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 380, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 120, color: '#e53935', ...stroke('#111', 14)}}>MOON WORLD WAR</div></div>);
    if (c.k === 'update') card('u' + c.y, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 24, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, padding: '8px 30px', ...box, background: '#ffd23f', ...F, fontSize: 48, color: '#111'}}>📅 YEAR {c.y}</div>);
    if (c.k === 'who') card('wh', c.t0, c.t1, (u, o) => <div style={{position: 'absolute', top: 360, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 130, color: '#ffd23f', ...stroke('#111', 14)}}>WHO RULES THE MOON?</div></div>);
    if (c.k === 'rank') card('r' + c.pos, c.t0, c.t1, (u, o) => <div style={{position: 'absolute', right: 40, top: 60, opacity: o, transform: `scale(${u})`, transformOrigin: 'right top', padding: '14px 30px 20px', ...box, textAlign: 'center', minWidth: 420}}>
      <div style={{...F, fontSize: 90, color: c.pos === 1 ? '#e0a100' : '#1e63d6', lineHeight: 1}}>#{c.pos}</div>
      <Img src={flagSrc(CT[c.c].c)} style={{width: 150, height: 100, objectFit: 'cover', border: '4px solid #111', borderRadius: 8, margin: '6px 0'}} />
      <div style={{...F, fontSize: 52, color: '#111', lineHeight: 1}}>{CT[c.c].n.toUpperCase()}</div>
      <div style={{...F, fontSize: 40, color: '#2f8f2f'}}>{c.pct.toFixed(1)}% OF THE MOON</div>
      <div style={{fontFamily: 'Fredoka', fontWeight: 700, fontSize: 22, color: '#555'}}>{nf(c.km)} km²</div></div>);
    if (c.k === 'final') card('fin', c.t0, c.t1 + 1, (u) => <AbsoluteFill><AbsoluteFill style={{background: `rgba(5,8,20,${0.55 * clamp((t - c.t0) / 0.3)})`}} /><div style={{position: 'absolute', top: 340, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
      <div style={{...F, fontSize: 100, color: '#fff', ...stroke('#111', 12)}}>WHO WOULD REALLY</div>
      <div style={{...F, fontSize: 120, color: '#ffd23f', ...stroke('#111', 14)}}>RULE THE MOON?</div>
      <div style={{...F, fontSize: 50, color: '#fff', ...stroke('#111', 6)}}>👇 COMMENT! 👇</div></div></AbsoluteFill>);
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const Moon: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#04060d'}}><MapCanvas t={t} /><Hud t={t} /><Cards t={t} /></AbsoluteFill>); };
export const moonFrames = (fps: number) => Math.round(D.dur * fps);
