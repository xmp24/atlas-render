import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames6, GAMES6_FRAMES} from './games/Games6';
export const RootG6: React.FC = () => (
  <Composition id="Games6" component={ChildrensGames6} durationInFrames={GAMES6_FRAMES} fps={30} width={1920} height={1080} />
);
