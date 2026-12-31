'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js')),B=G.Bonds;
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
function setup(fps=60,active,speed=3,withSound=false,partySize=5,{eco=false,reduced=false,voyage=false}={}){
  const start=1700000000000;
  const s=G.fresh(start,()=>.4);
  G.chooseRole(s,'male','行舟');s.lv=80;s.auto=false;s.speed=speed;s.reduced=reduced;
  if(active){for(const id of active)s.known[id]=5;s.active=active}
  // Protective gear plus the healing loadout can survive all 30 counters.
  s.paths.style=2;s.paths.mastery[2]=10;s.sect=2;
  for(const id of [1,2]){
    s.equip[id]=G.makeGear(s,9,id,4,()=>.5);s.equip[id].forge=12;
  }
  for(const i of [0,2,5,8].slice(0,partySize-1)){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:255,chapter:3});B.join(s,i);
  }
  if(voyage){
    s.clears[0]=1;B.meet(s,20);G.Atlas.handle(s,'join',0);G.start(s,0);
    G.TravelLog.tick(s,3600000);
    G.finish(s,'leave');s.result=null;
  }
  const main='yunxiu.save.v3',storage={[main]:JSON.stringify(s)};
  const {document,Event}=parseHTML(read('index.html'));
  const get=q=>document.querySelector(q);
  for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.open=true;d.close=()=>d.open=false}
  const urls=[],poses=new Map(),timeouts=[];
  let now=0,interval,step,frame,settings={name:'高清',fps,shake:true,quality:1,dpr:1.5,preset:-1,particles:.75,eco};
  const window={Yun:G,devicePixelRatio:3,addEventListener(){},Image:class {
    set src(url){
      urls.push(url);this.url=url;this.naturalHeight=336;this.naturalWidth=url.includes('/bonds/b')?1008:url.includes('/bonds/a')?1248:1344;this.onload();
    }
  }};
  const canvas=document.createElement('canvas').constructor.prototype;
  Object.defineProperties(canvas,{clientWidth:{configurable:true,get:()=>360},clientHeight:{configurable:true,get:()=>180}});
  canvas.getContext=function(){
    const node=this;
    const grad={addColorStop(){}};
    return new Proxy({createRadialGradient:()=>grad,createLinearGradient:()=>grad,
      drawImage(img,x,y,w){
        if(img.url?.includes('bonds/b6.'))node.pose=x/w;
        if(img.pose!==undefined&&node.className==='partySky'){
          const turn=window.YunBattle.scenes.current().testTurn;
          if(!poses.has(turn))poses.set(turn,new Set());
          poses.get(turn).add(img.pose);
        }
      }},{get:(g,k)=>g[k]||(()=>{})});
  };
  const context=vm.createContext({document,window,devicePixelRatio:3,Date:class extends Date {static now(){return start+Math.floor(now)}},
    performance:{now:()=>now},setInterval(fn,ms){interval=fn;step=ms},
    localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},
    requestAnimationFrame:fn=>{frame=fn},setTimeout:(fn,t)=>timeouts.push([now+t,fn]),clearTimeout(){}});
  const audio={views:[],hits:[],rounds:[]};
  const load=f=>vm.runInContext(read(f+'.js'),context);
  if(withSound){
    Object.assign(context,{matchMedia:()=>({matches:false}),navigator:{}});
    window.YunRuntime={createQuality:()=>({current:()=>settings,sample(){},input(){}})};
    window.YunRites={create:()=>({active:()=>false,power(){}})};
    window.YunSound={create:()=>({
      hit:k=>audio.hits.push(k),sync:r=>audio.views.push(r.view),info:()=>({}),interact(){},pause(){},
      worldCombat:(e,o)=>audio.rounds.push([e,o])
    })};
  }
  for(const f of ['motion','landscape','battle','elements','alliance','journey','alchemy','duo-ui','friends'])load(f);
  if(withSound){load('combat-fx');load('presentation')}
  load('game');
  const ctrl=window.YunBattle;ctrl.select('native');
  const scene=()=>ctrl.scenes.current();
  const state=()=>G.readSave(storage[main]);
  const click=(name,id=0)=>{
    const q=name.startsWith('#')||name.startsWith('[')?name:'[data-a="y-'+name+'"][data-id="'+id+'"]';
    const el=get('#popup')?.open?get('#popup '+q):get(q);
    assert.ok(el&&!el.disabled,q);el.dispatchEvent(new Event('click',{bubbles:true}));
  };
  if(voyage){click('#nav-zones');click('duo',3)}else{click('#nav-party');click('page',4)}
  let next=step;
  if(!withSound)window.YunScenery.start(()=>({view:'bonds',state:s,settings,reduced,paused:false,modal:''}));
  const events=[];
  const mount=ctrl.scenes.mount;
  ctrl.scenes.mount=room=>{
    const send=room.dispatch;
    room.dispatch=(e,quick)=>{events.push(e);room.testTurn=e.turn;send(e,quick)};
    return mount(room);
  };
  function tick(ms,render=true){
    const end=now+ms;
    do{
      now=Math.min(end,now+(render?1000/60:step));
      if(now>=next){interval();next+=step}
      for(let i=timeouts.length-1;i>=0;i--)if(timeouts[i][0]<=now)timeouts.splice(i,1)[0][1]();
      if(render&&frame){const fn=frame;frame=null;fn(now)}
    }while(now<end);
  }
  return {audio,ctrl,scene,click,get,state,tick,poses,events,urls,art:window.YunScenery,motion:window.YunMotion,settings};
}
test('V20.65 旧战斗恢复对照，70 组挂机、280 场试炼与 2604 个结算回合',()=>{
  assert.deepEqual(require('./combat-equivalence.cjs').compare(base,true),{
    duels:280,rounds:2604,checksum:'84b7e6a6c5c38dccab747906e261ae9dc11ca8ee83a3c4fd439da8a7f8050f4f'
  });
});
test('V20.65 新战斗对照，70 组挂机、280 场试炼与 2520 个结算回合',()=>{
  assert.deepEqual(require('./combat-equivalence.cjs').compare(base),{
    duels:280,rounds:2520,checksum:'ed6d8236e727829c4c48eace3f1affdcb2b065a4e3aee101a297417bd2f77c82'
  });
});
for(const fps of [30,60])for(const quick of [false,true]){
  test('首领反击逐轮可见，保留画布、队伍与控件 '+fps+' FPS '+(quick?'精彩观战':'常速'),()=>{
    // 灵藤护心 keeps this visual fixture alive through the last skill.
    const t=setup(fps,[3,5,17],quick?3:1),{click,get,tick,scene}=t;
    click('prep',6);click('begin',6);
    assert.equal(get('[data-a=y-pace]').textContent,'精彩观战');
    if(!quick)click('pace');
    const sky=get('.partySky'),line=get('.yLineup'),label=get('#yComboLabel');
    assert.ok(label);assert.equal(get('[data-a="y-fast"]'),null);
    tick(2900);assert.equal(sky.width,810);assert.equal(sky.height,405);
    assert.equal(label,get('#yComboLabel'));
    finishScene(t,quick?76000:120000);
    assert.equal(t.events.length,30);assert.ok(t.events.some(e=>e.combo));
    assert.equal(get('#yRound').textContent,'第 30 / 30 轮');
    const strikes=t.events.filter(e=>e.reply>=0);
    assert.equal(strikes.length,30);
    const failed=t.state().bonds.raid.legend.omens.records.filter(r=>!r.broken);
    assert.ok(failed.some(r=>r.round>24));
    assert.deepEqual(t.events.flatMap(e=>e.steps.filter(a=>a.kind==='heavy').map(a=>a.turn)),failed.map(r=>r.round));
    for(const e of strikes)assert.ok(t.poses.get(e.turn)?.has(1),'missing counter '+e.turn);
    assert.equal(t.state().bonds.medals,B.prize(t.state().bonds.raid));
    assert.ok(sky===get('.partySky'));assert.ok(line===get('.yLineup'));
    assert.ok(scene().sleeping);click('finish');assert.equal(scene(),undefined);
    assert.ok(!get('.partySky'));
  });
}
function benchmark(click){
  click('#settingsButton');click('[data-a=fx-graphic]');
  click('[data-a=fx-look][data-id="0"]'); // The cache assertion uses the full-body atlas.
  click('[data-a=y-report]');click('bench');
}
test('测试场景隔离未完成的真实首领战，离开不额外结算，再次回到战斗自动继续',()=>{
  const {get,click,scene,state,tick,ctrl}=setup(60,undefined,3,true);
  click('prep',6);click('begin',6);tick(2050);
  assert.ok(!get('[data-a=y-run]')&&!get('[data-a=y-step]'));
  const before=state().bonds;assert.ok(before.raid.turn>0&&!before.raid.status);
  click('page',4);benchmark(click);
  assert.ok(scene().bench);tick(2200);
  assert.equal(get('[data-a=y-fast]').textContent,'快进 ×2');
  click('fast');tick(6000);
  assert.ok(scene().fast);
  assert.equal(get('[data-a=y-fast]').textContent,'恢复常速');
  assert.equal(state().speed,3);
  assert.match(get('#benchStats').textContent,/FPS/);
  assert.deepEqual(state().bonds.raid,before.raid);
  click('stopBench');assert.equal(ctrl.profile.read().active,false);
  assert.equal(scene(),undefined);click('close');click('page',7);tick(2000);
  assert.equal(state().bonds.worldDay,before.worldDay);
  assert.ok(state().bonds.raid.turn>before.raid.turn);
});
test('试阵 15 分钟自动停止且不消耗次数、切页释放、图集有界复用',()=>{
  const {click,scene,state,tick,ctrl,art,urls}=setup(60,undefined,3,true);
  benchmark(click);tick(2200);
  const old=scene();click('#nav-bonds');assert.equal(scene(),undefined);
  click('#nav-party');click('page',4);benchmark(click);tick(1800);
  assert.notEqual(old,scene());assert.equal(urls.filter(u=>u.includes('bonds/a0.')).length,1);
  tick(900000,false);
  assert.equal(ctrl.profile.read().active,false);assert.equal(scene(),undefined);
  assert.equal(state().bonds.worldDay,-1);assert.equal(state().bonds.raid,null);assert.equal(state().bonds.medals,0);
  for(let j=0;j<20;j++)art.sheet('bonds/a'+j);
  assert.equal(art.usage().guests,8);
});
test('共用动作轨道覆盖移动、蓄力、受击、复活和倒下，极速不挤掉反击',()=>{
  const {duration,track}=require(path.join(base,'motion.js')).YunMotion;
  const sample=p=>track(p,{hp:42,hit:true,damage:23},true,true,false,60);
  assert.deepEqual([0,.16,.28,.7,1].map(p=>sample(p).state),['charge','move','attack','hit','idle']);
  assert.equal(track(.88,{hp:0,fall:true},false,false,false,60).state,'death');
  assert.equal(track(.2,{hp:10,revive:true},false,false,false,60).state,'revive');
  assert.equal(duration(2,false,true),duration(1,false,true)/2);
  assert.equal(duration(3,false,true),duration(2,false,true));
  assert.equal(duration(3),303);
  assert.equal(G.turnMs/3,350);
});

