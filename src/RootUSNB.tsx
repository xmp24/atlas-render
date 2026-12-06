import React from 'react';
import {Composition} from 'remotion';
import {makeWarX} from './WarX';
import USGEO from './us-geo.json';
import USNB from './x-usnb.json';
const X = makeWarX(USNB, USGEO);
export const USNBComps: React.FC = () => (
  <>
    <Composition id="XUSNB" component={X.Comp} durationInFrames={X.frames} fps={X.fps} width={1920} height={1080} />
  </>
);
