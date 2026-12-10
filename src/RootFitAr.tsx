import React from 'react';
import {Composition} from 'remotion';
import {FitArg, fitFrames} from './FitArg';
export const RootFitAr: React.FC = () => (<><Composition id="FitArg" component={FitArg} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
