// ¿Cuál es el país más poderoso de Latinoamérica? — 10 categorías, top 5, tabla de puntos en vivo
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {PIECES, MAINPIECE} from './PolyWorld';
import {CODE, MAINCOL} from './HexWorld';
import {flagK, drawCover} from './flagfit';
import DJ from './hw/latam.json';

const fh = delayRender('latam-fonts');
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
]).then(() => continueRender(fh)).catch(() => continueRender(fh));

const D: any = DJ;
const W = 1920, H = 1080;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (i: number) => { let x = (i * 2654435761) | 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };

const LAT: string[] = D.lat;
const NAME: Record<string, string> = {MX: 'México', GT: 'Guatemala', SV: 'El Salvador', HN: 'Honduras', NI: 'Nicaragua', CR: 'Costa Rica', PA: 'Panamá', CU: 'Cuba', DO: 'Rep. Dominicana', HT: 'Haití', CO: 'Colombia', VE: 'Venezuela', EC: 'Ecuador', PE: 'Perú', BO: 'Bolivia', BR: 'Brasil', PY: 'Paraguay', CL: 'Chile', AR: 'Argentina', UY: 'Uruguay'};
const KOF: Record<string, number> = {}; CODE.forEach((c: string, k: number) => { KOF[c] = k; });
const LATK = new Set(LAT.map((c) => KOF[c]));
const SKIP = new Set(['XG', 'XC', 'QF', 'QI', 'QM', 'AQ']);

// main piece bbox (screen-map units = path units) and a deep interior point for faces
type Info = {bb: number[]; lp: number[]; e: number};
const INFO: Record<string, Info> = {};
(() => {
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; const cx = cv ? cv.getContext('2d') : null;
  for (const c of LAT) {
    const k = KOF[c]; const mp = MAINPIECE[k]; if (mp == null || mp < 0) continue; const p = PIECES[mp]; const b = p.bbox.map((v: number) => v / 4);
    let lp = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], best = -1;
    if (cx && p.path) {
      const N = 36; const pts: number[][] = []; const out: number[][] = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = b[0] + (b[2] - b[0]) * i / N, y = b[1] + (b[3] - b[1]) * j / N; (cx.isPointInPath(p.path, x, y) ? pts : out).push([x, y]); }
      for (let i = -1; i <= N + 1; i += 1) { out.push([b[0] + (b[2] - b[0]) * i / N, b[1] - 1]); out.push([b[0] + (b[2] - b[0]) * i / N, b[3] + 1]); out.push([b[0] - 1, b[1] + (b[3] - b[1]) * i / N]); out.push([b[2] + 1, b[1] + (b[3] - b[1]) * i / N]); }
      for (const q of pts) { let m = 1e9; for (const o of out) { const d = (q[0] - o[0]) ** 2 + (q[1] - o[1]) ** 2; if (d < m) m = d; } if (m > best) { best = m; lp = q; } }
    }
    const e = clamp(Math.sqrt(Math.max(best, 1)) * 0.45, 1.2, 9);
    INFO[c] = {bb: b, lp, e};
  }
})();
const unionBB = (cs: string[]) => { const bs = cs.map((c) => INFO[c]?.bb).filter(Boolean) as number[][]; return [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))]; };

