import React from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FitMxV} from './FitMxV';
import {FitArgV} from './FitArgV';
import {FitIndiaV} from './FitIndiaV';
import SMX from './hw/short_mx.json';
import SAR from './hw/short_ar.json';
import SIN from './hw/short_in.json';
import DMX from './hw/fitmx.json';
import DAR from './hw/fitar.json';
import DIN from './hw/fit.json';
const SRC: Record<string, any> = {mx: DMX, ar: DAR, in: DIN};
const DKA: Record<string, number> = {nofit: 0.45, answer: 0.4, cont: 0.4, times: 0.4, final: 0.5};
const cl = (v: number) => Math.max(0, Math.min(1, v));
const DATA: Record<string, any> = {mx: SMX, ar: SAR, in: SIN};
const COMP: Record<string, React.FC> = {mx: FitMxV, ar: FitArgV, in: FitIndiaV};
const Caps: React.FC<{caps: any[]}> = ({caps}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  const c = caps.find((x) => t >= x[0] && t < x[1]); if (!c) return null;
  const u = Math.min(1, (t - c[0]) / 0.12);
  return <div style={{position: 'absolute', top: 1215, left: 40, right: 40, textAlign: 'center', fontFamily: 'Lilita', fontSize: 66, lineHeight: 1.08, color: '#fff',
    WebkitTextStroke: '9px #111', paintOrder: 'stroke fill', textShadow: '0 6px 0 #111', transform: `scale(${0.85 + 0.15 * u})`, opacity: u} as any}>{c[2]}</div>;
};
const Band: React.FC<{k: string}> = ({k}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const s = f / fps; const S = DATA[k]; const D = SRC[k];
  const g = S.segs.find((x: number[]) => s >= x[0] && s < x[1]); if (!g) return null;
  let t = g[2] + (s - g[0]); const W = D.warp; if (W) { if (t >= W.ti + W.d) t -= W.d; else if (t >= W.ti) t = W.tf; }
  let dk = 0; for (const c of D.cards) { const a = DKA[c.k]; if (!a) continue; dk = Math.max(dk, a * cl((t - c.t0) / 0.3) * cl((c.t1 - t) / 0.3 + (c.k === 'final' ? 1 : 0))); }
  return dk > 0 ? <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 281, background: `rgba(15,25,45,${dk})`}} /> : null;
};
export const FitShort: React.FC<{k: string}> = ({k}) => {
  const {fps} = useVideoConfig(); const S = DATA[k]; const C = COMP[k];
  return (<AbsoluteFill style={{background: '#4fa3df'}}>
    {S.segs.map(([s0, s1, src]: number[], i: number) => (
      <Sequence key={i} from={Math.round(s0 * fps)} durationInFrames={Math.max(1, Math.round(s1 * fps) - Math.round(s0 * fps))}>
        <Sequence from={-Math.round(src * fps)}><C /></Sequence>
      </Sequence>))}
    <Band k={k} />
    <Caps caps={S.caps} />
    <Audio src={staticFile(`short_${k}.wav`)} />
  </AbsoluteFill>);
};
export const shortFrames = (k: string, fps: number) => Math.round(DATA[k].dur * fps);
