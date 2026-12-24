/* 云岫问仙 · 九境奇观及养成反馈。演出不派发奖励，也不修改角色。 */
(function(root){
'use strict';
const {circle,seal,halo,bolt,adept,spiritImage,line,leaf,temple}=root.YunScenery;
const {sin,cos,PI}=Math,tau=PI*2,clip=v=>Math.max(0,Math.min(v,1));
const names=['筑基 · 灵气筑台','金丹 · 三花聚顶','元婴 · 碎丹成婴','化神 · 元神出窍','炼虚 · 虚空开隙','合体 · 神形归一','大乘 · 万象朝宗','渡劫 · 九霄劫雷','圆满 · 仙门开启'];
const palette=['#78ffdf','#ffcc56','#ffaea7','#b8d2ff','#c8a2ff','#ffeba8','#ffd98b','#b6a5ff','#ffe4a5'];
const benefits=['赤谷炼心 · 灵宠可升至 8 级','幽冥照胆 · 第四门功法开放境界条件','云阙试锋 · 法宝上限四阶','雷池悟法 · 法宝可祭炼至五阶','大荒镇岳 · 强化上限 +7','星海听潮 · 第五门功法开放境界条件','青丘破妄 · 灵宠可升至 27 级','天门问道 · 心法上限九重','九境圆满 · 装备强化上限 +12'];
function paint(g,w,h,p,k,female,slot){
  const size=Math.min(w,h*1.15),r=size*.215,x=w*.5,y=h*.52,t=p*4.3;
  const hue=palette[k],open=clip((p-.18)*2.15),impact=Math.exp(-(((p-.58)*10)**2));
  const dark=g.createLinearGradient(0,0,0,h);
  dark.addColorStop(0,k===7?'#241f42':'#081c26');dark.addColorStop(1,'#143945');g.fillStyle=dark;g.fillRect(0,0,w,h);
  halo(g,x,y,size*.56,hue,.16+.23*open);
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,h);
    for(let q=0;q<=120;q++){
      const a=q/120;
      g.lineTo(a*w,h*(.53+j*.126-.27*cos(a*tau)*.62+.04*sin(q*.38+t*.074+j)+.016*sin(q*2.76)));
    }
    g.lineTo(w,h);g.fillStyle=['#17485969','#122d3ba1','#102737','#0c2128'][j];g.fill();
  }
  if(k===8||k===6)for(const f of [-1,1])temple(g,x+f*r*1.65,h*.66,size/395,'#152a33');
  for(let i=0;i<75;i++){
    const a=t*1.55+tau*i*.618,v=(i*.155+t*.51)%1,d=r*(.05+2.5*(p<.55?1-v:v));
    const xx=x+cos(a)*d,yy=y+sin(a)*d*.87;
    halo(g,xx,yy,1.8+i%5,hue,.75*sin(PI*v));
    if(i%4===0)line(g,xx,yy,xx+cos(a)*9,yy+sin(a)*9,hue+'99');
  }
  g.save();g.globalAlpha=.66*clip(p*8);
  seal(g,x,y,r*(1.07+.25*open),-t,hue,1,3);
  seal(g,x,y+r*.93,r*1.27,t*3,hue,.24,4);g.restore();
  if(k===0){
    for(let j=0;j<3;j++)seal(g,x,y+r*(.48-.29*j*open),r*(1.03-j*.19),t*(j%2?-3:3),hue,.24,1);
    halo(g,x,y,r*.59,hue,.58);
  }
  if(k===1||k===2&&p<.55){
    const radius=r*(.13+.26*open);
    const gold=g.createRadialGradient(x-radius*.39,y-radius*.43,0,x,y,radius);
    gold.addColorStop(0,'#fffcec');gold.addColorStop(.47,'#ffdd78');gold.addColorStop(.9,'#aa531c');gold.addColorStop(1,'#ffe9a0');
    halo(g,x,y,r*.94,hue,.88);circle(g,x,y,radius,gold,0,true);
    for(let j=0;j<3;j++){
      g.save();g.translate(x,y);g.rotate(t*1.29+tau*j/3);g.scale(1,.36);
      circle(g,0,0,r*(.82+.35*(1-open)),hue,1.5);g.restore();
    }
  }
  if(k===2&&p>=.55){
    for(let i=0;i<12;i++){
      const a=i*tau/12,d=r*(.42+1.49*(p-.55));
      leaf(g,x+d*cos(a),y+d*sin(a),r*.09,a+t,'#ffe296');
    }
    halo(g,x,y,r*.78,hue,.21);adept(g,x,y-28*(p-.55),r,t,female,false,slot);
  }
  if(k===3||k===5){
    const d=k===3?open:1-open;
    adept(g,x+r*.26*d,y-r*.55*d,r*(1.53+.64*d),t,female,true,slot);
    adept(g,x,y+r*.2,r*1.36,t,female,false,slot);
    if(k===5)seal(g,x,y,r*(1.82-.91*open),t*5,hue,.89,3);
  }
  if(k===4){
    for(let j=-1;j<=1;j+=2){
      g.save();g.translate(x,y);g.rotate(.36);
      g.beginPath();g.moveTo(0,-r*1.47);g.bezierCurveTo(j*r*open,-r*.49,j*r*.34*open,r*.82,0,r*1.47);g.fillStyle='#0b0628';g.fill();g.strokeStyle=hue;g.lineWidth=3;g.stroke();g.restore();
    }
    for(let j=0;j<13;j++)halo(g,x+r*.21*sin(j*5+t),y+r*cos(j+t),5,hue);
  }
  if(k===6){
    for(let j=0;j<20;j++){
      const a=t*.41+tau*j/20;
      leaf(g,x+cos(a)*r*open*.8,y+sin(a)*r*open*.8,r*.36,a,j%2?'#ffe3a1cc':'#f0a960b0');
    }
    halo(g,x,y,r*.84,hue,.85);adept(g,x,y,r*1.12,t,female,false,slot);
  }
  if(k===7){
    for(let j=0;j<7;j++)halo(g,w*j/6,h*.09,r*.83,'#a596c3',.29);
    if(p>.13&&p<.88)for(let j=-1;j<=1;j++){
      g.save();g.globalAlpha=.56+.39*sin(t*9+j);
      bolt(g,x+r*j*.65,0,y+r*.68,r*.46,hue,j*16+Math.floor(t*6));g.restore();
    }
    adept(g,x,y+r*.27,r*1.39,t,female,false,slot);
  }
  if(k===8){
    g.save();g.translate(x,y);g.scale(r/70,r/70);
    for(const f of [-1,1]){
      g.save();g.scale(f,1);
      g.fillStyle='#124354';g.fillRect(41,-76,12,156);
      for(const x0 of [40,47,53])line(g,x0,-78,x0,81,hue,1.5);
      g.fillStyle='#223743';g.fillRect(open*40,-68,40*(1-open),146);
      line(g,open*40,-68,open*40,78,hue,2);
      for(let j=0;j<2;j++){
        g.beginPath();g.moveTo(0,-85-13*j);g.quadraticCurveTo(54,-62-13*j,78,-82-13*j);g.lineTo(61,-69-13*j);g.lineTo(0,-70-13*j);g.closePath();
        g.fillStyle='#c69755';g.fill();g.strokeStyle=hue;g.stroke();
      }g.restore();
    }
    g.fillStyle='#fff3be';g.globalAlpha=open*.91;g.fillRect(-39*open,-68,78*open,146);
    for(let j=0;j<6;j++)line(g,-61-7*j,80+5*j,61+7*j,80+5*j,hue,3);
    g.restore();halo(g,x,y,r*1.29,hue,open*.83);
  }
  halo(g,x,y,r*1.67,hue,.64*impact);
  if(p>.54){g.save();g.globalAlpha=clip((1-p)*2);circle(g,x,y,r*(p-.54)*4.5,hue,2);g.restore()}
}
function create({read,sound,icon,pet}){
  const stage=document.getElementById('rite');
  let run=0,showing=-1,finished=0;
  const seen=new Set();
  function end(){
    run++;if(stage.open)stage.close();stage.innerHTML='';showing=-1;
  }
  stage.addEventListener('cancel',e=>{e.preventDefault();end()});
  stage.addEventListener('click',e=>{if(e.target.closest('button')||e.target===stage)end()});
  function rite(k,summary='',replay=false,fromReport=false,ally=null){
    if(!names[k])return false;
    const {state,settings:o,reduced}=read();
    const slot=ally?.slot,key=ally?'ally/'+slot+'/'+k:k;
    const skip=!replay&&(o.skip&&seen.has(key)||reduced);
    // Let the ordinary non-modal card handle reduced motion and repeats.
    // A companion must never interrupt a hero ceremony or mark it as seen.
    if(ally&&(stage.open||document.hidden||skip))return false;
    const female=ally?ally.female:state.sex==='female',withSpirit=[2,3,5,6,7].includes(k);
    if(withSpirit)spiritImage(female,slot);
    seen.add(key);
    end();const token=run;showing=k;
    const title=ally?'仙盟 · 大境突破':replay?'九境观想 · 演示':k===8?'渡劫圆满':'破境成功';
    const reward=ally?`<div class="riteAlly">${ally.portrait}<div><strong>${ally.name}</strong>${ally.extra?`<small>${ally.extra}</small>`:''}<b>${summary}</b></div></div>`:
      `<div class="riteReward"><b>${summary||benefits[k]}</b>${summary?'<small>'+benefits[k]+'</small>':''}</div>`;
    stage.innerHTML=`<div class="riteFrame" style="--tint:${palette[k]}"><canvas aria-hidden="true"></canvas>
      <div class="riteTitle"><small>${title}</small><strong>${names[k]}</strong></div>
      ${reward}
      <button>${skip||reduced?'知道了':'跳过演出'}</button></div>`;
    stage.showModal();sound.duck(skip?1.6:4.3);
    if(fromReport)sound.offline('seal');else sound.hit('seal','ding',.77);
    const canvas=stage.querySelector('canvas'),w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(root.devicePixelRatio||1,o.dpr||1);
    canvas.width=w*scale;canvas.height=h*scale;
    const g=canvas.getContext('2d'),start=performance.now();
    if(!g){end();return false}
    g.scale(scale,scale);let last=-1000,peak=false;
    // Static replays draw only once. If the sprite was still decoding,
    // paint that same pose when it arrives, never restart the ceremony.
    function finishPose(){
      if(token!==run||!stage.open)return;
      if(spiritImage(female,slot))paint(g,w,h,.88,k,female,slot);
      else setTimeout(finishPose,100);
    }
    function draw(now){
      if(token!==run)return;
      const p=clip((now-start)/4200);
      if(now-last>=1000/(o.eco?15:o.fps)-1){
        paint(g,w,h,skip||reduced?.88:p,k,female,slot);last=now;
      }
      if(!peak&&p>.53){peak=true;sound.hit(k===7?'bolt':'wind','ui',.45)}
      if(skip||reduced||p>=1){setTimeout(()=>{if(token===run)end()},skip||reduced?1900:510);return}
      requestAnimationFrame(draw);
    }
    draw(start);
    if((skip||reduced)&&withSpirit&&!spiritImage(female,slot))setTimeout(finishPose,100);
    return true;
  }

  // Only one non-blocking flourish at a time. The original log and rewards
  // stay authoritative, including when the player disables all motion.
  function notice(kind,label,picture='',extra='',big=false){
    const {settings:o,reduced}=read();
    if(reduced||document.hidden||stage.open||!label)return;
    const host=document.getElementById('popup');
    if(host.open&&!['offline','hatch'].includes(read().modal)&&!big)return;
    const layer=host.open?host:document.getElementById('app');
    let card=document.getElementById('rewardBloom');
    if(!card){card=document.createElement('div');card.id='rewardBloom';card.setAttribute('aria-hidden','true')}
    layer.append(card);const id=++finished;
    card.className='rewardBloom '+kind+(big?' big':'');
    card.innerHTML=`<span class="relicLight"><i></i><i></i><i></i>${picture}</span><strong></strong><small></small>`;
    card.querySelector('strong').textContent=label;card.querySelector('small').textContent=extra;
    const repeat=o.skip&&seen.has(kind),brief=o.eco||repeat;
    const ms=big&&!brief?2100:1060;seen.add(kind);
    if(brief)card.classList.add('brief');
    if(!brief&&kind==='divineDrop'){
      for(let i=0;i<4;i++){
        const mote=document.createElement('b');mote.className='mythMote';
        mote.style.setProperty('--turn',(45+i*90)+'deg');card.querySelector('.relicLight').append(mote);
      }
    }
    card.style.setProperty('--life',ms+'ms');
    if(!brief&&o.quality)for(let j=0;j<Math.ceil((big?20:10)*o.particles);j++){
      const bit=document.createElement('em');card.append(bit);
      bit.style.setProperty('--i',j);bit.style.setProperty('--a',j*137+'deg');
    }
    setTimeout(()=>{if(id===finished)card.remove()},ms);
  }
  // Only the foreground action owns the pending accent. Keep delayed sounds
  // out of the Web Audio scheduler until the screen and preferences are current.
  let accent=0,gesture=0;
  function cancelCue(){
    gesture++;if(accent)clearTimeout(accent);accent=0;
    sound.stopTraining?.();
  }
  function cultivate({cue,second,delay=.16,volume=.68,title,extra,icon:pic,bloom=false,kind='hammer',rare=false}){
    cancelCue();
    const token=gesture;
    const eligible=()=>{
      const {state,paused}=read();
      return token===gesture&&!paused&&!state.quiet&&!stage.open&&!document.hidden;
    };
    const play=(key,vol)=>{
      if(!key||!eligible())return;
      const name=({wind:'fateWind',dew:'waterDrop'})[key]||key;
      const ch=['gold','level','gem','seal'].includes(name)?'ding':'ui';
      if(read().settings[ch]===0)return;
      sound.hit(name,ch,vol,0,undefined,true);
    };
    play(cue,volume);
    if(second&&eligible()){
      const {reduced,settings:o}=read();
      if(!reduced&&!o.eco)accent=setTimeout(()=>{accent=0;play(second,.56)},delay*1000);
    }
    if(bloom&&title)notice(kind,title,icon(pic??9),extra,rare);
  }
  function workshop(data){
    // Crafting/inscribing, a new maximum roll and a deliberate clear are
    // distinct outcomes even when the item icon and the material are shared.
    const pair={
      wash:['waterDrop','gem',.24],reforge:['forgeWin','gem',.23],
      inscribe:['ink',data.rare?'gem':'bladeRing',.29],smith:['forge','gem',.25],
      attune:['waterDrop','bladeRing',.15],clear:['fateWind'],misfire:['forgeFail']
    }[data.kind];
    if(!pair)return cultivate(data);
    const [cue,accent,delay]=pair;
    const second=data.rare||data.kind==='inscribe'||data.kind==='attune'?accent:null;
    const plain=read().reduced||read().settings.eco;
    cultivate({cue:plain&&data.rare?'gem':cue,second,delay});
  }
  // Both outcomes live in the same notice. Replacing it on a retry also
  // retires the old picture, level and any sparks still in flight.
  function forgeResult(picture,success,{pity,ready,full,limit}={}){
    const {settings:o,state,paused,reduced}=read();
    if(paused||document.hidden||stage.open)return;
    // Keep the hammer on the operation channel, including the guaranteed hit.
    const second=full?'bladeRing':pity?'ward':limit?'bladeRing':ready?'ironKnock':null;
    cultivate({cue:success?'forgeWin':'forgeFail',volume:success ? .67 : .57,second,
      delay:full ? .48 : pity ? .23 : ready ? .17 : .32});
    if(!state.quiet&&o.ui&&full&&!o.eco&&!reduced)sound.duck?.(.84);
    const note=document.getElementById('insideNote');
    if(!note||reduced)return;
    const badge=document.createElement('span');
    badge.className='forgeEmbers'+(success?' gilded':'')+(o.shake?' recoil':'');
    badge.setAttribute('aria-hidden','true');
    badge.innerHTML=picture;
    // Paired arcs with varied reach, lift and lifetime. No gameplay RNG.
    if((pity||limit||full)&&!o.eco){
      for(const side of [-1,1]){
        const beam=document.createElement('b');
        beam.className=pity?'mergeSeal':'riseSeal';
        beam.style.setProperty('--sign',side);badge.append(beam);
      }
      if(full){
        const pillar=document.createElement('b');pillar.className='forgeColumn';badge.append(pillar);
      }
    }
    const count=o.eco?0:Math.ceil((full?15:pity||limit?11:9)*o.particles);
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const spark=document.createElement('i'),j=2*i+(side>0?1:0);
      spark.className='cinder';
      spark.style.setProperty('--dx',side*(42+j*19%69)+'px');
      spark.style.setProperty('--dy',((success?-36:-49)+j*13%66)+'px');
      spark.style.setProperty('--flight',((success?628:436)+j*47%296)+'ms');
      spark.style.animationDelay=(j*17%78)+'ms';
      badge.append(spark);
    }
    note.prepend(badge);
  }
  function pulse(target,kind='gold'){
    if(!target||read().reduced)return;
    const lens=document.createElement('i');lens.setAttribute('aria-hidden','true');
    lens.className='fxPulse '+kind;target.append(lens);setTimeout(()=>lens.remove(),870);
  }
  function power(diff){
    if(diff<1||read().reduced||stage.open)return;
    document.querySelectorAll('.powerUp').forEach(node=>node.remove());
    const value=document.getElementById('power');
    value.animate?.([{color:'#b1ffdf',scale:'1.25'},{color:'#fff0bc',scale:'1'}],{duration:590});
    const host=document.getElementById('popup'),tag=document.createElement('span');
    tag.className='powerUp';tag.textContent='战力 +'+diff.toLocaleString('en-US');
    (host.open?host:document.getElementById('app')).append(tag);setTimeout(()=>tag.remove(),1630);
  }
  function offline(e){
    const {state:s,reduced}=read();
    if(e.gain&&s.lv===80&&!reduced)rite(8,'',false,true);
    else sound.offline(e.gain?s.lv===80?'seal':'level':e.divine?'gem':'gold');
    const panel=document.querySelector('#popup .summary');if(!panel||reduced)return;
    panel.classList.add('coinsFly');pulse(panel);
    for(const node of document.querySelectorAll('#popup .facts b')){
      const final=node.textContent,amount=parseInt(final.replace(/,/g,''),10);
      if(!amount)continue;
      const start=performance.now();
      function tick(now){
        if(!node.isConnected)return;
        const t=clip((now-start)/800);
        node.textContent=t===1?final:Math.floor((1-(1-t)**3)*amount).toLocaleString('en-US');
        if(t<1)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }
  function journey(k,i,msg,gear){
    if(k==='gearFeedback')return workshop(msg);
    const {state:s}=read(),x=s.paths;
    const gift=id=>root.YunRelicArt(id,x.relicBook?.skins[id]);
    if(/损毁|失控/.test(msg)){sound.hit('miss');notice('failure','炉火失控',icon(2),'材料损毁');return}
    if(/不足|尚未|未达|请先|不能|需要|上限|没有|不可/.test(msg)){sound.hit('miss');return}
    if(k==='petWash'||k==='petAgain'){
      if(x.hatch?.id===i&&/孵化成功|洗练成功/.test(msg))sound.petWash?.();
      return;
    }
    if(k==='hatch'&&/孵化成功|降生/.test(msg)){
      const baby=x.hatch||x.pets[i];
      cultivate({cue:'crack',second:baby?.rare?'gem':'pet',delay:.21});
      if(x.hatch){
        // The comparison dialog supersedes the old floating card.
        Promise.resolve().then(()=>{
          if(read().modal!=='pickPet'||document.hidden||read().reduced||x.hatch!==baby)return;
          document.querySelector('#popup .desc + .desc')?.classList.add('newHatch');
        });
      }else notice('hatching',baby?.rare?'变异灵宠降生':'灵卵初开',pet(i),x.companion===i?'已结契 · 已出战':'已结契',true);
    }else if(k==='adopt'&&/^已保留/.test(msg)){
      cultivate({cue:i?'waterDrop':'close'});
      if(i&&!read().reduced)Promise.resolve().then(()=>{
        if(!document.hidden)document.querySelector('.petLine .picked')?.classList.add('adoptedPet');
      });
    }else if(k==='evolve'&&/化形/.test(msg)){
      const cub=x.pets[i]?.wild?'':`<i class="cub oldCub" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
      sound.hit('level');notice('evolving','灵宠化形',cub+pet(i),'协战伤害提升 60%',true);
    }else if(k==='feed'&&/经验/.test(msg)){sound.hit('pet');notice('feeding','灵宠经验 +100',pet(i))}
    else if(k==='claimTreasure'&&/^获得/.test(msg)){
      sound.hit('gem');notice('binding','寻得法宝',gift(i),root.Yun.X.treasures[i][0],true);
    }else if(k==='awaken'&&/^器灵苏醒/.test(msg)){
      sound.hit('seal');notice('awakened','器灵苏醒',gift(i),root.Yun.X.treasures[i][2],true);
    }else if(k==='shape'&&/^器灵化形/.test(msg)){
      const [name,chant]=root.Yun.X.skins[i];
      sound.hit('seal');notice('awakened',name,gift(i),chant,true);
    }else if(k==='temper'&&/^祭炼成功/.test(msg)){
      const max=x.artLv===10;
      cultivate({cue:'ironKnock',second:max?'seal':'level',delay:.18});
      notice('tempering',max?'祭炼圆满':'祭炼成功',gift(x.artifact),root.Yun.X.treasures[x.artifact][0]+' · '+(x.artLv-1)+' → '+x.artLv+' 阶',max);
    }else if(k==='brew'&&/^炼成/.test(msg)){
      cultivate({cue:'bubbles',volume:.34,second:'gold',delay:.12});
      notice('kiln','灵丹出炉',icon(2),msg.split('，')[0]);
    }else if(k==='huntForge'&&/^铸成/.test(msg)){
      // The newly added divine item is announced exactly once by announceGod.
      return;
    }else if(/升至 |精进至 |^晋升为/.test(msg))sound.hit('level','ding',.68);
    else if(/^(获得|换得|宗门贡献 |灵石 |心得 |洗髓砂 |灵草 |玄铁 |灵果 )/.test(msg))sound.hit('gold','ding',.7);
    else if(k==='bind'||k==='deploy')sound.hit('dew');
    else sound.hit('tap','ui',.34);
  }
  return {rite,notice,pulse,power,offline,journey,forgeResult,cultivate,cancelCue,end,active:()=>showing>=0};
}
root.YunRites={names,benefits,paint,create};
})(window);
