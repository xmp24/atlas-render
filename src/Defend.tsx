// Who Would Defend India If It Was Attacked? — mapa real con banderas y ojos, recorrido país por país
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES, PIECES_OF, MAINPIECE} from './PolyWorld';
import {flagBmp, KOF, NK, IMG, COUNTRIES, CODE, FLAG_OVR} from './HexWorld';
// bandera con su proporción real (sin estirar)
const FN = new Map<number, HTMLCanvasElement>();
const flagN = (k: number): HTMLCanvasElement | null => {
  let c = FN.get(k); if (c) return c;
  const im = IMG['f-' + (FLAG_OVR[k] || CODE[k])]; if (!im) return null;
  const r = im.naturalWidth > 0 && im.naturalHeight > 0 ? im.naturalHeight / im.naturalWidth : 2 / 3;
  c = document.createElement('canvas'); c.width = 900; c.height = Math.max(60, Math.round(900 * r));
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); FN.set(k, c); return c;
};
// rellena la caja sin deformar la bandera más de un 25 % (antes se estiraba a la forma del país)
const cover = (ctx: CanvasRenderingContext2D, fb: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
  let sx = w / fb.width, sy = h / fb.height; const M = 1.25;
  if (sx > sy * M) sy = sx / M; else if (sy > sx * M) sx = sy / M;
  const dw = fb.width * sx, dh = fb.height * sy;
  ctx.drawImage(fb, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
};
// caja local para piezas que cruzan el antimeridiano (Fiyi, Kiribati, Nueva Zelanda...)
const lbox = (p: any): number[] => { if (p.bbox[2] - p.bbox[0] < 7000) return p.bbox; const a = Math.sqrt(p.area) * 0.9; return [p.c[0] - a, p.c[1] - a * 0.66, p.c[0] + a, p.c[1] + a * 0.66]; };
const REAL = new Set<number>(COUNTRIES.map((c, i) => (c.cont !== 'XX' ? i : -1)).filter((i) => i >= 0));
import DJ from './hw/defin.json';
import J_DID from './hw/defid.json';
import J_DUS from './hw/defus.json';
import J_LIN from './hw/lovin.json';
import J_LID from './hw/lovid.json';
import J_LUS from './hw/lovus.json';
const JS: Record<string, any> = {defin: DJ, defid: J_DID, defus: J_DUS, lovin: J_LIN, lovid: J_LID, lovus: J_LUS};

const fh = delayRender('defend-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700-ext.woff2')})`, {weight: '700', unicodeRange: 'U+0100-024F'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));

type Item = {k: string; n: string; side: 'D' | 'N' | 'A'; why: string; t0: number; tr: number; t1: number; reg: string; say?: string};
let D: any = DJ;
let ITEMS: Item[] = D.items;
const COL = {D: '#27d36a', N: '#c9ced6', A: '#ff3b30'} as const;
const COLD = {D: '#0f7a3a', N: '#5b6270', A: '#a3150e'} as const;
let LABEL: any = {D: 'DEFENDS', N: 'NEUTRAL', A: 'ATTACKS'};
let LOVE = false;
const W = 1920, H = 1080;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const back = (u: number) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };

// estado por país
let SIDE = new Map<number, Item>();
let KIN = KOF['IN'];
let TGT = 'IN';
let CUR = '';
const useV = (v: string) => {
  if (v === CUR) return; CUR = v; D = JS[v]; ITEMS = D.items; SIDE = new Map(); ITEMS.forEach((it) => SIDE.set(KOF[it.k], it));
  TGT = D.target || 'IN'; KIN = KOF[TGT]; LOVE = D.mode === 'love';
  LABEL = LOVE ? {D: 'LOVES', N: 'NEUTRAL', A: 'HATES'} : {D: 'DEFENDS', N: 'NEUTRAL', A: 'ATTACKS'};
};
// caja de bandera por país = pieza principal; otras piezas usan su caja
const camAt = (t: number) => {
  const K = D.cam as number[][];
  let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  let lastEnd = 0;
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i];
    if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    let ls = Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u;
    // saltos largos: alejarse a mitad de camino en vez de barrer el mapa con mucho zoom
    const dist = Math.hypot(x - st.x, y - st.y); const sMid = Math.min(st.s, s, 1500 / Math.max(dist, 1));
    if (sMid < Math.min(st.s, s)) ls = Math.min(ls, Math.log(sMid) + (Math.log(Math.min(st.s, s)) - Math.log(sMid)) * Math.abs(2 * u - 1));
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(ls)};
    lastEnd = t0 + dur;
  }
  const push = 1 + 0.035 * clamp((t - lastEnd) / 3);
  return {cx: st.x, cy: st.y, s: st.s * push};
};

const drawEyes = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, side: 'D' | 'N' | 'A' | 'I', t: number, seed: number) => {
  // e = ancho de un ojo (px de pantalla)
  const gap = e * 0.62;
  const blink = ((t + seed * 7) % 4.1) < 0.12 ? 0.15 : 1;
  const look = side === 'I' ? 0 : Math.sin(t * 0.7 + seed * 6) * 0.18;
  for (const sgn of [-1, 1]) {
    const cx = x + sgn * gap, cy = y;
    ctx.save();
    ctx.translate(cx, cy);
    // blanco
    ctx.beginPath(); ctx.ellipse(0, 0, e * 0.5, e * 0.58 * blink, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(1.5, e * 0.1); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip();
    // pupila
    const pr = e * 0.24;
    const px = (look + (side === 'A' ? -sgn * 0.08 : 0)) * e, py = side === 'N' ? e * 0.12 : e * 0.04;
    if (LOVE && side === 'D') { const hr = e * 0.3; ctx.fillStyle = '#ff2e63'; ctx.beginPath(); ctx.moveTo(px, py + hr * 0.9); ctx.bezierCurveTo(px - hr * 1.6, py - hr * 0.2, px - hr * 0.7, py - hr * 1.4, px, py - hr * 0.5); ctx.bezierCurveTo(px + hr * 0.7, py - hr * 1.4, px + hr * 1.6, py - hr * 0.2, px, py + hr * 0.9); ctx.fill(); ctx.restore(); ctx.restore(); continue; }
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = side === 'A' ? '#d1170c' : side === 'D' ? '#1b3a8a' : side === 'I' ? '#6b3a1a' : '#2b2b2b'; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, pr * 0.5, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.28, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    // párpado (neutral = aburrido)
    if (side === 'N') { ctx.fillStyle = '#3a3f48'; ctx.fillRect(-e, -e, e * 2, e * 0.95); ctx.fillStyle = '#111'; ctx.fillRect(-e, -e * 0.08, e * 2, Math.max(1.5, e * 0.09)); }
    ctx.restore();
    // cejas
    ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, e * 0.17);
    ctx.beginPath();
    if (side === 'A') { ctx.moveTo(-sgn * e * 0.55, -e * 0.78); ctx.lineTo(sgn * e * 0.5, -e * 0.42); }
    else if (side === 'D') { ctx.moveTo(-sgn * e * 0.5, -e * 0.74); ctx.lineTo(sgn * e * 0.48, -e * 0.6); }
    else if (side === 'I') { ctx.moveTo(-sgn * e * 0.5, -e * 0.62); ctx.lineTo(sgn * e * 0.45, -e * 0.86); }
    else { ctx.moveTo(-sgn * e * 0.5, -e * 0.72); ctx.lineTo(sgn * e * 0.5, -e * 0.72); }
    ctx.stroke();
    ctx.restore();
  }
};

const drawWorld = (ctx: CanvasRenderingContext2D, t: number) => {
  const cam = camAt(t); const s = cam.s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1200);
  g.addColorStop(0, '#2463b8'); g.addColorStop(1, '#123a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ox = W / 2 - cam.cx * s, oy = H / 2 - cam.cy * s;
  // olas suaves
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
  const sp = 70 * Math.max(0.6, Math.min(3, s * 2));
  const y0 = ((oy % sp) + sp) % sp;
  for (let y = y0 - sp; y < H + sp; y += sp) { ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin((x - ox) * 0.012 + t * 0.6 + y * 0.03) * 6; x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
  ctx.restore();
  ctx.setTransform(s * 4, 0, 0, s * 4, ox, oy);
  const Q = 0.25; const S4 = s * 4;
  const vx0 = cam.cx - W / 2 / s, vx1 = cam.cx + W / 2 / s, vy0 = cam.cy - H / 2 / s, vy1 = cam.cy + H / 2 / s;
  const cur = ITEMS.find((it) => t >= it.t0 && t < it.t1);
  const curK = cur ? KOF[cur.k] : -1;
  const faces: [number, number, number, string, number, number][] = [];
  for (let i = 0; i < PIECES.length; i++) {
    const p = PIECES[i]; if (p.k === undefined || !p.path || !REAL.has(p.k)) continue;
    const b = p.bbox; if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    const it = SIDE.get(p.k);
    const rev = p.k === KIN || (it && t >= it.tr);
    const pr = p.k === KIN ? 1 : it ? clamp((t - it.tr) / 0.35) : 0;
    // base
    const v = hash(p.k) * 14;
    ctx.fillStyle = `rgb(${150 + v},${160 + v},${170 + v})`;
    ctx.fill(p.path);
    if (rev) {
      const fb = flagN(p.k);
      ctx.save(); ctx.clip(p.path);
      if (pr < 1) { const mp = PIECES[MAINPIECE[p.k]]; const r = pr * Math.hypot(mp.bbox[2] - mp.bbox[0], mp.bbox[3] - mp.bbox[1]) * 1.1 + 2; ctx.beginPath(); ctx.arc(mp.c[0] * Q, mp.c[1] * Q, r * Q, 0, Math.PI * 2); ctx.clip(); }
      const fbx = lbox(MAINPIECE[p.k] === i || p.area > PIECES[MAINPIECE[p.k]].area * 0.25 ? PIECES[MAINPIECE[p.k]] : p);
      const bb = (b[0] >= fbx[0] - 1 && b[2] <= fbx[2] + 1 && b[1] >= fbx[1] - 1 && b[3] <= fbx[3] + 1) ? fbx : lbox(p);
      if (fb) cover(ctx, fb, bb[0] * Q, bb[1] * Q, (bb[2] - bb[0]) * Q, (bb[3] - bb[1]) * Q); else { ctx.fillStyle = '#fff'; ctx.fill(p.path); }
      ctx.restore();
    }
    ctx.lineWidth = 1.3 / S4; ctx.strokeStyle = '#1a202b'; ctx.stroke(p.path);
    if (rev && it && p.k !== KIN) {
      const isCur = p.k === curK;
      ctx.save(); ctx.lineWidth = (isCur ? 4.5 : 2.2) / S4; ctx.strokeStyle = COL[it.side]; ctx.globalAlpha = isCur ? 1 : 0.85;
      if (isCur) { ctx.shadowColor = COL[it.side]; ctx.shadowBlur = 18; }
      ctx.stroke(p.path); ctx.restore();
    }
    if (p.k === KIN) { ctx.save(); ctx.lineWidth = 3.5 / S4; ctx.strokeStyle = '#ffb347'; ctx.shadowColor = '#ff9933'; ctx.shadowBlur = 16 + 8 * Math.sin(t * 4); ctx.stroke(p.path); ctx.restore(); }
  }
  // caras
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sx = (x: number) => x * s + ox, sy = (y: number) => y * s + oy;
  const list: any[] = ITEMS.filter((it) => t >= it.tr).map((it: any) => ({k: KOF[it.k], side: it.side as any, tr: it.tr, fx: it.fx, fy: it.fy}));
  list.push({k: KIN, side: 'I', tr: 0});
  for (const f of list) {
    const mp = PIECES[MAINPIECE[f.k]]; if (!mp) continue;
    const b = lbox(mp); const x = sx(f.fx ?? mp.c[0]), y = sy(f.fy ?? mp.c[1]);
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    const bw = (b[2] - b[0]) * s, bh = (b[3] - b[1]) * s;
    const pop = f.k === KIN ? 1 : back(clamp((t - f.tr - 0.1) / 0.35));
    if (pop <= 0.01) continue;
    const isCur = f.k === curK;
    if (Math.min(bw, bh) >= 26 && f.fx === undefined) {
      const e = clamp(Math.min(bw, bh) * 0.2, 9, f.k === KIN ? 70 : 62) * pop;
      drawEyes(ctx, x, y, e, f.side, t, f.k);
    } else {
      // bolita para países diminutos
      const r = (isCur ? 38 : 13) * pop;
      const fb = flagN(f.k);
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
      ctx.save(); ctx.clip(); if (fb) cover(ctx, fb, x - r, y - r, r * 2, r * 2); ctx.restore();
      ctx.lineWidth = isCur ? 3.5 : 2; ctx.strokeStyle = f.side === 'I' ? '#ffb347' : COL[f.side as 'D']; ctx.stroke(); ctx.restore();
      drawEyes(ctx, x, y - r * 0.05, r * 0.42, f.side, t, f.k);
    }
  }
};

const MapCanvas: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const ctx = c.getContext('2d')!; drawWorld(ctx, t); });
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />;
};

const Flag: React.FC<{c: string; w: number; h?: number; r?: number}> = ({c, w, h, r = 4}) => (
  <Img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{width: w, height: h || w * 0.68, objectFit: 'cover', borderRadius: r, border: '2px solid #111', boxSizing: 'border-box'}} />
);
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);

const Hud: React.FC<{t: number}> = ({t}) => {
  const done = ITEMS.filter((it) => t >= it.tr);
  const n = {D: 0, N: 0, A: 0}; done.forEach((it) => n[it.side]++);
  const tot = Math.max(1, done.length);
  const cur = ITEMS.find((it) => t >= it.t0 && t < it.t1);
  const hudIn = clamp((t - (D.iend || 3.3) + 0.4) / 0.4);
  const fin = t >= D.final;
  const last = done.slice(-5).reverse();
  const pct = (v: number) => Math.round((v / tot) * 100);
  const bump = (side: 'D' | 'N' | 'A') => { const it = [...done].reverse().find((x) => x.side === side); return it ? 1 + 0.35 * Math.max(0, 1 - (t - it.tr) / 0.3) : 1; };
  const wD = (n.D / tot) * 100, wA = (n.A / tot) * 100;
  return (
    <AbsoluteFill style={{opacity: hudIn}}>
      {/* barra superior */}
      <div style={{position: 'absolute', top: 18, left: 960 - 430, width: 860, height: 54, display: 'flex', alignItems: 'center', gap: 12}}>
        <div style={{...F, fontSize: 30, color: COL.A, ...stroke(), width: 150, textAlign: 'right'}}>{pct(n.A)}% {LOVE ? '😡' : '⚔️'}</div>
        <div style={{flex: 1, height: 30, borderRadius: 16, border: '4px solid #111', background: COL.N, overflow: 'hidden', position: 'relative', boxShadow: '0 4px 0 #0008'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${wA}%`, background: 'linear-gradient(#ff6a5f,#d9180d)'}} />
          <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: `${wD}%`, background: 'linear-gradient(#5cf08f,#16a34a)'}} />
        </div>
        <div style={{...F, fontSize: 30, color: COL.D, ...stroke(), width: 150}}>{LOVE ? '❤️' : '🛡️'} {pct(n.D)}%</div>
      </div>
      <div style={{position: 'absolute', top: 74, width: '100%', textAlign: 'center', ...F, fontSize: 24, color: '#fff', ...stroke('#111', 4)}}>{D.hud}</div>
      {/* contadores */}
      <div style={{position: 'absolute', left: 34, bottom: 34, display: 'flex', gap: 16}}>
        {(['D', 'N', 'A'] as const).map((sd) => (
          <div key={sd} style={{width: 118, padding: '8px 0 6px', borderRadius: 16, background: '#111c', border: `4px solid ${COL[sd]}`, textAlign: 'center'}}>
            <div style={{...F, fontSize: 52, color: COL[sd], ...stroke('#000', 4), transform: `scale(${bump(sd)})`}}>{n[sd]}</div>
            <div style={{...F, fontSize: 19, color: '#fff'}}>{LOVE ? (sd === 'D' ? 'LOVE' : sd === 'N' ? 'NEUTRAL' : 'HATE') : (sd === 'D' ? 'DEFEND' : sd === 'N' ? 'NEUTRAL' : 'ATTACK')}</div>
          </div>
        ))}
      </div>
      {/* lista derecha */}
      {!fin && (
        <div style={{position: 'absolute', right: 26, top: 250, width: 330}}>
          {last.map((it, i) => {
            const u = i === 0 ? ease(clamp((t - it.tr) / 0.3)) : 1;
            return (
              <div key={it.k} style={{display: 'flex', alignItems: 'center', gap: 10, height: 46, marginBottom: 8, padding: '0 10px', borderRadius: 12, background: i === 0 ? '#0d1628ee' : '#0d1628aa', border: `3px solid ${i === 0 ? COL[it.side] : '#0000'}`, opacity: (1 - i * 0.16) * u, transform: `translateX(${(1 - u) * 60}px)`}}>
                <Flag c={it.k} w={40} />
                <div style={{...F, fontSize: 22, color: '#fff', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{it.n}</div>
                <div style={{...F, fontSize: 16, color: '#111', background: COL[it.side], padding: '3px 8px', borderRadius: 8}}>{LABEL[it.side]}</div>
              </div>
            );
          })}
        </div>
      )}
      {/* tarjeta inferior */}
      {cur && !fin && (() => {
        const u = ease(clamp((t - cur.t0 - 0.05) / 0.3)); const v = clamp((t - cur.tr) / 0.25); const o = 1 - clamp((t - (cur.t1 - 0.2)) / 0.2);
        return (
          <div style={{position: 'absolute', left: 960 - 380, bottom: 34, width: 760, opacity: u * o, transform: `translateY(${(1 - u) * 40}px)`}}>
            {(cur.why || cur.say) && v > 0 && (
              <div style={{margin: '0 auto 8px', width: 'fit-content', maxWidth: 740, padding: '6px 18px', borderRadius: 12, background: '#fff', border: `4px solid ${COLD[cur.side]}`, fontFamily: 'Fredoka', fontWeight: 700, fontSize: 25, color: '#111', opacity: v, transform: `scale(${0.8 + 0.2 * v})`}}>{cur.say ? `💬 “${cur.say}”` : cur.why}</div>
            )}
            <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 16px', borderRadius: 18, background: '#0d1628f2', border: `4px solid ${v > 0 ? COL[cur.side] : '#fff6'}`, boxShadow: v > 0 ? `0 0 26px ${COL[cur.side]}88` : 'none'}}>
              <Flag c={cur.k} w={70} />
              <div style={{...F, fontSize: cur.n.length > 16 ? 26 : 32, color: '#fff', flex: 1, whiteSpace: 'nowrap'}}>{cur.n.toUpperCase()}</div>
              <div style={{...F, fontSize: 26, color: v > 0 ? '#111' : '#fff', background: v > 0 ? COL[cur.side] : '#fff2', padding: '6px 14px', borderRadius: 12, transform: `scale(${v > 0 ? back(v) : 1})`, minWidth: 150, textAlign: 'center', whiteSpace: 'nowrap'}}>
                {v > 0 ? (LOVE ? (cur.side === 'D' ? '❤️ LOVES' : cur.side === 'A' ? '😡 HATES' : '😐 NEUTRAL') : (cur.side === 'D' ? '🛡️ DEFENDS' : cur.side === 'A' ? '⚔️ ATTACKS' : '😐 NEUTRAL')) : '...'}
              </div>
              <div style={{...F, fontSize: 26, color: '#ffb347'}}>{D.tname}</div>
              <Flag c={TGT} w={56} />
            </div>
          </div>
        );
      })()}
      {/* región */}
      {(() => {
        const it = [...ITEMS].reverse().find((x) => x.reg && t >= x.t0 - 0.2);
        if (!it || fin) return null; const dt = t - it.t0 + 0.2; if (dt > 2.2) return null;
        const u = ease(clamp(dt / 0.3)) * (1 - clamp((dt - 1.9) / 0.3));
        return <div style={{position: 'absolute', left: 34, top: 110, ...F, fontSize: 44, color: '#ffd23f', ...stroke('#111', 6), opacity: u, transform: `translateX(${(1 - u) * -80}px)`}}>{it.reg}</div>;
      })()}
    </AbsoluteFill>
  );
};

