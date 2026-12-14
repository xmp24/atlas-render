import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
export const RootL: React.FC = () => (
  <>
    <Composition id="Ltltec" component={DblShort} durationInFrames={dblFrames('ltec')} fps={60} width={1080} height={1920} defaultProps={{v: 'ltec', audio: false}} />
  </>
);
