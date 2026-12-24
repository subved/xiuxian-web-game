'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(base,name));

function studio(){
  const requests=[],played=[],gains=[],recording={duration:4.2};
  const param=()=>({value:0,cancelAndHoldAtTime(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}});
  const node=()=>({connect(to){this.target=to},disconnect(){}});
  let context;
  class AudioContext{
    constructor(){context=this;this.currentTime=0;this.state='running'}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param()}}
    createGain(){const g={...node(),gain:param()};gains.push(g);return g}
    createBuffer(_,n,rate){return {duration:n/rate,getChannelData:()=>new Float32Array(n)}}
    createBufferSource(){
      return {...node(),playbackRate:param(),start(){if(this.buffer===recording)played.push(this)},
        stop(when=0){this.cut=when}};
    }
    async decodeAudioData(data){assert.ok(data.length>1024);return recording}
    async suspend(){this.state='suspended'}
    async resume(){this.state='running'}
  }
  const document={hidden:false,getElementById:()=>({addEventListener(){}})};
  const window={YunScenery:{},AudioContext,fetch:url=>new Promise(resolve=>requests.push({url,
    send:(ok=true)=>resolve({ok,arrayBuffer:()=>read(url)})}))};
  const env=vm.createContext({window,document,setInterval(){},clearTimeout(){},setTimeout(){}});
  for(const name of ['orchestra','timbres','soundscape','rites'])vm.runInContext(read(name+'.js').toString(),env);
  window.YunTimbres.material=()=>[];
  const sound=window.YunSound.create();
  const game={view:'journey',settings:{music:50,ui:0,ding:0},state:{sex:'female',paths:{hatch:{id:0}}}};
  const fx=window.YunRites.create({read:()=>game,sound});
  const sync=()=>sound.sync(game);
  sync();sound.interact(false);
  return {sound,game,fx,played,requests,context,gains,sync,document};
}

test('只在洗练成功时按需播放，连续洗练共用一次下载和音乐音量，背景曲随后恢复',async()=>{
  const {game,fx,sound,played,requests,context,gains,sync}=studio();
  const wash=()=>fx.journey('petWash',0,'孵化成功，请对比天赋');
  fx.journey('petWash',0,'请先决定新灵宠的去留');
  fx.journey('petWash',1,'孵化成功，请对比天赋');
  fx.journey('petAgain',0,'需 3 枚赤霄精魄');
  game.settings.music=0;sync();wash();assert.equal(requests.length,0);
  game.settings.music=50;sync();
  const deck=gains.findLast(g=>g.target===gains[6]);
  wash();wash();assert.equal(requests.length,1);assert.equal(requests[0].url,'art/pet-wash.mp3');
  requests[0].send();await new Promise(setImmediate);
  assert.equal(played.length,1);assert.equal(played[0].target.target,gains[1]);
  assert.ok(deck.gain.value<1);
  const volume=gains[1].gain.value;
  game.settings.music=25;sync();assert.ok(gains[1].gain.value<volume);
  fx.journey('petAgain',0,'孵化成功，请对比天赋');await new Promise(setImmediate);
  assert.equal(played.length,2);assert.equal(requests.length,1);
  assert.ok(played[0].cut<context.currentTime+.05);
  played[0].onended();assert.ok(deck.gain.value<1);
  played[1].onended();assert.equal(deck.gain.value,1);
});

test('关闭、后台、切页或静音可取消短曲，下载失败与迟到均不补播',async()=>{
  const {game,fx,sound,played,requests,context,sync,document}=studio();
  let pending=sound.petWash();requests[0].send(false);await pending;
  pending=sound.petWash();fx.cancelCue();requests[1].send();await pending;
  assert.equal(played.length,0);
  pending=sound.petWash();context.currentTime+=2;await pending;
  assert.equal(played.length,0);
  for(const [target,key,value] of [[game,'view','home'],[game.settings,'music',0],
    [game.state,'quiet',true],[document,'hidden',true]]){
    const old=target[key],count=played.length;
    await sound.petWash();assert.equal(played.length,count+1);
    target[key]=value;sync();
    if(key==='quiet'||key==='hidden')assert.equal(played.at(-1).cut,0);
    else assert.ok(played.at(-1).cut>0);
    await sound.petWash();assert.equal(played.length,count+1);
    target[key]=old;sync();
  }
});
