'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const restore=s=>G.restore(JSON.stringify(s)),half=()=>.5,high=()=>.999999;
const make=(s,i=0,z=5,q=3)=>G.makeGear(s,z,i,q,half);
const click=(p,a,i)=>p.click('[data-a="'+a+'"]'+(i==null?'':'[data-id="'+i+'"]'));
const page=s=>ui({[key]:JSON.stringify(s)});
const popup=p=>p.document.getElementById('popup');
const sheet=p=>p.document.getElementById('sheet');
const costs=[150,300,600,1200,2400,4800,10000,22000,48000,64000,66000,68000];
const rates=[100,98,95,90,82,73,65,60,56,54,53,50];
const price=n=>costs.slice(0,n).reduce((v,w)=>v+w,0);
const noRoll=()=>assert.fail('必成和无效操作不应消耗随机数');

test('前十二级按单件逐级扣费，差一枚不扣款，天纹后还能继续强化',()=>{
  const s=role(80),g=make(s);s.equip[g.slot]=g;
  for(const [i,cost] of costs.entries()){
    assert.equal(G.itemForgePrice(g),cost);assert.equal(G.forgePrice(s,g.slot),cost);
    s.paths.iron=G.forgeIron(g);s.stones=cost-1;
    assert.match(G.forgeItem(s,g.id,noRoll),/还差 1 灵石/);
    assert.equal(g.forge,i);assert.equal(s.stones,cost-1);
    s.stones=cost;s.paths.iron--;
    const short=structuredClone(s);
    assert.match(G.forgeItem(s,g.id,noRoll),/玄铁不足，还差 1 份/);
    assert.deepEqual(s,short);
    s.paths.iron++;
    assert.equal(G.forgeChance(g),rates[i]);
    assert.equal(G.forgeItem(s,g.id,i===0?noRoll:()=>rates[i]/100-0.00001),'');
    assert.equal(g.forge,i+1);assert.equal(s.stones,0);assert.equal(s.paths.iron,0);
  }
  s.stones=1000330;assert.match(G.forge(s,g.slot,noRoll),/玄铁不足/);
  assert.equal(s.stones,1000330);assert.equal(g.forge,12);assert.ok(!('runes' in s.paths));
  s.paths.iron=1980;assert.equal(G.forge(s,g.slot,()=>0),'');assert.equal(g.forge,13);
});
test('开局不赠强化，凑足玄铁后四件各升一级，再给两件升到二级',()=>{
  const s=G.fresh(0,half);G.chooseRole(s,'female','沉舟');s.stones=1200;
  assert.equal(s.paths.iron,6);
  for(let i=0;i<4;i++)s.equip[i]=make(s,i,0,1);
  assert.match(G.forge(s,0,noRoll),/还差 34 份/);
  assert.equal(s.paths.iron,6);assert.equal(s.stones,1200);
  s.paths.iron+=314;
  for(let i=0;i<4;i++)assert.equal(G.forge(s,i,noRoll),'');
  assert.equal(s.paths.iron,160);assert.equal(G.Road.goal(G,s,0,2).value,4);
  assert.equal(G.forge(s,0,half),'');assert.equal(s.paths.iron,80);
  assert.equal(G.forge(s,1,half),'');assert.equal(s.paths.iron,0);assert.equal(s.stones,0);
});
test('旧档保留等级与保底，玄铁不足不扣费，补足 1,970 份后保底升至 +12',()=>{
  const s=role(80),g=G.huntRelic(s,7,half);g.forge=11;g.forgeFails=10;g.mark=2;G.keep(s,g);
  s.xp=0;s.paths.iron=970;s.stones=68000;
  const t=restore(s);assert.deepEqual(t,s);
  assert.match(G.forgeItem(t,g.id,noRoll),/还差 1,000 份/);assert.deepEqual(t,s);
  t.paths.iron=1970;assert.equal(G.forgeItem(t,g.id,noRoll),'');
  assert.deepEqual([t.vault[0].forge,t.vault[0].forgeFails,t.paths.iron,t.stones],[12,undefined,0,0]);
});
test('每档失败扣全价，原装备、战力和等级不变，累计失败十次后付费必成',()=>{
  for(let level=1;level<12;level++){
    const s=role(80),g=make(s);s.equip[0]=g;g.forge=level;
    const mark=G.Temper.markAt(level),next=G.Temper.markAt(level+1);if(mark)g.mark=mark;
    const base=G.stats(s),original=structuredClone(g),cost=costs[level];
    s.stones=11*cost;s.paths.iron=11*G.forgeIron(g);
    for(let fails=1;fails<=10;fails++){
      assert.match(G.forge(s,0,()=>rates[level]/100),/强化失败/);
      assert.equal(s.stones,(11-fails)*cost);assert.equal(s.paths.iron,(11-fails)*G.forgeIron(g));
      assert.deepEqual(g,{...original,forgeFails:fails});
      assert.deepEqual(G.stats(s),base);
      assert.equal(G.forgeChance(g),fails===10?100:rates[level]);
    }
    assert.equal(G.forgeItem(s,g.id,noRoll),'');
    assert.equal(s.stones,0);assert.deepEqual(g,{...original,forge:level+1,...(next>mark?{mark:next,locked:true}:{})});
    assert.equal(g.mark||0,next);
  }
});
test('保底随每件装备单独保存，换装、重铸、读档和无效操作不影响进度，成功清零',()=>{
  const s=role(45),a=make(s),b=make(s);s.paths.iron=2000;a.forge=b.forge=3;s.equip[0]=a;G.keep(s,b);
  assert.match(G.forge(s,0,high),/强化失败/);
  assert.equal(G.equip(s,b.id),'');assert.equal(b.forgeFails,undefined);
  assert.match(G.X.gearAction(s,a,'reforge',0,half),/重铸为/);
  assert.match(G.forgeItem(s,a.id,high),/强化失败/);
  assert.match(G.forge(s,0,high),/强化失败/);
  assert.equal(G.forge(s,0,half),'');assert.equal(b.forgeFails,undefined);
  const copy=restore(s),g=copy.bag[0];assert.equal(g.forgeFails,2);
  copy.stones=1199;assert.match(G.forgeItem(copy,g.id,noRoll),/还差 1/);
  copy.lv=9;assert.match(G.forgeItem(copy,g.id,noRoll),/还差 1/);
  assert.equal(copy.stones,1199);assert.equal(g.forgeFails,2);
  copy.stones=1200;assert.equal(G.forgeChance(g),90);assert.equal(G.forgeItem(copy,g.id,half),'');
  assert.equal(g.forge,4);assert.equal(g.forgeFails,undefined);assert.equal(G.forgeChance(g),82);
});
test('旧档无连败记录照常载入，拒绝越界次数和必成、旧版满级装备的伪造保底',()=>{
  const s=role(80),g=make(s);s.bag.push(g);g.forge=5;
  assert.deepEqual(restore(s).bag[0],g);
  for(const count of [null,0,-1,1.5,11,'2',true]){
    g.forgeFails=count;assert.throws(()=>restore(s));
  }
  g.forgeFails=1;
  g.forge=0;assert.throws(()=>restore(s));
  for(const lv of [1,2]){
    g.forge=lv;assert.deepEqual(restore(s).bag[0],g);
    assert.throws(()=>restore({...s,forgeVersion:3}));
  }
  g.forge=12;g.mark=3;assert.deepEqual(restore(s).bag[0],g);
  s.forgeVersion=1;assert.throws(()=>restore(s));
});
test('行囊列出基础概率和最低费用，神装连败后界面立即显示保底，重进仍然生效',t=>{
  const s=role(80),g=G.makeRelic(s,9,0,half);g.forge=11;g.mark=2;g.forgeFails=8;s.stones=204001;s.paths.iron=3*G.forgeIron(g);G.keep(s,g);
  const attempt=G.forgeItem;
  t.mock.method(G,'forgeItem',(state,id)=>attempt(state,id,high));
  const p=page(s);p.click('#nav-bag');p.click('#sheet .panelHelp');
  const rows=popup(p).querySelectorAll('details[open] .guideForgeCosts tbody tr');
  assert.equal(rows.length,30);
  for(const [i,row] of Array.from(rows).entries()){
    const {stones,iron,chance}=G.Temper.prices(i+1),mark=G.Temper.marks.find(m=>m.level===i+1);
    assert.deepEqual(Array.from(row.querySelectorAll('th,td'),c=>c.textContent),
      ['+'+(i+1),chance+'%',stones.toLocaleString('en-US'),iron.toLocaleString('en-US'),mark?mark.mark:'—']);
  }
  p.click('#popup .cross');click(p,'detail',g.id);
  assert.equal(p.state().stones,204001);
  assert.match(popup(p).textContent,/成功率 50%/);
  assert.match(popup(p).textContent,/玄铁 1,970.*5,910 玄铁/s);
  assert.equal(popup(p).querySelector('[data-a="forge"] .price').textContent,'68,000');
  click(p,'forge',g.id);
  assert.match(popup(p).textContent,/保底 9\/10/);assert.match(popup(p).textContent,/强化失败.*68,000/);
  assert.match(popup(p).querySelector('#insideNote.forgeMiss').textContent,/保留 \+11/);
  assert.equal(popup(p).querySelectorAll('.forgeProgress .lit').length,9);
  assert.match(popup(p).textContent,/3,940 玄铁/);
  assert.ok(!('runes' in p.state().paths));assert.equal(p.state().stones,136001);assert.equal(p.state().vault[0].forge,11);
  click(p,'forge',g.id);
  assert.equal(popup(p).querySelectorAll('.forgeProgress .lit').length,10);
  assert.match(popup(p).querySelector('.forgeProgress').textContent,/下次必成.*仍需材料/);
  assert.match(popup(p).textContent,/成功率 100%.*本次保底/);assert.equal(p.state().stones,68001);
  const q=page(p.state());q.click('#nav-bag');click(q,'detail',g.id);
  assert.match(popup(q).textContent,/本次保底/);
  click(q,'forge',g.id);
  assert.equal(q.state().stones,1);assert.equal(q.state().paths.iron,0);assert.equal(q.state().vault[0].forge,12);
  assert.equal(popup(q).querySelector('.forgeMiss'),null);
  const success=popup(q).querySelector('#insideNote.forgeHit');
  assert.equal(success.querySelector('strong').textContent,'保底成功');
  assert.match(success.querySelector('.forgeSeal').textContent,/灵纹突破 · 天纹/);
  assert.ok(success.classList.contains('forgeLimit'));
  assert.match(success.querySelector('.forgeGain').textContent,/本件攻击.+→.+（[+]/);
  assert.ok(success.textContent.includes(G.itemName(g)));
  assert.match(success.textContent,/\+11 → \+12.*消耗 68,000 灵石/);
  assert.ok(!('runes' in q.state().paths));assert.equal(q.state().vault[0].mark,3);
  assert.match(popup(q).querySelector('#forgeOdds').textContent,/升至 \+13/);
});
test('余额不足时不触发强化失败演出，也不累积连败',()=>{
  const s=role(80),g=make(s);g.forge=11;s.stones=67999;s.bag.push(g);
  const p=page(s);p.click('#nav-bag');click(p,'detail',g.id);click(p,'forge',g.id);
  assert.match(popup(p).querySelector('#insideNote').textContent,/还差 1 灵石/);
  assert.equal(popup(p).querySelector('.forgeMiss,.forgeHit'),null);
  assert.equal(p.state().bag[0].forgeFails,undefined);assert.equal(p.state().stones,67999);
});

