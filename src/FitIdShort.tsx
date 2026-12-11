import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {FitIdV} from './FitIdV';
import S from './hw/short_id.json';
import D from './hw/fitid.json';
const DKA: Record<string, number> = {nofit: 0.45, answer: 0.4, cont: 0.4, times: 0.4, final: 0.5};
const cl = (v: number) => Math.max(0, Math.min(1, v));
const Caps: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  const c = (S.caps as any[]).find((x) => t >= x[0] && t < x[1]); if (!c) return null;
  const u = Math.min(1, (t - c[0]) / 0.12);
  return <div style={{position: 'absolute', top: 1215, left: 40, right: 40, textAlign: 'center', fontFamily: 'Lilita', fontSize: 66, lineHeight: 1.08, color: '#fff',
    WebkitTextStroke: '9px #111', paintOrder: 'stroke fill', textShadow: '0 6px 0 #111', transform: `scale(${0.85 + 0.15 * u})`, opacity: u} as any}>{c[2]}</div>;
};
const Band: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const s = f / fps;
  const g = (S.segs as number[][]).find((x) => s >= x[0] && s < x[1]); if (!g) return null;
  const t = g[2] + (s - g[0]);
  let dk = 0; for (const c of (D as any).cards) { const a = DKA[c.k]; if (!a) continue; dk = Math.max(dk, a * cl((t - c.t0) / 0.3) * cl((c.t1 - t) / 0.3 + (c.k === 'final' ? 1 : 0))); }
  return dk > 0 ? <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 281, background: `rgba(15,25,45,${dk})`}} /> : null;
};
export const FitIdShort: React.FC = () => {
  const {fps} = useVideoConfig();
  return (<AbsoluteFill style={{background: '#4fa3df'}}>
    {(S.segs as number[][]).map(([s0, s1, src], i) => (
      <Sequence key={i} from={Math.round(s0 * fps)} durationInFrames={Math.max(1, Math.round(s1 * fps) - Math.round(s0 * fps))}>
        <Sequence from={-Math.round(src * fps)}><FitIdV /></Sequence>
      </Sequence>))}
    <Band /><Caps />
  </AbsoluteFill>);
};
export const idShortFrames = (fps: number) => Math.round(S.dur * fps);
