'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {X}=G,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const legacy=(s,z)=>({...G.makeRelic(s,z,[1,3,2,0][z-6],half),seal:z-6});
const gear=(s,i,z=0)=>G.makeGear(s,z,i,3,half);
function divine(s,i,z=0){
  const r=G.rollRelic(s,z,false,()=>0);r.slot=i;
  return r;
}
test('每种灵宠的普通和变异天赋都不改变静修、吐纳及离线修为',()=>{
  assert.deepEqual(X.traits.map(t=>t[1]),['atk','def','hp','arts']);
  const seen=new Set();
  for(const {id} of X.pets)for(let i=0;i<4;i++)for(const rare of [false,true]){
    const s=role(27),a=reload(s);
    s.paths.eggs[id]=1;
    const seq=[.5,.5,(i+.5)/4,rare?0:.9];
    X.act(s,'hatch',id,()=>seq.shift());
    const p=s.paths.pets[id];
    assert.equal(p.trait,i);assert.equal(p.rare,rare);seen.add(i);
    assert.deepEqual(G.forecast(s),G.forecast(a));
    assert.equal(G.instant(s,5),G.instant(a,5));
    G.advance(a,a.clock+60000,half,{offline:true});G.advance(s,s.clock+60000,half,{offline:true});
    assert.equal(s.xp,a.xp);
  }
  assert.equal(seen.size,4);
});
test('已出战和待选的旧聚灵宠保留个体数据，转成聪慧后择灵仍能继承',()=>{
  const s=role(27),x=s.paths,rate=G.rate(s),arts=G.bonuses(s).arts;
  x.eggs[0]=2;X.act(s,'hatch',0,half);X.act(s,'hatch',0,half);
  Object.assign(x.pets[0],{trait:4,lv:9,xp:53,rare:true,evo:true});x.hatch.trait=4;
  const t=reload(s);
  assert.deepEqual(t.paths.pets[0],{...x.pets[0],trait:3});
  assert.deepEqual(t.paths.hatch,{...x.hatch,trait:3});
  assert.equal(G.rate(t),rate);assert.equal(G.bonuses(t).arts,arts+18);
  X.act(t,'adopt',1);
  assert.equal(t.paths.pets[0].lv,9);assert.equal(G.bonuses(t).arts,arts+9);
  assert.deepEqual(reload(t),t);
});
function doubleRow(free){
  const s=role(36);
  s.equip=G.slots.map((_,i)=>gear(s,i));
  s.divineEquip=[9,6,8,7].map(z=>legacy(s,z));
  Object.assign(s.equip[0],{locked:true,attune:0,pins:[0],mark:1});
  Object.assign(s.divineEquip[2],{mark:2,attune:1,pins:[0]});
  delete s.forgeVersion;s.forge=[2,3,4,5];s.vault=[legacy(s,6)];
  s.bag=Array.from({length:G.BAG-free},(_,i)=>gear(s,i%4));
  return s;
}
// 旧角色为化神，+2 / +3 / +4 / +5 分别提供 20%、30%、40%、50%。
const migratedLevels=[6,7,7,8];
function migrated(g){
  return g.attune==null?g:{...g,legacyAttune:true};
}
function migratedSlot(g,i){
  return {...migrated(g),forge:migratedLevels[i],mark:Math.max(g.mark||0,i===3?2:1)};
}
test('双栏旧档合并，优先神装，锁住换下的普通装备，满包时神装安全回藏',()=>{
  for(let free=0;free<=4;free++){
    const old=doubleRow(free),t=reload(old);
    assert.equal(t.equip.length,4);assert.ok(!('divineEquip' in t));
    assert.deepEqual(t.equip,old.divineEquip.slice(0,free).concat(old.equip.slice(free)).map(migratedSlot));
    assert.deepEqual(t.bag,old.bag.concat(old.equip.slice(0,free).map(g=>({...migrated(g),locked:true}))));
    assert.deepEqual(t.vault,old.vault.concat(old.divineEquip.slice(free).map(migrated)));
    assert.equal(t.bag.length,G.BAG);assert.equal(t.stones,old.stones);
    assert.deepEqual(t.equip.map(g=>g.forge),migratedLevels);assert.equal(t.forge,undefined);assert.equal(t.uid,old.uid);
    assert.equal(G.divineCount(t),5);assert.equal(G.Road.goal(G,t,8,0).value,1);
    assert.ok(G.recycleList(t).every(g=>old.bag.some(b=>b.id===g.id)));
    assert.deepEqual(reload(t),t);
  }
});
test('单栏旧档保留原属性，满包仍能填入神装空位，在途战斗只截去超出新上限的气血',()=>{
  const s=doubleRow(0);
  s.equip[1]=null;s.divineEquip[0]=null;
  const t=reload(s);
  assert.deepEqual(t.equip,[s.equip[0],s.divineEquip[1],s.equip[2],s.equip[3]].map(migratedSlot));
  assert.deepEqual(t.bag,s.bag);
  assert.deepEqual(reload(t),t);
  G.start(s,0);delete s.run.fighter;s.run.rules=57;s.run.hp=9999999;
  const mid=reload(s);
  assert.equal(mid.run.hp,G.stats(mid).hp);
  s.run.hp=123;assert.deepEqual(reload(s).run,{...s.run,fighter:mid.run.fighter});
  const v191=role();v191.equip[2]=legacy(v191,8);
  assert.deepEqual(reload(v191),v191);
});
test('拒绝旧专属栏中的错位、伪造、重复、未锁定装备',()=>{
  for(const change of [
    u=>u.divineEquip.pop(),u=>u.divineEquip[0]=u.equip[0],u=>u.equip[0]=u.divineEquip[0],
    u=>u.vault.push(u.divineEquip[0]),u=>u.divineEquip[2].locked=false,u=>u.divineEquip[2].slot=0
  ]){
    const u=doubleRow(1);change(u);assert.throws(()=>reload(u));
  }
});
test('一键穿戴按整套面板战力选择，换回普通装备后神通、淬炼属性与专属加成都不再生效',()=>{
  const s=role(36),regular=G.slots.map((_,i)=>gear(s,i)),myths=[9,6,8,7].map(z=>legacy(s,z));
  myths[2].attune=1;s.equip=regular.slice();
  const before=G.stats(s);
  for(const it of myths)G.keep(s,it);
  assert.deepEqual(G.stats(s),before);
  const expected=G.stats(s,myths);
  assert.deepEqual(G.bestSet(s),myths);
  assert.equal(G.equipAll(s),4);assert.equal(G.equipAll(s),0);
  assert.equal(G.divineCount(s),4);assert.deepEqual(s.bag,regular);
  assert.deepEqual(G.stats(s),expected);
  for(const it of regular)assert.equal(G.equip(s,it.id),'');
  assert.deepEqual(G.stats(s),before);assert.deepEqual(s.vault,myths);
  assert.deepEqual(reload(s),s);
});
test('换下竹影四件套后，新旧神戒均无额外静修加成，试穿与实际一致',()=>{
  const s=role(36),base=G.bonuses(s);
  s.equip=G.slots.map((_,i)=>gear(s,i));const old=s.equip[3],before=G.stats(s);
  assert.equal(G.bonuses(s).speed,base.speed+10);
  const ring=divine(s,3,4);G.keep(s,ring);
  const preview=s.equip.slice();preview[3]=ring;
  const projected=G.stats(s,preview),rate=G.rate(s,preview);
  assert.equal(G.equip(s,ring.id),'');assert.deepEqual(G.stats(s),projected);
  assert.equal(G.rate(s),rate);assert.equal(X.setCounts(s.equip)[0],3);
  assert.equal(G.bonuses(s).speed,base.speed);
  const upgrade=legacy(s,7);G.keep(s,upgrade);G.equip(s,upgrade.id);
  assert.equal(G.bonuses(s).speed,base.speed);
  assert.deepEqual(s.vault,[ring]);assert.equal(G.divineCount(s),2);
  G.equip(s,old.id);assert.deepEqual(G.stats(s),before);
});
test('普通装备满包时手动和一键换神装都保留原物，腾出一格后可以正常更换',()=>{
  const s=reload(doubleRow(0)),snapshot=structuredClone(s),sword=s.vault.find(g=>!g.slot);
  assert.match(G.equip(s,sword.id),/腾出/);
  assert.equal(G.equipAll(s),0);assert.deepEqual(s,snapshot);
  G.recycle(s,[s.bag[0].id]);assert.equal(G.equip(s,sword.id),'');
  assert.deepEqual(s.bag.at(-1),snapshot.equip[0]);
  assert.equal(G.unequip(s,0),'');assert.equal(s.vault.at(-1),sword);
  assert.deepEqual(reload(s),s);
});
test('只剩一件太初雷狱普通装备时，换上太初剑会提示失去灭世两件效果',()=>{
  const s=role(80),sword=legacy(s,9);
  s.clears.fill(1);s.equip[0]=gear(s,0,9);s.equip[3]=gear(s,3,9);G.keep(s,sword);
  const {click,document}=ui({[key]:JSON.stringify(s)});
  click('#nav-bag');click('#sheet [data-a="filter"][data-id="4"]');
  click('#sheet [data-a="detail"][data-id="'+sword.id+'"]');
  const note=document.querySelector('#popup').textContent;
  assert.match(note,/失去灭世2件（攻击 \+22%）/);
  assert.doesNotMatch(note,/失去灭世4件|失去灭世四件共鸣/);
});
test('换上太初剑预览失去灭世四件属性与共鸣，保留普通三件组成的两件套',()=>{
  const s=role(80),sword=legacy(s,9);
  s.clears.fill(1);s.paths.style=X.schoolsBySet[9];s.paths.mastery[s.paths.style]=6;
  s.equip=G.slots.map((_,i)=>gear(s,i,9));G.keep(s,sword);
  const {click,document}=ui({[key]:JSON.stringify(s)});
  click('#nav-bag');click('#sheet [data-a="filter"][data-id="4"]');
  click('#sheet [data-a="detail"][data-id="'+sword.id+'"]');
  const note=document.querySelector('#popup').textContent;
  assert.match(note,/基础散件 · 不计入套装/);
  assert.match(note,/旧版装备，暂按基础神装生效/);
  assert.doesNotMatch(note,/雷劫诛魔剑|天罚|上古散件/);
  assert.match(note,/失去灭世4件/);
  assert.match(note,/失去灭世四件共鸣/);
  assert.doesNotMatch(note,/失去灭世2件/);
});
test('流派配装仅切换心法时，预览的四件共鸣变化与穿戴方案一致',()=>{
  const style=X.schoolsBySet[9];
  for(const [before,after,change] of [[2,style,'激活'],[style,2,'失去'],[style,style,'']]){
    const s=role(80);G.join(s,1);
    s.equip=G.slots.map((_,i)=>gear(s,i,9));
    s.paths.mastery[style]=s.paths.mastery[2]=6;
    s.paths.style=after;G.Plans.save(s,0);s.paths.style=before;
    const {click,document,state}=ui({[key]:JSON.stringify(s)});
    click('#nav-bag');click('#sheet [data-a="plans"]');
    const note=document.querySelector('#popup .desc').textContent;
    assert.deepEqual(note.match(/(?:激活|失去)灭世四件共鸣/g)||[],change?[change+'灭世四件共鸣']:[]);
    assert.equal(state().paths.style,before);
    click('#popup [data-a="applyPlan"][data-id="0"]');
    assert.equal(state().paths.style,after);
    assert.equal(X.combatKit(state()).origin,after===style?9:-1);
  }
});
test('界面只保留四个共用格，神藏筛选、强化、灵纹、换装和卸下都指向同一部位',()=>{
  const s=role(36),ordinary=gear(s,0),myth=legacy(s,9);
  myth.mark=1;s.clears[0]=1;G.keep(s,ordinary);G.keep(s,myth);
  const {click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  click('#app [data-a="settings"]');assert.equal(get('#popup .creator').textContent,'Creator  SubwayXX');
  click('#popup .cross');click('#nav-bag');
  assert.equal(document.querySelectorAll('#sheet .worn .gear').length,4);
  assert.equal(get('#sheet .divineRack'),null);
  click('#sheet [data-a="filter"][data-id="4"]');
  assert.equal(document.querySelectorAll('#sheet .worn .gear').length,4);
  click('#sheet [data-a="best"]');
  assert.equal(state().equip[0].id,myth.id);assert.equal(state().bag[0].id,ordinary.id);
  click('#sheet .worn [data-a="detail"]');click('#popup [data-a="forge"]');
  assert.equal(state().equip[0].forge,1);assert.match(get('#popup h4').textContent,/太初剑/);
  const iron=state().paths.iron;
  click('#popup [data-a="forgeTraits"]');click('#popup [data-a="pickTrait"]');click('#popup [data-a="applyTrait"]');
  assert.equal(state().paths.iron,iron-100);click('#popup .cross');
  assert.equal(state().equip[0].attune,0);
  click('#nav-bag');click('#sheet [data-a="detail"][data-id="'+ordinary.id+'"]');
  assert.match(get('#popup .compareGear').textContent,/太初剑/);click('#popup [data-a="equip"]');
  assert.equal(state().equip[0].id,ordinary.id);assert.equal(state().vault[0].id,myth.id);
  click('#sheet .worn [data-a="detail"]');click('#popup [data-a="unequip"]');
  assert.equal(state().bag[0].id,ordinary.id);assert.ok(state().equip.every(g=>!g));
});