test('Android 采样处理充电、缺失温度、模拟电量与整机耗电',()=>{
  const {parse,summary}=require('./phone.cjs');
  const read=(level,t,plug='false')=>parse(`Current Battery Service state:
    USB powered: ${plug}
    status: 3
    level: ${level}
    scale: 100
    temperature: ${t}`);
  const a=read(82,301),b=read(80,332);
  assert.deepEqual(summary([a,{...b,seconds:900}]),{seconds:900,peakBatteryCelsius:33.2,riseBatteryCelsius:3.1,devicePercentagePoints:2});
  assert.equal(summary([a,read(81,308,'true'),b]).devicePercentagePoints,null);
  assert.equal(read(76,'unavailable').batteryCelsius,null);
  assert.throws(()=>parse('UPDATES STOPPED'),/模拟/);
});
test('普通战斗采样按渲染方式分开，略过挂起区间，停止后冻结快照',()=>{
  const {ctrl}=setup(),log=ctrl.profile;
  const frame={arena:{id:'liveArena'},settings:{name:'流畅',fps:30},now:0,reduced:false};
  log.start();
  for(let i=0;i<=120;i++){frame.now=i*1000/30;ctrl.frame(frame,1,false)}
  frame.now+=32000;ctrl.frame(frame,1,false);
  assert.equal(log.read().rows[0].fps,30);
  assert.equal(log.read().rows[0].slow,0);
  frame.now+=120;ctrl.frame(frame,1,false);
  assert.ok(log.read().rows[0].slow>0);
  frame.now+=300;ctrl.frame(frame,1,true);
  for(let i=0;i<61;i++){frame.now+=1000/30;ctrl.frame(frame,3,false)}
  const rows=log.read().rows;assert.equal(rows.length,2);assert.equal(rows[1].p95,33);
  log.stop();frame.now+=81;ctrl.frame(frame,3,false);
  assert.deepEqual(log.read().rows,rows);
});
test('后台冻结、返回后的降画质和切页不会遗留上一场引用',()=>{
  const {click,scene,tick,get,settings,ctrl}=setup();
  click('prep',6);click('begin',6);tick(1960);
  const active=scene(),sky=get('.partySky');
  ctrl.scenes.suspend(true);ctrl.scenes.suspend(false);
  settings.quality=0;tick(250);assert.equal(sky.width,540);
  click('page',4);click('page',7);assert.notEqual(active,scene());
  assert.ok(!sky.isConnected);
  const next=scene();ctrl.scenes.suspend(false);assert.equal(scene(),next);
});
function waitUntil(t,condition,limit=5000,render=true){
  for(let elapsed=0;elapsed<limit&&!condition();elapsed+=render?16:180)t.tick(render?16:180,render);
  assert.ok(condition(),'scene did not reach the expected frame');
}
function finishScene(t,limit=160000,render=true){
  waitUntil(t,()=>!t.get('.yControls').hidden,limit,render);
  t.tick(360,render);
}
function during(t,turn,slot,delay){
  waitUntil(t,()=>t.events.length===turn&&t.get('.yOrder:not([hidden]) .acting')?.dataset.slot===String(slot));
  t.tick(delay);
  return t.events.at(-1);
}
test('组队流光和追击共用一张特效画布，普通回合隐藏，离场销毁',()=>{
  const t=setup(30,[1,21,2]);
  t.click('prep',6);t.click('begin',6);
  const at=turn=>during(t,turn,0,95);
  at(1);assert.ok(!t.get('.yElements'));
  assert.equal(at(2).arts.chain,'03');
  const canvas=t.get('.yElements');assert.ok(canvas&&!canvas.hidden);
  at(3);assert.ok(canvas.hidden);
  assert.equal(at(4).arts.chain,'echo');assert.equal(t.get('.yElements'),canvas);
  assert.ok(!canvas.hidden);
  finishScene(t);assert.ok(canvas.hidden);
  t.click('finish');assert.ok(!t.get('.yElements'));
});

