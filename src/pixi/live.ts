// The public bundle needs only the game renderer.
import {createBattle} from './renderer';
Object.assign(window,{YunPixiFactory:createBattle});
