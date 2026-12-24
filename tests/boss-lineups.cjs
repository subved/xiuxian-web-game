'use strict';
// Offline counterfactual: when a party loses after the half strike, can ONE different, equally
// trained ally on the same day prevent it? Keep the other positions, gear,
// hero, summons, skill order and per-slot tactics unchanged. No retry loot.
const assert=require('node:assert/strict');
if(process.env.BOSS_ENGINE){
  const alt=require.resolve(require('node:path').resolve(process.env.BOSS_ENGINE));
  require(alt);require.cache[require.resolve('../bonds.js')]=require.cache[alt];
}
const {G}=require('./progression.cjs'),B=G.Bonds;
const {choose}=require('./star-vault.cjs'),{build}=require('./star-sim.cjs');
function arrange(base,ids,tier){
 const s=structuredClone(base);
 for(const i of s.bonds.party.slice())assert.ok(B.join(s,i));
 for(const i of ids){
  if(!s.bonds.people[i])assert.ok(B.meet(s,i));
  Object.assign(s.bonds.people[i],{chapter:3,points:tier===1?450:830,lv:s.lv-(tier===1?2:0),gear:tier===1?2:5,skill:tier===1?3:5});
  assert.ok(B.join(s,i));
 }
 return s;
}
function fight(s,kind,id,day,plans,verify=false){
 if(kind){s.clock=day*B.day;B.tick(s,0)}
 const party=s.bonds.party;
 const plan=kind?[0,5,2,0,1,2,0][id]:0,preferred=plan===2?[1,2,4]:[0,3,7,6];
 const chosen=preferred.map(role=>party.find(i=>B.roster[i].role===role)).find(i=>i!==undefined)??party[0];
 for(const [j,i] of party.entries())assert.ok(B.plan(s,i,plans?plans[j]:i===chosen?plan:0));
 assert.ok(B.begin(G,s,kind,id,0,!kind));
 const m=s.bonds.raid;
 while(B.turn(G,s))if(verify)assert.ok(B.validate(s),JSON.stringify({id,t:m.turn,half:m.legend?.half,status:m.status,day}));
 return m;
}
const summary=m=>[m.status,m.turn,m.legend?.half,Math.round(m.teamDamage/m.max*1000)/10];
function study(count=120,tier=2,size=5,offset=0){
 const rows={},examples={},featured=[17,24,3,11,5];
 function add(k,r){
   const a=rows[k]??={};
   for(const [n,x] of Object.entries(r))a[n]=(a[n]||0)+x;
 }
 for(let realm=1;realm<=8;realm++)for(let seed=1+offset;seed<=count+offset;seed++){
  const source=choose(build(realm,size,tier,seed),seed,12,tier),original=source.bonds.party;
  for(let j=process.argv.includes('--stars')?0:-1;j<(process.argv.includes('--world')?0:14);j++){
   const kind=j===-1?0:4,day=20003+j,id=kind?B.huntId(day):B.worldIds[realm-1],key=(kind?'H':'W')+id;
   const base=fight(structuredClone(source),kind,id,day,null,seed%10===1);
   const r={n:1,won:+(base.status===1),lostAfterHalf:0,possible:0,survived:0,bypassed:0,attempts:0};
   if(base.status===2&&base.legend?.half){
    r.lostAfterHalf=1;
    const plans=base.team.slice(1).map(u=>u.plan);
    for(let who=0;who<10&&!r.survived;who++)if(!original.includes(who)){
     for(const [slot,old] of original.entries()){
      const ids=original.slice();ids[slot]=who;
      const m=fight(arrange(source,ids,tier),kind,id,day,plans);
      r.attempts++;
      if(m.status===1){
       r.possible=1;
       if(m.legend?.half){
        r.survived=1;
        if(featured.includes(seed)&&(!kind||[3,4,5].includes(realm))){
         const f=examples[key]??=[];
         if(f.length<36)f.push({seed,realm,id,kind,day,old,who,slot,party:original,plans,base:summary(base),swap:summary(m)});
        }
        break;
       }
      }
     }
    }
    if(!r.survived&&r.possible)r.bypassed=1;
    // Try two replacements only on unresolved formations. This does not
    // change the one-replacement result. Neither test grants a reward.
    if(!r.possible&&process.argv.includes('--pair')){
      const pool=B.roster.slice(0,10).map((_,i)=>i).filter(i=>!original.includes(i));
      r.pairAttempts=0;r.twoWins=0;r.twoSurvived=0;
      // A separate remedy for the same starting formation. First change
      // one order, then (only if needed) also change one companion.
      r.tacticWins=0;r.hybridWins=0;r.planAttempts=0;
      tactics: for(let fixed=-1;fixed<original.length;fixed++)for(const who of fixed<0?[-1]:pool){
        const p=original.slice();
        if(fixed>=0)p[fixed]=who;
        for(const slot of p.keys())for(let n=1;n<=6;n++){
          const trial=plans.slice();trial[slot]=n;
          const m=fight(arrange(source,p,tier),kind,id,day,trial);
          r.planAttempts++;
          if(m.status===1){r[fixed<0?'tacticWins':'hybridWins']=1;break tactics}
        }
      }
      search: for(let x=0;x<original.length;x++)for(let y=x+1;y<original.length;y++)
       for(const one of pool)for(const two of pool)if(one!==two){
        const ids=original.slice();ids[x]=one;ids[y]=two;
        const m=fight(arrange(source,ids,tier),kind,id,day,plans);
        r.pairAttempts++;
        if(m.status!==1)continue;
        r.twoWins=1;
        if(m.legend?.half){r.twoSurvived=1;break search}
       }
    }
   }
   add(key,r);add(key[0],r);
  }
 }
 return {count,tier,size,offset,rows,examples};
}
module.exports={arrange,fight,study,summary};
if(require.main===module)console.log(JSON.stringify(study(...process.argv.slice(2).filter(x=>!x.startsWith("--")).map(Number))));
