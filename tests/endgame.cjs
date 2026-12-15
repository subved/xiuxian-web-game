'use strict';
// A high-investment reference build, distinct from the random on-level equipment.
// Spell and gear choices are fixed. No resources or saves are written to the game.
const {G,rng,fight}=require('./progression.cjs');
const assert=require('node:assert/strict');
function endgame(i,companion=6,artifact=2,style=1){
  const r=rng(231*i+6172),s=G.fresh(0,r),x=s.paths;
  G.chooseRole(s,'female','临渊');G.join(s,0);
  s.fate={root:3,grade:3,apt:G.schools.map(()=>95)};
  s.repeat=false;s.lv=80;s.xp=0;s.clears.fill(3);x.depths.fill(2);s.forge.fill(12);
  s.known.fill(5);s.active=[3,2];x.rank[0]=5;
  G.X.act(s,'style',style);x.mastery[style]=10;
  x.artOwned.fill(true);G.X.act(s,'bind',artifact);x.artLv=10;x.spirits[artifact]=true;x.deeds[3]=artifact===3?1000:0;
  x.eggs[companion]=1;G.X.act(s,'hatch',companion,r);
  Object.assign(x.pets[companion],{lv:30,power:96,growth:140,trait:0,evo:true,rare:true});
  assert.equal(G.consume(s,1),'');x.effects[1]=x.effects[2]=600000;
  const weights={atk:3,def:1,hp:1.35,arts:1.3,crit:3,critDmg:1};
  s.divineEquip=[9,6,8,7].map(z=>{
    let best,bestScore=-1;
    for(let j=0;j<40;j++){
      const it=G.legend(s,z,r);it.gem=0;it.mark=2;
      const score=it.mods.reduce((total,[key,value])=>total+(weights[key]||0)*value,0);
      if(score>bestScore){best=it;bestScore=score}
    }
    return best;
  });
  return s;
}
function run(n=1000){
  const results={};
  for(let i=1;i<=n;i++){
    const base=endgame(i);
    for(let tier=0;tier<4;tier++){
      const a=results['tier'+tier]??={wins:0,n:0,stalled:0};
      const r=fight(G.restore(JSON.stringify(base)),9,tier,i);
      a.wins+=r.win;a.stalled+=r.stalled;a.n++;
    }
    for(const [key,list] of [['pet',G.X.pets],['art',G.X.treasures],['style',G.X.styles]]){
      for(let j=0;j<list.length;j++){
        const s=G.restore(JSON.stringify(base)),x=s.paths;
        if(key==='art'){x.artifact=j;x.spirits[j]=true;x.deeds[3]=j===3?1000:0}
        if(key==='style'){x.style=j;x.mastery[j]=10}
        if(key==='pet'){
          const p=x.pets[6];x.pets[6]=null;x.pets[j]={...p,id:j};x.companion=j;
        }
        const a=results[key+j]??={wins:0,n:0,stalled:0};
        const r=fight(s,9,3,i);
        a.wins+=r.win;a.stalled+=r.stalled;a.n++;
      }
    }
  }
  return results;
}
module.exports={endgame,run};
if(require.main===module){
  const rows=run(Number(process.argv[2]||1000));
  if(process.argv[3]==='json')console.log(JSON.stringify(rows));
  else console.table(rows);
}
