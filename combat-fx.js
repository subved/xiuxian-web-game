/* 云岫问仙 · 斗法。只读取已结算的战斗事件，粒子和路径不消耗掉落随机数。 */
(() => {
  'use strict';
  const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n)),ease=t=>1-(1-t)**3;
  const gold='#ffcf6d',aqua='#8ff7ff',jade='#84ffc1',purple='#c6acff',red='#ff9871';
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  const pi=Math.PI,ink=['#8de8fc','#9af7a5','#ffd888','#92d6ff','#ff9954'];
  // Both combat stages paint the same 25 spells in local coordinates.
  // This brush owns neither a canvas nor a clock.
  function brushes(c,ev,small,particles,dots,eco){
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
      count=Math.max(1,Math.ceil(count*particles*(small ? .48 : 1)));
      for(let j=0;j<count;j++){
        const a=j*2.39996+t*(leaves?1.5:.12),len=ease(t)*(30+((j*37)%60));
        const [x,y]=polar(len,a);
        if(dots&&!eco&&j%2===0){
          const px=Math.round(x/2)*2,py=Math.round((y+(leaves?-18*t:18*t*t))/2)*2;
          const r=1+Math.round(2*(1-t));
          c.save();c.globalAlpha*=1-t*t;c.fillStyle=color;
          c.fillRect(px-2*r,py-r,4*r,2*r);c.fillRect(px-r,py-2*r,2*r,4*r);
          c.fillStyle='#fffce4';c.fillRect(px-r,py-r,2*r,2*r);c.restore();
          continue;
        }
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
    function stroke(points,col,w=1.6,fill){
      c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      light(col,w);
    }
    function comet(t,col,n=1,down=false){
      const count=small?Math.min(n,3):n;
      for(let j=0;j<count;j++){
        const p=clamp(t*1.45-j*.36/count),u=(j-(count-1)/2)*11;
        if(!p)continue;
        const x=down?u:-(1-p)*165,y=down?(p-1)*128:u+Math.sin(pi*p)*u*.8;
        group(x,y,.6+p*.3,down?pi/2:0,()=>{
          stroke([[-78,0],[-30,-3],[8,0],[-30,3],[-78,0]],col,1.4,col+'77');
          glow(5,0,15,col,.8);
        });
      }
    }
    function forest(t,tree){
      for(let j=0;j<(tree?7:3);j++){
        const u=(j-(tree?3:1)),p=ease(t),x=tree?u*17:Math.sin(j*2.08+t*4)*51;
        c.beginPath();c.moveTo(tree?0:-x,51);
        c.bezierCurveTo(0,36,tree?0:x,-11,x*p,49-p*(tree?109-Math.abs(u)*8:100));light(j%2?jade:gold,1.7);
        group(x*p,49-p*(tree?109-Math.abs(u)*8:100),p,u*.83,()=>{
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(17,-6,0,-25);c.quadraticCurveTo(-15,-9,0,0);
          c.fillStyle='#91f89d93';c.fill();light(jade,1.2);
        });
      }
      burst(t,jade,tree?22:9,true);
    }
    function shield(t,col,breaks){
      group(0,0,.9+Math.sin(t*pi)*.23,0,()=>{
        for(let j=0;j<6;j++)group(0,0,1,j*tau/6,()=>{
          const y=breaks&&t>.5?(t-.5)*60:0;
          stroke([[-26,-45-y],[0,-57-y],[26,-45-y],[0,-15-y]],col,1.5,col+'2e');
        });
        if(breaks&&t>.5)burst((t-.5)*2,col,18);
      });
    }
    function ice(t,spread){
      for(let j=-3;j<4;j++){
        const v=clamp(t*2.1-(spread?(j+3)*.14:Math.abs(j)*.17)),h=(85-Math.abs(j)*11)*ease(v);
        group(j*15,42,1,j*.088,()=>{
          stroke([[-9,4],[0,-h],[10,4]],'#80dcff',1.25,'#81ddff69');
          stroke([[0,2],[0,-h],[6,-h*.24]],aqua,.6,'#d3ffff88');
        });
      }
      if(t>.55)burst((t-.55)*2.22,aqua,22);
    }
    function peaks(t,hammer){
      const y=hammer?-120*(1-ease(t)):54*(1-ease(t));
      group(0,y,1,0,()=>{
        for(let j=-1;j<=1;j++)group(j*34,34,1-Math.abs(j)*.3,0,()=>{
          stroke([[-39,0],[-21,-38],[-12,-33],[0,-91],[18,-55],[24,-60],[40,0]],gold,1.5,'#72513391');
          stroke([[-9,-52],[0,-91],[12,-48]],'#ffe4a6');
        });
        if(hammer)lightning(t,gold);else seal(t,gold,49);
      });
    }
    function phoenix(t){
      const y=36-54*Math.sin(t*pi);
      group(-87*(1-ease(t)),y,.53+.61*Math.sin(pi*t),t*.48-.3,()=>{
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          for(let j=0;j<7;j++){
            const x=93-j*7,tip=-60+j*12+Math.sin(t*10)*13;
            c.beginPath();c.moveTo(0,0);c.bezierCurveTo(22,-45,55,-39,x,tip);
            c.quadraticCurveTo(48,18+j,0,8);c.fillStyle='#fa6b2244';c.fill();light(j%2?red:gold,1.2);
          }c.restore();
        }
        stroke([[-10,16],[0,-18],[14,-25],[4,-28],[-3,-36],[-4,-25],[-11,-14]],gold,2,'#ff7439bb');
        for(let k=-2;k<=2;k++){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-24,48,56,65,k*21,92);light(k%2?gold:red,1.3)}
      });burst(t,red,19,true);
    }
    function skillArt(p){
      const q=ease(p),a=p*tau;
      switch(ev.skill){
        case '流云剑诀':comet(p,aqua,2);blade(85*q-59,8,-.28,.85,aqua);break;
        case '万剑归宗':
          seal(p,aqua,64);
          for(let j=0;j<(small?6:18);j++)group(0,0,1,tau*j/(small?6:18)+p*.29,()=>blade(90*(1-q),0,pi,.48,j%3?gold:aqua));
          glow(0,0,67,gold,.6*q);break;
        case '斩月式':group(0,0,1,-q*2,()=>{c.beginPath();c.arc(0,0,51,-2,2);c.quadraticCurveTo(89,2,-21,-46);light(gold,3)});slash(p,aqua,false);break;
        case '追风剑式':comet(p,aqua,5);for(let j=0;j<3;j++)blade(98*q-j*23,-28+j*22,.21,.7,aqua);break;
        case '天外飞仙':comet(p,gold,5,true);blade(0,-117+185*q,pi/2,1.6,gold);seal(p,aqua,52);break;
        case '回春术':lotus(p,jade);break;
        case '缠藤咒':forest(p,false);ring(73-34*q,jade,2.6);break;
        case '枯木逢春':forest(p,true);lotus(p,gold);break;
        case '灵藤护心':forest(p,false);shield(p,jade,false);break;
        case '青帝回天':seal(p,jade,62);forest(p,true);glow(0,-35,48,jade,.58);break;
        case '惊雷诀':lightning(p,purple);break;
        case '玄武印':shield(p,gold,false);seal(-p,aqua,64);break;
        case '九霄雷狱':
          seal(-p,purple,67);
          for(let j=-1;j<=1;j++){
            // The staggered bolts have their own lifetimes. The trailing
            // bolt starts one ninth later and cannot paint a negative radius.
            const local=p+j/9;
            if(local>0&&local<1)group(j*42,14*Math.sin(a+j),.76,0,()=>lightning(local,j?purple:aqua));
          }
          break;
        case '镇岳印':peaks(p,false);break;
        case '天罡震岳':peaks(p,true);ring(77*q,gold,3);break;
        case '潮生诀':tide(p);break;
        case '霜华引':ice(p,false);break;
        case '水月镜':group(0,0,1,-.2,()=>{c.scale(.68,1);seal(-p,aqua,54);ring(62,aqua,3)});comet(p,aqua);break;
        case '冰封千里':ice(p,true);ring(q*71,aqua,2);break;
        case '沧海归墟':for(let j=0;j<3;j++)group(0,0,1.35-j*.32,a+j,()=>tide(p));glow(0,0,38,purple,.8);break;
        case '焚心诀':comet(p,red);glow(0,0,62,red,q);burst(p,red,18);break;
        case '赤焰轮':sunfire(p);ring(53,red,3);ring(64,gold,1);break;
        case '火莲劫':lotus(p,red);sunfire(p);break;
        case '离火归元':group(0,0,1,-a,()=>sunfire(1-p));burst(1-p,gold,14);break;
        case '凤舞九霄':phoenix(p);break;
        default:slash(p,ev.critical?gold:aqua,ev.critical);
      }
    }

    return {group,line,light,glow,ring,seal,burst,lightning,slash,relic,at,shield,ice,skillArt};
  }

  // Shared by Pixi and Canvas, in the existing turn overlay. The settled event
  // is the whole input: no requests for new sprites, turn timers or battle RNG.
  function infernoBrush(c,mark,mob,brush,small,dots,eco){
    const {z,fx,n}=mark,hit=fx==='hit',broken=fx==='break';
    const {group,line,light,glow,burst}=brush;
    const count=Math.max(0,Math.min(3,n|0)),lite=small||eco,white='#fff7d5';
    const {sin,cos}=Math;
    function shape(points,fill,stroke,width=1.3){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      if(stroke)line(stroke,width);
    }
    function floor(r,h,color){
      c.beginPath();c.ellipse(0,0,r,h,0,0,tau);line(color,2);
    }
    function bolt(x,y,dx,dy,color){
      const length=Math.hypot(dx,dy);
      group(x,y,1,Math.atan2(dy,dx),()=>{
        c.beginPath();c.moveTo(0,0);c.lineTo(length*.29,-6);
        c.lineTo(length*.43,4);c.lineTo(length*.39,-2);c.lineTo(length*.7,8);c.lineTo(length,0);
        light(color,2.3);
      });
    }
    // Brief translucent doubles use the exact local face / motion sheet
    // already held by the scene. The mask also works during sheet warm-up.
    function echo(fox,col){
      if(!eco&&Number.isInteger(mob)&&window.YunScenery?.paintMonster?.(c,68,mob,hit?1:0,false,dots))return;
      group(34,34,1,0,()=>{
        shape([-26,-26,-9,-14,9,-14,26,-26,22,-2,28,6,0,24,-28,6,-22,-2],
          fox?'#592952':'#103f46',col,2);
        for(const side of [-1,1])shape([side*17,-3,side*6,4,side*10,5],white);
      });
    }
    return (t,a,b)=>{
      // Anticipation precedes the counter. Spread the silhouette over a
      // minimum of two refreshes even in the 15 Hz, 3x playback preset.
      const p=clamp((t-(hit?.33:.21))/(hit?.66:.78));
      if(!p||p>=1)return;
      const f=ease(p),q=clamp((p-.13)*1.9),lift=sin(pi*q);
      const r=Math.max(1,Math.min(a.r,b.r))/50,dx=(b.x-a.x)/r,dy=(b.y-a.y)/r;
      const X=hit?dx*(1-q):dx,Y=hit?dy*(1-q):dy;
      group(a.x,a.y,r,0,()=>{
        c.globalAlpha*=clamp(p*8)*clamp((1-p)*4)*(eco?.70:.91);
        if(z===0||z===8){
          // Flanking wolves leap low. The foxes hover above trailing petals.
          const fox=z===8,col=fox?'#ffbddd':jade;
          for(let i=0;i<2;i++){
            if(i>=count&&!(broken&&fox))break;
            const sign=i?1:-1,fade=broken&&(!fox||i>=count);
            const x=X+sign*(hit?31:48)-(broken&&!fox?40*lift:0),y=Y+(fox?-5:25)-lift*(fox?33:19);
            group(x,y,1,0,()=>{
              if(!lite)glow(0,0,42,col,.39);
              c.beginPath();c.arc(0,0,32,-p*3,-p*3+pi);light(col,1.5);
              const scatter=fade||fox&&hit&&q===1;
              if(scatter)burst(p,col,10,fox);
              if(!scatter||p<.5)group(-34,-34,1,0,()=>{
                c.globalAlpha*=.7*(scatter?1-p*2:1);echo(fox,col);
              });
            });
          }
        }else if(z===1){
          // Ice scales separate along the edges of the old shield.
          group(hit?0:dx,hit?39:dy,1,0,()=>{
            const pieces=lite?5:7;
            for(let i=0;i<pieces;i++){
              const k=i-(pieces-1)/2;
              group(hit?k*15:0,0,1,hit?k*.12:i*tau/pieces,()=>{
                const d=hit?0:40+(broken?33*f:3*sin(pi*p)),h=hit?f*(68-10*Math.abs(k)):21;
                shape([-10,-d,0,-d-h,10,-d,0,-d+6],'#62c8f196',aqua,1.7);
                shape([0,-d-h,3,-d,0,-d+6],white);
              });
            }
            if(broken&&!lite)burst(p,aqua,13);
          });
        }else if(z===2){
          group(0,44,1,0,()=>{
            floor(38+31*f,9,broken?jade:red);
            if(!lite&&!broken)glow(0,-8,58,'#ff470a',.41);
            if(broken){burst(p,red,10);c.globalAlpha*=1-f}
            for(let i=-2;i<=2;i++){
              const height=(hit?49:27)*(1-.12*Math.abs(i))*(.75+.25*sin(p*9+i));
              group(21*i,3*sin(i),1,.07*i,()=>{
                c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-14,-12,5*sin(7*p+i),-height);
                c.bezierCurveTo(0,-height*.35,19,-14,8,0);c.fillStyle='#ff5226bb';c.fill();line(gold,1.6);
              });
            }
          });
        }else if(z===3){
          const u=broken?f:0;
          group(dx*.64,dy*.64-17-14*u,1,.15*sin(p*7),()=>{
            if(!lite)glow(0,0,46,purple,.5);
            for(const s of [-1,1])group(s*21*u,16*u,1,s*.7*u,()=>{
              shape([0,-18,20*s,-14,14*s,16,0,20],'#573372de',purple,2);
              shape([0,-32,11*s,-23,24*s,-20,0,-17],'#24374f',gold);
              shape([s*6,21,s*7,33],null,gold,2);
            });
            if(broken)burst(p,jade,14,true);
            else{
              shape([0,-12,-6,1,0,12,6,1],aqua,white);
              if(hit)for(let i=0;i<(lite?2:4);i++){
                const v=(p+i/(lite?2:4))%1;
                group(v*dx*.36,17*v+12*sin(tau*v),1-v*.6,0,()=>{
                  shape([0,-8,-4,0,0,8,4,0],purple,white);
                });
              }
            }
          });
        }else if(z===4){
          // A low waxing crescent resolves into three parallel claw marks.
          group(X,Y,1,-.58,()=>{
            c.beginPath();c.arc(0,0,48,-2.3,1.78);c.quadraticCurveTo(54,-4,48*cos(-2.3),48*sin(-2.3));
            c.fillStyle='#ffe19359';c.fill();line(gold,2);
            if(hit)for(let i=-1;i<=1;i++){
              c.beginPath();c.moveTo(58,i*14);c.quadraticCurveTo(12,-18+i*14,58-125*f,i*14);
              light(gold,2.3);
            }
            if(broken)burst(p,gold,11);
          });
        }else if(z===5){
          // Split hoof seals advance one pair at a time.
          const k=hit?3:Math.max(1,count);
          for(let i=0;i<k;i++){
            const x=hit?dx*(.8-i*.4):dx-41+36*i,y=36-(i%2)*22;
            if(hit&&i>0&&q>i*.3)bolt(x+dx*.4,y+(i%2?22:-22),-dx*.4,i%2?-22:22,gold);
            if(!hit||q>=i*.3)group(x,y,1,-.32,()=>{
              for(const s of [-1,1])shape([s*2,-13,s*13,-7,s*11,9,s*3,13],'#d58a2cc2',gold,2);
              floor(21,16,white);
            });
          }
        }else if(z===6){
          const h=hit?85*(1-ease(q)):0;
          group(hit?25:dx-42,31-h,.9,0,()=>{
            for(const s of [-1,1])group(broken?s*f*26:0,broken?18*p:0,1,broken?s*.5*p:0,()=>{
              shape([0,-83,s*21,-72,s*21,-6,0,-6],'#143a39ed',jade,2);
              shape([0,-56,s*13,-48,s*13,-32,0,-24],null,gold,2);
              shape([0,-6,s*28,-6,s*32,4,0,4],'#405855',jade);
            });
            if(hit&&q>.6||broken)floor(22+38*f,9,jade);
          });
        }else if(z===7){
          // A star-tipped breaker travels along the floor, below both faces.
          const h=(13+10*count)*(broken?1-f:1);
          group(X,43,1,0,()=>{
            c.beginPath();c.moveTo(-48,2);c.bezierCurveTo(-21,-8,-31,-h-9,-56,-h*.6);
            c.bezierCurveTo(-27,-h*1.6,-9,-h,22,-h*.24);c.lineTo(67,3);c.closePath();
            c.fillStyle='#387ae3a1';c.fill();line(aqua,2);
            for(let i=0;i<(lite?3:6);i++){
              const x=i*17-45,y=-h*(.6+.62*sin(i+p*pi));
              shape([x-5,y,x-1,y-2,x,y-7,x+2,y-1,x+5,y,x+1,y+1,x,y+5,x-1,y+2],white);
            }
          });
        }else if(z===9){
          const col=broken?aqua:'#c1a0ff';
          group(hit||broken?0:dx,0,1,0,()=>{
            if(hit){
              bolt(18,-95,-18,116,col);
              if(!lite){bolt(5,-48,-49,39,col);bolt(-4,-17,37,33,col);glow(0,24,53,col,.55)}
            }
            floor(39+16*f,10,col);
            if(hit)return;
            for(let i=-1;i<=1;i++)group(i*36,-35+13*Math.abs(i)-(broken?20*f:0),1,0,()=>{
              shape([-11,0,0,-15,11,0,0,15],i+1<count?'#b7fff1d0':'#40256fa0',col,2);
              shape([3,-10,-5,0,0,0,-3,10,6,-2,1,-2],white);
            });
            if(broken&&!eco)burst(p,aqua,14);
          });
        }
      });
    };
  }

  // A single painter per cast. Reuse the party's overlay, pause state and
  // camera anchors instead of scheduling a second animation loop.
  function worldSpell(c,spell,small,particles,dots){
    const {group,light,glow,ring,skillArt}=brushes(c,{skill:spell.name},small,particles,dots,false);
    const color=ink[spell.school]||aqua;
    return (t,from,to,linked)=>{
      if(t<=0||t>=.73)return;
      c.save();c.lineJoin='round';c.lineCap='round';
      const dx=to.x-from.x,dy=to.y-from.y,angle=Math.atan2(dy,dx);
      const flight=clamp((t-.045)/.24);
      if(flight<1){
        group(from.x,from.y,1,angle,()=>{
          const span=Math.hypot(dx,dy),arc=u=>-Math.sin(u*pi)*Math.min(58,.13*span);
          c.globalAlpha=Math.sin(flight*pi);
          const start=Math.max(0,flight-.44);
          c.beginPath();c.moveTo(start*span,arc(start));
          for(let j=1;j<=6;j++){
            const u=start+(flight-start)*j/6;
            c.lineTo(u*span,arc(u));
          }
          light(color,3);glow(flight*span,arc(flight),33,color,.98);
        });
      }
      const p=clamp((t-.16)/.57);
      if(p>0&&p<1)group(to.x,to.y,to.r/(linked?88:68),0,()=>{
        c.globalAlpha=clamp(p*10)*clamp((1-p)*2.2)*(linked ? .72 : .98);
        ring(58*ease(p),color,2.2,1-p);
        skillArt(p);
      });
      c.restore();
    };
  }

  // One backing store per live arena. A new cast invalidates the old animation.
  const layers=new WeakMap();
  function play(host,{event:ev,equipped=[],preview,speed=1,drop=false,loss=false,defeated=false,quality=2,fps=60,shake=true,gear=-1,particles=1,eco=false,dots=false}={}){
    if(!host||document.hidden||reduced.matches)return;
    const box=host.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,[1,1.5,2][quality]);
    if(!box.width||!box.height)return;
    function anchor(sel){
      const r=host.querySelector(sel)?.getBoundingClientRect();
      if(r)return {x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,r:r.width/2};
    }
    const center=anchor('.rim')||anchor('.sigil');
    if(!center)return;
    const left=anchor('.unit:not(.enemy) .rim'),right=anchor('.unit.enemy .rim');
    const previous=layers.get(host);
    const canvas=previous?.canvas||document.createElement('canvas');
    const layer={canvas};layers.set(host,layer);
    canvas.className='combatFx';canvas.setAttribute('aria-hidden','true');
    const width=Math.round(box.width*dpr),height=Math.round(box.height*dpr);
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    const c=canvas.getContext('2d');if(!c)return;
    if(canvas.parentNode!==host)host.append(canvas);
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,box.width,box.height);
    c.lineJoin='round';c.lineCap='round';
    // Keep the live turn, art and actor numbers on separate baselines.
    const live=host.id==='liveArena',nameSize=Math.max(13,Math.min(19,Math.floor(box.width*.043)));
    const nameY=Math.ceil(30+.75*nameSize);
    function caption(a,t,str,color,dy,big=false){
      if(t<=0||t>=1)return;
      const size=Math.round(Math.max(13,Math.min(22,a.r*.34))*(big?1.34:1));
      const lift=ease(t);
      const floor=live?nameY+nameSize*.75+size*(dy>0?1.78:.62)+5+(1-lift)*Math.min(15,a.r*.28):size*.65;
      const y=Math.max(floor,a.y+a.r*dy-lift*a.r*.52);
      const width=Math.max(1,2*Math.min(a.x,box.width-a.x,box.width*.23)-6);
      c.save();c.globalAlpha=clamp(12*t)*clamp((1-t)*3);
      c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Georgia, "Noto Serif CJK SC", serif';
      c.strokeStyle='#10202aec';c.lineWidth=3.6;c.strokeText(str,a.x,y,width);
      c.fillStyle=color;c.fillText(str,a.x,y,width);c.restore();
    }
    // Local paths in portrait coordinates. Timing and particles only depend
    // on the already resolved event, never on the simulation's RNG.
    const fast=speed===3,small=fast||quality===0;
    const brush=brushes(c,ev,small,particles,dots,eco);
    const {group,line,light,glow,ring,seal,burst,lightning,slash,relic,at,shield,ice,skillArt}=brush;
    const color=ink[ev?.school]||aqua;
    const elements=window.YunElements,art=elements?.visible(ev?.arts)?ev.arts:null;
    const duration=ev?.artsOnly?(ev.follow?2660:1750):preview!==undefined?1450:window.YunMotion.duration(fast?3:speed,defeated&&ev.boss);
    const mob=host.dataset?.mob==null?undefined:Number(host.dataset.mob);
    const mechanic=live&&ev?.boss&&ev.inferno&&!ev.previewing&&infernoBrush(c,ev.inferno,mob,brush,small,dots,eco);
    const start=performance.now();
    // Isolate the technique during a gallery demonstration, without a second attack.
    const cue=ev&&!ev.artsOnly&&left&&right&&{
      at:start,duration,school:ev.school??0,critical:!!ev.critical,incoming:!!ev.incoming,
      defeated,loss,revive:!!(ev.revived||ev.rescued),fast,skill:ev.skill!=='普攻',guard:!!ev.guard,drop,mob,
      stun:!!ev.stun,charged:!!ev.counter,reflected:!!ev.reflected,absorbed:!!ev.blocked&&!ev.damage
    };
    if(cue)window.YunScenery?.strike(host,cue);
    const gpu=cue&&window.YunBattle?.cast(host,cue);
    if(cue?.critical&&shake&&!fast&&!eco){
      const d=ev.boss?4:2.6;
      host.animate?.([{transform:'translate(0)'},{transform:'translate('+d+'px,-1px)'},
        {transform:'translate(-'+d+'px,2px)'},{transform:'translate(1px,-1px)'},{transform:'translate(0)'}],
        {duration:134,delay:duration*.26});
    }
    // A narrow blade ribbon, followed by a separate impact fan and the
    // opponent's return arc. Damage and hit feedback use the same clock.
    function contact(t){
      const a=left,b=right,r=a.r,crit=ev.critical,ink=crit?gold:color;
      const lunge=clamp((t-.115)/.15),fade=clamp(1-(t-.265)/.145);
      if(lunge>0&&fade>0&&!eco){
        const span=b.x-a.x-r*.48;
        group(a.x+r*.48,a.y+r*.09,1,0,()=>{
          c.globalAlpha*=fade;
          const end=span*lunge;
          const grad=c.createLinearGradient(0,0,span,0);
          grad.addColorStop(0,ink+'00');grad.addColorStop(.78,ink+'ef');grad.addColorStop(1,'#fffcdb');
          c.fillStyle=grad;c.beginPath();c.moveTo(0,5);
          c.quadraticCurveTo(end*.7,6,end+4,-6);c.quadraticCurveTo(end*.52,-2,0,-1);c.fill();
          if(!small)for(let j=0;j<3;j++){
            c.beginPath();c.moveTo(0,8+j*3);c.quadraticCurveTo(end*.6,17+j,end+j*5,-7-j*6);
            line(grad,1.2-j*.26,.75);
          }
        });
      }
      const p=(t-.254)/.32;
      if(p>0&&p<1){
        group(b.x,b.y,r/50,-.62,()=>{
          const alpha=(1-p)**1.5;
          c.globalAlpha*=alpha;
          if(!eco){
            const count=small?4:crit?10:7;
            for(let j=0;j<count;j++)group(0,0,1,j*tau/count,()=>{
              const len=(j%2?.65:1)*(crit?88:64)*(.65+ease(p)*.49);
              c.beginPath();c.moveTo(9,-2.4);c.lineTo(len,0);c.lineTo(9,2.4);
              c.fillStyle=j%2?ink:'#fffbe0';c.fill();
            });
          }
          if(!gpu)glow(0,0,crit?50:30,ink,.93);
          if(crit&&!small){
            c.scale(1,.38);ring(23+ease(p)*64,ink,2);ring(18+ease(p)*54,'#fffce8',1.2);
          }
        });
      }
    }
    // The second half of a turn belongs to the enemy. Its movement and the
    // contact shape share the same profile, even for unlabelled basic attacks.
    function answer(t){
      if(!window.YunMotion.canReturn(cue)||eco||t<.45||t>.885)return;
      const type=window.YunMotion.family(cue.mob),scale=left.r/50;
      const ink=ev.guard?aqua:({wing:'#bcecff',coil:'#87ffb6',spell:'#d2a1ff',sting:'#bbff87',crush:'#ffbc68'}[type]||red);
      const launch=clamp((t-.511)/.11),sweep=clamp((t-.604)/.17);
      const stagger=clamp((t-.62)/.265),fade=1-stagger;
      const vx=right.x-left.x,vy=right.y-left.y;
      if(type==='spell'||type==='sting'||type==='coil'){
        const amount=type==='sting'&&!small?3:1;
        for(let j=0;j<amount;j++){
          const q=clamp(launch-j*.075),h=(type==='coil'?.13:.48)*left.r*(j===1?-1:1);
          const y=u=>left.y+(1-u)*vy-Math.sin(pi*u)*h;
          const x=u=>right.x-right.r*.42-(vx-right.r*.42)*u;
          group(0,0,1,0,()=>{
            c.globalAlpha*=Math.min(1,(t-.45)*12,fade*2);
            c.beginPath();
            for(let i=0;i<10;i++){
              const u=clamp(q-.26+i*.029);
              c.lineTo(x(u),y(u));
            }
            light(ink,1.4*scale);
            glow(x(q),y(q),left.r*(type==='spell'?.5:.275),ink,.96);
            if(type==='spell'&&!small)group(x(q),y(q),scale,t*6,()=>seal(q,ink,14));
          });
        }
      }
      if(!sweep)return;
      group(left.x+left.r*.17,left.y,scale,0,()=>{
        const u=ease(sweep);
        c.globalAlpha*=fade;
        if(type==='crush'||type==='rush'){
          group(0,39,1,0,()=>{
            c.save();c.scale(1,.24);ring(12+59*u,ink,2.25);c.restore();
            for(let i=0;i<(small?3:7);i++){
              const dx=(i%2?1:-1)*(15+i*8)*u,dy=-Math.sin(pi*sweep)*(15+i*4);
              group(dx,dy,1,i+sweep*4,()=>{
                c.beginPath();c.moveTo(-4,0);c.lineTo(1,-6);c.lineTo(4,2);c.lineTo(-2,4);
                c.fillStyle=i%2?'#e4ac72':'#b28156';c.fill();
              });
            }
          });
          if(type==='rush'){c.beginPath();c.moveTo(65,7);c.lineTo(65-u*111,-2);light(ink,2.4)}
        }else if(type==='wing'||type==='claw'||type==='pounce'){
          const n=small?2:type==='pounce'?3:2;
          for(let i=0;i<n;i++){
            const v=type==='claw'&&i===1?-1:1;
            group(0,(i-(n-1)*.5)*11,1,type==='wing'?-1.04:-.56*v,()=>{
              c.beginPath();c.moveTo(49,-13*v);c.quadraticCurveTo(38-34*u,12*v,49-96*u,-5*v);
              c.quadraticCurveTo(16,5*v,49,-13*v);c.fillStyle=ink;c.fill();light(ink,1.2);
            });
          }
        }else if(type==='coil'){
          for(const sign of [-1,1]){
            c.beginPath();c.moveTo(sign*20,-25);c.quadraticCurveTo(sign*14,-4,sign*8,-25+46*u);light(ink,2.4);
          }
        }else ring(10+u*33,ink,2);
        if(!small&&stagger>0&&stagger<1)burst(stagger,ink,6);
        glow(0,0,26,ink,.7*(1-sweep));
      });
    }
    function title(text,t,ink){
      if(t<=0||t>=.84)return;
      const x=(left.x+right.x)*.5,y=live?nameY:Math.max(41,left.y-left.r*.71);
      const font=nameSize;
      c.save();c.font='bold '+font+'px "Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';
      const r=Math.min(box.width*(art?.31:.23),c.measureText(text).width/2+17);
      c.globalAlpha=clamp(t*12)*clamp((.84-t)*4);
      c.translate(x,y+(live?0:5*(1-ease(clamp(t*5)))));
      const bg=c.createLinearGradient(-r,0,r,0);
      bg.addColorStop(0,'#08142a00');bg.addColorStop(.23,'#0b1d2de3');bg.addColorStop(.77,'#0b1d2de3');bg.addColorStop(1,'#08142a00');
      c.fillStyle=bg;c.fillRect(-r,-font*.74,r*2,font*1.5);
      c.strokeStyle='#10202a';c.lineWidth=2.6;c.strokeText(text,0,0,2*r-16);
      c.fillStyle=ink;c.fillText(text,0,0,2*r-16);c.restore();
    }
    function draw(t){
      if(preview!==undefined){at(center,t,p=>relic(p,preview));return}
      if(!left||!right){
        const color=loss?red:gold;
        at(center,t,p=>{seal(p,color,44+15*p);burst(p,color,22);if(drop)glow(0,0,70,gold,.68)});
        return;
      }
      if(ev.artsOnly){
        const next=ev.follow&&t>=.5,p=ev.follow?t*2-(next?1:0):t;
        elements.paint(c,next?ev.follow:art,p,left,right,small,particles);
        if(ev.follow)title(ev.legends[next?1:0],p,next?gold:aqua);
        return;
      }
      const sword=ev.boss&&equipped[0],guard=ev.incoming&&equipped[1],heal=ev.heal&&equipped[2];
      const retreat=(t-.593)/.407;
      contact(t);answer(t);
      if(!gpu&&ev.skill!=='普攻'&&!eco){
        const flight=clamp((t-.11)/.155),dx=right.x-left.x;
        if(flight>0&&flight<1)group(left.x,left.y,1,0,()=>{
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*flight*.45,-20,dx*flight,-12*Math.sin(flight*pi));light(color,1.6);
          glow(dx*flight,-12*Math.sin(flight*pi),16,color,.95);
        });
      }
      at(right,(t-.175)*1.23,p=>{
        group(0,0,art?.71:small?.78:.91,0,()=>{
          c.globalAlpha*=art?.64*(1-.82*p):.89;skillArt(p);
        });
        if(defeated&&p>.46)burst((p-.46)/.54,ev.boss?gold:aqua,19,true);
        if(sword&&!small)ring(62*ease(p),gold,3);
        if(ev.blocked)shield(p,aqua,ev.shatter);
        if(ev.stun&&ev.school===3)ice(p,false);
        if(ev.burning)for(let i=-1;i<=1;i++){
          const u=(p*1.35+i*.22+1)%1;
          group(i*27,38-u*55,1-u*.6,.2*Math.sin(6*p),()=>{
            c.beginPath();c.moveTo(-6,7);c.bezierCurveTo(-18,-2,2,-15,0,-27);c.quadraticCurveTo(20,-3,6,7);c.fillStyle='#ff652dba';c.fill();light(gold,.8);
          });
        }
        if(ev.critical){ring(ease(p)*67,gold,3);burst(p,gold,20)}
      });
      if(ev.guard)at(left,(t-.54)/.4,p=>shield(p,aqua,false));
      if(ev.reflected){
        at(left,retreat,p=>ring(77*ease(p),gold,2));
        at(right,(t-.68)/.32,p=>burst(p,aqua,9));
      }
      if(gear>=0){
        const hue=['#e1efe7','#56f5b2','#59dfff','#d7a0ff','#ffd273','#ff916c'][gear];
        group(right.x,right.y,1,0,()=>{
          const h=right.r*1.35,w=gear>=4?18:9;
          c.globalAlpha*=Math.sin(t*pi);
          const g=c.createLinearGradient(0,-h,0,h);
          g.addColorStop(0,hue+'00');g.addColorStop(1,hue);
          c.fillStyle=g;c.fillRect(-w,-h,w*2,h*2);glow(0,h*.4,36,hue,.92);
        });
      }
      // Keep the face and damage legible when all four relics are worn.
      const absorb=defeated&&equipped[3],mend=ev.heal>1;
      const early=mend&&(absorb||guard||ev.counter||ev.stun||ev.reflected)?t*2.3:t;
      if(ev.revived||ev.rescued)at(left,(t-.56)/.44,p=>{
        const hue=ev.revived?gold:jade;
        seal(p,hue,23+ease(p)*42);glow(0,-24*p,45,hue,.72);burst(p,hue,10,true);
      });
      if(mend)at(left,early,p=>heal?relic(p,2):burst(p,jade,12,true));
      if(absorb)at(left,mend?(t-.38)/.62:t,p=>relic(p,3));
      if(ev.counter&&window.YunMotion.canReturn(cue))at(left,retreat*1.33,p=>{
        if(/毒|瘴|蛛丝|烬羽|锁脉|灼脉/.test(ev.counter))burst(p,jade,23,true);
        else if(/寒|霜|冰/.test(ev.counter)){seal(-p,aqua,47);burst(p,aqua,18)}
        else if(/噬|蚀魂|玄甲|鲸吞|迷心|汲取|百鬼|夺魄|饮血|缚魂/.test(ev.counter)){
          seal(-p,purple,62-29*p);burst(1-p,purple,24);
        }else if(/雷|电|狱|凰焰|焚爪|涅槃|逆鳞/.test(ev.counter))lightning(p,red);
        else slash(p,red,true);
      });
      if(guard)at(left,ev.counter?(t-.62)/.38:(t-.39)/.61,p=>relic(p,1));
      if(drop)at(right,retreat,p=>{seal(p,gold,63);burst(p,gold,31)});
      if(art)elements.paint(c,art,t,left,right,small,particles);
      if(mechanic)mechanic(t,left,right);
      if(ev.previewing)return;
      if(ev.revived||ev.rescued)caption(left,(t-.56)/.44,ev.revived?'神凰涅槃':ev.friendAid?'故友护法':'同心护法',ev.revived?gold:jade,-.24);
      const num=v=>v>=10000?+(v/10000).toFixed(1)+'万':v;
      const skill=ev.skill==='普攻'?(sword?'诛邪':!fast&&ev.combo?.split('·')[0]):ev.skill;
      const tag=art&&elements.label(art);
      const name=tag&&ev.skill==='普攻'?tag:tag&&skill?skill+' · '+tag:skill;
      if(name)title(name,t,tag||sword||ev.school===4?'#ffe0a8':'#c2fff1');
      caption(right,(t-.224)/.776,ev.blocked&&!ev.damage?'护盾 '+num(ev.blocked):(ev.critical?'暴击 ':'')+'−'+num(ev.damage),ev.critical?'#ffe173':'#fff7cf',-.43,ev.critical);
      if(ev.incoming&&!(fast&&mend))caption(left,retreat,(guard?'御虚 ':'')+'−'+num(ev.incoming),'#ffb69b',.48);
      if(mend&&fast)caption(left,t,'+'+num(ev.heal)+(ev.incoming?'  −'+num(ev.incoming):''),jade,.45);
      if(mend&&!fast)caption(left,early,(heal?'归元 ':'')+'+'+num(ev.heal),'#aeffbf',-.23);
      if(ev.counter||ev.stun||ev.reflected)caption(left,retreat,ev.stun?'定身':ev.reflected?'反震':ev.counter,'#ffbc88',-.36);
      if(absorb)caption(left,mend?(t-.38)/.62:t,'纳灵','#efdcff',-.23);
    }
    let last=-Infinity;
    function animate(now){
      if(!canvas.isConnected||layers.get(host)!==layer)return;
      const t=clamp((now-start)/duration);
      if(t>=1||document.hidden||reduced.matches||(mob!=null&&Number(host.dataset.mob)!==mob)){canvas.remove();return}
      if(now-last>=1000/fps-1){
        last=now;c.clearRect(0,0,box.width,box.height);
        // The hit stop is entirely visual.
        draw(window.YunScenery?.beat(t,ev?.critical,fast)??t);
      }requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
  window.YunFX={play,worldSpell};
})();
