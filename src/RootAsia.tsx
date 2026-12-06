import React from 'react';
import {Composition} from 'remotion';
import {Indo2, indoFrames} from './Indo2Asia';
export const AsiaComps: React.FC = () => (<Composition id="V-asia60" component={Indo2} durationInFrames={indoFrames('asia') * 2} fps={60} width={1920} height={1080} defaultProps={{audio: false, v: 'asia'}} />);
