import React from 'react';
import {Composition} from 'remotion';
import {Moon4, moon4Frames} from './Moon4';
export const RootMoon4: React.FC = () => (<>
  <Composition id="Moon4" component={Moon4} durationInFrames={moon4Frames(60)} fps={60} width={1920} height={1080} />
</>);
