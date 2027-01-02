'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {X}=G;
const reload=s=>G.restore(JSON.stringify(s));
const claim=(s,i)=>X.act(s,'claimTreasure',i);
const equip=(s,i)=>X.act(s,'bind',i);
function fresh(){
  const s=G.fresh(0,rng(119));
  G.chooseRole(s,'female','听澜');
  return s;
}
function ready(){
  const s=fresh(),x=s.paths;
  s.lv=41;s.known[0]=s.known[1]=s.known[2]=1;
  s.clears.splice(0,5,3,1,1,5,1);for(const i of [0,1])s.equip[i]={...G.makeGear(s,0,i,2,rng(i+4)),forge:1+i*2};
  x.floor=10;x.build=[6,6,6,2,5,5];s.crafted=12;
  for(let i=0;i<3;i++){x.eggs[i]++;X.act(s,'hatch',i,rng(i+3))}
  return s;
}
test('新角色与仅首通青竹林的角色没有法宝，任务达标仍需手动领取',()=>{
  const s=fresh(),x=s.paths;
  for(const count of [0,1,3]){
    s.clears[0]=count;
    for(let i=0;i<10;i++){
      claim(s,i);equip(s,i);assert.ok(!X.canAwaken(x,i));
    }
    assert.equal(X.readyTreasure(s),-1);
    assert.deepEqual(x.artOwned,Array(10).fill(false));assert.equal(x.artifact,-1);assert.equal(x.artLv,0);
  }
  s.stones=150;x.iron=40;
  s.equip[0]=G.makeGear(s,0,0,2,rng(4));assert.equal(G.forge(s,0),'');
  assert.equal(X.readyTreasure(s),0);equip(s,0);assert.equal(x.artifact,-1);
  const before=s.stones;
  assert.match(claim(s,0),/已出战/);
  assert.equal(x.artifact,0);assert.equal(x.artLv,1);assert.equal(s.stones,before);
  assert.equal(X.readyTreasure(s),-1);assert.equal(X.spiritCount(x),0);
  const t=reload(s);claim(t,0);assert.deepEqual(t,s);
});
test('每项任务少一步都无法领取，真实达标后允许乱序收集且不扣资源',()=>{
  const below=[
    [0,s=>s.clears[0]=2],[0,s=>s.equip[0].forge=0],
    [1,s=>s.clears[1]=0],[1,s=>s.paths.build[3]=1],[1,s=>s.crafted=11],
    [2,s=>s.paths.floor=9],[2,s=>s.equip[1].forge=2],
    [3,s=>s.clears[3]=4],[3,s=>s.paths.pets[2]=null],
    [4,s=>s.clears[4]=0],[4,s=>s.known[0]=0]
  ];
  for(const [i,remove] of below){
    const s=ready();remove(s);const before=structuredClone(s);
    const q=X.treasureQuest(s,i);assert.equal(q.ready,false);
    assert.equal(q.goals.filter(g=>!g.done).length,1);
    claim(s,i);equip(s,i);assert.deepEqual(s,before);
  }
  const s=ready(),x=s.paths;
  const resources=()=>JSON.stringify([s.stones,s.equip,s.crafted,s.pills,s.clears,x.pets,x.build,x.wisdom,x.essence]);
  const before=resources();
  for(const i of [3,4,0,2,1]){
    assert.ok(X.treasureQuest(s,i).ready);claim(s,i);
    assert.equal(x.artifact,3);assert.equal(x.artLv,1);
    assert.equal(X.treasureQuest(s,i).ready,false);assert.ok(x.artOwned[i]);
    assert.equal(resources(),before);
  }
  assert.deepEqual(reload(s).paths.artOwned,[true,true,true,true,true,false,false,false,false,false]);assert.equal(X.readyTreasure(s),-1);
  assert.deepEqual(x.deeds,Array(10).fill(0));
});
test('自动连战离线达标只亮起奖励，战中领取后下一轮出战，未领法宝不能覆盖预约',()=>{
  const s=fresh();s.lv=45;s.equip[0]={...G.makeGear(s,0,0,2,rng(4)),forge:1};
  assert.equal(G.start(s,0),'');G.advance(s,180000,rng(85),{offline:true});
  assert.ok(s.clears[0]>=3);assert.equal(X.readyTreasure(s),0);
  assert.equal(s.paths.artifact,-1);assert.equal(s.run.nextArtifact,undefined);
  const hp=s.run.hp;assert.match(claim(s,0),/预约/);equip(s,2);claim(s,2);
  assert.equal(s.run.hp,hp);assert.equal(s.paths.artifact,-1);assert.equal(s.run.nextArtifact,0);
  const t=reload(s);G.advance(t,360000,rng(85),{offline:true});
  assert.equal(t.paths.artifact,0);assert.equal(t.paths.artLv,1);
  assert.equal(t.run.nextArtifact,undefined);assert.ok(t.run.wins>s.run.wins);
});
test('首件预约不被后来领奖覆盖，取消预约也不会丢失法宝',()=>{
  const s=ready();assert.equal(G.start(s,0),'');
  claim(s,1);claim(s,4);assert.equal(s.run.nextArtifact,1);assert.equal(s.paths.artifact,-1);
  X.act(s,'cancelSwap',1);claim(s,3);assert.equal(s.run.nextArtifact,undefined);
  G.finish(s,'leave');
  const t=reload(s);assert.deepEqual(t.paths.artOwned,[false,true,false,true,true,false,false,false,false,false]);
  equip(t,4);assert.equal(t.paths.artifact,4);assert.equal(t.paths.artLv,1);
});
test('离线丹炉可完成混元鼎任务，已炼丹药不会重复计入丹灵',()=>{
  const s=fresh(),x=s.paths;
  s.clears[0]=s.clears[1]=1;x.build[3]=2;x.herbs=12;x.autoPill=0;s.crafted=10;
  const t=reload(s);
  G.advance(t,300000);assert.equal(t.crafted,11);assert.ok(!X.treasureQuest(t,1).ready);
  G.advance(t,600000);assert.equal(t.crafted,12);assert.equal(X.readyTreasure(t),1);
  claim(t,1);assert.equal(t.paths.deeds[1],0);
  G.advance(t,900000);assert.equal(t.paths.deeds[1],1);
});
test('V11.8 只继承出战、预约、有修行进度或已唤醒的法宝，空白旧档不赠送',()=>{
  function old(t){
    const x=t.paths;delete x.artOwned;delete x.furnace;delete x.relicBook;
    x.spirits.length=x.deeds.length=5;
  }
  const blank=fresh();blank.clears[0]=1;old(blank);
  assert.deepEqual(reload(blank).paths.artOwned,Array(10).fill(false));
  const s=fresh(),x=s.paths;
  s.clears[0]=1;x.artifact=2;x.artLv=5;x.essence=379;x.spirits[1]=true;x.deeds[3]=720;
  G.start(s,0);s.run.nextArtifact=4;old(s);
  const t=reload(s);assert.deepEqual(t.paths.artOwned,[false,true,true,true,true,false,false,false,false,false]);
  assert.equal(t.paths.essence,379);assert.equal(t.paths.artLv,5);assert.equal(t.paths.deeds[3],720);
  assert.deepEqual(reload(t),t);
  G.finish(t,'leave');assert.equal(t.paths.artifact,4);equip(t,0);assert.equal(t.paths.artifact,4);
});
test('拒绝损坏的归属记录和指向未领取法宝的出战、预约与器灵记录',()=>{
  const s=ready();claim(s,0);G.start(s,0);
  for(const change of [
    t=>t.paths.artOwned=[true],t=>t.paths.artOwned[2]=1,t=>t.paths.artOwned[0]=false,
    t=>t.run.nextArtifact=1,t=>t.paths.deeds[1]=1,t=>{t.paths.artLv=5;t.paths.spirits[3]=true}
  ]){
    const t=reload(s);change(t);assert.throws(()=>reload(t));
  }
});

