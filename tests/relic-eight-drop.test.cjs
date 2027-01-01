'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const half=()=>.5,reload=s=>G.restore(G.packSave(JSON.stringify(s)));
const names=['太初剑','九霄袍','长生佩','乾坤戒','逐风剑','玄霜袍','听泉佩','惊鸿戒'];

test('总概率边界不变，命中后八件均分，以一次抽签同时确定部位和神通',()=>{
  assert.deepEqual(G.baseRelics.map(r=>r.name),names);
  assert.deepEqual(G.relics,G.baseRelics.slice(0,4));
  const s=role(80);
  for(const boss of [false,true])for(let tier=0;tier<4;tier++){
    const edge=(tier+1)/(boss?30000:300000),uid=s.uid;
    let calls=0;
    assert.equal(G.rollRelic(s,0,boss,()=>{calls++;return edge},tier),null);
    assert.equal(calls,1);assert.equal(s.uid,uid);
    // Check both sides of each 1/8 boundary, including 0 and the last draw.
    for(const offset of [0,1/8-Number.EPSILON]){
      const drops=[];
      for(let i=0;i<8;i++){
        const seq=[edge-Number.EPSILON,i/8+offset];
        calls=0;
        const g=G.rollRelic(s,0,boss,()=>{calls++;return seq.shift()??.5},tier);
        assert.equal(calls,12); // chance, selection and two calls per affix
        assert.equal(g.slot,Math.floor(i/2));assert.equal(g.variant,i%2||undefined);
        assert.equal(g.mods.length,5);assert.ok(g.locked);
        assert.equal(g.hunt,undefined);assert.equal(g.star,undefined);
        drops.push(G.itemName(g));
      }
      assert.deepEqual(drops.sort(),names.slice().sort());
    }
    assert.equal(s.uid,uid+16);
  }
});

test('同部位新旧基础神装采用相同主属性、强化、词条，穿戴换回和存档保留原物',()=>{
  const s=role(80);
  for(let i=0;i<4;i++){
    const original=G.makeRelic(s,0,i,half),alternate=G.makeRelic(s,9,i,half,false,1);
    assert.ok(!('variant' in original));assert.equal(G.relicInfo(original),G.relics[i]);
    assert.equal(G.relicInfo(alternate),G.baseRelics[4+i]);
    assert.deepEqual(alternate.mods,original.mods);assert.equal(alternate.value,original.value);
    for(const forge of [0,5,12,20]){
      for(const item of [original,alternate])item.forge=forge;
      for(let lv=0;lv<=G.MAX;lv++)assert.equal(G.boost({lv},original),G.boost({lv},alternate));
    }
    for(const g of [original,alternate])Object.assign(g,{mark:G.Temper.markAt(20),attune:1,pins:[0],forgeFails:3});
    s.equip[i]=original;G.keep(s,alternate);
  }
  const t=reload(s);
  assert.deepEqual(t.equip,s.equip);assert.deepEqual(t.vault,s.vault);
  assert.deepEqual(t.equip.map(G.itemName),names.slice(0,4));
  for(const g of s.vault)assert.equal(G.equip(t,g.id),'');
  const u=reload(t);
  assert.deepEqual(u.equip,s.vault);assert.deepEqual(u.vault,s.equip);
  assert.deepEqual(u.equip.map(G.itemName),names.slice(4));
  assert.deepEqual(G.partyArts(u).divinity.types,[6,6,6,6]);
  assert.ok(G.X.setCounts(u.equip).every(n=>n===0));
  assert.equal(G.X.resonantSet(u),-1);
  for(const g of s.equip)assert.equal(G.equip(u,g.id),'');
  assert.deepEqual(reload(u).equip,s.equip);
});

