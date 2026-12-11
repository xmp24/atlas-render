import React from 'react';
import {Composition} from 'remotion';
import {FitUs, fitFrames} from './FitUs';
import {FitShortUs, shortUsFrames} from './FitShortUs';
export const RootFitUs: React.FC = () => (<>
  <Composition id="FitUs" component={FitUs} durationInFrames={fitFrames(60)} fps={60} width={1920} height={1080} />
  <Composition id="ShortFitUs" component={FitShortUs as any} defaultProps={{k: 'us'}} durationInFrames={shortUsFrames('us', 60)} fps={60} width={1080} height={1920} />
</>);
