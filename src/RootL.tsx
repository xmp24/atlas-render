import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
export const RootL: React.FC = () => (
  <>
    <Composition id="Ltlttv2" component={DblShort} durationInFrames={dblFrames('lttv2')} fps={60} width={1080} height={1920} defaultProps={{v: 'lttv2', audio: false}} />
  </>
);
