// Render-only snapshots. This boundary never includes the player's save or RNG.
export interface DrawSettings {
  dpr:number; fps:number; particles:number; eco:boolean; quality:number; name:string; portraits?:boolean; dots?:boolean
}
export interface SpriteItem {pixel?:boolean;image:HTMLCanvasElement; x:number;y:number;w:number;h:number;alpha:number;angle:number}
export interface Frame {
  party?:SpriteItem[];
  scene?:string;
  sky:HTMLCanvasElement; arena:HTMLElement; w:number; h:number; now:number; time:number;
  settings:DrawSettings; density?:number; reduced:boolean; female:boolean; zone:number; mob:number;
}
export interface Cast {
  at:number; duration:number; school:number; critical:boolean; incoming:boolean;
  mob?:number; stun:boolean; reflected:boolean; absorbed:boolean; charged:boolean;
  defeated:boolean; revive?:boolean; loss:boolean; fast:boolean; skill:boolean; drop:boolean; guard:boolean
}
export interface GPU {
  canvas:HTMLCanvasElement; version:string;
  draw:(frame:Frame)=>void;
  cast:(event:Cast)=>void;
  bytes:()=>number;
  release:()=>void;
  destroy:()=>void;
}
export interface Point {x:number;y:number;r:number}
export interface Graphics {
  revision:(name:string)=>number;
  battleDpr:(w:number,h:number,o:DrawSettings,device:number)=>number;
  heroSheet:(female:boolean,portraits?:boolean,dots?:boolean)=>string;
  readonly dotSizes:{readonly hero:number};
  dotEnemy:(id:number)=>{side:number;name:string};
  dotSpans:(a:Point,b:Point,boss:boolean,w:number,dpr:number,mob:number,elite?:boolean)=>{hero:number;foe:number};
  spritePx:(size:number,dpr:number,cell?:number)=>number;
  faceSheet:(mob:number)=>string;
  bladeTip:(female:boolean)=>{x:number;y:number};
  anchor:(host:HTMLElement,selector:string,w:number,h:number,side:number)=>Point;
  follower:(f:Frame,a:Point)=>{image:HTMLCanvasElement;dots:boolean;x:number;y:number;px:number;foot:number}|null;
  paintHero:(g:CanvasRenderingContext2D,size:number,female:boolean,index:number,portraits?:boolean,dots?:boolean)=>void;
  monsterDeck:(mob:number)=>number;
  monsterCellSize:(mob:number,pose:number)=>number;
  paintMonster:(g:CanvasRenderingContext2D,size:number,mob:number,pose:number,portraits?:boolean,dots?:boolean)=>boolean;
  action:(f:Frame,a:Point,b:Point,cue?:Cast)=>{
    cue?:Cast;p:number;frame:number;dx:number;dy:number;dash:number;gather:number;
    enemyFrame:number;move:string;air:number;brace:number;drive:number;reflected:boolean;
    fall:number;vanished:number;block:number;knock:number;flash:number;ex:number;ey:number
  };
  landscape:(c:CanvasRenderingContext2D,w:number,h:number,z:number)=>void;
  adept:(c:CanvasRenderingContext2D,x:number,y:number,size:number,t:number,female:boolean,glow:boolean,pose:number)=>void;
  seal:(c:CanvasRenderingContext2D,x:number,y:number,size:number,t:number,color:string,flat:number)=>void;
}
export type Factory=(art:Graphics,onLoss:()=>void)=>Promise<GPU>;
