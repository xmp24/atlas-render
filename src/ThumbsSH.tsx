// Miniaturas de los shorts originales de The Last Nation (wc, ai, f30), horizontal 1280x720 y vertical 1080x1920
import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {COUNTRIES} from './HexWorld';
import {INK, font} from './lib3';
import {Glow, Embers} from './ThumbsPro';
import {CBall} from './ThumbsCB';
const K = (c: string) => COUNTRIES.findIndex((x) => x.c === c);
const Big: React.FC<{text: string; x: number; y: number; size: number; col?: string; rot?: number}> = ({text, x, y, size, col = '#fff', rot = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,0) rotate(${rot}deg)`, ...font, fontSize: size, color: col, WebkitTextStroke: `${size * 0.16}px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.07}px 0 ${INK}`, whiteSpace: 'nowrap', lineHeight: 1}}>{text}</div>
);
const Icon: React.FC<{src: string; x: number; y: number; w: number; bg: string; rot?: number; glow?: string}> = ({src, x, y, w, bg, rot = 0, glow = 'rgba(0,0,0,0)'}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: y - w / 2, width: w, height: w, transform: `rotate(${rot}deg)`, filter: `drop-shadow(0 0 3px ${INK}) drop-shadow(0 0 3px ${INK}) drop-shadow(0 0 30px ${glow})`}}>
    <div style={{width: '100%', height: '100%', background: bg, WebkitMaskImage: `url(${staticFile(src)})`, WebkitMaskSize: 'contain', WebkitMaskRepeat: 'no-repeat', WebkitMaskPosition: 'center'}} /></div>
);
const GOLD = 'linear-gradient(180deg,#fff6b0 0%,#ffd23f 40%,#d18a00 100%)';
const Chip: React.FC<{x: number; y: number; w: number}> = ({x, y, w}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: y - w / 2, width: w, height: w, filter: 'drop-shadow(0 0 40px #39f0ff)'}}>
    {[0, 1, 2, 3].map((side) => Array.from({length: 6}, (_, i) => { const p = w * (0.2 + i * 0.12); const L = w * 0.16, T = w * 0.05;
      const st: React.CSSProperties = side === 0 ? {left: p - T / 2, top: -L * 0.2, width: T, height: L} : side === 1 ? {left: p - T / 2, bottom: -L * 0.2, width: T, height: L} : side === 2 ? {top: p - T / 2, left: -L * 0.2, width: L, height: T} : {top: p - T / 2, right: -L * 0.2, width: L, height: T};
      return <div key={side * 10 + i} style={{position: 'absolute', ...st, background: '#d9b45a', border: `3px solid ${INK}`, borderRadius: 3}} />; }))}
    <div style={{position: 'absolute', inset: w * 0.1, background: 'linear-gradient(135deg,#2b2f3a,#11141b)', border: `${w * 0.025}px solid ${INK}`, borderRadius: w * 0.06, boxShadow: 'inset 0 0 0 6px #3ce8ff55'}}>
      <div style={{position: 'absolute', inset: '22%', border: '4px solid #39f0ff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', ...font, fontSize: w * 0.2, color: '#39f0ff'}}>AI</div>
    </div>
  </div>
);
type L = {W: number; H: number; v: boolean};
const S: Record<string, (l: L) => React.ReactNode> = {
  ep1: ({W, H}) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, #3a7bd5 0%, #12306b 55%, #050b1f 100%)'}} />
    <Embers n={40} seed={9} c="#ffd27a" />
    <Glow x={W / 2} y={H * 0.6} r={480} c="rgba(255,220,120,0.45)" />
    <div style={{position: 'absolute', left: 980, top: 40, width: 230, height: 230, borderRadius: '50%', background: '#5b92e5', border: `10px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...font, fontSize: 110, color: '#fff', WebkitTextStroke: `10px ${INK}`, paintOrder: 'stroke fill'}}>UN</div>
    <div style={{position: 'absolute', left: 960, top: 140, width: 270, height: 34, background: '#e01b24', border: `6px solid ${INK}`, transform: 'rotate(45deg)'}} />
    <div style={{position: 'absolute', left: 960, top: 140, width: 270, height: 34, background: '#e01b24', border: `6px solid ${INK}`, transform: 'rotate(-45deg)'}} />
    <CBall k={K('MX')} size={300} x={190} y={480} eyes="angry" look={1} />
    <CBall k={K('CN')} size={300} x={1090} y={500} eyes="angry" look={-1} />
    <CBall k={K('US')} size={430} x={640} y={450} eyes="shades" crown />
    <CBall k={K('BR')} size={170} x={400} y={640} eyes="smug" />
    <CBall k={K('TW')} size={130} x={880} y={650} eyes="scared" sweat />
    <Big text="NO RULES!" x={470} y={30} size={150} col="#ffd23f" rot={-3} />
  </>),
  wc: ({W, H, v}) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #ffd35a 0%, #e0561c 45%, #5a0d08 100%)'}} />
    <Glow x={W * 0.6} y={H * 0.45} r={v ? 700 : 520} c="rgba(255,240,150,0.6)" />
    {Array.from({length: 40}, (_, i) => <div key={i} style={{position: 'absolute', left: (i * 211) % W, top: (i * 137) % H, width: 14, height: 26, background: ['#ffd23f', '#d0181e', '#fff'][i % 3], transform: `rotate(${i * 37}deg)`, border: `2px solid ${INK}`, opacity: 0.85}} />)}
    <CBall k={K('AR')} size={v ? 360 : 260} x={v ? 250 : 170} y={v ? 1430 : 560} eyes="angry" look={1} tears />
    <CBall k={K('ES')} size={v ? 740 : 560} x={v ? W / 2 : 760} y={v ? 1040 : 420} eyes="shades" crown />
    <Icon src="hw/icons/trophy-cup.svg" x={v ? 820 : 1110} y={v ? 1330 : 540} w={v ? 380 : 300} bg={GOLD} rot={12} glow="#ffe08a" />
    <CBall k={K('CV')} size={v ? 230 : 150} x={v ? 900 : 1200} y={v ? 1720 : 130} eyes="smug" crown />
    <Big text="CHAMPIONS!" x={v ? W / 2 : 420} y={v ? 230 : 30} size={v ? 160 : 118} col="#ffd23f" rot={-3} />
    {v && <Big text="SPAIN 1 - 0 ARGENTINA" x={W / 2} y={420} size={74} />}
    {!v && <Big text="1 - 0" x={330} y={170} size={110} />}
  </>),
  ai: ({W, H, v}) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #26306b 0%, #0d1033 60%, #04050f 100%)'}} />
    {Array.from({length: 18}, (_, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: (i + 0.5) * H / 18, height: 2, background: 'rgba(57,240,255,0.12)'}} />)}
    {Array.from({length: 30}, (_, i) => <div key={'c' + i} style={{position: 'absolute', top: 0, bottom: 0, left: (i + 0.5) * W / 30, width: 2, background: 'rgba(57,240,255,0.08)'}} />)}
    <Glow x={W / 2} y={v ? H * 0.52 : H * 0.55} r={v ? 650 : 420} c="rgba(57,240,255,0.45)" />
    <Chip x={W / 2} y={v ? 760 : 310} w={v ? 420 : 300} />
    <CBall k={K('TW')} size={v ? 440 : 280} x={W / 2} y={v ? 1230 : 540} eyes="scared" sweat />
    <CBall k={K('US')} size={v ? 330 : 270} x={v ? 200 : 170} y={v ? 1600 : 470} eyes="angry" look={1} />
    <CBall k={K('CN')} size={v ? 330 : 270} x={v ? 880 : 1110} y={v ? 1600 : 470} eyes="angry" look={-1} />
    <CBall k={K('NL')} size={v ? 200 : 150} x={v ? 170 : 1190} y={v ? 1050 : 110} eyes="shades" />
    <CBall k={K('KR')} size={v ? 200 : 150} x={v ? 910 : 90} y={v ? 1050 : 110} eyes="smug" />
    <Big text="WHO MAKES" x={W / 2} y={v ? 170 : 20} size={v ? 140 : 96} />
    <Big text="THE CHIPS?" x={W / 2} y={v ? 330 : 120} size={v ? 140 : 96} col="#39f0ff" />
  </>),
  f30: ({W, H, v}) => (<>
    <AbsoluteFill style={{background: v ? 'linear-gradient(180deg, #c1121f 0%, #c1121f 50%, #0a7a3a 50%, #0a7a3a 100%)' : 'linear-gradient(100deg, #c1121f 0%, #c1121f 50%, #0a7a3a 50%, #0a7a3a 100%)'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(255,230,120,0.35) 0%, rgba(0,0,0,0.45) 100%)'}} />
    <Embers n={50} seed={5} c="#ffd27a" />
    <CBall k={K('ES')} size={v ? 520 : 420} x={v ? 330 : 270} y={v ? 830 : 440} eyes="angry" look={1} />
    <CBall k={K('MA')} size={v ? 500 : 420} x={v ? 760 : 1010} y={v ? 1500 : 440} eyes="angry" look={-1} />
    <Icon src="hw/icons/trophy-cup.svg" x={W / 2} y={v ? 1120 : 400} w={v ? 300 : 250} bg={GOLD} glow="#ffe08a" />
    <Big text="VS" x={v ? W / 2 - 60 : W / 2} y={v ? 1250 : 510} size={v ? 110 : 90} col="#ffd23f" />
    <CBall k={K('PT')} size={v ? 220 : 115} x={v ? 880 : 640} y={v ? 600 : 660} eyes="scared" tears />
    <Big text="2030 FINAL" x={W / 2} y={v ? 170 : 25} size={v ? 150 : 110} col="#ffd23f" />
    {v && <Big text="MADRID OR CASABLANCA?" x={W / 2} y={1790} size={66} />}
    {!v && <Big text="WHO GETS IT?" x={W / 2} y={140} size={70} />}
  </>),
};
export const ThumbSH: React.FC<{id: string; v?: boolean}> = ({id, v = false}) => { const W = v ? 1080 : 1280, H = v ? 1920 : 720; return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>{S[id]({W, H, v})}</AbsoluteFill>; };
export const SH_THUMBS = Object.keys(S);
