import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, Freeze} from 'remotion';
import {FitMxV} from './FitMxV';
import {FitArgV} from './FitArgV';
import {FitIndiaV} from './FitIndiaV';
import {FitUsV} from './FitUsV';
import A1 from './hw/s2_mx.json';
import A2 from './hw/s2_ar.json';
import A3 from './hw/s2_in.json';
import A4 from './hw/s2_us.json';
const DATA: Record<string, any> = {mx: A1, ar: A2, in: A3, us: A4};
const COMP: Record<string, React.FC> = {mx: FitMxV, ar: FitArgV, in: FitIndiaV, us: FitUsV};
const srcT = (A: number[][], s: number) => { if (s <= A[0][0]) return A[0][1]; for (let i = 1; i < A.length; i++) if (s <= A[i][0]) { const [s0, t0] = A[i - 1], [s1, t1] = A[i]; return t0 + (t1 - t0) * (s - s0) / (s1 - s0); } return A[A.length - 1][1]; };
const F = {fontFamily: 'Lilita', color: '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 7px 0 #111'} as any;
export const FitShort2: React.FC<{k: string}> = ({k}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const s = f / fps; const D = DATA[k]; const C = COMP[k];
  const t = srcT(D.anchors, s);
  const cap = D.caps.find((c: any) => s >= c[0] && s < c[1]);
  const ti = Math.min(1, s / 0.18), to = Math.max(0, Math.min(1, (D.tq - s) / 0.25));
  return (<AbsoluteFill style={{background: '#4fa3df'}}>
    <Freeze frame={Math.round(t * fps)}><C /></Freeze>
    {to > 0 && <div style={{position: 'absolute', top: 470, left: 30, right: 30, textAlign: 'center', opacity: to, transform: `scale(${0.7 + 0.3 * ti})`}}>
      {D.title.map((l: string, i: number) => <div key={i} style={{...F, fontSize: i === 2 ? 118 : 96, lineHeight: 1.02, color: i === 2 ? '#ffd23f' : '#fff'}}>{l}</div>)}</div>}
    {cap && s >= D.tq - 0.05 && <div style={{position: 'absolute', top: 1215, left: 40, right: 40, textAlign: 'center', ...F, fontSize: 70, lineHeight: 1.08}}>{cap[2]}</div>}
    <Audio src={staticFile(`s2_${k}.wav`)} />
  </AbsoluteFill>);
};
export const s2Frames = (k: string, fps: number) => Math.round(DATA[k].T * fps);
