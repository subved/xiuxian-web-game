'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const {rng}=require('./progression.cjs');
const half=()=>.5,high=()=>.99,reload=s=>G.restore(JSON.stringify(s));
const boss=G.zones[0].mobs.length-1;
const sum=a=>a.reduce((n,m)=>n+m,0);

function encounter(tier,w,first=false){
  const s=G.fresh(0,half);
  G.chooseRole(s,'male','云归客');G.join(s,0);s.lv=8;s.kills=10;s.repeat=false;
  s.clears[0]=Number(tier>0||!first);
  s.paths.depths[0]=Math.max(tier-Number(first),0);
  assert.equal(G.start(s,0,tier),'');
  s.run.w=w;s.run.enemy=1;
  return s;
}
function kill(s,...rolls){
  // Normal hit, damage variance, stones and independent divine roll.
  const stream=[.5,.5,.5,.5,...rolls];
  const b=s.run;
  G.beat(s,()=>stream.shift()??.9);
  return b.reward;
}
test('每档首通保底，之后装备、丹药和材料可以全部落空，难度不回退',()=>{
  for(let t=0;t<4;t++){
    const s=encounter(t,boss,true);
    const first=kill(s);
    assert.equal(first.gear,1);assert.equal(first.top.mark,undefined);
    assert.equal(sum(first.pills),1);assert.equal(first.cores,1);assert.ok(!('runes' in first));
    assert.equal(s.paths.depths[0],t);assert.equal(s.paths.cores[0],1);assert.ok(!('runes' in s.paths));
    assert.equal(s.paths.eggs[0],1);assert.equal(s.paths.seals,undefined);
    const again=reload(s);
    assert.equal(G.start(again,0,t),'');again.run.w=boss;again.run.enemy=1;
    const r=kill(again);
    assert.deepEqual([r.gear,sum(r.pills),r.cores],[0,0,0]);
    assert.deepEqual(again.paths,s.paths);
    assert.equal(again.result.wins,1);assert.equal(again.paths.depths[0],t);
  }
});
test('重复刷取的装备、丹药、材料各自独立判定，四档装备附带相应灵纹',()=>{
  for(let t=0;t<4;t++)for(const [w,gear,pill] of [[0,.01/3,.005/3],[2,.01,.005/3],[boss,[.06,.08,.09,.10][t]/3,.04/3]]){
    const rate=w===boss ? .32/3 : .04;
    const miss=kill(encounter(t,w),gear,pill,rate);
    assert.equal(miss.gear+sum(miss.pills)+miss.cores,0);
    const item=kill(encounter(t,w),gear-1e-6);
    assert.equal(item.gear,1);assert.equal(item.top.mark,undefined);
    assert.equal(sum(item.pills)+item.cores,0);
    const meds=kill(encounter(t,w),gear,pill-1e-6);
    assert.equal(sum(meds.pills),1);assert.equal(meds.gear+meds.cores,0);
    const s=encounter(t,w),r=kill(s,gear,pill,rate-1e-6);
    assert.equal(sum(r.pills)+r.gear,0);
    assert.equal(r.cores,Number(w===boss));assert.ok(!('runes' in r));
    assert.equal(s.paths.iron,6+Number(w===2));assert.equal(s.paths.herbs,12+Number(w===2));
    assert.equal(s.paths.merit[0],w===boss?2:w===2?1:0);
  }
});
test('噩梦和炼狱重刷首领，在线与离线均排除旧概率区间并保留新范围内的神装',()=>{
  for(const [tier,oldDivine,oldGear] of [[2,5,.10],[3,10,.12]])for(const offline of [false,true]){
    for(const [multiplier,expected] of [[oldDivine,0],[tier+1,1]]){
      const s=encounter(tier,boss);
      // Settlement uses a separate combat stream. Roll stones, divine, then gear on a miss.
      const rolls=[.5,multiplier/30000-1e-8,oldGear/3-1e-6];
      const r=G.advance(s,60000,()=>rolls.shift()??.9,{offline});
      assert.deepEqual([r.wins,r.gear,r.divine,s.vault.length],[1,expected,expected,expected]);
    }
  }
});
test('反复撤离和读档不丢掉不足一点的秘境修为和灵石',()=>{
  let s=encounter(0,0);const stones=s.stones,xp=s.xp;
  for(let i=0;i<180;i++){
    if(i){G.start(s,0);s.run.enemy=1}
    kill(s);G.finish(s,'leave');s=reload(s);
  }
  assert.equal(s.stones-stones,35);assert.equal(s.xp-xp,6);assert.deepEqual(s.lootCarry,{xp:0,stones:0,divisor:180});
  for(const bad of [-1,1.5,10,null])assert.throws(()=>reload({...s,lootCarry:{xp:bad,stones:0}}));
  for(const divisor of [30,60,180])for(const bad of [-1,1.5,divisor,null])assert.throws(()=>reload({...s,lootCarry:{xp:bad,stones:0,divisor}}));
});
test('收成倒计时跨分钟和读档仍准确，全天恰好 288 次产出',()=>{
  const s=G.fresh(0,half),x=s.paths;
  x.build.fill(1);s.auto=false;
  G.advance(s,299999,half);
  assert.equal(G.X.harvestIn(x),1);assert.equal(s.stones,120);
  const copy=reload(s);G.advance(copy,300000,half);
  assert.equal(copy.stones,130);assert.equal(G.X.harvestIn(copy.paths),300000);
  G.advance(s,G.ESTATE_CAP,half);assert.equal(s.stones,120+288*10);
  assert.equal(x.iron,6+288);assert.equal(x.herbs,12+288);assert.equal(x.wisdom,10+2*288);
});
test('离线报告只列本次新增的秘境修为、精魄和洗髓砂，按实际掉落汇总',()=>{
  const s=G.fresh(0,half),r=rng(88);
  s.lv=45;s.clears[0]=1;s.paths.depths[0]=3;G.start(s,0,3);
  G.advance(s,20000,r);
  const prev={...s.run.reward},b=reload(s),e=G.advance(b,800000,r,{offline:true});
  const next=b.run.reward;
  assert.ok(next.cores>prev.cores);
  assert.equal(e.battleXP,next.xp-prev.xp);
  assert.equal(e.materials[6],next.cores-prev.cores);assert.equal(e.materials[5],b.paths.sand-s.paths.sand);
  assert.equal(e.materials.length,7);assert.ok(!('runes' in next));
  assert.equal(e.stones,next.stones-prev.stones);
  assert.equal(G.advance(b,800000,r),null);
});
test('V11.3 的战果和进行中存档可沿用，旧战利品只补展示数据，不会重新发放',()=>{
  for(const active of [true,false]){
    const s=encounter(2,boss,true);s.repeat=active;
    G.beat(s,high);const b=s.run||s.result;
    delete b.reward.runes;delete b.reward.cores;delete s.lootCarry;
    const copy=reload(s),r=(copy.run||copy.result).reward;
    assert.deepEqual(copy.paths,s.paths);assert.equal(copy.stones,s.stones);assert.equal(copy.xp,s.xp);
    assert.equal(r.cores,1);assert.ok(!('runes' in r));assert.deepEqual(reload(copy),copy);
    assert.deepEqual(copy.lootCarry,{xp:0,stones:0,divisor:180});
  }
});

