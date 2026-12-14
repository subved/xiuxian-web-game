/* 云岫问仙 · 斗法。只读取已结算的战斗事件，粒子和路径不消耗掉落随机数。 */
(() => {
  'use strict';
  const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n)),ease=t=>1-(1-t)**3;
  const gold='#ffcf6d',aqua='#8ff7ff',jade='#84ffc1',purple='#c6acff',red='#ff9871';
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  // A canvas lives inside a single encounter. Replacing the encounter cancels its next frame.
  function play(host,{event:ev,equipped=[],preview,speed=1,drop=false,loss=false,defeated=false}={}){
    if(!host||document.hidden||reduced.matches)return;
    const box=host.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    if(!box.width||!box.height)return;
    function anchor(sel){
      const r=host.querySelector(sel)?.getBoundingClientRect();
      if(r)return {x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,r:r.width/2};
    }
    const center=anchor('.rim')||anchor('.sigil');
    if(!center)return;
    const left=anchor('#playerUnit .rim'),right=anchor('#foeUnit .rim');
    const canvas=document.createElement('canvas');
    canvas.className='combatFx';canvas.setAttribute('aria-hidden','true');
    canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);
    const c=canvas.getContext('2d');if(!c)return;
    host.querySelector('.combatFx')?.remove();host.append(canvas);
    c.scale(dpr,dpr);c.lineJoin='round';c.lineCap='round';
    function group(x,y,scale,angle,fn){
      c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(angle);fn();c.restore();
    }
    function line(color,width,alpha=1){
      c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=width;c.stroke();c.restore();
    }
    function light(color,w=2){
      line(color,w*5,.12);line(color,w*2.2,.48);line('#fffde8',w);
    }
    function glow(x,y,r,color,strength){
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,'#fffce5');grad.addColorStop(.22,color);grad.addColorStop(1,color+'00');
      c.save();c.globalAlpha*=strength;c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
    }
    function ring(radius,color,width,alpha=1){
      c.beginPath();c.arc(0,0,radius,0,tau);line(color,width,alpha);
    }
    // Orbital lines, inscribed diamonds, light spokes and a slowly turning inner seal.
    function seal(t,color,r){
      group(0,0,r/60,t*1.4,()=>{
        ring(58,color,4,.4);ring(57,'#fff5ce',1.25);ring(51,color,1.6);
        c.beginPath();
        for(let j=0;j<8;j++){
          const a=tau*j/8;
          c.moveTo(...polar(44,a));c.lineTo(...polar(58,a-.105));c.lineTo(...polar(66,a));
          c.lineTo(...polar(58,a+.105));c.lineTo(...polar(44,a));
          c.moveTo(...polar(51,a));c.lineTo(...polar(51,a+tau/4));
        }
        line(color,1.3);c.setLineDash([1,5]);ring(54,'#fff7e1',1.7);
      });
    }
    function burst(t,color,count,leaves=false){
      for(let j=0;j<count;j++){
        const a=j*2.39996+t*(leaves?1.5:.12),len=ease(t)*(30+((j*37)%60));
        const [x,y]=polar(len,a);
        group(x,y+(leaves?-16*t:15*t*t),1,a+(leaves?2*t:0),()=>{
          c.beginPath();c.moveTo(0,0);
          if(leaves){
            c.quadraticCurveTo(4,-7,13,0);c.quadraticCurveTo(6,6,0,0);c.fillStyle=j%2?jade:'#fff0c3';c.fill();
          }else{
            c.lineTo((1-t)*(6+j%5*3),0);line(j%3?color:'#fff6ca',j%2?1.5:2.4);
          }
        });
      }
    }
    function blade(x,y,angle,scale,color){
      group(x,y,scale,angle,()=>{
        c.beginPath();c.moveTo(-115,0);c.lineTo(-93,-5);c.lineTo(-88,0);c.lineTo(-93,5);
        c.closePath();line(color,2);
        c.beginPath();c.moveTo(-90,-14);c.lineTo(-82,0);c.lineTo(-90,14);light(color,2);
        c.beginPath();c.moveTo(-83,-4);c.lineTo(-18,-2.8);c.lineTo(0,0);
        c.lineTo(-18,2.8);c.lineTo(-83,4);c.closePath();
        c.fillStyle='#fffdea';c.fill();line(color,1.8);
        c.beginPath();c.moveTo(-175,0);c.lineTo(-14,0);light(color,1.2);
      });
    }
    function fan(t,color,divine){
      if(divine)seal(t,color,28+32*ease(t));
      const k=divine?5:3;
      for(let j=0;j<k;j++){
        const f=clamp(t*1.85-j*.085);
        if(!f)continue;
        const a=(divine?-1.04:-.35)+(j-(k-1)*.5)*(divine ? .32 : .28);
        const [x,y]=polar(-114+175*ease(f),a);
        blade(x,y,a,divine?1:.83,color);
      }
      glow(0,0,61,color,.73*Math.sin(t*Math.PI));burst(t,color,18);
    }
    function lightning(t,color){
      // Rebuild branching paths in discrete time steps to give flicker without screen flashes.
      const k=Math.floor(t*7);
      for(let j=-1;j<=1;j++){
        c.beginPath();c.moveTo(j*45,-102);
        for(let i=1;i<=9;i++){
          const y=-102+i*12,x=(1-i/9)*(j*43+Math.sin(i*122+j*88+k*77)*24);
          c.lineTo(x,y);
          if(i===3||i===6){c.lineTo(x-18,y+12);c.lineTo(x-12,y+18);c.lineTo(x-30,y+28);c.moveTo(x,y)}
        }
        light(color,j===0?3.4:1.6);
      }
      glow(0,0,58,color,.8);ring(55*ease(t),color,2);burst(t,color,22);
    }
    function slash(t,color,heavy){
      for(let i=0;i<(heavy?3:1);i++){
        group(0,(i-1)*9,1,i===1 ? .73 : -.55,()=>{
          c.beginPath();c.moveTo(-102,23);c.quadraticCurveTo(-13,-33,99,-10);
          light(color,heavy?2.9:1.75);
        });
      }
      glow(0,0,heavy?57:33,color,.64);burst(t,color,heavy?21:9);
    }
    function lotus(t,color){
      group(0,6,1,t*.58,()=>{
        for(let j=0;j<8;j++){
          c.rotate(tau/8);const r=34+25*ease(t);
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-17,-14,-13,-36,0,-r);
          c.bezierCurveTo(13,-36,17,-14,0,0);light(color,1.1);
        }
      });
      glow(0,0,43,color,.65);burst(t,color,13,true);
    }
    function tide(t){
      const a=ease(t),blue='#62cfff';
      for(let j=0;j<3;j++)group(0,0,.7+.42*a,j*tau/3+a*2.7,()=>{
        c.beginPath();c.arc(0,0,56-a*23,-1.5,.35);
        c.quadraticCurveTo(15,25,6,1);light(blue,2.3);
      });
      for(let j=0;j<6;j++)group(0,0,Math.sin(Math.PI*t),j*tau/6,()=>{
        c.beginPath();c.moveTo(0,-58);c.lineTo(5,-30);c.lineTo(0,-9);c.lineTo(-5,-30);c.closePath();
        c.fillStyle='#c5f7ff8a';c.fill();light(aqua,1.25);
      });
      burst(t,blue,12);
    }
    function sunfire(t){
      const a=ease(t),heat='#ff652d';
      glow(0,3,61,heat,.73);burst(t,gold,21);
      for(let j=0;j<9;j++)group(0,0,.42+.76*Math.sin(t*Math.PI),j*tau/9-a*2.3,()=>{
        c.beginPath();c.moveTo(2,0);c.bezierCurveTo(25,-21,-10,-32,13,-65);
        c.bezierCurveTo(-21,-35,-15,-12,2,0);c.fillStyle='#ff67255c';c.fill();light(j%2?heat:gold,1.6);
      });
      ring(16+43*a,red,2,.8);
    }
    function relic(t,i){
      if(i===0)return fan(t,gold,true);
      if(i===1){
        const size=32+30*ease(t);
        seal(t,aqua,size);glow(0,0,size,aqua,.35);
        c.beginPath();c.moveTo(0,-37);c.lineTo(32,-25);c.quadraticCurveTo(34,17,0,38);
        c.quadraticCurveTo(-34,17,-32,-25);c.closePath();light(aqua,2);
      }
      if(i===2){lotus(t,jade);ring(54*ease(t),jade,2)}
      if(i===3){
        seal(-t,purple,58);
        for(let j=0;j<3;j++)group(0,0,1,t*1.8+j*tau/3,()=>{
          c.beginPath();c.ellipse(0,0,62,22,0,0,tau);light(purple,1.25);
          glow(62*Math.cos(t*6),22*Math.sin(t*6),11,gold,1);
        });
        burst(1-t,purple,14);
      }
    }
    function at(a,t,draw){
      if(t<=0||t>=1)return;
      group(a.x,a.y,a.r/50,0,()=>{
        c.globalAlpha=clamp(t*12)*clamp((1-t)*2.45);
        draw(t);
      });
    }
    function caption(a,t,str,color,dy,big=false){
      if(t<=0||t>=1)return;
      const size=Math.round(Math.max(13,Math.min(22,a.r*.34))*(big?1.34:1));
      const y=Math.max(size*.65,a.y+a.r*dy-ease(t)*a.r*.52);
      c.save();c.globalAlpha=clamp(12*t)*clamp((1-t)*3);
      c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Georgia, "Noto Serif CJK SC", serif';
      c.strokeStyle='#10202aec';c.lineWidth=3.6;c.strokeText(str,a.x,y);
      c.fillStyle=color;c.fillText(str,a.x,y);c.restore();
    }
    function draw(t){
      if(preview!==undefined){at(center,t,p=>relic(p,preview));return}
      if(!left||!right){
        const color=loss?red:gold;
        at(center,t,p=>{seal(p,color,44+15*p);burst(p,color,22);if(drop)glow(0,0,70,gold,.68)});
        return;
      }
      const sword=ev.boss&&equipped[0],guard=ev.incoming&&equipped[1],heal=ev.heal&&equipped[2];
      const retreat=(t-.26)/.74;
      at(right,t*1.18,p=>{
        if(sword)relic(p,0);
        else if(ev.school===0)fan(p,aqua,false);
        else if(ev.school===1)lotus(p,jade);
        else if(ev.school===2)lightning(p,purple);
        else if(ev.school===3)tide(p);
        else if(ev.school===4)sunfire(p);
        else slash(p,ev.critical?gold:aqua,ev.critical);
      });
      // Keep the face and damage legible when all four relics are worn.
      const absorb=defeated&&equipped[3],mend=ev.heal>1;
      const early=mend&&(absorb||guard||ev.counter)?t*2.3:t;
      if(mend)at(left,early,p=>heal?relic(p,2):burst(p,jade,12,true));
      if(absorb)at(left,mend?(t-.38)/.62:t,p=>relic(p,3));
      if(ev.counter)at(left,retreat*1.45,p=>{
        if(/毒|瘴|蛛丝|烬羽|锁脉|灼脉/.test(ev.counter))burst(p,jade,23,true);
        else if(/寒|霜|冰/.test(ev.counter)){seal(-p,aqua,47);burst(p,aqua,18)}
        else if(/噬|蚀魂|玄甲|鲸吞|迷心|汲取|百鬼|夺魄|饮血|缚魂/.test(ev.counter)){
          seal(-p,purple,62-29*p);burst(1-p,purple,24);
        }else if(/雷|电|狱|凰焰|焚爪|涅槃|逆鳞/.test(ev.counter))lightning(p,red);
        else slash(p,red,true);
      });
      if(guard)at(left,ev.counter?(t-.62)/.38:(t-.39)/.61,p=>relic(p,1));
      if(drop)at(right,retreat,p=>{seal(p,gold,63);burst(p,gold,31)});
      const num=v=>v>=10000?+(v/10000).toFixed(1)+'万':v;
      const skill=sword?'诛邪':ev.skill==='普攻'?ev.combo?.split('·')[0]:ev.skill;
      if(skill)caption(right,t,skill,sword||ev.school===4?'#ffe0a8':'#c2fff1',-.23);
      caption(right,t,ev.blocked&&!ev.damage?'护盾 '+num(ev.blocked):(ev.critical?'暴击 ':'')+'−'+num(ev.damage),ev.critical?'#ffe173':'#ffefd0',.43,ev.critical);
      if(ev.incoming)caption(left,retreat,(guard?'御虚 ':'')+'−'+num(ev.incoming),'#ffb69b',.48);
      if(mend)caption(left,early,(heal?'归元 ':'')+'+'+num(ev.heal),'#aeffbf',-.23);
      if(ev.counter)caption(left,retreat,ev.counter,'#ffbc88',-.23);
      if(absorb)caption(left,mend?(t-.38)/.62:t,'纳灵','#efdcff',-.23);
    }
    const start=performance.now(),duration=preview!==undefined?1450:speed===3?338:840;
    function animate(now){
      if(!canvas.isConnected)return;
      const t=clamp((now-start)/duration);
      if(t>=1||document.hidden||reduced.matches){canvas.remove();return}
      c.clearRect(0,0,box.width,box.height);draw(t);requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
  window.YunFX={play};
})();
