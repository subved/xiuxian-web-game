import type {Frame} from './model';
import type {RoundEvent} from '../combat/round';

interface Room {
  sky:HTMLCanvasElement;
  bench:boolean;
  scene:string;
  fast:boolean;
  dirty:boolean;
  paused:boolean;
  sleeping:boolean;
  dispatch:(event:RoundEvent,quick:boolean)=>void;
  suspend:(hidden:boolean)=>void;
  compose:(frame:Frame)=>void;
  native:(g:CanvasRenderingContext2D,frame:Frame)=>void;
  destroy:()=>void;
}

// One mounted encounter at a time. A delayed asset completion or disposer can
// only touch its own room, even after navigating straight into a new fight.
export function createDirector(disconnect:()=>void){
  let room:Room|undefined;
  function clear(){
    const old=room;room=undefined;
    disconnect();old?.destroy();
  }
  function mount(next:Room){
    clear();room=next;
    return ()=>{
      if(room===next)clear();
    };
  }
  function suspend(on:boolean){room?.suspend(on)}
  function publish(event:RoundEvent,quick:boolean){room?.dispatch(event,quick)}
  return {mount,current:()=>room,suspend,publish,clear};
}
