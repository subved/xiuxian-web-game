'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js'),W=G.WildCombat,create=require('../wild-combat.js');
const pupil=(more={})=>({id:1,mob:32,z:0,lv:0,seed:1,grade:0,arts:[0],wins:0,talent:-1,awakened:false,trained:0,insight:0,...more});
const copy=x=>JSON.parse(JSON.stringify(x));

test('放虎归山 · 初见二选一，历练、重修及刷新都不重掷地点、对手与招式',()=>{
  assert.deepEqual(W.routes(pupil()).map(e=>[e.name,e.skill]),[['霜蚕','寒丝'],['地火蜥','灼尾']]);
  for(const {mob,z} of G.Wild.catalog)for(const wins of [0,1,2,3,4,6,7,10]){
    const c=pupil({id:2,mob,z,wins,lv:G.zones[z].lv,seed:mob*7919+wins});
    const foes=W.routes(c);
    assert.deepEqual(W.routes({...copy(c),grade:4,trained:1,arts:[1,4,14],talent:2,insight:4}),foes);
    assert.equal(new Set([mob,...foes.map(e=>e.id)]).size,3);
    for(const e of foes){
      assert.equal(e.id,G.zones[e.z].mobs[e.w]);
      assert.equal(e.name,G.beasts[e.id]);
      assert.equal(e.boss,wins>=3);
      assert.equal(e.elite,wins===1||wins===2);
      assert.ok(e.skill.includes(G.moveFor(e)[0]));
      assert.ok(e.desc.includes(G.moveFor(e)[1]));
      if(e.boss)assert.ok(e.desc.includes(G.tactics[e.z][1]));
      assert.ok([e.hp,e.atk,e.def].every(v=>Number.isSafeInteger(v)&&v>0));
    }
  }
});

test('放虎归山 · 觉醒、变异、天命与天赋路历练计入小妖本人的战斗面板',()=>{
  const normal=W.stats(pupil()),rare=W.stats(pupil({grade:3,talent:3})),epic=W.stats(pupil({grade:4,talent:3,awakened:true,insight:5}));
  assert.equal(rare.arts-normal.arts,G.X.traits[3][2]*2);
  assert.equal(epic.arts-rare.arts,15);
  assert.equal(epic.crit-normal.crit,5);
  assert.equal(epic.critDmg-normal.critDmg,20);
  for(const [i,key] of ['atk','def','hp'].entries()){
    assert.ok(W.stats(pupil({talent:i}))[key]>normal[key]);
    assert.ok(W.stats(pupil({trained:1,last:{win:false}}))[key]>normal[key]);
  }
  assert.deepEqual(W.stats(pupil({trained:1,last:{win:true}})),normal);
});

test('放虎归山 · 25 门偷师功法在同一真实对手下逐回合与秘境一致',()=>{
  for(const {id,school,name} of G.spells){
    const c=pupil({id:2,lv:21,wins:id%5,seed:769+id,arts:[id,G.schoolArts[(school+1)%5][0].id]});
    const route=W.routes(c)[id%2],enemy={...route,...G.monster(route.z,route.w)};
    const s=G.fresh(0,()=>.42);
    G.chooseRole(s,'male','青岚');assert.equal(G.start(s,0),'');
    const run=s.run,observer=create({...G,beat:(state,_,roll,rival)=>{
      const b=state.run;
      if(!b.turn){
        // Compare against the same mountain opponent, including its 12% rage.
        Object.assign(run,{wild:b.wild,fighter:copy(b.fighter),hp:b.hp,z:b.z,w:b.w,enemy:b.enemy});
        assert.deepEqual(b.fighter.stats,W.stats(c));
        assert.equal(run.enemy,G.foe(run).hp);
      }
      const original=G.beat(s,()=>.51,null);
      const replay=G.beat(state,()=>{throw Error('不得发放普通战利品')},roll,rival);
      if(b.turn===1)assert.equal(replay.skill,name);
      for(const key of ['damage','heal','incoming','skill','counter','combo','arts','stun','critical','guard'])
        assert.deepEqual(replay[key],original[key],name+' · '+b.turn+' · '+key);
      // Only the continuing dungeon run receives the 15% post-elite travel heal.
      const max=run.fighter.stats.hp;
      const hp=!run.enemy&&route.elite?Math.min(max,b.hp+Math.round(max*.15)):b.hp;
      assert.equal(hp,run.hp,name+' · '+b.turn+' · hp');
      for(const key of ['enemy','cd','turn','weave','rage','ward'])
        assert.deepEqual(b[key],run[key],name+' · '+b.turn+' · '+key);
      return replay;
    }});
    const result=observer.duel(c,enemy);
    assert.equal(result.win,!run.enemy);
    assert.equal(result.turns,run.turn);
    assert.ok(result.log.length<=5);
  }
});

test('放虎归山 · 重修挑战原敌，师父亲自复仇沿用战前培养且不打断挂机',()=>{
  const c=pupil({id:2,lv:23,wins:3,arts:[0,1]});
  const enemy=W.routes(c)[1],loss=W.duel(c,enemy);
  const trained={...c,trained:1,last:loss};
  assert.equal(loss.win,false);
  assert.deepEqual(W.duel(copy(c),copy(enemy)),loss);
  assert.deepEqual(W.routes(trained)[1],enemy);
  assert.equal(W.duel(trained,enemy,null,true).win,true);
  const hero=G.fresh(0,()=>.41);
  G.chooseRole(hero,'female','青岚');G.join(hero,1);G.learn(hero,3);
  assert.equal(G.start(hero,0),'');G.beat(hero);
  const previous=structuredClone(hero);
  assert.equal(W.duel(c,enemy,hero).win,false);
  assert.deepEqual(hero,previous);
  hero.lv=68;hero.known.fill(3);hero.active=[4,8,21];hero.equip[0]=G.makeRelic(hero,8,0,()=>.4);
  const snapshot=structuredClone(hero);
  assert.equal(W.duel(c,enemy,hero).win,true);
  assert.deepEqual(hero,snapshot);
});

test('放虎归山 · 同一出招序列受真实防御和血量影响，久战有上限',()=>{
  const c=pupil(),foe=W.routes(c)[0];
  const win=W.duel(c,{...foe,hp:1});
  assert.equal(win.turns,1);assert.equal(win.win,true);
  const fatal=W.duel(c,{...foe,hp:1e6,atk:1e6});
  assert.equal(fatal.turns,1);assert.equal(fatal.hp,0);
  const reflect=W.duel(pupil({arts:[20]}),{...foe,hp:245,atk:75,def:5});
  assert.equal(reflect.turns,1);assert.equal(reflect.enemy,0);
  assert.match(reflect.log[0],/ · 反震$/);
  const draw=W.duel(c,{...foe,atk:1,hp:1e7,def:1e6});
  assert.equal(draw.turns,W.limit);assert.equal(draw.win,false);
  assert.ok(draw.hp&&draw.enemy);
  assert.match(draw.log.at(-1),/时限/);
});
