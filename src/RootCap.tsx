import React from 'react';
import {Composition} from 'remotion';
import {CapFit, capFrames} from './CapFit';
export const RootCap: React.FC = () => (<>
  <Composition id="CapFit" component={CapFit as any} durationInFrames={capFrames(60)} fps={60} width={1920} height={1080} />
  <Composition id="CapFit30" component={CapFit as any} durationInFrames={capFrames(30)} fps={30} width={1920} height={1080} />
</>);
