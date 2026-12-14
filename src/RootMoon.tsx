import React from 'react';
import {Composition} from 'remotion';
import {Moon, moonFrames} from './Moon';
export const RootMoon: React.FC = () => (<>
  <Composition id="Moon" component={Moon} durationInFrames={moonFrames(60)} fps={60} width={1920} height={1080} />
</>);
