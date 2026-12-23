'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {X,Road}=G;
const half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const choose=(s,id)=>X.act(s,'bind',id);
function hero(id=0){
  const s=G.fresh(0,half);
  G.chooseRole(s,'male','流云');
  s.clears[0]=1;s.lv=45;
  s.paths.artOwned.fill(true);
  choose(s,id);
  Object.assign(s.paths,{artLv:5,essence:2000,wisdom:1200});
  return s;
}

test('已得十件法宝时可任意切换，只有出战法宝生效，祭炼只扣一次',()=>{
  const s=G.fresh(0,half),x=s.paths;
  G.chooseRole(s,'female','流月');
  for(let i=0;i<10;i++)choose(s,i);
  assert.equal(x.artifact,-1);assert.equal(x.artLv,0);
  x.artOwned.fill(true);choose(s,4);assert.equal(x.artLv,1);
  s.lv=9;x.essence=25;x.iron=8;x.cores[0]=1;X.act(s,'temper');
  assert.deepEqual([x.artLv,x.essence,s.stones,x.iron,x.cores[0]],[2,0,20,0,0]);
  choose(s,2);
  const stats=G.bonuses(s),rate=G.rate(s),craft=X.success(x);
  for(const i of [0,3,4,1,2,5,6,7,8,9,4,0]){
    choose(s,i);
    assert.equal(x.artifact,i);
    assert.equal(G.bonuses(s).crit,stats.crit+(i===0?X.artifactStats(s).crit:0));
    assert.equal(G.bonuses(s).speed,stats.speed);
    assert.equal(G.rate(s),rate);
    assert.equal(X.success(x),craft+(i===1?10:0));
    assert.deepEqual([x.artLv,x.essence,s.stones,x.wisdom],[2,0,20,10]);
  }
  assert.deepEqual(reload(s).paths,x);
});

test('问心免费，一阶一名额，按认主顺序逐笔计费，换宝后仍可领取化神道印',()=>{
  const s=hero(),x=s.paths;
  assert.equal(Road.goal(G,s,4,0).ready,false);
  x.artLv=1;x.essence=13000;x.wisdom=960;
  for(const [n,i] of [5,9,4,2,1,0,3,6,8,7].entries()){
    const initial=[x.wisdom,x.essence],cost=X.spiritCost(x);
    const q=X.questions[i];
    X.act(s,'inquire',i*2+1-q.answer);X.act(s,'awaken',i);
    assert.equal(x.spirits[i],false);
    X.act(s,'inquire',i*2+q.answer);
    assert.ok(x.relicBook.passed[i]);
    assert.deepEqual([x.wisdom,x.essence],initial);
    if(n){assert.equal(X.canAwaken(x,i),false);X.act(s,'awaken',i);assert.ok(!x.spirits[i]);x.artLv++}
    x.wisdom=cost.wisdom-1;X.act(s,'awaken',i);assert.ok(!x.spirits[i]);x.wisdom=initial[0];
    x.essence=cost.essence-1;X.act(s,'awaken',i);assert.ok(!x.spirits[i]);x.essence=initial[1];
    X.act(s,'awaken',i);X.act(s,'awaken',i);
    assert.deepEqual([x.wisdom,x.essence],[initial[0]-cost.wisdom,initial[1]-cost.essence]);
    assert.equal(X.spiritCount(x),n+1);
    choose(s,(i+1)%10);assert.ok(Road.goal(G,s,4,0).ready);
    assert.deepEqual(reload(s).paths,x);
  }
  assert.deepEqual([x.essence,x.wisdom],[0,0]);
  assert.deepEqual(reload(s).paths.spirits,Array(10).fill(true));
});

test('十阶仍可为其他器灵积攒器韵，足够后不会再消耗装备',()=>{
  const s=hero(),x=s.paths;
  x.artLv=10;x.spirits[0]=true;x.essence=125959;
  s.bag=[0,1,4].map(q=>G.makeGear(s,0,0,q,half));
  assert.ok(X.needsEssence(x));X.devour(s,[s.bag[0].id]);
  assert.equal(s.bag.length,2);assert.ok(!X.needsEssence(x));
  X.devour(s,s.bag.map(g=>g.id));assert.equal(s.bag.length,2);
});