for(const drill of [true,false])test('世界首领'+(drill?'试阵':'正式战')+' · 音画只随前台对局与真实回合推进',()=>{
  const t=setup(30,[12,6,13],drill?3:1,true),{click,tick,get,events,audio,state}=t;
  const latest=()=>audio.views.at(-1);
  assert.equal(latest(),'bonds');
  click(drill?'rehearse':'prep',6);assert.equal(latest(),'bonds');
  click(drill?'sim':'begin',6);
  assert.equal(latest(),'world');
  assert.equal(audio.hits.filter(x=>x==='roar').length,1);
  assert.equal(audio.rounds.length,0);
  during(t,1,0,drill?95:230);
  const cast=get('.yElements');
  assert.ok(cast&&!cast.hidden);
  assert.equal(events[0].art,12);
  assert.deepEqual(audio.rounds.map(([e])=>e.slot),[4,1,0]);
  const [step,sound]=audio.rounds.at(-1);
  assert.equal(step.art,12);assert.equal(sound.school,4);
  assert.equal(sound.seconds,step.duration/1000);
  click('page',4);tick(2600);
  assert.equal(latest(),'bonds');assert.ok(!cast.isConnected);assert.equal(audio.rounds.length,3);
  click('page',7);assert.equal(latest(),'world');assert.equal(audio.hits.filter(x=>x==='roar').length,1);
  finishScene(t,160000,false);
  assert.ok(state().bonds.raid.status);
  assert.equal(latest(),'bonds');
  assert.deepEqual(audio.rounds.slice(3).map(([e])=>[e.turn,e.slot]),
    events.slice(1).flatMap(e=>e.steps.map(s=>[s.turn,s.slot])));
  assert.ok(audio.rounds.some(([e])=>e.combo));
  assert.ok(audio.rounds.some(([,o])=>o.armed));
  assert.equal(audio.rounds.at(-1)[0].finished,true);
});

