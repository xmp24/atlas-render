import React from 'react';
import {Composition} from 'remotion';
import {FitCl, fitFrames} from './FitCl';
import {FitShortCl, shortClFrames} from './FitShortCl';
export const RootFitCl: React.FC = () => (<>
  <Composition id="FitCl" component={FitCl} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} />
  <Composition id="ShortFitCl" component={FitShortCl as any} defaultProps={{k: 'cl'}} durationInFrames={shortClFrames('cl', 60)} fps={60} width={1080} height={1920} />
</>);