test('旧档中五种法宝、阶数、器灵、兽魂、药效和在途战斗均可迁移，多次读档不重复赠送',()=>{
  for(let i=0;i<5;i++){
    const s=hero(i),x=s.paths;
    G.start(s,0);s.run.hp=7;
    delete x.relicBook;delete x.furnace;delete x.artOwned;delete x.spirits;delete x.deeds;delete x.mapHold;
    x.awake=true;x.souls=i===3?749:0;x.effects[0]=3600000;
    const t=reload(s),a=t.paths;
    assert.deepEqual([a.artifact,a.artLv,a.essence,a.wisdom],[i,5,2000,1200]);
    assert.equal(X.spiritCount(a),1);assert.ok(a.spirits[i]);
    assert.equal(a.deeds[3],x.souls);assert.equal(a.mapHold,i===4?300000:0);
    assert.deepEqual(t.run,s.run);assert.deepEqual(a.effects,x.effects);
    assert.deepEqual(reload(t),t);
    assert.deepEqual(a.artOwned,a.spirits);
    G.finish(t,'leave');choose(t,(i+1)%5);assert.equal(a.artifact,i);
    choose(t,i);assert.ok(a.spirits[i]);
  }
});

test('损坏的器灵、计数、持图时间和预约记录不可导入',()=>{
  for(const broken of [{spirits:[true]},{deeds:[0,-1,0,0,0]},{mapHold:500},{awake:true},
    {spirits:[false,false,false,1,false]},{artLv:4,spirits:[false,true,false,false,false]}]){
    const s=hero();Object.assign(s.paths,broken);assert.throws(()=>reload(s));
  }
  for(const id of [-1,.1,10,0,null]){
    const s=hero();G.start(s,0);s.run.nextArtifact=id;assert.throws(()=>reload(s));
  }
});

test('连战中可首次启用，改约、取消、读档不丢失，本轮首领结算后生效',()=>{
  const s=hero(),x=s.paths;
  x.artifact=-1;x.artLv=0;
  assert.equal(G.start(s,0),'');
  choose(s,4);choose(s,3);X.act(s,'cancelSwap',4);
  assert.equal(s.run.nextArtifact,3);
  X.act(s,'cancelSwap',3);assert.equal(s.run.nextArtifact,undefined);
  choose(s,2);
  const t=reload(s),b=t.run;
  for(let n=0;n<100&&!G.pendingResult(b);n++){
    G.beat(t,half);assert.equal(t.paths.artifact,-1);
  }
  assert.equal(b.w,G.zones[0].mobs.length-1);
  assert.equal(G.pendingResult(b),'win');assert.equal(b.wins,1);
  while(b.between)G.beat(t,half);
  assert.deepEqual([b.w,b.nextArtifact,t.paths.artifact,t.paths.artLv],[0,undefined,2,1]);
  assert.deepEqual(reload(t).run,b);
});

test('失败重试、关闭连战、撤离或登塔结束都执行一次预约',()=>{
  for(const mode of ['retry','stop','leave','tower','single']){
    const s=hero(2);
    if(mode==='single')G.setRepeat(s,false);
    assert.equal(mode==='tower'?G.startTower(s):G.start(s,0),'');
    choose(s,4);assert.equal(s.paths.artifact,2);
    if(mode==='leave')G.finish(s,'leave');
    else if(mode==='tower'){s.run.enemy=1;G.beat(s,half);assert.equal(s.result.status,'win')}
    else{
      s.run.hp=1;s.run.enemy=1e8;G.beat(s,half);
      if(mode==='single')assert.equal(s.result.status,'loss');
      else{
        assert.equal(G.pendingResult(s.run),'loss');
        if(mode==='stop'){G.setRepeat(s,false);assert.equal(s.result.status,'loss')}
        else{
          for(let t=0;t<3;t++)G.beat(s,half);
          assert.equal(s.run.w,0);assert.equal(s.run.hp,G.stats(s).hp);assert.equal(s.run.nextArtifact,undefined);
        }
      }
    }
    assert.equal(s.paths.artifact,4);assert.equal(s.paths.artLv,5);
    assert.equal(s.logs.filter(l=>l.text.includes('天机盘')).length,1);
  }
});

