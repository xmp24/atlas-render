import React from 'react';
import {Composition} from 'remotion';
import {MJShort, mjFrames} from './dbl/MJ';
export const RootMJ: React.FC = () => (
  <>
    <Composition id="MJ" component={MJShort} durationInFrames={mjFrames()} fps={60} width={1080} height={1920} defaultProps={{audio: false}} />
  </>
);
