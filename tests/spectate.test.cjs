'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const window={YunMotion:require(path.join(base,'motion.js')).YunMotion};
vm.runInNewContext(fs.readFileSync(path.join(base,'alliance.js'),'utf8'),{window});
const mode=window.YunSpectate;
const state={shield:0,minions:0,phase:0,team:[{hp:8,max:100}]};
const step=(turn,extra={})=>({turn,slot:0,kind:'ally',actors:[{}],before:state,view:state,...extra});

test('精彩观战按普通攻击、技能、关键阶段和致命一击分配时间，不改写战斗快照',()=>{
  const p=mode.create();
  assert.equal(p.active,true);
  const play=a=>mode.duration(a,0,p);
  assert.equal(play(step(1)),485/2);
  assert.equal(play(step(1,{actors:[{cast:true}]})),330);
  assert.equal(play(step(1,{combo:true})),330);
  assert.equal(play(step(1,{kind:'status'})),200);
  assert.equal(play(step(1,{kind:'boss'})),590/2);
  assert.equal(mode.gap(false,p),130/2);
  const transform=step(2,{view:{...state,phase:1}});
  const snapshot=structuredClone(transform);
  assert.equal(play(transform),1800);
  assert.deepEqual(transform,snapshot);
  assert.equal(play(step(2,{kind:'boss',legendName:'双鳞吐息'})),500);
  assert.equal(play(step(3,{view:{...state,phase:2}})),485/2);
  assert.equal(play(step(3,{defeated:true})),1500);
});

test('预警留读，重复预警缩短，轮内只放大一次，七宿与世界首领共用规则',()=>{
  for(const kind of [0,4]){
    const p=mode.create(),boss=turn=>mode.duration(step(turn,{kind:'boss'}),kind,p);
    assert.equal(boss(2),590/2);
    assert.equal(mode.gap(true,p),960);
    assert.equal(boss(3),1200);
    assert.equal(mode.gap(true,p),240);
    assert.equal(boss(4),500);
    assert.equal(mode.gap(false,p),130/2);
    assert.equal(boss(5),590/2);
    assert.equal(boss(7),590/2);
    assert.equal(mode.gap(true,p),960);
    assert.equal(boss(8),1200);
  }
});

test('只放大实际破盾或清场，七宿轮末清除残盾与地影不会误报，低血救援得到特写',()=>{
  for(const [pool,loss] of [['shield','shieldLoss'],['minions','minionLoss']]){
    const p=mode.create();
    const hit=amount=>mode.duration(step(3,{before:{...state,[pool]:40},[loss]:amount}),4,p);
    assert.equal(hit(22),485/2);
    assert.equal(hit(40),800);
    assert.equal(mode.duration(step(3,{kind:'boss',chargeMove:{}}),4,p),500);
    assert.equal(mode.duration(step(5,{actors:[{revive:true}]}),4,p),1000);
    assert.equal(mode.duration(step(7,{actors:[{heal:38}],view:{...state,team:[{hp:46,max:100}]}}),4,p),1000);
  }
});