// ---------- camera from focus list ----------
const VX = 960, VY = 540, VW = 980, VH = 930;
const focusSet = (f: any): string[] => (f === 'ALL' ? LAT : f === 'BRMX' ? ['BR', 'MX'] : f);
const camOf = (cs: string[]) => {
  const b = unionBB(cs); const bw = Math.max(b[2] - b[0], 8), bh = Math.max(b[3] - b[1], 8);
  const s = Math.min(VW / bw, VH / bh) * (cs.length >= 20 ? 0.86 : 0.62);
  const sc = Math.min(s, 7); return {x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 - (cs.length >= 20 ? 95 / sc : 0), s: sc};
};
const FOC: any[] = D.focus;
const CAMK = FOC.map((f) => ({t: f[0], ...camOf(focusSet(f[1])), set: focusSet(f[1])}));
const camAt = (t: number) => {
  let st = {x: CAMK[0].x, y: CAMK[0].y, s: CAMK[0].s};
  for (let i = 1; i < CAMK.length; i++) {
    const k = CAMK[i]; if (t < k.t) break; const u = ease(clamp((t - k.t) / 0.85));
    st = {x: st.x + (k.x - st.x) * u, y: st.y + (k.y - st.y) * u, s: Math.exp(Math.log(st.s) + (Math.log(k.s) - Math.log(st.s)) * u)};
  }
  const z = 1 + 0.025 * Math.sin(t * 0.35);
  return {cx: st.x + Math.sin(t * 0.21) * 4 / st.s, cy: st.y + Math.cos(t * 0.17) * 4 / st.s, s: st.s * z};
};
const activeAt = (t: number): Set<string> => { let s = LAT; for (const k of CAMK) { if (k.t > t) break; s = k.set; } return new Set(s); };

// ---------- scores ----------
const AW: any[] = D.awards; // [t, code, pts, cat]
const ATIMES = Array.from(new Set(AW.map((a) => a[0]))).sort((a, b) => a - b);
const scoresAt = (t: number) => { const s: Record<string, number> = {}; LAT.forEach((c) => (s[c] = 0)); for (const a of AW) if (a[0] <= t) s[a[1]] += a[2]; return s; };
const BASE = [...LAT].sort((a, b) => NAME[a].localeCompare(NAME[b]));
// ranking keeps the previous order on ties (stable), so rows only move when overtaken
const RANKS: {t: number; order: string[]; sc: Record<string, number>}[] = [];
(() => { let order = [...BASE]; RANKS.push({t: -1, order, sc: scoresAt(-1)}); for (const t of ATIMES) { const sc = scoresAt(t); order = [...order].sort((a, b) => sc[b] - sc[a]); RANKS.push({t, order, sc}); } })();
const rankState = (t: number) => { let i = 0; while (i + 1 < RANKS.length && RANKS[i + 1].t <= t) i++; return {cur: RANKS[i], prev: RANKS[Math.max(0, i - 1)], u: i === 0 ? 1 : ease(clamp((t - RANKS[i].t) / 0.7))}; };