function watchOpening(t){
  const {get,tick,events}=t,names=[],order=[];
  waitUntil(t,()=>events.length);
  for(let n=0;n<350&&!get('.yOrder').hidden;n++){
    const slot=Number(get('.yOrder .acting')?.dataset.slot);
    if(Number.isInteger(slot)&&order.at(-1)!==slot)order.push(slot);
    const badges=Array.from(get('.yStrikes').querySelectorAll('.yCastName:not([hidden])'));
    assert.ok(badges.length<=1,'multiple casts in the same frame');
    if(badges.length){
      assert.equal(slot,[...get('.yStrikes').querySelectorAll('.yCastName')].indexOf(badges[0]));
      if(names.at(-1)!==badges[0].textContent)names.push(badges[0].textContent);
    }
    tick(16);
  }
  assert.ok(get('.yOrder').hidden);
  return {names,order};
}
test('五人按身法逐个施法，主角出手后刷新冷却，战报逐招核对实际施放',()=>{
  const t=setup(60,[12,6,13],1,true),{click,events,get,state}=t;
  click('rehearse',6);
  assert.match(get('.yOrderPreview').textContent,/姬如焰125.*沈清霜110.*主角100.*首领100.*苏晚棠95.*秦岳85/);
  click('sim',6);
  const {names,order}=watchOpening(t);
  assert.deepEqual(order,[4,1,0,-1,2,3]);
  assert.deepEqual(names,['凤火燎原','追风剑式','焚心诀','春回百脉','镇关玄壁']);
  assert.deepEqual(Array.from(get('.yHeroArts').querySelectorAll('b'),node=>node.textContent),['2轮','就绪','就绪']);
  finishScene(t,160000,false);
  assert.equal(get('.yControls .yCastReport'),null);
  click('details');
  const m=state().bonds.raid,report=get('#popup .yCastReport');
  assert.ok(m.status&&report);
  const rows=report.querySelectorAll('div');
  assert.equal(rows.length,m.team.length);
  for(const [i,u] of m.team.entries()){
    const expected=(i?[1,2]:m.magic.active).map(id=>events.filter(e=>i?e.actors[i].skill===id:e.art===id).length);
    assert.deepEqual(Array.from(rows[i].querySelectorAll('b'),node=>node.textContent),expected.map(n=>'×'+n));
  }
});

