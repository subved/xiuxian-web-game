/* 云岫问仙 · 听松
 * Live playback of the 1884 score arrangements in orchestra.js.
 * The sound engine only reads game state. It never drives progression.
 */
(function(root){
'use strict';
const {scenes,scores,arrange}=root.YunOrchestra||require('./orchestra.js').YunOrchestra;
const V=root.YunTimbres||require('./timbres.js').YunTimbres;
function sceneFor(s,view,boss){
  if(!s.sex)return 'arrival';
  if(view==='world'||view==='wall'||view==='duo')return 'boss';
  if(view==='zones'){
    const b=s.run;
    if(b?.trial===8||b?.z===9&&(b.trial||boss))return 'thunder';
    if(b?.trial||b?.vow||b?.tower)return 'trial';
    if(boss&&b)return 'boss';
    return (b?.z??s.result?.z??0)>=3?'abyss':'travel';
  }
  return view==='home'?'home':'study';
}
const cues=[['升级','level',10],['领奖','gold',1],['神装','gem',11],['破境','seal',8]];
// Recorded wall-battle.mp3 clips: offset, length and time to impact, in seconds.
const wallClips={
  slash:[0,.54,.14],clash:[1.6,.46,.06],gate:[3.2,.91,.11],
  capture:[4.8,.76,.22],beast:[6.4,.72,.22],rain:[8,.78,.07],
  swords:[9.6,1.26,.45],moon:[11.2,1.22,.17],rescue:[12.8,.96,.27]
};
const fields=[
  ['竹林',740,2,'bird'],['寒潭',230,1,'dew'],['地火',180,1,'fire'],['深涧',125,4,'rain'],
  ['山风',370,2,'wind'],['雷云',195,3,'bolt'],['沼泽',530,2,'bubbles'],['潮汐',320,2,'dew'],
  ['林泉',610,3,'bird'],['劫雷',115,2,'bolt'],['细雨',1760,.7,'rain'],['松涛',330,2,'bird']
];
function create(){
  let ctx,channels,musicBus,battleBus,room,env,deck,loopTimer,worker,deadline,latest;
  let ready=false,disabled=false,playing='',ambience='',miss=false,reduceMix=false,dungeonMuted=false;
  let idleStart=0,duckUntil=0,bossSince=null,bossZone=-1,nextAccent=0,mixKey='';
  let lastDing=-100,queued='',destroyed=false,forgeVoice=null;
  let washClip,washVoice,washRequest;
  let wallClip,wallRequest,gateRequest;
  const wallVoices=new Set();
  const bank=new Map(),last=new Map(),positions=new Map(),shots=new Set(),training=new Map(),quarry=new Map();
  let seed=0x72756e65;
  const jitter=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  function gain(to,v=1){
    const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;
  }
  function hold(a,t){
    if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
    else {const from=a.value;a.cancelScheduledValues(t);a.setValueAtTime(from,t)}
  }
  function ramp(g,v,time=.06){
    const a=g.gain,t=ctx.currentTime;hold(a,t);a.linearRampToValueAtTime(v,t+time);
  }
  function buffer(key,samples,rate=V.rate){
    const buf=ctx.createBuffer(1,samples.length,rate);
    buf.getChannelData(0).set(samples);bank.set(key,buf);return buf;
  }
  function sample(key){
    if(bank.has(key))return bank.get(key);
    const data=root.YunTrainingSample?.(key);
    return data?buffer(key,data,16000):buffer(key,V.material(key));
  }
  function stopWorker(){
    clearTimeout(deadline);worker?.terminate();worker=null;
  }
  function prepare(){
    if(ready||worker)return;
    const sampleRate=ctx.createConvolver&&ctx.sampleRate<=96000?ctx.sampleRate:0;
    function finish(data){
      if(ready||destroyed)return;
      stopWorker();
      if(data)for(const [k,values] of Object.entries(data.bank))buffer(k,values);
      if(sampleRate){
        const impulse=ctx.createBuffer(2,Math.ceil(sampleRate*1.48),sampleRate);
        for(let ch=0;ch<2;ch++)impulse.getChannelData(ch).set(data?.room[ch]||V.hall(sampleRate,ch));
        room=ctx.createConvolver();room.normalize=false;room.buffer=impulse;
        room.connect(gain(musicBus,.245));
      }
      ready=true;
      if(data&&latest&&!disabled)sync(latest);
    }
    if(!root.Worker||!V.workerURL||root.location?.protocol==='file:'){finish();return}
    try{
      worker=new root.Worker(V.workerURL);
      worker.onmessage=e=>finish(e.data);
      worker.onerror=()=>{finish();if(latest&&!disabled)sync(latest)};
      deadline=setTimeout(worker.onerror,2600);
      worker.postMessage({sampleRate});
    }catch{finish()}
  }
  function unlock(){
    if(disabled||document.hidden||destroyed)return;
    try{
      if(!ctx){
        const AC=root.AudioContext||root.webkitAudioContext;
        if(!AC){miss=true;return}
        ctx=new AC();const comp=ctx.createDynamicsCompressor();
        comp.threshold.value=-12;comp.ratio.value=4;
        if(comp.knee)comp.knee.value=8;
        if(comp.release)comp.release.value=.17;
        comp.connect(ctx.destination);
        const master=gain(comp,.86);
        channels={};
        for(const key of ['music','battle','ui','ambient','ding'])channels[key]=gain(master,0);
        musicBus=gain(channels.music);battleBus=gain(channels.battle);
        idleStart=ctx.currentTime;
        loopTimer=setInterval(schedule,135);
      }
      if(ctx.state!=='running')ctx.resume().then(()=>{miss=false}).catch(()=>{miss=true});
    }catch{miss=true}
  }
  function play(buf,to,t,level,rate=1,len=0,pan=0,loop=false){
    const src=ctx.createBufferSource(),amp=gain(to,level);
    src.buffer=buf;src.playbackRate.value=rate;src.loop=loop;
    const stereo=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null;
    if(stereo){stereo.pan.value=pan;src.connect(stereo);stereo.connect(amp)}
    else src.connect(amp);
    src.onended=()=>{
      if(forgeVoice?.src===src)forgeVoice=null;
      if(washVoice?.src===src)endWash();
      training.delete(amp);quarry.delete(amp);shots.delete(src);src.disconnect();amp.disconnect();stereo?.disconnect();
    };
    src.start(t);
    if(len){
      const end=t+Math.min(len,buf.duration/rate);
      amp.gain.setValueAtTime(level,end-Math.min(.31,(end-t)*.36));
      amp.gain.linearRampToValueAtTime(0,end);src.stop(end+.004);
    }
    return {src,amp};
  }
  function note(d,e,t){
    const {voice,pitch,level,len,pan}=e;
    const ratio=pitch?V.tune(pitch)/V.tune(V.roots[voice]):1;
    const duration=!pitch?0:voice==='silk'||voice==='xiao'?len+.09:len+.58;
    play(sample(voice),d.bus,t,level,ratio,duration,pan);
  }
  function position(d,age){
    // Resume the same phrase on returning from a menu or a short boss.
    const suite=scenes[d.id];let part=0;
    age%=suite.duration;
    while(part<suite.parts.length-1){
      const len=scores[suite.parts[part][0]].beats*60/suite.bpm;
      if(age<len)break;
      age-=len;part++;
    }
    d.part=part;d.start=ctx.currentTime+.055-age;d.index=0;
    d.phrase=arrange(d.id,part);
    while(d.index<d.phrase.events.length&&d.phrase.events[d.index].at<age-.02)d.index++;
  }
  function schedule(){
    if(!deck||disabled||document.hidden||ctx.state!=='running')return;
    const d=deck,now=ctx.currentTime;
    if(d.start+d.phrase.duration<now-.4)position(d,Math.max(0,now-d.origin));
    while(true){
      if(d.index===d.phrase.events.length){
        d.start+=d.phrase.duration;
        d.part=(d.part+1)%scenes[d.id].parts.length;
        d.phrase=arrange(d.id,d.part);d.index=0;
      }
      const e=d.phrase.events[d.index],at=d.start+e.at;
      if(at>now+.46)break;
      d.index++;
      if(at>=now-.085)note(d,e,Math.max(at,now+.003));
    }
  }
  function change(id,preview,level){
    if(playing===id&&(!id||deck?.preview===preview)){
      // A live volume change must not restart the track or reset its position.
      if(deck&&deck.level!==level){deck.level=level;ramp(deck.bus,level,.18)}
      return;
    }
    const now=ctx.currentTime;
    if(deck){
      const old=deck;
      if(!old.preview)positions.set(old.id,Math.max(0,now-old.origin)%scenes[old.id].duration);
      ramp(old.bus,0,!id ? .06 : preview ? .38 : .95);
      setTimeout(()=>old.bus.disconnect(),preview?450:1070);
      deck=null;
    }
    playing=id;
    if(!id)return;
    const bus=gain(musicBus,0);
    if(room)bus.connect(room);
    const age=preview?0:positions.get(id)||0;
    deck={id,bus,preview,level,origin:now+.055-age};
    position(deck,age);ramp(bus,level,preview?.12:age?.65:.14);schedule();
  }
  function duckForDing(t){
    for(const [bus,v] of [[musicBus,.49],[battleBus,.26]]){
      const a=bus.gain;hold(a,t);
      a.linearRampToValueAtTime(v,t+.024);a.setValueAtTime(v,t+.16);
      a.linearRampToValueAtTime(1,t+.51);
    }
  }
  // A single recorded flourish shares the music slider. Leave the scene deck
  // running quietly below it so picking a result never restarts the score.
  function endWash(stop=false){
    washRequest=null;
    if(!washVoice)return;
    if(stop){ramp(washVoice.amp,0,.035);washVoice.src.stop(ctx.currentTime+.04)}
    washVoice=null;
    if(deck)ramp(deck.bus,deck.level,.24);
  }
  async function petWash(){
    const allowed=()=>ctx&&!disabled&&!destroyed&&!document.hidden&&ctx.state!=='closed'&&
      latest?.view==='journey'&&!latest.preview&&latest.settings.music&&!latest.state.quiet;
    if(!allowed())return;
    endWash(true);
    const request={at:ctx.currentTime};
    washRequest=request;
    try{
      const path=(document.documentElement?.dataset.edition==='pixi'?'../':'')+'art/pet-wash.mp3';
      washClip??=root.fetch(path,{credentials:'omit'}).then(res=>{
        if(!res.ok)throw Error('pet-wash');
        return res.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).catch(()=>{washClip=null});
      const buf=await washClip;
      // Cache a late download for next time instead of playing after dismissal.
      if(!buf||request!==washRequest||!allowed()||ctx.currentTime-request.at>1.5)return;
      washVoice=play(buf,channels.music,ctx.currentTime,.68);
      shots.add(washVoice.src);
      if(deck)ramp(deck.bus,deck.level*.2,.07);
    }catch{/* Music is optional on unsupported browsers and offline. */}
  }
  function stopWall(){
    wallRequest=null;
    for(const src of wallVoices)src.stop();
    wallVoices.clear();
  }
  function wallEnabled(){
    return ctx&&!disabled&&!destroyed&&!document.hidden&&(latest?.view==='bonds'||latest?.view==='wall')&&
      !latest.modal&&!latest.preview&&!latest.paused&&!latest.state.quiet&&latest.settings.battle>0;
  }
  async function wallAudio(action,frame,events){
    if(action==='stop'||!wallEnabled())return stopWall();
    if(!root.fetch||action!=='prepare'&&(!frame||wallRequest?.frame===frame))return;
    // Retry a failed download on the next visit, never on every round.
    if(wallClip===null&&action!=='prepare')return;
    try{
      const path=(document.documentElement?.dataset.edition==='pixi'?'../':'')+'art/wall-battle.mp3';
      wallClip??=root.fetch(path,{credentials:'omit'}).then(res=>{
        if(!res.ok)throw Error('wall-battle');
        return res.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).catch(()=>{wallClip=null});
      if(action==='prepare')return;
      const request=wallRequest={frame,at:ctx.currentTime};
      const buffer=await wallClip;
      if(!buffer||wallRequest!==request||!wallEnabled()||ctx.state!=='running')return;
      // Keep impacts on the frame clock even if the first download is slow.
      for(const [id,impact,level] of events){
        const [offset,length,peak]=wallClips[id];
        const at=request.at+Math.max(0,impact-peak);
        if(at<ctx.currentTime-.065)continue;
        const src=ctx.createBufferSource(),amp=gain(battleBus,level);
        src.buffer=buffer;src.connect(amp);
        src.onended=()=>{wallVoices.delete(src);src.disconnect();amp.disconnect()};
        src.start(Math.max(at,ctx.currentTime),offset,length);
        wallVoices.add(src);
      }
    }catch{/* An unavailable recording must not interrupt a fight. */}
  }
  // Only load the chosen take after a real, audible attempt. Keep the
  // ring/shatter on the visual beat even if the first fetch takes time.
  function stopGate(){
    const request=gateRequest;gateRequest=null;
    request?.controller?.abort();
    request?.src?.stop();
  }
  function gateEnabled(){
    return ctx&&!disabled&&!destroyed&&!document.hidden&&latest&&!latest.state.quiet&&
      !latest.paused&&latest.settings.ding>0;
  }
  async function gateAudio({to,win,usePill}){
    stopGate();
    if(!root.fetch||!gateEnabled())return;
    const request=gateRequest={at:ctx.currentTime};
    try{
      const variant=(usePill?'sfx':'dry')+Number(win)+Number(to===8);
      const path=(document.documentElement?.dataset.edition==='pixi'?'../':'')+'art/gate/'+variant+'.mp3';
      if(root.AbortController)request.controller=new root.AbortController();
      const response=await root.fetch(path,{credentials:'omit',signal:request.controller?.signal});
      if(!response.ok||gateRequest!==request)return;
      const bytes=await response.arrayBuffer();
      if(gateRequest!==request)return;
      const buffer=await ctx.decodeAudioData(bytes);
      if(gateRequest!==request||!gateEnabled()||ctx.state!=='running')return;
      const offset=ctx.currentTime-request.at;
      if(offset>=3.6||offset>=buffer.duration)return;
      const src=ctx.createBufferSource();
      src.buffer=buffer;src.connect(channels.ding);
      src.onended=()=>{src.disconnect();if(gateRequest===request)gateRequest=null};
      src.start(ctx.currentTime,offset);
      request.src=src;
    }catch{/* The ceremony can use a local cue when this clip is unavailable. */}
  }
  // A new action retires any pending or playing training cue.
  function stopTraining(){
    endWash(true);
    for(const {amp,src} of training.values()){
      ramp(amp,0,.012);src.stop(ctx.currentTime+.015);
      if(forgeVoice?.src===src)forgeVoice=null;
    }
    training.clear();
  }
  function stopStone(){
    for(const {amp,src} of quarry.values()){
      ramp(amp,0,.012);src.stop(ctx.currentTime+.015);
    }
    quarry.clear();
  }
  function hit(k,ch='ui',vol=.64,delay=0,gate,action=false){
    if(!ctx||disabled||document.hidden||ctx.state==='closed'||!k)return false;
    const ring=V.chimes.includes(k),forge=k==='forgeWin'||k==='forgeFail';
    if(ch==='ui'&&ring)ch='ding';
    if(!channels[ch]||latest?.settings[ch]===0)return false;
    // Share one short gate across buttons so changing pages cannot stack
    // different contacts. Longer explicit limits (e.g. the slider) still win.
    const button=ch==='ui'&&V.buttonKeys.includes(k);
    const t=ctx.currentTime+delay,key=button?'ui-contact':ch+k;
    const interval=button?Math.max(.052,gate??0):(gate??.08);
    // A drop and a rank-up may be reported by several views of the same
    // frame. Let one clear strike through, with no synthetic click on top.
    const stone=action==='stone';
    if(!stone&&!forge&&(t-(last.get(key)??-100)<interval||t-lastDing<.125&&(ring||ch==='ui')))return false;
    // The stone timeline owns each cue once. Its lookahead must not
    // suppress a button or an unrelated reward in the current frame.
    if(!stone)last.set(key,t);
    if(ring&&ch==='ding'){if(!stone)lastDing=t;duckForDing(t)}
    const buf=sample(k);
    // Each attempt has its own contact. Fade the last tail on a quick retry.
    if(forge&&forgeVoice){
      ramp(forgeVoice.amp,0,.012);
      forgeVoice.src.stop(ctx.currentTime+.015);
    }
    const voice=play(buf,ch==='battle'?battleBus:channels[ch],Math.max(t,ctx.currentTime+.002),
      vol,button||ring||forge?1:1+jitter()*.044);
    if(forge)forgeVoice=voice;
    if(stone)quarry.set(voice.amp,voice);
    else if(action)training.set(voice.amp,voice);
    shots.add(voice.src);return true;
  }
  function stopEnv(){
    if(!env)return;
    const old=env;env=null;ambience='';
    ramp(old.g,0,.68);
    old.src.stop(ctx.currentTime+.72);old.wave.stop(ctx.currentTime+.72);
    setTimeout(()=>{old.g.disconnect();old.filter.disconnect();old.depth.disconnect();old.wave.disconnect()},850);
  }
  function field(i){
    const [label,hz,q,accent]=fields[i],now=ctx.currentTime;
    if(ambience!==label){
      stopEnv();
      const g=gain(channels.ambient,0),filter=ctx.createBiquadFilter();
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;filter.connect(g);
      const wave=ctx.createOscillator(),depth=gain(filter.frequency,hz*.21);
      wave.frequency.value=.084;wave.connect(depth);wave.start();
      const {src}=play(sample('breeze'),filter,now,.66,1,0,0,true);
      env={g,src,filter,wave,depth};ramp(g,.67,1.2);ambience=label;nextAccent=now+4;
    }
    if(now>=nextAccent){hit(accent,'ambient',accent==='bird'?.22:.38);nextAccent=now+10+jitter()*3}
  }
  function pause(){
    disabled=true;
    stopWall();stopGate();
    if(!ctx)return;
    endWash(true);
    for(const shot of shots)shot.stop();
    shots.clear();training.clear();quarry.clear();last.clear();lastDing=-100;forgeVoice=null;
    if(ctx.state==='running')ctx.suspend().catch(()=>{});
  }
  function sync(request){
    latest=request;
    if(!ctx||destroyed)return;
    const {state:s,view,boss,weather,settings:o,paused,preview,cinema}=request;
    if(paused||s.quiet||document.hidden){if(!disabled||ctx.state==='running')pause();return}
    if(wallRequest&&!wallEnabled())stopWall();
    if(gateRequest&&!gateEnabled())stopGate();
    if(!o.music||view!=='journey'||preview)endWash(true);
    disabled=false;
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const now=ctx.currentTime;
    let id=preview||sceneFor(s,view,boss);
    // Keep one-tap repeat kills from chopping the exploration suite into intros.
    if(!preview&&view==='zones'&&boss&&s.repeat&&s.run&&!s.run.vow&&!s.run.tower&&!s.run.trial){
      if(bossSince===null||bossZone!==s.run.z){bossSince=now;bossZone=s.run.z}
      if(now-bossSince<2.4)id=sceneFor(s,view,false);
    }else bossSince=null;
    // Keep the trim on the music deck, including its reverb send. Switching
    // back to the cave must not amplify the previous deck during its fade.
    const dungeon=preview?o.dungeonMusic!=null&&['travel','abyss','boss'].includes(id):
      view==='zones'&&s.sex&&!request.showcase&&!s.run?.trial&&!s.run?.vow&&!s.run?.tower;
    const level=dungeon?(o.dungeonMusic??40)/100:1;
    dungeonMuted=level===0;
    if((o.music&&!dungeonMuted)||o.ambient)prepare();
    if(ready){
      change(o.music&&!dungeonMuted?id:'',!!preview,level);
      if(o.ambient)field(view==='zones'&&s.run?s.run.z:weather==='rain'?10:weather==='snow'?1:11);
      else stopEnv();
    }
    reduceMix=!!(o.sleep&&now-idleStart>600);
    const quiet=cinema||now<duckUntil;
    const key=[o.music,o.battle,o.ui,o.ambient,o.ding,reduceMix,quiet].join();
    if(mixKey!==key){
      const first=!mixKey;mixKey=key;
      for(const [k,scale] of Object.entries({music:1.12,battle:.73,ui:.84,ambient:.41,ding:1})){
        const percent=o[k]??(k==='ding'?o.ui:0);
        let v=(percent/100)**1.38*scale;
        if(k==='music'&&quiet)v*=.32;
        if(reduceMix&&k!=='ui'&&k!=='ding')v*=.38;
        ramp(channels[k],v,first?.006:v?.12:.02);
      }
    }
  }
  const castSounds=['blade','leaf','bolt','ice','fire'];
  const breakSounds=['leaf','ice','fire','vanish','crack','wind','bolt',null,'roar'];
  // Drive existing effects from the same action clock as the battle scene.
  // Legacy encounters can still send a complete round.
  function worldCombat(ev,{fast,seconds,school,target,surge,armed,won,voyage}){
    const move=ev.chargeMove,hero=ev.actors[0],impact=seconds*(ev.contact??.26),reply=seconds*(ev.contact??.62);
    const cast=castSounds[school],special=move||ev.technique;
    if(ev.combo)hit('heavy','battle',.77,impact,.12);
    else if(cast)hit(cast,'battle',.55,0,fast ? .45 : .12);
    else if(voyage&&ev.kind==='boss'&&!ev.stopped&&ev.legendName&&ev.legendName!=='普攻')
      hit(['leaf','ice','fire','blade','heavy','bolt','ice','heavy','fire','bolt'][target],'battle',.45,impact,.16);
    else if((ev.damage||voyage&&ev.shieldLoss)&&(!ev.kind||ev.kind==='ally'||voyage&&ev.kind==='status'))hit('strike','battle',.48,impact,fast ? .52 : .12);
    if(special?.blocked||ev.stopped||surge&&ev.combo)hit('ward','battle',.56,reply,.12);
    else if(ev.kind==='heavy'){
      // One wind-up for the whole skill. The impact still distinguishes
      // a fully shielded party and lands on the HUD contact frame.
      if(ev.before?.legend?.omens?.version===135)hit(breakSounds[target],'battle',.44,seconds*.08,.12);
      hit(ev.actors.some(a=>a.taken)?'heavy':'ward','battle',.72,reply,.12);
    }else if(special&&!move?.empty){
      const sound=['leaf','ice','fire','blade','heavy','bolt','bolt',null,'roar'][target];
      hit(sound,'battle',move?.resisted ? .38 : .65,seconds*.51,.12);
    }else if(surge)hit('bolt','battle',.53,reply,.28);
    else if(ev.actors.some(a=>a.hit)){
      const hurt=ev.actors.some(a=>a.taken);
      hit(hurt?'hurt':'ward','battle',fast ? .28 : .4,reply,fast ? .67 : .16);
    }
    if(ev.finished)hit(won?'win':'loss','battle',.63,seconds*.84);
    else if(armed)hit('charge','battle',.42,seconds*.8,.36);
    else if(!fast&&(hero.heal>0||voyage&&ev.actors.some(a=>a.heal))&&!special)hit('recover','battle',.27,impact,.7);
  }
  function combat(ev,speed,{defeated,loss,gear,guard,stun,reflected,charge}){
    const fast=speed===3,gap=fast?.71:.12;
    const duration=speed===.5?1.734:fast?.303:defeated&&ev.boss?1:.867;
    const impact=duration*.26,answer=duration*(ev.critical&&!fast?.657:.62);
    if(ev.skill!=='普攻')hit(castSounds[ev.school]||'blade','battle',.53,0,gap);
    else hit('strike','battle',.46,0,gap);
    if(ev.critical)hit('heavy','battle',.82,impact,fast?1:.2);
    else if(ev.blocked)hit('ward','battle',.48,impact,gap);
    if(guard)hit('ward','battle',.48,answer,gap);
    if(stun)hit('ice','battle',.42,impact,gap);
    if(reflected)hit('ward','battle',.46,answer+duration*.063,gap);
    if(ev.heal>1)hit('recover','battle',.29,impact,fast?1.5:.5);
    if(ev.counter&&!ev.stun)hit(/火|灼|炎/.test(ev.counter)?'fire':/雷|电/.test(ev.counter)?'bolt':'roar','battle',.39,answer,gap);
    else if(ev.incoming&&!guard&&!fast)hit('hurt','battle',.38,answer);
    if(charge)hit('charge','battle',.4,impact,.9);
    if(loss)hit('loss','battle',.64,impact,gap);
    else if(gear>=4)hit('gem','ding',.72,impact,.45);
    else if(defeated&&ev.boss)hit('win','battle',.63,impact,fast?3.5:.8);
    else if(gear>=0)hit('coin','battle',.56,impact+.035,fast?1.28:.38);
    else if(defeated)hit('vanish','battle',.38,impact,gap);
  }
  function interact(mute){
    if(mute){queued='';pause();return}
    disabled=false;unlock();
    if(ctx){
      idleStart=ctx.currentTime;
      if(latest)sync(latest);
      if(queued){const k=queued;queued='';hit(k,'ding',.79)}
    }
  }
  return {interact,sync,hit,petWash,stopTraining,stopStone,combat,worldCombat,wallAudio,gateAudio,stopGate,gateAudible:()=>!!gateRequest?.src,
    duck(sec){if(ctx)duckUntil=ctx.currentTime+sec},
    offline(k){
      if(latest?.state.quiet||latest?.paused||latest?.settings.ding===0)return;
      if(!ctx||disabled||document.hidden)queued=k;
      else hit(k,'ding',.79);
    },
    pause,
    info:()=>({playing,ambience,reduceMix,dungeonMuted,miss,state:ctx?.state||'waiting'}),
    destroy(){destroyed=true;stopWall();stopGate();stopWorker();clearInterval(loopTimer);if(ctx)ctx.close().catch(()=>{})}};
}
root.YunSound={create,scenes,scores,sceneFor,arrange,cues};
})(typeof window==='undefined'?module.exports:window);
