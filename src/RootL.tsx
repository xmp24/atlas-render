import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
export const RootL: React.FC = () => (
  <>
    <Composition id="Ltlttv1" component={DblShort} durationInFrames={dblFrames('lttv1')} fps={60} width={1080} height={1920} defaultProps={{v: 'lttv1', audio: false}} />
  </>
);
