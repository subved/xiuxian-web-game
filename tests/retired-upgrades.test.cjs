'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
function player(){
  const s=role(80);
  B.meet(s,0);
  Object.assign(s.bonds.people[0],{points:1000,chapter:8});
  assert.ok(B.join(s,0));
  Object.assign(s.bonds,{medals:60,shards:3,victories:64});
  return s;
}
test('勋章阁仅兑换珍礼，保留称号和道友培养，旧版强化指令不再扣勋章',()=>{
  const s=player(),b=s.bonds;
  const before=structuredClone(b);
  for(const k of [3,4])assert.equal(B.spend(s,k,0),false);
  assert.deepEqual(b,before);
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('page',3);p.click('shop');
  const box=p.document.getElementById('popup');
  assert.doesNotMatch(box.textContent,/天罡古卷|首领法宝|山海令|追加攻击/);
  assert.match(box.textContent,/首胜称号.*雷龙珠/);
  assert.deepEqual([...box.querySelectorAll('[data-a="y-spend"]')].map(el=>+el.dataset.id),B.gifts.map((_,i)=>200+i));
  p.click('spend',200);
  assert.equal(p.state().bonds.medals,58);assert.equal(p.state().bonds.gifts[0],b.gifts[0]+1);
  assert.match(box.textContent,/持有 58 勋章/);
  assert.ok(B.spend(s,0,0));assert.equal(b.shards,0);
  assert.ok(B.spend(s,5,0));assert.equal(b.people[0].style,1);
});
test('旧档按实际花费退还勋章，飞升赠送不折现，读档和导出重导不重复退还',()=>{
  for(const ascend of [0,1,2])for(const paid of [0,1,4,5])for(const token of [false,true]){
    const s=player(),refund=paid*8+(token?10:0);
    Object.assign(s.bonds,{ascend,heroArt:paid+(ascend===2?1:0),heroRelic:token});
    const t=restore(s);
    assert.equal(t.bonds.medals,s.bonds.medals+refund);
    assert.equal(t.bonds.heroArt,0);assert.equal(t.bonds.heroRelic,false);
    assert.deepEqual(t.bonds.people,s.bonds.people);
    assert.equal(t.logs.filter(line=>line.text.includes('返还 '+refund+' 枚勋章')).length,+!!refund);
    assert.ok(B.spend(t,2,1));
    assert.deepEqual(restore(t),t);
  }
  const bad=player();bad.bonds.heroArt=6;
  assert.throws(()=>restore(bad),/仙缘/);
});
test('飞升后只解锁后日谈，不再追加战力，普通战和组队战均不读取旧强化',()=>{
  const s=player(),b=s.bonds;
  assert.ok(B.ascend(s));assert.ok(B.ascend(s));assert.equal(b.ascend,2);
  assert.equal(b.heroArt,0);assert.equal(b.medals,60);
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bonds');p.click('page',2);p.click('epilogue');
  const ending=p.document.getElementById('popup').textContent;
  assert.match(ending,/第一株灵稻/);assert.doesNotMatch(ending,/古卷|山海令/);
  const normal=G.partyArts(s);
  b.heroArt=6;b.heroRelic=true;
  assert.deepEqual(G.partyArts(s),normal);
  assert.equal(G.start(s,0),'');assert.equal(s.run.fighter.relicBonus,0);
  assert.ok(B.begin(G,s,0,6,0,true));assert.equal(b.raid.magic.relicBonus,0);
});
test('旧局沿用开战快照，满古卷和飞升赠送叠加的旧档也能继续，下场恢复普通属性',()=>{
  for(const bonus of [3,8,23,26]){
    const s=player();
    assert.equal(G.start(s,0),'');assert.ok(B.begin(G,s,0,6,0,true));
    const token=bonus%3!==0;
    Object.assign(s.bonds,{ascend:bonus===26?2:0,heroArt:(bonus-(token?8:0))/3,heroRelic:token});
    s.run.fighter.relicBonus=s.bonds.raid.magic.relicBonus=bonus;
    const t=restore(s);
    assert.equal(t.run.fighter.relicBonus,bonus);assert.equal(t.bonds.raid.magic.relicBonus,bonus);
    assert.deepEqual(restore(t),t);assert.equal(G.partyArts(t).relicBonus,0);
    assert.ok(B.turn(G,t));assert.deepEqual(restore(t),t);
    t.bonds.raid=null;assert.ok(B.begin(G,t,0,6,0,true));assert.equal(t.bonds.raid.magic.relicBonus,0);
    G.finish(t,'leave');assert.equal(G.start(t,0),'');assert.equal(t.run.fighter.relicBonus,0);
  }
});
