import React from 'react';
import {Composition} from 'remotion';
import {DblShort, dblFrames} from './dbl/Dbl';
export const RootL: React.FC = () => (
  <>
    <Composition id="Ltltcl" component={DblShort} durationInFrames={dblFrames('ltcl')} fps={60} width={1080} height={1920} defaultProps={{v: 'ltcl', audio: false}} />
  </>
);
