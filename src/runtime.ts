import {ensureDialogs} from './dialogs';
import {startReplay} from './replay';
import {createQuality} from './quality';

ensureDialogs(document);
Object.assign(window,{YunRuntime:{startReplay,createQuality}});
