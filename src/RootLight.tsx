import React from 'react';
import {Composition} from 'remotion';
import {Indo2, indoFrames} from './Indo2Light';
export const LightComps: React.FC = () => (<>
  <Composition id="V-usa60" component={Indo2} durationInFrames={indoFrames('usa2') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'usa2'}} />
  <Composition id="V-nuke60" component={Indo2} durationInFrames={indoFrames('nuke') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'nuke'}} />
  <Composition id="V-y1000" component={Indo2} durationInFrames={indoFrames('y1000') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'y1000'}} />
  <Composition id="V-same60" component={Indo2} durationInFrames={indoFrames('same') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'same'}} />
  <Composition id="V-amer60" component={Indo2} durationInFrames={indoFrames('amer') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'amer'}} />
  <Composition id="V-usa360" component={Indo2} durationInFrames={indoFrames('usa3') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'usa3'}} />
  <Composition id="V-nuke360" component={Indo2} durationInFrames={indoFrames('nuke3') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'nuke3'}} />
  <Composition id="V-y1000b60" component={Indo2} durationInFrames={indoFrames('y1000b') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'y1000b'}} />
  <Composition id="V-rome60" component={Indo2} durationInFrames={indoFrames('rome') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'rome'}} />
</>);
