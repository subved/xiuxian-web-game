'use strict';
// Run the same fixed gear, hero, difficulty and seed against both revisions.
// node tests/idle.cjs [checkout] [first seed] [last seed]
const assert=require('node:assert/strict');
const path=require('node:path');
const {G,loadout,rng}=require(path.resolve(process.argv[2]||'.','tests/progression.cjs'));
const lo=Number(process.argv[3]||1),hi=Number(process.argv[4]||lo);
function run(z,i){
  const school=(i-1)%G.schools.length;
  const s=loadout(z,school,i,0,'farmed'),x=s.paths;
  s.kills=100;s.clears[z]=3;s.road.time=G.Road.at[s.lv];s.repeat=true;s.auto=false;
  x.omen=0; // No new estate encounter to consume a combat roll.
  const seed=rng(i*317+912343);
  assert.equal(G.start(s,z),'');
  const report=G.advance(s,G.Road.day,seed),b=s.run,r=b.reward;
  assert.ok(b);assert.equal(report.kills,r.kills);assert.equal(report.battleXP,r.xp);
  assert.equal(report.stones,r.stones);assert.equal(x.minutes,480);
  assert.equal(report.gear,r.gear);assert.equal(report.materials[7],r.cores);
  return {z,school,i,zone:G.zones[z].name,hours:(report.dungeonTime??report.delta)/3600000,
    kills:r.kills,wins:b.wins,gear:r.gear,divine:r.divine,pills:r.pills.reduce((a,v)=>a+v,0),
    stones:r.stones,xp:r.xp,cores:r.cores,iron:x.iron-6,merit:x.merit[school]};
}
for(let i=lo;i<=hi;i++)for(const z of G.zones.keys())console.log(JSON.stringify(run(z,i)));
