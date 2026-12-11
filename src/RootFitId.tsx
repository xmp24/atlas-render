import React from 'react';
import {Composition} from 'remotion';
import {FitId, fitFrames} from './FitId';
export const RootFitId: React.FC = () => (<><Composition id="FitId" component={FitId} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} /></>);
