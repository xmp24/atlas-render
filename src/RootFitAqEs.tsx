import React from 'react';
import {Composition} from 'remotion';
import {FitAqEs, fitAqEsFrames} from './FitAqEs';
export const RootFitAqEs: React.FC = () => (<>
  <Composition id="FitAqEs" component={FitAqEs} durationInFrames={fitAqEsFrames(60)} fps={60} width={1920} height={1080} />
</>);
