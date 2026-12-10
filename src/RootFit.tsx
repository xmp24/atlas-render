import React from 'react';
import {Composition} from 'remotion';
import {FitIndia, fitFrames} from './FitIndia';
export const RootFit: React.FC = () => (<><Composition id="FitIndia" component={FitIndia} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
