'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {X}=G,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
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
test('旧存档移入神藏专属栏，行囊满、镶嵌、锁词条、强化和战斗进度均保留',()=>{
  const s=role(27);
  delete s.divineEquip;
  s.equip=[G.legend(s,9,half),gear(s,1),G.legend(s,8,half),gear(s,3)];
  Object.assign(s.equip[2],{mark:2,gem:0,pins:[0]});
  s.forge=[2,3,4,5];s.vault=[G.legend(s,6,half)];
  s.bag=Array.from({length:G.BAG},(_,i)=>gear(s,i%4));
  const legacy={...s,divineEquip:[s.equip[0],null,s.equip[2],null],equip:[null,s.equip[1],null,s.equip[3]]};
  G.start(legacy,0);legacy.run.hp=123;s.run=legacy.run;
  const t=reload(s);
  assert.deepEqual(t,legacy);assert.deepEqual(reload(t),t);
  assert.equal(G.divineCount(t),3);
  assert.equal(G.unequip(t,1),'行囊已满');
  assert.equal(G.equip(t,t.vault[0].id),'');assert.deepEqual(t.equip[1],s.equip[1]);
  assert.equal(G.unequip(t,5),'');assert.deepEqual(t.vault,s.vault);
  assert.deepEqual(t.bag,s.bag);
  for(const change of [
    u=>u.divineEquip.pop(),u=>u.divineEquip[0]=u.equip[1],u=>u.equip[0]=u.divineEquip[0],
    u=>u.vault.push(u.divineEquip[0]),u=>u.divineEquip[2].locked=false,u=>u.divineEquip[2].slot=0
  ]){
    const u=reload(t);change(u);assert.throws(()=>reload(u));
  }
});
test('一键穿戴同时选出八件，神藏页只换神装，普通高分装备不被神装挤掉',()=>{
  const s=role(36);
  const regular=G.slots.map((_,i)=>gear(s,i)),myths=[9,6,8,7].map(z=>G.legend(s,z,half));
  for(const g of [...regular,...myths])G.keep(s,g);
  assert.deepEqual(G.bestSet(s),regular.concat(myths));assert.deepEqual(G.recycleList(s),[]);
  assert.equal(G.equipAll(s,true),4);assert.deepEqual(s.divineEquip,myths);
  assert.deepEqual(s.equip,[null,null,null,null]);
  const pre=G.stats(s);
  assert.equal(G.equipAll(s),4);assert.equal(G.equipAll(s),0);
  assert.deepEqual(G.worn(s),regular.concat(myths));assert.equal(G.divineCount(s),4);
  assert.ok(G.stats(s).power>pre.power);
  assert.equal(G.Road.goal(G,s,8,0).value,1);
  assert.equal(s.vault.length+s.bag.length,0);
  assert.equal(G.unequip(s,0),'');assert.deepEqual(G.recycleList(s),[]);
  assert.deepEqual(X.feedable(s),[]);
  assert.deepEqual(reload(s),s);
});
test('神戒与普通戒同穿，换装预览与实际一致，超出四件的同套装只生效一次',()=>{
  const s=role(36),base=G.bonuses(s);
  s.equip=G.slots.map((_,i)=>gear(s,i));
  const standard=G.rate(s),before=G.stats(s);
  assert.equal(G.bonuses(s).speed,base.speed+10);
  const ring=divine(s,3);G.keep(s,ring);
  const preview=G.worn(s);preview[G.gearIndex(ring)]=ring;
  const projected=G.stats(s,preview),rate=G.rate(s,preview);
  assert.equal(G.equip(s,ring.id),'');assert.deepEqual(G.stats(s),projected);
  assert.equal(G.rate(s),rate);assert.ok(rate>standard);assert.ok(projected.atk>before.atk);
  assert.equal(X.setCounts(G.worn(s))[0],4);assert.equal(G.bonuses(s).speed,base.speed+10+15);
  const upgrade=G.legend(s,7,half);G.keep(s,upgrade);G.equip(s,upgrade.id);
  assert.equal(G.bonuses(s).speed,base.speed+10+15+10);
  assert.deepEqual(s.vault,[ring]);assert.equal(G.divineCount(s),2);
  G.unequip(s,7);assert.deepEqual(G.stats(s),before);
});
test('设置署名、神藏栏、强化、淬炼、卸下与穿戴操作指向正确的一排',()=>{
  const s=role(36),ordinary=gear(s,0),myth=G.legend(s,9,half);
  s.paths.gems[0]=1;G.keep(s,ordinary);G.keep(s,myth);
  const {click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  click('#app [data-a="settings"]');assert.equal(get('#popup .creator').textContent,'Creator  SubwayXX');
  click('#popup .cross');click('#nav-bag');
  for(const rack of ['.regularRack','.divineRack'])assert.equal(document.querySelectorAll(rack+' .gear').length,4);
  click('#sheet .divineRack .gear.empty');click('#sheet [data-a="best"]');
  assert.equal(state().divineEquip[0].id,myth.id);assert.equal(state().equip[0],null);
  click('#sheet .divineRack [data-a="detail"]');click('#popup [data-a="forge"]');
  assert.equal(state().forge[0],1);assert.match(get('#popup h4').textContent,/雷劫诛魔剑/);
  click('#popup [data-a="x-tune"]');click('#sheet [data-a="x-socket"]');
  assert.equal(state().divineEquip[0].gem,0);
  click('#nav-bag');click('#sheet [data-a="best"]');
  assert.equal(state().equip[0].id,ordinary.id);assert.equal(state().divineEquip[0].id,myth.id);
  click('#sheet .divineRack [data-a="detail"]');click('#popup [data-a="unequip"]');
  assert.equal(state().equip[0].id,ordinary.id);assert.equal(state().vault[0].id,myth.id);
  click('#sheet .regularRack [data-a="detail"]');click('#popup [data-a="unequip"]');
  assert.equal(state().bag[0].id,ordinary.id);assert.ok(G.worn(state()).every(g=>!g));
});