test('同名同部位两件装备分别计费，强化与战力跟随实物，换装、卸下、配装和读档不复制等级',()=>{
  const s=role(45),a=make(s),b=make(s);s.paths.iron=1100;s.equip[0]=a;s.bag.push(b);
  const before=G.stats(s).atk,balance=s.stones;
  assert.equal(G.itemName(a),G.itemName(b));
  for(let j=0;j<5;j++)assert.equal(G.forge(s,0,half),'');
  const boosted=G.stats(s).atk;
  assert.ok(boosted>before);assert.ok(G.score(s,a)>G.score(s,b));
  assert.equal(G.forgePrice(s,0),costs[5]);assert.equal(G.itemForgePrice(b),costs[0]);
  G.Plans.save(s,0);assert.equal(G.equip(s,b.id),'');
  assert.equal(G.stats(s).atk,before);assert.equal(a.forge,5);assert.equal(b.forge,0);
  G.Plans.save(s,1);
  assert.equal(G.forgeItem(s,b.id),'');assert.equal(s.stones,balance-price(5)-price(1));
  const t=restore(s);
  assert.equal(G.applyPlan(t,0),'');assert.equal(G.stats(t).atk,boosted);assert.equal(t.equip[0].forge,5);
  assert.equal(G.applyPlan(t,1),'');assert.equal(t.equip[0].forge,1);
  assert.equal(G.unequip(t,0),'');assert.equal(G.gearById(t,b.id).forge,1);
  assert.equal(G.equipAll(t),1);assert.equal(t.equip[0].id,a.id);assert.equal(t.equip[0].forge,5);
  assert.equal(t.forge,undefined);assert.deepEqual(restore(t),t);
});
test('神藏、重铸、普通装备各自保留等级。未穿戴的强化不贡献战力、法宝任务、问道或破境进度',()=>{
  const s=role(65),a=make(s,0,0,2),b=G.makeRelic(s,9,0,half);
  s.stones=1e7;s.paths.iron=5000;s.clears[0]=3;G.keep(s,a);G.keep(s,b);
  const base=G.stats(s).power;
  for(let j=0;j<8;j++)assert.equal(G.forgeItem(s,a.id,half),'');
  assert.equal(G.stats(s).power,base);
  assert.equal(G.X.treasureQuest(s,0).ready,false);
  const levels=()=>G.requirements(s,5).find(x=>x.kind==='forge').value;
  assert.equal(levels(),0);assert.equal(G.Road.goal(G,s,0,2).value,0);
  assert.match(G.X.gearAction(s,a,'reforge',0,half),/重铸为/);assert.equal(a.forge,8);
  G.equip(s,a.id);assert.equal(levels(),8);assert.equal(G.X.treasureQuest(s,0).ready,true);
  assert.equal(G.Road.goal(G,s,0,2).value,1);
  assert.equal(G.equip(s,b.id),'');assert.equal(levels(),0);assert.equal(b.forge,0);
  G.forge(s,0);G.equip(s,a.id);
  assert.equal(levels(),8);assert.equal(restore(s).vault[0].forge,1);
  const old=s.stones;assert.ok(G.forgeItem(s,999999));assert.equal(s.stones,old);
});
test('旧强化逐件迁移，空格按历史逐级价格返还一次，经再次读档不重发，不接受异常等级',()=>{
  const s=role(18);s.equip[0]=make(s);s.equip[2]=G.makeRelic(s,8,2,half);
  s.bag.push(make(s),make(s,1));s.vault.push(G.makeRelic(s,7,3,half));
  delete s.forgeVersion;s.forge=[7,3,12,4];
  for(const g of [...s.equip,...s.bag,...s.vault])if(g)delete g.forge;
  const t=restore(s);assert.equal(t.forge,undefined);assert.equal(t.forgeVersion,4);
  assert.equal(t.stones,s.stones+215+395); // Historical totals for +3 and +4.
  assert.equal(t.equip[0].forge,7);assert.equal(t.equip[2].forge,12);
  assert.ok([...t.bag,...t.vault].every(g=>g.forge===0));assert.deepEqual(restore(t),t);
  G.equip(t,t.bag[1].id);assert.equal(t.equip[1].forge,0);assert.deepEqual(restore(t),t);
  const legacyOverflow=structuredClone(s);legacyOverflow.forge[1]=13;assert.throws(()=>restore(legacyOverflow));
  for(const n of [Number.MAX_SAFE_INTEGER+1,-1,1.5,'3',null]){
    const bad=structuredClone(s);bad.forge[1]=n;assert.throws(()=>restore(bad));
    for(const field of ['bag','equip','vault']){
      const bad=structuredClone(t);bad[field][0].forge=n;assert.throws(()=>restore(bad));
    }
  }
  assert.throws(()=>restore({...t,forge:[1,0,0,0]}));
});
test('300 格装满前不分解，满包替换、批量分解、法宝吞噬和赠装均保护强化装备，神藏独立',()=>{
  const s=role(36),g=make(s,0,0,0);assert.equal(G.BAG,300);G.keep(s,g);G.forgeItem(s,g.id);
  for(let i=1;i<200;i++)assert.equal(G.keep(s,make(s,i%4)),0);
  const old=restore(s),ids=old.bag.map(it=>it.id);
  for(let i=200;i<G.BAG;i++)assert.equal(G.keep(old,make(old,i%4)),0);
  assert.equal(old.bag.length,300);assert.deepEqual(restore(old).bag.slice(0,200).map(it=>it.id),ids);
  for(let i=200;i<G.BAG;i++)assert.equal(G.keep(s,make(s,i%4)),0);
  assert.equal(s.bag.length,300);assert.equal(restore(s).bag.length,300);
  const fresh=make(s,1,9,4);assert.ok(G.keep(s,fresh)>0);
  assert.ok(s.bag.includes(fresh)&&s.bag.includes(g));assert.equal(s.bag.length,300);
  assert.ok(!G.recycleList(s).includes(g));assert.ok(!G.X.feedable(s).includes(g));
  assert.equal(G.recycle(s,[g.id]),0);
  const b=G.Bonds;b.meet(s,0);s.bonds.people[0].points=300;
  assert.equal(b.equip(s,0,g.id,[g]),false);
  const relic=G.makeRelic(s,8,2,half);G.keep(s,relic);assert.equal(s.vault.length,1);assert.equal(s.bag.length,300);
  const spare=make(s);s.bag.push(spare);assert.throws(()=>restore(s));s.bag.pop();
  const p=page(s);p.click('#nav-bag');assert.match(sheet(p).textContent,/300 \/ 300/);
  click(p,'filter',0);click(p,'filter',-1);for(let i=1;i<=10;i++)click(p,'bagPage',i);
  assert.match(sheet(p).textContent,/11 \/ 11/);
  assert.equal(sheet(p).querySelectorAll('.gears:not(.worn) .gear').length,1);
});
test('行囊按装备编号强化，确认分解前展示等级损失，单件确认不会移除同名另一件',()=>{
  const s=role(),a=make(s),b=make(s);s.bag.push(a,b);
  const p=page(s);p.click('#nav-bag');click(p,'detail',b.id);click(p,'forge',b.id);
  assert.equal(p.state().bag[0].forge,0);assert.equal(p.state().bag[1].forge,1);
  const success=popup(p).querySelector('#insideNote.forgeHit');
  assert.equal(success.querySelector('strong').textContent,'强化成功');
  assert.equal(success.querySelector('.forgeRank b').textContent,'+1');
  assert.match(success.textContent,/\+0 → \+1.*消耗 150 灵石、40 玄铁/);
  assert.match(popup(p).textContent,/强化 \+1/);assert.match(sheet(p).querySelector('[data-a=detail][data-id="2"]').textContent,/\+1/);
  click(p,'oneRecycle',b.id);assert.match(popup(p).textContent,/强化花费不返还/);
  click(p,'confirmRecycle',b.id);assert.deepEqual(p.state().bag.map(g=>g.id),[a.id]);
});
test('换装前后都显示强化等级下降，选回原装备能恢复原等级',()=>{
  const s=role(45),first=make(s),other=make(s);
  first.forge=6;s.equip[0]=first;s.bag=[other];
  const p=page(s);p.click('#nav-bag');click(p,'detail',other.id);
  assert.match(popup(p).textContent,/强化从 \+6 变为 \+0/);
  click(p,'equip',other.id);
  assert.match(p.document.getElementById('toast').textContent,/灵剑 \+6 → \+0/);
  click(p,'detail',first.id);click(p,'equip',first.id);
  assert.equal(p.state().equip[0].forge,6);
});
test('逆天改命按九个大境界计价，81 个等级均按次扣费，跨境沿用支付时价格',()=>{
  const fees=[1,300,800,1500,3000,6000,10000,15000,20000];
  for(let lv=0;lv<=80;lv++){
    const s=role(lv),price=fees[G.realm(lv)];s.xp=0;s.stones=price-1;
    assert.equal(G.fateCost(s),price);assert.ok(G.refineFate(s));assert.equal(s.stones,price-1);
    s.stones=price;assert.equal(G.refineFate(s,half),'');
    assert.equal(s.stones,0);assert.equal(s.fateOfferCost,price);
    assert.deepEqual(restore(s),s);
    assert.ok(G.refineFate(s));assert.equal(G.chooseFate(s,lv%2===0),'');assert.equal(s.stones,0);
    assert.equal(s.fateOfferCost,undefined);
  }
  const s=role(8);s.stones=1;
  const p=page(s);p.click('#person');click(p,'refine');
  assert.match(popup(p).textContent,/确认花费 1 灵石/);click(p,'fateRoll',1);
  const t=p.state();assert.equal(t.stones,0);t.lv=9;
  const q=page(t);q.click('#person');click(q,'refine');
  assert.match(popup(q).textContent,/已扣除 1 灵石/);click(q,'fateKeep');click(q,'refine');
  assert.ok(popup(q).querySelector('[data-a=fateRoll][data-id="300"]').disabled);
  delete t.fateOfferCost;t.lv=8;assert.equal(restore(t).fateOfferCost,5000);
  t.lv=44;t.fateOfferCost=5000;
  const old=page(t);old.click('#person');click(old,'refine');
  assert.match(popup(old).textContent,/已扣除 5,000 灵石/);
  click(old,'fateKeep');assert.equal(old.state().stones,0);click(old,'refine');
  assert.match(popup(old).textContent,/化神期每次 3,000 灵石/);
  for(const bad of [0,-1,2,4999,'300',null])assert.throws(()=>restore({...t,fateOfferCost:bad}),/费用记录无效/);
});
function atBoss(s,z,tier){
  assert.equal(G.start(s,z,tier),'');s.run.w=G.zones[z].mobs.length-1;s.run.enemy=1;
}
// A single first clear guarantees a normal drop. Optionally force a relic
// before it, then resume the same rolls for the ordinary jade pendant.
function offlineLoot(t,s,withRelic=false){
  s.repeat=false;s.kills=5;atBoss(s,0,0);
  const advance=G.advance,first=s.uid;
  t.mock.method(G,'advance',(state,now,rng,options)=>
    advance(state,now,()=>withRelic&&state.uid===first?0:.5,options));
  return ui({[key]:JSON.stringify(s)},undefined,90000);
}
function powerChange(s,g){
  const copy=structuredClone(s);
  assert.equal(G.equip(copy,g.id),'');
  return G.displayStats(copy).power-G.displayStats(s).power;
}
for(const forge of [0,7])test('离线换装战力'+(forge?'下降':'持平')+'时隐藏此行所得，保留掉落、首通且无奇遇入口',t=>{
  const s=role(45),worn=G.item(s,0,true,half);worn.forge=forge;s.equip[worn.slot]=worn;
  G.keep(s,make(s,1,9,4)); // A powerful older item is outside this trip.
  const p=offlineLoot(t,s),state=p.state(),box=popup(p);
  assert.ok(powerChange(state,state.bag[0])>0);
  const delta=powerChange(state,state.bag[1]);
  assert.ok(forge?delta<0:delta===0);
  assert.equal(box.querySelector('.rewardLead'),null);
  assert.doesNotMatch(box.textContent,/此行所得|换上后|对比装备/);
  assert.match(box.textContent,/青竹林 · 普通首通/);assert.match(box.textContent,/装备\s*\+1/);
  assert.equal(box.querySelector('[data-a="x-go"][data-id="9"]'),null);
  assert.deepEqual(state.equip,s.equip);
});
for(const strong of [true,false])test('离线同时获得神装和普通装备，'+(strong?'跳过降战力神装，推荐激活套装的玉佩':'只推荐战力增幅最大的神装'),t=>{
  const s=role(45);
  if(strong){
    const sword=G.rollRelic(s,0,true,()=>0);sword.forge=7;s.equip[sword.slot]=sword;
    // The ordinary robe and the incoming jade complete the set. The relic sword is a standalone item.
    s.equip[1]=make(s,1,0);
  }
  s.buffs[1]=s.clock+1000; // Expiry changes actual power, independently of the swap.
  const p=offlineLoot(t,s,true),state=p.state(),box=popup(p);
  const relic=state.vault[0],jade=state.bag[0],expected=strong?jade:relic;
  const gain=powerChange(state,expected);
  assert.ok(powerChange(state,jade)>0);
  assert.ok(strong?powerChange(state,relic)<0:gain>powerChange(state,jade));
  assert.deepEqual(state.equip,s.equip);
  assert.match(box.textContent,/离线获得极品神装 ×1/);
  assert.equal(box.querySelectorAll('[data-a="detail"]').length,1);
  assert.equal(box.querySelector('.rewardLead [data-a="detail"]').dataset.id,String(expected.id));
  // The report, detail preview and actual swap must agree.
  const gear=state.equip.slice();gear[expected.slot]=expected;
  const diff=G.displayStats(state,gear).power-G.displayStats(state).power;
  assert.equal(diff,gain);
  const value=(diff>0?'+':'')+diff.toLocaleString('en-US');
  assert.ok(box.querySelector('.rewardLead').textContent.includes('战力 '+value));
  if(strong)assert.match(box.textContent,/激活竹影2件/);
  click(p,'detail',expected.id);
  assert.equal(box.querySelector('.gearMain small b').textContent,value);
});
test('十境四档逐档首通各入库一枚对应精魄，保底不受随机数和包容量影响，重刷未命中不重复补偿',()=>{
  const s=role(80);s.xp=0;s.repeat=false;s.kills=5;
  for(let j=0;j<G.BAG;j++)G.keep(s,make(s,j%4));
  for(const {i:z,prefix} of G.zones)for(let tier=0;tier<4;tier++){
    atBoss(s,z,tier);G.beat(s,high);
    assert.equal(s.result.reward.cores,1);assert.equal(s.paths.cores[z],tier+1);
    assert.ok(s.logs.some(l=>l.text.includes(prefix+'精魄 +1')));
    assert.deepEqual(restore(s).paths.cores,s.paths.cores);
    atBoss(s,z,tier);G.beat(s,high);
    assert.equal(s.result.reward.cores,0);assert.equal(s.paths.cores[z],tier+1);
  }
  assert.deepEqual(s.paths.cores,Array(10).fill(4));
});
test('自动连战与离线报告均显示青竹精魄，行囊清单直接定位对应秘境炼器并正确消耗',()=>{
  const s=role(18);atBoss(s,0,0);
  const p=page(s);p.click('#nav-zones');p.click('#sheet [data-a=adventure]');p.step(400);
  assert.equal(p.document.getElementById('haulCores').textContent,'精魄 +1');
  s.repeat=false;
  const q=ui({[key]:JSON.stringify(s)},undefined,90000);
  assert.match(popup(q).textContent,/青竹精魄 \+1/);click(q,'cores');
  assert.match(popup(q).textContent,/青竹精魄青竹林捕捉、进化 · 苍鬃狼王可用于祭炼法宝1 枚/);
  const t=q.state();t.paths.cores[0]++;t.paths.build[3]=1;
  const r=page(t);r.click('#nav-bag');click(r,'cores');
  assert.equal(popup(r).querySelectorAll('.coreRow').length,10);click(r,'x-setForge',0);
  assert.match(sheet(r).textContent,/青竹精魄 2 \/ 2/);click(r,'x-smith',0);
  assert.equal(r.state().paths.cores[0],0);assert.equal(r.state().bag.at(-1).forge,0);
});

