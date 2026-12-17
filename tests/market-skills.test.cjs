'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),X=G.X;
const reload=s=>G.restore(JSON.stringify(s)),half=()=>.5;
const go=(p,a,i)=>p.click('[data-a="'+a+'"][data-id="'+i+'"]');
test('坊市五种库存单独扣，共用境界限额，跨北京时间零点恢复，时钟回拨不能重置',()=>{
  let s=role(0);s.xp=0;s.paths.sand=500;
  for(const [i,[k,,v]]of X.wares.entries()){
    const b=s.stones,stock=s.paths[k];assert.equal(X.trade(s,i,1),'');
    assert.equal(s.paths[k],stock-10);assert.equal(s.stones,b+v);
  }
  assert.equal(X.allowance(s).used,90);
  assert.equal(X.trade(s,4,17),'');assert.equal(X.allowance(s).left,0);
  for(const [id,count]of [[1,1],[0,-1],[4,1.5],[10,0],[9,10],[1,1e6]]){
    const snap=JSON.stringify(s);assert.ok(X.trade(s,id,count));assert.equal(JSON.stringify(s),snap);
  }
  s=reload(s);G.syncSavedClock(s,s.clock-86400000);
  assert.equal(X.allowance(s).left,0);G.advance(s,s.clock+86401000,half);
  assert.equal(X.allowance(s).left,600);
  s.lv=9;assert.equal(X.allowance(s).left,1800);
  s.paths.market.used=1801;assert.throws(()=>reload(s));
});
test('坊市出售需二次确认，取消和重复点击都不重复扣款',()=>{
  const s=role(9),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');go(p,'x-go',10);go(p,'x-offer',1);go(p,'x-quote',10);
  assert.equal(p.state().paths.iron,500);p.click('#popup [data-a=close]');
  go(p,'x-offer',1);go(p,'x-quote',10);go(p,'x-trade',10);
  assert.equal(p.state().paths.iron,400);assert.equal(p.state().stones,10200);
  assert.equal(p.state().paths.market.used,200);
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
test('灵果宴不超过一天，离线到期、切换与校时不放大加成',()=>{
  let s=role(9);s.paths.eggs[0]=1;X.act(s,'hatch',0,half);s.paths.fruit=1500;
  const base=X.petAttack(s);
  X.act(s,'feast',24);assert.equal(s.paths.fruit,60);assert.ok(Math.abs(X.petAttack(s)/base-1.1)<1e-8);
  assert.match(X.act(s,'feast',1),/最多/);assert.equal(s.paths.fruit,60);
  s=reload(s);G.syncSavedClock(s,s.clock-5000);
  assert.equal(s.paths.feast-s.clock,86400000);
  G.advance(s,s.clock+86400000,half,{offline:true});
  assert.equal(X.petAttack(s),base);
});
test('第三格筑基解锁，四种触发条件只占一回合且同一敌人仅触发一次，配装和读档保留',()=>{
  for(let i=0;i<4;i++){
    const s=role(8);s.known.fill(1);s.active=[0,1];
    assert.match(G.setTrigger(s,2,i),/筑基/);
    s.lv=18;assert.ok(G.setTrigger(s,0,i));assert.equal(G.setTrigger(s,2,i),'');G.Plans.save(s,1);
    G.setTrigger(s,-1);assert.equal(G.applyPlan(s,1),'');assert.deepEqual(s.reaction,{id:2,when:i});
    assert.equal(G.start(s,0),'');const b=s.run;
    b.w=G.zones[0].mobs.length-1;b.enemy=Math.ceil(G.foe(b).hp*.2);
    if(!i)b.hp=1;if(i===2)b.ember={damage:2,turns:2};
    const e=G.beat(s,half);
    assert.equal(e.skill,'斩月式');assert.match(e.combo,/应变/);assert.equal(b.cd[0],0);
    assert.deepEqual(reload(s).reaction,s.reaction);
    const book=G.partyArts(s);if(i===2)book.ember={damage:2,turns:2};
    const casts=Array.from({length:20},()=>G.raidCast(book,{hp:15,max:100,atk:10},10,100,false).id);
    assert.equal(casts.filter(id=>id===2).length,1);
    s.reaction.id=0;assert.throws(()=>reload(s));
  }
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
  const s=role(22);s.clears.fill(5);s.known.fill(2);s.active=[9,6];G.setTrigger(s,12,3);
  G.setSpeed(s,1);assert.equal(G.start(s,3),'');const t=reload(s);
  G.advance(s,s.clock+63000,half,{offline:true});
  let part=t;
  for(let i=0;i<60;i++){G.advance(part,part.clock+1050,half);if(i===19)part=reload(part)}
  assert.deepEqual(s.run,part.run);assert.deepEqual(s.paths,part.paths);
});