test('二至五人，常速和精彩观战逐帧最多一个出招者，首领按身法穿插',()=>{
  for(const size of [2,3,4,5])for(const speed of [1,3]){
    const t=setup(30,[12,6,13],speed,true,size);
    t.click('rehearse',6);t.click('sim',6);
    if(speed===1)t.click('pace');
    const {names,order}=watchOpening(t);
    assert.equal(t.events[0].actors.length,size);
    assert.equal(names.length,size);
    assert.deepEqual(order,[4,1,0,-1,2,3].filter(i=>i<size));
  }
});

test('常速和精彩观战的招式、飘字与气血同步，省电和减少动态保留每次施法',()=>{
  for(const profile of [{},{eco:true},{reduced:true}])for(const speed of [1,3]){
    const t=setup(30,[12,6,13],speed,true,5,profile),{get,click}=t;
    click('rehearse',6);click('sim',6);
    if(speed===1)click('pace');
    const damage=()=>Array.from(get('.yStrikes').querySelectorAll('span:not([hidden])')).some(el=>el.textContent.startsWith('−'));
    waitUntil(t,()=>get('.yCastName:not([hidden])'));
    if(speed===1){
      assert.equal(get('.yGates>i').style.width,'100%');
      assert.equal(damage(),false);
    }
    waitUntil(t,damage,500);
    assert.notEqual(get('.yGates>i').style.width,'100%');
    assert.match(get('.yRaidTicker span').textContent,/凤火燎原.*−/);
    const {names,order}=watchOpening(t);
    assert.deepEqual(names,['凤火燎原','追风剑式','焚心诀','春回百脉','镇关玄壁']);
    assert.deepEqual(order,[4,1,0,-1,2,3]);
  }
});

