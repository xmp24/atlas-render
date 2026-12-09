import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {EmpRuled, empFrames} from './Emp';
const R: React.FC = () => React.createElement(Composition as any, {id: 'EmpRuled', component: EmpRuled, durationInFrames: empFrames(60), fps: 60, width: 1920, height: 1080});
registerRoot(R);
