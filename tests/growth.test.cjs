'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,loadout,fight,sample}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const X=G.X,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ≠ ${b}`);
test('强化倍率独立于境界和灵纹，切换地图和难度不会改变玩家属性',()=>{
  const s=loadout(3,2,61,0,'all');
  const gear=G.makeGear(s,7,0,3,half);gear.value=100;gear.forge=7;gear.mark=1;
  for(let realm=0;realm<9;realm++){
    const combat=[.30,.35,.40,.55,.80,1,1,1,1][realm];
    for(const offset of [0,8]){
      s.lv=realm*9+offset;
      assert.deepEqual(X.training(s),{combat});
      assert.equal(G.boost(s,gear),145);
      assert.equal(G.boost(s,{...gear,mark:2},8),160);
      assert.equal(G.boost(s,{...gear,mark:6},20),290);
    }
  }
  s.paths.depths[0]=3;const stats=G.stats(s);
  for(let k=0;k<4;k++){
    assert.equal(G.start(s,0,k),'');assert.deepEqual(G.stats(s),stats);G.finish(s,'leave');
  }
});
test('突破立即释放已投入的等级，进化、资质、祭炼、心法与装备不重置',()=>{
  const s=loadout(2,0,1,0,'all'),x=s.paths;
  s.lv=17;s.xp=G.need(s.lv);s.crafted=3;
  const before=G.stats(s),saved=[s.equip,x.pets,x.artLv,x.mastery].map(v=>JSON.stringify(v));
  assert.equal(G.breakthrough(s,2,()=>0),'');assert.equal(s.lv,18);
  assert.ok(G.stats(s).power>before.power);
  assert.deepEqual([s.equip,x.pets,x.artLv,x.mastery].map(v=>JSON.stringify(v)),saved);
  assert.deepEqual(reload(s),s);
});
test('前期的灵宠协战、御灵增幅与法宝各自计算一次，非战斗加成不变',()=>{
  const s=loadout(1,0,1,0,'all'),x=s.paths,pet=x.pets[0];
  x.style=4;x.mastery[4]=5;x.build[0]=2;x.build[2]=3;
  const base=(.12+pet.power*.0015+pet.lv*pet.growth*.00008)*1.6*(pet.rare?1.25:1);
  for(const [lv,k,petGain,heal,arts] of [[5,.30,.26,.025,3],[21,.4,.34,.035,5],[45,1,.85,.09,12],[80,1,.85,.09,12]]){
    s.lv=lv;
    close(X.petAttack(s),base*k*(1+petGain));
    x.artifact=4;x.artLv=5;x.spirits.fill(true);
    const rooms=X.yields(x);assert.equal(X.artifactStats(s).speed,undefined);
    assert.equal(rooms[0],x.build[0]);assert.equal(rooms[1],x.build[2]);
    x.artifact=1;close(X.artifactStats(s).heal,heal);assert.equal(X.success(x),85);
    assert.equal(X.styleStats(s,1).arts,arts);
  }
});
test('五种流派和五件法宝的面板与同一回合实战读数一致',()=>{
  const s=loadout(3,0,5,0,'all'),x=s.paths;
  x.companion=-1;x.artLv=7;x.spirits.fill(true);x.mastery.fill(7);
  const st={atk:10000,hp:10000},round=()=>({round:60,turn:5,cd:[3,1]});
  for(const lv of [0,22,31,41,45,80]){
    s.lv=lv;x.style=-1;
    for(let i=0;i<5;i++){
      x.artifact=i;
      const art=X.artifactStats(s),r=X.support(s,round(),st,true);
      if(i===0)assert.equal(r.damage,Math.round(st.atk*art.blade));
      if(i===1)close(r.healing,art.heal);
      if(i===2){close(1-r.guard,art.guard);close(r.reflect,art.reflect)}
      if(i===3)assert.equal(r.damage,Math.round(st.atk*art.strike));
      if(i===4)assert.equal(r.damage,0);
    }
    x.artifact=-1;x.artLv=0;x.spirits.fill(false);
    for(let i=0;i<5;i++){
      x.style=i;const v=X.styleStats(s),b=round();b.round=60;
      const r=X.support(s,b,st,false);
      if(i===0)assert.equal(r.damage,Math.round(st.atk*v.blade));
      if(i===1)assert.deepEqual(b.cd,[2,0]);
      if(i===2)assert.equal(r.thorns,Math.round(st.hp*v.thorns));
      if(i===3)assert.equal(r.damage,Math.round(st.atk*5*v.poison));
      if(i===4)assert.equal(r.damage,Math.round(st.atk*v.summon));
    }
    x.artLv=7;x.spirits.fill(true);
  }
});
test('导入旧战斗只截去超出新上限的气血，不治疗受伤角色，不改冷却与掉落',()=>{
  const s=loadout(3,1,2,0,'all');
  G.start(s,3);G.beat(s,half);
  const max=G.stats(s).hp;
  s.run.hp=max+400;
  assert.deepEqual(reload(s).run,{...s.run,hp:max});
  s.run.hp=1;assert.deepEqual(reload(s),s);
});
test('金丹四重的随机四件套仍有提升空间，强化不能单独保送过关',()=>{
  const [base,forge,pet,artifact,all]=['base','forge','pet','artifact','all'].map(id=>sample(3,0,id,50));
  for(const [prev,next] of [[base,forge],[forge,pet],[pet,artifact],[artifact,all]]){
    assert.ok(prev.win<next.win);
    assert.ok(prev.hp/prev.win<next.hp/next.win);
    assert.equal(next.stalled,0);
  }
  assert.ok(forge.win/forge.n<.8);
  assert.ok(all.win/all.n<.97&&all.win/all.n>.7);
  assert.ok(all.cast/all.win>.9);
  assert.equal(base.stalled,0);
});
test('四类养成都已投入时，五宗都能在炼虚以后的正常强度通关，炼狱有胜有败',()=>{
  for(let school=0;school<G.schools.length;school++){
    const s=loadout(6,school,1,0,'farmed');assert.equal(fight(s,6,0,1).win,1);
  }
  const wins=[];
  // Use all three available arts and the marks earned at +12.
  for(let i=1;i<=240;i++){
    const s=endgame(i);s.active.push(12);
    for(const g of s.equip)g.mark=G.Temper.markAt(g.forge);
    const r=fight(s,9,3,i);assert.equal(r.stalled,0);wins.push(r.win);
  }
  assert.ok(wins.includes(1)&&wins.includes(0));
});

