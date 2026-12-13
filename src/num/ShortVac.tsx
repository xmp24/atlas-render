// Short vertical "¿Cuánto del planeta sigue vacío?" — formato del short de Chile con el estilo de El Mapa Curioso (1080x1920, 60 fps)
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import S0 from './shortvac.json';
import G0 from '../mcd/geo.json';
import {drawFace} from '../mcd/McMap';

const S: any = S0;
const G = G0 as Record<string, {d: string; dm: string; bb: number[]; bm: number[]; c: number[]; r: number}>;
const W = 1080, H = 1920, MY = 820;
const INK = '#14213d';
const F1 = 'Lilita, sans-serif', F2 = 'Fredoka, sans-serif';
const COL: Record<string, string> = {}, COLD: Record<string, string> = {}, CAT: Record<string, any> = {};
for (const k of S.cats) { COL[k.k] = k.col; COLD[k.k] = k.cold; CAT[k.k] = k; }
const IT: any[] = S.items;
export const svacFrames = () => Math.round(S.dur * 60);

const PATHS: Record<string, Path2D> = {}, PATHM: Record<string, Path2D> = {}, FLAG: Record<string, HTMLCanvasElement> = {};
let READY = false;
if (typeof window !== 'undefined') {
  const h = delayRender('svac-assets', {timeoutInMilliseconds: 120000});
  for (const k of Object.keys(G)) { PATHS[k] = new Path2D(G[k].d); PATHM[k] = new Path2D(G[k].dm || G[k].d); }
  const fonts = [
    new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
    new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka600.woff2')})`, {weight: '600'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
  ].map((p) => p.then((f) => { (document as any).fonts.add(f); }).catch(() => null));
  const imgs = IT.map((it) => new Promise<void>((res) => {
    const im = new Image();
    im.onload = () => { const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360; cv.getContext('2d')!.drawImage(im, 0, 0, 480, 360); FLAG[it.c] = cv; res(); };
    im.onerror = () => res();
    im.src = staticFile(`wflags/${it.c.toLowerCase()}.svg`);
  }));
  Promise.all([...fonts, ...imgs]).then(() => { READY = true; continueRender(h); });
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (t: number, t0: number, t1: number, a = 0, b = 1) => a + (b - a) * clamp((t - t0) / (t1 - t0));
const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
const back = (u: number) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, dur = 0.3) => back((t - t0) / dur);
const idxAt = (t: number) => { let i = -1; for (let k = 0; k < IT.length; k++) { if (IT[k].t <= t) i = k; else break; } return i; };
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const txtOn = (h: string) => (lum(h) > 0.62 ? INK : '#fff');
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawFlagCover(ctx: CanvasRenderingContext2D, fl: HTMLCanvasElement, x0: number, y0: number, x1: number, y1: number) {
  const w = x1 - x0, h = y1 - y0; const A = Math.max(4 / 3 / 2, Math.min(4 / 3 * 2, w / h));
  let dw = w, dh = w / A; if (dh < h) { dh = h; dw = h * A; }
  ctx.drawImage(fl, x0 + (w - dw) / 2, y0 + (h - dh) / 2, dw, dh);
}
const camAt = (t: number) => {
  const q = t * 30, i = Math.floor(q), u = q - i, a = S.cam[Math.min(i, S.cam.length - 1)], b = S.cam[Math.min(i + 1, S.cam.length - 1)];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] * Math.pow(b[2] / a[2], u)];
};