test('不允许伪造标记，普通装备、首领、旧封印、七宿与新版基础神装身份互斥',()=>{
  const s=role(80);
  s.equip[0]=G.makeRelic(s,0,0,half);
  s.equip[1]={...G.makeRelic(s,6,1,half),seal:0};
  s.equip[2]=G.makeGear(s,0,2,4,half);
  s.equip[3]=G.makeRelic(s,1,3,half,true);
  s.vault.push(G.huntRelic(s,0,half));
  assert.deepEqual(reload(s).equip,s.equip);
  for(const variant of [0,2,-1,1.5,true,'1',null]){
    const t=structuredClone(s);t.equip[0].variant=variant;
    assert.throws(()=>reload(t),/存档格式/);
  }
  for(const i of [0,1,2,3,4]){
    const t=structuredClone(s),g=i===4?t.vault[0]:t.equip[i];
    if(i===0)g.firstClear=true;
    if(i===3)g.star=true;
    g.variant=1;
    assert.equal(G.X.validGear(g),false);
    assert.throws(()=>reload(t),/存档格式/);
  }
});

test('秘境在线和离线同种子结算，普通、精英、首领的神装与普通装备可同时掉落',()=>{
  for(const w of [0,G.zones[0].elites[0],G.zones[0].mobs.length-1]){
    const s=role(71);s.clears.fill(1);s.paths.depths.fill(3);s.repeat=false;s.speed=1;
    assert.equal(G.start(s,0,3),'');s.run.w=w;s.run.enemy=1;
    const boss=G.isBoss(s.run),chance=4/(boss?30000:300000);
    for(const offline of [false,true]){
      const t=structuredClone(s),seq=[.6,chance-Number.EPSILON,.99];
      G.advance(t,t.clock+1050,()=>seq.shift()??.6,{offline});
      const u=reload(t),r=(u.run||u.result).reward;
      assert.equal(r.divine,1);assert.equal(r.gear,2);
      assert.deepEqual(u.vault,[r.top]);assert.equal(G.itemName(r.top),'惊鸿戒');
      assert.equal(u.bag.length,1);assert.equal(u.bag[0].q,boss?1:0);
      const miss=structuredClone(s),atEdge=[.6,chance];
      G.advance(miss,miss.clock+1050,()=>atEdge.shift()??.6,{offline});
      assert.equal(miss.vault.length,0);assert.equal(miss.bag.length,1);
    }
  }
});

test('放虎归山新传书共用八件，旧传书仍按原部位兑现，三胜判定与词条序列不变',()=>{
  const s=role(8),W=G.Wild;
  G.join(s,0);G.learn(s,0);s.clears[0]=1;W.tick(s,1800000,0);
  const c=s.wild.active;
  Object.assign(c,{wins:3,relicPool:8,route:0,last:{win:true,turns:1,enemy:0,hp:40,name:'霜蚕',log:[]}});
  const seen=new Set();
  for(c.seed=1;c.seed<=4096;c.seed++){
    const fresh=W.reward(c).gear,old={...c};delete old.relicPool;
    const legacy=W.reward(old).gear;
    assert.equal(fresh.q,legacy.q);assert.equal(legacy.variant,undefined);
    if(!G.divine(fresh))continue;
    const {variant,...other}=fresh;
    assert.deepEqual(other,legacy);seen.add(G.itemName(fresh));
    if(variant&&seen.size===8){
      s.wild.active=old;
      const t=reload(s);assert.deepEqual(W.reward(t.wild.active).gear,legacy);
      W.act(t,'take');assert.deepEqual(reload(t).vault,[{...legacy,id:s.uid}]);
      return;
    }
  }
  assert.fail('未覆盖全部八件基础神装');
});

test('放虎归山在第三胜才确定奖励池，旧档二胜的弟子也能取得新神装',()=>{
  let s=G.fresh(61,()=>.42);
  G.chooseRole(s,'female','竹隐');G.join(s,0);G.learn(s,0);s.clears[0]=1;
  const W=G.Wild;
  W.tick(s,1800000,0);
  for(let n=1;n<=3;n++){
    W.act(s,'go',0);W.tick(s,7200000,-1);
    s=reload(s);
    assert.equal(s.wild.active.wins,n);
    assert.equal(s.wild.active.relicPool,n===3?8:undefined);
  }
  assert.equal(G.itemName(W.reward(s.wild.active).gear),'玄霜袍');
  W.act(s,'take');assert.equal(G.itemName(reload(s).vault[0]),'玄霜袍');
});
