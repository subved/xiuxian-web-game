'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const R=G.Road,minute=60000;
const reload=s=>G.restore(JSON.stringify(s));
function role(lv,grade=0){
  const s=G.fresh(0,()=>.5);
  s.fate.grade=grade;
  G.chooseRole(s,'female');
  s.lv=lv;s.road.time=R.at[lv];s.xp=0;
  return s;
}

test('炼气九重到金丹一重的周天逐段递增，离线只在每重门槛后升重',()=>{
  const lengths=[300,360,410,460,510,560,610,660,710,760,800];
  assert.deepEqual(lengths.map((_,i)=>(R.at[i+9]-R.at[i+8])/minute),lengths);
  const s=role(9);
  G.gain(s,1e8);
  for(let lv=9;lv<=17;lv++){
    const end=R.at[lv+1]-R.at[9];
    G.advance(s,end-1,()=>.5,{offline:true});
    assert.equal(s.lv,lv);assert.equal(R.left(s),1);assert.equal(G.ready(s),false);
    G.advance(s,end,()=>.5,{offline:true});
    assert.equal(s.lv,Math.min(17,lv+1));
  }
  assert.equal(s.clock,84*60*minute);
  assert.ok(G.ready(s));assert.ok(G.atGate(s));
});

test('四种灵根在无装备、无结余时，从炼气九重到金丹一重的实际静修时长单调增加',()=>{
  for(const grade of G.grades.keys()){
    let last=0;
    for(let lv=8;lv<=18;lv++){
      const s=role(lv,grade),{wait}=G.forecast(s);
      assert.ok(wait>last,G.rank(lv));last=wait;
      // Even the slowest rank can be settled in two sessions.
      G.advance(s,Math.floor(wait/2));
      G.advance(s,wait-1);assert.equal(s.lv,lv);assert.ok(!G.ready(s));
      G.advance(s,wait);
      if(lv%9===8)assert.ok(G.ready(s));
      else assert.equal(s.lv,lv+1);
    }
  }
});

test('V11.17 筑基每重的半程、满额与溢出修为保留，读档不会重复补偿',()=>{
  const prior=[20600,23550,29656,37803,47204,52425,57913,63667,69689];
  let start=12*60*minute;
  for(let lv=9;lv<=17;lv++){
    const old=prior[lv-9],duration=(180+15*(lv-9))*minute;
    for(const share of [0,.5,1]){
      const extra=share===1?321:0;
      const s=role(lv);s.road.pace=2;s.road.time=start+share*duration;s.xp=old*share+extra;
      const t=reload(s);
      assert.equal(t.lv,lv);
      assert.equal(t.road.time,R.at[lv]+share*(R.at[lv+1]-R.at[lv]));
      assert.equal(t.xp,G.need(lv)*share+extra);
      assert.equal(G.ready(t),share===1);
      assert.deepEqual(reload(t),t);
    }
    start+=duration;
  }
});

test('旧档已蓄积的跨重周天沿用新曲线，保留旧境界与累计修行',()=>{
  for(const [lv,oldDays,newDays] of [[8,.5,.5],[17,4.5,6.5],[18,2,4],[27,7,10],[36,16,18],[45,28,29],[54,43,43],[63,60,60],[72,79,80],[80,100,100]]){
    const s=role(lv);s.road.pace=2;s.road.time=R.day*oldDays;
    const t=reload(s);
    assert.equal(t.lv,lv);assert.equal(t.road.time,R.day*newDays);
    assert.deepEqual(reload(t),t);
  }
});
