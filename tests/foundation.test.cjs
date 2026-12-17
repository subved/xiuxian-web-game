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
  s.lv=lv;s.xp=0;
  return s;
}

test('筑基每重所需修为降低四分之一后仍逐重递增，离线跨重后同一毫秒切换修速',()=>{
  const {prices,minutes}=require('./xp-curve.cjs');
  assert.deepEqual(minutes.slice(8,19),[180,270,307.5,345,382.5,420,457.5,495,532.5,570,680]);
  const s=role(9);
  for(let lv=9;lv<=17;lv++){
    assert.equal(G.need(lv),prices[lv]);
    const end=s.clock+G.forecast(s).wait;
    G.advance(s,end-1,()=>.5,{offline:true});
    assert.equal(s.lv,lv);assert.equal(G.ready(s),false);
    G.advance(s,end,()=>.5,{offline:true});
    assert.equal(s.lv,Math.min(17,lv+1));
  }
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
      const s=role(lv);s.road={pace:2,time:start+share*duration,marks:s.road.marks};s.xp=old*share+extra;
      const t=reload(s);
      assert.equal(t.lv,lv);
      assert.deepEqual(t.road,R.init());
      assert.equal(t.xp,Math.max(s.xp,G.need(lv)*share+extra));
      assert.equal(G.ready(t),share===1);
      assert.deepEqual(reload(t),t);
    }
    start+=duration;
  }
});

test('V13.6 存档保留原进度、结余和道印，旧时长不影响资格',()=>{
  for(const [lv,cost] of [[8,18443],[9,36012],[17,176546],[18,263194],[79,12258796]]){
    for(const time of [0,100*R.day])for(const share of [0,.25,.5,1]){
      const s=role(lv),extra=share===1?27.25:0;
      s.xp=cost*share+extra;s.road={pace:4,time,marks:[1,...Array(8).fill(0)]};
      const t=reload(s);
      assert.equal(t.lv,lv);assert.equal(t.xp,Math.max(s.xp,G.need(lv)*share+extra));
      assert.deepEqual(t.road,{marks:s.road.marks,xpVersion:1});
      assert.equal(G.ready(t),share===1);assert.deepEqual(reload(t),t);
      if(share===1&&lv%9!==8){
        G.advance(t,t.clock+1);assert.equal(t.lv,lv+1);
      }
    }
  }
});
test('V13.6 旧档逐重保留修为原值和进度折算值中的较高者，超额不重复折算',()=>{
  const {originalMinutes:minutes}=require('./xp-curve.cjs');
  for(let lv=0;lv<G.MAX;lv++){
    const realm=G.realm(lv);
    const base=(2+lv*.22)*(1+realm*.42)*.25;
    const multiplier=lv===0?2:realm===0?1.09:realm===1?(109+9*(lv-8))/100:2+.6*(lv-18)/61;
    const old=Math.round(minutes[lv]*60*base*multiplier);
    for(const fraction of [.5,1]){
      const s=role(lv),surplus=fraction===1?95.375:0;
      s.road={time:0,marks:s.road.marks,pace:4};s.xp=old*fraction+surplus;
      const migrated=reload(s);
      assert.equal(migrated.xp,Math.max(s.xp,G.need(lv)*fraction+surplus),G.rank(lv));
      assert.deepEqual(reload(migrated),migrated);
    }
  }
});

test('V20.45 旧档原值续算，42 个降低门槛的等级不重复发放修为或自动跨境',()=>{
  const {originalPrices}=require('./xp-curve.cjs');
  const base=G.fresh(0,()=>.5);G.chooseRole(base,'female');
  let changed=0;
  for(let lv=0;lv<G.MAX;lv++){
    const old=originalPrices[lv],cost=G.need(lv);
    const pct=lv<3?100:[60,75,85,90,90,100,100,100,100][G.realm(lv)];
    assert.equal(cost,Math.round(old*pct/100),G.rank(lv));
    if(cost===old)continue;
    changed++;
    for(const auto of [true,false]){
      const s={...base,auto,lv,xp:old-.25};
      const t=reload(s);
      assert.equal(t.lv,lv);assert.equal(t.xp,s.xp);assert.deepEqual(reload(t),t);
      G.advance(t,1,()=>.5,{offline:true});
      const promoted=auto&&lv%9!==8;
      assert.equal(t.lv,lv+Number(promoted));
      assert.ok(Math.abs(t.xp-(s.xp-(promoted?cost:0)+G.rate(t)/1000))<1e-6);
      assert.deepEqual(t.pills,s.pills);assert.equal(t.stones,s.stones);
      assert.deepEqual(reload(t),t);
    }
  }
  assert.equal(changed,42);
});
