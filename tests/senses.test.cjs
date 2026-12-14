'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const G=require('../world.js');
const source=file=>fs.readFileSync(require.resolve('../'+file+'.js'),'utf8');
const {scenes,sceneFor,scores}=require('../soundscape.js').YunSound;
const studio=()=>{
  let now=0,frame,commands=[],hidden=false;
  const window={Yun:G};
  const text=value=>({width:value.length*8});
  const gradient={addColorStop(){}};
  const ctx=new Proxy({globalAlpha:1,measureText:text,createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{
    get(target,k){
      if(k in target)return target[k];
      return (...args)=>{
        for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),String(k));
        commands.push([k,...args]);
      };
    }
  });
  const canvas={isConnected:true,getContext:()=>ctx,remove(){this.isConnected=false},setAttribute(){}};
  const document={get hidden(){return hidden},createElement:()=>canvas};
  const box=(left,width=85)=>({dataset:{},getBoundingClientRect:()=>({left,top:0,width,height:160})});
  const host={...box(0,352),querySelector:sel=>sel==='.combatFx'?null:box(sel.includes('enemy')&&!sel.includes(':not')?211:26),append(){canvas.isConnected=true}};
  const scope=vm.createContext({window,document,Path2D:class {constructor(d){assert.ok(!/NaN|undefined|Infinity/.test(d))}},matchMedia:()=>({matches:false}),
    performance:{now:()=>now},requestAnimationFrame:cb=>frame=cb,devicePixelRatio:2});
  vm.runInContext('Math.random=()=>{throw Error("特效消耗了游戏随机数")}',scope);
  for(const f of ['landscape','combat-fx','rites','presentation'])vm.runInContext(source(f),scope);
  return {window,ctx,host,get drawn(){return commands.length},clear(){commands=[]},hide(){hidden=true},get connected(){return canvas.isConnected},
    advance(t){now=t;if(frame){const call=frame;frame=null;call(now)}},
    reset(){now=0;commands=[];frame=null}};
};
test('五宗全部功法在 1 倍和 3 倍有独立路径，帧在下一回合前停止且不改动结算',()=>{
  const ui=studio();
  for(const speed of [1,3]){
    const variants=new Set();
    for(const sp of [...G.spells,{name:'御剑追击',school:0},{name:'普攻'}]){
      ui.reset();
      const event=Object.freeze({damage:3742,skill:sp.name,school:sp.school,heal:11,incoming:76,
        critical:true,stun:!!sp.stun,burning:!!sp.burn,guard:!!sp.guard,reflected:!!sp.reflect});
      ui.window.YunFX.play(ui.host,{event,speed,quality:speed===1?2:0});
      for(let i=1;i<9;i++)ui.advance(i*(speed===1?95:33));
      assert.ok(ui.drawn>10,sp.name);variants.add(ui.drawn);
      ui.advance(1050/speed);assert.ok(!ui.connected);
    }
    assert.ok(variants.size>=20);
  }
  for(const sp of G.spells)assert.ok(source('combat-fx').includes("case '"+sp.name+"'"));
});
test('神装、反震、破盾、击败光柱与退到后台均能收尾',()=>{
  const ui=studio();
  for(const type of ['酸毒','寒霜','蚀魂','雷霆','斩击']){
    ui.reset();
    ui.window.YunFX.play(ui.host,{event:{boss:true,counter:type,skill:'普攻',incoming:17,damage:43,heal:5,blocked:10,shatter:true},
      speed:3,gear:5,equipped:[true,true,true,true],defeated:true,drop:true});
    for(const tick of [50,100,170,220,290,350])ui.advance(tick);
    assert.ok(!ui.connected);
  }
  ui.reset();ui.window.YunFX.play(ui.host,{preview:2});ui.advance(40);ui.hide();ui.advance(150);assert.ok(!ui.connected);
});
test('九境演出覆盖两种角色与全部阶段，不生成非法坐标',()=>{
  const ui=studio(),rites=ui.window.YunRites;
  assert.equal(rites.names.length,9);assert.equal(rites.benefits.length,9);
  for(let k=0;k<9;k++)for(const female of [false,true])for(const t of [0,.14,.49,.58,.81,1]){
    ui.clear();rites.paint(ui.ctx,336,530,t,k,female);assert.ok(ui.drawn>60);
  }
});
test('影音偏好非法值回退，画质、天气与帧率不写入角色',()=>{
  const ui=studio(),parse=ui.window.YunPresentation.settings;
  const pref=parse({music:120,ambient:0,ui:-1,battle:40,shake:'true',eco:true,fps:120,quality:5,weather:'bad'});
  assert.equal(pref.music,47);assert.equal(pref.ambient,0);assert.equal(pref.fps,30);
  assert.equal(pref.weather,'auto');assert.equal(pref.quality,1);assert.ok(pref.eco);assert.equal(pref.shake,true);
  const weather=ui.window.YunScenery.weatherAt;
  assert.equal(weather('auto',900000),'mist');assert.equal(weather('snow',0),'snow');
});
test('八种场景配乐的谱面、循环时长和选曲条件',()=>{
  assert.equal(Object.keys(scenes).length,8);
  for(const [id,[,,tempo,,score,n]] of Object.entries(scenes)){
    const secs=scores[score].reduce((v,[note,beats])=>{assert.ok((note===0||note>=48&&note<90)&&beats>0);return v+beats},0)*60/tempo*n;
    const [min,max]=id==='home'?[240,360]:['study','travel','abyss'].includes(id)?[180,240]:[120,180];
    assert.ok(secs>=min&&secs<=max,id+' '+secs);
  }
  const s=G.fresh(0,()=>.5);
  assert.equal(sceneFor(s,'home'),'arrival');G.chooseRole(s,'female');
  assert.equal(sceneFor(s,'home'),'home');assert.equal(sceneFor(s,'sect'),'study');
  s.run={z:0};assert.equal(sceneFor(s,'zones'),'travel');assert.equal(sceneFor(s,'zones',true),'boss');
  s.run.z=7;assert.equal(sceneFor(s,'zones'),'abyss');
  s.run.trial=6;assert.equal(sceneFor(s,'zones',true),'trial');
  s.run.trial=8;assert.equal(sceneFor(s,'zones',true),'thunder');
});


