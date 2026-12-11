import React from 'react';
import {Composition} from 'remotion';
import {FitShort2, s2Frames} from './FitShort2';
export const RootFitShort2: React.FC = () => (<>{['mx', 'ar', 'in', 'us'].map((k) => <Composition key={k} id={`S2-${k}`} component={FitShort2 as any} defaultProps={{k}} durationInFrames={s2Frames(k, 60)} fps={60} width={1080} height={1920} />)}</>);
