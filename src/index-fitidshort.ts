import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {FitIdShort, idShortFrames} from './FitIdShort';
const R: React.FC = () => React.createElement(Composition as any, {id: 'ShortFitId', component: FitIdShort, durationInFrames: idShortFrames(60), fps: 60, width: 1080, height: 1920});
registerRoot(R);
