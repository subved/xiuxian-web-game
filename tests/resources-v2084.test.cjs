'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key,start}=require('./game-ui.cjs');
const {X,Bonds:B}=G;
const reload=s=>G.restore(JSON.stringify(s)),half=()=>.5;
function disciple(merit=5000){
  const s=role(76);
  assert.equal(G.join(s,0),'');s.paths.merit[0]=merit;
  return s;
}
function open(s,page){
  const game=ui({[key]:JSON.stringify(s)});
  game.click('#nav-journey');if(page===7)game.click('#sheet [data-a=sect]');
  game.click('#sheet [data-a="x-go"][data-id="'+page+'"]');
  return game;
}

test('旧兽印按种类折算，先保留可进化的材料，待选灵宠与同源精魄不丢失也不重复结算',()=>{
  const s=role(76),x=s.paths;
  x.cores[8]=21;x.cores[9]=17;x.eggs[6]=2;
  X.act(s,'hatch',6,half);X.act(s,'hatch',6,()=>0);
  x.pets[6].lv=5;x.pets[6].xp=17;
  x.seals=[1,2,3,4,5,6,7,8,9];x.eggs[7]=1;
  const t=reload(s),y=t.paths;
  assert.equal(y.seals,undefined);assert.deepEqual(y.hatch,x.hatch);
  assert.deepEqual(y.pets,x.pets);assert.equal(y.companion,6);
  assert.deepEqual(y.eggs,[0,0,1,1,1,2,1,3,3]);
  assert.deepEqual(y.cores,[1,2,0,0,1,0,2,0,25,19]);
  assert.deepEqual(reload(t),t);
  X.act(t,'evolve',6);assert.equal(y.cores[8],22);assert.equal(t.stones,s.stones-150);
  X.act(t,'evolve',6);assert.equal(y.cores[8],22);
  X.act(t,'adopt',1);assert.ok(y.pets[6].evo&&y.pets[6].rare);
  assert.deepEqual(reload(t),t);
});
test('九种灵宠的进化检查对应秘境精魄和灵石，材料不足不扣费',()=>{
  for(const {id,z} of X.pets){
    const s=role(76),x=s.paths;
    x.eggs[id]=1;X.act(s,'hatch',id,half);x.pets[id].lv=5;
    x.cores.fill(100);x.cores[z]=2;s.stones=150;
    X.act(s,'evolve',id);assert.equal(s.stones,150);assert.equal(x.cores[z],2);
    x.cores[z]=3;s.stones=149;X.act(s,'evolve',id);assert.equal(x.cores[z],3);
    s.stones++;X.act(s,'evolve',id);assert.ok(x.pets[id].evo);
    assert.equal(s.stones,0);assert.ok(x.cores.every((n,i)=>n===(i===z?0:100)));
  }
});
test('旧宝石按装备转换，穿戴、行囊、神藏与配装编号保留，库存仅归档',()=>{
  const s=role(76),g=G.makeGear(s,0,0,2,half),h=G.makeGear(s,0,1,3,half),m=G.huntRelic(s,7,half);
  Object.assign(g,{locked:true,gem:0});Object.assign(h,{locked:true,gem:1});m.gem=2;
  s.equip[0]=g;s.bag.push(h);s.vault.push(m);s.forgeVersion=1;s.paths.gems=[2351,702,99];
  G.Plans.save(s,0);
  const t=reload(s);
  assert.deepEqual(t.plans,s.plans);assert.equal(t.paths.gems,undefined);
  assert.deepEqual(t.paths.legacyCrystals,s.paths.gems);assert.equal(t.stones,s.stones);
  assert.deepEqual(t.paths.cores,s.paths.cores);
  for(const [i,item] of [t.equip[0],t.bag[0],t.vault[0]].entries()){
    assert.equal(item.id,[g,h,m][i].id);assert.ok(item.locked);assert.equal(item.gem,undefined);
    assert.equal(item.attune,i);assert.ok(X.canAttune(t,item));
  }
  assert.deepEqual(reload(t),t);
});
test('首通不解锁属性，获得灵纹后消耗玄铁切换攻击、防御、暴击率，不更改当前战斗快照',()=>{
  const s=role(76);
  for(let slot=0;slot<4;slot++){
    const g=s.equip[slot]=G.makeGear(s,0,slot,1,half);
    X.gearAction(s,g,'attune',0);assert.equal(g.attune,undefined);
    s.clears[slot]=1;assert.ok(!X.canAttune(s,g));g.mark=3;assert.ok(X.canAttune(s,g));
  }
  const before=structuredClone(s.paths),stones=s.stones,base=G.bonuses(s);
  assert.equal(G.start(s,0),'');const snapshot=structuredClone(s.run.fighter);
  for(const i of [0,1,2,3]){
    for(const g of s.equip)X.gearAction(s,g,'attune',i);
    const bonus=G.bonuses(s);
    assert.deepEqual([bonus.atk-base.atk,bonus.def-base.def,bonus.crit-base.crit],
      [i===0?24:0,i===1?40:0,i===2?16:0]);
    assert.deepEqual(reload(s).run.fighter,snapshot);
    assert.deepEqual(s.paths,{...before,iron:before.iron-20*Math.min(i+1,3)});assert.equal(s.stones,stones);
  }
});
test('仙盟技能逐重消耗 226 残页，突破按道友当前境界计价，满级和余额不足不扣费',()=>{
  const s=role(80);B.meet(s,0);const b=s.bonds,p=b.people[0];
  const prices=[3,5,8,12,18,25,35,50,70];
  p.skill=1;b.shards=226;
  for(const [i,cost] of prices.entries()){
    const stash=b.shards;b.shards=cost-1;
    assert.equal(B.spend(s,0,0),false);assert.equal(p.skill,i+1);assert.equal(b.shards,cost-1);
    b.shards=stash;assert.ok(B.spend(s,0,0));assert.equal(b.shards,stash-cost);
  }
  assert.equal(b.shards,0);b.shards=100;assert.equal(B.spend(s,0,0),false);assert.equal(b.shards,100);
  p.lv=0;
  for(let lv=0;lv<80;lv++){
    const cost=prices[Math.floor(lv/9)];b.medals=cost-1;
    assert.equal(B.spend(s,1,0),false);assert.equal(p.lv,lv);assert.equal(b.medals,cost-1);
    b.medals++;assert.ok(B.spend(s,1,0));assert.equal(p.lv,lv+1);assert.equal(b.medals,0);
  }
  b.medals=100;assert.equal(B.spend(s,1,0),false);assert.equal(b.medals,100);
  const restored=reload(s).bonds;assert.equal(restored.people[0].lv,80);assert.equal(restored.people[0].skill,10);
  assert.deepEqual([restored.medals,restored.shards],[100,100]);
});
test('每 500 贡献换一万灵石，跨宗门、存读档共用五次限额，北京时间零点刷新，回拨不重置',()=>{
  const s=disciple(),old=s.stones;
  X.sectTrade(s,'exchange',3,2);assert.equal(s.stones,old+20000);assert.equal(s.paths.merit[0],4000);
  const t=reload(s);G.join(t,4);t.paths.merit[4]=3000;
  assert.equal(X.sectQuote(t,'exchange',3).left,3);
  const before=structuredClone(t);X.sectTrade(t,'exchange',3,4);assert.deepEqual(t,before);
  X.sectTrade(t,'exchange',3,3);assert.equal(t.stones,old+50000-300);
  assert.deepEqual(t.paths.merit,[4000,0,0,0,1500]);
  const capped=reload(t);X.act(capped,'exchange',3);assert.deepEqual(capped,t);
  G.advance(capped,start+1000,half);assert.equal(X.sectQuote(capped,'exchange',3).left,5);
  X.sectTrade(capped,'exchange',3,1);assert.equal(X.sectQuote(reload(capped),'exchange',3).left,4);
  capped.clock-=B.day;assert.equal(X.sectQuote(capped,'exchange',3).left,4);
  assert.equal(X.sectQuote(disciple(),'exchange',3).left,5);
});
test('批量捐丹和物资兑换按组结算，预留晋升可取消，拒绝溢出和非法数量',()=>{
  const s=disciple(0),x=s.paths;
  X.sectTrade(s,'donate',2,12);assert.equal(s.pills[2],0);assert.equal(x.merit[0],120);
  assert.equal(X.sectQuote(s,'exchange',1).max,10);
  const before=structuredClone(s);
  for(const n of [0,-1,1.2,'5',NaN,Infinity,11,1e20])X.sectTrade(s,'exchange',1,n);
  X.sectTrade(s,'donate',2,1);assert.deepEqual(s,before);
  X.sectTrade(s,'exchange',1,12,false);assert.equal(x.iron,before.paths.iron+144);assert.equal(x.merit[0],0);
  x.merit[0]=5000;s.stones=1e12-1;
  X.sectTrade(s,'exchange',3,1);assert.equal(x.merit[0],5000);assert.equal(x.sectStones,undefined);
  x.rank[0]=5;assert.equal(X.sectQuote(s,'exchange',1).max,500);
  X.sectTrade(s,'exchange',1,500);assert.equal(x.merit[0],0);assert.equal(x.iron,before.paths.iron+6144);
});
test('宗门界面按预留计算最大值，越界输入禁用确认，跨日旧报价不扣款',()=>{
  const s=disciple(2500),{document,click,state,step}=open(s,7);
  const button='#sheet [data-a="x-exchange"][data-id="3"]',pay='#popup [data-a="x-orderPay"]';
  const get=q=>document.querySelector(q),send=(q,event)=>get(q).dispatchEvent(new document.defaultView.Event(event,{bubbles:true}));
  click(button);click('#popup [data-a="x-orderSize"][data-id="0"]');
  assert.equal(get('#orderLots').value,'4');assert.match(get('.orderPreview').textContent,/40,000/);
  get('#orderLots').value='5';send('#orderLots','input');assert.ok(get(pay).disabled);
  get('#keepMerit').checked=false;send('#keepMerit','change');assert.ok(!get(pay).disabled);
  click(pay);assert.equal(state().stones,s.stones+50000);assert.equal(state().paths.merit[0],0);
  assert.ok(get(button).disabled);
  click('#sheet [data-a="x-donate"][data-id="2"]');step(1100);click(pay);
  assert.equal(state().pills[2],60);assert.match(get('#sheet').textContent,/今日余 5\/5/);
  click('#sheet [data-a="x-donate"][data-id="2"]');click('#popup [data-a="x-orderSize"][data-id="10"]');click(pay);
  assert.equal(state().pills[2],10);assert.equal(state().paths.merit[0],100);
});
test('灵宠面板显示正确信息，神凰捕捉扣除青丘精魄并同步灵狐余额',()=>{
  const s=role(76);s.paths.cores[8]=8;
  const {document,click,state}=open(s,2),text=()=>document.querySelector('.petCapture').textContent;
  click('#sheet [data-a="x-pet"][data-id="6"]');
  assert.match(text(),/九尾灵狐/);assert.match(text(),/捕捉后剩 2 枚/);
  click('#sheet [data-a="x-capture"]');assert.equal(state().paths.cores[8],2);assert.equal(state().paths.eggs[6],1);
  click('#sheet [data-a="x-pet"][data-id="5"]');assert.match(text(),/还差 1 枚/);
});
test('异常旧库存与超限的每日次数不得载入',()=>{
  const s=disciple();const day=B.today(s.clock);
  for(const fields of [{seals:[1]},{seals:Array(9).fill(-1)},{gems:[0,1,-1]},{sectStones:{day,used:6}},{sectStones:{day,used:1.1}}]){
    assert.throws(()=>reload({...s,paths:{...s.paths,...fields}}));
  }
});
test('仙盟培养页按道友境界与技能重数显示报价，突破跨境后刷新，余额不足禁用',()=>{
  const s=role(80);B.meet(s,0);const b=s.bonds;
  Object.assign(b.people[0],{points:300,chapter:3,skill:9,lv:71});B.join(s,0);
  b.medals=80;b.shards=70;
  const {document,click,state}=ui({[key]:JSON.stringify(s)});
  click('#nav-party');click('page',3);click('upgrade',0);
  const price=id=>document.querySelector('#popup [data-a="y-spend"][data-id="'+id+'"]');
  assert.equal(price(100).textContent,'50 勋章');assert.equal(price(0).textContent,'70 残页');
  click('spend',100);assert.equal(state().bonds.medals,30);
  assert.equal(price(100).textContent,'70 勋章');assert.ok(price(100).disabled);
  click('spend',0);assert.equal(state().bonds.shards,0);
  assert.equal(price(0).textContent,'已满重');assert.ok(price(0).disabled);
});
