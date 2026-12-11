import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {FitIdSV} from './FitIdSV';
import S from './hw/short_id.json';

const Caps: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  const c = (S.caps as any[]).find((x) => t >= x[0] && t < x[1]); if (!c) return null;
  const u = Math.min(1, (t - c[0]) / 0.12);
  return <div style={{position: 'absolute', top: 1215, left: 40, right: 40, textAlign: 'center', fontFamily: 'Lilita', fontSize: 66, lineHeight: 1.08, color: '#fff',
    WebkitTextStroke: '9px #111', paintOrder: 'stroke fill', textShadow: '0 6px 0 #111', transform: `scale(${0.85 + 0.15 * u})`, opacity: u} as any}>{c[2]}</div>;
};
export const FitIdShort: React.FC = () => (<AbsoluteFill style={{background: '#4fa3df'}}><FitIdSV /><Caps /></AbsoluteFill>);
export const idShortFrames = (fps: number) => Math.round(S.dur * fps);