const MapCanvas: React.FC<{t: number; f: number}> = ({t, f}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv || !READY) return;
    const ctx = cv.getContext('2d')!;
    const [cx, cy, s] = camAt(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(W / 2, MY, 120, W / 2, MY, 1500);
    g.addColorStop(0, '#2a8fd0'); g.addColorStop(0.55, '#1a6aa8'); g.addColorStop(1, '#0d3f73');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2 - cx * s, MY - cy * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2 / s;
    for (let x = 0; x <= 5500; x += 228) { ctx.beginPath(); ctx.moveTo(x, -50); ctx.lineTo(x, 2700); ctx.stroke(); }
    for (let y = 0; y <= 2700; y += 223) { ctx.beginPath(); ctx.moveTo(-50, y); ctx.lineTo(5520, y); ctx.stroke(); }
    const i = idxAt(t);
    const done: Record<string, string> = {};
    for (const it of IT) if (t >= it.td) done[it.c] = it.st;
    ctx.save(); ctx.translate(2 / s, 4 / s); ctx.fillStyle = 'rgba(0,20,50,0.35)';
    for (const k in PATHS) ctx.fill(PATHS[k]);
    ctx.restore();
    for (const k in PATHS) { const st = done[k]; ctx.fillStyle = st ? COL[st] : k[0] === '_' ? '#c9ced6' : '#e6e9ee'; ctx.fill(PATHS[k]); }
    ctx.lineWidth = Math.max(0.35, 1.1 / s); ctx.strokeStyle = 'rgba(40,55,80,0.55)'; ctx.lineJoin = 'round';
    for (const k in PATHS) ctx.stroke(PATHS[k]);
    // los países que ya pasaron se quedan con una cara pequeña del color de su categoría
    const toS = (x: number, y: number) => [W / 2 + (x - cx) * s, MY + (y - cy) * s];
    const flagOn = (it: any, a: number, scl: number) => {
      const p = PATHM[it.c]; if (!p) return;
      const [x0, y0, x1, y1] = G[it.c].bm;
      ctx.save(); ctx.translate(it.ax, it.ay); ctx.scale(scl, scl); ctx.translate(-it.ax, -it.ay);
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#fff'; ctx.globalAlpha = a; ctx.fill(p); ctx.shadowColor = 'transparent';
      ctx.save(); ctx.clip(p); const fl = FLAG[it.c]; if (fl) drawFlagCover(ctx, fl, x0, y0, x1, y1); ctx.restore();
      ctx.lineWidth = 3.2 / s; ctx.strokeStyle = '#fff'; ctx.stroke(p);
      ctx.restore(); ctx.globalAlpha = 1;
    };
    const recolor = (it: any, k: number) => {
      const p = PATHM[it.c]; if (!p || k <= 0) return;
      const [x0, y0, x1, y1] = G[it.c].bm;
      const R = Math.hypot(Math.max(it.ax - x0, x1 - it.ax), Math.max(it.ay - y0, y1 - it.ay)) * easeOut(k) * 1.05;
      ctx.save(); ctx.clip(p); ctx.beginPath(); ctx.arc(it.ax, it.ay, Math.max(0.01, R), 0, Math.PI * 2); ctx.fillStyle = COL[it.st]; ctx.fill(); ctx.restore();
      ctx.lineWidth = 2 / s; ctx.strokeStyle = COLD[it.st]; ctx.globalAlpha = clamp(k * 1.5); ctx.stroke(p); ctx.globalAlpha = 1;
    };
    // los 2 anteriores terminan de cambiar a su color; el actual enseña su bandera
    for (let j = Math.max(0, i - 2); j < i; j++) { const it = IT[j]; if (t < it.t1 + 0.35) { flagOn(it, 1 - lerp(t, it.t1, it.t1 + 0.3), 1); recolor(it, lerp(t, it.t1, it.t1 + 0.3)); } }
    const cur = i >= 0 && t < S.end ? IT[i] : null;
    if (cur) { const u = (t - cur.t) / 0.22; if (u > 0) flagOn(cur, clamp(u * 2), u < 1 ? 1 + 0.18 * (1 - back(u)) : 1); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cur) {
      const [sx, sy] = toS(cur.ax, cur.ay);
      const small = cur.r * s * 0.7 < 40;
      const u = popT(t, cur.t, 0.3);
      if (small) {
        const R = 52 * u; const py = sy - 74 * u;
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 14, py + R * 0.7); ctx.lineTo(sx + 14, py + R * 0.7); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(sx, py, R, 0, Math.PI * 2); ctx.clip();
        const fl = FLAG[cur.c]; if (fl) ctx.drawImage(fl, sx - R * 1.33, py - R, R * 2.66, R * 2);
        ctx.restore();
        ctx.beginPath(); ctx.arc(sx, py, R, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = COL[cur.st]; ctx.stroke();
        drawFace(ctx, sx, py + R * 0.05, R * 0.62, CAT[cur.st].mood, 0, t, i);
      } else {
        const r = clamp(cur.r * s * 0.7, 34, 120) * u;
        drawFace(ctx, sx, sy, r, CAT[cur.st].mood, 0, t, i);
      }
    }
    // final: todas las caras tristes de los países casi vacíos
    if (t >= S.end) {
      const k = clamp((t - S.end) / 0.6);
      for (const it of IT) {
        if (it.st !== 'A' && it.st !== 'B') continue;
        const r = clamp(it.r * s * 0.55, 0, 40); if (r < 9) continue;
        const [sx, sy] = toS(it.ax, it.ay);
        ctx.globalAlpha = k; drawFace(ctx, sx, sy, r * back(k), 'sad', 0, t, IT.indexOf(it)); ctx.globalAlpha = 1;
      }
    }
  }, [f, t]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />;
};

