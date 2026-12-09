import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames, GAMES_FRAMES} from './games/Games';
export const RootG4: React.FC = () => (
  <Composition id="Games" component={ChildrensGames} durationInFrames={GAMES_FRAMES} fps={30} width={1920} height={1080} />
);