test('开场和杀招预警时查看战况，返回后保留剩余时间，不重复等待弹窗时长',()=>{
  const t=setup(30,[12,6,13],3,true),{click,tick,events,audio,get}=t;
  click('rehearse',6);click('sim',6);
  tick(700);click('details');tick(6077);click('close');
  tick(650);assert.equal(events.length,0);
  waitUntil(t,()=>audio.rounds.length===1,900);
  waitUntil(t,()=>audio.rounds.length===2,350);
  waitUntil(t,()=>!get('#yTell').hidden,20000);
  const turn=events.length,warning=get('#yTell').textContent;
  click('details');tick(6100);click('close');tick(450);
  assert.equal(events.length,turn);
  assert.equal(get('#yTell').hidden,false);
  assert.equal(get('#yTell').textContent,warning);
  waitUntil(t,()=>events.length===turn+1,850);
  assert.equal(get('#yTell').hidden,false);
  assert.equal(get('#yTell').textContent,warning);
  waitUntil(t,()=>get('.yOrder .acting')?.dataset.slot==='-1');
  assert.equal(get('#yTell').hidden,false,'首领蓄力至命中前持续提示');
  waitUntil(t,()=>get('#yTell').hidden);
  assert.equal(get('.yOrder .acting')?.dataset.slot,'-1');
  assert.ok(get('.yCurrent strong').textContent);
  assert.equal(get('.yActorNote').textContent,get('.yRaidTicker span').textContent);
});

