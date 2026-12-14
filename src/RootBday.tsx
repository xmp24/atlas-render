import React from 'react';
import {Composition} from 'remotion';
import {BdayIndia, BDAY_FRAMES} from './BdayIndia';
export const RootBday: React.FC = () => (<>
  <Composition id="BdayIndia" component={BdayIndia} durationInFrames={BDAY_FRAMES} fps={60} width={1920} height={1080} />
</>);
