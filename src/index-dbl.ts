import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
const R: React.FC = () => React.createElement(React.Fragment, null, ...['br', 'us', 's3', 'mx', 'ru', 'ca', 'es', 'tvt3', 'tvta', 'lost', 'sold', 'bought', 'gone', 'back', 'split', 'ww2'].map((v) => React.createElement(Composition as any, {key: v, id: 'DblX' + v, component: DblShort, durationInFrames: dblFrames(v), fps: 60, width: 1080, height: 1440, defaultProps: {v, audio: false}})));
registerRoot(R);