test('九境解锁顺序，炉数、四部位、教学炉和正式挑战均独立校验',()=>{
  const s=ready(),x=s.paths,f=x.furnace;
  x.floor=48;x.build[3]=3;f.rounds=3;f.slots.fill(true);
  f.trained=f.dragon=true;
  assert.deepEqual(X.order,[0,1,2,5,4,3,6,7,8,9]);
  for(const [id,lv] of [[0,0],[1,0],[2,9],[5,18],[4,27],[3,36],[6,45],[7,54],[8,63],[9,72]]){
    s.lv=lv;
    assert.ok(X.treasureQuest(s,id).ready,id);
    if(lv){s.lv--;assert.ok(!X.treasureQuest(s,id).ready)}
  }
  s.lv=80;
  for(const [i,breakRule] of [[5,x=>x.furnace.slots[2]=false],[5,x=>x.furnace.rounds=2],
    [6,x=>x.build[3]=2],[7,x=>x.furnace.trained=false],[8,x=>x.floor=47],[8,x=>x.furnace.dragon=false]]){
    const t=structuredClone(s);breakRule(t.paths);assert.ok(!X.treasureQuest(t,i).ready);
  }
  for(const id of X.order){assert.equal(X.readyTreasure(s),id);claim(s,id)}
  assert.ok(reload(s).paths.artOwned.every(Boolean));assert.equal(X.readyTreasure(s),-1);
});
