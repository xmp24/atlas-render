import React from 'react';
import {Composition} from 'remotion';
import {makeWarX} from './WarX';
import USGEO from './us-geo.json';
import USBR from './x-usbr.json';
const X = makeWarX(USBR, USGEO);
export const USComps: React.FC = () => (
  <>
    <Composition id="XUSBR" component={X.Comp} durationInFrames={X.frames} fps={X.fps} width={1920} height={1080} />
  </>
);
