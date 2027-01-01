'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),X=G.X;
const reload=s=>G.restore(JSON.stringify(s)),half=()=>.5;
const go=(p,a,i)=>p.click('[data-a="'+a+'"][data-id="'+i+'"]');
test('坊市五种材料按原价独立成交，各境界同日可连续出售超过旧限额的余料',()=>{
  assert.deepEqual(X.wares.map(([,,price])=>price),[15,20,15,10,30]);
  for(let lv=0;lv<=72;lv+=9){
    let s=role(lv);s.xp=0;
    for(const [i,[k,,price]]of X.wares.entries()){
      s.paths[k]=70017;
      const before=s.stones;
      assert.equal(X.sellable(s,i),7001);
      assert.equal(X.trade(s,i,7000),'');
      assert.equal(s.paths[k],17);assert.equal(s.stones,before+7000*price);
      assert.equal(X.trade(s,i,1),'');assert.equal(s.paths[k],7);
      assert.equal(X.sellable(s,i),0);assert.equal(s.stones,before+7001*price);
    }
    assert.equal(s.paths.market,undefined);
    s=reload(s);
    assert.equal(s.stones,10000+7001*90);
    for(const [k]of X.wares)assert.equal(s.paths[k],7);
  }
});
test('旧档当天兑满可立即再卖，跨日确认只结算一次',()=>{
  const s=role(0);s.xp=0;s.paths.iron=2507;
  s.paths.market={day:G.Bonds.today(s.clock),used:600};
  const loaded=reload(s);
  assert.equal(loaded.paths.market,undefined);
  assert.equal(loaded.stones,s.stones);assert.equal(loaded.paths.iron,2507);
  assert.equal(X.sellable(loaded,1),250);
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');go(p,'x-go',10);go(p,'x-offer',1);go(p,'x-quote',250);
  p.step(4000); // 跨过北京时间零点和 3 秒自动存档间隔。
  assert.notEqual(G.Bonds.today(p.state().clock),s.paths.market.day);
  go(p,'x-trade',250);go(p,'x-trade',250);
  assert.equal(p.state().paths.iron,7);assert.equal(p.state().stones,s.stones+5000);
  assert.equal(p.state().paths.market,undefined);
});
test('出售时复核库存和灵石容量，非法数量、超卖及余额溢出均不扣材料',()=>{
  const s=role(0);s.xp=0;s.paths.iron=23;
  for(const [id,count]of [[0,0],[0,-1],[4,1.5],[10,1],[9,10],[1,3],[1,NaN],[1,Infinity],[1,1e6]]){
    const snap=JSON.stringify(s);assert.ok(X.trade(s,id,count));assert.equal(JSON.stringify(s),snap);
  }
  s.stones=1e12-20;
  assert.equal(X.sellable(s,1),1);assert.match(X.trade(s,1,2),/上限/);
  assert.equal(s.paths.iron,23);assert.equal(s.stones,1e12-20);
  assert.equal(X.trade(s,1,1),'');assert.equal(X.sellable(s,1),0);
  assert.match(X.trade(s,1,1),/上限/);assert.equal(s.paths.iron,13);assert.equal(reload(s).stones,1e12);
});
test('顶部灵石保留指引和秘境，坊市独立列在万象放虎归山下方，查看和返回不消耗资源',()=>{
  const s=role(9),p=ui({[key]:JSON.stringify(s)});
  const get=q=>p.document.querySelector(q);
  p.click('#app header [data-a=stones]');
  assert.deepEqual([...p.document.querySelectorAll('#popup .actions button')].map(b=>b.dataset.a),['task','zones']);
  p.click('#popup [data-a=close]');p.click('#nav-journey');
  const entry='#sheet [data-a=wild] + .jQuick.marketEntry';
  assert.equal(p.document.querySelectorAll('#sheet [data-a=x-go][data-id="10"]').length,1);
  assert.match(get(entry).textContent,/坊市 · 出售余料\s*10 份一组 ›/);
  const before=p.state();
  p.click(entry);
  assert.equal(get('#sheet h2').textContent,'坊市');
  assert.doesNotMatch(get('#sheet').textContent,/今日|额度|零点|刷新/);
  assert.equal(p.document.querySelectorAll('#sheet [data-a=x-offer]').length,5);
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  assert.equal(get('#popup').open,false);
  go(p,'x-go',0);
  assert.equal(get('#sheet h2').textContent,'万象');
  assert.match(get(entry).textContent,/10 份一组/);
  assert.deepEqual(p.state(),before);
});
test('坊市出售需二次确认，重复点击仅成交一次，返回万象不显示每日额度',()=>{
  const s=role(9),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');go(p,'x-go',10);go(p,'x-offer',1);go(p,'x-quote',10);
  assert.equal(p.state().paths.iron,500);p.click('#popup [data-a=close]');
  go(p,'x-offer',1);go(p,'x-quote',10);go(p,'x-trade',10);go(p,'x-trade',10);
  assert.equal(p.state().paths.iron,400);assert.equal(p.state().stones,10200);
  assert.equal(p.state().paths.market,undefined);
  go(p,'x-go',0);
  assert.doesNotMatch(p.document.querySelector('#sheet .marketEntry').textContent,/今日|额度|刷新/);
});
test('材料短缺不扣灵石，低境精魄按序扣，后四境精魄不参与祭炼',()=>{
  const s=role(36),x=s.paths;G.join(s,0);G.learn(s,0);
  s.equip[0]=G.makeGear(s,0,0,0,half);x.iron=0;x.wisdom=0;
  x.artOwned[0]=true;X.act(s,'bind',0);x.artLv=3;x.essence=5000;x.build[0]=2;
  const before=JSON.stringify(s);
  assert.match(G.forge(s,0),/玄铁/);assert.match(G.learn(s,0),/心得/);
  assert.match(X.act(s,'build',0),/玄铁/);assert.match(X.act(s,'temper'),/精魄/);
  assert.equal(JSON.stringify(s),before);
  x.iron=24;x.cores[6]=300;x.cores[0]=1;
  assert.match(X.act(s,'temper'),/精魄/);assert.equal(x.iron,24);
  x.cores[5]=2;assert.match(X.act(s,'temper'),/成功/);
  assert.deepEqual([x.cores[0],x.cores[5],x.cores[6],x.iron],[0,0,300,0]);
});
test('旧计时按存档时刻退还未用灵果，恢复后不再加伤、扣费或重复返还',()=>{
  const s=role(9);s.paths.eggs[0]=1;X.act(s,'hatch',0,half);s.paths.fruit=60;
  const base=X.petAttack(s),stones=s.stones;
  for(const [delta,count] of [[-1,0],[0,0],[1,1],[60000,1],[60001,2],[6*3600000,360],[G.CAP,1440]]){
    const old=structuredClone(s);old.paths.feast=old.clock+delta;
    const t=reload(old);assert.equal(t.paths.fruit,60+count);
    assert.equal(t.stones,stones);assert.ok(!Object.hasOwn(t.paths,'feast'));
    assert.equal(X.petAttack(t),base);assert.deepEqual(reload(t),t);
    const prior=structuredClone(t);assert.equal(X.act(t,'feast',24),'未知操作');assert.deepEqual(t,prior);
    G.syncSavedClock(t,t.clock-5000);
    G.advance(t,t.clock+G.CAP,half,{offline:true});assert.equal(reload(t).paths.fruit,60+count);
  }
  for(const bad of [s.clock+G.CAP+1,1.5,'3600',null]){
    const t=structuredClone(s);t.paths.feast=bad;assert.throws(()=>reload(t));
  }
  s.paths.feast=s.clock+G.CAP;
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-journey');go(p,'x-go',2);
  assert.equal(p.document.querySelector('[data-a=x-feast]'),null);
  assert.doesNotMatch(p.document.getElementById('sheet').textContent,/灵果宴/);
  assert.equal(p.state().paths.fruit,1500);
});
test('筑基开放第三主动位，按顺序循环施放，冷却独立，调序和配装读档可保留',()=>{
  const s=role(8);s.known.fill(1);s.active=[0,1];
  assert.ok(G.toggleSkill(s,2));assert.throws(()=>reload({...s,active:[0,1,2]}));
  s.lv=9;assert.equal(G.toggleSkill(s,2),'');G.Plans.save(s,1);
  assert.ok(G.toggleSkill(s,3));assert.ok(G.swapArts(s,1));assert.deepEqual(s.active,[0,2,1]);
  assert.equal(G.swapArts(s,2),false);assert.ok(G.toggleSkill(s,0,2));
  assert.equal(G.toggleSkill(s,3,0),'');assert.deepEqual(s.active,[3,2,1]);
  assert.equal(G.applyPlan(s,1),'');assert.deepEqual(reload(s).active,[0,1,2]);
  const book=G.partyArts(s);
  const casts=Array.from({length:24},()=>G.raidCast(book,{hp:100,max:100,atk:10},1000,1000,false).id);
  assert.deepEqual(casts.slice(0,4),[0,1,2,0]);
  assert.ok(casts.filter(id=>id===2).length>=2);
  assert.equal(G.start(s,0),'');const b=s.run;b.cd[0]=b.cd[1]=3;
  assert.equal(G.beat(s,half).skill,'斩月式');
  assert.equal(b.cd[2],G.spells[2].cd);assert.deepEqual(reload(s).active,[0,1,2]);
  assert.throws(()=>reload({...s,active:[0,1,2,3]}));
});
test('四种旧条件都迁入第三格，配装同样保留，重复、越界和未学功法拒绝读入',()=>{
  for(let when=0;when<4;when++){
    const s=role(18);s.known.fill(1);s.active=[0,1];G.Plans.save(s,0);
    s.reaction={id:2,when};s.plans[0].reaction={id:3,when};
    const t=reload(s);assert.deepEqual(t.active,[0,1,2]);assert.equal(t.reaction,undefined);
    assert.equal(t.plans[0].reaction,undefined);assert.equal(G.applyPlan(t,0),'');
    assert.deepEqual(reload(t).active,[0,1,3]);
    for(const reaction of [{id:1,when},{id:2,when:4},{id:25,when}])assert.throws(()=>reload({...s,reaction}));
    s.known[2]=0;assert.throws(()=>reload(s));
  }
});
test('满格可直接替换和交换相邻两格，筑基才显示第三格',()=>{
  const s=role(8);G.join(s,0);s.known.fill(1);s.active=[0,1];
  const show=()=>{const p=ui({[key]:JSON.stringify(s)});p.click('#nav-spells');return p};
  const early=show();assert.equal(early.document.querySelectorAll('.activeSkills .slot').length,2);
  s.lv=18;s.active.push(2);const p=show();
  assert.equal(p.document.querySelectorAll('.activeSkills .slot').length,3);
  go(p,'swapOrder',1);assert.deepEqual(p.state().active,[0,2,1]);
  const id=G.schoolArts[0][3].id;
  go(p,'skill',id);go(p,'replaceArt',id*3+1);assert.deepEqual(p.state().active,[0,id,1]);
  go(p,'skill',id);assert.deepEqual(p.state().active,[0,1]);
});
test('五宗积累与四种跨宗连招共用主角功法逻辑，按施法顺序双向触发',()=>{
  const s=role(36);s.known.fill(1);
  function run(active,order){
    s.active=active;const book=G.partyArts(s),u={hp:100,max:100,atk:50};
    return order.map(id=>{
      book.cd.fill(5);book.cd[id]=0;
      return G.raidCast(book,u,2000,5000,false);
    });
  }
  for(const [a,b,label]of [[6,9,'感电'],[3,12,'燃尽'],[0,12,'熔甲'],[3,9,'回春']]){
    for(const list of [[a,b],[b,a]])assert.ok(run(list,list)[1].notes.includes(label));
  }
  for(const [id,count,note] of [[0,3,'剑意迸发'],[3,2,'生息反击'],[6,3,'雷印破防'],[9,2,'碎冰'],[12,3,'焰印引爆']])
    assert.ok(run([id],Array(count).fill(id)).at(-1).notes.includes(note),note);
});
test('带第三格的挂机结算在线一倍速、离线和断点续打结果一致',()=>{
  const s=role(22);s.clears.fill(5);s.known.fill(2);s.active=[9,6,12];
  G.setSpeed(s,1);assert.equal(G.start(s,3),'');const t=reload(s);
  G.advance(s,s.clock+63000,half,{offline:true});
  let part=t;
  for(let i=0;i<60;i++){G.advance(part,part.clock+1050,half);if(i===19)part=reload(part)}
  assert.deepEqual(s.run,part.run);assert.deepEqual(s.paths,part.paths);
});
test('培养按灵宠等级计价，灵果优先，材料不足和境界封顶不扣费',()=>{
  for(const [lv,cost] of [[1,1],[5,1],[6,3],[11,6],[16,12],[21,24],[26,48],[29,48]]){
    const s=role(80),a=s.paths;a.eggs[0]=1;X.act(s,'hatch',0,half);a.pets[0].lv=lv;
    assert.equal(X.feedCost(lv),cost);
    a.fruit=cost-1;a.herbs=cost*5-1;
    const before=structuredClone(s);assert.match(X.act(s,'feed',0),/需要/);assert.deepEqual(s,before);
    a.herbs++;X.act(s,'feed',0);assert.equal(a.herbs,0);assert.equal(a.fruit,cost-1);
    const t=structuredClone(before);t.paths.fruit++;t.paths.herbs++;
    X.act(t,'feed',0);assert.equal(t.paths.fruit,0);assert.equal(t.paths.herbs,cost*5);
    assert.equal(t.stones,s.stones);
  }
});
test('前两门精进维持原价，高阶耗材按等级递增，灵石费用表和保底不变',()=>{
  const s=role(80);s.known.fill(4);
  assert.deepEqual([0,1,2,15,16].map(id=>G.insightCost(s,id)),[4,16,432,1296,3456]);
  s.known.fill(0);assert.ok(G.spells.every(sp=>G.insightCost(s,sp.id)===0));
  assert.deepEqual(G.forgeCosts,[56,105,210,420,840,1750,3850,10500,24500,63000,175000,420000,450000,500000,550000,600000,650000,700000,750000,800000]);
  assert.deepEqual(G.ironCosts,[1,1,1,3,5,16,60,180,500,1400,3600,7200,8000,9000,10000,11000,12000,13000,14000,15000]);assert.equal(G.forgePity,10);
  assert.deepEqual([0,1,2,3,4,5].map(q=>X.washCost({q})),[1,2,3,6,12,24]);
  assert.equal(X.washCost({q:5,pins:[0,1]}),120);
  assert.equal(X.learnCost(0),10);assert.equal(X.learnCost(9),28000);
  assert.equal(X.buildSupply(9),300);
});
test('高阶祭炼精魄按库存分摊，保留上古四境，缺一种材料整笔不扣',()=>{
  const s=role(80),a=s.paths;a.artOwned[0]=true;X.act(s,'bind',0);
  a.artLv=9;a.essence=X.artNeed(9);a.iron=1200;a.cores=[0,21,10,0,0,118,240,240,240,240];
  const old=structuredClone(s);assert.match(X.act(s,'temper'),/150/);assert.deepEqual(s,old);
  a.cores[1]++;assert.equal(X.temperQuote(a).need,150);
  assert.match(X.act(s,'temper'),/成功/);assert.equal(s.stones,old.stones-900);assert.equal(a.iron,0);
  assert.deepEqual(a.cores,[0,0,0,0,0,0,240,240,240,240]);
});
test('高境定向炼器按选中秘境报价，灵石与精魄数量不变，材料不足不扣',()=>{
  const s=role(80);s.clears.fill(1);s.paths.build[3]=10;s.paths.cores[9]=2;
  const a=s.paths;a.iron=479;
  const old=structuredClone(s);assert.match(X.act(s,'smith',36,half),/不足/);assert.deepEqual(s,old);
  a.iron++;
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-journey');go(p,'x-forgeTab',0);
  assert.match(p.document.getElementById('sheet').textContent,/玄铁 480 \/ 480/);
  go(p,'x-smith',36);
  const after=p.state();assert.equal(after.paths.iron,0);assert.equal(after.paths.cores[9],0);
  assert.equal(after.stones,s.stones-800);assert.equal(after.bag[0].zone,9);
});
