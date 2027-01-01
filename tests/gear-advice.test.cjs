'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {rng}=require('./progression.cjs');
const {X}=G,half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
function item(s,z,slot,loot=false){
  const values=[.5,loot?.99:.01,loot?.99:.01];
  return G.makeGear(s,z,slot,1,()=>values.shift());
}
function inventory(s){
  const game=ui({[key]:JSON.stringify(s)}),get=q=>game.document.querySelector(q);
  game.click('#nav-bag');
  const card=g=>get('#sheet [data-a="detail"][data-id="'+g.id+'"]');
  return {...game,get,card,dot:()=>!get('#nav-bag .dot').hidden};
}
test('单件试穿和详情同源，寻宝高评分不触发优标、红点或自动换装，反向换装可提升',()=>{
  const s=role(18),a=item(s,0,0),b=item(s,0,0,true);
  s.equip[0]=a;G.keep(s,b);
  assert.ok(G.score(s,b)>G.score(s,a));
  assert.equal(G.gearPreview(s,b).delta,-24);
  const p=inventory(s);assert.equal(p.card(b).querySelector('.upgrade'),null);assert.ok(!p.dot());
  p.click('#sheet [data-a="best"]');assert.equal(p.state().equip[0].id,a.id);
  G.equip(s,b.id);
  const q=inventory(s);assert.ok(q.card(a).querySelector('.upgrade.topPick'));assert.ok(q.dot());
  q.click('#sheet [data-a="detail"][data-id="'+a.id+'"]');assert.match(q.get('.gearMain').textContent,/战力 \+24/);
  q.click('#popup .cross');q.click('#sheet [data-a="best"]');
  assert.equal(q.state().equip[0].id,a.id);assert.ok(!q.dot());
});
test('锁标与优标独立，按整个部位排名，已穿戴不标优，锁定的神装照常推荐',()=>{
  const s=role(70),w=item(s,7,0),g=item(s,8,0),strong=G.makeRelic(s,8,0,half);
  w.locked=g.locked=true;w.forge=1;s.equip[0]=w;G.keep(s,g);G.keep(s,strong);
  const p=inventory(s);
  for(const it of [w,g,strong])assert.ok(p.card(it).querySelector('.gearLock'));
  assert.ok(!p.card(w).querySelector('.upgrade'));
  assert.ok(p.card(g).querySelector('.upgrade:not(.topPick)'));
  assert.ok(p.card(strong).querySelector('.upgrade.topPick'));
  assert.ok(p.dot());p.click('#sheet [data-a="filter"][data-id="4"]');
  assert.ok(p.card(strong).querySelector('.gearLock'));assert.ok(p.card(strong).querySelector('.topPick'));
  p.click('#sheet [data-a="best"]');assert.equal(p.state().equip[0].id,strong.id);
  assert.ok(!p.dot());assert.equal(p.card(strong).querySelector('.upgrade'),null);
});
test('候选跨页同分只标一件金优，换装后平分保留原装且没有红点',()=>{
  const s=role(20);
  for(let i=0;i<32;i++)G.keep(s,item(s,1,0));
  const p=inventory(s);assert.equal(p.document.querySelectorAll('#sheet .upgrade').length,30);
  const first=p.document.querySelectorAll('#sheet .topPick').length;
  p.click('#sheet [data-a="bagPage"][data-id="1"]');
  assert.equal(first+p.document.querySelectorAll('#sheet .topPick').length,1);
  p.click('#sheet [data-a="best"]');assert.ok(!p.dot());
  const t=p.state(),copy=structuredClone(t);assert.equal(G.equipAll(t),0);assert.deepEqual(t,copy);
});
test('失去星潮四件攻击加成会降战力，整套比较阻止误换；同评分灵纹属性按试穿结果判断',()=>{
  const s=role(68);s.equip=G.slots.map((_,i)=>item(s,7,i));
  const robe=item(s,8,1);G.keep(s,robe);
  // With the V20.88 survival estimate, the unrefined swap is now good.
  assert.equal(G.gearPreview(s,robe).delta,29966);assert.equal(G.gearAdvice(s).gain,29966);
  s.equip[1].forge=8;s.equip[1].mark=2;
  assert.equal(G.gearPreview(s,robe).delta,3088);
  assert.equal(G.gearAdvice(s).gain,3088);
  s.equip[1].forge=9;
  assert.ok(G.score(s,robe)>G.score(s,s.equip[1]));assert.equal(G.gearPreview(s,robe).delta,-7830);
  assert.equal(G.gearAdvice(s).gain,0);assert.equal(G.equipAll(s),0);
  const t=role(72),sword=item(t,8,0);t.clears.fill(1);t.equip[0]=item(t,8,0);
  t.equip[0].mark=sword.mark=3;t.equip[0].attune=1;sword.attune=0;G.keep(t,sword);
  assert.equal(G.score(t,sword),G.score(t,t.equip[0]));
  assert.equal(G.gearAdvice(t).gains.get(sword.id),2020);
  assert.equal(G.equipAll(t),1);assert.equal(t.equip[0],sword);
});
test('两件单换均降战力但合穿更强，行囊显示搭配红点，保护推荐实物并整套穿戴',()=>{
  // At six ranks both individual swaps still lose power.
  const s=role(32);for(const slot of [1,2]){s.equip[slot]=item(s,0,slot);G.keep(s,item(s,1,slot))}
  const before=G.displayStats(s).power,a=G.gearAdvice(s);
  assert.deepEqual(s.bag.map(g=>G.gearPreview(s,g).delta),[-33,-10]);
  assert.equal(a.gains.size,0);assert.equal(a.gain,230);
  assert.deepEqual(G.recycleList(s),[]);
  const p=inventory(s);assert.ok(p.dot());assert.equal(p.get('#sheet .upgrade'),null);
  p.click('#sheet [data-a="gearPlan"]');assert.match(p.get('#popup').textContent,/激活月魄2件/);
  p.click('#popup [data-a="best"]');assert.ok(!p.get('#popup').open);assert.ok(!p.dot());
  const t=p.state();assert.equal(G.displayStats(t).power,before+230);assert.ok(t.equip[1].zone===1&&t.equip[2].zone===1);
  assert.deepEqual(t.paths,s.paths);assert.deepEqual(reload(t),t);
});
test('方案预览提示神通与共鸣变化，正在执行的战斗快照和已保存方案不变',()=>{
  const s=role(80);s.xp=0;s.clears.fill(1);G.join(s,1);s.paths.style=X.schoolsBySet[9];s.paths.mastery[s.paths.style]=6;
  s.equip=G.slots.map((_,i)=>item(s,9,i));G.Plans.save(s,0);
  const g=G.huntRelic(s,7,half);g.forge=12;G.keep(s,g);assert.equal(X.resonantSet(s),9);
  const p=inventory(s);assert.match(p.get('.gearAdvice').textContent,/失去灭世四件共鸣/);
  assert.match(p.get('.gearAdvice').textContent,/获得「龙吟」/);
  assert.equal(G.start(s,0),'');const before=structuredClone(s);
  assert.equal(G.equipAll(s),1);assert.deepEqual(s.run,before.run);assert.deepEqual(s.plans,before.plans);
  assert.equal(X.resonantSet(s),-1);assert.deepEqual(reload(s),s);
});
test('满包不允许的提升不会亮红点，有其他部位同时腾格时可整套更换且不丢装备',()=>{
  const s=role(80);s.xp=0;s.equip[0]=item(s,8,0);
  const sword=G.huntRelic(s,7,half);G.keep(s,sword);
  for(let i=0;i<G.BAG;i++)G.keep(s,item(s,0,0));
  const a=G.gearAdvice(s);assert.ok(a.blocked);assert.equal(a.gain,0);
  assert.ok(!inventory(s).dot());assert.equal(a.gains.has(sword.id),false);const before=structuredClone(s);
  assert.equal(G.equipAll(s),0);assert.deepEqual(s,before);
  s.bag.pop();const robe=item(s,3,1);G.keep(s,robe);
  const all=()=>[...s.bag,...s.vault,...s.equip.filter(Boolean)].map(g=>g.id).sort((a,b)=>a-b);
  const ids=all();assert.equal(G.equipAll(s),2);assert.equal(s.equip[0],sword);assert.equal(s.equip[1],robe);
  assert.equal(s.bag.length,G.BAG);assert.deepEqual(all(),ids);assert.deepEqual(reload(s),s);
});
test('不同境界、战丹、词条、套装和神装的组合搜索与穷举一致，反复点击不降战力',()=>{
  for(let seed=1;seed<=80;seed++){
    const r=rng(seed*153),s=role(seed%81);G.join(s,seed%5);
    s.clears.fill(3);s.paths.depths.fill(3);s.known.fill(5);s.active=seed%3?[0,3,6]:[];
    s.paths.style=seed%5;s.paths.mastery.fill(10);
    if(seed%2)s.paths.effects[3]=s.clock+9000;
    if(seed%4===2)s.paths.effects[4]=s.clock+9000;
    const choices=G.slots.map((_,i)=>{
      const options=[];
      for(let j=0;j<4;j++){
        const zone=seed%2?7+Math.floor(r()*3):Math.floor(r()*4);
        const g=j===3&&seed%3?G.makeRelic(s,zone,i,r):G.makeGear(s,zone,i,Math.floor(r()*5),r);
        g.forge=Math.floor(6*r());g.mark=Math.floor(4*r());
        if(r()>.3)g.attune=Math.floor(3*r());
        if(!j)s.equip[i]=g;else G.keep(s,g);
        options.push(g);
      }
      return options;
    });
    const before=G.displayStats(s).power;let max=before;
    for(const a of choices[0])for(const b of choices[1])for(const c of choices[2])for(const d of choices[3])
      max=Math.max(max,G.displayStats(s,[a,b,c,d]).power);
    const advice=G.gearAdvice(s);
    assert.equal(advice.gain,max-before,'seed '+seed);
    assert.equal(G.displayStats(s,advice.best).power,max);
    for(const g of [...s.bag,...s.vault])assert.equal(advice.gains.get(g.id)??0,Math.max(0,G.gearPreview(s,g).delta));
    G.equipAll(s);assert.equal(G.displayStats(s).power,max);assert.equal(G.equipAll(s),0);
  }
});
test('玄甲丹到期后再按一键穿戴，重新计算推荐并关闭过期的搭配预览',()=>{
  const r=rng(77),s=role(70);s.active=[3,6,1];s.known.fill(5);s.clears.fill(1);
  s.equip=G.slots.map((_,i)=>G.makeGear(s,7,i,4,r));const g=G.makeGear(s,7,1,4,r);G.keep(s,g);
  assert.equal(G.resonance(s.active).damage,1.10);
  const swap=s.equip.slice();swap[g.slot]=g;
  const difference=()=>G.displayStats(s,swap).power-G.displayStats(s).power;
  assert.equal(difference(),-4290);
  assert.equal(G.gearPreview(s,g).delta,difference());
  s.paths.effects[4]=s.clock+2000;
  assert.equal(difference(),4800);
  assert.equal(G.gearAdvice(s).gain,difference());
  const p=inventory(s);assert.ok(p.dot());p.click('#sheet [data-a="gearPlan"]');
  assert.ok(p.get('#popup').open);p.step(3000);
  assert.ok(!p.get('#popup').open);assert.ok(!p.dot());assert.equal(p.get('.gearAdvice'),null);
  assert.equal(p.card(g).querySelector('.upgrade'),null);
  p.click('#sheet [data-a="best"]');assert.deepEqual(p.state().equip,s.equip);
});
test('普通装备、神通和四件共鸣的组合在满背包下也按实际容量求最优解',()=>{
  for(let seed=1;seed<=8;seed++){
    const r=rng(819*seed),s=role(80);s.known.fill(5);s.active=[3,19,14];
    s.clears.fill(3);s.paths.style=X.schoolsBySet[9];s.paths.mastery.fill(10);
    s.paths.artifact=2;s.paths.artOwned[2]=true;s.paths.spirits[2]=true;s.paths.artLv=10;
    s.equip=G.slots.map((_,i)=>i<seed%4?G.makeRelic(s,9,i,r):G.makeGear(s,9,i,4,r));
    const candidates=G.slots.map((_,i)=>{
      const regular=G.makeGear(s,9,i,4,r);G.keep(s,regular);
      const list=[s.equip[i],regular];
      for(const [index,info] of X.bossGear.entries())if(info.slot===i){
        const g=G.huntRelic(s,index,r);G.keep(s,g);list.push(g);
      }
      return list;
    });
    while(s.bag.length<G.BAG)G.keep(s,{...s.bag[0],id:s.uid++});
    let max=G.displayStats(s).power;
    const occupied=s.equip.filter(G.divine).length;
    for(const a of candidates[0])for(const b of candidates[1])for(const c of candidates[2])for(const d of candidates[3]){
      const gear=[a,b,c,d];
      if(gear.filter(G.divine).length>occupied)continue;
      max=Math.max(max,G.displayStats(s,gear).power);
    }
    const before=G.displayStats(s).power,advice=G.gearAdvice(s);
    assert.equal(advice.gain,max-before);
    assert.equal(G.displayStats(s,advice.best).power,max);
    assert.equal(!!G.gearAdvice(s,true).gain,!!advice.gain);
    G.equipAll(s);assert.equal(G.displayStats(s).power,max);assert.ok(s.bag.length<=G.BAG);assert.equal(G.equipAll(s),0);
  }
});