test('离线连战按跨轮的实际时间切换，结算与逐秒推进一致',()=>{
  const s=hero(0);G.start(s,0);choose(s,4);
  const t=reload(s),r=rng(71);
  G.advance(s,60000,rng(71));
  for(let i=1;i<=60;i++)G.advance(t,i*1000,r);
  assert.equal(s.paths.artifact,4);assert.equal(s.paths.mapHold,0);
  assert.deepEqual(s.paths,t.paths);assert.deepEqual(s.run,t.run);
  assert.ok(Math.abs(s.xp-t.xp)<1e-6);
});

test('暴击、受击和掉落分开记录，未出战的法宝不积累，兽魂过千后伤害封顶',()=>{
  const s=hero(),x=s.paths;G.start(s,0);s.run.enemy=1e8;
  G.beat(s,()=>0);G.beat(s,half);assert.deepEqual(x.deeds,[1,0,0,0,0,0,0,0,0,0]);
  G.finish(s,'leave');choose(s,2);G.start(s,0);s.run.enemy=1e8;
  G.beat(s,()=>0);assert.deepEqual(x.deeds,[1,0,1,0,0,0,0,0,0,0]);
  G.finish(s,'leave');const b={z:2,w:0},id=G.foe(b).id;
  X.drops(s,b,id,half,true);assert.equal(x.deeds[3],0);
  choose(s,3);X.drops(s,b,id,()=>.999);assert.equal(x.deeds[3],0);
  X.drops(s,b,id,half,true);assert.equal(x.deeds[3],3);
  x.deeds[3]=1000;const damage=X.artifactStats(s).strike;
  X.drops(s,b,id,half,true);assert.equal(X.artifactStats(s).strike,damage);
  choose(s,1);choose(s,3);assert.equal(x.deeds[3],1003);
});

test('丹房、工坊和丹炉均按成丹数累计，炼制失败不计数，丹灵仅在半血以下护身',()=>{
  const s=hero(1),x=s.paths;
  x.build[3]=4;x.herbs=50;x.autoPill=0;
  assert.equal(G.craft(s,0),'');X.act(s,'brew',0,()=>.999);assert.equal(x.deeds[1],1);
  X.act(s,'brew',0,half);assert.equal(x.deeds[1],2);
  G.advance(s,300000,half);assert.equal(x.deeds[1],4);
  const support=hp=>X.support(s,{round:4,turn:4,hp},{hp:100,atk:100},false);
  assert.equal(support(1).guard,1);x.spirits[1]=true;
  assert.equal(support(50).guard,1);assert.equal(support(49).guard,.85);assert.ok(support(49).healing>0);
  x.medicine[5]=1;X.act(s,'drink',5);assert.equal(x.effects[1]-s.clock,1800000);
  choose(s,0);assert.equal(support(1).guard,.94);
  G.advance(s,600000,half);assert.equal(x.deeds[1],4);
});

