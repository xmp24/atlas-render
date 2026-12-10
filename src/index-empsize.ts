import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {EmpSize, empSizeFrames} from './EmpSize';
const R: React.FC = () => React.createElement(Composition as any, {id: 'EmpSize', component: EmpSize, durationInFrames: empSizeFrames(60), fps: 60, width: 1920, height: 1080});
registerRoot(R);
