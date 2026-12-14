import React from 'react';
import {Composition} from 'remotion';
import {Sea, seaFrames} from './Sea';
export const RootSea: React.FC = () => (<>
  <Composition id="SeaRise" component={Sea} durationInFrames={seaFrames(60)} fps={60} width={1920} height={1080} />
</>);
