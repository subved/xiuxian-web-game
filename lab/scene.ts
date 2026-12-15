// Both engines receive the exact same texture atlas and transforms.
// Logical coordinates are independent of the test device's pixel density.
export const W=720,H=360;
export interface Item {
  image:HTMLCanvasElement;
  x:number;y:number;angle:number;scale:number;alpha:number
}
type Paint=CanvasRenderingContext2D;
interface Art {
  landscape(g:Paint,w:number,h:number,z:number):void;
  install(name:string,image:HTMLImageElement):void;
  paintHero(g:Paint,size:number,female:boolean,pose:number):void;
  paintMonster(g:Paint,size:number,id:number,pose:number):boolean;
  seal(g:Paint,x:number,y:number,size:number,t:number,color:string,flat:number):void;
}
function paint(w:number,h:number,draw:(g:Paint)=>void){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d')!);
  return c;
}
export async function createScene(){
  const names=['sword-jade','legends8','duel8','realmscapes'];
  const sheets=names.map(name=>new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image();
    const version=name==='realmscapes'?'v14.3':name==='sword-jade'?'v14.4':'v14.5';
    img.onload=()=>resolve(img);img.onerror=reject;img.src='../art/'+name+'.webp?v='+version;
  }));
  const include=(name:string)=>new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script');
    script.onload=()=>resolve();script.onerror=reject;script.src='../'+name+'.js?v='+(name==='motion'?'v14.3':'v14.5');
    document.head.append(script);
  });
  const [images]=await Promise.all([Promise.all(sheets),include('motion').then(()=>include('landscape'))]);
  const art=(window as unknown as {YunScenery:Art}).YunScenery;
  images.forEach((image,i)=>art.install(names[i]!,image));
  return prepare(art);
}
export function prepare(art:Art){
  const landscape=paint(W,H,g=>art.landscape(g,W,H,0));
  const forms=Array.from({length:16},(_,i)=>paint(264,264,g=>art.paintHero(g,264,false,i)));
  const enemy=[0,1,2].map(i=>paint(223,223,g=>art.paintMonster(g,223,35,i)));
  const seal=paint(260,126,g=>art.seal(g,130,63,100,1,'#ffdf92',.17));
  const flash=paint(164,164,g=>{
    const grad=g.createRadialGradient(82,82,0,82,82,82);
    grad.addColorStop(0,'#fffce5');grad.addColorStop(.25,'#ffdd76bb');grad.addColorStop(1,'#ffb03000');
    g.fillStyle=grad;g.fillRect(0,0,164,164);
  });
  const streak=paint(202,36,g=>{
    const grad=g.createLinearGradient(0,0,202,0);
    grad.addColorStop(0,'#75f9ff00');grad.addColorStop(.65,'#87ffff');grad.addColorStop(1,'#fff9c9');
    g.beginPath();g.moveTo(0,16);g.lineTo(164,11);g.lineTo(202,17);g.lineTo(164,23);
    g.closePath();g.fillStyle=grad;g.fill();
  });
  const mote=(color:string)=>paint(36,12,g=>{
    g.shadowBlur=4;g.shadowColor=color;g.fillStyle=color;
    g.beginPath();g.ellipse(18,6,12,2.4,0,0,2*Math.PI);g.fill();
  });
  const gold=mote('#ffe19a'),mint=mote('#a6ffec');
  function scene(count:number){
    const items:Item[]=[];
    function add(image:HTMLCanvasElement,x:number,y:number){
      const item={image,x,y,angle:0,scale:1,alpha:1};
      items.push(item);return item;
    }
    add(landscape,W/2,H/2);
    const ring=add(seal,164,262),player=add(forms[0]!,165,150),target=add(enemy[0]!,554,155);
    const blade=add(streak,220,174),hit=add(flash,510,180);
    const dust=Array.from({length:count},(_,i)=>add(i%3?gold:mint,0,0));
    function frame(t:number){
      const phase=t%350/350,rise=Math.sin(phase*Math.PI);
      const cast=Math.min(1,phase*1.7),impact=Math.max(0,(phase-.48)/.52);
      player.image=forms[Math.floor(phase*16)]!;
      target.image=enemy[phase<.34?0:phase<.54?2:phase<.79?1:0]!;
      player.x=166+78*rise;player.y=150-4*Math.sin(t*.004);ring.x=player.x;
      ring.alpha=.76+.21*rise;ring.scale=1+rise*.07;
      target.x=554+Math.sin(impact*Math.PI)*13;target.y=155+4*Math.cos(t*.004);

      blade.x=200+307*cast;blade.y=172-45*Math.sin(cast*Math.PI);
      blade.alpha=Math.sin(cast*Math.PI);blade.angle=-.37+.74*cast;
      hit.alpha=Math.sin(impact*Math.PI);hit.scale=.75+impact*.8;
      for(let i=0;i<count;i++){
        const dot=dust[i]!,angle=2.39996323*i+t*.0007;
        if(i%4===0){
          dot.x=(i*127+t*.048)%W;dot.y=(i*51+t*.035)%H;
          dot.angle=angle;dot.scale=.3+(i%7)/16;dot.alpha=.6;
        }else{
          const r=(t/350+.51+(i%7)*.028)%1;
          const distance=(20+180*r)*(1+(i%9)*.051);
          dot.x=510+distance*Math.cos(angle);dot.y=176+distance*.72*Math.sin(angle)+30*r*r;
          dot.angle=angle;dot.scale=(.5+(i%5)*.19)*(1-r*.7);dot.alpha=(1-r)**2;
        }
      }
      return items;
    }
    return frame;
  }
  return scene;
}
export interface Painter {canvas:HTMLCanvasElement; draw:(items:Item[])=>void; destroy:()=>void}
export function canvasPainter():Painter{
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const g=canvas.getContext('2d',{alpha:false})!;
  return {canvas,draw(items){
    for(const o of items){
      const c=Math.cos(o.angle)*o.scale,s=Math.sin(o.angle)*o.scale;
      g.setTransform(c,s,-s,c,o.x,o.y);g.globalAlpha=o.alpha;
      g.drawImage(o.image,-o.image.width/2,-o.image.height/2);
    }
  },destroy(){canvas.remove()}};
}
