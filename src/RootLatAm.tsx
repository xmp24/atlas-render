import React from 'react';
import {Composition} from 'remotion';
import {LatAm, latFrames} from './LatAm';
export const RootLatAm: React.FC = () => (<>
  <Composition id="LatAm" component={LatAm} durationInFrames={latFrames(60)} fps={60} width={1920} height={1080} />
</>);