test('声音只能在交互后启动，隐藏、静音和长时间挂机时音量状态正确',()=>{
  const sources=[],gains=[],clips=[],tasks=[];
  const param=()=>({value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(v){this.value=v},setValueAtTime(v){this.value=v}});
  const node=()=>({connect(){},disconnect(){},start(){},stop(){},frequency:param(),Q:param()});
  let context;
  class AudioContext{
    constructor(){this.destination=node();this.state='running';this.currentTime=0;context=this}
    createGain(){const n={...node(),gain:param()};gains.push(n);return n}
    createDelay(){return {...node(),delayTime:param()}}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param()}}
    createBiquadFilter(){return node()}
    createOscillator(){return node()}
    createBufferSource(){const n={...node(),playbackRate:param()};sources.push(n);return n}
    createBuffer(_,samples,rate){
      const values=new Float32Array(samples);clips.push(values);
      return {duration:samples/rate,getChannelData:()=>values};
    }
    async suspend(){this.state='suspended'}
    async resume(){this.state='running'}
    async close(){this.state='closed'}
  }
  const window={AudioContext},document={hidden:false};
  const env=vm.createContext({window,document,setInterval:f=>tasks.push(f),setTimeout:f=>f(),clearInterval(){}});
  vm.runInContext('Math.random=()=>{throw Error("音频不可修改战斗随机序列")}',env);
  vm.runInContext(source('soundscape'),env);
  const bus=window.YunSound.create(),state=G.fresh(0,()=>.5);
  const o={music:60,ambient:28,battle:65,ui:53,sleep:true};
  const request={state,settings:o,view:'home',paused:false};
  bus.sync(request);assert.equal(context,undefined);bus.interact(false);bus.sync(request);
  assert.equal(bus.info().playing,'arrival');assert.ok(sources.length>=2);
  const full=gains[1].gain.value,ui=gains[3].gain.value;
  context.currentTime=601;bus.sync(request);assert.ok(bus.info().reduceMix);
  assert.ok(gains[1].gain.value<full);assert.equal(gains[3].gain.value,ui);
  bus.interact(false);bus.sync(request);assert.equal(gains[1].gain.value,full);
  state.quiet=true;bus.sync(request);assert.equal(context.state,'suspended');
  state.quiet=false;document.hidden=true;bus.sync(request);assert.equal(context.state,'suspended');
  document.hidden=false;bus.sync(request);assert.equal(context.state,'running');
  const count=sources.length;
  for(const k of Object.keys(scenes)){
    context.currentTime+=3;bus.sync({...request,preview:k});assert.equal(bus.info().playing,k);
    for(let i=0;i<8;i++){context.currentTime+=.5;tasks[0]()}
  }
  for(let i=0;i<5;i++)bus.combat({skill:'功法',school:i,heal:15,critical:true,incoming:40},3,{gear:5,charge:true});
  assert.ok(sources.length>count+24);
  for(const clip of clips){
    assert.ok(clip.every(v=>Number.isFinite(v)&&Math.abs(v)<2.5));
    assert.ok(clip.some(v=>Math.abs(v)>.01));
  }
  for(const k of ['music','battle','ui','ambient'])o[k]=0;
  bus.sync(request);assert.ok(gains.slice(1,5).every(g=>!g.gain.value));
  bus.destroy();assert.equal(context.state,'closed');
});
test('无 Web Audio 环境可继续游玩，未授权播放时不建声音图',()=>{
  const ctx=vm.createContext({window:{},document:{hidden:false}});
  vm.runInContext(source('soundscape'),ctx);
  const a=ctx.window.YunSound.create();
  a.interact(true);assert.equal(a.info().state,'waiting');
  a.interact(false);a.hit('blade');a.sync({state:G.fresh(0),settings:{}});assert.ok(a.info().miss);
});
test('同一场地连续施法只创建一层特效，旧帧不能清掉新招式',()=>{
  let created=0,removed=0;
  const frames=[],window={};
  const ctx=new Proxy({},{get:()=>()=>{}});
  const canvas={getContext:()=>ctx,setAttribute(){},remove(){removed++;this.isConnected=false}};
  const host={getBoundingClientRect:()=>({left:0,top:0,width:180,height:90}),querySelector:()=>host,
    append(c){c.parentNode=host;c.isConnected=true}};
  const document={hidden:false,createElement(){created++;return canvas}};
  vm.runInNewContext(source('combat-fx'),{window,document,matchMedia:()=>({matches:false}),
    devicePixelRatio:3,requestAnimationFrame:fn=>frames.push(fn),performance:{now:()=>0}});
  window.YunFX.play(host,{preview:2,quality:2});
  assert.equal(canvas.width,360);
  window.YunFX.play(host,{preview:1,quality:0});
  assert.equal(canvas.width,180);assert.equal(created,1);
  frames.shift()(1500);assert.equal(removed,0);
  frames.shift()(1500);assert.equal(removed,1);
});
