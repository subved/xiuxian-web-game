'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {X,Bonds:B}=G,half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
function qualified(lv=80){
  const s=role(lv);s.clears.fill(1);s.paths.depths.fill(3);s.known.fill(1);
  B.meet(s,B.bambooId);
  s.bonds.hunts={day:B.bossDay(s),realm:G.realm(lv),best:0,choice:0,weekDays:0,days:14,wins:127,
    times:Array(7).fill(10),peaks:Array(7).fill(100000),flawless:0};
  return s;
}
function worn(){
  const s=qualified();
  assert.match(G.claimStarRelic(s,half),/七曜星辰戒已入神藏/);
  assert.equal(G.equip(s,G.starOwned(s).id),'');
  return s;
}
test('七宿图鉴与半血天数缺一不可，满包照常领取，换装和读档不重发',()=>{
  for(const [wins,days] of [[126,14],[127,13],[63,50]]){
    const s=qualified();Object.assign(s.bonds.hunts,{wins,days});
    const before=JSON.stringify(s);
    assert.match(G.claimStarRelic(s),/击败全部七宿/);
    assert.equal(JSON.stringify(s),before);
  }
  const s=qualified(9);
  s.bag=Array.from({length:G.BAG},()=>G.makeGear(s,0,0,0,half));
  const before=structuredClone(s);
  assert.equal(G.starReady(s),true);
  assert.match(G.claimStarRelic(s,()=>.99),/七曜星辰戒已入神藏/);
  const g=G.starOwned(s);
  assert.equal(s.gearCount,before.gearCount+1);assert.equal(s.uid,before.uid+1);
  assert.deepEqual(s.bag,before.bag);assert.deepEqual(s.paths,before.paths);
  assert.deepEqual(s.bonds,before.bonds);assert.equal(s.stones,before.stones);
  assert.equal(g.forge,0);assert.equal(g.mark,undefined);
  assert.equal(g.locked,true);assert.equal(g.q,5);assert.equal(g.slot,3);
  assert.equal(g.hunt,undefined);assert.equal(g.mods.length,5);
  assert.equal(G.relicInfo(g),G.starRelic);assert.equal(G.itemName(g),'七曜星辰戒');
  assert.deepEqual(s.vault,[g]);assert.equal(G.divineCount(s),1);
  const t=reload(s);
  assert.equal(G.equip(t,g.id),'');assert.equal(G.starOwned(t),t.equip[3]);
  assert.match(G.claimStarRelic(t),/已领取/);
  assert.equal(G.unequip(t,3),'');assert.match(G.claimStarRelic(t),/已领取/);
  assert.deepEqual(reload(t).vault,[g]);assert.equal(t.uid,s.uid);
  assert.equal(G.Road.goal(G,t,8,0).value,1);
});
test('七宿散件可强化得纹、锁词洗练，不生成经济词条，不改变其他神装词条池',()=>{
  const s=worn(),g=s.equip[3];
  assert.equal(G.forgeItem(s,g.id,half),'');assert.equal(g.forge,1);
  s.paths.sand=500;
  s.paths.iron=990;
  for(let n=2;n<=5;n++)assert.equal(G.forgeItem(s,g.id,half),'');
  assert.equal(g.mark,1);assert.ok(!('runes' in s.paths));
  X.gearAction(s,g,'pin',0);const pinned=g.mods[0];
  for(const roll of [.99,0,.5]){
    assert.match(X.gearAction(s,g,'wash',0,()=>roll),/洗练完成/);
    assert.deepEqual(g.mods[0],pinned);
    assert.equal(g.mods.some(([k])=>k==='stones'||k==='speed'),false);
    assert.equal(new Set(g.mods.map(([k])=>k)).size,5);
  }
  assert.ok(G.makeRelic(s,1,3,()=>.99).mods.some(([k])=>k==='stones'));
  for(let i=0;i<3;i++)s.equip[i]=G.makeGear(s,g.zone,i,3,half);
  assert.equal(X.setCounts(s.equip)[g.zone],3);
  assert.equal(X.resonantSet(s),-1);
  assert.deepEqual(reload(s).equip[3],g);
  assert.equal(G.recycle(s,[g.id]),0);assert.equal(G.starOwned(s),g);
});
test('星戒与同境界乾坤戒基础攻击相同，通关不加攻击，升重、强化和旧档有效',()=>{
  const s=worn(),ring=s.equip[3],before=structuredClone(ring);
  s.lv=76;s.clears[9]=0;s.paths.depths[9]=0;
  const local=G.makeRelic(s,9,3,half),home=G.makeRelic(s,0,3,half),world=G.huntRelic(s,6,half);
  const old=G.boost(s,ring);
  for(const g of [local,home,world])assert.equal(G.boost(s,g),old);
  s.clears[9]=1;
  assert.equal(G.boost(s,ring),old);assert.deepEqual(ring,before);
  ring.value=49;
  const legacy=reload(s);
  assert.equal(G.boost(legacy,legacy.equip[3]),old);
  s.lv++;
  const raw=5.5*3.4*G.Road.rankPower(s.lv)*95/100;
  assert.ok(G.boost(s,ring)>old);assert.equal(G.boost(s,ring),Math.round(raw));
  assert.equal(G.forgeItem(s,ring.id,half),'');

  assert.equal(G.boost(s,ring),Math.round(raw*1.03));
  s.paths.iron=990;
  for(let n=2;n<=5;n++)assert.equal(G.forgeItem(s,ring.id,half),'');
  assert.equal(ring.mark,1);assert.ok(!('runes' in s.paths));
  const next=Math.round(raw*1.15);
  assert.equal(G.boost(s,ring),next);
  const t=reload(s);
  assert.equal(G.boost(t,t.equip[3]),next);assert.equal(t.equip[3].zone,G.starRelic.zone);
});
test('星轨仅计实际出手，普攻和施法共计，灼烧独立，治疗受禁疗和减疗影响',()=>{
  const s=worn();s.active=[1];
  const f=G.partyArts(s);f.stats.crit=0;f.factors.fill(1000);
  assert.deepEqual(f.divinity.types,[0,0,0,5]);
  function hit(info={},cast=false,book=f){
    book.seed=1;
    return G.raidCast(book,{hp:8000,max:10000,atk:1000},10000,10000,!cast,info);
  }
  const step=n=>(Math.imul(n,1664525)+1013904223)>>>0;
  const direct=1000*(.94+.12*step(step(1))/4294967296);
  assert.equal(hit().damage,Math.round(direct));
  assert.equal(hit({frozen:true}).damage,0);assert.equal(f.divinity.actions,1);
  assert.equal(hit().heal,0);
  f.ember={damage:123,turns:1};
  for(const version of [121,117,undefined]){
    const old=structuredClone(f);old.balance=old.kit.balance=version;
    assert.equal(hit({boss:false},true,old).damage,Math.round(direct*4.4*1.18)+123);
  }
  assert.match(G.starRelic.effect,/直伤 \+20%/);
  const cast=hit({boss:false},true);
  assert.equal(cast.id,1);assert.equal(cast.damage,Math.round(direct*4.4*1.20)+123);
  assert.ok(cast.notes.includes('星轨'));assert.equal(cast.heal,200);
  for(const [info,heal] of [[{ban:true},0],[{reduced:true},100],[{},200]]){
    assert.equal(hit().heal,0);assert.equal(hit().heal,0);
    const third=hit(info);
    assert.equal(third.damage,Math.round(direct*1.20));assert.equal(third.heal,heal);
  }
});
test('星轨计入战力且查看面板不改存档，遇敌重计，换装不改变未完成的战斗',()=>{
  const s=worn(),base=structuredClone(s.equip);delete base[3].star;
  const prior=JSON.stringify(s),ring=G.displayRating(s),plain=G.displayRating(s,base);
  assert.ok(ring.survival>plain.survival);assert.ok(ring.output<plain.output);
  assert.equal(G.displayStats(s).power,ring.power);
  assert.equal(JSON.stringify(s),prior);
  assert.equal(G.start(s,9,3),'');
  s.run.fighter.stats.atk=100;s.run.fighter.stats.def=1e9;
  G.beat(s,half);G.beat(s,half);
  assert.equal(s.run.fighter.divinity.actions,2);
  const copy=reload(s);
  assert.equal(G.unequip(copy,3),'');
  const t=reload(copy);
  assert.match(G.beat(t,half).combo,/星轨/);
  t.run.enemy=1;G.beat(t,half);G.beat(t,half);
  assert.equal(t.run.w,1);assert.equal(t.run.fighter.divinity.actions,0);
});
test('七宿组队按主角出手计数，读档、卸下和道友行动都不改变本场第三击',()=>{
  const s=worn();
  for(const slot of [0,1,2])s.equip[slot]=G.makeRelic(s,1,slot,half);
  for(const id of [20,2,0,5]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{lv:80,chapter:3,points:300});assert.ok(B.join(s,id));
  }
  assert.ok(B.begin(G,s,4,B.huntInfo(s).id));
  for(let i=1;i<=2;i++){
    assert.ok(B.turn(G,s));const m=s.bonds.raid;
    assert.equal(m.magic.divinity.actions,i);assert.doesNotMatch(m.logs.join(' '),/星轨/);
  }
  const copy=reload(s);assert.equal(G.unequip(copy,3),'');
  const t=reload(copy);
  for(const state of [s,t]){
    assert.ok(B.turn(G,state));assert.match(state.bonds.raid.logs.join(' '),/星轨/);
    assert.equal(state.bonds.raid.magic.divinity.actions,3);
  }
  assert.deepEqual(t.bonds.raid,s.bonds.raid);
});
test('存档拒绝重复、未达成、混用首领来源和跨部位的星轨',()=>{
  const s=worn();
  for(const bad of [{star:1},{zone:2},{hunt:3},{seal:1},{q:4},{firstClear:true},{value:5000000}]){
    const t=structuredClone(s);Object.assign(t.equip[3],bad);
    assert.throws(()=>reload(t));
  }
  for(const edit of [
    t=>t.vault.push({...t.equip[3],id:t.uid++}),
    t=>delete t.bonds.hunts,
    t=>t.bonds.hunts.days=13,
    t=>t.equip[3].mods[0]=['stones',32]
  ]){
    const t=structuredClone(s);edit(t);assert.throws(()=>reload(t));
  }
  s.equip[0]=G.makeRelic(s,1,0,half);assert.equal(G.start(s,9),'');
  const t=structuredClone(s);delete t.equip[3].star;assert.throws(()=>reload(t));
  s.run.fighter.divinity.types[0]=5;assert.throws(()=>reload(s));
});
test('神藏图鉴和装备详情标明七宿来源，收藏数与神通一致',()=>{
  const s=worn();G.unequip(s,3);
  const p=ui({[key]:JSON.stringify(s)});
  const text=()=>p.document.querySelector('#popup').textContent;
  p.click('#nav-bag');p.click('#sheet [data-a="filter"][data-id="4"]');
  p.click('#sheet [data-a="relicGuide"]');
  assert.match(text(),/神藏收集 · 1 \/ 17/);assert.match(text(),/七曜星辰戒/);
  assert.match(p.document.querySelector('#popup [data-a="y-starHunt"]').textContent,/已领取/);
  p.click('#popup [data-a="close"]');p.click('#sheet [data-a="detail"]');
  assert.match(text(),/七宿悬赏 · 图鉴奖励/);assert.match(text(),/神通 · 星轨/);
  assert.match(text(),/渡劫九重 · 基础攻击/);assert.doesNotMatch(text(),/秘境通关保底|75%/);
  assert.match(text(),/七宿散件/);assert.doesNotMatch(text(),/基础散件|寒月洞掉落/);
  p.click('#popup [data-a="close"]');p.click('#sheet [data-a="relicGuide"]');
  p.click('#popup [data-a="y-starHunt"]');
  assert.ok(p.document.querySelector('#sheet [data-a="y-starBook"]'));
});