test('秘境首领的新装备无纹，按品质入炉，三档首通仍留在行囊',()=>{
  for(let tier=1;tier<=3;tier++)for(const first of [true,false]){
    const s=encounter(tier,boss,first),F=G.Furnace;
    s.equip=G.slots.map((_,i)=>G.makeGear(s,9,i,4,half));
    F.act(s,'config',{mode:1,mask:2,target:1500,stamp:F.stamp(s)});
    const r=kill(s,0,.9,.9);
    assert.equal(r.top.mark,undefined);assert.equal(r.top.q,1);
    assert.equal(r.recycled,first?0:1);assert.equal(s.paths.furnace.stats.sold,first?0:1);
    assert.equal(s.bag.includes(r.top),first);assert.equal(s.bag.length,first?1:0);
    assert.equal(reload(s).bag.length,s.bag.length);
  }
});

test('V20.188 存量与战利品移除旧材料，保留已得灵纹、淬炼、旧掉落和高阶保底',()=>{
  for(const active of [true,false]){
    const s=encounter(3,boss,true);
    s.repeat=active;
    G.beat(s,high);
    const b=s.run||s.result;
    s.paths.runes=173;b.reward.runes=3;
    Object.assign(s.bag[0],{mark:3,locked:true,attune:2});
    b.reward.top.mark=3;
    const g=G.makeGear(s,0,0,2,half);
    Object.assign(g,{forge:15,mark:4,locked:true,forgeMemory:{17:7},forgeFails:2});
    s.equip[0]=g;
    const current=reload(s),again=reload(current);
    assert.ok(!('runes' in current.paths));
    assert.ok(!('runes' in (current.run||current.result).reward));
    assert.deepEqual(current.bag,s.bag);
    assert.deepEqual(current.equip,s.equip);
    assert.equal((current.run||current.result).reward.top.mark,3);
    assert.equal(current.stones,s.stones);assert.equal(current.paths.iron,s.paths.iron);
    assert.deepEqual(again,current);
  }
});
