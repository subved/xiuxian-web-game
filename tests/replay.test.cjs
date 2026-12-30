'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Worker}=require('node:worker_threads');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {G,rng}=require('./progression.cjs');
const root=path.resolve(__dirname,'..');
const launcher=`
  const {parentPort,workerData}=require('node:worker_threads');
  const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
  const release=path.join(workerData.home,'release.json');
  const script=fs.existsSync(release)?JSON.parse(fs.readFileSync(release,'utf8')).replay:'settlement.worker.js';
  const run=file=>vm.runInContext(fs.readFileSync(path.join(workerData.home,file.split('?')[0]),'utf8'),context);
  const context=vm.createContext({importScripts:(...files)=>files.forEach(f=>run(path.join(path.dirname(script),f))),postMessage:data=>parentPort.postMessage(data),
    Math:Object.assign(Object.create(Math),{random:require(workerData.rng).rng(workerData.seed)})});
  run(script);
  parentPort.on('message',data=>context.onmessage({data}));
`;
function run(input,seed,home=root){
  return new Promise((resolve,reject)=>{
    const thread=new Worker(launcher,{eval:true,workerData:{seed,home,rng:require.resolve('./progression.cjs')}});
    const progress=[];
    thread.on('message',value=>{
      if(value.type==='progress')return progress.push(value.ratio);
      thread.terminate();
      if(value.type!=='done')reject(new Error('worker failed'));
      else resolve({value,progress});
    });
    thread.on('error',reject);
    thread.postMessage(input);
  });
}
test('离线线程连续通关寒月洞只结识一次慕容雪，初始好感和待阅状态与主线程一致',async()=>{
  const state=G.fresh(0,rng(91)),B=G.Bonds;
  G.chooseRole(state,'female','行云');
  state.lv=80;state.xp=0;state.auto=false;state.repeat=true;state.clears[0]=1;
  assert.ok(B.meet(state,B.bambooId));
  assert.equal(G.start(state,1),'');
  const input={state,now:1800000,offline:true},seed=791;
  const {value}=await run(input,seed,process.env.GAME_DIST||root);
  const report=G.advance(state,input.now,rng(seed),{offline:true});
  assert.deepEqual(value.state,state);assert.deepEqual(value.report,report);
  assert.ok(state.clears[1]>1);
  assert.equal(state.bonds.people[14].points,120);
  assert.equal(state.bonds.people[14].arrival,B.pendingArrival);
  assert.equal(state.bonds.mail.filter(m=>m.from===14).length,1);
  assert.deepEqual(G.restore(JSON.stringify(value.state)),state);
});
test('八格合为四格后，离线线程按实际穿戴的属性、神通与修为速度结算',async()=>{
  const old=G.fresh(0,rng(89));G.chooseRole(old,'male','云川');
  old.lv=27;
  old.equip=G.slots.map((_,i)=>G.makeGear(old,0,i,3,rng(i+1)));
  old.divineEquip=[9,6,8,7].map((z,slot)=>({...G.makeRelic(old,z,slot,rng(z)),seal:z-6}));
  const state=G.restore(JSON.stringify(old));
  assert.deepEqual(state.equip,old.divineEquip);
  assert.equal(state.bag.length,4);
  G.start(state,0);state.run.hp=1;
  const input={state,now:360000,offline:true};
  const result=await run(input,37,process.env.GAME_DIST||root);
  const report=G.advance(state,input.now,rng(37),{offline:true});
  assert.deepEqual(result.value.report,report);
  assert.deepEqual(result.value.state,state);
  assert.deepEqual(G.restore(JSON.stringify(state)),state);
});
for(const [hours,offline] of [[24,true],[25,true],[.65,false]]){
  test('独立线程与主线程固定种子结算一致 '+hours+' h '+(offline?'离线':'在线'),async()=>{
    const state=G.fresh(0,rng(88));G.chooseRole(state,'female','南檀');G.join(state,2);
    G.learn(state,G.schoolArts[2][0].id);G.start(state,0);G.setSpeed(state,3);
    G.advance(state,153,rng(1));
    const now=hours*3600000+state.clock,seed=314;
    const result=await run({state,now,offline},seed,process.env.GAME_DIST||root);
    assert.equal(state.clock,153);
    const report=G.advance(state,now,rng(seed),{offline});
    assert.deepEqual(result.value.report,report);
    assert.equal(report.dungeonSpeed,offline?1:3);
    assert.equal(report.delta,Math.min(hours*3600000,G.CAP));
    assert.deepEqual(result.value.state,state);
    assert.doesNotThrow(()=>G.restore(JSON.stringify(state)));
    assert.ok(result.progress.length>0&&result.progress.length<=100);
    assert.ok(result.progress.every((v,i)=>v>0&&v<1&&(!i||v>result.progress[i-1])));
  });
}
function runtime(mode){
  let w,watch,closed=0;
  class Mock{
    constructor(){if(mode==='denied')throw Error();w=this}
    postMessage(){if(mode==='bad-clone')throw Error()}
    terminate(){closed++}
  }
  const window={setTimeout(fn){watch=fn;return 1}};
  vm.runInNewContext(fs.readFileSync(path.join(process.env.GAME_DIST||root,'runtime.js'),'utf8'),{
    window,Worker:Mock,location:{protocol:mode==='file'?'file:':'https:'},clearTimeout(){},
    document:{querySelectorAll:()=>[],querySelector:()=>null}
  });
  let success=0,fail=0,steps=0;
  const state=mode==='missing-bonds'?{bonds:{worldDay:0}}:undefined;
  const stop=window.YunRuntime.startReplay({now:90,offline:true,state},()=>steps++,()=>success++,()=>fail++);
  return {w,stop,watch,read:()=>({success,fail,steps,closed})};
}
test('本地文件、权限拒绝和克隆失败走分帧备用路径',()=>{
  for(const mode of ['file','denied','bad-clone'])assert.equal(runtime(mode).stop,null);
});
test('超时、陈旧进度、失败与跨页面中止不会二次提交',()=>{
  for(const type of ['ok','error','timeout','messageerror','wrong-clock','missing-bonds','cancel']){
    const r=runtime(type),send=r.w.onmessage;
    send({data:{type:'progress',ratio:.55}});
    const done={type:'done',state:{clock:90,lv:1,road:{},paths:{}},report:{offline:true,delta:90,kills:2}};
    if(type==='timeout')r.watch();
    if(type==='error')r.w.onerror({preventDefault(){}});
    if(type==='messageerror')r.w.onmessageerror();
    if(type==='wrong-clock')send({data:{...done,state:{...done.state,clock:89}}});
    if(type==='cancel')r.stop();
    send({data:done});send({data:done});r.stop();
    assert.deepEqual(r.read(),{steps:1,closed:1,success:+(type==='ok'),fail:+(!['ok','cancel'].includes(type))});
  }
});

