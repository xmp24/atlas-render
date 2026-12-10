// Every Empire That Ever Ruled Your Country — mapa con banderas y ojos, país por país
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES, MAINPIECE as MP0, PIECES_OF} from './PolyWorld';
import {flagBmp, KOF, COUNTRIES} from './HexWorld';
import DJ from './hw/emp.json';
import {flagK, drawCover, EXTRA} from './flagfit';
// pieza principal: Dinamarca = la península (no Groenlandia)
const MAINPIECE = MP0.slice();
{ const dk = KOF['DK']; if (dk !== undefined && PIECES_OF[dk]) { let best = -1, bd = 1e9; for (const i of PIECES_OF[dk]) { const c = PIECES[i].c; const d = Math.abs(c[0] - 4048) + Math.abs(c[1] - 1100); if (d < bd) { bd = d; best = i; } } if (best >= 0) MAINPIECE[dk] = best; } }
const FBOX = new Map<number, number[]>();
const flagBox = (k: number, i: number) => {
  const m = MAINPIECE[k]; if (m === undefined || m < 0) return PIECES[i].bbox;
  let fb = FBOX.get(k);
  if (!fb) { const mp = PIECES[m]; fb = mp.bbox.slice();
    if (fb[2] - fb[0] > 2800) { const c = mp.c; fb = [c[0] - 120, c[1] - 90, c[0] + 120, c[1] + 90]; }
    for (const j of PIECES_OF[k]) { const p = PIECES[j]; if (j === m) continue; if (Math.abs(p.c[0] - mp.c[0]) < 240 && Math.abs(p.c[1] - mp.c[1]) < 180 && p.bbox[2] - p.bbox[0] < 2800) { fb = [Math.min(fb[0], p.bbox[0]), Math.min(fb[1], p.bbox[1]), Math.max(fb[2], p.bbox[2]), Math.max(fb[3], p.bbox[3])]; } }
    FBOX.set(k, fb); }
  const p = PIECES[i]; const b = p.bbox;
  if (b[0] >= fb[0] - 40 && b[2] <= fb[2] + 40 && b[1] >= fb[1] - 40 && b[3] <= fb[3] + 40) return fb;
  // pieza lejana (Groenlandia, Alaska, islas): caja propia; si cruza el antimeridiano, caja como la principal centrada en la pieza
  if (b[2] - b[0] > 2800) { const w = fb[2] - fb[0], h = fb[3] - fb[1]; return [p.c[0] - w / 2, p.c[1] - h / 2, p.c[0] + w / 2, p.c[1] + h / 2]; }
  return b;
};
const REAL = new Set<number>(COUNTRIES.map((c, i) => (c.cont !== 'XX' ? i : -1)).filter((i) => i >= 0));

