// Only state owned by the world engine crosses this boundary. No DOM or storage handles.
export interface State {clock:number; lv:number; run:object|null; paths:object; road:object; bonds?:object}
export interface Interval {now:number; offline:boolean}
export type Request = Interval & {state:State}
export interface Summary {offline:boolean; kills:number; delta:number; dungeonSpeed:number}
export type Result = {type:'done'; state:State; report:Summary}
export type Reply = Result | {type:'progress'; ratio:number} | {type:'error'}