// ---------- map drawing ----------
const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a6fb5'); g.addColorStop(1, '#174a85'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const cam = camAt(t); const act = activeAt(t); const allOn = act.size >= LAT.length;
  ctx.save(); ctx.translate(VX, VY); ctx.scale(cam.s, cam.s); ctx.translate(-cam.cx, -cam.cy);
  const lw = 1 / cam.s;
  const vx0 = cam.cx - VX / cam.s, vx1 = cam.cx + (W - VX) / cam.s, vy0 = cam.cy - VY / cam.s, vy1 = cam.cy + (H - VY) / cam.s;
  // ocean grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = lw * 1.2;
  for (let x = Math.floor(vx0 / 40) * 40; x < vx1; x += 40) { ctx.beginPath(); ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); ctx.stroke(); }
  for (let y = Math.floor(vy0 / 40) * 40; y < vy1; y += 40) { ctx.beginPath(); ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); ctx.stroke(); }
  const latP: any[] = [];
  for (const p of PIECES) {
    if (!p.path) continue; const b = p.bbox; const x0 = b[0] / 4, y0 = b[1] / 4, x1 = b[2] / 4, y1 = b[3] / 4;
    if (x1 < vx0 || x0 > vx1 || y1 < vy0 || y0 > vy1) continue; if (x1 - x0 > 900 || SKIP.has(CODE[p.k])) continue;
    if (LATK.has(p.k)) { latP.push(p); continue; }
    ctx.fillStyle = '#7d8a99'; ctx.fill(p.path); ctx.lineWidth = lw * 0.8; ctx.strokeStyle = 'rgba(40,50,60,0.7)'; ctx.stroke(p.path);
  }
  for (const p of latP) {
    const b = p.bbox; const c = CODE[p.k]; const on = allOn || act.has(c);
    ctx.save(); ctx.clip(p.path); ctx.fillStyle = MAINCOL[p.k] || '#ccc'; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4);
    const fl = flagK(p.k); if (fl) { const mp = PIECES[MAINPIECE[p.k]]; const bb = mp ? mp.bbox : b; drawCover(ctx, fl, bb[0] / 4, bb[1] / 4, (bb[2] - bb[0]) / 4, (bb[3] - bb[1]) / 4); }
    if (!on) { ctx.fillStyle = 'rgba(15,25,40,0.55)'; ctx.fillRect(b[0] / 4, b[1] / 4, (b[2] - b[0]) / 4, (b[3] - b[1]) / 4); }
    ctx.restore(); ctx.lineWidth = lw * (on && !allOn ? 2.2 : 1.1); ctx.strokeStyle = on && !allOn ? '#ffd23f' : '#111'; ctx.stroke(p.path);
  }
  // faces
  for (const c of LAT) {
    const I = INFO[c]; if (!I) continue; const on = allOn || act.has(c); const e = I.e * (on && !allOn ? 1.25 : 1);
    if (e * cam.s < 3.5) continue; const sc = scoresAt(t); const lead = Math.max(...Object.values(sc));
    drawFace(ctx, I.lp[0], I.lp[1], Math.min(e, 26 / cam.s * 1.6), t, c, on, lead > 0 && sc[c] === lead);
  }
  ctx.restore();
  // award pops in screen space
  for (const a of AW) {
    const dt = t - a[0]; if (dt < 0 || dt > 1.6) continue; const I = INFO[a[1]]; if (!I) continue;
    const X = (I.lp[0] - cam.cx) * cam.s + VX, Y = (I.lp[1] - cam.cy) * cam.s + VY - 60 - 50 * eOut(clamp(dt / 1.6));
    const u = back(clamp(dt / 0.3)); ctx.save(); ctx.globalAlpha = 1 - clamp((dt - 1.2) / 0.4); ctx.translate(X, Y); ctx.scale(u, u);
    ctx.font = '72px Lilita'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#111'; ctx.strokeText(`+${a[2]}`, 0, 0); ctx.fillStyle = a[2] >= 10 ? '#ffd23f' : '#7CFC5A'; ctx.fillText(`+${a[2]}`, 0, 0); ctx.restore();
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,30,0.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
};
const drawFace = (ctx: CanvasRenderingContext2D, x: number, y: number, e: number, t: number, c: string, on: boolean, lead: boolean) => {
  const ci = LAT.indexOf(c); const blink = ((t + ci * 0.7) % 4.1) < 0.12 ? 0.15 : 1; const gap = e * 0.95;
  for (const sgn of [-1, 1]) {
    const ex = x + sgn * gap * 0.8, ey = y; const ry = e * 0.8 * blink;
    ctx.beginPath(); ctx.ellipse(ex, ey, e * 0.55, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = e * 0.14; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.save(); ctx.clip(); const pr = e * 0.3; const lk = Math.sin(t * 0.8 + ci) * e * 0.12; ctx.beginPath(); ctx.arc(ex + lk, ey + e * 0.08, pr, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + lk - pr * 0.35, ey - pr * 0.3, pr * 0.32, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  }
  if (lead) { // small crown
    ctx.save(); ctx.translate(x, y - e * 1.55); const s = e * 0.9; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(-s, -s * 0.8); ctx.lineTo(-s * 0.5, -s * 0.35); ctx.lineTo(0, -s); ctx.lineTo(s * 0.5, -s * 0.35); ctx.lineTo(s, -s * 0.8); ctx.lineTo(s, 0); ctx.closePath();
    ctx.fillStyle = '#ffcc1f'; ctx.fill(); ctx.lineWidth = e * 0.14; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
  }
};
const MapCanvas: React.FC<{t: number}> = ({t}) => { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = ref.current; if (c) drawMap(c.getContext('2d')!, t); }); return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />; };

