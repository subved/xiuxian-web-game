// Only state owned by the world engine crosses this boundary. No DOM or storage handles.
export interface Loot {
  stones:number; xp:number; kills:number; gear:number; cores:number; divine:number; runes:number; pills:number[];
}
export interface Encounter {
  z:number; w:number; hp:number; enemy:number; turn:number; elapsed:number; between:number;
  ward?:number; reward:Loot; tier:number; round:number; wins:number;
}
export interface State {v:number; clock:number; lv:number; run:Encounter|null; paths:object; road:object; bonds?:object}
export interface Interval {now:number; offline:boolean}
export type Request = Interval & {state:State}
export interface Summary {
  origin?:{uid:number;power:number;open:boolean[];depths:number[];omen:number};
  offline:boolean; kills:number; delta:number; dungeonSpeed:number}
export type Result = {type:'done'; state:State; report:Summary}
export type Reply = Result | {type:'progress'; ratio:number} | {type:'error'}
