import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {DefendIN, defendFrames} from './Defend';
const V = [['DefIN', 'defin'], ['DefID', 'defid'], ['DefUS', 'defus'], ['LovIN', 'lovin'], ['LovID', 'lovid'], ['LovUS', 'lovus']];
const RootDef: React.FC = () => React.createElement(React.Fragment, null, ...V.map(([id, v]) => React.createElement(Composition as any, {key: id, id, component: DefendIN, durationInFrames: defendFrames(60, v), fps: 60, width: 1920, height: 1080, defaultProps: {v}})));
registerRoot(RootDef);
