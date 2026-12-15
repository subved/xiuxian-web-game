/* Party stage. Both renderers consume the same sprite list, kept only while the fight is visible. */
(function(root){
'use strict';
root.YunAlliance=function(node,match,sex,opts){
  const base=(document.documentElement.dataset.edition==='pixi'?'../':'')+'art/';
  let alive=true,raf,gpu,canvas,round=-1,at=0,last=-100,items=[],painted=false;
  const W=720,H=360,m=match;
  const surface=(w,h,draw)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'));return c;
  };
  const image=name=>new Promise((ok,fail)=>{
    const img=new Image();img.onload=()=>ok(img);img.onerror=fail;
    img.src=base+name+'.webp?v='+(name==='realmscapes'?'v14.3':name.startsWith('sword-')?'v14.4':'v17.0');
  });
  async function strip(id,mirror=false){
    const hero=id===-1,big=id>=20;
    const source=await image(hero?(sex==='female'?'sword-peach':'sword-jade'):'bonds/'+(big?'b'+(id-20):'a'+id));
    const cols=hero?4:big?3:6,k=source.naturalWidth/cols;
    return (hero?[0,3,5,7,10,14]:big?[0,1,2]:[0,1,2,3,4,5]).map(index=>surface(k,k,g=>{
      if(mirror){g.translate(k,0);g.scale(-1,1)}
      g.drawImage(source,index%cols*k,Math.floor(index/cols)*k,k,k,0,0,k,k);
    }));
  }
  function put(image,x,y,size,alpha=1,angle=0){
    items.push({image,x,y,angle,scale:size/image.width,alpha:Math.max(0,alpha)});
  }
  const shadow=surface(160,32,g=>{
    g.scale(1,.2);const grad=g.createRadialGradient(80,80,0,80,80,80);
    grad.addColorStop(0,'#021321dc');grad.addColorStop(1,'#06172000');g.fillStyle=grad;g.fillRect(0,0,160,160);
  });
  function spark(color){
    return surface(100,100,g=>{
      g.translate(50,50);g.fillStyle=color;g.strokeStyle='#fff7d5';g.shadowBlur=9;g.shadowColor=color;
      for(let j=0;j<6;j++){
        g.rotate(Math.PI/3);g.beginPath();g.moveTo(-6,0);g.lineTo(0,-44);g.lineTo(5,0);g.fill();g.stroke();
      }
    });
  }
  const colors=['#a5e8ff','#ffdc8c','#a7ffc8','#8ec4ff','#f1c8ff','#d4fc72','#ffa596','#ff8498'];
  const sparks=colors.map(spark);
  async function build(){
    const [sky,foe,...sheets]=await Promise.all([image('realmscapes'),strip(m.kind===3?m.target:20+m.target,m.kind===3),...m.team.map(u=>strip(u.id))]);
    if(!alive)return;
    const z=m.kind===3?0:[0,7,2,3,6,5,9,4][m.target];
    const bg=surface(W,H,g=>{
      const w=sky.naturalWidth/2,h=sky.naturalHeight/5;
      g.drawImage(sky,z%2*w+4,(z>>1)*h+3,w-8,h-6,0,0,W,H);
      const fade=g.createLinearGradient(0,0,0,H);
      fade.addColorStop(0,'#0b243865');fade.addColorStop(.52,'#102a3a30');fade.addColorStop(1,'#031a24ed');
      g.fillStyle=fade;g.fillRect(0,0,W,H);
    });
    canvas=surface(W,H,()=>{});const ctx=canvas.getContext('2d');
    node.replaceChildren(canvas);
    const places=m.team.length===1?[[166,290,245]]:m.team.length<=3?
      [[233,287,199],[89,192,138],[101,328,154]]:[[272,271,175],[81,177,132],[193,171,133],[83,316,145],[207,332,140]];
    const order=m.team.map((_,i)=>i).sort((a,b)=>places[a][1]-places[b][1]);
    function draw(now){
      if(!alive)return;
      const setting=opts()||{},still=setting.eco||setting.reduced;
      if(!document.hidden&&(!painted||round!==m.turn||(!still&&now-last>1000/Math.min(setting.fps||30,40)-1))){
        if(round!==m.turn){round=m.turn;at=now}
        painted=true;last=now;
        const t=still?0:now*.001,progress=!m.turn||still?1:Math.min(1,(now-at)/870);
        const arc=(x,w)=>Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-x)/w)));
        const dash=arc(0,.48),rush=arc(.47,.5),hit=arc(.24,.29);
        items=[];put(bg,360,180,W);
        const ex=541-rush*101+hit*17,ey=283+Math.cos(t*2)*2;
        const foeSize=m.kind===3?213:267;
        put(shadow,ex,ey,foeSize);put(foe[rush>.15?(m.kind===3?3:1):hit>.05?(m.kind===3?5:2):0],ex,ey-foeSize*.46,foeSize,m.hp?1:.33);
        for(const j of order){
          const unit=m.team[j],[x,y,span]=places[j],attack=m.focus===j||m.combo,step=attack?dash:dash*.15;
          const moving=attack&&progress<.48,flinch=m.event===j+1&&rush>.45;
          const pose=flinch?5:moving?[1,2,3,3,4][Math.min(4,Math.floor(progress*10))]:0;
          const ax=x+step*Math.min(146,395-x)-(flinch?12*rush:0);
          put(shadow,ax,y,span*.81);
          put(sheets[j][pose],ax,y-span*.44+Math.sin(t*2+j)*1.5-step*16,span,unit.hp?unit.frozen?.47:1:.22);
          const sprite=sparks[unit.role];
          put(sprite,ax+30+(490-ax)*Math.min(1,progress*3.4),y-span*.57-Math.sin(progress*8)*26,36+29*step,unit.hp&&attack?dash:0,t*4);
        }
        put(sparks[m.combo?1:0],ex-63,ey-122,m.combo?226:123,hit*.93,t*2);
        put(sparks[7],places[m.event-1]?.[0]||244,186,108,m.event?rush:0,t);
        if(gpu){try{gpu.draw(items)}catch{gpu.destroy();gpu=null;node.replaceChildren(canvas)}}
        if(!gpu){
          ctx.clearRect(0,0,W,H);
          for(const v of items){
            if(!v.alpha)continue;
            ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.angle);ctx.scale(v.scale,v.scale);
            ctx.globalAlpha=v.alpha;ctx.drawImage(v.image,-v.image.width/2,-v.image.height/2);ctx.restore();
          }
        }
      }
      raf=requestAnimationFrame(draw);
    }
    draw(performance.now());
    if(root.YunBattle?.active()==='pixi'){
      try{
        await root.YunBattle.party();
        if(!alive||!root.YunPartyPainter)return;
        const painter=await root.YunPartyPainter(items);
        if(!alive){painter.destroy();return}
        painter.draw(items);gpu=painter;node.replaceChildren(gpu.canvas);
      }catch{/* Canvas stays available on devices without WebGL. */}
    }
  }
  build().catch(()=>{if(alive)node.textContent='画面加载失败，战况和结算照常更新'});
  return ()=>{alive=false;cancelAnimationFrame(raf);gpu?.destroy();items=[]};
};
})(window);
