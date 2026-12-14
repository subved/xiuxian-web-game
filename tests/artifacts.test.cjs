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
  s.clears[0]=1;s.lv=45;s.road.time=Road.at[s.lv];
  s.paths.artOwned.fill(true);
  choose(s,id);
  Object.assign(s.paths,{artLv:5,essence:2000,wisdom:1200});
  return s;
}

test('已得五件法宝时可任意切换，只有出战法宝生效，祭炼只扣一次',()=>{
  const s=G.fresh(0,half),x=s.paths;
  G.chooseRole(s,'female','流月');
  for(let i=0;i<5;i++)choose(s,i);
  assert.equal(x.artifact,-1);assert.equal(x.artLv,0);
  x.artOwned.fill(true);choose(s,4);assert.equal(x.artLv,1);
  s.lv=9;s.road.time=Road.at[9];x.essence=25;X.act(s,'temper');
  assert.deepEqual([x.artLv,x.essence,s.stones],[2,0,20]);
  choose(s,2);
  const stats=G.bonuses(s),rate=G.rate(s),craft=X.success(x);
  for(const i of [0,3,4,1,2,4,0]){
    choose(s,i);
    assert.equal(x.artifact,i);
    assert.equal(G.bonuses(s).crit,stats.crit+(i===0?X.artifactStats(s).crit:0));
    assert.equal(G.bonuses(s).speed,stats.speed+(i===4?7:0));
    assert.equal(G.rate(s)>rate,i===4);
    assert.equal(X.success(x),craft+(i===1?10:0));
    assert.deepEqual([x.artLv,x.essence,s.stones,x.wisdom],[2,0,20,10]);
  }
  assert.deepEqual(reload(s).paths,x);
});

test('器灵分开解锁，目标和资源缺一不可，切换后仍可领取化神道印',()=>{
  const s=hero(),x=s.paths;
  assert.equal(Road.goal(G,s,4,0).ready,false);
  for(let i=0;i<5;i++){
    choose(s,i);
    const initial=[x.wisdom,x.essence];
    x.deeds[i]=X.deeds[i][1]-1;X.act(s,'awaken',i);
    assert.equal(x.spirits[i],false);
    x.deeds[i]++;
    X.act(s,'awaken',(i+1)%5);
    assert.deepEqual([x.wisdom,x.essence],initial);
    x.artLv=4;assert.equal(X.canAwaken(x,i),false);x.artLv=5;
    x.wisdom=119;X.act(s,'awaken',i);assert.ok(!x.spirits[i]);x.wisdom=initial[0];
    x.essence=199;X.act(s,'awaken',i);assert.ok(!x.spirits[i]);x.essence=initial[1];
    X.act(s,'awaken',i);X.act(s,'awaken',i);
    assert.deepEqual([x.wisdom,x.essence],[initial[0]-120,initial[1]-200]);
    assert.equal(X.spiritCount(x),i+1);
    choose(s,(i+1)%5);assert.ok(Road.goal(G,s,4,0).ready);
  }
  assert.deepEqual(reload(s).paths.spirits,[true,true,true,true,true]);
});

test('十阶仍可为其他器灵积攒器韵，足够后不会再消耗装备',()=>{
  const s=hero(),x=s.paths;
  x.artLv=10;x.spirits[0]=true;x.essence=799;
  s.bag=[0,1,4].map(q=>G.makeGear(s,0,0,q,half));
  assert.ok(X.needsEssence(x));X.devour(s,[s.bag[0].id]);
  assert.equal(s.bag.length,2);assert.ok(!X.needsEssence(x));
  X.devour(s,s.bag.map(g=>g.id));assert.equal(s.bag.length,2);
});

test('旧档中五种法宝、阶数、器灵、兽魂、药效和在途战斗均可迁移，多次读档不重复赠送',()=>{
  for(let i=0;i<5;i++){
    const s=hero(i),x=s.paths;
    G.start(s,0);s.run.hp=7;
    delete x.artOwned;delete x.spirits;delete x.deeds;delete x.mapHold;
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
  for(const id of [-1,.1,5,0,null]){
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
    assert.equal(s.logs.filter(l=>l.text.includes('山河图')).length,1);
  }
});

test('离线连战按跨轮的实际时间切换，结算与逐秒推进一致',()=>{
  const s=hero(0);G.start(s,0);choose(s,4);
  const t=reload(s),r=rng(71);
  G.advance(s,60000,rng(71));
  for(let i=1;i<=60;i++)G.advance(t,i*1000,r);
  assert.equal(s.paths.artifact,4);assert.ok(s.paths.mapHold>0&&s.paths.mapHold<60000);
  assert.deepEqual(s.paths,t.paths);assert.deepEqual(s.run,t.run);
  assert.ok(Math.abs(s.xp-t.xp)<1e-6);
});

test('暴击、受击和掉落分开记录，未出战的法宝不积累，兽魂过千后伤害封顶',()=>{
  const s=hero(),x=s.paths;G.start(s,0);s.run.enemy=1e8;
  G.beat(s,()=>0);G.beat(s,half);assert.deepEqual(x.deeds,[1,0,0,0,0]);
  G.finish(s,'leave');choose(s,2);G.start(s,0);s.run.enemy=1e8;
  G.beat(s,()=>0);assert.deepEqual(x.deeds,[1,0,1,0,0]);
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
  choose(s,0);assert.equal(support(1).guard,.88);
  G.advance(s,600000,half);assert.equal(x.deeds[1],4);
});

test('山河图需连续持有五分钟，临近收成换图不追溯奖励，画灵只增强产量和偶数回合防护',()=>{
  const s=hero(),x=s.paths;x.build[0]=4;x.build[2]=2;
  G.advance(s,299999,half);choose(s,4);
  const t=reload(s),before=[x.herbs,x.iron,s.stones];
  assert.ok(X.waitingForMap(x));G.advance(s,300000,half);
  assert.equal(x.deeds[4],0);assert.ok(!X.waitingForMap(x));
  assert.deepEqual([x.herbs,x.iron,s.stones],before.map((v,i)=>v+[4,2,20][i]));
  G.advance(s,600000,half);X.clock(t,300001,half);
  assert.deepEqual(t.paths,x);assert.equal(x.deeds[4],1);
  assert.deepEqual([x.herbs,x.iron,s.stones],before.map((v,i)=>v+[10,5,40][i]));
  const guard=turn=>X.support(s,{turn,round:4,hp:100},{hp:100,atk:100},false).guard;
  const base=guard(2),rate=G.rate(s);
  assert.equal(guard(1),1);assert.ok(base<1);
  x.spirits[4]=true;assert.ok(guard(2)<base);assert.equal(G.rate(s),rate);
  G.advance(s,900000,half);assert.equal(x.herbs,before[0]+18);
  choose(s,2);assert.equal(x.mapHold,0);assert.equal(x.deeds[4],2);
  const empty=hero(4);G.advance(empty,600000,half);assert.equal(empty.paths.deeds[4],0);
});

test('问道试炼与破境试炼保留预约，结算后在战斗外启用，不触发自动重试',()=>{
  for(const trial of [true,false]){
    let s=hero(3);
    s.lv=53;s.road.time=Road.at[54];s.xp=G.need(53);s.road.marks[0]=7;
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
