'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const R=G.Road,hour=3600000,minute=60000;
const reload=s=>G.restore(JSON.stringify(s));
test('开局前三次升重不变，炼气四至九重下调四成，实际静修随灵根变化',()=>{
  const {minutes,prices}=require('./xp-curve.cjs');
  assert.deepEqual(minutes.slice(0,9),[.5,1.5,3,6,15,30,72,126,180]);
  assert.equal(minutes.slice(0,9).reduce((a,b)=>a+b)*minute,434*minute);
  let previous=Infinity;
  for(const grade of G.grades.keys()){
    const s=G.fresh(0,()=>.5);s.fate.grade=grade;
    G.chooseRole(s,'male');
    for(let i=0;i<=8;i++){
      assert.equal(G.need(i),prices[i]);
      const end=s.clock+G.forecast(s).wait;
      G.advance(s,end-1);assert.equal(s.lv,i);assert.ok(!G.ready(s));
      G.advance(s,end);assert.equal(s.lv,Math.min(i+1,8));
    }
    assert.ok(G.ready(s));assert.ok(s.clock<previous);previous=s.clock;
    assert.match(G.breakthrough(s,1),/条件/);assert.equal(s.pills[0],2);
  }
});
test('五宗四品阶在线 50 分钟后转离线，修为满后手动筑基只扣一次丹药',()=>{
  for(const school of G.schools.keys())for(const grade of G.grades.keys()){
    const s=G.fresh(0,()=>.5);s.fate.grade=grade;
    G.chooseRole(s,'female');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
    assert.equal(G.start(s,0),'');
    G.advance(s,50*minute,()=>.5);assert.ok(s.lv>=5&&s.lv<=6);assert.ok(s.clears[0]);
    const t=reload(s);
    const report=G.advance(t,16*hour,()=>.5,{offline:true});
    assert.equal(report.dungeonSpeed,1);assert.equal(t.lv,8);
    const count=t.pills[0];assert.ok(G.ready(t));
    assert.equal(G.breakthrough(t,1,()=>0),'');assert.ok(t.lv>=9);
    assert.equal(t.pills[0],count-1);assert.equal(t.speed,3);assert.ok(G.autoDungeon(t));
    assert.ok(G.breakthrough(t,1));assert.equal(t.pills[0],count-1);
  }
});
test('修为足够可以直接筑基，不等待固定时间，也不自动扣丹',()=>{
  const s=G.fresh(0,()=>.5);G.chooseRole(s,'male');s.clears[0]=1;
  G.gain(s,1e7);assert.equal(s.lv,8);assert.ok(G.ready(s));assert.equal(s.pills[0],2);
  assert.equal(G.breakthrough(s,1,()=>0),'');assert.equal(s.clock,0);assert.equal(s.lv,17);
});
test('未标版本的历史记录按修为进度折算，重复读档不再补偿',()=>{
  for(const [lv,minutes,stored,newXp] of [[1,.875,15.5,G.need(1)/2],[8,22,211.5,G.need(8)/2],[8,25,425,G.need(8)+2],[8,720,423,G.need(8)],[9,29,458,G.need(9)/2]]){
    const s=G.fresh(0,()=>.5);G.chooseRole(s,'male');s.lv=lv;s.xp=stored;
    s.road={time:minutes*minute,marks:s.road.marks};s.clears[0]=1;
    const t=reload(s);
    assert.equal(t.lv,lv);assert.deepEqual(t.road,R.init());
    assert.equal(t.xp,newXp);assert.deepEqual(reload(t),t);
    if(minutes===25)assert.equal(G.breakthrough(t,1,()=>0),'');
  }
  const fresh=G.fresh(0,()=>.5),old=structuredClone(fresh);
  old.road={time:0,marks:old.road.marks};assert.deepEqual(reload(old),fresh);
});

test('每日模拟按五宗及四种灵根加权，拒绝遗漏或重复的组合',()=>{
  const {summarize}=require('./daily50-summary.cjs');
  const cohort=G.schools.flatMap(school=>G.grades.map(({name},i)=>({
    school:school.name,grade:name,rank:G.rank(80),
    early:Array.from({length:8},(_,k)=>[k,(k+1)*(i+1)*minute]),
    progress:G.realms.slice(1).map((name,k)=>[name,k+1]),
    gateAt:(15-i)*hour,manualAt:R.day,maxAt:110-i*10
  })));
  const summary=summarize(cohort);
  assert.equal(summary.openingMinutes[0],1.71);
  assert.equal(summary.eligibleHours,14.29);
  assert.equal(summary.maxDays,102.9);
  assert.throws(()=>summarize(cohort.slice(1)));
  assert.throws(()=>summarize([...cohort.slice(1),cohort.at(-1)]));
});
