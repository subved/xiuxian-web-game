'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),{parseHTML}=require('linkedom');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..')),G=require('../world.js');
const run=(ctx,...scripts)=>scripts.forEach(file=>vm.runInContext(fs.readFileSync(path.join(base,file+'.js'),'utf8'),ctx));
function result(win,to=8,usePill=true){
  return Object.freeze({win,to,usePill,attempt:2,chance:usePill?60:40,fromLv:to*9-1,toLv:to*9+(win?2:-1),
    pill:G.realms[to]+'丹',loss:win?0:1064228,insight:20,nextChance:60,nextBoosted:80});
}
function stage(){
  const {document,Event}=parseHTML('<html><body><dialog id="rite"></dialog></body></html>');
  const box=document.querySelector('#rite'),timers=new Map(),frames=new Map();
  const sounds=[],images=[],labels=[],gradient=()=>({addColorStop(){}});
  let time=0,serial=0,summary=0,photo=null;
  const brush=new Proxy({globalAlpha:1,createRadialGradient:gradient,createLinearGradient:gradient,
    fillText:s=>labels.push(s),drawImage:s=>{if(s===photo)images.push('paint')}},
    {get:(target,k)=>target[k]??(()=>{})});
  Object.getPrototypeOf(document.createElement('canvas')).getContext=()=>brush;
  box.showModal=()=>box.open=true;box.close=()=>box.open=false;
  const prefs={state:Object.freeze({sex:'female'}),settings:{quality:1,skip:true,ding:65,fps:60}};
  const window={Yun:G,YunScenery:{sheet:name=>{images.push(name);return photo}},
    requestAnimationFrame:f=>{frames.set(++serial,f);return serial},cancelAnimationFrame:id=>frames.delete(id)};
  const ctx=vm.createContext({document,window,performance:{now:()=>time},
    setTimeout:(f,d)=>{timers.set(++serial,{f,at:time+d});return serial},clearTimeout:id=>timers.delete(id)});
  vm.runInContext('Math.random=()=>{throw Error("动画占用游戏随机数")}',ctx);
  run(ctx,'gate-ritual','rites');
  const fx=window.YunRites.create({read:()=>prefs,sound:{
    gateAudio:r=>sounds.push(r.pill),hit:key=>sounds.push(key),stopGate:()=>sounds.push('stop')}});
  function step(t,stall=false){
    time=t;labels.length=0;
    for(const [id,{f,at}] of [...timers])if(at<=time&&timers.delete(id))f();
    if(!stall)for(const [id,f] of [...frames])if(frames.delete(id))f(t);
    return labels.join('');
  }
  const play=(r,replay=false)=>fx.gateSequence(r,()=>summary++,replay);
  return {box,prefs,play,step,fx,images,sounds,document,Event,load:()=>photo={},get summary(){return summary},
    get pending(){return timers.size+frames.size}};
}
test('八境实战按同一时钟切换，结果揭晓前不显示成败或新境界，显示实际消耗与跨重',()=>{
  for(let to=1;to<=8;to++)for(const win of [false,true]){
    const s=stage(),usePill=to%2===0;
    assert.equal(s.play(result(win,to,usePill)),true);
    assert.ok(s.fx.active()&&s.fx.gating());
    assert.match(s.step(500),usePill?/引丹入脉.*本次成功率 60%/:/凝神入定.*本次成功率 40%/);
    assert.match(s.step(1700),/灵气归元/);
    assert.doesNotMatch(s.step(3300)+s.box.textContent,/破境成功|破境失败|三重|已消耗/);
    assert.equal(s.sounds.length,1);
    const post=s.step(5500);
    assert.match(post,win?/破境成功.*九重.*→.*三重/:/破境失败.*−1,064,228.*感悟 \+20.*60%.*80%/);
    assert.equal(post.includes('已消耗'),usePill);assert.equal(s.sounds.at(-1),win?'seal':'miss');
    assert.equal(s.summary,0);s.step(win?7600:7000);s.step(10000);
    assert.equal(s.summary,1);assert.equal(s.pending,0);assert.ok(!s.box.open&&!s.fx.active());
  }
});
test('确认只预热角色图，离线轮廓在解码后还原，省电和转屏不重播',()=>{
  const s=stage();s.prefs.settings.eco=true;
  assert.deepEqual(s.images,[]);s.fx.gateWarm(8);assert.deepEqual(s.images,['mobile-f']);assert.deepEqual(s.sounds,[]);
  assert.ok(s.play(result(false)));assert.ok(s.box.querySelector('canvas').width<720);
  s.step(10);s.load();s.step(25);assert.ok(!s.images.includes('paint'));
  s.box.clientWidth=690;s.box.clientHeight=400;s.step(550);assert.ok(s.images.includes('paint'));
  const c=s.box.querySelector('canvas');assert.ok(c.width>c.height);assert.equal(s.sounds.length,1);
  s.step(6999);assert.equal(s.summary,0);s.step(7300,true);assert.equal(s.summary,1);assert.equal(s.pending,0);
  s.prefs.state=Object.freeze({sex:'male'});s.fx.gateWarm(2);assert.equal(s.images.at(-1),'mobile');
});
test('跳过、返回、后台只揭晓一次，成败分开记忆，旧演出和仙盟无法覆盖正在冲关的画面',()=>{
  const s=stage();
  assert.ok(s.play(result(false)));assert.equal(s.play(result(false)),false);
  assert.equal(s.fx.rite(2,'',true),false);assert.equal(s.fx.rite(1,'',false,false,{slot:0}),false);
  s.box.querySelector('canvas').click();assert.equal(s.summary,0);
  s.box.querySelector('.gateSkip').click();assert.equal(s.summary,1);assert.equal(s.pending,0);
  assert.equal(s.play(result(false)),false);assert.ok(s.play(result(true)));
  s.box.dispatchEvent(new s.Event('cancel'));s.step(8500);assert.equal(s.summary,2);
  s.prefs.settings.skip=false;assert.ok(s.play(result(true)));
  s.document.hidden=true;s.document.dispatchEvent(new s.Event('visibilitychange'));s.step(17000);
  assert.equal(s.summary,3);assert.equal(s.pending,0);s.document.hidden=false;
  assert.ok(s.play(result(false)));s.fx.cancelGate();s.step(26000);
  assert.equal(s.summary,3);assert.equal(s.pending,0);
});
test('主动回看可重放同一份战果，不改动结果，仍遵守减少动态设置',()=>{
  const s=stage(),receipt=result(false);
  assert.ok(s.play(receipt));s.step(7100);
  assert.equal(s.play(receipt),false);
  assert.ok(s.play(receipt,true));assert.match(s.step(12600),/破境失败.*1,064,228/);
  s.box.querySelector('.gateSkip').click();
  assert.equal(s.summary,2);assert.equal(s.pending,0);
  s.prefs.reduced=true;assert.equal(s.play(receipt,true),false);
  assert.deepEqual(receipt,result(false));
});
test('减弱动画、无画布、静音与外部关闭均正常返回',()=>{
  const s=stage();s.prefs.reduced=true;
  assert.equal(s.play(result(true)),false);assert.ok(!s.box.open);assert.deepEqual(s.sounds,['seal']);
  s.prefs.reduced=false;s.prefs.settings.ding=0;
  assert.ok(s.play(result(false)));s.step(4400);assert.deepEqual(s.sounds.filter(x=>x!=='stop'),['seal']);
  s.box.close();s.box.dispatchEvent(new s.Event('close'));s.step(8500);assert.equal(s.summary,1);
  Object.getPrototypeOf(s.document.createElement('canvas')).getContext=()=>null;
  assert.equal(s.play(result(true)),false);assert.equal(s.pending,0);assert.ok(!s.box.open&&!s.fx.gating());
});
test('实战混音仅下载所选一轨，按加载耗时追帧，静音或取消后不会迟播',async()=>{
  const requests=[],played=[];
  const param=()=>({value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(v){this.value=v}});
  const node=()=>({connect(to){this.target=to},disconnect(){}});
  let context;
  class AudioContext{
    constructor(){context=this;this.state='running';this.currentTime=0}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param()}}
    createGain(){return {...node(),gain:param()}}
    createBufferSource(){return {...node(),start(at,offset){this.offset=offset;played.push(this)},stop(){this.stopped=true}}}
    async decodeAudioData(data){assert.ok(data.length>1024);return {duration:7}}
    async suspend(){this.state='suspended'}
  }
  const document={documentElement:{dataset:{}},hidden:false};
  const window={AudioContext,AbortController,fetch:(url,{signal})=>new Promise(resolve=>requests.push({
    url,signal,send:()=>resolve({ok:true,arrayBuffer:()=>fs.readFileSync(path.join(base,url.replace(/^\.\.\//,'')))})}))};
  const ctx=vm.createContext({window,document,setInterval(){}});
  run(ctx,'orchestra','timbres','soundscape');
  const audio=window.YunSound.create(),settings={music:0,battle:0,ambient:0,ui:0,ding:65},state={sex:'female'};
  const mix=()=>audio.sync({state,settings,view:'home'});
  audio.interact(false);mix();assert.equal(requests.length,0);
  for(const win of [false,true])for(const to of [1,8])for(const pill of [false,true]){
    const pending=audio.gateAudio(result(win,to,pill));
    const req=requests.at(-1);
    assert.equal(req.url,'art/gate/'+(pill?'sfx':'dry')+Number(win)+Number(to===8)+'.mp3');
    req.send();context.currentTime+=.25;await pending;
    assert.ok(audio.gateAudible());assert.equal(played.at(-1).offset,.25);
    assert.ok(played.at(-1).target.gain.value>0);
    audio.stopGate();assert.ok(played.at(-1).stopped);assert.ok(!audio.gateAudible());
  }
  document.documentElement.dataset.edition='pixi';
  const pending=audio.gateAudio(result(true)),req=requests.at(-1);
  assert.equal(req.url,'../art/gate/sfx11.mp3');
  audio.stopGate();assert.ok(req.signal.aborted);req.send();await pending;
  const late=audio.gateAudio(result(false));context.currentTime+=4;requests.at(-1).send();await late;
  assert.equal(played.length,8);
  settings.ding=0;mix();await audio.gateAudio(result(false));
  settings.ding=50;state.quiet=true;mix();await audio.gateAudio(result(true));
  assert.equal(requests.length,10);
});