test('五门心法逐境逐重都有实际提升，战斗倍率落在整点或半点',()=>{
  const s=G.fresh(1700000000000,half);
  for(let realm=0;realm<9;realm++){
    s.lv=realm*9+8;
    for(let i=0;i<5;i++){
      let prev;
      for(let l=0;l<=G.Road.limit(s.lv).style;l++){
        s.paths.mastery[i]=l;
        const next=X.styleStats(s,i);
        if(prev)assert.ok(Object.keys(next).some(k=>next[k]>prev[k]),[realm,i,l].join('/'));
        for(const [k,v] of Object.entries(next)){
          const scale=['thorns','poison'].includes(k)?200:100;
          close(v*scale,Math.round(v*scale));
        }
        prev=next;
      }
    }
  }
  assert.deepEqual(X.styleStats(s,0),{crit:14,blade:1.55});
  assert.equal(X.styleStats(s,1).arts,32);
  assert.equal(X.styleStats(s,2).thorns,.095);
  assert.equal(X.styleStats(s,3).poison,.38);
  assert.deepEqual(X.styleStats(s,4),{summon:3.65,pet:1.15});
});

test('心法按境界给定起点和增量，化神五重与八重领悟独立跳档',()=>{
  const s=G.fresh(1700000000000,half);
  function series(realm,id,key){
    s.lv=realm*9+8;
    return Array.from({length:G.Road.limit(s.lv).style+1},(_,lv)=>{
      s.paths.mastery[id]=lv;
      const n=X.styleStats(s,id)[key];
      return ['hp','crit','atk'].includes(key)?n:Math.round(n*200)/2;
    });
  }
  assert.deepEqual(series(1,0,'blade'),[20,23,26]);
  assert.deepEqual(series(3,0,'blade'),[31,36,41,46,51]);
  assert.deepEqual(series(3,4,'summon'),[31,36,41,46,51]);
  assert.deepEqual(series(3,2,'hp'),[6,8,10,12,14]);
  assert.deepEqual(series(3,2,'thorns'),[1.5,2,2.5,3,3.5]);
  assert.deepEqual(series(3,3,'poison'),[7,8,9,10,11]);
  assert.deepEqual(series(4,0,'crit'),[3,4,5,6,7,8]);
  assert.deepEqual(series(4,2,'hp'),[10,12,14,16,18,22]);
  assert.deepEqual(series(8,4,'summon').slice(7),[125,205,285,365]);
});

test('喂养预览和丹炉档位与实际结算共用同一门槛，不改变原角色',()=>{
  const s=G.fresh(1700000000000,half),x=s.paths;
  x.eggs[0]=1;X.act(s,'hatch',0,half);
  const pet=x.pets[0],next=X.feedPreview(s,pet);
  assert.deepEqual([pet.lv,pet.xp,next.lv,next.xp],[1,0,3,25]);
  X.act(s,'feed',0);assert.deepEqual(pet,next);
  x.autoPill=0;
  for(let l=0;l<=10;l++){
    x.build[3]=l;
    assert.equal(X.autoYield(s,1000),[0,1,1,1,2,2,2,3,3,3,4][l]);
    assert.equal(X.nextFurnaceLevel(l),[1,4,7,10].find(n=>n>l)??null);
  }
});
