import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Diomede, DIO_FRAMES} from './Diomede';

const RootDio: React.FC = () => (
  <Composition id="Diomede" component={Diomede} durationInFrames={DIO_FRAMES} fps={60} width={1080} height={1920} />
);
registerRoot(RootDio);