const Intro: React.FC<{t: number}> = ({t}) => {
  const IE = D.iend || 3.3; if (t > IE) return null;
  const o = 1 - clamp((t - IE + 0.5) / 0.4);
  const a = back(clamp(t / 0.45)), b = back(clamp((t - 0.35) / 0.45)), c = ease(clamp((t - 0.9) / 0.3));
  const flash = 0.25 + 0.25 * Math.sin(t * 12);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{boxShadow: `inset 0 0 220px rgba(255,30,30,${flash})`}} />
      <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center'}}>
        <div style={{...F, fontSize: 104, color: '#fff', ...stroke('#111', 12), transform: `scale(${a})`}}>{D.i1}</div>
        <div style={{...F, fontSize: 150, color: D.c2 || '#ff9933', ...stroke('#111', 14), transform: `scale(${b})`, marginTop: -16}}>{D.i2}</div>
      </div>
      <div style={{position: 'absolute', bottom: 90, width: '100%', textAlign: 'center', opacity: c}}>
        <span style={{...F, fontSize: 56, color: '#fff', background: '#d9180d', padding: '6px 26px', borderRadius: 14, border: '5px solid #111'}}>{D.isub}</span>
      </div>
    </AbsoluteFill>
  );
};

const Outro: React.FC<{t: number}> = ({t}) => {
  if (t < D.tally) return null;
  const n = D.counts;
  const u = (d: number) => back(clamp((t - D.tally - d) / 0.4));
  const q = t >= D.q;
  const qu = back(clamp((t - D.q) / 0.4));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `rgba(5,10,25,${0.45 * clamp((t - D.tally) / 0.4)})`}} />
      {!q && (
        <div style={{position: 'absolute', top: 300, width: '100%', display: 'flex', justifyContent: 'center', gap: 60}}>
          {(['D', 'N', 'A'] as const).map((sd, i) => (
            <div key={sd} style={{width: 330, padding: '20px 0', borderRadius: 26, background: '#0d1628f0', border: `7px solid ${COL[sd]}`, textAlign: 'center', transform: `scale(${u(i * 0.3)})`}}>
              <div style={{...F, fontSize: 150, color: COL[sd], ...stroke('#000', 8)}}>{n[sd]}</div>
              <div style={{...F, fontSize: 46, color: '#fff'}}>{LOVE ? (sd === 'D' ? '❤️ LOVE' : sd === 'N' ? '😐 NEUTRAL' : '😡 HATE') : (sd === 'D' ? '🛡️ DEFEND' : sd === 'N' ? '😐 NEUTRAL' : '⚔️ ATTACK')}</div>
            </div>
          ))}
        </div>
      )}
      {q && (
        <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${qu})`}}>
          <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12)}}>{D.q1}</div>
          <div style={{...F, fontSize: 120, color: LOVE ? '#ff4d7a' : '#27d36a', ...stroke('#111', 14)}}>{D.q2}</div>
          <div style={{...F, fontSize: 48, color: '#ffd23f', ...stroke('#111', 6), marginTop: 10}}>👇 COMMENT BELOW 👇</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const DefendIN: React.FC<{v?: string}> = ({v = 'defin'}) => {
  useV(v);
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const t = f / fps;
  return (
    <AbsoluteFill style={{background: '#123a7a'}}>
      <MapCanvas t={t} />
      <Hud t={t} />
      <Intro t={t} />
      <Outro t={t} />
    </AbsoluteFill>
  );
};
export const defendFrames = (fps: number, v = 'defin') => Math.round(JS[v].dur * fps);
