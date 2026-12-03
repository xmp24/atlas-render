import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
const R: React.FC = () => React.createElement(Composition as any, {id: 'DblBR', component: DblShort, durationInFrames: dblFrames('br'), fps: 60, width: 1080, height: 1440, defaultProps: {v: 'br', audio: false}});
registerRoot(R);
