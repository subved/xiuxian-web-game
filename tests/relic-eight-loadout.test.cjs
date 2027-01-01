'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const {rng}=require('./progression.cjs');
const reload=s=>G.restore(G.packSave(JSON.stringify(s)));
function wardrobe(){
  const s=role(80);
  s.clears.fill(3);s.paths.depths.fill(3);s.known.fill(5);s.active=[0,3,9];
  const make=(slot,v)=>G.makeRelic(s,9,slot,rng(730+slot),false,v);
  for(let slot=0;slot<4;slot++){
    s.equip[slot]=make(slot,0);
    G.keep(s,make(slot,1));
  }
  return s;
}
test('十六种混穿共用同部位主属性与词条，战力预览、一键穿戴和实装取同一最优值',()=>{
  const s=wardrobe(),original=s.equip.slice(),added=s.vault.slice(),stats=G.stats(s);
  const power=(s,gear)=>G.displayStats(s,gear).power;
  const values=Array.from({length:16},(_,mask)=>{
    const gear=original.map((g,i)=>mask&(1<<i)?added[i]:g);
    assert.deepEqual(G.stats(s,gear),stats);
    const shown=power(s,gear);
    assert.equal(shown,power(structuredClone({...s,equip:gear})));
    assert.deepEqual(G.partyArts({...s,equip:gear}).divinity.types,gear.map(g=>g.variant?6:1));
    return shown;
  });
  for(const [i,g] of added.entries()){
    const expected=values[1<<i];
    assert.equal(G.gearPreview(s,g).next.power,expected);
    assert.notEqual(expected,values[0]);
  }
  const best=Math.max(...values);
  assert.equal(G.gearAdvice(s).gain,best-values[0]);
  G.equipAll(s);
  assert.equal(power(s),best);
  assert.equal(G.equipAll(s),0);
  assert.equal(new Set([...s.equip,...s.vault].map(g=>g.id)).size,8);
});
test('强化继承只交换养成记录，原神通、新神通及两份配装跨存档保留',()=>{
  const s=wardrobe();
  for(const g of s.equip)Object.assign(g,{forge:12,mark:G.Temper.markAt(12),forgeFails:4,attune:2});
  G.Plans.save(s,0);
  for(const g of s.vault.slice())assert.equal(G.inheritEquip(s,g.id),'');
  G.Plans.save(s,1);
  const t=reload(s);
  for(const index of [0,1,0,1]){
    assert.equal(G.applyPlan(t,index),'');
    assert.deepEqual(t.equip.map(g=>g.id),s.plans[index].ids);
    for(const [slot,g] of t.equip.entries()){
      assert.equal(G.relicInfo(g),G.baseRelics[slot+4*index]);
      assert.equal(g.forge,index?12:0);
      assert.equal(g.forgeFails,index?4:undefined);
      assert.equal(g.attune,index?2:undefined);
    }
  }
});
test('秘境中途切换配装，续战沿用原神通，下一场使用新神通，离线与在线同速结算一致',()=>{
  const s=wardrobe();
  s.repeat=true;G.setSpeed(s,1);
  assert.equal(G.start(s,0,0),'');
  for(const g of s.vault.slice())assert.equal(G.equip(s,g.id),'');
  const t=reload(s);
  assert.deepEqual(t.run.fighter.divinity.types,[1,1,1,1]);
  const offline=structuredClone(t),a=rng(634),b=rng(634);
  for(let i=0;i<90;i++){
    G.advance(t,t.clock+G.turnMs,a);
    if(t.run?.fighter.divinity.types[0]===6)break;
  }
  assert.deepEqual(t.run.fighter.divinity.types,[6,6,6,6]);
  G.advance(offline,t.clock,b,{offline:true});
  assert.deepEqual(offline.run,t.run);
  assert.deepEqual(offline.vault,t.vault);
  assert.deepEqual(reload(offline).run,t.run);
});
