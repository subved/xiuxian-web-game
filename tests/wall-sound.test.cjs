'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(base,name));

// Exercise the real presentation and mixer, including the mobile unlock path.
function stage({battle=70,edition=''}={}){
  const requests=[],played=[],events={},prefs={music:0,ambient:0,ui:0,ding:0,battle};
  const report={hard:true,team:[2],capture:3,second:8,frames:[]};
  const game={view:'bonds',state:{sex:'female',bonds:{wall:{report}}}};
  const param=()=>({value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(v){this.value=v}});
  const node=()=>({connect(to){this.target=to},disconnect(){}});
  let context;
  class AudioContext{
    constructor(){context=this;this.state='suspended';this.currentTime=0}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param()}}
    createGain(){return {...node(),gain:param()}}
    createBufferSource(){
      return {...node(),start(at,offset,length){Object.assign(this,{at,offset,length});played.push(this)},
        stop(){this.stopped=true}};
    }
    async decodeAudioData(data){assert.ok(data.length>1024);return {duration:14.4}}
    async suspend(){this.state='suspended'}
    async resume(){this.state='running'}
  }
  const listen=(key,fn)=>(events[key]??=[]).push(fn);
  const document={body:{dataset:{}},documentElement:{dataset:{edition}},hidden:false,addEventListener:listen};
  const window={AudioContext,addEventListener:listen,YunScenery:{start(){},weatherAt:()=>''},
    YunRuntime:{createQuality:()=>({input(){},current:()=>({...prefs})})},YunRites:{create:()=>({active:()=>false})},
    fetch:url=>new Promise(resolve=>requests.push({url,send:(ok=true)=>resolve({ok,arrayBuffer:()=>read('art/wall-battle.mp3')})}))};
  const env=vm.createContext({window,document,navigator:{},matchMedia:()=>({matches:false}),setInterval(){}});
  for(const name of ['orchestra','timbres','soundscape','presentation'])
    vm.runInContext(read(name+'.js').toString(),env);
  const G={zones:[{}],Bonds:{siegeMoon:{turns:[6,9]}}};
  const fx=window.YunPresentation.create({G,get:()=>game});
  fx.start();
  const fire=key=>events[key].forEach(fn=>fn({}));
  const round=(t,options={})=>{
    report.frames[t-1]??={t,hp:80,cut:1,onDuty:[2],life:[80,90],...options};
    return fx.wallAudio('round',report,t-1);
  };
  return {fx,game,prefs,played,requests,document,fire,report,round,unlock(){fire('pointerdown');return context}};
}

test('长城仅在解锁且战斗音量开启时预取一次，战斗声道与操作声和背景曲独立',async()=>{
  const {fx,game,prefs,requests,played,round,unlock}=stage({battle:0,edition:'pixi'});
  fx.wallAudio('prepare');assert.equal(requests.length,0);
  const context=unlock();assert.equal(context.state,'running');
  fx.wallAudio('prepare');assert.equal(requests.length,0);
  game.state.quiet=true;prefs.battle=70;fx.wallAudio('prepare');assert.equal(requests.length,0);
  game.state.quiet=false;fx.wallAudio('prepare');fx.wallAudio('prepare');
  assert.equal(requests.length,1);assert.equal(requests[0].url,'../art/wall-battle.mp3');
  requests[0].send();await new Promise(setImmediate);assert.equal(played.length,0);
  await round(1);await round(1);
  assert.deepEqual(played.map(s=>[s.offset,s.length,Math.round(s.at*1000)]),[[0,.54,180],[1.6,.46,440]]);
  const channel=played[0].target.target.target,level=channel.gain.value;
  assert.ok(level>0);
  prefs.battle=30;fx.mix();assert.ok(channel.gain.value>0&&channel.gain.value<level);
  prefs.battle=0;fx.mix();assert.ok(played.every(s=>s.stopped));
  await round(2);assert.equal(played.length,2);
});

