import React from 'react';
import {Composition} from 'remotion';
import {Indo2, indoFrames} from './Indo2Light';
export const LightComps: React.FC = () => (<>
  <Composition id="V-usa60" component={Indo2} durationInFrames={indoFrames('usa2') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'usa2'}} />
  <Composition id="V-nuke60" component={Indo2} durationInFrames={indoFrames('nuke') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'nuke'}} />
</>);
