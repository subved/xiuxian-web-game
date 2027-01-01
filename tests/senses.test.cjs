'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const G=require('../world.js');
const source=file=>fs.readFileSync(require.resolve('../'+file+'.js'),'utf8');
const {scenes,sceneFor,scores,arrange}=require('../soundscape.js').YunSound;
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
  for(const f of ['motion','landscape','elements','combat-fx','rites','presentation'])vm.runInContext(source(f),scope);
  return {window,ctx,host,get drawn(){return commands.length},get trace(){return JSON.stringify(commands)},clear(){commands=[]},hide(){hidden=true},get connected(){return canvas.isConnected},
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
  assert.equal(parse({driver:'native'}).driver,'native');assert.equal(parse({driver:'other'}).driver,'pixi');
  assert.equal(pref.music,47);assert.equal(pref.ambient,0);assert.equal(pref.fps,30);
  assert.equal(pref.dungeonMusic,40);assert.equal(parse({dungeonMusic:101}).dungeonMusic,40);
  for(const level of [0,5,73,100]){
    const settings=parse({music:56,dungeonMusic:level});
    assert.equal(settings.music,56);assert.equal(settings.dungeonMusic,level);
  }
  assert.equal(parse({ui:0}).ding,0);assert.equal(parse({ui:0,ding:70}).ding,70);
  assert.equal(pref.weather,'auto');assert.equal(pref.quality,1);assert.ok(pref.eco);assert.equal(pref.shake,true);
  const weather=ui.window.YunScenery.weatherAt;
  assert.equal(weather('auto',900000),'mist');assert.equal(weather('snow',0),'snow');
});
test('八种场景配乐的谱面、循环时长和选曲条件',()=>{
  assert.equal(Object.keys(scenes).length,8);
  for(const [id,{bpm,parts,duration}] of Object.entries(scenes)){
    let secs=0;
    assert.ok(new Set(parts.map(p=>p[0])).size>=3);
    for(const [index,[theme]] of parts.entries()){
      const {notes,beats,chords}=scores[theme];
      assert.equal(beats,chords.length*2);
      assert.ok(notes.every(([,p,n])=>(!p||p>=48&&p<90)&&n>0));
      const section=arrange(id,index),voices=new Set();
      assert.equal(section.duration,beats*(60/bpm));secs+=section.duration;
      let t=0;
      for(const e of section.events){
        assert.ok(e.at>=t&&e.at<section.duration);
        assert.ok(e.pitch===0||e.pitch>=32&&e.pitch<=88);
        assert.ok(e.level>0&&e.level<1&&Math.abs(e.pan)<=1);
        t=e.at;voices.add(e.voice);
      }
      for(const voice of ['silk','bass','zheng','qin','xiao'])assert.ok(voices.has(voice),id+' '+theme+' '+voice);
    }
    assert.ok(Math.abs(duration-secs)<1e-6);
    const [min,max]=id==='home'?[240,360]:['study','travel','abyss'].includes(id)?[180,240]:[120,180];
    assert.ok(secs>=min&&secs<=max,id+' '+secs);
  }
  const s=G.fresh(0,()=>.5);
  assert.equal(sceneFor(s,'home'),'arrival');G.chooseRole(s,'female');
  assert.equal(sceneFor(s,'duo'),'boss');
  assert.equal(sceneFor(s,'wall'),'boss');assert.equal(sceneFor(s,'home'),'home');assert.equal(sceneFor(s,'sect'),'study');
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
    createGain(){const n={...node(),gain:param(),connect(target){this.target=target}};gains.push(n);return n}
    createDelay(){return {...node(),delayTime:param()}}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param()}}
    createBiquadFilter(){return node()}
    createOscillator(){return node()}
    createBufferSource(){const n={...node(),playbackRate:param(),start(t){this.at=t}};sources.push(n);return n}
    createBuffer(_,samples,rate){
      const values=new Float32Array(samples);clips.push(values);
      return {duration:samples/rate,getChannelData:()=>values};
    }
    async suspend(){this.state='suspended'}
    async resume(){this.state='running'}
    async close(){this.state='closed'}
  }
  const window={AudioContext},document={hidden:false};
  const env=vm.createContext({window,document,setInterval:f=>tasks.push(f),setTimeout:f=>f(),clearInterval(){},clearTimeout(){}});
  vm.runInContext('Math.random=()=>{throw Error("音频不可修改战斗随机序列")}',env);
  for(const f of ['orchestra','timbres','soundscape'])vm.runInContext(source(f),env);
  const bus=window.YunSound.create(),state=G.fresh(0,()=>.5);
  const o={music:60,ambient:28,battle:65,ui:53,ding:67,sleep:true};
  const request={state,settings:o,view:'home',paused:false};
  bus.sync(request);bus.offline('level');assert.equal(context,undefined);
  bus.interact(false);bus.sync(request);bus.interact(false);
  assert.equal(sources.filter(n=>n.buffer.duration===1.12).length,1);
  assert.equal(bus.info().playing,'arrival');assert.ok(sources.length>=2);
  const full=gains[1].gain.value,ui=gains[3].gain.value;
  context.currentTime=601;bus.sync(request);assert.ok(bus.info().reduceMix);
  assert.ok(gains[1].gain.value<full);assert.equal(gains[3].gain.value,ui);
  bus.interact(false);bus.sync(request);assert.equal(gains[1].gain.value,full);
  state.quiet=true;bus.sync(request);assert.equal(context.state,'suspended');
  const silenced=sources.length;
  bus.offline('gold');bus.hit('level','ding');assert.equal(sources.length,silenced);
  state.quiet=false;document.hidden=true;bus.sync(request);assert.equal(context.state,'suspended');
  document.hidden=false;bus.sync(request);assert.equal(context.state,'running');
  const first=sources.length;
  assert.ok(bus.hit('level','ding',.77));
  assert.equal(bus.hit('gold','ding'),false);assert.equal(bus.hit('tap'),false);
  assert.equal(sources.length,first+1);assert.equal(sources.at(-1).playbackRate.value,1);
  assert.ok(bus.hit('forgeWin','ui')); // A paid strike is separate from the rank-up.
  const strike=sources.at(-1);let cutoff;
  strike.stop=t=>cutoff=t;
  assert.equal(strike.buffer.duration,.96);
  assert.ok(bus.hit('forgeFail','ui'));
  assert.ok(cutoff>context.currentTime&&cutoff<context.currentTime+.03);
  assert.equal(sources.at(-1).buffer.duration,.57);
  context.currentTime+=.2;o.ui=0;bus.sync(request);
  assert.equal(bus.hit('forgeFail','ui'),false);
  assert.equal(bus.hit('forgeWin','ui'),false);o.ui=53;bus.sync(request);
  context.currentTime+=1;
  // Skipping a stone movie only fades the quarry bus's active voices.
  const otherVoice=sources.at(-1);
  otherVoice.stop=()=>assert.fail('跳过开石不应终止其他音效');
  assert.ok(bus.hit('oreJade','ding',.75,.12,undefined,'stone'));
  const stone=sources.at(-1);let stoneEnd;
  assert.equal(stone.at,context.currentTime+.12);
  stone.stop=t=>stoneEnd=t;
  bus.stopStone();
  assert.ok(stoneEnd>context.currentTime&&stoneEnd<context.currentTime+.03);
  otherVoice.stop=()=>{};context.currentTime+=.2;
  const ding=gains[5].gain.value;
  o.ding=0;bus.sync(request);assert.equal(gains[5].gain.value,0);
  assert.equal(bus.hit('level','ding'),false);assert.equal(bus.hit('gold'),false);
  assert.ok(bus.hit('forgeWin','ui'));
  assert.ok(bus.hit('tap'));assert.equal(gains[3].gain.value,ui);
  const buttonStart=sources.length;
  for(const key of ['page','close','select'])assert.equal(bus.hit(key,'ui'),false);
  assert.equal(sources.length,buttonStart);
  context.currentTime+=.055;assert.ok(bus.hit('page','ui'));
  assert.equal(sources.at(-1).playbackRate.value,1);
  assert.equal(sources.at(-1).buffer.duration,.046);
  context.currentTime+=.09;o.ui=0;bus.sync(request);
  assert.equal(bus.hit('select','ui'),false);o.ui=53;bus.sync(request);
  o.ding=67;bus.sync(request);assert.equal(gains[5].gain.value,ding);
  // An exploration track is quieter before both its dry output and its room send.
  // Other channels and the global music slider must retain their levels.
  const levels=()=>gains.slice(1,6).map(g=>g.gain.value);
  const other=levels(),deck=()=>gains.findLast(g=>g.target===gains[6]);
  const fight={...request,state:{...state,sex:'female',run:{z:2},repeat:true},view:'zones',boss:true};
  bus.sync(fight);assert.equal(bus.info().playing,'travel');
  assert.equal(deck().gain.value,.4);assert.deepEqual(levels(),other);
  const current=deck();
  o.dungeonMusic=23;bus.sync(fight);
  assert.equal(deck(),current);assert.equal(deck().gain.value,.23);
  context.currentTime+=3;bus.sync(fight);assert.equal(bus.info().playing,'boss');
  assert.equal(deck().gain.value,.23);assert.deepEqual(levels(),other);
  const route=(run,boss=false,extra={})=>({...fight,state:{...fight.state,run,repeat:false},boss,...extra});
  for(const [run,boss,id] of [[null,false,'travel'],[{z:6},false,'abyss'],[{z:9},true,'thunder']]){
    bus.sync(route(run,boss));assert.equal(bus.info().playing,id);assert.equal(deck().gain.value,.23);
  }
  for(const run of [{trial:8,z:9},{tower:1,z:4},{vow:1,z:0}]){
    bus.sync(route(run,true));assert.equal(deck().gain.value,1);
  }
  bus.sync(route({z:0},false,{showcase:true}));assert.equal(deck().gain.value,1);
  o.dungeonMusic=0;bus.sync(fight);assert.equal(bus.info().playing,'');assert.ok(bus.info().dungeonMuted);
  assert.deepEqual(levels(),other);
  bus.sync({...fight,view:'home'});assert.equal(bus.info().playing,'home');assert.equal(deck().gain.value,1);
  // World encounters remain audible with a muted background dungeon, even
  // before the 2.4 second repeat grace period. Menu navigation restores study.
  const duo={...fight,view:'duo'};
  bus.sync(duo);assert.equal(bus.info().playing,'boss');assert.equal(deck().gain.value,1);
  const beforeWave=sources.length;
  bus.worldCombat({kind:'boss',legendName:'雷击',contact:.46,actors:[{hit:true,taken:6},{hit:true,taken:9}]},
    {voyage:true,seconds:.59,target:9});
  assert.equal(sources.length,beforeWave+2);
  context.currentTime+=2;
  const world={...fight,view:'world'};
  bus.sync(world);assert.equal(bus.info().playing,'boss');assert.equal(deck().gain.value,1);
  assert.equal(bus.info().dungeonMuted,false);
  const round={actors:[{hit:true,taken:18}],damage:26,chargeMove:{kind:'strike'}};
  const opts={seconds:.867,school:4,target:8,armed:true};
  const start=sources.length;
  bus.worldCombat(round,opts);assert.equal(sources.length,start+3);
  // Each failed break plays one boss-specific warning and one contact,
  // even when all five slots are struck. Old encounters have no warning.
  const heavy=(target,version=135,taken=18)=>{
    context.currentTime+=2;
    const at=sources.length;
    bus.worldCombat({kind:'heavy',contact:.46,before:{legend:{omens:{version}}},
      actors:Array.from({length:5},()=>({hit:true,taken}))},{target,seconds:1});
    return sources.slice(at);
  };
  const old=heavy(8,133),warn=new Set();
  assert.equal(old.length,1);
  for(const target of [8,0,1,2,3,4,5,6]){
    const pair=heavy(target);
    assert.equal(pair.length,2);warn.add(pair[0].buffer);
    assert.ok(pair[0].at<pair[1].at);
    assert.equal(pair[1].at,context.currentTime+.46);
    assert.equal(pair[1].buffer,old[0].buffer);
  }
  assert.equal(warn.size,8);
  assert.notEqual(heavy(4,135,0)[1].buffer,old[0].buffer);
  context.currentTime+=2;
  o.battle=0;bus.sync(world);const silent=sources.length;bus.worldCombat(round,opts);
  assert.equal(heavy(8).length,0);
  assert.equal(sources.length,silent);assert.equal(bus.info().playing,'boss');
  o.battle=65;bus.sync({...world,view:'bonds'});assert.equal(bus.info().playing,'study');
  o.dungeonMusic=40;bus.sync({...request,preview:'travel'});assert.equal(deck().gain.value,.4);
  bus.sync({...request,preview:'study'});assert.equal(deck().gain.value,1);
  o.dungeonMusic=100;bus.sync(fight);assert.equal(deck().gain.value,1);
  o.music=0;bus.sync(fight);assert.equal(bus.info().playing,'');assert.equal(gains[1].gain.value,0);
  o.music=60;bus.sync(request);assert.deepEqual(levels(),other);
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
  for(const k of ['music','battle','ui','ambient','ding'])o[k]=0;
  bus.sync(request);assert.ok(gains.slice(1,6).every(g=>!g.gain.value));
  bus.destroy();assert.equal(context.state,'closed');
});
test('无 Web Audio 环境可继续游玩，未授权播放时不建声音图',()=>{
  const ctx=vm.createContext({window:{},document:{hidden:false}});
  for(const f of ['orchestra','timbres','soundscape'])vm.runInContext(source(f),ctx);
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
test('强化失败音效和成功音效不同，短促衰减，无削波且不使用游戏随机数',()=>{
  const window={},env=vm.createContext({window});
  vm.runInContext('Math.random=()=>{throw Error("不应使用游戏随机数")}',env);
  vm.runInContext(source('timbres'),env);
  const {rate,material}=window.YunTimbres;
  const a=material('forgeFail');
  assert.ok(a.length<rate*.8&&a.length>rate*.25);
  assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.equal(a[0],0);assert.equal(Math.abs(a.at(-1)),0);
  const energy=t=>a.slice(t*rate,(t+.04)*rate).reduce((n,x)=>n+x*x,0);
  assert.ok(energy(0)>energy(.1)&&energy(.1)>energy(.25)&&energy(.25)>0);
  for(const other of ['forge','forgeWin','tap'])assert.notDeepEqual(a.slice(0,256),material(other).slice(0,256));
});
test('强化成功独立金属击响比失败余音更长，平滑收尾且不影响随机数',()=>{
  const window={},env=vm.createContext({window});
  vm.runInContext('Math.random=()=>{throw Error("不应使用游戏随机数")}',env);
  vm.runInContext(source('timbres'),env);
  const {rate,material}=window.YunTimbres,a=material('forgeWin');
  assert.ok(a.length>rate*.8&&a.length<=rate);
  assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
  assert.equal(a[0],0);assert.equal(Math.abs(a.at(-1)),0);
  assert.ok(a.slice(0,rate*.01).some(x=>Math.abs(x)>.65));
  const power=(clip,t)=>clip.slice(t*rate,(t+.04)*rate).reduce((n,x)=>n+x*x,0);
  assert.ok(power(a,0)>power(a,.18)&&power(a,.18)>power(a,.4)&&power(a,.4)>power(a,.85));
  assert.ok(power(a,.4)>power(material('forgeFail'),.4)*10);
  for(const k of ['forge','level','forgeFail'])assert.notDeepEqual(a.slice(0,512),material(k).slice(0,512));
});
for(const win of [false,true])test('强化'+(win?'成功':'失败')+'演出清除上一击，跟随操作音量、静音、动态效果、震屏及省电设置',()=>{
  const {document}=require('linkedom').parseHTML('<html><body><dialog id="rite"></dialog><div id="popup"><div id="insideNote"></div></div></body></html>');
  const window={YunScenery:{}},env=vm.createContext({window,document});
  vm.runInContext('Math.random=()=>{throw Error("特效消耗了游戏随机数")}',env);
  vm.runInContext(source('rites'),env);
  const note=document.getElementById('insideNote'),sounds=[];
  const settings={particles:.75,shake:true,eco:false,ui:45};
  const prefs={settings,state:{quiet:false},reduced:false};
  const rites=window.YunRites.create({read:()=>prefs,sound:{hit:(k,ch)=>sounds.push([k,ch])}});
  function show(){
    const label=win?'强化成功':'强化失败';
    note.textContent=label;
    rites.forgeResult('<i class="sigil"></i>',win);
    assert.equal(note.textContent,label);
    assert.ok(note.querySelectorAll('.forgeEmbers').length<=1);
  }
  show();assert.deepEqual(sounds,[[win?'forgeWin':'forgeFail','ui']]);
  assert.equal(!!note.querySelector('.gilded'),win);
  assert.ok(note.querySelector('.forgeEmbers.recoil .sigil'));
  assert.equal(note.querySelectorAll('.cinder').length,14);
  settings.ui=0;settings.shake=false;show();assert.equal(sounds.length,1);assert.equal(note.querySelector('.recoil'),null);
  settings.ui=45;prefs.state.quiet=true;settings.eco=true;show();
  assert.equal(sounds.length,1);assert.ok(note.querySelector('.sigil'));assert.equal(note.querySelector('.cinder'),null);
  prefs.state.quiet=false;prefs.reduced=true;show();assert.equal(sounds.length,2);assert.equal(note.children.length,0);
  prefs.reduced=false;prefs.paused=true;show();assert.equal(sounds.length,2);assert.equal(note.children.length,0);
});
test('四种提示音是独立的单击声，起音短、余音衰减、无削波',()=>{
  const voices=require('../timbres.js').YunTimbres,{cues}=require('../soundscape.js').YunSound;
  const samples=new Map(cues.map(([label,key])=>[label,voices.material(key)]));
  const rate=voices.rate;
  const energy=(a,ms)=>a.slice(ms*rate/1000,(ms+40)*rate/1000).reduce((t,v)=>t+v*v,0);
  assert.deepEqual([...samples.keys()],['升级','领奖','神装','破境']);
  for(const a of samples.values()){
    assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
    assert.ok(a.slice(0,rate*.01).some(x=>Math.abs(x)>.5));
    assert.ok(energy(a,0)>energy(a,100)&&energy(a,100)>energy(a,240));
    assert.equal(a[0],0);assert.equal(Math.abs(a.at(-1)),0);
  }
  assert.ok(samples.get('升级').length>samples.get('领奖').length);
  assert.equal(new Set([...samples.values()].map(a=>a.length)).size,4);
});
test('音色线程和本地备用合成完全相同，双声道混响独立，音源不消耗战斗随机数',()=>{
  const V=require('../timbres.js').YunTimbres;
  let packet;
  const self={postMessage:data=>packet=data};
  const scope=vm.createContext({self,importScripts(){}});
  vm.runInContext('Math.random=()=>{throw Error("禁止使用全局随机数")}',scope);
  vm.runInContext(source('timbres'),scope);
  self.onmessage({data:{sampleRate:48000}});
  assert.equal(Object.keys(packet.bank).length,11);
  for(const [key,raw] of Object.entries(packet.bank)){
    assert.ok(Buffer.from(raw.buffer).equals(Buffer.from(V.material(key).buffer)),key);
  }
  assert.equal(packet.room.length,2);
  assert.ok(!Buffer.from(packet.room[0].buffer).equals(Buffer.from(packet.room[1].buffer)));
  for(const a of packet.room)assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
});
test('所有场景的每个段落都可渲染，手机端的同时发声数有界',()=>{
  const {roots,material,tune,rate}=require('../timbres.js').YunTimbres;
  const buf=new Map();
  for(const [id,scene] of Object.entries(scenes)){
    let end=[],at=0,peak=0;
    for(let i=0;i<scene.parts.length*2;i++){
      const {events,duration}=arrange(id,i%scene.parts.length);
      for(const e of events){
        if(!buf.has(e.voice))buf.set(e.voice,material(e.voice));
        const actual=buf.get(e.voice).length/rate;
        const len=e.pitch?Math.min(actual*tune(roots[e.voice])/tune(e.pitch),e.len+(['xiao','silk'].includes(e.voice)?.09:.58)):actual;
        assert.ok(Number.isFinite(len)&&len>0&&len<=4.5);
        end=end.filter(t=>t>at+e.at);end.push(at+e.at+len);
        peak=Math.max(peak,end.length);
      }
      at+=duration;
    }
    assert.ok(peak<=32,id+' · '+peak);
  }
});

test('界面点击、翻页、关闭和确认各有独立短音，首毫秒内起峰且无削波或长尾',()=>{
  const {material,rate,buttonKeys}=require('../timbres.js').YunTimbres;
  const sizes={tap:36,page:46,close:40,select:50};
  assert.deepEqual(buttonKeys,Object.keys(sizes));
  const transients=new Set();
  for(const key of buttonKeys){
    const data=material(key);
    assert.equal(data.length,rate*sizes[key]/1000,key);
    assert.deepEqual(data,material(key));
    assert.equal(data[0],0);assert.equal(Math.abs(data.at(-1)),0);
    assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<.9));
    assert.ok(data.slice(0,rate/1000).some(x=>Math.abs(x)>.7));
    const energy=a=>a.reduce((total,x)=>total+x*x,0);
    assert.ok(energy(data.slice(0,rate*.02))>energy(data)*.98,key);
    transients.add(Buffer.from(data.slice(0,128).buffer).toString('base64'));
  }
  assert.equal(transients.size,4);
});
test('五行合参十五式、十组连招、蒸腾两态与剑影追击有独立动效，可在低画质与三倍速收尾',()=>{
  const ui=studio(),fx=ui.window.YunElements;
  const cases=Object.keys(G.duos).map(chain=>({chain}));
  cases.push({chain:'34',hot:true},{chain:'echo'});
  for(let i=0;i<5;i++)for(let j=i;j<5;j++)cases.push({link:G.resonance([i*3,j*3+1])});
  const a={x:66,y:80,r:45},b={x:249,y:80,r:55};
  assert.equal(cases.length,27);
  for(const small of [false,true]){
    const seen=new Set();
    for(const arts of cases){
      Object.freeze(arts);ui.reset();
      assert.ok(fx.visible(arts));assert.ok(fx.label(arts));
      fx.paint(ui.ctx,arts,0,a,b,small);fx.paint(ui.ctx,arts,1,a,b,small);
      assert.equal(ui.drawn,0);
      for(const t of [.19,.43,.68])fx.paint(ui.ctx,arts,t,a,b,small);
      assert.ok(ui.drawn>12,fx.label(arts));seen.add(ui.trace);
      ui.reset();
      const speed=small?3:1;
      ui.window.YunFX.play(ui.host,{event:{arts,skill:arts.chain==='echo'?'普攻':'万剑归宗',damage:777},
        speed,quality:small?0:2});
      for(const t of [100,260,440,680])ui.advance(t/speed);
      assert.ok(ui.trace.includes(fx.label(arts)));
      ui.advance(1060/speed);assert.ok(!ui.connected);
    }
    assert.equal(seen.size,cases.length);
  }
  for(let i=0;i<5;i++){
    ui.reset();fx.paint(ui.ctx,{pulse:i},.5,a,b);assert.ok(ui.drawn>10);
  }
  ui.reset();fx.paint(ui.ctx,{},.6,a,b);assert.equal(ui.drawn,0);
});
test('窄屏实战的连招名、暴击数字与归元回复分行显示，数字不越过各自半场',()=>{
  const ui=studio(),arts=Object.freeze({chain:'03',link:G.resonance([1,21])});
  ui.host.id='liveArena';
  for(const width of [280,352]){
    const rect=ui.host.getBoundingClientRect;
    ui.host.getBoundingClientRect=()=>({...rect(),width});
    ui.host.querySelector=sel=>({getBoundingClientRect:()=>({left:sel.includes('enemy')&&!sel.includes(':not')?width*.75-50:width*.25-50,top:15,width:100,height:100})});
    ui.reset();ui.window.YunFX.play(ui.host,{event:{skill:'冰封千里',school:3,heal:613012,damage:26843121,critical:true,arts},equipped:[false,false,true]});
    ui.advance(335);
    const trace=JSON.parse(ui.trace),title=trace.findIndex(v=>v[0]==='fillText'&&v[1].includes('流光'));
    assert.ok(title>=0);
    const base=trace.slice(0,title).filter(x=>x[0]==='translate').at(-1)[2];
    const numbers=trace.filter(x=>x[0]==='fillText'&&x[1].includes('万'));
    assert.equal(numbers.length,2);
    for(const [,,x,y,max] of numbers){
      assert.ok(y-base>22);assert.ok(max<width/2&&x-max/2>=0&&x+max/2<=width);
    }
    ui.advance(1100);
  }
});

