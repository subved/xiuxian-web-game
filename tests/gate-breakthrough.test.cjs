'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const half=()=>.5,miss=()=>.999999,hit=()=>0,noRoll=()=>assert.fail('不应触发随机判定');
const restore=s=>G.restore(G.packSave(JSON.stringify(s)));
const rows=[
  ['筑基丹',80,6,200,0,0,1392,2],
  ['凝金丹',70,12,800,1,1,13380,3],
  ['结婴丹',60,30,5000,2,3,45990,3],
  ['化神丹',50,60,12000,3,5,108358,4],
  ['还虚丹',45,100,24000,4,10,218458,4],
  ['合体丹',40,150,40000,6,15,419128,4],
  ['大乘丹',30,240,60000,7,20,674516,5],
  ['渡劫丹',20,360,80000,8,30,1064228,5]
];
function prepared(to,withTrial=true){
  const s=G.fresh(0,half);G.chooseRole(s,'female');s.auto=false;
  s.lv=to*9-1;s.stones=1e6;s.paths.herbs=5000;s.paths.cores.fill(500);
  s.crafted=3;s.pills.fill(20);s.clears.fill(5);s.known.fill(5);
  s.equip=G.slots.map((_,i)=>({...G.makeGear(s,7,i,3,half),forge:5,mark:1}));
  s.xp=G.need(s.lv);
  if(to>=6&&withTrial){
    assert.equal(G.startTrial(s,to),'');G.advance(s,60000,half);
    assert.equal(s.trialWon,to);s.xp=G.need(s.lv);
  }
  return s;
}
function unchanged(s,fn){
  const before=structuredClone(s);
  assert.ok(fn());assert.deepEqual(s,before);
}
test('八个丹方七重解锁，单次扣费、增加炼丹进度，单独存储一枚待用',()=>{
  for(const [i,recipe] of rows.entries()){
    const to=i+1,s=prepared(to,false);s.lv-=3;s.xp=0;
    unchanged(s,()=>G.brewGate(s,to));s.lv++;
    const q=G.gateInfo(s);
    assert.deepEqual([q.pill,q.chance,q.herbs,q.stones,q.zone,q.cores,q.loss,q.attemptsLeft],recipe);
    assert.equal(q.brewReason,'');assert.equal(q.boosted,q.base+20);assert.equal(q.tries,0);
    assert.equal(s.paths.build[3],0);
    unchanged(s,()=>G.brewGate(s,to+1));
    for(const [owner,key,v] of [[s,'stones',q.stones],[s.paths,'herbs',q.herbs],[s.paths.cores,q.zone,q.cores]]){
      if(v===0)continue;
      const value=owner[key];owner[key]=v-1;
      unchanged(s,()=>G.brewGate(s,to));owner[key]=value;
    }
    const prev=structuredClone(s);
    assert.equal(G.brewGate(s,to),'');unchanged(s,()=>G.brewGate(s,to));
    const t=restore(s);assert.equal(G.gateInfo(t).stock,1);assert.equal(t.crafted,prev.crafted+1);
    assert.equal(t.paths.herbs,prev.paths.herbs-q.herbs);assert.equal(t.stones,prev.stones-q.stones);
    prev.paths.cores[q.zone]-=q.cores;assert.deepEqual(t.paths.cores,prev.paths.cores);
    assert.deepEqual(t.pills,prev.pills);assert.deepEqual(t.paths.medicine,prev.paths.medicine);
    unchanged(t,()=>G.attemptGate(t,to,true,noRoll).error);
  }
});
test('八关逐次冲击至保底，每次用丹都要重新炼制，失败不扣原价、不重打试炼',()=>{
  for(const use of [false,true])for(const [i,[pill,base,,,,,loss,limit]] of rows.entries()){
    const to=i+1,n=limit-Number(use);
    let s=prepared(to);
    for(let j=1;j<=n;j++){
      const q=G.gateInfo(s);assert.equal(q.failures,j-1);assert.equal(q.stock,0);
      assert.equal(q.chance,Math.min(100,base+20*(j-1)));
      assert.equal(use?q.boostedAttemptsLeft:q.attemptsLeft,n-j+1);
      assert.equal(q.tries,1);assert.ok(q.ready);
      unchanged(s,()=>G.attemptGate(s,to,true,noRoll).error);
      if(use)assert.equal(G.brewGate(s,to),'');
      if(q.chance===100)unchanged(s,()=>G.brewGate(s,to));
      const stones=s.stones,pills=s.pills.slice(),before=s.lv;
      let rolls=0;
      const result=G.attemptGate(s,to,use,()=>{rolls++;return miss()},j);
      assert.equal(result.error,'');assert.equal(result.attempt,j);assert.equal(result.pill,pill);
      assert.equal(result.chance,use?q.boosted:q.chance);
      assert.equal(result.win,j===n);assert.equal(rolls,j===n?0:1);
      assert.equal(result.usePill,use);assert.equal(result.loss,result.win?0:loss);
      assert.equal(result.insight,result.win?0:20);
      s=restore(s);
      const journal=s.logs[0].text;
      assert.ok(journal.includes('第 '+j+' 次')&&journal.includes(result.chance+'%'));
      assert.ok(journal.includes(use?'消耗'+pill+' ×1':'未服丹'));
      if(result.win){
        assert.ok(journal.includes('消耗修为 ×'+G.need(before)));
        if(to===8)assert.match(journal,/三种基础丹药各 ×9/);
        if(to===1)assert.match(journal,/聚灵丹 ×1/);
        if(to===2)assert.match(journal,/灵石 ×200/);
        assert.equal(s.lv,before+1);assert.equal(s.xp,0);assert.equal(s.gate,undefined);
        assert.equal(stones-s.stones,({2:200,4:1000,7:5000})[to]||0);
        assert.deepEqual(pills.map((v,k)=>v-s.pills[k]),({1:[1,0,0],3:[0,0,3],5:[0,0,5],8:[9,9,9]})[to]||[0,0,0]);
        assert.equal(G.gateInfo(s)?.failures??0,0);
        unchanged(s,()=>G.attemptGate(s,to,use,noRoll).error);
      }else{
        assert.ok(journal.includes('修为 −'+loss));
        assert.equal(s.lv,before);assert.equal(s.xp,G.need(s.lv)-loss);
        assert.deepEqual(s.pills,pills);assert.equal(s.stones,stones);
        assert.equal(G.gateInfo(s).stock,0);assert.equal(G.gateInfo(s).tries,0);
        assert.equal(result.nextChance,G.gateInfo(s).chance);
        assert.equal(result.nextBoosted,G.gateInfo(s).boosted);
        unchanged(s,()=>G.attemptGate(s,to,use,noRoll).error);
        G.gain(s,loss);
        if(to>=6){assert.equal(s.trialWon,to);assert.match(G.startTrial(s,to),/已通过/)}
      }
    }
  }
});
test('服渡劫丹失败后下次直接 40%、补丹 60%；溢出抵扣、跨日及重读均不重掷',()=>{
  let s=prepared(8),q=G.gateInfo(s);
  for(const [extra,tries] of [[q.loss-1,1],[q.loss,2],[q.loss*2,3],[q.loss*50,5]]){
    s.xp=G.need(s.lv)+extra;assert.equal(G.gateInfo(s).tries,tries);
  }
  s.xp=G.need(s.lv)+q.loss;
  assert.equal(G.brewGate(s,8),'');
  const a=G.attemptGate(s,8,true,()=>.4,1);
  assert.deepEqual([a.chance,a.win,a.nextChance,a.nextBoosted],[40,false,40,60]);
  assert.equal(s.xp,G.need(s.lv));assert.equal(s.lv,71);assert.equal(s.trialWon,8);
  unchanged(s,()=>G.attemptGate(s,8,false,noRoll,1).error);
  assert.equal(G.brewGate(s,8),'');
  G.advance(s,s.clock+G.CAP,half,{offline:true});s=restore(s);
  assert.equal(G.gateInfo(s).stock,1);assert.equal(G.gateInfo(s).chance,40);
  const b=G.attemptGate(s,8,true,()=>.599999,2);
  assert.deepEqual([b.chance,b.win,b.attempt,b.entryLv],[60,true,2,72]);
  assert.equal(s.gate,undefined);assert.equal(G.gateInfo(s),null);
});
test('条件不足、未通过试炼或撤退均不消耗待用丹，也不增加感悟',()=>{
  const s=prepared(8,false);assert.equal(G.brewGate(s,8),'');
  unchanged(s,()=>G.attemptGate(s,8,true,noRoll).error);
  assert.equal(G.startTrial(s,8),'');G.finish(s,'leave');
  unchanged(s,()=>G.attemptGate(s,8,true,noRoll).error);
  assert.equal(G.startTrial(s,8),'');G.advance(s,s.clock+60000,half);
  s.pills[2]=8;
  unchanged(s,()=>G.attemptGate(s,8,true,noRoll).error);
  assert.deepEqual(restore(s).gate,{to:8,stock:1,failures:0});
});
test('待用丹不随直接冲关消耗，成功或自然满概率时原料只返还一次且不超上限',()=>{
  for(const to of [1,8]){
    const s=prepared(to),q=G.gateInfo(s),before=[s.stones,s.paths.herbs,...s.paths.cores];
    G.brewGate(s,to);
    const a=G.attemptGate(s,to,false,miss);assert.equal(a.refunded,to===1);
    if(to===8){
      assert.equal(G.gateInfo(s).stock,1);
      G.gain(s,q.loss);assert.equal(G.attemptGate(s,to,false,hit).refunded,true);
    }
    const t=restore(restore(s));
    assert.deepEqual([t.stones,t.paths.herbs,...t.paths.cores],before);assert.equal(G.gateInfo(t)?.stock??0,0);
  }
  const s=prepared(8);G.brewGate(s,8);s.stones=s.paths.herbs=s.paths.cores[8]=1e12;
  assert.ok(G.attemptGate(s,8,false,hit).win);assert.equal(restore(s).stones,1e12);
});
test('当前 v3 旧档无需改写，错境、过早、异常存量及越过保底的记录被拒绝',()=>{
  const s=prepared(8);assert.equal(restore(s).gate,undefined);
  assert.equal(G.breakthrough(s,8,miss),'突破失败');assert.equal(restore(s).gate.failures,1);
  for(const change of [{to:7},{stock:2},{stock:true},{failures:-1},{failures:5},{failures:1.5},{stock:1,failures:4}]){
    assert.throws(()=>restore({...s,gate:{...s.gate,...change}}),/破境/);
  }
  assert.throws(()=>restore({...s,trialWon:0}),/破境/);
  assert.throws(()=>restore({...s,xp:s.xp-1}),/破境/);
  assert.throws(()=>restore({...s,gate:undefined}),/试炼/);
  assert.throws(()=>restore({...s,lv:70}),/破境/);
  const t=prepared(1);G.gain(t,G.need(t.lv));G.breakthrough(t,1,miss);
  assert.throws(()=>restore({...t,trialWon:8}),/试炼/);
  t.auto=true;G.gain(t,1e8);
  const roll=G.attemptGate(t,1,false,noRoll);assert.equal(roll.toLv,17);assert.equal(roll.entryLv,9);
  assert.equal(G.gateInfo(t).chance,70);
});