// ---------- HUD ----------
const F = {fontFamily: 'Lilita', letterSpacing: 0.5} as const;
const FR = {fontFamily: 'Fredoka', fontWeight: 700} as const;
const stroke = (c = '#111', w = 5) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const flagSrc = (c: string) => staticFile(`wflags/${c.toLowerCase()}.svg`);
const box = {background: '#fff', border: '4px solid #111', boxShadow: '0 6px 0 #111', borderRadius: 16} as const;
const FlagI: React.FC<{c: string; w: number; h?: number}> = ({c, w, h}) => <Img src={flagSrc(c)} style={{width: w, height: h || w * 0.66, objectFit: 'cover', border: '2px solid #111', borderRadius: 4, flexShrink: 0}} />;
const CATS: any[] = D.cats; const M = D.marks; const FIN = D.fin;

const Icon: React.FC<{n: string; s: number; col?: string}> = ({n, s, col = '#111'}) => {
  if (n === 'money') return <div style={{...F, fontSize: s * 0.95, lineHeight: `${s}px`, width: s, textAlign: 'center', color: '#1b9a3c'}}>$</div>;
  if (n === 'chart') return <svg width={s} height={s} viewBox="0 0 24 24"><rect x="2" y="13" width="4.5" height="9" fill="#1e63d6" /><rect x="9.7" y="8" width="4.5" height="14" fill="#1e63d6" /><rect x="17.4" y="2" width="4.5" height="20" fill="#1e63d6" /></svg>;
  if (n === 'ball') return <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#111" strokeWidth="1.8" /><polygon points="12,7 16,10 14.5,15 9.5,15 8,10" fill="#111" /><path d="M12 7V2.5M16 10l4-1.5M14.5 15l2.5 4M9.5 15l-2.5 4M8 10l-4-1.5" stroke="#111" strokeWidth="1.6" /></svg>;
  if (n === 'map') return <svg width={s} height={s} viewBox="0 0 24 24"><path d="M2 5l6-2.5 8 3 6-2.5v16l-6 2.5-8-3-6 2.5z" fill="#3fae5a" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8 2.5v16M16 5.5v16" stroke="#111" strokeWidth="1.4" /></svg>;
  return <Img src={staticFile(`hw/icons/${n}.svg`)} style={{width: s, height: s, filter: col === '#fff' ? 'invert(1)' : 'none'}} />;
};

