import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {DefendIN, defendFrames} from './Defend';
const RootDef: React.FC = () => React.createElement(Composition as any, {id: 'DefIN', component: DefendIN, durationInFrames: defendFrames(60), fps: 60, width: 1920, height: 1080});
registerRoot(RootDef);