test('世界首领的 25 门主动功法在精彩观战、常速和五行连招时直接使用组队时钟绘制',()=>{
  const ui=studio(),from={x:98,y:590,r:55},to={x:361,y:190,r:160};
  for(const small of [false,true]){
    const variants=new Set();
    for(const skill of G.spells){
      ui.reset();
      const paint=ui.window.YunFX.worldSpell(ui.ctx,skill,small,small ? .2 : 1,true);
      paint(0,from,to,false);assert.equal(ui.drawn,0);
      for(const t of [.1,.28,.35,.53,.7])paint(t,from,to,small);
      assert.ok(ui.drawn>20,skill.name);variants.add(ui.trace);
      ui.clear();paint(.85,from,to,false);assert.equal(ui.drawn,0);
    }
    assert.equal(variants.size,25);
  }
});

test('九霄雷狱的三束雷击交错入场，所有动画帧的圆弧半径均合法',()=>{
  const ui=studio(),source={x:56,y:440,r:44},target={x:186,y:120,r:100};
  for(const small of [false,true]){
    let arcs=0;
    const ctx=new Proxy(ui.ctx,{get:(c,k)=>k==='arc'?((x,y,r)=>{arcs++;assert.ok(Number.isFinite(r)&&r>=0)}):c[k]});
    const paint=ui.window.YunFX.worldSpell(ctx,G.spells.find(spell=>spell.name==='九霄雷狱'),small,.7,true);
    for(let j=0;j<=100;j++)paint(j/100,source,target,small);
    assert.ok(arcs>100);
  }
});
