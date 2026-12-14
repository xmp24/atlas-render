import React from 'react';
import {Composition} from 'remotion';
import {Moon5, moon5Frames} from './Moon5';
export const RootMoon5: React.FC = () => (<>
  <Composition id="Moon5" component={Moon5} durationInFrames={moon5Frames(60)} fps={60} width={1920} height={1080} />
</>);