test('七宿依次播放破招前后手，当前机制与破招结论同步，观战切换不改挂机速度',()=>{
  const t=setup(60,[12,6,13],3,true),{get,click,state}=t;
  click('#sheet .partyBack');click('#sheet .yPartyCards [data-a=y-starHunt]');const id=B.huntInfo(state()).id;
  assert.ok(get('.yStarSky').textContent.includes(B.bossGuide(4,id)));
  click('starStart',id);
  assert.equal(get('[data-a=y-pace]').textContent,'精彩观战');
  assert.doesNotMatch(get('#yFightInfo').textContent,/快进/);
  waitUntil(t,()=>!get('#yTell').hidden,12000);
  const next=get('#yTell strong').textContent;
  assert.ok(next.includes(B.stars[id].move));
  assert.ok(get('.yMoment>b').textContent);
  waitUntil(t,()=>t.events.length===3);
  assert.equal(get('#yTell').hidden,false);
  assert.match(get('#yTell strong').textContent,/本轮|锁定/);
  click('pace');
  assert.equal(get('[data-a=y-pace]').textContent,'常速');
  assert.equal(state().speed,3);
  waitUntil(t,()=>/破招成功|未能破招/.test(get('.yCurrent strong').textContent));
  assert.equal(t.events.length,3);
  assert.ok(get('.yCurrent span').textContent.includes(B.stars[id].move));
});

test('首领蓄势期间倒下的同伴保持倒地，画面与阵容气血一致',()=>{
  const t=setup(30,[12,6,13],3,true),{motion,get,click,events,scene}=t;
  const track=motion.track,poses=new Map();
  motion.track=(p,a,...args)=>{
    const state=track(p,a,...args);
    poses.set(a.id,state);
    return state;
  };
  click('rehearse',6);click('sim',6);
  waitUntil(t,()=>!get('#yTell').hidden&&!scene().dirty,20000);
  const actors=events.at(-1).actors;
  assert.ok(actors.some(a=>!a.hp));
  const chips=get('.yLineup').querySelectorAll('span');
  for(const [i,a] of actors.entries()){
    assert.equal(chips[i].classList.contains('down'),!a.hp);
    assert.equal(poses.get(a.id).fall,Number(!a.hp));
  }
});

test('观战中切换精彩观战和打开战况，保留当前动作，命中时更新气血和冷却',()=>{
  const t=setup(60,[12,6,13],1,true),{click,tick,events,audio,get}=t;
  click('rehearse',6);click('sim',6);
  assert.equal(get('[data-a=y-pace]').textContent,'精彩观战');
  click('pace');
  assert.equal(get('[data-a=y-pace]').textContent,'常速');
  during(t,1,4,40);
  assert.equal(get('.yGates>i').style.width,'100%');
  assert.equal(get('.yHeroArts b').textContent,'就绪');
  click('pace');
  assert.equal(get('[data-a=y-pace]').textContent,'精彩观战');
  assert.equal(audio.rounds.length,1);
  tick(180);assert.notEqual(get('.yGates>i').style.width,'100%');
  click('details');
  assert.match(get('#popup').textContent,/身法.*凤火燎原/s);
  tick(3900);
  assert.equal(audio.rounds.length,1);assert.equal(events.length,1);
  click('close');during(t,1,0,20);
  assert.equal(get('.yHeroArts b').textContent,'就绪');
  tick(120);assert.equal(get('.yHeroArts b').textContent,'2轮');
  assert.deepEqual(audio.rounds.map(([a])=>a.slot),[4,1,0]);
  assert.deepEqual(audio.rounds.map(([a])=>a.fast),[false,true,true]);
  during(t,1,-1,10);
  const parked=t.state().bonds.raid;
  click('page',4);tick(2500);
  assert.deepEqual(t.state().bonds.raid,parked);
  click('page',7);waitUntil(t,()=>events.length===2);
  assert.equal(audio.rounds.at(-1)[0].turn,2);
  assert.equal(audio.rounds.filter(([a])=>a.turn===1).length,4);
});

test('最后一次出手播完才显示战报，同时只结算一次',()=>{
  const t=setup(60,[3,5],3,true);
  t.click('prep',6);t.click('begin',6);
  waitUntil(t,()=>t.audio.rounds.at(-1)?.[0].finished,60000);
  const m=t.state().bonds;
  assert.ok(m.raid.status);
  assert.ok(t.get('.yControls').hidden);
  assert.equal(m.medals,B.prize(m.raid));
  finishScene(t);
  t.tick(2750);
  assert.deepEqual(t.state().bonds.raid,m.raid);
  assert.equal(t.state().bonds.medals,m.medals);
  assert.equal(t.audio.rounds.filter(([a])=>a.finished).length,1);
});

