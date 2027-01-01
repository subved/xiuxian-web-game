'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs');
const B=G.Bonds,X=G.X,save=s=>({[key]:JSON.stringify(s)});
const reopen=s=>G.restore(JSON.stringify(s));
function inventory(cores,iron=500){
  const s=role(80);s.xp=0;s.clears.fill(1);B.meet(s,B.bambooId);s.paths.cores=cores;s.paths.iron=iron;return s;
}
const by=(p,q)=>p.document.querySelector(q);
const go=(p,a,id,root='#sheet')=>p.click(root+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
function forge(p){
  p.click('#nav-journey');go(p,'x-forgeTab',0);go(p,'x-forgeTab',1);
}
const retired=/上古神装|上古专属|上古四件|上古四境专属|镇海玄武袍|吞星灵戒|天狐玲珑佩|雷劫诛魔剑|刷首领专属|专属期望|undefined|NaN/;
test('图鉴列出十七种，旧藏品按部位去重，精魄和秘境指引不再推荐旧配方',()=>{
  const s=inventory([12,6,2,3,4,18,0,0,0,0]);
  for(const [slot,z] of [9,6,8,7].entries()){
    s.vault.push({...G.makeRelic(s,z,slot,()=>.5),seal:z-6});
    s.vault.push(G.makeRelic(s,z,slot,()=>.5));
  }
  for(let i=0;i<8;i++)s.vault.push(G.huntRelic(s,i,()=>.5));
  const p=ui(save(s));p.click('#nav-bag');go(p,'filter',4);go(p,'relicGuide');
  const popup=()=>by(p,'#popup').textContent;
  assert.match(popup(),/神藏收集 · 12 \/ 17/);assert.doesNotMatch(popup(),retired);
  assert.equal(p.document.querySelectorAll('#popup .relicAnchor').length,3);
  assert.equal(p.document.querySelectorAll('#popup .relicRow').length,9);
  assert.equal(p.document.querySelectorAll('#popup .huntEntry').length,8);
  go(p,'close',null,'#popup');go(p,'cores');
  assert.doesNotMatch(popup(),retired);assert.match(popup(),/可铸九幽蚀心佩/);
  go(p,'x-forgeTab',1,'#popup');
  assert.match(by(p,'.coreSummary').textContent,/精魄总计 45 枚/);
  assert.equal(by(p,'[data-a="x-legend"]'),null);
  assert.equal(p.document.querySelectorAll('.huntPick button').length,8);
  for(let i=4;i<8;i++){
    go(p,'x-bossRecipe',i);assert.doesNotMatch(by(p,'#sheet').textContent,retired);
    go(p,'zone',i+2);assert.match(popup(),/精魄.*查看用途/);assert.doesNotMatch(popup(),retired);
    assert.ok(!by(p,'#popup [data-a=scout]'));
    p.click('#popup .cross');
  }
});
test('八件基础神装按部位成对展示，试演、重复持有、换装预览与部位筛选不串件',()=>{
  const s=role(18);
  s.reduced=true;
  for(let i=0;i<4;i++){
    s.equip[i]=G.makeRelic(s,0,i,()=>.5);
    s.vault.push(G.makeRelic(s,0,i,()=>.5,false,1));
  }
  s.vault.push(G.makeRelic(s,0,3,()=>.5,false,1));
  const p=ui(save(s)),pop=by(p,'#popup'),before=p.state();
  p.click('#nav-bag');go(p,'filter',4);
  assert.match(by(p,'#sheet .vaultBanner').textContent,/17 种专属神通/);
  go(p,'relicGuide');
  assert.match(pop.textContent,/神藏收集 · 8 \/ 17.*基础八件.*每件各占 1\/8/s);
  const rows=[...pop.querySelectorAll('.relicPair .relicRow')];
  assert.equal(rows.length,8);
  assert.match(rows[7].textContent,/持有 ×2/);
  for(const [j,row] of rows.entries()){
    const slot=Math.floor(j/2),id=slot+(j%2)*4,r=G.baseRelics[id];
    assert.equal(row.closest('section').getAttribute('aria-label'),G.slots[slot]);
    assert.ok(row.textContent.includes(r.name+' '+r.skill+r.effect));
    if(j%2===0)assert.match(row.textContent,/已穿戴/);
    assert.equal(row.querySelector('button').dataset.id,String(id));
    go(p,'demo',id,'#popup');
    assert.equal(pop.querySelector('h3').textContent,r.name+' · '+r.skill);
    assert.equal(pop.querySelector('.centertext').textContent,r.effect);
    assert.equal(pop.querySelector('.demo .sigil').outerHTML,row.querySelector('.sigil').outerHTML);
    go(p,'relicGuide',id,'#popup');
  }
  go(p,'close',null,'#popup');
  for(let i=0;i<4;i++){
    go(p,'filter',i);
    const g=s.vault[i],r=G.relicInfo(g);
    assert.match(by(p,'#sheet .gears:not(.worn)').textContent,new RegExp(r.name));
    go(p,'detail',g.id);
    assert.ok(pop.querySelector('.divineSkill').textContent.includes(r.effect));
    assert.ok(pop.textContent.includes('失去「'+G.relics[i].skill+'」 · 获得「'+r.skill+'」'));
    go(p,'close',null,'#popup');
  }
  assert.deepEqual(p.state(),before);
});
test('四档秘境保留首通与重刷奖励，路线、难度说明和图鉴隐藏倍率与总掉率数值',()=>{
  const odds=/[%％]|1\s*\/\s*\d|\d\s*倍/;
  for(const cleared of [false,true]){
    const s=role();
    if(cleared){
      s.clears[0]=40;s.paths.depths[0]=3;B.meet(s,B.bambooId);
      s.tracks=Object.fromEntries(G.tiers.map((_,t)=>[t,Array.from({length:10},(_,i)=>[0,i?29:28])]));
    }
    const p=ui(save(s));p.click('#nav-zones');
    assert.equal(by(p,'#sheet .zone[data-id="0"] .ztext small').textContent,cleared?'炼狱已通':'可挑战');
    go(p,'zone',0);
    for(const [tier,d] of G.tiers.entries()){
      go(p,'mode',tier,'#popup');
      assert.ok(!by(p,'#popup .tierRates, #popup .routeReport'));
      assert.doesNotMatch(by(p,'#popup').textContent,/轮通关|每小时|收益预估|本档战绩|刷精魄|观察通关速度|试算|每档十轮/);
      assert.ok(!by(p,'#popup [data-a=scout]'));
      assert.equal(!!by(p,'#popup [data-a=start]'),cleared||tier===0);
      const rewards=by(p,'#popup .routeRewards').textContent;
      assert.doesNotMatch(rewards,odds);assert.doesNotMatch(rewards,/每关都有机会额外掉落基础神装/);
      assert.equal(!!by(p,'#popup .routeTip'),!cleared);
      assert.doesNotMatch(by(p,'#popup').textContent,/击败精英回血/);
      assert.equal(p.document.querySelectorAll('#popup .route button').length,G.zones[0].mobs.length);
      assert.equal(rewards.includes('首通必得'),!cleared);
      assert.doesNotMatch(rewards,/灵纹石|玄纹|地纹|天纹/);assert.match(rewards,/装备.*丹药/);
    }
    p.click('#popup .cross');go(p,'tierGuide');
    const table=by(p,'#popup .tierTable').textContent;
    assert.match(by(p,'#popup').textContent,/每关都有机会额外掉落基础神装/);
    const traits=by(p,'#popup details');
    assert.equal(traits.hasAttribute('open'),false);
    assert.match(traits.textContent,/精英特性/);
    assert.doesNotMatch(by(p,'#popup').textContent,/离线固定|每回合由/);
    assert.doesNotMatch(table,/灵纹石|首领装备/);assert.match(table,/解锁条件.*精英特性/);assert.doesNotMatch(table,/气血|攻击|神装掉率/);
    assert.doesNotMatch(table,odds);
    p.click('#popup .cross');go(p,'relicGuide');
    const hint=by(p,'#popup .dropOdds').textContent;
    assert.doesNotMatch(hint,odds);assert.doesNotMatch(hint,/×\s*\d/);
  }
});
test('十处秘境切换难度和重开路线时收起首领介绍，两招与特殊规则可展开，奖励和开战入口独立',()=>{
  const s=inventory(Array(10).fill(1)),p=ui(save(s));p.click('#nav-zones');
  for(const [i,z] of G.zones.entries()){
    if(i===0||i===6)go(p,'chapter',i===0?0:1);
    go(p,'zone',i);
    for(const [tier] of G.tiers.entries()){
      if(tier)go(p,'mode',i*4+tier,'#popup');
      assert.ok(by(p,'#popup .routeHeading ~ .routeList:not([open]) .route'));
      assert.equal(p.document.querySelectorAll('#popup .route button').length,z.mobs.length);
      const intro=by(p,'#popup details.bossIntro');
      assert.equal(intro.hasAttribute('open'),false);
      assert.equal(intro.querySelector('summary').textContent,'首领介绍与技能');
      for(const item of [G.beasts[z.boss],'半血狂暴',...G.powers[i].slice(0,2),...G.tactics[i].slice(0,2)]){
        assert.ok(intro.textContent.includes(item),item);
      }
      assert.equal(intro.textContent.includes('保留功法冷却'),i===9);
      assert.equal(intro.textContent.includes('精英有随机特性'),tier!==0);
      for(const cls of ['.routeRewards','.routeAction','.route .boss button']){
        assert.ok(by(p,'#popup '+cls));assert.equal(intro.querySelector(cls),null);
      }
      intro.setAttribute('open','');
    }
    p.click('#popup .cross');go(p,'zone',i);
    assert.ok(!by(p,'#popup details.bossIntro').hasAttribute('open'));
    p.click('#popup .cross');
  }
  assert.equal(p.state().run,null);
});
test('八个配方显示玄铁真实缺口，差一份不能铸，足量扣款后保留选中项，重进不重复扣款',()=>{
  for(const [id,gear] of X.bossGear.entries()){
    for(const delta of [-1,0]){
      const s=inventory([5,7,9,11,13,15,26,48,71,360],gear.iron+delta);
      s.paths.cores[gear.zone]=gear.cores+1;s.bonds.ores[id]=gear.need;
      const p=ui(save(s));forge(p);
      if(delta<0)go(p,'x-bossRecipe',id);
      const row=()=>by(p,'#sheet .huntRecipe');
      assert.equal(row().dataset.hunt,String(id));
      const cost=row().querySelectorAll('.huntCost')[2];
      assert.ok(cost.textContent.includes((gear.iron+delta).toLocaleString('en-US')+' / '+gear.iron.toLocaleString('en-US')));
      if(delta<0){
        assert.ok(row().querySelector('[data-a=x-huntForge]').disabled);
        assert.match(cost.textContent,/还差 1$/);assert.deepEqual(p.state().paths,s.paths);
      }else{
        go(p,'x-huntForge',id);const after=p.state(),want=[...s.paths.cores];want[gear.zone]=1;
        assert.equal(after.vault.at(-1).hunt,id);assert.equal(after.paths.iron,0);
        assert.deepEqual(after.paths.cores,want);assert.equal(after.bonds.ores[id],0);
        assert.equal(row().dataset.hunt,String(id));assert.match(row().textContent,/已铸成/);
        const q=ui(save(after));forge(q);go(q,'x-bossRecipe',id);
        assert.equal(by(q,'[data-a=x-huntForge]'),null);assert.deepEqual(q.state().paths,after.paths);
      }
    }
  }
});
test('后台首通大荒泽，沧溟精魄从 239 到 240，选中的九幽蚀心佩立即可铸',()=>{
  const s=inventory([6,0,0,0,0,0,239,0,0,0],3000);
  s.clears.fill(0,6);s.repeat=false;s.bonds.ores[4]=48;
  assert.equal(G.start(s,6),'');s.run.w=G.zones[6].mobs.length-1;s.run.enemy=1;
  const p=ui(save(s));forge(p);go(p,'x-bossRecipe',4);
  const row=()=>by(p,'#sheet .huntRecipe[data-hunt="4"]');
  assert.match(row().textContent,/沧溟精魄.*239 \/ 240/s);p.step(400);
  assert.equal(p.state().paths.cores[6],240);assert.match(row().textContent,/沧溟精魄.*240 \/ 240/s);
  assert.equal(!!row().querySelector('[data-a=x-huntForge]').disabled,false);
});
test('全名录同日可读八章，两条分歧独立保存，补完支线不重复结算每日奖励',()=>{
  for(const {id,fav,like} of B.roster)for(const route of [0,1]){
    const s=role(80);s.clears.fill(1);assert.ok(B.meet(s,id));
    const b=s.bonds,p=b.people[id],stamp=s.clock;p.points=800;
    const read=k=>assert.ok(B.chapter(s,id,k,k===5?route:0),id+' '+k+' '+B.next(s,p));
    assert.equal(B.chapter(s,id,1,0),false);
    read(0);read(1);read(2);
    assert.equal(B.next(s,p),'先一同游历一次');
    assert.equal(B.continueSide(s,id,0),null);
    B.act(s,id,0);B.act(s,id,5,0);
    const other=B.gifts.findIndex((_,k)=>k!==like&&k!==fav);
    B.give(s,id,other);read(3);assert.equal(B.next(s,p),'先完成任一支线');
    const before={points:p.points,gifts:b.gifts.slice(),acts:p.acts};
    assert.ok(B.continueSide(s,id,0));assert.equal(B.continueSide(s,id,0),null);
    assert.equal(B.continueSide(s,id,1,other),null);
    assert.ok(B.continueSide(s,id,1,like));before.gifts[like]--;
    assert.equal(B.continueSide(s,id,1,fav),null);assert.equal(B.give(s,id,fav),null);
    assert.equal(B.continueSide(s,id,2,100),null);
    assert.ok(B.continueSide(s,id,2,1));assert.ok(B.continueSide(s,id,2,2));
    assert.equal(B.continueSide(s,id,2,3),null);
    assert.equal(B.act(s,id,5,3),null);
    assert.deepEqual({points:p.points,gifts:b.gifts,acts:p.acts},before);
    assert.equal(p.talks,2);assert.equal(p.travels,3);
    assert.ok(B.side(s,id,0));read(4);read(5);assert.equal(B.next(s,p),'先完成三条支线');
    assert.ok(B.side(s,id,1));assert.ok(B.side(s,id,2));read(6);read(7);
    assert.equal(s.clock,stamp);assert.equal(p.age,0);assert.equal(p.chapter,8);
    assert.equal(B.bit(p.choices,5),!!route);assert.equal(p.ending,1);
    assert.equal(B.chapter(s,id,7,0),false);assert.equal(B.side(s,id,2),false);
    assert.deepEqual(reopen(s).bonds,b);
  }
});
test('旧档仍有好感、章节和支线条件，达标后无须等相识日数',()=>{
  const s=role(27);B.meet(s,0);const p=s.bonds.people[0];
  Object.assign(p,{chapter:6,points:699,age:0,side:7,travels:3,talks:2,choices:32});
  assert.match(B.next(s,p),/好感达到 700/);assert.ok(!B.chapter(s,0,6,0));
  p.points=800;
  const q=ui(save(s));q.click('#nav-bonds');q.click('profile');q.click('tab',1);
  assert.doesNotMatch(by(q,'#sheet').textContent,/相识满|还需.*小时/);
  q.click('read',6);q.click('chapter',6);q.click('read',7);q.click('chapter',7);
  const t=q.state().bonds.people[0];assert.equal(t.choices,32);assert.equal(t.chapter,8);assert.equal(t.age,0);
});
test('炼气期许青筠当天可在传记页完成交谈、寄礼、游历及终章，既有结缘不受影响',()=>{
  const s=role(0),id=B.bambooId;G.chooseRole(s,'male');s.clears[0]=1;B.meet(s,id);B.vow(s,id,2);
  const {click,state,document}=ui(save(s));
  click('#nav-bonds');click('profile',id);click('daily',1);click('give',0);click('close');click('tab',1);
  function read(k){click('read',k);click('chapter',k)}
  read(0);read(1);read(2);click('daily',5);click('travel',50);click('close');read(3);
  click('daily',0);click('close');click('sideMore',0);click('close');click('side',0);click('close');
  click('sideMore',1);click('sideGift',B.roster[id].like);click('close');click('side',1);click('close');
  for(let k=1;k<=2;k++){click('sideMore',2);click('sideWalk',k);click('close')}
  click('side',2);click('close');read(4);read(5);read(6);read(7);
  assert.match(document.getElementById('sheet').textContent,/传记 8\/8/);
  const b=reopen(state()).bonds;assert.equal(b.partner,id);assert.equal(b.people[id].age,0);
  assert.equal(b.people[id].ending,3);assert.equal(b.people[id].side,7);
});
