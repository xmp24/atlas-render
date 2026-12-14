import React from 'react';
import {Composition} from 'remotion';
import {Moon2, moon2Frames} from './Moon2';
export const RootMoon2: React.FC = () => (<>
  <Composition id="Moon2" component={Moon2} durationInFrames={moon2Frames(60)} fps={60} width={1920} height={1080} />
</>);
