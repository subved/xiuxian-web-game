'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../world.js');

const start = 1700000000000;
const fixed = () => .5;
const random = (n=42) => () => (n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32;
const restore = s => G.restore(JSON.stringify(s));
function run(speed=3, zone=0, tier=0) {
  const s = G.fresh(start,fixed);
  G.chooseRole(s,'male');
  s.lv = Math.max(53,G.zones[zone].lv);
  s.auto = false;
  s.clears.fill(1);
  s.kills = 1;
  s.paths.depths.fill(3);
  s.paths.omen = 0;
  s.paths.build[2] = 2;
  G.setSpeed(s,speed);
  assert.equal(G.start(s,zone,tier),'');
  return s;
}

test('3x advances combat exactly once per 350 ms without accelerating the estate or practice', () => {
  // One hit per foe, ten transitions and a three-tick restart in 青竹林.
  const end = start+24*1050*30;
  const one = run(1), three = run(3), away = run(3);
  const a = G.advance(one,end,fixed);
  const b = G.advance(three,end,fixed);
  const c = G.advance(away,end,fixed,{offline:true});
  assert.deepEqual(c,{...a,offline:true});
  assert.deepEqual([a.dungeonSpeed,b.dungeonSpeed,c.dungeonSpeed,away.speed],[1,3,1,3]);
  assert.deepEqual([a.wins,a.kills,a.battleXP,a.battleStones],[30,330,21,90]);
  for (const key of ['wins','kills','battleXP','battleStones']) assert.equal(b[key],3*a[key]);
  for (const key of ['amount','estate','practice','dungeonTime']) assert.equal(b[key],a[key]);
  assert.equal(a.stones-a.battleStones,40);
  assert.equal(b.stones-b.battleStones,40);
  assert.equal(three.clock,one.clock);
  assert.equal(three.paths.iron,one.paths.iron);
});

test('the same combat time gives the same seeded loot, including inventory recycling', () => {
  const a=run(1), b=run(3);
  for(const actor of [a,b])for(let i=0;i<G.BAG;i++)G.keep(actor,G.makeGear(actor,0,i%4,0,()=>.5));
  G.advance(a,start+6*3600000,random());
  G.advance(b,start+2*3600000,random());
  assert.ok(a.run.reward.recycled>0);
  for(const key of ['run','lootCarry','bag','vault','pills','clears']) assert.deepEqual(b[key],a[key]);
  assert.deepEqual(b.paths.cores,a.paths.cores);
});

test('a batched offline replay and 180 ms online ticks agree across all maps and tiers', () => {
  for(const zone of G.zones) for(const tier of G.tiers.keys()){
    const a=run(1,zone.i,tier), b=run(3,zone.i,tier);
    const rng=random(), end=start+71307;
    while(a.clock<end) G.advance(a,Math.min(a.clock+180,end),rng);
    const steps=G.settlement(b,end,random(),{offline:true},13);
    let r=steps.next();
    assert.equal(r.done,false);
    while(!r.done)r=steps.next();
    assert.equal(r.value.dungeonSpeed,1);
    assert.deepEqual(b.run,a.run);
    assert.deepEqual(b.paths,a.paths);
    assert.deepEqual(b.lootCarry,a.lootCarry);
    assert.equal(b.stones,a.stones);
    assert.equal(b.xp,a.xp);
    assert.deepEqual(restore(b).run,b.run);
  }
});

test('switching speed, repeat mode, visibility and reloading keep partial turns', () => {
  let s=run();
  G.advance(s,start+101,fixed);
  G.setSpeed(s,1);
  G.advance(s,start+313,fixed);
  G.setRepeat(s,false);
  G.setRepeat(s,true);
  G.setSpeed(s,3);
  G.advance(s,start+847,fixed,{offline:true});
  assert.deepEqual([s.run.elapsed,s.run.reward.kills],[1049,0]);
  s=restore(s);
  G.advance(s,start+848,fixed);
  assert.deepEqual([s.run.elapsed,s.run.reward.kills],[2,1]);
  assert.equal(G.advance(s,s.clock,fixed,{offline:true}),null);
  assert.equal(s.run.reward.kills,1);
});

test('old saves preserve both kinds of partial turns and fractional loot exactly once', () => {
  for(const [divisor,repeat,ms,expected] of [[60,true,777,777],[60,false,249,747],[30,true,150,450],[10,true,120,360]]){
    const s=run();
    s.repeat=repeat;
    s.run.elapsed=ms;
    s.lootCarry={xp:divisor-1,stones:1,divisor};
    const migrated=restore(s);
    assert.equal(migrated.run.elapsed,expected);
    assert.equal(migrated.lootCarry.xp*divisor,(divisor-1)*migrated.lootCarry.divisor);
    assert.equal(migrated.lootCarry.stones*divisor,migrated.lootCarry.divisor);
    assert.deepEqual(restore(migrated),migrated);
  }
});

test('first kill, each first clear and one-time stones remain guaranteed, including single runs', () => {
  const s=run();
  s.kills=0;
  s.clears[0]=0;
  s.paths.depths[0]=0;
  G.setRepeat(s,false);
  for(let tier=0;tier<4;tier++){
    for(const first of [true,false]){
      if(!s.run)assert.equal(G.start(s,0,tier),'');
      const e=G.advance(s,s.clock+60000,fixed,{offline:true});
      assert.equal(s.run,null);
      assert.equal(e.dungeonSpeed,1);
      assert.equal(e.wins,1);
      const guaranteed=Number(first);
      assert.equal(e.gear,guaranteed*(tier?1:2));
      assert.equal(e.pills,guaranteed);
      assert.equal(s.result.reward.cores,guaranteed);
      assert.equal(s.result.reward.runes,guaranteed*tier);
      assert.equal(e.battleStones,first&&!tier?53:3);
    }
  }
});

test('the 24-hour cap consumes excess absence once, then the selected speed resumes', () => {
  const s=run(), end=start+30*3600000;
  const e=G.advance(s,end,fixed,{offline:true});
  assert.equal(e.practice,86400000);
  assert.equal(e.estate,e.practice);
  assert.equal(e.dungeonTime,e.practice);
  assert.equal(s.clock,end);
  assert.equal(s.paths.minutes,1440);
  assert.equal(e.dungeonSpeed,1);
  const next=G.advance(s,end+60000,fixed);
  assert.equal(next.dungeonSpeed,3);
  assert.equal(next.dungeonTime,60000);
  assert.equal(s.paths.minutes,1441);
});

test('tower challenges still use their own speed, drops and stop condition', () => {
  const s=run();
  G.finish(s,'leave');
  assert.equal(G.startTower(s),'');
  G.advance(s,start+349,fixed,{offline:true});
  assert.equal(s.run.elapsed,1047);
  G.advance(s,start+350,fixed,{offline:true});
  assert.equal(s.run,null);
  assert.equal(s.result.tower,1);
  assert.equal(s.result.reward.stones,G.X.towerReward(1).stones);
  assert.equal(s.kills,1);
});

test('repeat loot uses the same speed divisor and the revised difficulty bonuses', () => {
  const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-12);
  close(3*G.gearRates.normal,.01);
  close(3*G.gearRates.elite,.03);
  close(3*G.pillRates.mob,.005);
  close(3*G.pillRates.boss,.04);
  close(3*G.X.materialRate,.12);
  for(const [i,rate] of [.32,.32,.30,.30,.28,.28,.27,.27,.25,.23].entries()){
    close(3*G.zones[i].bossMaterials,rate);
  }
  for(const [tier,bonus] of [1,2,3,4].entries()){
    close(3*G.bossGearRate(tier),[.06,.08,.09,.10][tier]);
    close(3*G.tiers[tier].drop/G.dropOdds.mob,bonus/100000);
    close(3*G.tiers[tier].drop/G.dropOdds.boss,bonus/10000);
  }
});
