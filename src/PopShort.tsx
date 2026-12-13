import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {PopFit} from './PopFit';
import SJ from './hw/pops_cur.json';
const D: any = SJ;
const srcT = (A: number[][], s: number) => { if (s <= A[0][0]) return A[0][1]; for (let i = 1; i < A.length; i++) if (s <= A[i][0]) { const [s0, t0] = A[i - 1], [s1, t1] = A[i]; return t0 + (t1 - t0) * (s - s0) / (s1 - s0); } return A[A.length - 1][1]; };
const F = {fontFamily: 'Lilita', color: '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 7px 0 #111'} as any;
export const PopShort: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const s = f / fps;
  const t = srcT(D.anchors, s);
  const cap = D.caps.find((c: any) => s >= c[0] && s < c[1]);
  const ti = Math.min(1, s / 0.18), to = Math.max(0, Math.min(1, (D.tq - s) / 0.25));
  return (<AbsoluteFill style={{background: '#4fa3df'}}>
    <PopFit v short tt={t} />
    {to > 0 && <div style={{position: 'absolute', top: 560, left: 30, right: 30, textAlign: 'center', opacity: to, transform: `scale(${0.7 + 0.3 * ti})`}}>
      {D.title.map((l: string, i: number) => <div key={i} style={{...F, fontSize: i === 2 ? 130 : 96, lineHeight: 1.02, color: i === 2 ? '#ffd23f' : '#fff'}}>{l}</div>)}</div>}
    {s >= D.ta && <div style={{position: 'absolute', top: 640, left: 0, right: 0, textAlign: 'center', transform: `scale(${Math.min(1, 0.5 + (s - D.ta) / 0.25)})`}}>
      <div style={{...F, fontSize: 230, lineHeight: 1, color: '#ffd23f'}}>{D.answer}</div>
      {D.ansTxt.map((l: string, i: number) => <div key={i} style={{...F, fontSize: 92, lineHeight: 1.05}}>{l}</div>)}</div>}
    {cap && s >= D.tq - 0.05 && s < D.ta && <div style={{position: 'absolute', top: 1330, left: 40, right: 40, textAlign: 'center', ...F, fontSize: 66, lineHeight: 1.08}}>{cap[2]}</div>}
  </AbsoluteFill>);
};
export const popsFrames = (fps: number) => Math.round(D.T * fps);
