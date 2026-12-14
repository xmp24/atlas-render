// Bday India: countryball characters (exact SVG flags, shading, expressive eyes, accessories)
import React from 'react';

export const INK = '#1b1430';
export type Expr = 'normal' | 'happy' | 'sad' | 'cry' | 'shock' | 'angry' | 'furious' | 'smug' | 'scared' | 'laugh' | 'proud' | 'dead' | 'calm';
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- flags (drawn in a w x h box at 0,0)
const star = (cx: number, cy: number, r: number) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.382 : r;
    d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2);
  }
  return d + 'Z';
};
export const Flag: React.FC<{c: string; w: number; h: number}> = ({c, w, h}) => {
  switch (c) {
    case 'IN': {
      const cx = w / 2, cy = h / 2, r = (h / 3) * 0.42;
      return <g>
        <rect width={w} height={h / 3 + 0.5} fill="#FF9933" /><rect y={h / 3} width={w} height={h / 3 + 0.5} fill="#FFFFFF" /><rect y={(2 * h) / 3} width={w} height={h / 3} fill="#138808" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#000080" strokeWidth={r * 0.11} />
        <circle cx={cx} cy={cy} r={r * 0.17} fill="#000080" />
        {Array.from({length: 24}, (_, i) => { const a = (i * Math.PI) / 12; return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke="#000080" strokeWidth={r * 0.045} />; })}
      </g>;
    }
    case 'ID': return <g><rect width={w} height={h / 2 + 0.5} fill="#E70011" /><rect y={h / 2} width={w} height={h / 2} fill="#FFFFFF" /></g>;
    case 'JP': return <g><rect width={w} height={h} fill="#FFFFFF" /><circle cx={w / 2} cy={h / 2} r={h * 0.3} fill="#BC002D" /></g>;
    case 'UK': {
      // 60x30 union jack scaled into w x h
      return <g transform={`scale(${w / 60},${h / 30})`}>
        <rect width={60} height={30} fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth={6} />
        <clipPath id="ukc"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#ukc)" stroke="#C8102E" strokeWidth={4} />
        <path d="M30,0 v30 M0,15 h60" stroke="#FFFFFF" strokeWidth={10} />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth={6} />
      </g>;
    }
    case 'US': {
      const sh = h / 13;
      return <g>
        {Array.from({length: 13}, (_, i) => <rect key={i} y={i * sh} width={w} height={sh + 0.5} fill={i % 2 ? '#FFFFFF' : '#B22234'} />)}
        <rect width={w * 0.4} height={sh * 7} fill="#3C3B6E" />
        {Array.from({length: 9}, (_, row) => Array.from({length: row % 2 ? 5 : 6}, (_, k) => { const cw = w * 0.4, ch = sh * 7; const x = ((row % 2 ? 2 : 1) + 2 * k) * cw / 12, y = (row + 1) * ch / 10; return <path key={row + '_' + k} d={star(x, y, ch * 0.045)} fill="#FFFFFF" />; }))}
      </g>;
    }
    case 'BT': {
      // diagonal: yellow upper-left (hoist), orange lower-right, white dragon along the diagonal
      const s = Math.min(w / 3, h / 2);
      return <g>
        <path d={`M0,0 H${w} L0,${h} Z`} fill="#FFD520" />
        <path d={`M${w},0 V${h} H0 Z`} fill="#FF4E12" />
        <g transform={`translate(${w / 2 + 0.12 * s},${h / 2 + 0.2 * s}) rotate(${(-Math.atan2(h, w) * 180) / Math.PI})`}>
          <path d={`M${-1.3 * s},${0.05 * s} C${-1.0 * s},${-0.3 * s} ${-0.7 * s},${0.3 * s} ${-0.35 * s},${0} S${0.3 * s},${-0.3 * s} ${0.7 * s},${0}`} fill="none" stroke="#F3EEE3" strokeWidth={0.24 * s} strokeLinecap="round" />
          <path d={`M${-1.3 * s},${0.05 * s} C${-1.0 * s},${-0.3 * s} ${-0.7 * s},${0.3 * s} ${-0.35 * s},${0} S${0.3 * s},${-0.3 * s} ${0.7 * s},${0}`} fill="none" stroke="#FFFFFF" strokeWidth={0.15 * s} strokeLinecap="round" />
          <path d={`M${0.62 * s},${-0.14 * s} Q${0.98 * s},${-0.22 * s} ${1.05 * s},${0} Q${0.98 * s},${0.2 * s} ${0.62 * s},${0.14 * s} Z`} fill="#FFFFFF" />
          <path d={`M${0.75 * s},${-0.16 * s} l${0.18 * s},${-0.2 * s} M${0.8 * s},${-0.12 * s} l${0.3 * s},${-0.1 * s}`} stroke="#FFFFFF" strokeWidth={0.05 * s} strokeLinecap="round" />
          {[-1.0, -0.45, 0.15].map((x, i) => <path key={i} d={`M${x * s},${0.08 * s} l${0.05 * s},${0.24 * s} l${0.08 * s},${-0.02 * s}`} stroke="#FFFFFF" strokeWidth={0.055 * s} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        </g>
      </g>;
    }
    case 'DE': return <g><rect width={w} height={h / 3 + .5} fill="#000" /><rect y={h / 3} width={w} height={h / 3 + .5} fill="#DD0000" /><rect y={(2 * h) / 3} width={w} height={h / 3} fill="#FFCE00" /></g>;
    case 'FR': return <g><rect width={w / 3 + .5} height={h} fill="#0055A4" /><rect x={w / 3} width={w / 3 + .5} height={h} fill="#FFF" /><rect x={(2 * w) / 3} width={w / 3} height={h} fill="#EF4135" /></g>;
    case 'IT': return <g><rect width={w / 3 + .5} height={h} fill="#009246" /><rect x={w / 3} width={w / 3 + .5} height={h} fill="#FFF" /><rect x={(2 * w) / 3} width={w / 3} height={h} fill="#CE2B37" /></g>;
    case 'RU': return <g><rect width={w} height={h / 3 + .5} fill="#FFF" /><rect y={h / 3} width={w} height={h / 3 + .5} fill="#0039A6" /><rect y={(2 * h) / 3} width={w} height={h / 3} fill="#D52B1E" /></g>;
    case 'NG': return <g><rect width={w / 3 + .5} height={h} fill="#008751" /><rect x={w / 3} width={w / 3 + .5} height={h} fill="#FFF" /><rect x={(2 * w) / 3} width={w / 3} height={h} fill="#008751" /></g>;
    case 'NL': return <g><rect width={w} height={h / 3 + .5} fill="#AE1C28" /><rect y={h / 3} width={w} height={h / 3 + .5} fill="#FFF" /><rect y={(2 * h) / 3} width={w} height={h / 3} fill="#21468B" /></g>;
    case 'SE': return <g><rect width={w} height={h} fill="#006AA7" /><rect x={w * 5 / 16} width={w * 2 / 16} height={h} fill="#FECC02" /><rect y={h * 4 / 10} width={w} height={h * 2 / 10} fill="#FECC02" /></g>;
    case 'TH': return <g><rect width={w} height={h} fill="#A51931" /><rect y={h / 6} width={w} height={(h * 4) / 6} fill="#F4F5F8" /><rect y={h / 3} width={w} height={h / 3} fill="#2D2A4A" /></g>;
    default: return <rect width={w} height={h} fill="#888" />;
  }
};
const RATIO: Record<string, number> = {IN: 1.5, ID: 1.5, JP: 1.5, UK: 2, US: 1.9, BT: 1.5};

// ---------------------------------------------------------------- eyes
export const Eyes: React.FC<{r: number; e: Expr; look: number; lookY?: number; blink: number; t: number; side?: number; wide?: boolean}> = ({r, e, look, lookY = 0, blink, t, wide}) => {
  const sw = r * 0.055;
  const xs = wide ? [-0.53 * r, 0.47 * r] : [-0.3 * r, 0.24 * r], cy = wide ? -0.04 * r : -0.12 * r, rx = (wide ? 0.165 : 0.19) * r, ry = (wide ? 0.2 : 0.235) * r;
  const lx = look * 0.07 * r, ly = lookY * 0.06 * r;
  const closed = blink > 0.5 && !['happy', 'laugh', 'proud', 'dead', 'calm'].includes(e);
  if (e === 'dead') return <g>{xs.map((x, i) => <g key={i} stroke={INK} strokeWidth={sw * 1.2} strokeLinecap="round"><line x1={x - rx * 0.6} y1={cy - ry * 0.5} x2={x + rx * 0.6} y2={cy + ry * 0.5} /><line x1={x + rx * 0.6} y1={cy - ry * 0.5} x2={x - rx * 0.6} y2={cy + ry * 0.5} /></g>)}</g>;
  if (e === 'happy' || e === 'laugh' || e === 'proud' || (e === 'calm' && true)) {
    const up = e === 'calm' ? -1 : 1;
    return <g>{xs.map((x, i) => <path key={i} d={`M${x - rx},${cy + ry * 0.2 * up} Q${x},${cy - ry * 1.1 * up} ${x + rx},${cy + ry * 0.2 * up}`} fill="none" stroke={INK} strokeWidth={sw * 1.5} strokeLinecap="round" />)}
      {(e === 'laugh' || e === 'happy') && xs.map((x, i) => <ellipse key={'b' + i} cx={x + (i ? 0.08 : -0.08) * r} cy={cy + ry * 1.25} rx={rx * 0.6} ry={ry * 0.28} fill="#ff6b8b" opacity={0.45} />)}
    </g>;
  }
  if (closed) return <g>{xs.map((x, i) => <path key={i} d={`M${x - rx},${cy} Q${x},${cy + ry * 0.4} ${x + rx},${cy}`} fill="none" stroke={INK} strokeWidth={sw * 1.4} strokeLinecap="round" />)}</g>;
  const big = e === 'shock' ? 1.22 : e === 'scared' ? 1.08 : 1;
  const pr = (e === 'shock' ? 0.28 : e === 'scared' ? 0.3 : 0.42) * rx;
  const tremble = e === 'scared' ? Math.sin(t * 2.7) * 0.02 * r : 0;
  const red = e === 'furious';
  return <g>
    {xs.map((x, i) => {
      const d = i === 0 ? 1 : -1;
      const ex = x + tremble, erx = rx * big, ery = ry * big;
      const clipId = `ec${Math.round(r)}${i}${e}`;
      let lid: string | null = null;
      if (e === 'sad' || e === 'cry') lid = `M${ex - erx * 1.3},${cy - ery * (d > 0 ? 0.2 : 1.2)} L${ex + erx * 1.3},${cy - ery * (d > 0 ? 1.2 : 0.2)} L${ex + erx * 1.3},${cy - ery * 2} L${ex - erx * 1.3},${cy - ery * 2} Z`;
      if (e === 'angry' || e === 'furious') lid = `M${ex - erx * 1.3},${cy - ery * (d > 0 ? 1.1 : 0.05)} L${ex + erx * 1.3},${cy - ery * (d > 0 ? 0.05 : 1.1)} L${ex + erx * 1.3},${cy - ery * 2} L${ex - erx * 1.3},${cy - ery * 2} Z`;
      if (e === 'smug') lid = `M${ex - erx * 1.3},${cy - ery * 0.05} L${ex + erx * 1.3},${cy - ery * 0.15} L${ex + erx * 1.3},${cy - ery * 2} L${ex - erx * 1.3},${cy - ery * 2} Z`;
      return <g key={i}>
        <clipPath id={clipId}><ellipse cx={ex} cy={cy} rx={erx} ry={ery} /></clipPath>
        <ellipse cx={ex} cy={cy} rx={erx} ry={ery} fill={red ? '#ffd5d5' : '#FFFFFF'} />
        <g clipPath={`url(#${clipId})`}>
          <circle cx={ex + lx} cy={cy + ly + (e === 'sad' || e === 'cry' ? ery * 0.25 : 0)} r={pr} fill={red ? '#c0001a' : INK} />
          <circle cx={ex + lx - pr * 0.35} cy={cy + ly - pr * 0.4 + (e === 'sad' || e === 'cry' ? ery * 0.25 : 0)} r={pr * 0.32} fill="#fff" />
          {lid && <path d={lid} fill={INK} opacity={0.92} />}
          {(e === 'cry') && <ellipse cx={ex} cy={cy + ery * 0.85} rx={erx} ry={ery * 0.35} fill="#7fd3ff" opacity={0.7} />}
        </g>
        <ellipse cx={ex} cy={cy} rx={erx} ry={ery} fill="none" stroke={INK} strokeWidth={sw} />
      </g>;
    })}
    {e === 'cry' && xs.map((x, i) => {
      const ph = (t * 0.06 + i * 0.5) % 1;
      return <g key={'t' + i}>
        <path d={`M${x - rx * 0.2},${cy + ry * 0.9} q${-rx * 0.15},${r * 0.35} ${rx * 0.1},${r * 0.62}`} stroke="#7fd3ff" strokeWidth={r * 0.07} fill="none" strokeLinecap="round" opacity={0.85} />
        <ellipse cx={x - rx * 0.1} cy={cy + ry + ph * r * 0.7} rx={r * 0.04} ry={r * 0.055} fill="#7fd3ff" opacity={1 - ph} />
      </g>;
    })}
    {e === 'scared' && <path d={`M${0.55 * r},${-0.6 * r} q${0.08 * r},${0.15 * r} 0,${0.22 * r} q${-0.08 * r},${-0.07 * r} 0,${-0.22 * r}`} fill="#9be1ff" stroke={INK} strokeWidth={sw * 0.5} />}
  </g>;
};

// ---------------------------------------------------------------- accessories
const Acc: React.FC<{a: string; r: number; t: number}> = ({a, r, t}) => {
  const sw = r * 0.05;
  if (a === 'partyhat') return <g transform={`translate(${0.18 * r},${-0.86 * r}) rotate(14)`}>
    <defs><clipPath id={`ph${Math.round(r)}`}><path d={`M${-0.3 * r},0 L0,${-0.72 * r} L${0.3 * r},0 Z`} /></clipPath></defs>
    <path d={`M${-0.3 * r},0 L0,${-0.72 * r} L${0.3 * r},0 Z`} fill="#7b2ff7" />
    <g clipPath={`url(#ph${Math.round(r)})`}>{[0, 1, 2, 3].map((i) => <rect key={i} x={-0.4 * r} y={-0.72 * r + i * 0.2 * r} width={0.8 * r} height={0.08 * r} fill={i % 2 ? '#FF9933' : '#22c55e'} transform={`rotate(-20)`} />)}</g>
    <path d={`M${-0.3 * r},0 L0,${-0.72 * r} L${0.3 * r},0 Z`} fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
    <circle cx={0} cy={-0.74 * r} r={0.09 * r} fill="#ffd400" stroke={INK} strokeWidth={sw * 0.8} />
  </g>;
  if (a === 'tophat') return <g transform={`translate(${-0.05 * r},${-0.86 * r}) rotate(-6)`}>
    <rect x={-0.42 * r} y={-0.06 * r} width={0.84 * r} height={0.12 * r} rx={0.05 * r} fill="#1d1d24" stroke={INK} strokeWidth={sw} />
    <rect x={-0.27 * r} y={-0.62 * r} width={0.54 * r} height={0.58 * r} rx={0.04 * r} fill="#23232c" stroke={INK} strokeWidth={sw} />
    <rect x={-0.27 * r} y={-0.17 * r} width={0.54 * r} height={0.09 * r} fill="#C8102E" />
  </g>;
  if (a === 'monocle') return <g><circle cx={0.24 * r} cy={-0.12 * r} r={0.26 * r} fill="none" stroke="#d4a017" strokeWidth={sw * 0.8} /><path d={`M${0.44 * r},${0.02 * r} q${0.12 * r},${0.3 * r} ${0.02 * r},${0.55 * r}`} stroke="#d4a017" strokeWidth={sw * 0.4} fill="none" /></g>;
  if (a === 'headband') return <g>
    <path d={`M${-0.97 * r},${-0.45 * r} Q0,${-0.7 * r} ${0.97 * r},${-0.45 * r}`} stroke="#fff" strokeWidth={0.13 * r} fill="none" />
    <path d={`M${-0.97 * r},${-0.45 * r} Q0,${-0.7 * r} ${0.97 * r},${-0.45 * r}`} stroke={INK} strokeWidth={0.17 * r} fill="none" opacity={0.25} strokeDasharray="0" />
    <circle cx={0} cy={-0.58 * r} r={0.07 * r} fill="#BC002D" />
    <path d={`M${-0.95 * r},${-0.45 * r} l${-0.25 * r},${0.12 * r + Math.sin(t * 0.3) * 0.05 * r} M${-0.95 * r},${-0.45 * r} l${-0.22 * r},${0.25 * r}`} stroke="#fff" strokeWidth={0.07 * r} strokeLinecap="round" />
  </g>;
  if (a === 'cap') return <g transform={`translate(0,${-0.7 * r}) rotate(-8)`}>
    <path d={`M${-0.62 * r},${0.12 * r} Q${-0.6 * r},${-0.42 * r} 0,${-0.44 * r} Q${0.6 * r},${-0.42 * r} ${0.62 * r},${0.12 * r} Z`} fill="#1e3a8a" stroke={INK} strokeWidth={sw} />
    <path d={`M${0.5 * r},${0.1 * r} Q${0.95 * r},${0.05 * r} ${1.1 * r},${0.2 * r} L${0.55 * r},${0.2 * r} Z`} fill="#1e3a8a" stroke={INK} strokeWidth={sw} />
  </g>;
  if (a === 'flower') return <g transform={`translate(${-0.5 * r},${-0.72 * r})`}>
    {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={Math.cos((i * 2 * Math.PI) / 5) * 0.12 * r} cy={Math.sin((i * 2 * Math.PI) / 5) * 0.12 * r} rx={0.11 * r} ry={0.11 * r} fill="#ffb3c7" stroke={INK} strokeWidth={sw * 0.5} />)}
    <circle r={0.07 * r} fill="#ffd400" />
  </g>;
  return null;
};

// ---------------------------------------------------------------- shading overlay
const Shade: React.FC<{r: number; id: string}> = ({r, id}) => <g>
  <defs>
    <radialGradient id={`hl${id}`} cx="0.32" cy="0.28" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.55" stopColor="#fff" stopOpacity="0.05" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id={`sh${id}`} cx="0.42" cy="0.38" r="0.68"><stop offset="0.55" stopColor="#120a2a" stopOpacity="0" /><stop offset="0.9" stopColor="#120a2a" stopOpacity="0.28" /><stop offset="1" stopColor="#120a2a" stopOpacity="0.42" /></radialGradient>
  </defs>
  <rect x={-r * 1.6} y={-r * 1.6} width={r * 3.2} height={r * 3.2} fill={`url(#sh${id})`} />
  <rect x={-r * 1.6} y={-r * 1.6} width={r * 3.2} height={r * 3.2} fill={`url(#hl${id})`} />
  <ellipse cx={-0.42 * r} cy={-0.55 * r} rx={0.2 * r} ry={0.1 * r} fill="#fff" opacity={0.55} transform={`rotate(-35 ${-0.42 * r} ${-0.55 * r})`} />
</g>;

// ---------------------------------------------------------------- the character
export type BallProps = {c: string; r: number; e: Expr; t: number; look?: number; lookY?: number; blinkSeed?: number; sx?: number; sy?: number; rot?: number; acc?: string[]; gray?: number; wet?: number};
const NEPAL = (r: number) => {
  // double pennant scaled to fit radius r (character height ~ 2.3r)
  const s = r / 50;
  return {s, d: `M${-45 * s},${-62 * s} L${48 * s},${-6 * s} L${-12 * s},${-6 * s} L${48 * s},${58 * s} L${-45 * s},${58 * s} Z`};
};
export const Ball: React.FC<BallProps> = ({c, r, e, t, look = 0, lookY = 0, blinkSeed = 0, sx = 1, sy = 1, rot = 0, acc = [], gray = 0, wet = 0}) => {
  const id = `${c}${Math.round(r)}`;
  const per = 170 + blinkSeed * 37, ph = (t + blinkSeed * 53) % per;
  const blink = ph < 7 ? 1 : 0;
  const pad = r * 2.2;
  const filt = gray ? `grayscale(${gray})` : undefined;
  if (c === 'NP') {
    const {s, d} = NEPAL(r);
    return <svg width={pad * 2} height={pad * 2} viewBox={`${-pad} ${-pad} ${pad * 2} ${pad * 2}`} style={{overflow: 'visible', filter: filt}}>
      <g transform={`rotate(${rot}) scale(${sx},${sy})`}>
        <clipPath id={`cl${id}`}><path d={d} /></clipPath>
        <path d={d} fill="#003893" stroke={INK} strokeWidth={r * 0.07} strokeLinejoin="round" />
        <path d={d} fill="#DC143C" transform={`scale(0.86) translate(${-2 * s},${0})`} />
        <g clipPath={`url(#cl${id})`}>
          {/* moon */}
          <g transform={`translate(${-22 * s},${-22 * s})`}>
            <path d={`M${-9 * s},${-4 * s} A${9 * s},${9 * s} 0 0 0 ${9 * s},${-4 * s} A${9 * s},${6.5 * s} 0 0 1 ${-9 * s},${-4 * s} Z`} fill="#fff" />
            <circle cx={0} cy={2.5 * s} r={4.2 * s} fill="#fff" />
            {Array.from({length: 8}, (_, i) => { const a = Math.PI * (0.15 + (i * 0.7) / 7); return <path key={i} d={`M${Math.cos(a) * 5 * s},${2.5 * s + Math.sin(a) * 5 * s} L${Math.cos(a) * 7.6 * s},${2.5 * s + Math.sin(a) * 7.6 * s}`} stroke="#fff" strokeWidth={1.8 * s} />; })}
          </g>
          {/* sun */}
          <g transform={`translate(${-22 * s},${34 * s})`}>
            <circle r={6.5 * s} fill="#fff" />
            {Array.from({length: 12}, (_, i) => { const a = (i * Math.PI) / 6; return <path key={i} d={`M${Math.cos(a - 0.15) * 6 * s},${Math.sin(a - 0.15) * 6 * s} L${Math.cos(a) * 11 * s},${Math.sin(a) * 11 * s} L${Math.cos(a + 0.15) * 6 * s},${Math.sin(a + 0.15) * 6 * s} Z`} fill="#fff" />; })}
          </g>
          <g transform={`translate(${6 * s},${-28 * s})`}><Shade r={r * 1.1} id={id} /></g>
          <g transform={`translate(${2 * s},${22 * s})`}><Shade r={r * 0.9} id={id + 'b'} /></g>
        </g>
        <g transform={`translate(${8 * s},${0 * s}) scale(0.82)`}><Eyes r={r} e={e} look={look} lookY={lookY} blink={blink} t={t} /></g>
        {acc.map((a) => <g key={a} transform={`translate(${-10 * s},${-14 * s})`}><Acc a={a} r={r} t={t} /></g>)}
      </g>
    </svg>;
  }
  const ratio = RATIO[c] || 1.5;
  const fw = 2 * r * ratio * 0.95, fh = 2 * r * 1.0;
  return <svg width={pad * 2} height={pad * 2} viewBox={`${-pad} ${-pad} ${pad * 2} ${pad * 2}`} style={{overflow: 'visible', filter: filt}}>
    <g transform={`rotate(${rot}) scale(${sx},${sy})`}>
      <clipPath id={`cl${id}`}><circle r={r} /></clipPath>
      <g clipPath={`url(#cl${id})`}>
        <g transform={`translate(${-fw / 2},${-fh / 2})`}><Flag c={c} w={fw} h={fh} /></g>
        <Shade r={r} id={id} />
        {wet > 0 && Array.from({length: 14}, (_, i) => <circle key={i} cx={(((i * 37) % 17) / 17 - 0.5) * 1.6 * r} cy={(((i * 53) % 13) / 13 - 0.5) * 1.6 * r} r={r * (0.06 + ((i * 7) % 5) * 0.025)} fill="#fffdf2" opacity={0.95 * wet} />)}
      </g>
      <circle r={r} fill="none" stroke={INK} strokeWidth={r * 0.065} />
      <Eyes r={r} e={e} look={look} lookY={lookY} blink={blink} t={t} wide={c === 'IN'} />
      {acc.map((a) => <Acc key={a} a={a} r={r} t={t} />)}
    </g>
  </svg>;
};

// small flat round flag icon (for chat bubbles / subtitles)
export const FlagDot: React.FC<{c: string; s: number}> = ({c, s}) => {
  const r = s / 2;
  if (c === 'NP') return <svg width={s} height={s} viewBox={`${-r} ${-r} ${s} ${s}`}><circle r={r} fill="#DC143C" stroke="#fff" strokeWidth={s * 0.08} /><circle cx={-r * 0.2} cy={-r * 0.25} r={r * 0.2} fill="#fff" /><circle cx={-r * 0.2} cy={r * 0.35} r={r * 0.22} fill="#fff" /></svg>;
  const ratio = RATIO[c] || 1.5;
  return <svg width={s} height={s} viewBox={`${-r} ${-r} ${s} ${s}`}>
    <clipPath id={`fd${c}${s}`}><circle r={r} /></clipPath>
    <g clipPath={`url(#fd${c}${s})`}><g transform={`translate(${-r * ratio},${-r})`}><Flag c={c} w={2 * r * ratio} h={2 * r} /></g></g>
    <circle r={r - s * 0.03} fill="none" stroke="#fff" strokeWidth={s * 0.06} />
  </svg>;
};
export const RectFlag: React.FC<{c: string; w: number}> = ({c, w}) => {
  const h = w / 1.5;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{borderRadius: w * 0.08, boxShadow: '0 2px 6px rgba(0,0,0,.35)'}}><Flag c={c} w={w} h={h} /></svg>;
};
export const cl01 = cl;
