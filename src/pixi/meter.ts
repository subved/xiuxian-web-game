export type Mode='pixi'|'native';
type Samples={tag:string; intervals:number[]};
function empty():Samples{return {tag:'',intervals:[]}}
export class BattleMeter {
  data={pixi:empty(),native:empty()};
  private prev=-1;
  private mode?:Mode;
  private warm=0;
  pause(){this.prev=-1}
  reset(){this.data={pixi:empty(),native:empty()};this.pause()}
  tick(mode:Mode,ms:number,tag:string){
    const record=this.data[mode];
    const change=record.tag!==tag;
    if(change){record.tag=tag;record.intervals.length=0}
    const dt=ms-this.prev;
    if(this.prev<0||this.mode!==mode||change||dt>1000||dt<=0){
      this.warm=ms+550;this.mode=mode;
    }else if(ms>=this.warm){
      // Keep at most 30 seconds on a 60 Hz screen, without sorting per frame.
      if(record.intervals.length>=1800)record.intervals.splice(0,60);
      record.intervals.push(dt);
    }
    this.prev=ms;
  }
  read(mode:Mode) {
    const {tag,intervals}=this.data[mode];
    const n=intervals.length;
    if(!n)return null;
    const sorted=intervals.slice().sort((a,b)=>a-b);
    const span=intervals.reduce((a,b)=>a+b,0);
    return {tag,n,span:span/1000,fps:1000*n/span,p95:sorted[Math.ceil(.95*n)-1]!,
      slow:100*intervals.filter(dt=>dt>50).length/n};
  }
}
