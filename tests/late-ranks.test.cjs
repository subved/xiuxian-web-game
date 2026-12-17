'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const R=G.Road,minute=60000;
const reload=s=>G.restore(JSON.stringify(s));
function role(lv,grade=0){
  const s=G.fresh(0,()=>.5);
  s.fate.grade=grade;G.chooseRole(s,'female');
  s.lv=lv;s.xp=0;
  return s;
}

test('金丹至渡劫的 62 档价格对应逐渐增加的参考时长，九重封顶',()=>{
  const curve=require('./xp-curve.cjs');
  assert.equal(curve.originalMinutes.reduce((a,b)=>a+b)*minute,100*R.day);
  assert.equal(G.MAX-18,62);
  let previous=curve.minutes[17];
  for(let lv=18;lv<G.MAX;lv++){
    const minutes=curve.minutes[lv];
    const old=Math.round(curve.originalMinutes[lv]*60*R.baseRate(lv)*curve.factor(lv));
    assert.equal(G.need(lv),Math.round(old*curve.percent(lv)/100));
    assert.ok(minutes>previous,G.rank(lv));
    if(lv%9)assert.ok(minutes-previous<=60,G.rank(lv));
    assert.ok(G.need(lv)>G.need(lv-1),G.rank(lv));
    previous=minutes;
  }
  assert.equal(previous,62*60);
  assert.equal(G.need(80),0);
});

test('四种灵根逐重验证静修用时，跨日离线结算与倒计时一致，破境仍需手动确认',()=>{
  const {percent}=require('./xp-curve.cjs');
  const curveScale=lv=>percent(lv)/percent(lv-1);
  for(const grade of G.grades.keys()){
    let previous=0;
    for(let lv=18;lv<G.MAX;lv++){
      const s=role(lv,grade),wait=G.forecast(s).wait;
      assert.ok(wait>previous,G.rank(lv));
      if(previous)assert.ok(wait<previous*1.08*curveScale(lv),G.rank(lv));
      previous=wait;
      while(wait-s.clock>R.day)G.advance(s,s.clock+R.day,()=>.5,{offline:true});
      G.advance(s,wait-1,()=>.5,{offline:true});
      assert.equal(s.lv,lv);assert.ok(!G.ready(s));
      G.advance(s,wait,()=>.5,{offline:true});
      if(lv%9===8){
        assert.equal(s.lv,lv);assert.ok(G.ready(s));
      }else assert.equal(s.lv,lv+1);
    }
  }
});

// V11.18 used one fixed duration per realm and a 14-day XP budget for 炼虚.
function legacy(lv,share){
  const s=role(lv),k=G.realm(lv)-2;
  const minutes=[800,1280,1760,2400,2720,3040,3780][k];
  const before=[4,9,17,28,43,60,79][k]*R.day;
  const cost=k===3?2240:minutes;
  const need=Math.round(cost*60*((2+lv*.22)*(1+G.realm(lv)*.42)*.25)*(1.8+G.realm(lv)*.1));
  s.road={pace:3,time:before+(lv%9+share)*minutes*minute,marks:s.road.marks};
  s.xp=share*need;
  return s;
}

test('V11.18 各重进度不倒退，已满进度保留结余，重复读档只折算一次',()=>{
  for(let lv=18;lv<G.MAX;lv++)for(const share of [0,.5,1]){
    const s=legacy(lv,share);
    const extra=share===1?1234:0;
    s.xp+=extra;
    const t=reload(s);
    assert.equal(t.lv,lv);
    assert.deepEqual(t.road,R.init());
    assert.equal(t.xp,Math.max(s.xp,G.need(lv)*share+extra));
    if(share===1)assert.ok(G.ready(t));
    assert.deepEqual(reload(t),t);
  }
});

test('保留已通过的三场破境试炼与满级存档，废弃的时间记录不改变修为',()=>{
  for(const to of [6,7,8]){
    const s=legacy(to*9-1,1);s.trialWon=to;
    const t=reload(s);
    assert.ok(G.ready(t));assert.equal(t.trialWon,to);
    assert.ok(G.requirements(t,to).find(r=>r.kind==='trial').ok);
  }
  const banked=legacy(26,1);
  banked.road.time=legacy(30,.5).road.time;
  const t=reload(banked);
  assert.equal(t.lv,26);assert.deepEqual(t,reload(legacy(26,1)));
  const max=role(80);max.road={pace:3,time:100*R.day,marks:max.road.marks};
  assert.deepEqual(reload(max),role(80));
  const broken=role(53);broken.road={pace:99,time:0,marks:broken.road.marks};
  assert.throws(()=>reload(broken),/存档版本/);
});
