import React from 'react';
import {Composition} from 'remotion';
import {FitUs, fitFrames} from './FitUs';
export const RootFitUs: React.FC = () => (<><Composition id="FitUs" component={FitUs} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
