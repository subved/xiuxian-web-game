'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const G=require(path.resolve(process.env.GAME_DIST||'.','world.js')),W=G.Wild,H=3600000;
const restore=s=>G.restore(JSON.stringify(s));
function role(seed=17){
  const s=G.fresh(seed,()=>.42);
  G.chooseRole(s,'female','竹隐');G.join(s,0);G.learn(s,0);
  return s;
}
function first(seed){
  const s=role(seed);s.clears[0]=1;W.tick(s,H/2,0);return s;
}
function next(s,z){
  for(let j=0;j<12&&!s.wild.active;j++)W.tick(s,H*4,z);
  assert.ok(s.wild.active);return s.wild.active;
}
const finish=(s,i=0)=>{W.act(s,'go',i);W.tick(s,2*H,-1);return s.wild.active};
test('偷师只计真实秘境时间，不向旧存档倒填、不随三倍速跳过条件，空槽也能见面',()=>{
  for(const offline of [true,false]){
    const s=restore(role());
    G.advance(s,s.clock+4*H,()=>.42,{offline});
    assert.equal(s.wild,undefined);
    G.toggleSkill(s,0);
    assert.deepEqual(s.active,[]);G.setSpeed(s,3);G.start(s,0);
    G.advance(s,s.clock+H/2-1,()=>.42,{offline});
    assert.ok(s.clears[0]);assert.equal(s.wild.active,null);
    G.advance(s,s.clock+1,()=>.42,{offline});
    const c=s.wild.active;assert.equal(c.mob,32);
    assert.deepEqual(c.arts,[0]);assert.match(c.letter,/流云剑诀/);
    assert.deepEqual(restore(s).wild,s.wild);
  }
  const s=G.fresh(1);G.chooseRole(s,'male','山客');G.join(s,1);s.clears[0]=1;
  W.tick(s,H,0);assert.equal(s.wild.active,null);
  G.learn(s,G.schoolArts[1][0].id);assert.deepEqual(s.wild.active.arts,s.active);
});
test('一封信只触发一次。第 12 次判定当场保底，放置一周不会丢失或自动刷下一只',()=>{
  let forced=false;
  for(let seed=1;seed<=80;seed++){
    const s=first(seed);
    W.act(s,'take');const w=s.wild;
    W.tick(s,2*H,1);W.tick(s,H*20,-1);assert.equal(w.time,H*2);
    W.tick(s,H*46-1,1);
    if(w.active)continue;
    assert.equal(w.dry,11);W.tick(s,1,1);
    assert.equal(w.active.id,2);assert.equal(w.active.mob,G.beasts.indexOf('霜蚕'));
    assert.equal(w.dry,0);assert.equal(w.time,0);
    const copy=structuredClone(w);W.tick(s,7*24*H,1);
    assert.deepEqual(w,copy);assert.deepEqual(restore(s).wild,w);forced=true;break;
  }
  assert.ok(forced);
});
test('过夜结算只打一场，蓄时最多 4 小时，逐次点选才消费。拆分时间与刷新结果相同',()=>{
  const s=first(234);
  W.act(s,'go',0);W.tick(s,H,-1);
  const a=restore(s),b=restore(s);
  W.tick(a,20*H,-1);
  for(let i=0;i<1200;i++)W.tick(b,60000,-1);
  assert.deepEqual(a.wild,b.wild);const c=a.wild.active;
  assert.equal(c.wins,1);assert.equal(c.bank,H*4);
  assert.equal(c.phase,'ready');assert.deepEqual(restore(a).wild,a.wild);
  W.act(a,'go',1);assert.equal(c.bank,H*2);assert.notEqual(c.phase,'away');
  W.act(a,c.phase==='lost'?'retry':'go',0);assert.equal(c.bank,0);
  assert.ok(c.wins<=3);assert.deepEqual(restore(a).wild,a.wild);
});
test('传书与挂机互不挤占。使小妖先行或留在身边不改变角色的战绩、装备、掉落与随机序列',()=>{
  const s=first(10);G.start(s,0);
  const b=restore(s);W.act(b,'go',0);
  for(const t of [s,b]){
    let n=456;
    G.advance(t,t.clock+2*H,()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32),{offline:true});
    assert.ok(restore(t));delete t.wild;delete t.logs;
  }
  assert.deepEqual(b,s);
});
test('三胜神装只判一次，升级原物，首领专属不掉落。行囊满时预览、读档、领取一致且只入库一次',()=>{
  const s=first(1),c=s.wild.active;
  c.wins=3;
  for(c.seed=1;c.seed<2000;c.seed++)if(W.reward(c).gear.q===5)break;
  assert.ok(c.seed<2000);
  const item=W.reward(c).gear;
  c.wins=4;
  const g=W.reward(c).gear;
  assert.equal(g.q,5);assert.equal(g.slot,item.slot);assert.equal(g.hunt,undefined);
  g.mods.forEach(([key,v],i)=>{assert.equal(key,item.mods[i][0]);assert.ok(v>=item.mods[i][1])});
  c.last={win:true,turns:1,enemy:0,hp:40,name:'霜蚕',log:[]};c.route=0;
  const a=restore(s);assert.deepEqual(W.reward(a.wild.active).gear,g);
  for(let i=0;i<G.BAG;i++)a.bag.push(G.makeGear(a,0,0,1,()=>.22));
  const id=a.uid;W.act(a,'take');assert.deepEqual(a.vault,[{...g,id}]);assert.equal(a.bag.length,G.BAG);
  const saved=JSON.stringify(a);W.act(a,'take');W.act(a,'adopt',0);
  assert.equal(JSON.stringify(a),saved);assert.ok(restore(a));
});
test('失利不伤主角和原有道具，复仇只追回灵石精魄，不重领装备',()=>{
  const s=first(8),c=s.wild.active;
  for(c.seed=1;c.seed<1000;c.seed++)if(!G.WildCombat.duel(c,G.WildCombat.routes(c)[1]).win)break;
  finish(s,1);assert.equal(c.phase,'lost');const old=s.stones,prize=W.reward(c);
  W.act(s,'take');assert.equal(s.stones,old);
  s.lv=70;G.start(s,0);const before=structuredClone(s.run);
  W.act(s,'revenge');assert.equal(s.wild.active,null);
  assert.equal(s.stones,old+prize.stones);assert.equal(s.bag.length+s.vault.length,0);
  assert.deepEqual(before,s.run);assert.equal(s.wild.book[0].ending,'讨回公道');
  assert.ok(restore(s));
});
test('名录覆盖十处秘境，积累故事与 30 只奇遇宠仍可读档，不挤占九种灵卵位置',()=>{
  const s=first(72);W.act(s,'adopt',0);
  for(let i=1;i<90;i++){
    const c=next(s,i%10);assert.equal(c.z,i%10);
    if(i<30)W.act(s,'adopt',c.arts[0]);else W.act(s,'take');
  }
  assert.ok(G.X.wildFull(s));assert.equal(s.paths.pets.length,39);assert.ok(s.paths.pets.slice(0,9).every(p=>!p));
  assert.equal(new Set(s.wild.book.map(r=>r.z)).size,10);assert.ok(s.wild.book.length<=19);
  assert.ok(Buffer.byteLength(JSON.stringify(s))<153600);
  assert.deepEqual(restore(s).wild,s.wild);
});
test('拒绝伪造的传书技能、进度、对手与储备时间，旧存档不受影响',()=>{
  const s=first(9);
  for(const patch of [{arts:[999]},{arts:[]},{mob:999},{z:8},{grade:5},{bank:4*H+1},
    {seed:0},{phase:'away',route:-1,remaining:1},{story:[{}]},{last:{win:1}}]){
    const copy=structuredClone(s);Object.assign(copy.wild.active,patch);
    assert.throws(()=>restore(copy),/放虎归山/);
  }
  delete s.wild;assert.ok(restore(s));
});
