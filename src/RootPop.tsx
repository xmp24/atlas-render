import React from 'react';
import {Composition} from 'remotion';
import {PopFit, popFrames} from './PopFit';
import {PopShort, popsFrames} from './PopShort';
const PopV: React.FC = () => <PopFit v />;
export const RootPop: React.FC = () => (<>
  <Composition id="PopFit" component={PopFit as any} durationInFrames={popFrames(60)} fps={60} width={1920} height={1080} />
  <Composition id="PopFitV" component={PopV} durationInFrames={popFrames(60)} fps={60} width={1080} height={1920} />
  <Composition id="PopShort" component={PopShort} durationInFrames={popsFrames(60)} fps={60} width={1080} height={1920} />
</>);