test('夺营、兽群、剑雨、救援、万剑、血月按实际轮次打点，旧战报不补血月炮',async()=>{
  const {report,requests,round,played,unlock}=stage();
  unlock();
  const first=round(3,{flag:'beast',beast:true});requests[0].send();await first;
  assert.equal(requests[0].url,'art/wall-battle.mp3');
  const cues=()=>played.splice(0).map(s=>[s.offset,Math.round(s.at*1000)]);
  assert.deepEqual(cues(),[[4.8,0],[0,180],[6.4,190],[1.6,440]]);
  await round(4,{take:10});assert.deepEqual(cues(),[[0,180],[8,340],[1.6,440],[3.2,920]]);
  await round(5,{flag:'rescue'});assert.deepEqual(cues()[0],[12.8,0]);
  await round(6,{flag:'swords',take:25});
  assert.deepEqual(cues().slice(-2),[[9.6,550],[11.2,860]]);
  await round(9);assert.ok(!cues().some(([offset])=>offset===11.2));
  report.hard=false;report.second=0;
  await round(6);assert.deepEqual(cues().at(-1),[3.2,920]);
});

test('七关按实战播放三种阵声，格挡不补撞击，反击与万剑可同轮，城防百分比未变也能听到命中',async()=>{
  const {report,requests,round,played,unlock}=stage();
  unlock();Object.assign(report,{gate:0,wallMax:10000});report.frames.length=6;
  const cues=()=>played.splice(0).map(s=>[s.offset,Math.round(s.at*1000)]);
  const first=round(1,{cast:2,wallHP:10000,wall:100});requests[0].send();await first;
  assert.deepEqual(cues().slice(-2),[[0,450],[8,660]]);
  await round(2,{cast:1,blocked:200,wallHP:10000,wall:100});
  assert.deepEqual(cues().slice(-2),[[4.8,450],[1.6,940]]);
  await round(3,{cast:-1,take:0,wallHP:9999,wall:100});
  assert.deepEqual(cues().at(-1),[3.2,920]);
  report.frames[4]={life:[80,90],wallHP:9999};
  await round(6,{cast:0,flag:'beast',counter:400,volley:0,wallHP:9999,wall:100,hp:0});
  assert.deepEqual(cues().slice(-3),[[9.6,550],[1.6,920],[4.8,1000]]);
});

test('跳过、弹窗、切页、后台和静音均取消已排程的撞击，重看可以从第一轮重新播放',async()=>{
  const {fx,game,document,requests,played,round,unlock,fire}=stage();
  unlock();fx.wallAudio('prepare');requests[0].send();
  for(const leave of [
    ()=>fx.wallAudio('stop'),()=>{game.modal='settings';fx.mix()},()=>{game.view='journey';fx.mix()},
    ()=>{game.state.quiet=true;fx.mix()},()=>{document.hidden=true;fire('visibilitychange')},()=>fire('pagehide')
  ]){
    await round(1,{take:10});assert.equal(played.length,3);
    leave();assert.ok(played.splice(0).every(s=>s.stopped));
    game.modal='';game.view='bonds';game.state.quiet=false;document.hidden=false;
    fx.mix();assert.equal(played.length,0);
  }
  assert.equal(requests.length,1);
});

test('断网不中断守城，下载迟到不追播，已跳过的轮次不会在加载完成后发声',async()=>{
  const {fx,requests,played,round,unlock}=stage();
  const context=unlock();
  let pending=round(1);requests[0].send(false);await pending;
  await round(2);assert.equal(requests.length,1);
  fx.wallAudio('prepare');pending=round(3);fx.wallAudio('stop');requests[1].send();await pending;
  assert.equal(played.length,0);
  pending=round(4,{take:25});context.currentTime+=.7;await pending;
  assert.deepEqual(played.map(s=>s.offset),[3.2]);
  pending=round(5);context.currentTime+=2;await pending;
  assert.equal(played.length,1);
});
