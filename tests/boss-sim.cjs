'use strict';
// node tests/boss-sim.cjs 120 1 5 [--world|--stars] [--pace] [--weeks] [--lobby|--legacy-lobby|--focus] [--offset=N] > data.json
// Use BOSS_ENGINE=/path/to/old/bonds.js in another process for a previous build.
// The simulation uses generated characters, one hunt a day, real settlement,
// no time changes to open extra rewards and no access to browser storage.
const assert=require('node:assert/strict');
const path=require('node:path');
if(process.env.BOSS_ENGINE){
  const modulePath=require.resolve(path.resolve(process.env.BOSS_ENGINE));
  require(modulePath);
  require.cache[require.resolve('../bonds.js')]=require.cache[modulePath];
}
const {G}=require('./progression.cjs'),B=G.Bonds;
const {choose}=require('./star-vault.cjs'),{build,run}=require('./star-sim.cjs');
const pace=process.argv.includes('--pace');
let playback;
if(pace){
  global.window={YunMotion:require('../motion.js').YunMotion};
  require('../alliance.js');playback=window.YunSpectate;
  assert.ok(playback);
  delete global.window;
}
const flags=process.argv.slice(5);
function trial(count=60,tier=1,size=5){
 const adjust=id=>flags.includes('--legacy-lobby')?(size===5?[1,4]:[2,4,5]).includes(id):!flags.includes('--focus');
 const rows={},totalDays=14,world=!flags.includes('--stars'),stars=!flags.includes('--world');
 const offset=Number(flags.find(a=>a.startsWith('--offset='))?.split('=')[1]??0);
 assert.ok(Number.isSafeInteger(offset)&&offset>=0);
 const times={},keys=new Set(),weeks=flags.includes('--weeks')?[{},{}]:undefined;
 function add(group,info,stats=rows){
  const r=stats[group]??={};
  for(const [key,n] of Object.entries(info)){assert.ok(Number.isFinite(n),key);r[key]=(r[key]||0)+n}
 }
 function observe(key){
  let last,changed=0,checks=0,duration=1600,actions=0,mechanic=0;
  const state=playback?.create();
  function setup(m){if(state)state.armed=!!(m.kind===4?B.huntMove(m,m.turn+1):B.preview(m)||B.surgeAt(m))}
  function round(m){
   if(m.legend&&(m.legend.stack||m.legend.phase||m.legend.aux))mechanic=1;
   if(!m.status&&m.kind===4&&B.huntTrial(m.turn,m.cap)){
    const ok=!!m.hunt.exposed;
    if(last!==undefined&&last!==ok)changed++;
    last=ok;checks++;
   }
   if(!m.status&&pace)duration+=playback.gap(!!(m.kind===4?B.huntMove(m,m.turn+1):B.preview(m)||B.surgeAt(m)),state);
  }
  const capture=pace?e=>{
   assert.ok(e.steps.length);
   for(const step of e.steps){
    const ms=playback.duration(step,key[0]==='H'?4:0,state);
    assert.ok(ms>0&&ms<6000,'animation duration');
    actions++;duration+=ms;
   }
  }:undefined;
  function info(m){
    const o=m.oath,escape=o?.phase===3;
    if(escape){
      assert.equal(m.status,2);assert.equal(m.turn,o.start+2);
      assert.ok(m.hp>0&&m.team.some(u=>u.hp));
    }
    const result={n:1,trigger:+!!(m.legend?.half||o?.start),broke:+(o?.phase===2&&!o.race),raced:+!!o?.race,
      escape:+escape,at95:+(escape&&m.hp*20<=m.max),escapeHp:escape?m.hp/m.max:0,
      risk:+(o?.phase===1),w:+(m.status===1),turn:m.turn,t30:+(m.turn===m.cap),dead:+(!!m.phoenix||m.team.some(u=>!u.hp||u.revived)),
      wipe:+m.team.every(u=>!u.hp),half:+(m.teamDamage*2>=m.max),damage:Math.min(1,m.teamDamage/m.max),checks,
      stable:+(checks>=3&&!changed),enough:+(checks>=3),changed,breaks:m.hunt?.breaks??0,opportunities:m.hunt?Math.min(9,Math.floor(m.turn/3)):0,mechanic};
    if(pace){(times[key]??=[]).push(duration);Object.assign(result,{duration,actions})}
    if(m.kind===4){
      const q=m.huntPrize;
      Object.assign(result,{weekly:+q.weekly,medals:q.medals+(q.weekly?B.huntWeekly.medals:0),shards:q.shards+(q.weekly?B.huntWeekly.shards:0),stones:q.stones});
      assert.equal(q.box,!!result.half);
    }else{
      // Exclude one-time first-clear payments for repeatable world income.
      const q=B.raidLoot(m,false);
      Object.assign(result,{ore:q.ore,medals:q.medals,shards:q.shards,stones:q.stones,iron:q.iron});
    }
    if(m.legend)keys.add(m.legend.kind);
    add(key,result);add(key[0],result);
    if(weeks&&m.kind===4){
      const part=weeks[Number(m.when>=20010)];
      add(key,result,part);add('H',result,part);
    }
  }
  return {setup,round,capture,info}
 }
 for(let realm=1;realm<=8;realm++)for(let seed=1+offset;seed<=count+offset;seed++){
  const s=choose(build(realm,size,tier,seed),seed,12,tier);
  if(world){
   const hero=structuredClone(s),id=B.worldIds[realm-1];
   if(flags.includes('--lobby'))assert.ok(B.setBossPlan(hero,0,true));
   else if(flags.includes('--legacy-lobby')){
    const party=hero.bonds.party;
    const tactic=id===0&&size===5?1:id===8?3:id===4?5:0;
    const preference=tactic===3?[1,2,4]:[0,3,7,6];
    const specialist=preference.map(role=>party.find(i=>B.roster[i].role===role)).find(i=>i!==undefined)??party[0];
    for(const i of party)assert.ok(B.plan(hero,i,i===specialist||tactic===1?tactic:0));
   }
   const obs=observe('W'+id);
   assert.ok(B.begin(G,hero,0,id,0,true));
   const m=hero.bonds.raid;obs.setup(m);
   while(B.turn(G,hero,false,obs.capture))obs.round(m);
   assert.ok(m.status&&m.turn<=30);obs.info(m);
  }
  if(stars){
   if(flags.includes('--lobby'))assert.ok(B.setBossPlan(s,4,true));
   const a=s.bonds.medals,b=s.bonds.shards,c=s.stones;
   let medals=0,shards=0,stones=0;
   for(let d=20003;d<20003+totalDays;d++){
    const obs=observe('H'+B.huntId(d)),m=run(s,d,!flags.includes('--lobby')&&adjust(B.huntId(d)),obs.setup,obs),q=m.huntPrize;
    obs.info(m);
    medals+=q.medals+(q.weekly?B.huntWeekly.medals:0);
    shards+=q.shards+(q.weekly?B.huntWeekly.shards:0);stones+=q.stones;
   }
   assert.equal(s.bonds.medals-a,medals);assert.equal(s.bonds.shards-b,shards);assert.equal(s.stones-c,stones);
   add('claims',{n:1,ready:+G.starReady(s)});
  }
 }
 return {seeds:count,offset,tier,size,rows,times,weeks,kinds:[...keys].sort((a,b)=>a-b)};
}
module.exports={trial};
if(require.main===module)console.log(JSON.stringify(trial(...process.argv.slice(2,5).map(Number))));
