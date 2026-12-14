import React from 'react';
import {Composition} from 'remotion';
import {AtlFit, atlFitFrames} from './AtlFit';
export const RootAtl: React.FC = () => (<>
  <Composition id="AtlShort" component={AtlFit} durationInFrames={atlFitFrames(60)} fps={60} width={1080} height={1920} />
</>);
