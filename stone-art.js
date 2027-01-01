/* 一刀问仙 · The stage only consumes a snapshot. No game RNG, saves or timers. */
(function(root){
'use strict';
const {sin,cos,PI,hypot}=Math,tau=PI*2,clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**3;
const noise=i=>{const n=sin(i*84.723+1.3)*41257.73;return n-Math.floor(n)};
const jade=['#78ffce','#14977f','#063e49'],fire=['#ffb358','#e04b20','#742037'],voidstone=['#ebaeff','#8f58ff','#311b78'];
const palettes=[jade,fire,voidstone],ice=['#a2eaff','#3b9cf6','#144378'],gold=['#fff397','#f09419','#7e391c'],ash=['#c5cdd0','#72818a','#333a48'];
function outcome(rate){
  return rate===0?'一场空':rate<100?'玉有瑕疵':rate===100?'不赚不赔':rate<300?'小有所获':
    rate<500?'灵玉现世':rate<1000?'天降横财':rate<3000?'紫气东来':'逆天改命';
}
// Rates include the stake. Recovering any part of it is not a win.
const profitTier=rate=>rate<=100?0:rate<300?1:rate<500?2:rate<1000?3:rate<3000?4:5;
// The Web Audio clock runs through brief animation stalls. Keep only
// the next 750 ms scheduled. Skip retires these voices with the stage.
function queueCues(show,index,ms,play){
  while(show.cues[index]?.[0]<=ms+750){
    const [time,key,volume]=show.cues[index++];
    if(ms-time<180)play('stoneCue',volume,key,Math.max(0,time-ms)/1000);
  }
  return index;
}
function scene(p,type,rate=0){
  // A reading reveals the structure, never the value of the core. All sounds
  // are frame cues, including the second echo, so Skip also cancels the tail.
  if(type==='inspect'){
    const tool=p.tool||0,hit=[540,820,760,860][tool],duration=hit+1140;
    const cues=[
      [[245,'oreDraw',.35]],
      [[50,'fire',.46],[340,'oreDraw',.43]],
      [[150,'waterDrop',.42],[324,'bubbles',.5],[535,'rain',.32]],
      [[50,'fateWind',.58],[410,'oreDraw',.58]]
    ][tool];
    const echo=tool===0?['oreKnock','ironKnock','oreGlass']:['oreKnock','waterDrop','oreGlass'];
    cues.push([hit,echo[p.role]||'ironKnock',.7]);
    if(p.role===2)cues.push([hit+253,'bladeRing',.48]);
    return {p,type,rate:0,hit,duration,cues};
  }
  const open=type==='open',sold=type==='sell',cut=type==='cut';
  const tier=sold||cut?profitTier(rate):0;
  const hit=open?640:sold?230:tier===5?1800:tier===4?1280:840;
  const duration=open?1560:sold?(tier?1260+tier*200:880):[1650,2110,2460,2760,3480,4500][tier];
  const cues=[];
  if(open){
    cues.push([0,'oreDraw',.67],[401,'blade',.59],[hit,'oreBreak',.73],
      [hit+221,'oreGlass',.52],[hit+473,'waterDrop',.42]);
  }else if(sold||cut){
    if(cut){
      cues.push([0,'oreDraw',.68],[hit*.34,'blade',.63],[hit*.48,'oreKnock',.56]);
      if(tier>=4)cues.push([hit*.73,'bolt',.58]);
      cues.push([hit-150,'bladeRing',.46],[hit,'oreBreak',tier?.87:.67]);
    }else cues.push([hit,'oreKnock',.53]);
    if(tier){
      // Separate the shell impact, the bloom, and the stones reaching the purse.
      cues.push([hit+156,tier<3?'oreJade':tier===3?'oreSun':'oreSky',.85]);
      if(tier>=2)cues.push([hit+450,'oreShower',.57]);
      if(tier>=4)cues.push([hit+885,'oreSun',.6]);
      if(tier===5)cues.push([hit+1410,'oreShower',.58]);
      cues.push([duration-617,'oreShower',tier>2?.71:.48],[duration-184,'oreCatch',.71]);
    }else cues.push([hit+180,rate===100?'coin':rate?'oreKnock':'loss',.51]);
  }
  return {p,type,rate,tier,hit,duration,cues};
}
// The two halves share the ring at the cut. Turn their freshly cut faces
// towards the viewer as the blade passes. Facets are ordered back to front.
const facets=Array.from({length:3},(_,kind)=>{
  const count=13,seed=kind*163;
  const rings=[-1,-.83,-.46,0,.38,.77,1].map((u,j)=>Array.from({length:count},(_,i)=>{
    const a=tau*(i+.33*sin(j*4+1)+.28*noise(i+j*count))/count;
    const r=Math.sqrt(1-u*u)*(.78+.31*noise(seed+j*count+i));
    return [u+(j>0&&j<6&&j!==3?(noise(seed+i*5+j)-.5)*.18:0),r*cos(a)+.1*u,r*sin(a)];
  }));
  return [-1,1].map((sign,side)=>{
    const list=[];
    for(let j=side*3;j<side*3+3;j++)for(let i=0;i<count;i++){
      const k=(i+1)%count,a=rings[j],b=rings[j+1];
      if(j!==0)list.push([a[i],b[i],a[k]]);
      if(j!==5)list.push([a[k],b[i],b[k]]);
    }
    for(let i=0;i<count;i++)list.push([[0,0,0],rings[3][i],rings[3][(i+1)%count],true]);
    return list;
  });
});
function frame(c,show,ms,options={}){
  const {p,type,rate,hit,duration}=show,kind=p.kind,base=palettes[kind],open=type==='open',sold=type==='sell';
  const offer=type==='offer',idle=type==='idle',mini=type==='mini',cut=type==='cut',peak=rate===3000,rare=rate>=1000;
  const inspect=type==='inspect',slot=p.slot||0,skin=p.skin||0,raw=p.skin!=null;
  if(options.reduced)ms=idle||mini||offer?0:duration;
  const t=ms/1000,d=(ms-hit)/1000,post=d>=0,burst=(cut||sold)&&post,won=rate>100;
  const tier=show.tier||0,celebrate=burst&&won;
  const reveal=[ash,jade,voidstone][p.row]||base;
  const color=(offer||open&&post||(cut||sold)&&!post)?reveal:!burst?base:
    rate<100?ash:rate===100?['#cdeee8','#6db5a4','#174653']:rate<300?jade:rate<500?ice:rate<1000?gold:voidstone;
  const [light,bright,dark]=color,glint=rare&&burst?'#ffe583':light;
  const progress=clamp(ms/hit),charge=cut&&!post?progress:0;
  const speed=(options.eco||options.quality===0) ? .52 : 1;
  const motes=speed*clamp(options.particles??1);
  const pulse=post?Math.exp(-d*6):0;
  const shake=options.shake===false||options.reduced?0:(burst?(sold?3:won?9+tier:6)*pulse:charge*4+((open&&post)?6*pulse:0));
  const grain=raw?[1,.86,1.05,.94][slot]:1,height=raw?[.93,1.09,.86,1.03][slot]:1;
  const slant=raw?[0,-.13,.05,.14][slot]:0;
  function line(points,col,w=1,a=1,fill=false){
    c.globalAlpha=clamp(a);c.beginPath();
    for(let i=0;i<points.length;i++){const [x,y]=points[i];if(!i)c.moveTo(x,y);else c.lineTo(x,y)}
    if(fill){c.closePath();c.fillStyle=col;c.fill()}
    else{c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  }
  const poly=(pts,col,a)=>line(pts,col,0,a,true);
  function glow(x,y,r,col,a,flat=1){
    if(a<.005||r<.01)return;
    c.save();c.translate(x,y);c.scale(1,flat);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,col);g.addColorStop(.32,col+'85');g.addColorStop(1,col+'00');
    c.globalAlpha=clamp(a);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function ring(r,alpha,col,w=1,start=0,len=tau){
    c.beginPath();c.arc(0,0,r,start,start+len);c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=clamp(alpha);c.stroke();
  }
  function star(x,y,r,col,a){
    poly([[x-r,y],[x-r*.17,y-r*.17],[x,y-r*1.5],[x+r*.17,y-r*.17],[x+r,y],[x+r*.17,y+r*.17],[x,y+r*1.5],[x-r*.17,y+r*.17]],col,a);
  }
  function dial(y,r,h,angle,opacity){
    c.save();c.translate(0,y);c.scale(1,h);c.rotate(angle);
    const ink='#ffdd90';
    ring(r,opacity,ink,1.5);ring(r-7,opacity*.8,ink);ring(r*.7,opacity,light,2);
    for(let i=0;i<48;i++){
      c.rotate(tau/48);
      const big=i%6===0;
      line([[r-9,0],[r-(big?28:16),0]],ink,big?3:1.5,opacity);
      if(big){
        poly([[r-18,0],[r-33,5],[r-41,0],[r-33,-5]],ink,opacity);
        ring(r*.76,opacity*.7,ink,2,.09,.6);
      }
    }
    c.restore();
  }
  // Radial geodes: a quartz prism with a crown, body and pointed base.
  function gem(x,y,r,angle,spin,pal,a=1){
    const [hi,mid,lo]=pal;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    const edges=[-1,-.72+.09*sin(spin),-.3+.2*sin(spin+.5),.19+.16*sin(spin+.8),.74+.07*sin(spin),1];
    const cols=[lo,mid,hi,mid,lo];
    for(let i=0;i<5;i++){
      const u=edges[i]*.53,v=edges[i+1]*.53;
      poly([[u,-.53],[v,-.53],[v,.43],[u,.43]],cols[i],a);
      poly([[u,-.53],[v,-.53],[v,.43]],'#fffbe3',a*(.16+.13*sin(spin+i)));
      poly([[u,.43],[v,.43],[u,-.13]],lo,.38*a);
      poly([[u,-.53],[v,-.53],[0,-1]],i%2?hi:'#fffbe3',a);
      poly([[u,.43],[v,.43],[0,1]],i%2?mid:lo,a);
    }
    line([[0,-1],[edges[2]*.53,-.53],[edges[2]*.53,.43],[0,1]],'#ffffec',.03,a);
    line([[edges[0]*.53,-.53],[edges[5]*.53,-.53]],'#fff9de',.02,a);
    c.restore();
  }
  const openDistance=split=>Math.min(split,.49)*112+Math.max(0,split-.49)*69;
  function shell(side,split,spin,cracks){
    const sign=side?1:-1,ca=cos(spin),sa=sin(spin),turn=sign*Math.min(1,split)*.8,ct=cos(turn),st=sin(turn);
    const project=([x,y,z])=>{
      const u=y*ca-z*sa,v=z*ca+y*sa;
      return [(x*ct+v*st+u*slant)*118*grain+sign*openDistance(split),u*108*height,(-x*st+v*ct)*95];
    };
    const list=facets[kind][side].map(([a,b,e,cap],i)=>{
      const A=project(a),B=project(b),E=project(e);
      return {A,B,E,cap,i,z:A[2]+B[2]+E[2]};
    }).sort((a,b)=>a.z-b.z);
    for(const {A,B,E,cap,i} of list){
      const u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2],l=E[0]-A[0],m=E[1]-A[1],n=E[2]-A[2];
      const X=v*n-w*m,Y=w*l-u*n,Z=u*m-v*l;
      if(!cap&&Z>=0||cap&&split===0)continue;
      const f=clamp((X*.48+Y*.78-Z*.36)/(hypot(X,Y,Z)||1)),seed=noise(i+side*100);
      const col=cap?bright:seed<.15?base[2]:['#15363c','#3d2228','#211f39'][kind];
      poly([A,B,E],col,1);
      poly([A,B,E],cap?light:'#dbe3e5',cap?.3+.62*seed:.04+f*f*.55+seed*.08);
      line([A,B,E,A],cap?light:'#acbed0',.84,cap?.72:.06+f*.22);
      if(!cap&&raw){
        // Mica in the actual facet plane. Its position follows each half when
        // the saw opens, independent of the unseen structure and outcome.
        for(let k=0;k<5*speed;k++){
          const q=i*17+k+side*770+slot*117,a=.86*noise(q),b=(1-a)*noise(q+722);
          const x=A[0]+a*u+b*l,y=A[1]+a*v+b*m,z=1.3+1.4*noise(q+18);
          c.fillStyle=k%2?'#f2fbdd':'#0a151b';c.globalAlpha=.17+seed*.23;
          c.fillRect(x,y,z,z*.78);
        }
        if(cracks<.12)continue;
      }
      if(cap||seed<.57)continue;
      const a=[A[0]+u*.51,A[1]+v*.51],b=[A[0]+l*.47,A[1]+m*.47];
      const vein=[a,[a[0]+l*.21-u*.15,a[1]+m*.21-v*.15],[b[0]+u*.29,b[1]+v*.29],b,E];
      line(vein,base[1],4,.38+cracks*.58);line(vein,base[0],1.4,.62+cracks*.38);
      if(seed>.81){
        glow(a[0],a[1],17,base[1],.72);
        star(a[0],a[1],2.3+cracks*4,base[0],.96);
      }
    }
  }
  // Marks are literal evidence. Their bit order is shared with quarry.skins.
  // Paint the two sides separately so the seams travel with the cut faces.
  function marks(side,split){
    if(!skin)return;
    const dir=side?1:-1,turn=split*.8;
    c.save();
    c.translate(dir*(openDistance(split)+91*sin(turn)*grain),0);
    c.transform(grain*cos(turn),0,slant*grain,height,0,0);
    c.beginPath();c.rect(side?0:-89,-84,89,168);c.clip();c.lineJoin='round';
    if(skin&4){
      // A braided band of copper pyrite.
      for(let j=0;j<3;j++){
        const pts=Array.from({length:24},(_,k)=>[k*6-70,18+j*8+sin(k*.32)*14]);
        line(pts,'#421a20',12,.7);line(pts,['#d57b52','#ffcab1','#be5b3f'][j],8,.96);
      }
      for(let j=0;j<12;j++){
        const x=j*12-70,y=26+sin(j*.64)*14;
        line([[x-3,y-5],[x+4,y],[x-3,y+5]],'#713931',3,.82);
      }
    }
    if(skin&32){
      for(const [x,y,r] of [[-53,12,10],[-32,2,8],[-38,26,11],[-57,33,6],[32,-43,9],[48,-32,7]]){
        glow(x,y,1.65*r,'#a98d6d',.68);
        c.save();c.translate(x,y);c.scale(.87,1);
        ring(r,1,'#cfae94',3);ring(r*.48,1,'#090917',r);ring(r,.82,'#463031',4,PI,PI);
        c.restore();
      }
    }
    if(skin&1){
      for(const [x,y,r] of [[-46,-23,21],[-22,-10,16],[-26,-40,13],[41,9,11],[31,24,15]]){
        glow(x,y,r*1.72,'#78fd84',.66);
        for(let j=0;j<27*speed;j++){
          const q=j+slot*28+x*18,a=q*2.4,h=Math.sqrt(noise(q+91))*r;
          const u=x+h*cos(a),v=y+h*sin(a),b=noise(q+37)*7+3;
          poly([[u-b*.7,v],[u,v-b],[u+b*.52,v],[u,v+b*.4]],['#cdffb3','#55b979','#99e387','#f0ffd0'][j%4],.92);
        }
      }
    }
    if(skin&8){
      const fissure=[[12,-76],[5,-44],[19,-28],[-4,-9],[4,19],[-16,33],[-21,63]];
      for(const path of [fissure,[[19,-28],[49,-16],[60,3]],[[4,19],[-30,11],[-43,-3]]]){
        line(path,'#ebd8ba',8,.92);line(path,'#140f20',5,1);
      }
    }
    if(skin&2){
      for(const [j,path] of [
        [[-70,28],[-42,24],[-29,10],[-5,6],[19,-8],[26,-23],[49,-26],[64,-44]],
        [[-29,10],[-9,23],[3,17],[17,18],[26,0],[19,-8]],[[26,-23],[17,-38],[16,-61]]
      ].entries()){
        line(path,'#8c501e',11-j*2,.95);line(path,'#ffb132',7-j*1.3);
        line(path,'#fffbba',3.2-j*.5);
      }
      glow(19,-8,24,'#ffc456',.81);star(19,-8,10,'#fffcde',1);
    }
    if(skin&16){
      for(let i=0;i<3;i++){
        const wave=Array.from({length:31},(_,k)=>[k*4.5-68,-29+7*i+sin(k*.23+i*.47)*17]);
        line(wave,'#83deff',15,.32);line(wave,'#c9ffff',4-i,.87);
      }
      for(const [x,y] of [[-49,-14],[38,-38],[21,-32]])glow(x,y,32,'#85e7ff',.64);
    }
    c.restore();
  }
  // One in-world tool, one hit frame. Before that frame the renderer uses
  // only public information, including the shape and traces on the crust.
  function reading(){
    const tool=p.tool||0,role=post?p.role:1,palette=[jade,ice,gold][role]||ice;
    const [hi,mid]=palette,brass='#ffd890',white='#fff9e5';
    const fade=out((duration-ms)/480),rise=out(ms/355);
    const focusX=24,focusY=-70*height;
    c.save();c.lineJoin='round';
    if(tool===0){
      // Gold-banded jade hammer, pivoting about the grip at lower right.
      const down=progress**3,bounce=out(d*2.7),lift=1-rise;
      const a=(1-down)*.92+bounce*.79+.08*sin(PI*progress);
      const x=focusX+164-164*cos(a),y=focusY-54*sin(a)-lift*96-135*(1-fade);
      c.save();c.translate(x,y);c.rotate(a+.27);
      for(const [w,col] of [[18,'#492522'],[13,'#ba7640'],[6,'#f1b958']]){
        line([[0,0],[201,0]],col,w);
      }
      for(let i=0;i<9;i++)line([[123+8*i,-8],[116+8*i,8]],i%2?'#652e28':'#8c4533',8);
      for(const k of [35,45,110,192,198])line([[k,-11],[k,11]],brass,6);
      const metal=c.createLinearGradient(-30,-70,30,-70);
      for(const [j,v] of ['#183d49','#53b7a8','#d6ffe1','#34867e','#123a42'].entries())metal.addColorStop(j*.25,v);
      poly([[-23,22],[-29,14],[-29,-62],[-21,-72],[21,-72],[29,-62],[29,14],[23,22]],metal,1);
      for(const k of [-61,-53,6,13])line([[-30,k],[30,k]],brass,k===6||k===-53?4:7);
      poly([[0,-43],[-18,-24],[0,-6],[18,-24]],'#203731',1);
      poly([[0,-40],[-14,-24],[0,-10],[14,-24]],brass,1);
      star(0,-24,8,'#347872',1);c.restore();
      if(post){
        glow(focusX,focusY,98,hi,pulse);star(focusX,focusY,54*pulse,white,.94);
        for(let j=0;j<12*motes;j++){
          const a=j*2.4,r=d*(225+noise(j)*420);
          star(focusX+r*cos(a),focusY+r*sin(a)+d*d*355,3+noise(j)*5,brass,clamp(1-2*d));
        }
        for(let j=0;j<(role===2?2:1);j++){
          const u=d-j*.228;if(u<=0)continue;
          c.save();c.translate(focusX*(1-clamp(u*4)),focusY*(1-clamp(u*4)));c.scale(1,.61);
          for(let k=0;k<3;k++){
            const q=clamp(u*1.37-k*.07);
            ring(22+out(q)*306,(1-q)**2,hi,k===0&&role===0?12:3.4);
          }
          c.restore();
        }
      }
    }else if(tool===1){
      // A suspended lantern sweeps a cone of light from the outer rind
      // across the center. Its beam remains attached to the moving wick.
      const x=215-68*progress+14*cos(4*t),y=-118-90*(2-rise-fade),target=118-223*.5*(1-cos(3.8*t));
      const ray=c.createLinearGradient(x,y,target,60);
      ray.addColorStop(0,'#ffde85');ray.addColorStop(.78,'#ffc96451');ray.addColorStop(1,'#ffcc6e00');
      c.save();c.globalCompositeOperation='lighter';
      poly([[x-10,y],[x+11,y],[target+79,67],[target-96,33]],ray,.68*rise*fade);
      for(let i=0;i<4;i++){
        const dx=target-x+(i-2)*19,dy=22-y;
        line([[x,y],[x+dx,22]],ray,1+i,.6*rise*fade);
        for(let j=0;j<4;j++){
          const q=(t*1.73+j*.25+i*.17)%1;
          star(x+q*dx,y+dy*q,4,white,fade*sin(q*PI));
        }
      }
      glow(target,15,75,brass,.64*rise*fade,1.48);c.restore();
      c.save();c.translate(x,y);c.rotate(.13*sin(t*5));
      line([[0,-120],[0,-37]],brass,3);
      for(let i=0;i<6;i++)line([[-21+i*8,30],[-17+i*8+6*sin(6*t),57-4*cos(i)]],'#ec7648',3);
      poly([[-24,-26],[24,-26],[35,0],[25,26],[-23,26],[-34,0]],'#c2572b',1);
      glow(0,-3,82,'#ffb453',.78);poly([[0,-29],[24,1],[8,24],[-9,24],[-24,1]],'#ffda72',1);
      for(const s of [-1,1]){
        line([[10*s,-24],[19*s,0],[11*s,24]],'#753618',3);
        line([[0,-49],[30*s,-31],[42*s,-32],[28*s,-22],[0,-22]],brass,4);
      }
      line([[-26,27],[26,27]],brass,8);star(0,1,15,white,1);c.restore();
    }else if(tool===2){
      // Water falls in a parabola, then separates around the two shoulders.
      const f=rise*fade,jet=clamp((t-.13)*4),x=129,y=-143;
      c.save();c.translate(x+110*(1-f),y-108*(1-f));c.rotate(-.28);
      for(const [w,dy,col] of [[45,0,'#284838'],[39,-2,'#86ab66'],[23,5,'#58824d'],[5,-15,'#d2e69a']])
        line([[0,dy],[290,dy]],col,w);
      for(const k of [55,157]){line([[k,-25],[k,25]],'#415234',11);line([[k-6,-25],[k-6,25]],brass,6)}
      c.scale(.42,1);ring(19,1,'#e2d491',7);ring(8,1,'#1d3835',17);c.restore();
      const spout=Array.from({length:18},(_,i)=>{
        const u=i/17*jet;
        return [x+110*(1-f)-107*u,y-108*(1-f)+15*u+47*u*u+2*sin(21*t+i*.5)];
      });
      if(jet>0){
        line(spout,'#3b9edf',24,f*.87);line(spout,'#9bf8ff',15,.87*f);line(spout,white,5,.82*f);
      }
      if(t>.38){
        for(const s of [-1,1])for(let j=0;j<5*speed;j++){
          const points=[];
          for(let i=0;i<=25;i++){
            const u=i/25,a=u*PI*.72,slide=clamp((t-.38)*2.15);
            if(u>slide)break;
            points.push([16+s*((70+j*5)*sin(a)+4*sin(16*t-i*.53+j)),(1-cos(a))*127-86+u**5*34]);
          }
          line(points,'#55cbea',7-j*.65,.56*f);line(points,'#c3ffff',2,.86*f);
        }
        for(let i=0;i<44*motes;i++){
          const u=((t-.38)*1.5+i*.103)%1,v=noise(i+75);
          const x=19+(i%2?1:-1)*u*(78+v*141),y=-78-u*(23+v*169)+u*u*381;
          glow(x,y,4+5*v,'#85f8ff',.98*f);line([[x,y],[x+3,y+6]],white,2,.91*f);
        }
        dial(133,197,.13,1.25*t,f*.58);
      }
    }else{
      // The iris contracts around the reading while two tilted seals scan.
      const f=rise*fade,aperture=1-.51*progress+.6*out(d*3);
      for(const s of [-1,1]){
        c.save();c.rotate(.68*s);
        c.scale(1,.37);ring(182,.69*f,'#bcecff',2);
        const a=t*3*s;
        ring(182,.98*f,'#efbcff',4,a-.45,.46);
        glow(cos(a)*182,sin(a)*182,43,'#e3baff',f);
        star(cos(a)*182,sin(a)*182,18,white,f);c.restore();
      }
      const h=-101+193*(.5-.5*cos(4*t));
      glow(0,h,144,'#8efff5',.64*f,.14);dial(h,142,.21,-3*t,f);
      c.save();c.translate(0,-126);c.scale(1,Math.max(.01,f));
      glow(0,0,103,'#cb95ff',.77,.62);
      const eye=Array.from({length:40},(_,j)=>[72*cos(j*tau/40),28*sin(j*tau/40)**3]);
      poly(eye,'#10183f',1);line(eye.concat([eye[0]]),'#fae7b9',3);
      ring(20*aperture,1,'#ae92ff',9);ring(22*aperture,1,white,2);
      star(0,0,13,white,1);c.restore();
    }
    if(post){
      const u=out(d*4.6);
      if(tool===1&&role===0)glow(0,54,98,'#ffca5d',u*.87,.39);
      if(tool===2){
        for(let j=0;j<13;j++){
          const a=tau*j/13,r=role===2&&j%2?33:65;
          const x=role===0?j*11-66:cos(a)*r,y=role===0?38+sin(t*8+j)*4:sin(a)*r;
          if(role===0)line([[x,y],[x+11,38+sin(t*8+j+1)*4]],'#97ebff',6,u);
          else{
            glow(x,y,11,'#98f3ff',u);star(x,y,role===2?6:3,white,u);
          }
        }
      }
      // Even at thumbnail sizes, distinct silhouettes and the seal remain
      // legible without color or sound. They do not imply a monetary reward.
      c.save();c.scale(.3+.7*u,.3+.7*u);glow(0,0,114,mid,.78*u);
      ring(71,.72*u,hi,1.8,-.8,5.7);
      if(role===0){
        for(let i=0;i<3;i++){
          const y=25-i*21;
          poly([[-51,y],[0,y-19],[51,y],[0,y+23]],'#12493f',u);
          line([[-51,y],[0,y+23],[51,y]],hi,6,u);
        }
      }else if(role===1){
        c.scale(1,.48);
        for(let i=0;i<3;i++)ring(23+i*15,u,hi,3.3);
      }else{
        const pts=Array.from({length:11},(_,j)=>{
          const a=j*tau/10-PI*.5+t*.7,r=j%2?22:55;return [r*cos(a),r*sin(a)];
        });
        poly(pts,mid,.62*u);line(pts,hi,3,u);star(0,0,24,white,u);
      }
      c.restore();
      const a=out((d-.13)*4.6);c.save();c.translate(-183-35*(1-a),2);
      poly([[-33,-61],[33,-61],[33,61],[-33,61]],'#061619',.92*a);
      line([[-33,-61],[33,-61],[33,61],[-33,61],[-33,-61]],hi,2.4,a);
      for(const s of [-1,1])star(0,s*60,8,hi,a);
      c.textAlign='center';c.textBaseline='middle';c.font='bold 40px "STKaiti","KaiTi","Noto Serif CJK SC",serif';
      c.fillStyle=hi;c.globalAlpha=a;
      const label=['厚底','平料','星胎'][role]||'平料';
      c.fillText(label[0],0,-22);c.fillText(label[1],0,23);c.restore();
    }
    c.restore();
  }
  // The first blade follows the seam. The second cut crosses it and returns
  // along the centerline. Work in stage units, keeping contact tied to hit.
  function sword(angle,delta){
    if(delta<-170||delta>410)return;
    const y=delta*2.17,tail=clamp((410-delta)/348),shine=clamp((170+delta)/104);
    const alpha=tail*shine;
    c.save();c.rotate(angle);c.lineJoin='round';c.globalCompositeOperation='lighter';
    for(const sign of [-1,1]){
      const sweep=Array.from({length:17},(_,i)=>[sign*(2+i*.85),y-25*i]);
      line(sweep,light,2,alpha*.53);
      for(let i=0;i<5;i++){
        const x=sign*(22+noise(i+1)*33),h=y-noise(i)*140;
        line([[x,h],[x+6*sign,h-89]],'#ffdf9d',2,.65*alpha);
      }
    }
    glow(0,y,89,light,alpha,1.8);
    glow(0,y-211,24,bright,alpha,12);
    const reach=Math.min(y,460);
    for(const [w,col,opacity] of [[23,bright,.45],[9,light,.85],[3,'#ffffff',1]])
      line([[0,-304],[0,reach]],col,w,alpha*opacity);
    if(y<525){
      c.translate(0,y);c.globalCompositeOperation='source-over';
      poly([[0,0],[-12,-70],[-14,-243],[14,-243],[12,-70]],'#effaff',alpha);
      poly([[0,-7],[-10,-69],[-11,-238],[0,-241]],'#79b1d8',alpha);
      poly([[0,-31],[7,-71],[8,-239],[0,-241]],'#b3dbe8',alpha);
      line([[0,-17],[0,-233]],'#fffefa',3,alpha);
      poly([[-51,-219],[-39,-246],[0,-253],[39,-246],[51,-219],[30,-232],[0,-218],[-30,-232]],'#e7a245',alpha);
      line([[-46,-227],[0,-245],[46,-227]],'#fff5b2',4,alpha);
      line([[0,-247],[0,-329]],'#ab7746',13,alpha);
      gem(0,-237,14,0,t*5,jade,alpha);
      star(0,0,36,'#fffbe6',alpha);
    }
    c.restore();
  }
  // Silk trails unfurl from the stone. Each twin spiral has a travelling
  // luminous tip and a trailing edge; the central cut stays unobstructed.
  function silk(){
    const wake=out((d-.025)*2.3),turns=tier>=3?2:1;
    if(!wake)return;
    c.save();c.globalCompositeOperation='lighter';
    const count=speed<1?20:44;
    for(const side of [-1,1])for(let j=0;j<turns;j++){
      const front=[],back=[];
      for(let i=0;i<=count;i++){
        const u=wake*i/count,theta=u*4.65+.58*d+j*2.5;
        const x=side*(31+u*(258+39*j)),y=(58+29*j)*sin(theta)+34-u*53;
        const w=sin(PI*i/count)*(9+5*sin(theta*1.8));
        front.push([x,y-w]);back.push([x,y+w]);
      }
      poly(front.concat([...back].reverse()),j?light:'#ffae31',.23);
      line(front,j?light:'#ffd170',2,.74);
      line(back,'#ffefaf',1,.51);
      for(let i=0;i<23*motes;i++){
        const u=(noise(i+17)+d*.49)%1,p=front[Math.round(u*count)];
        star(p[0],p[1]-noise(i+6)*22,1.6+noise(i+4)*3.6,'#fff4c8',sin(u*PI)*.88);
      }
      star(...front[count],10,glint,.84);
    }
    c.restore();
  }
  // A turned, double-point quartz core. Project the octagonal girdles into
  // the same view, then shade each triangular facet as the stone turns.
  function treasure(){
    const q=clamp((d-.045)*3.35);
    if(!q)return;
    const u=out(q),angle=.95*d+1.16*u,rad=(66+tier*4)*(u+.18*sin(PI*q));
    const lift=32*(1-u)-2+3*sin(d*4);
    const pal=tier===5?gold:color;
    c.save();c.translate(0,lift);c.rotate(.08*sin(d*3.2));
    glow(0,11,rad*1.69,'#071727',.86);
    glow(0,-4,rad*1.39,pal[1],.78);
    c.scale(rad,rad);
    const point=(i,h,w)=>[sin(angle+i*PI/4)*w,h+cos(angle+i*PI/4)*.135*w];
    const crown=[0,-1.08],foot=[0,1.06];
    for(let i=0;i<8;i++){
      const a=angle+(i+.5)*PI/4;
      if(cos(a)<=0)continue;
      const A=point(i,-.43,.72),B=point(i+1,-.43,.72);
      const C=point(i,.38,.61),D=point(i+1,.38,.61);
      const spec=clamp(cos(a+.42))**10;
      poly([A,B,crown],i%2?pal[0]:pal[1],1);
      poly([A,B,crown],'#ffffee',.19+.75*spec);
      poly([A,C,B],pal[1],1);poly([B,C,D],pal[2],1);
      poly([A,C,B],'#fffbd9',.08+spec*.84);
      poly([B,C,D],pal[0],.25+spec*.65);
      poly([C,D,foot],i%2?pal[2]:pal[1],1);
      line([crown,A,B,D,foot,C,A],'#fff4ce',.014,.76);
      line([B,C,D],pal[0],.014,.7);
    }
    c.restore();
    c.save();c.globalCompositeOperation='lighter';
    const sheen=sin(d*5),x=rad*.53*sheen,y=lift-rad*(.43+.09*cos(d*5));
    glow(x,y,rad*.65,pal[0],.57,.27);star(x,y,9+6*sheen,'#fff4be',.96);
    star(0,lift-rad*1.06,12+4*sin(d*8),'#fffbd9',.94);
    c.restore();
  }
  // Keep the inscription inside the portrait crop. A collectible replay
  // preserves the multiplier only, so it cannot claim a new wallet credit.
  function inscription(){
    const rise=out((d-.17)*4.5),land=out((d-.37)*4.7);
    if(!rise)return;
    function lettering(text,y,size,alpha){
      c.save();c.translate(0,y);c.globalAlpha=alpha;
      const ink=c.createLinearGradient(0,-size*.48,0,size*.47);
      ink.addColorStop(0,'#fffde6');ink.addColorStop(.5,'#ffe9a2');ink.addColorStop(1,'#ffae32');
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      c.font='900 '+size+'px "STKaiti","KaiTi","Noto Serif CJK SC",serif';
      c.strokeStyle='#2a170d';c.lineWidth=5;c.shadowColor='#120d14';c.shadowBlur=9;
      c.strokeText(text,0,0);c.shadowBlur=0;c.fillStyle=ink;c.fillText(text,0,0);c.restore();
    }
    c.save();c.translate(0,-125+12*(1-rise));
    const z=1+.29*(1-rise);c.scale(z,z);
    glow(0,0,232,'#071322',.96*rise,.34);
    const size=tier>=4?54:46;
    for(const k of [-1,1]){
      const edge=k*(size*2+19);
      line([[edge,0],[edge+k*64*rise,0]],'#ffdc80',2,rise);
      star(edge,0,7,'#ffdc80',rise);
    }
    lettering(outcome(rate),0,size,rise);c.restore();
    if(!land)return;
    const net=Number.isFinite(p.cost)?p.cost*(rate-100)/100:null;
    const text=net===null?rate/100+' 倍':'净赚 +'+net.toLocaleString('en-US')+' 灵石';
    c.save();c.translate(0,124+16*(1-land));
    const w=197+Math.max(0,text.length-10)*6;
    const border=[[-w,0],[-w+30,-31],[w-30,-31],[w,0],[w-30,31],[-w+30,31],[-w,0]];
    poly(border,'#071927',.94*land);line(border,'#ffce76',2.2,land);
    for(const k of [-1,1]){
      line([[k*(w-46),-25],[k*(w-32),-25],[k*(w-8),0],[k*(w-32),25],[k*(w-46),25]],'#ffe9ac',1.5,land);
      star(k*(w-29),0,7,'#ffdc80',land);
    }
    lettering(text,0,36,land);c.restore();
  }
  function aura(){
    // Tenfold manifests as two feather fans. Thirtyfold blooms into a
    // two-tiered gilded lotus under the moving band of the Milky Way.
    const bloom=out((d-.035)*2.1);
    if(!bloom)return;
    c.save();c.scale(bloom,bloom);
    if(!peak){
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.rotate(.13*cos(t*3));
        for(let i=0;i<9;i++){
          const x=253-12*i,y=-137+25*i;
          const pts=[[31,34],[92,-17+i*7],[x-58,y+49],[x,y],[x-29,y+52],[x-54,y+75],[93,42+i*4]];
          poly(pts,i%2?'#994bcb':'#54359a',.94);
          line(pts,'#ffd588',2.8,.93);
          line([[95,35+i*4],[x-78,y+61],[x-5,y+6]],'#fffad1',2,.71);
          star(x,y,5+3*sin(4*t+i),'#fff8c5',1);
        }
        c.restore();
      }
    }else{
      c.translate(0,90);
      for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
        const a=(i+.1*sin(t*2+i))*.29;
        c.save();c.rotate(a*bloom);
        const h=192+(j?0:62)-8*Math.abs(i),w=j?35:53;
        const petals=[[0,0],[-w,-h*.36],[-w*.82,-h*.66],[0,-h],[w*.82,-h*.66],[w,-h*.36],[0,0]];
        const pigment=c.createLinearGradient(0,0,0,-h);
        pigment.addColorStop(0,'#260964');pigment.addColorStop(.6,j?'#be5ecd':'#7944c7');pigment.addColorStop(1,'#ffda9a');
        poly(petals,pigment,.82);line(petals,'#ffdc85',3,.96);
        line([[0,0],[w*.36,-h*.53],[0,-h]],'#fff4ab',1.7,.87);
        star(0,-h,7+3*cos(t*6+i),'#fffce1',1);c.restore();
      }
    }
    c.restore();
  }
  function rubble(){
    // A failed core leaves inert, jagged rock and dust inside the circle.
    // No coins, star trail or upward beam on this branch.
    const settle=out(d*2.7);
    for(let i=0;i<10*speed;i++){
      const w=57+noise(13+i)*48,x=(noise(45+i)-.5)*271*settle,y=103-117*settle*noise(87+i);
      glow(x,y,w,'#c5c0b1',.24*settle*(1-.8*settle),.54);
    }
    for(let i=0;i<21*speed;i++){
      const u=noise(i+73),r=8+u*19;
      const step=clamp(d*(2.1+u*.85)),x=(noise(61+i)-.5)*256*out(step);
      const y=(102+noise(i+19)*25-r*.24)*step*step-36*sin(PI*step)+Math.abs(x)*.03;
      c.save();c.translate(x,y);c.rotate(i+step*6);
      poly([[-r*.69,-r*.43],[r*.7,-r*.57],[r,.37*r],[-r*.24,r*.61],[-r,r*.29]],'#273847',settle);
      poly([[-r*.69,-r*.43],[r*.7,-r*.57],[r*.2,r*.19],[-r,r*.29]],i%2?'#87929d':'#63778b',settle);
      poly([[r*.7,-r*.57],[r,.37*r],[r*.2,r*.19]],'#43526b',settle);
      c.restore();
    }
    glow(0,41,163,'#091523',.84*settle,.39);
    c.fillStyle='#e0e8eb';c.globalAlpha=out((d-.31)*5);c.textAlign='center';c.textBaseline='middle';
    c.font='bold 44px "STKaiti","KaiTi","Noto Serif CJK SC",serif';c.fillText('一场空',0,39);
  }
  c.save();
  c.clearRect(0,0,c.canvas.width,c.canvas.height);
  const scale=mini?Math.min(c.canvas.width,c.canvas.height)/(raw?276:310):c.canvas.width/720;
  c.translate(c.canvas.width/2,c.canvas.height/2);c.scale(scale,scale);
  if(!mini){
    const bg=c.createLinearGradient(0,-195,0,195);
    bg.addColorStop(0,'#060e20');bg.addColorStop(.58,dark);bg.addColorStop(1,'#061521');
    c.fillStyle=bg;c.globalAlpha=1;c.fillRect(-360,-195,720,390);
    glow(0,-10,325,bright,celebrate?.36:.58);
    for(let j=0;j<4;j++){
      const ridge=[[-380,200]];
      for(let i=0;i<=65;i++){
        const x=-380+i*12;
        ridge.push([x,80+j*32-Math.abs(x)*.32+26*sin(i*.43+j*6)+9*sin(i*.84+j)+noise(i+j*47)*14]);
      }
      ridge.push([380,200]);poly(ridge,'#051424',.24+.15*j);
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<80*motes;i++){
      const x=noise(i+40)*720-360,y=(noise(i+2)*400+400-t*(8+i%19))%400-200;
      star(x,y,1.2+noise(i)*2.7,i%2?glint:'#fee4ab',.47+.33*sin(t*2+i));
    }
    glow(0,134,295,bright,.52,.19);
    dial(138,222,.217,-t*.2,.68);dial(-8,151,1,t*.105,.33+charge*.4);
    if(peak&&burst){
      // A foreshortened spiral with alternating bands of starlight.
      c.save();c.rotate(-.36);c.scale(1,.47);
      const wake=out(d*3);
      for(let arm=0;arm<3;arm++){
        c.rotate(tau/3);
        for(let i=0;i<135*speed;i++){
          const f=i/(135*speed),theta=f*4.9-d*1.35,r=(63+f*340)*wake;
          const x=cos(theta)*r,y=sin(theta)*r;
          line([[x,y],[cos(theta+.14)*r,sin(theta+.14)*r]],arm===1?light:glint,3+noise(i)*12,.31*(1-f));
          star(x+noise(i+4)*36-18,y+noise(i+9)*52-26,2.2+noise(i+5)*4,i%2?'#fff3d0':light,.9*(1-f*.75));
        }
      }
      c.restore();
      for(let i=0;i<8;i++){
        const a=i*tau/8+d*.49;
        gem(cos(a)*219,sin(a)*135,10+6*cos(a),a+d,d+i,i%2?gold:ice,.9);
      }
    }
    if(rare&&burst){
      c.save();c.rotate(t*.18);
      for(let i=0;i<15;i++){
        c.rotate(tau/15);
        for(let j=0;j<9;j++)ring(158+j*8,.34*(1-j/10),j%3?light:glint,1.9,.025*j,.25);
      }
      c.restore();
    }
    if(celebrate){
      const f=out(d*6),a=(rare?.56:.45)*f;
      for(let i=0;i<26*speed;i++){
        const w=2+noise(i+4)*22,x=(noise(i)*2-1)*(rare?163:94);
        poly([[x-w,117],[x-1,-200],[x+w,-200],[x+w,117]],i%2?glint:bright,.13*a);
      }
      glow(0,-15,120,bright,.49*f,2.5);glow(0,0,40,glint,.36*f,6);
      // A delay between the expanding shock front and the second halo.
      for(let j=0;j<2;j++){
        const u=clamp((d-.072-j*.164)*1.62);
        if(!u||u>=1)continue;
        ring(23+out(u)*301,.83*(1-u),'#ffdf89',4-3*u);
        ring(18+out(u)*289,.63*(1-u),light,1.3);
      }
    }
    if(charge){
      for(let i=0;i<40*motes;i++){
        const u=(noise(i)+t*.92)%1,theta=i*2.4+u*.56,r=100+(1-u)*310;
        line([[r*cos(theta),r*sin(theta)],[(r+20)*cos(theta+.018),(r+20)*sin(theta+.018)]],i%2?light:glint,2,u*charge);
      }
      if(peak&&charge>.54){
        for(let j=0;j<3;j++){
          const a=t*1.7+j*tau/3,k=Math.floor(t*11),arc=[];
          for(let i=0;i<11;i++){
            const r=360-i*25,b=a+(noise(i+k+j*10)-.5)*.22;
            arc.push([r*cos(b),r*sin(b)]);
          }
          line(arc,light,6,.22);line(arc,'#ffefdb',1.9,.82);
        }
      }
    }
    c.globalCompositeOperation='source-over';
    if(rare&&charge)poly([[-360,-195],[360,-195],[360,195],[-360,195]],'#020515',charge**2*.78);
    if(inspect&&post){
      const spread=clamp(d*1.65),ink=['#83ffd4','#b2ecff','#ffc773'][p.role];
      if(ink&&spread<1){
        ring(55+out(spread)*158,.86*(1-spread),ink,3);
        for(let i=0;i<32*motes;i++){
          const a=i*2.4,r=75+(58+noise(i+13)*99)*out(spread);
          star(r*cos(a),r*sin(a),3+4*noise(i),ink,1-spread);
        }
      }
    }
    if(rare&&burst)aura();
    if(celebrate){
      const lift=out(d*3.6);
      if(!rare){
        if(lift>.08)dial(0,(98+tier*14)*lift,1,d*.51,lift*.74);
        for(let k=0;k<6+tier*2;k++){
          const a=k*tau/(6+tier*2)+d*.51;
          const x=(115+tier*14)*cos(a)*lift,y=99*sin(a)*lift;
          if(tier===1)star(x,y,8,'#ffdf8a',lift);
          else if(lift)gem(x,y,14+4*sin(a),a+PI*.5,d+k,tier===3?gold:ice,lift);
        }
      }
      silk();
    }
  }
  c.translate(shake*sin(t*120),shake*cos(t*133)-(mini?0:8)+(idle?4*sin(2*t):0));
  c.save();
  if(inspect&&!p.tool&&post&&options.shake!==false&&!options.reduced)
    c.translate(-4*pulse,9*Math.exp(-d*11)*sin(50*d));
  const age=burst?clamp(d/(sold?.34:.65)):0;
  if(!burst||age<1){
    c.save();c.rotate(-.32+(idle?.045*sin(t):0));
    const split=sold ? .49+out(age)*2.4 : offer ? .49 : open ? out(d*3)*.49 : cut ? .49+out(age)*4 : 0;
    const spin=raw?.53:.34+(mini?.31:idle?t*.21:.19);
    for(let side=0;side<2;side++){
      c.save();c.translate(0,age*age*335);c.rotate((side?1:-1)*age*1.8);
      shell(side,split,spin,charge+(open?pulse:0));
      if(raw)marks(side,split);c.restore();
    }
    if(split>0&&!burst){
      c.globalCompositeOperation='lighter';
      glow(0,0,64,bright,.8,2);glow(0,0,34,light,.46+charge*.54,3);
      line([[0,-110],[0,113]],light,2,.62);
      if(charge>.34)for(let i=0;i<6;i++){
        const s=i%2?1:-1,y=i*30-90;
        const path=[[0,y],[s*29,y-9],[s*46,y+18],[s*72,y+8],[s*98,y+19]];
        line(path,bright,7,charge*.6);line(path,'#fffbe1',1.8,charge);
      }
    }
    c.restore();
  }
  c.restore();
  if(inspect)reading();
  if(offer||open&&post||(sold||cut)&&!post){
    const r=(open?out(d*4):1)*55;
    if(r>1)gem(0,0,r,-.24,t*.5,color);
    star(12,-38,8,light,.7);
    if(open&&post){
      const q=out(d*3.8);
      c.save();c.globalCompositeOperation='lighter';c.rotate(-.32);
      glow(0,0,32,light,.48*q,4.4);
      for(const sign of [-1,1]){
        const y=sign*116*q;
        star(0,y,15,light,1-q*.5);
        glow(0,y,57,light,.72*(1-q*.5),.13);
      }
      c.restore();
    }
    if(open&&post&&p.row===2){
      for(let j=0;j<6;j++){
        const a=t*1.95+j*tau/6;
        star(cos(a)*124,sin(a)*111,9+3*sin(t*6),gold[0],out(d*4));
      }
    }
  }
  if(burst&&rate===0)rubble();
  if(burst&&rate>0){
    // An exact refund is a closed ring, with a single, modest stone.
    if(rate===100){
      c.save();const q=out(d*4);
      ring(92*q,q,'#ffde97',4,-PI/2,tau*q);
      ring(84*q,q*.7,light,1.5);
      star(92*q*sin(tau*q),-92*q*cos(tau*q),10,'#ffffda',q);
      gem(0,-3,48*q,.05*sin(3*t),t,jade,q);
      c.restore();
    }else{
      if(won)treasure();
      else{
        const q=out(d*4);
        if(q)gem(0,28*q,42*q,.28*q,t,ash);
      }
    }
  }
  if(cut)sword(1.05,ms-hit*.34);
  if(cut||open)sword(-.32,ms-hit);
  c.globalCompositeOperation='lighter';
  if((cut||open||sold&&won)&&post){
    const f=clamp(1-d/(rare?1.6:.96));
    glow(0,0,290,light,pulse*.7);glow(0,0,348,glint,pulse,.09);
    ring(26+out(d*1.8)*320,pulse,glint,5);
    for(let i=0;i<(rare?134:burst&&!won?16:69)*motes&&f>0;i++){
      const theta=noise(i+5)*tau,u=noise(i+7),r=22+(1-f)*(152+u*440);
      const x=r*cos(theta),y=r*sin(theta)+d*d*(won||open?110:430);
      if(i%4===1&&(won||open)){star(x,y,3+u*6,glint,f);continue}
      line([[x,y],[x+(8+u*18)*cos(theta),y+(8+u*18)*sin(theta)]],i%3||!won?light:'#ffcf7b',1+u*3,f);
    }
    c.globalCompositeOperation='source-over';
    if(cut&&burst&&f>0)for(let i=0;i<32*motes;i++){
      const a=i*2.4,u=noise(i+28),x=cos(a)*(49+d*(142+u*365)),y=sin(a)*(60+d*211)+d*d*311,sz=(4+u*14)*f;
      c.save();c.translate(x,y);c.rotate(i+d*6);
      poly([[-sz,sz],[0,-sz],[1.6*sz,-sz*.33]],i%2?'#495569':'#183039',1);
      line([[-sz,sz],[0,-sz],[1.6*sz,-sz*.33]],light,1.5,f);c.restore();
    }
  }
  c.globalCompositeOperation='source-over';
  if(celebrate){
    // The shower arcs around the prize instead of crossing either label.
    for(let i=0;i<(9+tier*6)*motes;i++){
      const f=clamp((d-.08-noise(i+9)*.31)/(.66+noise(i+15)*.6));
      if(!f||f===1)continue;
      const x=(i%2?1:-1)*(42+out(f)*(85+noise(i+3)*215));
      const y=53-(115+noise(i+11)*126)*sin(f*PI)+143*f*f;
      gem(x,y,7+noise(i+48)*9,i+f*6,t*4+i,i%3?gold:color,1-f**3);
    }
    if(ms>duration-830&&ms<duration){
      for(let i=0;i<(rare?24:10)*motes;i++){
        const f=clamp((ms-duration+830-i*12)/510);
        if(f>0&&f<1)gem((i%2?1:-1)*(106+noise(i)*138)*(1-f*f),89-f*f*322-80*sin(f*PI),11,-.3+f*3,t*4,jade,.9);
      }
    }
    inscription();
  }
  c.restore();
}
root.YunStoneArt={frame,scene,outcome,queueCues};
})(typeof window==='undefined'?module.exports:window);
