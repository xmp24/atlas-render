import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames5, GAMES5_FRAMES} from './games/Games5';
export const RootG5: React.FC = () => (
  <Composition id="Games5" component={ChildrensGames5} durationInFrames={GAMES5_FRAMES} fps={30} width={1920} height={1080} />
);
