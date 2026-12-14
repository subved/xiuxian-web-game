'use strict';
// Run the same fixed gear, hero, difficulty and seed against both revisions.
// node tests/idle.cjs [checkout] [first seed] [last seed] [estate level] [hours visible] [selected speed]
const assert=require('node:assert/strict');
const path=require('node:path');
const {G,loadout,rng}=require(path.resolve(process.argv[2]||'.','tests/progression.cjs'));
const lo=Number(process.argv[3]||1),hi=Number(process.argv[4]||lo);
const estate=Number(process.argv[5]||0);
const online=Number(process.argv[6]||0),speed=Number(process.argv[7]||3);
assert.ok(Number.isInteger(online)&&online>=0&&online<=24);
assert.ok([1,3].includes(speed));
assert.ok(Number.isInteger(estate)&&estate>=0&&estate<=10);
function run(z,i){
  const school=(i-1)%G.schools.length;
  const s=loadout(z,school,i,0,'farmed'),x=s.paths;
  s.kills=100;s.clears[z]=3;s.road.time=G.Road.at[s.lv];s.repeat=true;s.auto=false;
  x.omen=0; // No new estate encounter to consume a combat roll.
  if(estate){x.build.fill(estate);x.crop=0;x.autoPill=0}
  const crafted=s.crafted,iron=x.iron;
  const seed=rng(i*317+912343);
  assert.equal(G.start(s,z),'');
  s.speed=speed;
  const reports=[];
  if(online)reports.push(G.advance(s,online*3600000,seed,{offline:false}));
  if(online<24)reports.push(G.advance(s,G.Road.day,seed,{offline:true}));
  const b=s.run,r=b.reward,sum=k=>reports.reduce((n,e)=>n+e[k],0);
  assert.ok(b);assert.equal(sum('kills'),r.kills);assert.equal(sum('battleXP'),r.xp);
  assert.equal(x.minutes,G.ESTATE_CAP/60000);
  assert.equal(sum('stones')-r.stones,estate*10*x.minutes/5);
  assert.equal(sum('gear'),r.gear);assert.equal(reports.reduce((n,e)=>n+e.materials[7],0),r.cores);
  return {z,school,i,zone:G.zones[z].name,hours:sum('dungeonTime')/3600000,online,speed,
    kills:r.kills,wins:b.wins,gear:r.gear,divine:r.divine,pills:r.pills.reduce((a,v)=>a+v,0),
    stones:r.stones,xp:r.xp,cores:r.cores,iron:x.iron-iron,merit:x.merit[school],
    estate,allStones:sum('stones'),allPills:sum('pills')+s.crafted-crafted,crafted:s.crafted-crafted};
}
for(let i=lo;i<=hi;i++)for(const z of G.zones.keys())console.log(JSON.stringify(run(z,i)));
