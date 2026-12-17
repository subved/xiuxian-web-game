'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js')),B=G.Bonds;
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
function setup(fps=60,active){
  const start=1700000000000;
  const s=G.fresh(start,()=>.4);
  G.chooseRole(s,'male','行舟');s.lv=80;s.auto=false;
  if(active){s.known.fill(1);s.active=active}
  for(const i of [0,2,5,8]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:255,chapter:3});B.join(s,i);
  }
  const main='yunxiu.save.v3',storage={[main]:JSON.stringify(s)};
  const {document,Event}=parseHTML(read('index.html'));
  const get=q=>document.querySelector(q);
  for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.open=true;d.close=()=>d.open=false}
  const urls=[],poses=new Map(),timeouts=[];
  let now=0,interval,step,frame,settings={name:'高清',fps,shake:true,quality:1,dpr:1.5,preset:-1,particles:.75};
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
  for(const f of ['motion','landscape','battle','elements','alliance','journey','alchemy','friends','game'])vm.runInContext(read(f+'.js'),context);
  const ctrl=window.YunBattle;ctrl.select('native');
  const scene=()=>ctrl.scenes.current();
  const state=()=>JSON.parse(storage[main]);
  const click=(name,id=0)=>{
    const q=name.startsWith('#')?name:'[data-a="y-'+name+'"][data-id="'+id+'"]';
    const el=get('#popup')?.open?get('#popup '+q):get(q);
    assert.ok(el&&!el.disabled,q);el.dispatchEvent(new Event('click',{bubbles:true}));
  };
  click('#nav-bonds');click('page',4);
  let next=step;
  window.YunScenery.start(()=>({view:'bonds',state:s,settings,reduced:false,paused:false,modal:''}));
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
  return {ctrl,scene,click,get,state,tick,poses,events,urls,art:window.YunScenery,settings};
}
test('V20.57 快照对照，70 组挂机、280 场试炼与 2452 个结算回合',()=>{
  assert.deepEqual(require('./combat-equivalence.cjs').compare(base,true),{
    duels:280,rounds:2452,checksum:'584f3f30580b4f9730384f65fa1144d28042a513234d0085fa1d3d4e5b045687'
  });
});
test('V20.64 新战斗对照，70 组挂机、280 场试炼与 2426 个结算回合',()=>{
  assert.deepEqual(require('./combat-equivalence.cjs').compare(base),{
    duels:280,rounds:2426,checksum:'249a15992f75a18531410564440212a789aba7c84e265d837dda03c26a45c0f6'
  });
});
for(const fps of [30,60])for(const quick of [false,true]){
  test('首领反击逐轮可见，保留画布、队伍与控件 '+fps+' FPS '+(quick?'快进':'常速'),()=>{
    const t=setup(fps),{click,get,tick,scene}=t;
    click('prep',6);click('begin',6);
    const sky=get('.partySky'),line=get('.yLineup'),button=get('[data-a="y-fast"]');
    if(quick)click('fast');
    tick(2900);assert.equal(sky.width,810);assert.equal(sky.height,405);
    assert.ok(button===get('[data-a="y-fast"]'));
    tick(20000);
    assert.equal(t.events.length,15);assert.ok(t.events.some(e=>e.combo));
    const strikes=t.events.filter(e=>e.reply>=0);
    assert.equal(strikes.length,15);
    for(const e of strikes)assert.ok(t.poses.get(e.turn)?.has(1),'missing counter '+e.turn);
    assert.equal(t.state().bonds.medals,11);
    assert.ok(sky===get('.partySky'));assert.ok(line===get('.yLineup'));
    assert.ok(scene().sleeping);click('finish');assert.equal(scene(),undefined);
    assert.ok(!get('.partySky'));
  });
}
test('测试场景隔离未完成的真实首领战，手动暂停和离开都不额外结算',()=>{
  const {get,click,scene,state,tick,ctrl}=setup();
  click('prep',6);click('begin',6);click('run');tick(2000);
  assert.equal(state().bonds.raid.turn,0);
  click('step');tick(1250);assert.equal(state().bonds.raid.turn,1);
  assert.ok(scene().sleeping);const before=state().bonds;
  click('page',4);click('report');click('bench');
  assert.ok(scene().bench);tick(2200);click('fast');tick(6000);
  assert.match(get('#benchStats').textContent,/FPS/);
  assert.deepEqual(state().bonds.raid,before.raid);
  click('stopBench');assert.equal(ctrl.profile.read().active,false);
  assert.equal(scene(),undefined);click('close');click('page',7);tick(2000);
  assert.equal(state().bonds.worldDay,before.worldDay);
  assert.deepEqual(state().bonds.raid,before.raid);
});
test('试阵 15 分钟自动停止且不消耗次数、切页释放、图集有界复用',()=>{
  const {click,scene,state,tick,ctrl,art,urls}=setup();
  click('report');click('bench');tick(2200);
  const old=scene();click('#nav-bonds');assert.equal(scene(),undefined);
  click('page',4);click('report');click('bench');tick(1800);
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
  assert.ok(duration(3,false,true)<340);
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
test('组队流光和追击共用一张特效画布，普通回合隐藏，离场销毁',()=>{
  const t=setup(30,[1,21,2]);
  t.click('prep',6);t.click('begin',6);
  function at(turn){
    for(let n=0;n<100&&t.events.length<turn;n++)t.tick(35);
    assert.equal(t.events.length,turn);t.tick(265);return t.events.at(-1);
  }
  at(1);assert.ok(!t.get('.yElements'));
  assert.equal(at(2).arts.chain,'03');
  const canvas=t.get('.yElements');assert.ok(canvas&&!canvas.hidden);
  at(3);assert.ok(canvas.hidden);
  assert.equal(at(4).arts.chain,'echo');assert.equal(t.get('.yElements'),canvas);
  assert.ok(!canvas.hidden);
  t.tick(20000);assert.ok(canvas.hidden);
  t.click('finish');assert.ok(!t.get('.yElements'));
});
