import {createBattle} from './renderer';
import {gpuPainter} from '../../lab/pixi';

// The lab exercises the same PixiJS runtime instead of bundling a second copy.
Object.assign(window,{YunPixiFactory:createBattle,YunLabPainter:gpuPainter,YunPartyPainter:gpuPainter});
