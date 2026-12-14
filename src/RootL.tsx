import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
export const RootL: React.FC = () => (
  <>
    <Composition id="Ltltuy" component={DblShort} durationInFrames={dblFrames('ltuy')} fps={60} width={1080} height={1920} defaultProps={{v: 'ltuy', audio: false}} />
  </>
);