test('行囊分解多余独立切换灵纹和强化，按交集保护并按编号结算，确认后保存',()=>{
  for(const includeMarked of [false,true])for(const includeForged of [false,true]){
    const s=role(80);s.equip=G.slots.map((_,i)=>make(s,i,9,4));
    const gear=[{}, {mark:2}, {forge:3,forgeFails:1}, {mark:3,forge:5}, {locked:true,forge:6}];
    s.bag=gear.map(data=>Object.assign(make(s,0,0,1),data));
    const take=[true,includeMarked,includeForged,includeMarked&&includeForged,false];
    const picked=s.bag.filter((_,i)=>take[i]),kept=s.bag.filter((_,i)=>!take[i]);
    const p=page(s);p.click('#nav-bag');click(p,'recycle');
    assert.equal(popup(p).dataset.page,'bulkRecycle');
    assert.match(popup(p).textContent,/将分解 1 件 · 保留 4 件/);
    if(includeMarked)click(p,'recycleRule',0);
    if(includeForged)click(p,'recycleRule',1);
    assert.ok(popup(p).textContent.includes('将分解 '+picked.length+' 件'));
    if(includeForged)assert.match(popup(p).textContent,/含强化装备.*最高 \+.*不返还.*强化 \+3（失败 1 次）/s);
    else assert.equal(popup(p).querySelector('.forgeLoss'),null);
    assert.deepEqual(p.state().bag,s.bag);
    click(p,'confirmRecycle',0);
    const saved=p.state();
    assert.deepEqual(saved.bag,kept);
    assert.deepEqual(saved.recycleRules,{includeMarked,includeForged});
    assert.equal(saved.stones,s.stones+picked.reduce((n,g)=>n+G.sellPrice(g),0));
    assert.deepEqual(saved.paths.furnace,s.paths.furnace);
    assert.deepEqual(restore(saved).recycleRules,saved.recycleRules);
    assert.ok(!popup(p).open);
  }
});
test('没有普通多余装备时仍可调整分解设置，关闭不保存，仅保存不分解，读档不继承自动回收偏好',()=>{
  const s=role(80);s.equip=G.slots.map((_,i)=>make(s,i,9,4));
  s.bag=[Object.assign(make(s,0,0,1),{mark:1,forge:2})];
  const p=page(s);p.click('#nav-bag');click(p,'recycle');
  assert.ok(popup(p).querySelector('[data-a=confirmRecycle]').disabled);
  click(p,'recycleRule',0);click(p,'close');
  assert.deepEqual(p.state().recycleRules,{includeMarked:false,includeForged:false});
  click(p,'recycle');click(p,'recycleRule',1);
  assert.ok(popup(p).querySelector('[data-a=confirmRecycle]').disabled);
  click(p,'saveRecycleRules');
  assert.deepEqual(p.state().recycleRules,{includeMarked:false,includeForged:true});
  assert.deepEqual(p.state().bag,s.bag);
  const t=page(p.state());t.click('#nav-bag');click(t,'recycle');
  assert.match(popup(t).textContent,/灵纹装备保留.*强化装备分解/s);
  click(t,'recycleRule',0);click(t,'confirmRecycle',0);
  assert.equal(t.state().bag.length,0);assert.deepEqual(t.state().paths.furnace,s.paths.furnace);
});
test('行囊分解只兑现未变化的预览，新增掉落不带走，修改强化或灵纹、锁定、重复确认都不多扣',()=>{
  const allow={includeMarked:true,includeForged:true};
  const s=role(80);s.equip=G.slots.map((_,i)=>make(s,i,9,4));
  const g=Object.assign(make(s,0,0,1),{mark:1,forge:3}),ordinary=make(s,1,0,1);
  s.bag.push(g,ordinary);const initial=s.stones;
  for(const change of [{forge:4},{forgeFails:1},{mark:2},{locked:true},{firstClear:true},{attune:0}]){
    const before=structuredClone(g),quote=G.previewRecycle(s,allow);
    Object.assign(g,change);
    assert.equal(G.confirmRecycle(s,quote),null);assert.equal(s.stones,initial);assert.deepEqual(s.bag,[g,ordinary]);
    for(const k of Object.keys(change))delete g[k];Object.assign(g,before);
  }
  assert.equal(G.recycle(s,[g.id]),0);
  const quote=G.previewRecycle(s,allow),newDrop=make(s,1,0,0);
  s.bag.push(newDrop);
  assert.equal(G.confirmRecycle(s,quote),G.sellPrice(g)+G.sellPrice(ordinary));
  assert.deepEqual(s.bag,[newDrop]);assert.equal(G.confirmRecycle(s,quote),null);
  assert.deepEqual(s.bag,[newDrop]);assert.equal(s.stones,initial+G.sellPrice(g)+G.sellPrice(ordinary));
});
