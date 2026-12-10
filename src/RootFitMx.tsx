import React from 'react';
import {Composition} from 'remotion';
import {FitMx, fitFrames} from './FitMx';
export const RootFitMx: React.FC = () => (<><Composition id="FitMx" component={FitMx} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
