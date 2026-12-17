/* 五行合参 · One deterministic drawing pass for the solo, party and practice stages.
   Each glyph is drawn in a 100-unit actor space. The owning scene supplies its clock. */
(function(root){
'use strict';
const pi=Math.PI,tau=pi*2,{sin,cos}=Math;
const sat=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-x)**3;
const metal='#ffda81',wood='#75ffb2',earth='#e9a563',water='#62eaff',fire='#ff7746';
const pearl='#fff9d8',ice='#aff6ff',violet='#b69cff',mint='#e1ffb2',rose='#ff6c68';
const hues=[metal,wood,earth,water,fire];
const visible=fx=>!!(fx&&(fx.link||fx.chain||fx.pulse!=null));
const label=fx=>fx?.chain==='echo'?'剑影追击':root.Yun.duos[fx?.chain]?.[0]||fx?.link?.name||'';
function paint(g,fx,t,hero,foe,small=false,particles=1){
  if(!visible(fx)||t<=0||t>=1)return;
  const {link,chain,pulse}=fx;
  g.save();
  g.lineCap=g.lineJoin='round';
  function place(x,y,scale,angle,alpha,draw){
    if(alpha<=.012||scale<=.001)return;
    g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(scale,scale);
    g.globalAlpha*=sat(alpha);draw();g.restore();
  }
  function stage(a,p,size,draw){
    if(p<=0||p>=1)return;
    place(a.x,a.y,size*a.r/50,0,sat(p*8)*sat((1-p)*3.6),()=>draw(p,out(p)));
  }
  function stroke(col,w=1,fill){
    if(fill){g.fillStyle=fill;g.fill()}
    g.lineWidth=w+2.6;g.strokeStyle=col+'46';g.stroke();
    g.lineWidth=w;g.strokeStyle=col;g.stroke();
  }
  function path(col,w,points,fill){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
    if(fill)g.closePath();
    stroke(col,w,fill);
  }
  function arc(r,a,b,col,w){g.beginPath();g.arc(0,0,r,a,b);stroke(col,w)}
  function pool(x,y,r,col,alpha){
    if(small||r<1)return;
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,pearl);light.addColorStop(.24,col+'cd');light.addColorStop(1,col+'00');
    g.save();g.globalAlpha*=alpha;g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
  }
  function gem(x,y,r,col,angle=0){
    place(x,y,r,angle,1,()=>{
      g.beginPath();g.moveTo(0,-1);g.lineTo(.19,-.18);g.lineTo(.72,0);g.lineTo(.19,.18);
      g.lineTo(0,1);g.lineTo(-.19,.18);g.lineTo(-.72,0);g.lineTo(-.19,-.18);g.closePath();
      g.fillStyle=col;g.fill();g.fillStyle=pearl;g.fillRect(-.115,-.26,.23,.52);
    });
  }
  function sparks(p,col,r=66,n=13){
    if(p<=0||p>=1)return;
    const count=Math.ceil(n*particles*(small?.42:1));
    for(let i=0;i<count;i++){
      const a=2.4*i+.27*p,d=out(p)*r*(.55+.45*(i*13%17)/16);
      gem(cos(a)*d,sin(a)*d*.8+17*p*p,(1-p)*(5+i%6),i%3?col:pearl,a+pi/2);
    }
  }
  // A jade spine, tapered double edge, swept guard and a ring pommel.
  // Anchor at the point so the tip can follow a curved flight path.
  function sword(x,y,angle,scale,col=metal,alpha=1){
    place(x,y,scale,angle,alpha,()=>{
      path(col,1.5,[0,0,-14,-4,-63,-5,-69,0,-63,5,-14,4],pearl);
      path(col,1,[-4,0,-64,0,-61,4,-16,3],col);
      path(col,1.1,[-63,-2,-81,-2,-83,0,-81,2,-63,2],'#1a454f');
      path(pearl,1.2,[-59,-13,-63,-5,-59,0,-63,5,-59,13,-70,5,-68,0,-70,-5],metal);
      gem(-65,0,6,water);
      arcAt(-83,0,3,metal);gem(-87,0,3.5,pearl);
    });
  }
  function arcAt(x,y,r,col){
    g.beginPath();g.arc(x,y,r,0,tau);stroke(col,1.4);
  }
  function leaf(x,y,a,k,col=wood){
    place(x,y,k,a,1,()=>{
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-13,-13,3,-28);
      g.quadraticCurveTo(13,-8,0,0);stroke(col,1.35,col+'9c');
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-2,-10,2,-22);stroke(mint,.9);
    });
  }
  function flame(x,y,a,k,p,col=fire){
    place(x,y,k,a,1,()=>{
      const dx=sin(9*p+x)*7;
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-26,-8,-2,-28,dx-6,-46);
      g.bezierCurveTo(19+dx,-25,4,-18,14,-24);g.quadraticCurveTo(17,-3,0,0);
      stroke(col,1.6,col+'af');
      g.beginPath();g.moveTo(0,-2);g.quadraticCurveTo(-9,-7,dx*.38,-26);
      g.quadraticCurveTo(13,-5,0,-2);stroke(metal,1.2,'#ffeb87ed');
    });
  }
  function stone(x,y,a,k,col=earth){
    place(x,y,k,a,1,()=>{
      path(col,1.5,[-17,0,-14,-26,-3,-44,9,-34,16,-10,15,0],'#764130b5');
      path(metal,1.2,[-17,0,-14,-26,-3,-44,0,-16,-8,0],col+'b9');
      path(pearl,1,[-14,-26,-3,-44,9,-34,1,-29,-3,-33]);
    });
  }
  function peaks(p,broken=0){
    for(let j=-1;j<=1;j++)stone(j*(25+18*broken),39+broken*(j?10:-8),j*(.17+broken*.72),
      (j?.91:1.44)*out(p));
  }
  function wave(p,col=water){
    for(let j=0;j<3;j++)place(0,4+11*j,1-j*.12,0,1-j*.18,()=>{
      const a=9*sin(7*p+j);
      g.beginPath();g.moveTo(-52,12);g.bezierCurveTo(-20,18,4+a,-42,33+a,-12);
      g.bezierCurveTo(5+a,-22,21,18,52,8);g.quadraticCurveTo(11,26,-52,12);
      stroke(col,1.45,'#3094d999');
      g.beginPath();g.moveTo(-20,4);g.quadraticCurveTo(11+a,-24,23+a,-15);stroke(ice,1.2);
    });
  }
  function frost(p,breaks){
    for(let i=0;i<6;i++)place(0,0,1,i*pi/3+p*.4,1,()=>{
      const r=breaks?out(p)*42:0;
      path(ice,1.2,[0,-8-r,-6,-32-r,0,-56-r,6,-32-r],water+'85');
      path(pearl,1.4,[0,-18-r,0,-53-r]);
      path(ice,1.5,[-11,-42-r,0,-31-r,11,-42-r]);
    });
  }
  function bolt(p,x,y,h,col){
    const flicker=Math.floor(p*6)*3.7;
    for(const j of [-1,1]){
      const u=j*(6+sin(flicker+j)*5);
      const form=[x,y,x+u,y+h*.29,x-3*j,y+h*.35,x+u*1.5,y+h*.66,x+2*j,y+h*.63,x+j*21,y+h];
      path(col,3.8,form);path(pearl,1.4,form);
    }
  }
  function vines(p,roots){
    const q=out(p);
    for(const j of [-1,1])place(0,0,1,0,1,()=>{
      g.scale(j,1);g.beginPath();g.moveTo(0,46);
      g.bezierCurveTo(60,38,52,8,38+8*sin(5*p),46-88*q);stroke(wood,2.7);
      for(let i=0;i<4;i++){
        const a=(i+1)*q;
        leaf(43*sin(a*.57),41-19*a,i%2?.84:-.83,.69*q,i%2?mint:wood);
        if(roots)path(earth,2,[i*7,39,i*13,48,i*18,46+(i%2)*8]);
      }
    });
  }
  function orbit(p,col,to,r=49){
    for(let i=0;i<2;i++){
      const a=i*pi+2.8*p,hue=i?to:col;
      arc(r,a-2.72,a,hue,2);
      gem(r*cos(a),r*sin(a),6,hue,a+.7);
    }
  }
  // Same-school specialities surround the caster. A spent seal sends its
  // corresponding weapon, roots, lightning, ice or petals into the enemy.
  function family(i,p,q,burst){
    const col=hues[i];
    if(!burst)orbit(p,col,pearl,43+q*8);
    switch(i){
      case 0:
        for(let j=-1;j<=1;j++){
          if(burst)sword(j*29,54*q-8,pi*.5-j*.24,.82);
          else sword(j*(30+12*q),-30-21*q+12*Math.abs(j),-pi*.5+j*.4,j?.76:1);
        }
        break;
      case 1:
        vines(p,false);
        if(burst)for(let j=-2;j<=2;j++)leaf(j*19,35-28*q+.85*Math.abs(j)*15,j*.25,1.55*q);
        break;
      case 2:
        if(burst){bolt(p,-25,-72,110,violet);bolt(p,25,-74,109,metal)}
        else{
          peaks(p);
          path(metal,2,[0,-55,-23,-16,-3,-19,-14,11,21,-32,4,-30,9,-55],violet+'dd');
        }
        break;
      case 3:frost(p,burst);break;
      case 4:
        for(let j=0;j<7;j++)place(0,0,1,j*tau/7-p*.65,1,
          ()=>flame(0,burst?-32*q:-14,0,.54+.47*q,p));
        break;
    }
    if(burst)sparks(p,col,79);
  }
  // Reproduce the direction of the relation even when the slots are reversed.
  function grow(p,q){
    const a=hues[link.from],b=hues[link.to];
    orbit(p,a,b,35+q*15);
    switch(link.from){
      case 0: // 金生水
        sword(0,20-55*(1-q),pi/2,.78,metal,1-p*.75);
        wave(p);
        for(let j=-2;j<=2;j++)gem(j*21,15-(1-Math.abs(j)*.16)*42*sin(pi*p),6,water);
        break;
      case 3: // 水生木
        for(let j=-2;j<=2;j++)gem(j*20,-54+76*((p+j*.13+1)%1),7,water);
        for(let j=-2;j<=2;j++)leaf(j*6,34,j*q*.58,(j?1.48:2)*q);
        break;
      case 1: // 木生火
        for(let j=-2;j<=2;j++)leaf(j*8,43,j*.54,1.22*q);
        for(let j=-1;j<=1;j++)flame(j*19,8+7*Math.abs(j),j*.24,(j?.88:1.26)*q,p);
        break;
      case 4: // 火生土
        for(let j=-2;j<=2;j++)flame(j*18,13+8*Math.abs(j),j*.22,1.24-p*.64,p);
        peaks(p);
        break;
      case 2: // 土生金
        for(let j=-1;j<=1;j++)sword(j*27,29-76*q+12*Math.abs(j),-pi/2+j*.25,.75);
        for(let j=-2;j<=2;j++)stone(j*19,42,j*.17,.65);
        break;
    }
  }
  // Cut, split, dam, quench and smelt. The first element breaks the second.
  function counter(p,q){
    const col=hues[link.from];
    const u=out(sat((p-.22)*1.65));
    switch(link.from){
      case 0:
        for(let j=-2;j<=2;j++)leaf(j*(12+10*u),31-67*u+12*sin(j*4),j*.61+p*4,1.15);
        place(0,0,1,-.68,1,()=>{
          path(metal,2,[-75,0,5,-6,77,0,-2,3],pearl);
          sword(128*q-58,0,0,.92);
        });
        break;
      case 1:
        peaks(1,u);vines(p,true);
        path(mint,2,[0,-35,6,-19,-3,-8,8,1,-1,34]);
        break;
      case 2:
        wave(p);for(let j=-2;j<=2;j++)stone(j*19,32-88*(1-q),0,(1.71-Math.abs(j)*.31));
        break;
      case 3:
        flame(0,23,0,1.45*(1-u),p);
        for(const j of [-1,1])place(j*55*(1-q),-3,.97,j*(.72-.7*q),1,()=>wave(p));
        for(let j=-2;j<=2;j++)gem(j*20*u,9-59*u+12*sin(j*2),8,ice);
        break;
      case 4:
        for(const j of [-1,1])sword(j*(22+u*31),-27+u*49,-pi/2+j*(.17+u),.81,metal,1-u*.7);
        for(let j=-2;j<=2;j++)flame(j*18,33,j*.27,(1.69-Math.abs(j)*.46)*q,p);
        break;
    }
    sparks(sat((p-.2)*1.25),col);
  }
  function charge(p,q){
    const a=1.5+3*q;
    for(const sign of [-1,1])place(-24,0,1,0,1,()=>{
      g.scale(1,.38);
      arc(32,sign*a,sign*a+2.7,sign>0?water:metal,2.5);
      gem(32*cos(sign*a),32*sin(sign*a),7,pearl);
    });
    pool(-24,-12,36,water,.56);
    sword(-21,-16-43*q,-pi/2+.08,.8+q*.31,ice);
    gem(-21,-16-43*q,10,pearl);
  }
  function chase(p){
    const q=sat((p-.04)*2.05),r=hero.r/50,dx=foe.x-hero.x,dy=foe.y-hero.y;
    const x=u=>hero.x-.37*hero.r+u*(dx+.61*hero.r);
    const y=u=>hero.y-hero.r+u*(dy+1.1*hero.r)-.26*hero.r*sin(u*pi);
    place(0,0,1,0,sat(p*10)*sat((.78-p)*4),()=>{
      for(let j=0;j<(small?1:3);j++){
        g.beginPath();
        for(let k=0;k<=12;k++){
          const v=sat(q-(12-k)*.044);
          g.lineTo(x(v),y(v)+j*r*6);
        }
        stroke(j===1?metal:water,r*(j?1.3:3.1));
      }
      // Swing the upright blade out of its seal, then follow the tangent.
      const turn=sat(q*2.45),angle=Math.atan2(dy+hero.r*(1.1-.26*pi*cos(pi*q)),dx+.61*hero.r);
      sword(x(q),y(q),angle*turn-(1-turn)*1.49,r*(.85+.17*q),water);
      pool(x(q),y(q),22*r,metal,.95);
    });
    stage(foe,(p-.38)/.62,1,(v,u)=>{
      place(0,0,1,.58,1,()=>{
        g.scale(.3,1);arcAt(0,0,17+u*49,ice);
        path(pearl,2,[-17,0,0,-77*u,14,0,0,77*u],metal+'af');
      });
      sparks(v,metal,76,18);
    });
  }
  function armor(p,q,hot){
    for(let j=0;j<6;j++)place(0,0,1,j*pi/3,1,()=>{
      const r=54+(1-q)*23;
      path(metal,1.7,[-23,-r+7,0,-r,23,-r+7,16,-r+24,0,-r+31,-16,-r+24],hot?'#c44026bf':'#76542bb0');
      if(hot)flame(0,-r+12,.16,.57,p);else gem(0,-r+15,6,pearl);
    });
  }
  function steam(p,q){
    if(!fx.hot){
      g.scale(.78,1);
      orbit(p,fire,water,53);
      for(let j=0;j<3;j++){
        g.beginPath();g.ellipse(0,29-j*21,56-6*j,10,-.17,0,tau);stroke(j===0?fire:ice,1.7);
      }
    }else wave(p,fire);
    for(let j=-2;j<=2;j++){
      const v=(p+.4+sin(j*2)*.24)%1;
      place(j*18,30-62*v,.55+.8*v,.18*sin(6*p+j),sin(pi*v),()=>{
        g.beginPath();g.moveTo(0,6);g.bezierCurveTo(-27,-12,26,-27,-3,-40);
        stroke(ice,3.7);g.quadraticCurveTo(-18,-21,0,6);g.fillStyle='#defbff94';g.fill();
      });
    }
    if(fx.hot)sparks(p,fire,77);
  }
  function combo(p,q){
    switch(chain){
      case '01': // 截脉
        for(const j of [-1,1])place(0,0,q,j*.74,1,()=>{
          path(wood,1.5,[-73,0,-5,-6,72,0,3,4],pearl);
          sword(94*q-52,0,0,.88,metal);
          for(let k=-1;k<=1;k+=2)leaf(k*52,5,k+p*4,.68);
        });
        sparks(p,mint);break;
      case '02': // 藏锋
        armor(p,q,false);
        for(const j of [-1,1])sword(j*32,-41+17*(1-q),-pi/2+j*.69,1.08);
        break;
      case '03':charge(p,q);break;
      case '04': // 熔甲
        for(let j=0;j<6;j++)place(0,0,1,j*pi/3+p*.38,1,()=>{
          const r=38+33*q;
          path(earth,1.5,[-17,-r,5,-r+7,23,-r,11,-r+27,-7,-r+21],metal+'ac');
          flame(0,-r+23,pi,.65,p);
        });
        path(fire,3,[9,-59,-12,-11,12,-17,-16,49]);sparks(p,fire);
        break;
      case '12': // 盘根
        for(let j=-2;j<=2;j++)stone(j*18,44,j*.2,.67*q);
        vines(p,true);
        g.beginPath();g.moveTo(0,-42);g.lineTo(30,-29);g.quadraticCurveTo(32,13,0,32);
        g.quadraticCurveTo(-32,13,-30,-29);g.closePath();stroke(mint,2,wood+'2e');
        break;
      case '13': // 回春
        for(let j=-3;j<=3;j++)leaf(j*3,37,j*.44,1.54*q,j%2?water:wood);
        for(let i=-1;i<=1;i++)place(i*34,1-42*p+13*Math.abs(i),i?.65:1,0,1,()=>{
          path(mint,1.2,[-4,-13,4,-13,4,-4,13,-4,13,4,4,4,4,13,-4,13,-4,4,-13,4,-13,-4,-4,-4],wood);
        });
        break;
      case '14': // 燃尽
        for(let i=0;i<8;i++)place(0,0,1,tau*i/8+.92*p,1,()=>{
          leaf(0,-19,0,1.15*(1-p),wood);
          flame(0,-19,.47,q*(i%2?.75:1.12),p);
        });
        pool(0,0,45,fire,.77);sparks(p,metal);break;
      case '23': // 感电
        wave(p);bolt(p,0,-84,114,violet);
        for(const j of [-1,1])path(ice,2,[0,23,24*j,9,19*j,-13,45*j,-8,52*j,-32]);
        pool(0,10,42,water,.84);break;
      case '24':armor(p,q,true);break; // 焰铠
      case '34':steam(p,q);break;
    }
  }
  // Lead with the two-slot resonance. Leave the later part of the turn to
  // reactions and damage numbers. Shift the accent when both cues coincide.
  if(link){
    const overlap=chain||pulse!=null;
    const placeAt=link.kind==='counter'?foe:hero;
    stage(placeAt,t/(overlap?.55:.84),overlap?.78:.94,(p,q)=>{
      pool(0,4,63,hues[link.to],.26);
      if(link.kind==='same')family(link.from,p,q,false);
      else if(link.kind==='grow')grow(p,q);
      else counter(p,q);
    });
  }
  if(pulse!=null&&!(small&&chain)){
    stage(foe,(t-.22)/.59,chain?.69:.89,(p,q)=>family(pulse,p,q,true));
  }
  if(chain==='echo')chase(t);
  else if(chain){
    const self=chain==='02'||chain==='03'||chain==='12'||chain==='13'||chain==='24'||chain==='34'&&!fx.hot;
    stage(self?hero:foe,(t-(link?.285:.14))/(link?.69:.79),.98,combo);
  }
  g.restore();
}
root.YunElements={paint,visible,label};
})(window);