function oldSave(s){
  const x=s.paths;
  delete x.relicBook;delete x.furnace;
  for(const k of ['artOwned','spirits','deeds'])x[k].length=5;
  return s;
}
test('旧图和已达标器灵迁移，旧档离线段只结一次，后续天机盘完全不加产量和静修',()=>{
  const s=oldSave(hero(4)),x=s.paths;
  x.build[0]=4;x.build[2]=2;x.deeds[4]=12;x.mapHold=300000;x.spirits[4]=true;
  const t=reload(reload(s)),before=[x.herbs,x.iron,s.stones];
  assert.ok(t.paths.relicBook.passed[4]);
  assert.equal(t.paths.artifact,4);
  const rate=G.rate(t);
  G.advance(t,300000,half,{offline:true});
  assert.ok(t.xp-s.xp>rate*300-1);
  assert.deepEqual([t.paths.herbs,t.paths.iron,t.stones],before.map((v,i)=>v+[8,4,20][i]));
  const after=reload(t);assert.equal(after.paths.mapHold,0);
  G.advance(after,600000,half,{offline:true});
  assert.deepEqual([after.paths.herbs,after.paths.iron,after.stones],before.map((v,i)=>v+[12,6,40][i]));
  assert.equal(G.rate(after),rate);choose(after,2);assert.equal(G.rate(after),rate);
  assert.equal(after.paths.relicBook.pending,undefined);
});
test('旧任务待领取及未认主达标修行保留，新档须完成新版条件',()=>{
  const s=hero(0),x=s.paths;
  x.artOwned[4]=false;x.deeds[0]=100;x.deeds[2]=199;x.build.fill(5);s.clears[4]=1;
  assert.ok(!X.treasureQuest(s,4).ready);
  const t=reload(oldSave(s));
  assert.ok(X.treasureQuest(t,4).ready);X.act(t,'claimTreasure',4);
  assert.ok(t.paths.artOwned[4]);assert.ok(t.paths.relicBook.passed[0]);
  assert.equal(t.paths.relicBook.passed[2],false);
  assert.equal(t.paths.artLv,5);assert.equal(t.paths.essence,2000);
});
test('满阶五灵旧档保留各项消耗，修完第六至十灵和十招余量恰好 24,800',()=>{
  const s=oldSave(hero(0));s.paths.artLv=10;s.paths.spirits.fill(true);
  s.paths.essence=24800;s.paths.wisdom=840;
  const t=reload(s),x=t.paths;
  x.artOwned.fill(true);
  for(let i=5;i<10;i++){
    X.act(t,'inquire',2*i+X.questions[i].answer);
    X.act(t,'awaken',i);
  }
  assert.deepEqual([x.essence,x.wisdom],[13000,240]);
  x.furnace.seen.fill(true);x.furnace.credits=x.furnace.rounds=20;
  for(const r of G.Furnace.list)for(const f of r.forms){
    const q=G.Furnace.quote(t,f.code);
    assert.equal(q.reason,'');
    G.Furnace.act(t,'study',q);X.act(t,'form',f.id*3+f.form);
    assert.equal(x.relicBook.forms[f.id],f.form);
    assert.equal(X.forms[f.id][f.form][0],f.name);
  }
  assert.deepEqual([x.essence,x.wisdom],[0,0]);
  assert.deepEqual(reload(t),t);
});
test('十阶祭炼逐阶从前六境扣除 332 精魄、30,000 器韵，外观不增战力也不二次扣款',()=>{
  const s=hero(4),x=s.paths;s.lv=80;s.xp=0;s.stones=4500;
  x.artLv=1;x.essence=30000;x.iron=2656;x.cores=[1,2,3,4,172,150,1,2,3,4];
  for(const [i,n] of [1,2,3,4,10,24,48,90,150].entries()){
    assert.equal(X.temperQuote(x).need,n);
    X.act(s,'temper');assert.equal(x.artLv,i+2);
  }
  assert.deepEqual([s.stones,x.iron,x.essence],[0,0,0]);
  assert.deepEqual(x.cores,[0,0,0,0,0,0,1,2,3,4]);
  x.essence=100000;
  X.act(s,'shape',4);assert.equal(x.essence,100000);
  x.spirits.fill(true);x.relicBook.passed.fill(true);
  const before=G.displayStats(s);
  for(let id=0;id<10;id++){
    X.act(s,'shape',id);X.act(s,'shape',id);
    assert.equal(x.essence,100000-(id+1)*10000);
    assert.deepEqual(G.displayStats(s),before);
  }
  assert.deepEqual(reload(s),s);
});
test('拒绝多占名额、错误的器影、未学招式、未醒化形与缺少法宝的问心记录',()=>{
  const s=hero(4);s.paths.artLv=1;
  for(const change of [
    x=>x.spirits.fill(true),x=>x.relicBook.forms[4]=1,x=>x.relicBook.shadows[1]=4,
    x=>x.relicBook.skins[1]=true,x=>{x.artOwned[2]=false;x.relicBook.passed[2]=true},
    x=>x.relicBook.forms[9]=-1,x=>x.relicBook.forms.pop()
  ]){
    const t=reload(s);change(t.paths);assert.throws(()=>reload(t));
  }
});

test('问道试炼与破境试炼保留预约，结算后在战斗外启用，不触发自动重试',()=>{
  for(const trial of [true,false]){
    let s=hero(3);
    s.lv=53;s.xp=G.need(53);s.road.marks[0]=7;
    assert.equal(trial?G.startTrial(s,6):G.startVow(s,0),'');
    choose(s,0);s=reload(s);
    assert.equal(s.paths.artifact,3);assert.equal(s.run.nextArtifact,0);
    s.run.enemy=1;G.beat(s,half);
    assert.equal(s.run,null);assert.equal(s.result.status,'win');assert.equal(s.paths.artifact,0);
    if(trial)assert.equal(s.trialWon,6);
    else assert.equal(s.road.marks[0],15);
    assert.deepEqual(reload(s),s);
  }
});
