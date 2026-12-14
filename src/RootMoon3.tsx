import React from 'react';
import {Composition} from 'remotion';
import {Moon3, moon3Frames} from './Moon3';
export const RootMoon3: React.FC = () => (<>
  <Composition id="Moon3" component={Moon3} durationInFrames={moon3Frames(60)} fps={60} width={1920} height={1080} />
</>);