// left: live standings
const Standings: React.FC<{t: number}> = ({t}) => {
  if (t < M.introEnd - 0.3 || t > FIN.F0 + 0.3) return null;
  const o = clamp((t - M.introEnd + 0.3) / 0.4) * (1 - clamp((t - FIN.F0) / 0.3));
  const {cur, prev, u} = rankState(t); const RH = 56, NS = 12;
  const catDone = CATS.filter((c) => c.t1 <= t).length;
  const lead = Math.max(...Object.values(cur.sc));
  return <div style={{position: 'absolute', left: 22, top: 22, width: 430, opacity: o, padding: '12px 14px 14px', ...box}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
      <div style={{...F, fontSize: 32, color: '#111'}}>CLASIFICACIÓN</div>
      <div style={{...F, fontSize: 22, color: '#1e63d6'}}>{catDone}/10</div></div>
    <div style={{position: 'relative', height: RH * NS, overflow: 'hidden', marginTop: 6}}>
      {LAT.map((c) => {
        const r0 = prev.order.indexOf(c), r1 = cur.order.indexOf(c); const r = r0 + (r1 - r0) * u; if (r > NS + 0.5) return null;
        const s0 = prev.sc[c], s1 = cur.sc[c]; const sv = Math.round(s0 + (s1 - s0) * clamp(u * 1.3)); const gained = s1 > s0 && u < 1;
        const isLead = lead > 0 && s1 === lead; const zero = s1 === 0;
        return <div key={c} style={{position: 'absolute', left: 0, right: 0, top: r * RH, height: RH - 6, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', borderRadius: 10,
          background: gained ? '#fff3b0' : isLead ? '#ffe680' : r1 % 2 ? '#f2f4f7' : '#fff', border: isLead ? '3px solid #111' : '3px solid transparent', opacity: zero ? 0.5 : 1, zIndex: gained ? 2 : 1}}>
          <div style={{...F, fontSize: 24, width: 28, color: '#555', textAlign: 'right'}}>{r1 + 1}</div>
          <FlagI c={c} w={48} h={32} />
          <div style={{...F, fontSize: 24, flex: 1, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{NAME[c].toUpperCase()}</div>
          {isLead && <Img src={staticFile('hw/icons/crown_gold.svg')} style={{width: 30, height: 30}} />}
          <div style={{...F, fontSize: 30, width: 50, textAlign: 'right', color: '#111', transform: `scale(${gained ? 1 + 0.25 * Math.sin(u * Math.PI) : 1})`}}>{sv}</div>
        </div>;
      })}
    </div>
  </div>;
};

// right: current category top 5
const CatPanel: React.FC<{t: number}> = ({t}) => {
  const c = CATS.find((x) => t >= x.tcard - 0.1 && t < x.t1); if (!c) return null;
  const o = clamp((t - c.tcard + 0.1) / 0.3) * (1 - clamp((t - c.t1 + 0.3) / 0.3)); const x = (1 - eOut(clamp((t - c.tcard + 0.1) / 0.4))) * 80;
  return <div style={{position: 'absolute', right: 22, top: 22, width: 440, opacity: o, transform: `translateX(${x}px)`, padding: '12px 14px 14px', ...box}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
      <div style={{width: 58, height: 58, borderRadius: 12, background: '#ffd23f', border: '3px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon n={c.icon} s={40} /></div>
      <div style={{flex: 1}}><div style={{...F, fontSize: 18, color: '#1e63d6', lineHeight: 1}}>CATEGORÍA {c.n}/10</div>
        <div style={{...F, fontSize: c.title.length > 16 ? 28 : 34, color: '#111', lineHeight: 1.05}}>{c.title}</div></div></div>
    <div style={{...FR, fontSize: 15, color: '#666', margin: '6px 0 8px'}}>{c.sub}</div>
    {c.rows.map((r: any) => {
      const shown = r.ta != null && t >= r.ta; const u = shown ? back(clamp((t - r.ta) / 0.35)) : 1; const multi = r.codes.length > 1;
      return <div key={r.r} style={{display: 'flex', alignItems: 'center', gap: 8, height: multi && shown ? 92 : 70, marginTop: 6, padding: '0 10px', borderRadius: 12, border: '3px solid #111',
        background: shown ? (r.r === 1 ? '#ffe680' : '#fff') : '#dfe3e8', transform: `scale(${u})`}}>
        <div style={{...F, fontSize: 34, width: 44, color: r.r === 1 ? '#c98a00' : '#111'}}>#{r.r}</div>
        {shown ? <>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 3, width: multi ? 104 : 54}}>{r.codes.map((k: string) => <FlagI key={k} c={k} w={multi ? 48 : 54} h={multi ? 32 : 36} />)}</div>
          <div style={{flex: 1, minWidth: 0}}>
            <div style={{...F, fontSize: multi ? 17 : 25, color: '#111', lineHeight: 1.05}}>{r.codes.map((k: string) => NAME[k].toUpperCase()).join(' · ')}</div>
            <div style={{...FR, fontSize: 18, color: '#1e63d6', lineHeight: 1.1}}>{r.val}</div></div>
          <div style={{...F, fontSize: 24, color: '#111', background: '#7CFC5A', border: '3px solid #111', borderRadius: 10, padding: '0 8px'}}>+{r.pts}</div>
        </> : <div style={{...F, fontSize: 34, color: '#9aa3ad', flex: 1, textAlign: 'center'}}>?</div>}
      </div>;
    })}
  </div>;
};

const Cards: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  const card = (key: string, t0: number, t1: number, el: (u: number, o: number) => React.ReactNode) => { if (t < t0 || t >= t1) return; const u = back(clamp((t - t0) / 0.35)); const o = 1 - clamp((t - t1 + 0.3) / 0.3); out.push(<React.Fragment key={key}>{el(u, o)}</React.Fragment>); };
  // intro
  card('q', 0, M.I1b + 0.2, (u, o) => <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 84, color: '#fff', ...stroke('#111', 12), lineHeight: 1}}>¿CUÁL ES EL PAÍS MÁS PODEROSO</div>
    <div style={{...F, fontSize: 108, color: '#ffd23f', ...stroke('#111', 14), lineHeight: 1.1}}>DE LATINOAMÉRICA?</div></div>);
  card('n', M.I1, M.I2, (u, o) => <div style={{position: 'absolute', bottom: 50, width: '100%', display: 'flex', justifyContent: 'center', gap: 18, opacity: o}}>
    {[['20', 'PAÍSES'], ['10', 'CATEGORÍAS']].map(([a, b], i) => <div key={i} style={{...box, padding: '8px 26px', display: 'flex', alignItems: 'baseline', gap: 10, transform: `scale(${back(clamp((t - M.I1 - i * 0.6) / 0.35))})`}}>
      <span style={{...F, fontSize: 64, color: '#e53935'}}>{a}</span><span style={{...F, fontSize: 40, color: '#111'}}>{b}</span></div>)}
    <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>{CATS.map((c, i) => <div key={i} style={{width: 66, height: 66, borderRadius: 12, ...box, boxShadow: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${back(clamp((t - M.I1 - 1.2 - i * 0.18) / 0.3))})`}}><Icon n={c.icon} s={44} /></div>)}</div></div>);
  card('p', M.I2 - 0.1, M.I3 + 0.4, (u, o) => <div style={{position: 'absolute', bottom: 60, width: '100%', display: 'flex', justifyContent: 'center', gap: 16, opacity: o}}>
    {[10, 8, 6, 4, 2].map((p, i) => <div key={i} style={{...box, padding: '8px 22px', textAlign: 'center', transform: `scale(${back(clamp((t - M.I2 - 1.6 - i * 0.45) / 0.3))})`, background: i === 0 ? '#ffe680' : '#fff'}}>
      <div style={{...F, fontSize: 36, color: '#555', lineHeight: 1}}>#{i + 1}</div><div style={{...F, fontSize: 56, color: '#111', lineHeight: 1}}>{p} PTS</div></div>)}</div>);
  card('v', M.I3 + 2.6, M.introEnd + 0.2, (u, o) => <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u}) rotate(-4deg)`}}>
    <div style={{...F, fontSize: 170, color: '#ffd23f', ...stroke('#111', 16)}}>¡VAMOS!</div></div>);
  // category intro cards
  for (const c of CATS) card('c' + c.n, c.tc, c.tcard, (u, o) => <AbsoluteFill style={{opacity: o}}>
    <AbsoluteFill style={{background: 'rgba(8,20,45,0.55)'}} />
    <div style={{position: 'absolute', top: 300, left: '50%', transform: `translateX(-50%) scale(${u})`, ...box, padding: '20px 60px 28px', textAlign: 'center', minWidth: 760}}>
      <div style={{...F, fontSize: 44, color: '#1e63d6'}}>{c.n === 10 ? 'ÚLTIMA CATEGORÍA' : `CATEGORÍA ${c.n} / 10`}</div>
      <div style={{display: 'flex', justifyContent: 'center', margin: '8px 0'}}><div style={{width: 130, height: 130, borderRadius: 24, background: '#ffd23f', border: '4px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon n={c.icon} s={92} /></div></div>
      <div style={{...F, fontSize: 92, color: '#111', lineHeight: 1}}>{c.title}</div>
      <div style={{...FR, fontSize: 26, color: '#666', marginTop: 6}}>{c.sub}</div></div></AbsoluteFill>);
  // final
  const sc = scoresAt(t + 100);
  card('tie', FIN.F0, FIN.F3, (u, o) => <div style={{position: 'absolute', top: 40, left: '50%', opacity: o, transform: `translateX(-50%) scale(${u})`, ...box, padding: '14px 40px 18px', textAlign: 'center', width: 1080}}>
    <div style={{...F, fontSize: 64, color: '#e53935'}}>¡EMPATE!</div>
    <div style={{display: 'flex', justifyContent: 'center', gap: 40, alignItems: 'flex-end'}}>
      {[['BR', 1], ['MX', 1], ['AR', 0.75]].map(([k, s]: any) => <div key={k} style={{textAlign: 'center', transform: `scale(${s})`, transformOrigin: 'bottom'}}>
        <FlagI c={k} w={150} h={100} /><div style={{...F, fontSize: 40, color: '#111'}}>{NAME[k].toUpperCase()}</div><div style={{...F, fontSize: 72, color: '#111', lineHeight: 1}}>{sc[k]} PTS</div></div>)}</div>
    {t >= FIN.F1 && <div style={{marginTop: 10, borderTop: '3px dashed #bbb', paddingTop: 10}}>
      <div style={{...F, fontSize: 34, color: '#1e63d6'}}>DESEMPATE: CATEGORÍAS GANADAS</div>
      {[['MX', ['TURISMO', 'PATRIMONIO'], FIN.F1 + 1.6], ['BR', ['ECONOMÍA', 'TERRITORIO', 'EJÉRCITO', 'POBLACIÓN'], FIN.F2 + 0.9]].map(([k, cs, t0]: any) => <div key={k} style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, opacity: clamp((t - t0 + 0.6) / 0.3)}}>
        <FlagI c={k} w={60} h={40} /><div style={{...F, fontSize: 36, width: 70, color: '#111'}}>{cs.length}</div>
        {cs.map((s2: string, i: number) => <div key={i} style={{...F, fontSize: 26, padding: '2px 12px', border: '3px solid #111', borderRadius: 10, background: '#ffe680', transform: `scale(${back(clamp((t - t0 - i * 0.5) / 0.3))})`}}>{s2}</div>)}</div>)}
    </div>}</div>);
  card('champ', FIN.champ, FIN.Q, (u, o) => <div style={{position: 'absolute', top: 36, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 54, color: '#fff', ...stroke('#111', 9)}}>EL PAÍS MÁS PODEROSO DE LATINOAMÉRICA</div>
    <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24, marginTop: 6}}><Img src={staticFile('hw/icons/crown_gold.svg')} style={{width: 110, height: 110}} />
      <div style={{...F, fontSize: 170, color: '#ffd23f', ...stroke('#111', 16), lineHeight: 1}}>BRASIL</div><Img src={staticFile('hw/icons/crown_gold.svg')} style={{width: 110, height: 110}} /></div></div>);
  card('ask', FIN.Q - 0.1, D.dur + 1, (u, o) => <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${u})`}}>
    <div style={{...F, fontSize: 130, color: '#ffd23f', ...stroke('#111', 14)}}>¿ESTÁS DE ACUERDO?</div>
    <div style={{...F, fontSize: 64, color: '#fff', ...stroke('#111', 8)}}>¡COMENTA!</div></div>);
  // confetti for the champion
  if (t >= FIN.champ && t < D.dur) { const dt = t - FIN.champ; for (let i = 0; i < 90; i++) { const x = hash(i) * W, y = -40 + (dt * (240 + 200 * hash(i + 99)) + hash(i + 7) * 300) % (H + 80); out.push(<div key={'cf' + i} style={{position: 'absolute', left: x + Math.sin(dt * 3 + i) * 20, top: y, width: 14, height: 9, background: ['#ffd23f', '#2fbf63', '#1e63d6', '#e53935', '#fff'][i % 5], transform: `rotate(${dt * 300 + i * 40}deg)`}} />); } }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const LatAm: React.FC = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; return (<AbsoluteFill style={{background: '#174a85'}}><MapCanvas t={t} /><Standings t={t} /><CatPanel t={t} /><Cards t={t} /></AbsoluteFill>); };
export const latFrames = (fps: number) => Math.round(D.dur * fps);
