'use strict';
// Run against an untouched checkout and the candidate with identical seeds.
// node tests/world-break-balance.cjs 80 [--focus] [--json] [--root=../old]
// node tests/world-break-balance.cjs 2 --verify=../old (optional save check)
// Temporary characters only. The 2-person parties are low and
// mid growth; 5-person parties use the mid and high star-vault benchmarks.
const assert=require('node:assert/strict');
const path=require('node:path');
const args=process.argv.slice(2);
const source=path.resolve(args.find(s=>s.startsWith('--root='))?.slice(7)||path.join(__dirname,'..'),'tests');
const {G}=require(path.join(source,'progression.cjs')),B=G.Bonds;
const {choose}=require(path.join(source,'star-vault.cjs'));
const {build}=require(path.join(source,'star-sim.cjs'));
const breakTurns=m=>m.legend?.omens?.version===135?[6,11,15,20,24,28]:[6,15,24];
function drill(id,s,auto){
  assert.ok(B.setBossPlan(s,0,auto));
  if(!auto)for(const i of s.bonds.party)assert.ok(B.plan(s,i,0));
  const count=B.worldRemaining(s);
  assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;
  while(B.turn(G,s)){}
  assert.ok(m.status&&m.turn<=30);
  assert.equal(B.worldRemaining(s),count);
  const q=B.raidLoot(m,false);
  const events={checks:0,broken:0,first:0,second:0,seal:0,combo:0,failed:0,hits:0,lost:0};
  const full=m.team.reduce((sum,u)=>sum+u.max,0);
  for(const event of m.legend?.omens?.records??[]){
    assert.equal(event.broken,event.via!==0);
    assert.ok(Number.isSafeInteger(event.lost)&&event.lost>=0);
    assert.ok(event.round<=m.turn&&event.round===breakTurns(m)[events.checks]);
    events.checks++;events.broken+=+event.broken;
    events[['failed','first','second','seal','combo'][event.via]]++;
    if(!event.broken){
      events.hits+=+(event.lost>0);
      events.lost+=event.lost/full;
    }
  }
  return {n:1,w:+(m.status===1),half:+(m.teamDamage*2>=m.max),turn:m.turn,
    wipe:+m.team.every(u=>!u.hp),ore:q.ore,...events};
}
const parties=[[2,0],[2,1],[5,1],[5,2]];
function sample(n,auto){
  assert.ok(Number.isSafeInteger(n)&&n>0);
  const rows=[];
  for(const [size,tier] of parties){
    const total={};
    const group=size+'人'+['入门','混搭','高配'][tier];
    for(const [r,id] of B.worldIds.entries()){
      const row={};
      for(let seed=1;seed<=n;seed++){
        const s=choose(build(r+1,size,tier,seed),seed,tier?12:1,tier);
        const stats=drill(id,s,auto);
        for(const [k,v] of Object.entries(stats)){
          assert.ok(Number.isFinite(v),k);
          row[k]=(row[k]??0)+v;total[k]=(total[k]??0)+v;
        }
      }
      rows.push({group,boss:B.bosses[id][0],...row});
    }
    rows.push({group,boss:'合计',...total});
  }
  return rows;
}
// An optional second pass through in-progress saves, from the same seeded
// characters as above. The original runs silently. The resumed copy captures
// animation frames, including a reload in the middle of each observation.
function verify(n,auto,legacyRoot){
  const old=require(path.resolve(legacyRoot,'world.js'));
  const json=x=>JSON.parse(JSON.stringify(x));
  function result(s){
    const b=s.bonds;
    return json({fight:b.raid,stones:s.stones,iron:s.paths.iron,shards:b.shards,medals:b.medals,
      ores:b.ores,worldUsed:b.worldUsed,worldDay:b.worldDay,worldWins:b.worldWins,
      favor:b.party.map(i=>b.people[i].points)});
  }
  function battle(s){
    const {turn,status,teamDamage,hp,team,legend}=s.bonds.raid;
    return json({turn,status,teamDamage,hp,team,legend});
  }
  let pairs=0,loads=0,turns=0;
  function resume(s){
    const copy=G.restore(JSON.stringify(s));
    assert.deepEqual(result(copy),result(s));
    loads++;
    return copy;
  }
  for(const [size,tier] of parties)for(const [r,id] of B.worldIds.entries()){
    for(let seed=1;seed<=n;seed++){
      const base=choose(build(r+1,size,tier,seed),seed,tier?12:1,tier);
      for(const api of [old,G]){
        const other=api.Bonds;
        const start=drill=>{
          const s=structuredClone(base);
          assert.ok(other.setBossPlan(s,0,auto));
          if(!auto)for(const i of s.bonds.party)assert.ok(other.plan(s,i,0));
          const left=other.worldRemaining(s);
          assert.ok(other.begin(api,s,0,id,0,drill));
          assert.equal(other.worldRemaining(s),left-Number(!drill));
          return s;
        };
        const original=start(false),practice=start(true);
        let restored=resume(original);
        while(other.turn(api,original)){
          assert.ok(other.turn(api,practice));
          assert.deepEqual(battle(original),battle(practice));
          const m=original.bonds.raid;
          assert.ok(B.turn(G,restored,false,e=>assert.equal(e.turn,m.turn)));
          assert.deepEqual(result(restored),result(original));
          if(m.status||breakTurns(m).some(t=>t-3<=m.turn&&m.turn<=t))restored=resume(restored);
          turns++;
        }
        assert.ok(original.bonds.raid.status);
        assert.equal(B.turn(G,restored),false);
        assert.deepEqual(result(restored),result(original));
        pairs++;
      }
    }
  }
  return {pairs,loads,turns};
}
if(require.main===module){
  const previous=args.find(s=>s.startsWith('--verify='))?.slice(9);
  const n=Number(args.find(x=>!x.startsWith('-'))??(previous?2:40)),auto=!args.includes('--focus');
  assert.ok(Number.isSafeInteger(n)&&n>0);
  if(previous)return console.log(JSON.stringify(verify(n,auto,previous)));
  const rows=sample(n,auto);
  if(args.includes('--json'))console.log(JSON.stringify(rows));
  else console.table(rows.map(({group,boss,n,w,half,turn,wipe,ore,lost,...rest})=>({
    group,boss,n,w,half,rounds:+(turn/n).toFixed(1),wipe,ore,...rest,
    '未破·平均扣全队气血%':rest.failed?+(lost*100/rest.failed).toFixed(1):null
  })));
}
