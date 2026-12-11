import React from 'react';
import {Composition} from 'remotion';
import {FitCl, fitFrames} from './FitCl';
export const RootFitCl: React.FC = () => (<><Composition id="FitCl" component={FitCl} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