const fh = delayRender('emp-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
  new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
  new FontFace('Fredoka', `url(${staticFile('fredoka700-ext.woff2')})`, {weight: '700', unicodeRange: 'U+0100-024F'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(fh); }).catch(() => continueRender(fh));

type Item = {k: string; n: string; e: string[]; t0: number; tr: number; t1: number; reg: string; rank: number};
const D: any = DJ;
const ITEMS: Item[] = D.items;
const EMP: Record<string, {n: string; c: string}> = D.emp;
type B = 'Z' | 'L' | 'M' | 'H';
const bucket = (n: number): B => (n === 0 ? 'Z' : n <= 2 ? 'L' : n <= 4 ? 'M' : 'H');
const COL: Record<B, string> = {Z: '#ffd23f', L: '#27d36a', M: '#ff9f1a', H: '#ff3b30'};
const BLBL: Record<B, string> = {Z: 'NEVER', L: '1-2', M: '3-4', H: '5+'};
const W = 1920, H = 1080;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const back = (u: number) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const IT = new Map<number, Item>();
ITEMS.forEach((it) => IT.set(KOF[it.k], it));
const camAt = (t: number) => {
  const K = D.cam as number[][];
  let st = {x: K[0][1], y: K[0][2], s: K[0][3]};
  let lastEnd = 0;
  for (let i = 1; i < K.length; i++) {
    const [t0, x, y, s, dur] = K[i];
    if (t < t0) break;
    const u = dur > 0 ? ease(clamp((t - t0) / dur)) : 1;
    const ls = Math.log(st.s) + (Math.log(s) - Math.log(st.s)) * u;
    st = {x: st.x + (x - st.x) * u, y: st.y + (y - st.y) * u, s: Math.exp(ls)};
    lastEnd = t0 + dur;
  }
  const push = 1 + 0.035 * clamp((t - lastEnd) / 3);
  return {cx: st.x, cy: st.y, s: st.s * push};
};
// ojos: Z orgulloso, L tranquilo, M serio, H enfadado
const drawEyes = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, b: B, t: number, seed: number) => {
  const gap = e * 0.62;
  const blink = ((t + seed * 7) % 4.1) < 0.12 ? 0.15 : 1;
  const look = Math.sin(t * 0.7 + seed * 6) * 0.18;
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.translate(x + sgn * gap, y);
    ctx.beginPath(); ctx.ellipse(0, 0, e * 0.5, e * 0.58 * blink, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = Math.max(1.5, e * 0.1); ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip();
    const pr = e * 0.24; const px = (look + (b === 'H' ? -sgn * 0.08 : 0)) * e, py = b === 'Z' ? -e * 0.05 : e * 0.04;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fillStyle = b === 'H' ? '#d1170c' : b === 'Z' ? '#b8860b' : '#2b2b2b'; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, pr * 0.5, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.28, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    if (b === 'M') { ctx.fillStyle = '#3a3f48'; ctx.fillRect(-e, -e, e * 2, e * 0.75); }
    ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, e * 0.17);
    ctx.beginPath();
    if (b === 'H') { ctx.moveTo(-sgn * e * 0.55, -e * 0.78); ctx.lineTo(sgn * e * 0.5, -e * 0.42); }
    else if (b === 'Z') { ctx.moveTo(-sgn * e * 0.5, -e * 0.62); ctx.lineTo(sgn * e * 0.45, -e * 0.86); }
    else if (b === 'M') { ctx.moveTo(-sgn * e * 0.5, -e * 0.66); ctx.lineTo(sgn * e * 0.5, -e * 0.56); }
    else { ctx.moveTo(-sgn * e * 0.5, -e * 0.74); ctx.lineTo(sgn * e * 0.48, -e * 0.7); }
    ctx.stroke(); ctx.restore();
  }
};
const drawWorld = (ctx: CanvasRenderingContext2D, t: number) => {
  const cam = camAt(t); const s = cam.s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1200);
  g.addColorStop(0, '#2463b8'); g.addColorStop(1, '#123a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ox = W / 2 - cam.cx * s, oy = H / 2 - cam.cy * s;
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
  const sp = 70 * Math.max(0.6, Math.min(3, s * 2)); const y0 = ((oy % sp) + sp) % sp;
  for (let y = y0 - sp; y < H + sp; y += sp) { ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin((x - ox) * 0.012 + t * 0.6 + y * 0.03) * 6; x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
  ctx.restore();
  ctx.setTransform(s * 4, 0, 0, s * 4, ox, oy);
  const Q = 0.25; const S4 = s * 4;
  const vx0 = cam.cx - W / 2 / s, vx1 = cam.cx + W / 2 / s, vy0 = cam.cy - H / 2 / s, vy1 = cam.cy + H / 2 / s;
  const cur = ITEMS.find((it) => t >= it.t0 && t < it.t1);
  const curK = cur ? KOF[cur.k] : -1;
  // gancho: Egipto y Nepal se ven desde el principio
  const hookK = t < D.hook.end ? new Set([KOF['EG'], ...(t >= D.hook.np ? [KOF['NP']] : [])]) : null;
  for (let i = 0; i < PIECES.length; i++) {
    const p = PIECES[i]; if (p.k === undefined || !p.path || !REAL.has(p.k)) continue;
    const b = p.bbox; if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
    const it = IT.get(p.k);
    const isHook = hookK && hookK.has(p.k);
    const rev = isHook || (it && t >= it.tr);
    const pr = isHook ? clamp((t - (p.k === KOF['NP'] ? D.hook.np : D.hook.eg)) / 0.35) : it ? clamp((t - it.tr) / 0.35) : 0;
    const v = hash(p.k) * 14;
    ctx.fillStyle = `rgb(${150 + v},${160 + v},${170 + v})`; ctx.fill(p.path);
    if (!rev || pr < 1) { const ff0 = flagK(p.k); if (ff0) { const bb0 = flagBox(p.k, i); ctx.save(); ctx.clip(p.path); ctx.globalAlpha = 0.22; drawCover(ctx, ff0, bb0[0] * Q, bb0[1] * Q, (bb0[2] - bb0[0]) * Q, (bb0[3] - bb0[1]) * Q); ctx.restore(); } }
    if (rev) {
      const fb = flagBmp(p.k);
      ctx.save(); ctx.clip(p.path);
      if (pr < 1) { const mp = PIECES[MAINPIECE[p.k]]; const r = pr * Math.hypot(mp.bbox[2] - mp.bbox[0], mp.bbox[3] - mp.bbox[1]) * 1.1 + 2; ctx.beginPath(); ctx.arc(mp.c[0] * Q, mp.c[1] * Q, r * Q, 0, Math.PI * 2); ctx.clip(); }
      const bb = flagBox(p.k, i);
      const ff = flagK(p.k); if (ff) drawCover(ctx, ff, bb[0] * Q, bb[1] * Q, (bb[2] - bb[0]) * Q, (bb[3] - bb[1]) * Q); else if (fb) ctx.drawImage(fb, bb[0] * Q, bb[1] * Q, (bb[2] - bb[0]) * Q, (bb[3] - bb[1]) * Q); else { ctx.fillStyle = '#fff'; ctx.fill(p.path); }
      ctx.restore();
    }
    ctx.lineWidth = 1.3 / S4; ctx.strokeStyle = '#1a202b'; ctx.stroke(p.path);
    if (rev && it) {
      const bk = bucket(it.e.length); const isCur = p.k === curK;
      ctx.save(); ctx.lineWidth = (isCur ? 4.5 : 2.2) / S4; ctx.strokeStyle = COL[bk]; ctx.globalAlpha = isCur ? 1 : 0.85;
      if (isCur) { ctx.shadowColor = COL[bk]; ctx.shadowBlur = 18; }
      ctx.stroke(p.path); ctx.restore();
    }
  }
  // territorios que no son país (Groenlandia, Guayana Francesa...): bandera del dueño cuando el dueño ya ha salido; si no, tierra neutra
  for (const xp of EXTRA) {
    if (!xp.path) continue; const b = xp.bbox;
    if (b[2] * 4 < vx0 || b[0] * 4 > vx1 || b[3] * 4 < vy0 || b[1] * 4 > vy1) continue;
    const ok = xp.owner ? KOF[xp.owner] : undefined; const oit = ok !== undefined ? IT.get(ok) : undefined;
    const on = !!oit && t >= oit.tr; const pr = on ? clamp((t - oit!.tr) / 0.35) : 0;
    ctx.fillStyle = xp.owner ? 'rgb(157,167,177)' : 'rgb(205,196,170)'; ctx.fill(xp.path);
    if (on) { ctx.save(); ctx.globalAlpha = pr; ctx.clip(xp.path); drawCover(ctx, flagK(ok!), b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.restore(); }
    ctx.lineWidth = 1.3 / S4; ctx.strokeStyle = '#1a202b'; ctx.stroke(xp.path);
    if (on) { ctx.save(); ctx.lineWidth = 1.6 / S4; ctx.strokeStyle = COL[bucket(oit!.e.length)]; ctx.globalAlpha = 0.7; ctx.stroke(xp.path); ctx.restore(); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sx = (x: number) => x * s + ox, sy = (y: number) => y * s + oy;
  const list: {k: number; b: B; tr: number}[] = ITEMS.filter((it) => t >= it.tr).map((it) => ({k: KOF[it.k], b: bucket(it.e.length), tr: it.tr}));
  if (hookK) { list.push({k: KOF['EG'], b: 'H', tr: D.hook.eg}); if (t >= D.hook.np) list.push({k: KOF['NP'], b: 'Z', tr: D.hook.np}); }
  for (const f of list) {
    const mp = PIECES[MAINPIECE[f.k]]; if (!mp) continue;
    const b = mp.bbox; const x = sx(mp.c[0]), y = sy(mp.c[1]);
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    const bw = (b[2] - b[0]) * s, bh = (b[3] - b[1]) * s;
    const pop = back(clamp((t - f.tr - 0.1) / 0.35)); if (pop <= 0.01) continue;
    const isCur = f.k === curK;
    if (Math.min(bw, bh) >= 26) {
      drawEyes(ctx, x, y, clamp(Math.min(bw, bh) * 0.2, 9, 62) * pop, f.b, t, f.k);
    } else {
      const r = (isCur ? 26 : 12) * pop; const fb = flagBmp(f.k);
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
      ctx.save(); ctx.clip(); { const ff = flagK(f.k); if (ff) drawCover(ctx, ff, x - r, y - r, r * 2, r * 2); else if (fb) ctx.drawImage(fb, x - r * 1.4, y - r, r * 2.8, r * 2); } ctx.restore();
      ctx.lineWidth = isCur ? 3.5 : 2; ctx.strokeStyle = COL[f.b]; ctx.stroke(); ctx.restore();
      drawEyes(ctx, x, y - r * 0.05, r * 0.42, f.b, t, f.k);
    }
  }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; drawWorld(c.getContext('2d')!, t); });
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />;
};
const Flag: React.FC<{c: string; w: number; h?: number; r?: number}> = ({c, w, h, r = 4}) => (
  <Img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{width: w, height: h || w * 0.68, objectFit: 'cover', borderRadius: r, border: '2px solid #111', boxSizing: 'border-box'}} />
);
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const Chip: React.FC<{code: string; main?: boolean; u: number}> = ({code, main, u}) => {
  const e = EMP[code];
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 6, padding: main ? '5px 12px' : '4px 10px', borderRadius: 10, background: e.c, border: main ? '4px solid #ffd23f' : '3px solid #111',
      boxShadow: main ? '0 0 18px #ffd23f' : '0 3px 0 #0007', transform: `scale(${back(u)})`, opacity: clamp(u * 3)}}>
      {main && <span style={{fontSize: 22}}>👑</span>}
      <span style={{...F, fontSize: main ? 24 : 19, color: '#fff', ...stroke('#111', main ? 4 : 3), whiteSpace: 'nowrap'}}>{e.n.toUpperCase()}</span>
    </div>
  );
};
const Hud: React.FC<{t: number}> = ({t}) => {
  const done = ITEMS.filter((it) => t >= it.tr);
  const n: Record<B, number> = {Z: 0, L: 0, M: 0, H: 0}; done.forEach((it) => n[bucket(it.e.length)]++);
  const cur = ITEMS.find((it) => t >= it.t0 && t < it.t1);
  const hudIn = clamp((t - D.hook.end) / 0.4);
  const fin = t >= D.final;
  const inTop = t >= D.top3;
  const top = [...done].sort((a, b) => b.e.length - a.e.length || b.tr - a.tr).slice(0, 5);
  const bump = (bk: B) => { const it = [...done].reverse().find((x) => bucket(x.e.length) === bk); return it ? 1 + 0.35 * Math.max(0, 1 - (t - it.tr) / 0.3) : 1; };
  return (
    <AbsoluteFill style={{opacity: hudIn}}>
      <div style={{position: 'absolute', top: 20, width: '100%', textAlign: 'center', ...F, fontSize: 32, color: '#fff', ...stroke('#111', 5)}}>
        👑 HOW MANY EMPIRES RULED <span style={{color: '#ffd23f'}}>YOUR COUNTRY?</span>
      </div>
      <div style={{position: 'absolute', left: 30, bottom: 34, display: 'flex', gap: 12}}>
        {(['Z', 'L', 'M', 'H'] as B[]).map((bk) => (
          <div key={bk} style={{width: 104, padding: '8px 0 6px', borderRadius: 16, background: '#111c', border: `4px solid ${COL[bk]}`, textAlign: 'center'}}>
            <div style={{...F, fontSize: 48, color: COL[bk], ...stroke('#000', 4), transform: `scale(${bump(bk)})`}}>{n[bk]}</div>
            <div style={{...F, fontSize: 17, color: '#fff'}}>{bk === 'Z' ? 'NEVER' : BLBL[bk] + ' EMPIRES'}</div>
          </div>
        ))}
      </div>
      {!fin && !inTop && top.length > 0 && (
        <div style={{position: 'absolute', right: 26, top: 230, width: 330}}>
          <div style={{...F, fontSize: 26, color: '#ff3b30', ...stroke('#111', 5), marginBottom: 8, textAlign: 'center'}}>🔥 MOST CONQUERED</div>
          {top.map((it, i) => (
            <div key={it.k} style={{display: 'flex', alignItems: 'center', gap: 10, height: 46, marginBottom: 8, padding: '0 10px', borderRadius: 12, background: '#0d1628dd', border: `3px solid ${cur && cur.k === it.k ? COL[bucket(it.e.length)] : '#0000'}`}}>
              <div style={{...F, fontSize: 22, color: '#ffd23f', width: 26}}>{i + 1}</div>
              <Flag c={it.k} w={40} />
              <div style={{...F, fontSize: 21, color: '#fff', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{it.n}</div>
              <div style={{...F, fontSize: 24, color: '#111', background: COL[bucket(it.e.length)], padding: '1px 10px', borderRadius: 8}}>{it.e.length}</div>
            </div>
          ))}
        </div>
      )}
      {cur && !fin && (() => {
        const u = ease(clamp((t - cur.t0 - 0.05) / 0.3)); const v = clamp((t - cur.tr) / 0.25); const o = 1 - clamp((t - (cur.t1 - 0.2)) / 0.2);
        const bk = bucket(cur.e.length); const big = cur.rank > 0;
        return (
          <div style={{position: 'absolute', left: 960 - 470, bottom: 30, width: 940, opacity: u * o, transform: `translateY(${(1 - u) * 40}px)`}}>
            {v > 0 && cur.e.length > 0 && (
              <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 10}}>
                {cur.e.map((c, i) => <Chip key={c} code={c} main={i === 0} u={clamp((t - cur.tr - 0.1 - i * (big ? 0.45 : 0.09)) / 0.25)} />)}
              </div>
            )}
            <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 16px', borderRadius: 18, background: '#0d1628f2', border: `4px solid ${v > 0 ? COL[bk] : '#fff6'}`, boxShadow: v > 0 ? `0 0 26px ${COL[bk]}88` : 'none'}}>
              <Flag c={cur.k} w={78} />
              <div style={{...F, fontSize: cur.n.length > 16 ? 28 : 36, color: '#fff', flex: 1, whiteSpace: 'nowrap'}}>{cur.n.toUpperCase()}</div>
              {v > 0 && (cur.e.length === 0 ? (
                <div style={{...F, fontSize: 30, color: '#111', background: COL.Z, padding: '6px 16px', borderRadius: 12, transform: `scale(${back(v)})`}}>👑 NEVER RULED BY AN EMPIRE</div>
              ) : (
                <div style={{display: 'flex', alignItems: 'center', gap: 10, transform: `scale(${back(v)})`}}>
                  <div style={{...F, fontSize: 64, color: COL[bk], ...stroke('#000', 6), lineHeight: 1}}>{cur.e.length}</div>
                  <div style={{...F, fontSize: 24, color: '#fff', lineHeight: 1}}>{cur.e.length === 1 ? 'EMPIRE' : 'EMPIRES'}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
      {(() => {
        const it = [...ITEMS].reverse().find((x) => x.reg && t >= x.t0 - 0.2);
        if (!it || fin || it.reg === 'TOP 3') return null; const dt = t - it.t0 + 0.2; if (dt > 2.2) return null;
        const u = ease(clamp(dt / 0.3)) * (1 - clamp((dt - 1.9) / 0.3));
        return <div style={{position: 'absolute', left: 34, top: 90, ...F, fontSize: 44, color: '#ffd23f', ...stroke('#111', 6), opacity: u, transform: `translateX(${(1 - u) * -80}px)`}}>{it.reg}</div>;
      })()}
      {(() => {
        const it = ITEMS.find((x) => x.rank && t >= x.t0 && t < x.t1); if (!it) return null;
        const u = back(clamp((t - it.t0) / 0.4));
        return <div style={{position: 'absolute', left: 40, top: 110, ...F, fontSize: 150, color: '#ffd23f', ...stroke('#111', 12), transform: `scale(${u})`, transformOrigin: 'left top'}}>#{it.rank}</div>;
      })()}
    </AbsoluteFill>
  );
};
const Intro: React.FC<{t: number}> = ({t}) => {
  const h = D.hook; if (t > h.end + 0.4) return null;
  const o = 1 - clamp((t - h.end) / 0.35);
  const eg = t >= h.eg && t < h.np; const np = t >= h.np && t < h.title; const ti = t >= h.title;
  const a = back(clamp((t - h.eg - 0.2) / 0.4)), b = back(clamp((t - h.np - 0.1) / 0.4)), c = back(clamp((t - h.title) / 0.45)), d = back(clamp((t - h.title - 0.35) / 0.45));
  return (
    <AbsoluteFill style={{opacity: o}}>
      {eg && <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', transform: `scale(${a})`}}>
        <div style={{...F, fontSize: 90, color: '#fff', ...stroke('#111', 10)}}>EGYPT</div>
        <div style={{...F, fontSize: 150, color: '#ff3b30', ...stroke('#111', 14), marginTop: -20}}>8 EMPIRES</div></div>}
      {np && <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', transform: `scale(${b})`}}>
        <div style={{...F, fontSize: 90, color: '#fff', ...stroke('#111', 10)}}>NEPAL</div>
        <div style={{...F, fontSize: 150, color: '#ffd23f', ...stroke('#111', 14), marginTop: -20}}>ZERO</div></div>}
      {ti && <div style={{position: 'absolute', top: 280, width: '100%', textAlign: 'center'}}>
        <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12), transform: `scale(${c})`}}>EVERY EMPIRE THAT RULED</div>
        <div style={{...F, fontSize: 140, color: '#ffd23f', ...stroke('#111', 14), transform: `scale(${d})`, marginTop: -10}}>YOUR COUNTRY</div></div>}
    </AbsoluteFill>
  );
};
const Outro: React.FC<{t: number}> = ({t}) => {
  if (t < D.q) return null;
  const qu = back(clamp((t - D.q) / 0.4));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `rgba(5,10,25,${0.5 * clamp((t - D.q) / 0.4)})`}} />
      <div style={{position: 'absolute', top: 320, width: '100%', textAlign: 'center', transform: `scale(${qu})`}}>
        <div style={{...F, fontSize: 96, color: '#fff', ...stroke('#111', 12)}}>WHICH EMPIRE RULED</div>
        <div style={{...F, fontSize: 124, color: '#ffd23f', ...stroke('#111', 14)}}>YOUR COUNTRY?</div>
        <div style={{...F, fontSize: 48, color: '#fff', ...stroke('#111', 6), marginTop: 10}}>👇 COMMENT BELOW 👇</div>
      </div>
    </AbsoluteFill>
  );
};
export const EmpRuled: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  return (
    <AbsoluteFill style={{background: '#123a7a'}}>
      <MapCanvas t={t} /><Hud t={t} /><Intro t={t} /><Outro t={t} />
    </AbsoluteFill>
  );
};
export const empFrames = (fps: number) => Math.round(D.dur * fps);