test('离线线程跨日收信、道友修行并保留未结算的世界首领战斗',async()=>{
  const state=G.fresh(0,rng(55)),B=G.Bonds;
  G.chooseRole(state,'female','云初');state.lv=18;
  B.meet(state,2);Object.assign(state.bonds.people[2],{points:250,chapter:3});
  B.join(state,2);assert.ok(B.begin(G,state,0,0));assert.ok(B.turn(G,state));
  const fight=structuredClone(state.bonds.raid),seed=422;
  const now=24*3600000;
  const {value}=await run({state,now,offline:true},seed,process.env.GAME_DIST||root);
  G.advance(state,now,rng(seed),{offline:true});
  assert.equal(value.state.bonds.people[2].age,24);
  assert.ok(value.state.bonds.mail.length>=7);
  assert.deepEqual(value.state.bonds.raid,fight);
  assert.deepEqual(value.state,state);
  assert.ok(G.restore(JSON.stringify(state)));
});

test('全天离线结算保留多位道侣，双修加成和相伴天数与主线程一致',async()=>{
  const state=G.fresh(0,rng(91)),B=G.Bonds;
  G.chooseRole(state,'male','云初');state.lv=36;
  for(const id of [2,0,4]){
    B.meet(state,id);Object.assign(state.bonds.people[id],{points:850,chapter:8,token:true,confess:true});
    assert.ok(B.vow(state,id,2));
  }
  B.marriage(state.bonds,0).pledge=10;B.household(state,0,4);
  assert.equal(B.bonus(state),8);
  G.start(state,0);
  const now=B.day,seed=42;
  const {value}=await run({state,now,offline:true},seed,process.env.GAME_DIST||root);
  G.advance(state,now,rng(seed),{offline:true});
  assert.deepEqual(value.state,state);
  const copy=G.restore(JSON.stringify(value.state));
  assert.equal(B.bonus(copy),8);
  for(const id of [0,2,4])assert.equal(copy.bonds.people[id].partnerDays,1);
});

test('历练随行离线 8 小时，独立线程与主线程的奇遇、远征、战报和收益一致',async()=>{
  const state=G.fresh(1700000000000,rng(251));G.chooseRole(state,'female','青溪');state.lv=80;
  G.join(state,0);state.clears.fill(1);
  for(const i of [0,8,20]){
    G.Bonds.meet(state,i);Object.assign(state.bonds.people[i],{chapter:3,points:800,gear:10});
  }
  G.Atlas.handle(state,'join',20);G.start(state,0);
  const input={state,now:state.clock+8*3600000,offline:true};
  const result=await run(input,511,process.env.GAME_DIST||root);
  const report=G.advance(state,input.now,rng(511),{offline:true});
  assert.ok(report.travelEvents&&report.travelStones&&state.duo.voyages.recent.length===3);
  assert.deepEqual(result.value.report,report);assert.deepEqual(result.value.state,state);
  assert.ok(G.restore(JSON.stringify(result.value.state)).duo.travel.seq>0);
});