const Flag: React.FC<{c: string; w: number; style?: React.CSSProperties}> = ({c, w, style}) => (
  <img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{width: w, height: w * 0.72, objectFit: 'cover', borderRadius: 6, border: `3px solid ${INK}`, display: 'block', ...style}} />
);
const Box: React.FC<{style?: React.CSSProperties; children: any}> = ({style, children}) => (
  <div style={{position: 'absolute', background: '#fff', border: `5px solid ${INK}`, borderRadius: 22, boxShadow: '0 8px 0 rgba(0,0,0,0.35)', ...style}}>{children}</div>
);
const stroke = (w: number) => ({WebkitTextStroke: `${w}px ${INK}`, paintOrder: 'stroke fill' as any});

const Title: React.FC<{t: number}> = ({t}) => {
  const [t0, t1] = S.title; if (t > t1 + 0.3) return null;
  const a = 1 - lerp(t, t1, t1 + 0.3);
  const l = (k: number) => popT(t, t0 + k * 0.12, 0.35);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 430, textAlign: 'center', opacity: a, fontFamily: F1, lineHeight: 1.02}}>
      <div style={{fontSize: 108, color: '#fff', ...stroke(18), transform: `scale(${l(0)})`}}>¿CUÁNTO DEL</div>
      <div style={{fontSize: 140, color: '#ffd23f', ...stroke(20), transform: `scale(${l(1)})`}}>PLANETA</div>
      <div style={{fontSize: 140, color: '#fff', ...stroke(20), transform: `scale(${l(2)})`}}>SIGUE <span style={{color: '#9b5de5'}}>VACÍO?</span></div>
    </div>
  );
};

