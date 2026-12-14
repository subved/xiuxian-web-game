// Render-only snapshots. This boundary never includes the player's save or RNG.
export interface DrawSettings {
  dpr:number; fps:number; particles:number; eco:boolean; quality:number; name:string
}
export interface Frame {
  sky:HTMLCanvasElement; arena:HTMLElement; w:number; h:number; now:number; time:number;
  settings:DrawSettings; reduced:boolean; female:boolean; zone:number; mob:number;
}
export interface Cast {
  at:number; duration:number; school:number; critical:boolean; incoming:boolean;
  defeated:boolean; loss:boolean; fast:boolean; skill:boolean; drop:boolean; guard:boolean
}
export interface GPU {
  canvas:HTMLCanvasElement; version:string;
  draw:(frame:Frame)=>void;
  cast:(event:Cast)=>void;
  release:()=>void;
  destroy:()=>void;
}
export interface Graphics {
  landscape:(c:CanvasRenderingContext2D,w:number,h:number,z:number)=>void;
  adept:(c:CanvasRenderingContext2D,x:number,y:number,size:number,t:number,female:boolean,glow:boolean,pose:number)=>void;
  seal:(c:CanvasRenderingContext2D,x:number,y:number,size:number,t:number,color:string,flat:number)=>void;
}
export type Factory=(art:Graphics,onLoss:()=>void)=>Promise<GPU>;
