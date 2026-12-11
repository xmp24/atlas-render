import React from 'react';
import {Composition} from 'remotion';
import {FitShort, shortFrames} from './FitShort';
export const RootFitShort: React.FC = () => (<>{['mx', 'ar', 'in'].map((k) => <Composition key={k} id={`Short-${k}`} component={FitShort as any} defaultProps={{k}} durationInFrames={shortFrames(k, 60)} fps={60} width={1080} height={1920} />)}</>);