const Top: React.FC<{t: number}> = ({t}) => {
  if (t < S.title[1] - 0.2) return null;
  const a = popT(t, S.title[1] - 0.2, 0.35);
  const i = idxAt(t), n = i + 1;
  const pc = i >= 0 ? IT[i].cum : 0, km = i >= 0 ? IT[i].kmc : 0;
  const shown = Math.min(pc, S.total);
  const bar = shown / 100;
  const bc = shown >= 70 ? '#9b5de5' : shown >= 50 ? '#ee4646' : shown >= 25 ? '#ff8c2e' : '#2fbf63';
  return (
    <div style={{opacity: clamp(a), transform: `translateY(${(1 - a) * -60}px)`}}>
      <Box style={{left: 26, top: 120, height: 84, width: 560, display: 'flex', alignItems: 'center', padding: '0 18px', gap: 14}}>
        <div style={{background: '#9b5de5', color: '#fff', fontFamily: F1, fontSize: 28, padding: '6px 14px', borderRadius: 12, border: `3px solid ${INK}`}}>VACÍO</div>
        <div style={{fontFamily: F1, fontSize: 30, color: INK, lineHeight: 1}}>DEL MÁS LLENO<br />AL MÁS VACÍO</div>
      </Box>
      <div style={{position: 'absolute', left: 26, top: 222, display: 'flex', gap: 8}}>
        {[...S.cats].reverse().map((k: any) => (
          <div key={k.k} style={{background: k.col, color: txtOn(k.col), fontFamily: F1, fontSize: 24, padding: '4px 10px', borderRadius: 10, border: `3px solid ${INK}`}}>{k.short}</div>
        ))}
      </div>
      <Box style={{right: 26, top: 120, width: 420, height: 176, padding: '12px 20px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{fontFamily: F1, fontSize: 34, color: INK, lineHeight: 1}}>PAÍSES</div>
          <div style={{fontFamily: F1, fontSize: 70, color: INK, lineHeight: 1}}>{n > 0 ? n : 0}<span style={{fontSize: 28, color: '#6b7896'}}>/197</span></div>
        </div>
        <div style={{position: 'relative', height: 38, borderRadius: 19, border: `4px solid ${INK}`, background: '#eef1f6', marginTop: 8, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${bar * 100}%`, background: bc}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', fontFamily: F1, fontSize: 22, lineHeight: '31px', color: INK}}>{shown.toFixed(1).replace('.', ',')} % DEL PLANETA VACÍO</div>
        </div>
        <div style={{fontFamily: F2, fontWeight: 700, fontSize: 20, color: '#55627e', marginTop: 4}}>{(km / 1e6).toFixed(1).replace('.', ',')} millones de km² sin nadie</div>
      </Box>
    </div>
  );
};

const Caption: React.FC<{t: number}> = ({t}) => {
  const c = (S.caps as any[]).find((x) => t >= x.t0 && t < x.t1); if (!c) return null;
  const words = (c.w as any[]).filter((w) => t >= w[0] - 0.05);
  const a = popT(t, c.t0, 0.25);
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: 1250, textAlign: 'center', fontFamily: F1, fontSize: 74, color: '#fff', lineHeight: 1.08, ...stroke(14), transform: `scale(${0.85 + 0.15 * a})`}}>
      {words.map((w, k) => <span key={k} style={{color: w[2] ? '#ffd23f' : '#fff'}}>{w[1]} </span>)}
    </div>
  );
};

const Card: React.FC<{t: number}> = ({t}) => {
  if (t < S.title[1]) return null;
  const i = idxAt(t); if (i < 0) return null;
  const it = IT[i]; const a = popT(t, it.t, 0.18);
  const next = IT.slice(i + 1, i + 5);
  return (
    <>
      <Box style={{left: 26, top: 1560, height: 96, width: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: F1, fontSize: 22, color: '#55627e', lineHeight: 1}}>PAÍS</div>
        <div style={{fontFamily: F1, fontSize: 40, color: INK, lineHeight: 1}}>{i + 1}</div>
      </Box>
      <Box style={{left: 192, top: 1548, height: 120, width: 560, display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px', transform: `scale(${0.9 + 0.1 * a})`, transformOrigin: 'left center'}}>
        <Flag c={it.c} w={104} />
        <div style={{flex: 1, minWidth: 0}}>
          <div style={{fontFamily: F1, fontSize: it.n.length > 13 ? 26 : it.n.length > 9 ? 32 : 40, color: INK, lineHeight: 1, whiteSpace: 'nowrap', overflow: 'hidden'}}>{it.n.toUpperCase()}</div>
          <div style={{fontFamily: F2, fontWeight: 700, fontSize: 19, color: '#55627e', whiteSpace: 'nowrap'}}>{it.sub}</div>
        </div>
        <div style={{background: COL[it.st], color: txtOn(COL[it.st]), fontFamily: F1, fontSize: 38, padding: '6px 14px', borderRadius: 16, border: `4px solid ${INK}`, whiteSpace: 'nowrap'}}>{it.p} %</div>
      </Box>
      {next.length > 0 && (
        <Box style={{right: 26, top: 1572, height: 72, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 8}}>
          <div style={{fontFamily: F1, fontSize: 20, color: '#55627e', marginRight: 4}}>SIGUEN</div>
          {next.slice(0, 3).map((x: any) => <Flag key={x.c} c={x.c} w={52} />)}
        </Box>
      )}
    </>
  );
};

const Mile: React.FC<{t: number}> = ({t}) => {
  const m = (S.miles as any[]).filter((x) => t >= x.t && t < x.t + x.d).pop(); if (!m) return null;
  const a = popT(t, m.t, 0.35) * (1 - lerp(t, m.t + m.d - 0.2, m.t + m.d));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: m.y || 360, display: 'flex', justifyContent: 'center', opacity: clamp(a * 2)}}>
      <div style={{background: m.col, color: txtOn(m.col), fontFamily: F1, fontSize: m.fs || 64, padding: '10px 34px', borderRadius: 24, border: `6px solid ${INK}`, boxShadow: '0 10px 0 rgba(0,0,0,0.4)', transform: `scale(${a}) rotate(-2deg)`}}>{m.text}</div>
    </div>
  );
};

export const ShortVac: React.FC<{audio?: boolean}> = ({audio}) => {
  const f = useCurrentFrame(); const t = f / 60;
  return (
    <AbsoluteFill style={{background: '#1a6aa8'}}>
      <MapCanvas t={t} f={f} />
      <Title t={t} />
      <Top t={t} />
      <Mile t={t} />
      <Caption t={t} />
      <Card t={t} />
      {audio ? <Audio src={staticFile('svac.wav')} /> : null}
    </AbsoluteFill>
  );
};