test('同一战报的多人快放将动作和音效时长减半，秘境连战保持三倍',()=>{
  const t=setup(60,[3,5,17],3,true,2,{voyage:true});
  const {get,click,audio,state}=t;
  const play=quick=>{
    const start=audio.rounds.length;
    if(quick)click('duo-play',0);else click('duo-replay',1);
    assert.equal(get('[data-a=y-duo-faster]').textContent,'加速 ×2');
    if(quick){
      click('duo-faster');
      assert.equal(get('[data-a=y-duo-faster]').textContent,'恢复常速');
    }
    waitUntil(t,()=>audio.rounds.length>=start+3,15000);
    const actions=audio.rounds.slice(start,start+3);
    click('duo-skip');
    assert.equal(state().speed,3);
    return actions;
  };
  const normal=play(false),quick=play(true);
  for(const [i,[step,sound]] of quick.entries()){
    const [original,baseSound]=normal[i];
    assert.deepEqual([step.slot,step.kind],[original.slot,original.kind]);
    assert.equal(step.duration,original.duration/2);
    assert.equal(sound.seconds,baseSound.seconds/2);
    assert.equal(sound.seconds,step.duration/1000);
  }
});
for(const dots of [false,true])test('十境同游 · 共用多人画布、技能与音乐，跨站自动播放且回放不结算 '+(dots?'点阵':'原画'),()=>{
  const t=setup(60,[3,5,17],1,true,2,{voyage:true});
  const {settings,get,click,scene,tick,audio,events,state}=t;
  settings.dots=dots;
  click('duo-replay',1);
  // One hour can now include a special fight after voyage #1. Compare
  // playback with the record actually selected, and preserve both entries.
  const first=scene(),before=state().duo.voyages,record=before.recent.find(r=>r.serial===1);
  assert.equal(record.o.mode,'expedition');
  assert.equal(record.o.encounter,undefined);
  assert.ok(first&&first.scene==='历练战报'&&get('.duoField .partySky'));
  assert.equal(audio.views.at(-1),'duo');
  tick(705);
  waitUntil(t,()=>audio.rounds.length>0);
  assert.equal(audio.rounds.length,1);assert.ok(audio.rounds[0][1].voyage);
  assert.equal(events[0].steps[0].kind,audio.rounds[0][0].kind);
  assert.ok(get('.duoMessage').textContent);
  click('duo-faster');assert.equal(scene(),first);
  let overlay=false;
  for(let i=0;i<950&&get('.duoTheatre');i++){
    tick(40);
    if(get('.duoField canvas.yElements:not([hidden])'))overlay=true;
  }
  assert.ok(!get('.duoTheatre'));assert.ok(!scene());assert.ok(!first.sky.isConnected);
  assert.equal(audio.views.at(-1),'bonds');
  assert.ok(overlay);assert.ok(audio.rounds.some(([e,o])=>o.fast&&e.kind==='boss'));
  assert.equal(events.length,record.history.actions.filter(Boolean).length);
  assert.equal(audio.rounds.length,events.reduce((n,e)=>n+e.steps.length,0));
  assert.ok(!state().bonds.raid);
  click('duo-play',0);tick(320);click('duo-skip');
  assert.equal(audio.views.at(-1),'bonds');assert.ok(!scene());
  const count=audio.rounds.length;
  tick(1200);assert.equal(audio.rounds.length,count);
  assert.deepEqual(state().duo.voyages,before);
  click('duo-play',0);tick(300);click('[data-a=home]');
  assert.ok(!scene());assert.equal(audio.views.at(-1),'home');
});
