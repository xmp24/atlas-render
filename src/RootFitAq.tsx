import React from 'react';
import {Composition} from 'remotion';
import {FitAq, fitAqFrames} from './FitAq';
export const RootFitAq: React.FC = () => (<>
  <Composition id="FitAq" component={FitAq} durationInFrames={fitAqFrames(60)} fps={60} width={1920} height={1080} />
</>);
