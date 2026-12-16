'use strict';
// Matched runs. Keep gear, spirit, follower and random numbers identical for each school.
const assert=require('node:assert/strict');
const {G,rng,loadout,fight}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const pct=(wins,n)=>+(wins*100/n).toFixed(1);
const schoolNames=G.schools.map(x=>x.name);
function first(school,i){
  const random=rng(146443+i),s=G.fresh(0,random);
  G.chooseRole(s,'female','初夏');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
  G.start(s,0);
  for(let t=1;t<=172&&!s.clears[0];t++){
    G.advance(s,t*350,random);
    if(t%86===0||G.pendingResult(s.run)==='loss')G.equipAll(s);
  }
  return Number(s.clears[0]>0);
}
function sample(n){
  const rows=[];
  for(const [z,tier,profile] of [[0,0,'start'],[3,0,'all'],[5,1,'farmed']]){
    const wins=schoolNames.map(()=>0);
    for(let i=1;i<=n;i++)for(const school of G.schools.keys()){
      if(!z){wins[school]+=first(school,i);continue}
      const s=loadout(z,school,i,tier,profile);
      s.fate.apt.fill(85);
      const cap=G.Road.limit(s.lv),x=s.paths;
      for(const g of s.equip)g.forge=cap.forge;x.artLv=cap.art;x.pets[x.companion].lv=cap.pet;
      x.mastery[x.style]=cap.style;
      const result=fight(s,z,tier,i);assert.ok(!result.stalled);
      wins[school]+=result.win;
    }
    rows.push({秘境:G.zones[z].name,难度:G.tiers[tier].name,每宗场次:n,
      ...Object.fromEntries(schoolNames.map((k,j)=>[k,pct(wins[j],n)]))});
  }
  return rows;
}
// Enumerate both orders: the first equipped art has priority when both are ready.
function pairs(n,z=9){
  const late=z===9,tier=late?3:1;
  const rows=G.schools.map((_,school)=>{
    const picks=[],arts=G.schoolArts[school].filter(sp=>late||G.zones[z].lv>=sp.lv);
    for(const a of arts)for(const b of arts){
      if(a!==b)picks.push({school:schoolNames[school],ids:[a.id,b.id],pair:a.name+' + '+b.name,wins:0});
    }
    return picks;
  });
  for(let i=1;i<=n;i++){
    const base=late?endgame(i):loadout(z,0,i,tier,'farmed');
    if(!late){
      base.fate.apt.fill(85);base.known.fill(5);
      const cap=G.Road.limit(base.lv),x=base.paths;
      for(const g of base.equip)g.forge=cap.forge;x.artLv=cap.art;x.pets[x.companion].lv=cap.pet;x.mastery[x.style]=cap.style;
    }
    for(const j of G.schools.keys())for(const item of rows[j]){
      const s=structuredClone(base);s.sect=j;s.paths.rank[j]=late?5:2;s.active=item.ids;
      const result=fight(s,z,tier,i);assert.ok(!result.stalled);item.wins+=result.win;
    }
  }
  return rows.map(list=>list.map(({school,pair,wins})=>({school,pair,n,rate:pct(wins,n)})).sort((a,b)=>b.rate-a.rate));
}
// Hold membership constant when comparing mixed-element equipped arts.
function mixed(n){
  const rows=[[17,23],[24,17],[17,1],[12,22],[0,9],[9,0]].map(ids=>({ids,wins:0}));
  for(let i=1;i<=n;i++){
    const base=endgame(i);
    for(const row of rows){
      const s=structuredClone(base);s.active=row.ids;
      const r=fight(s,9,3,i);assert.ok(!r.stalled);row.wins+=r.win;
    }
  }
  return rows.map(({ids,wins})=>({pair:ids.map(id=>G.spells[id].name).join(' + '),
    link:G.resonance(ids).name,n,rate:pct(wins,n)}));
}
module.exports={sample,pairs,mixed};
if(require.main===module){
  const n=Number(process.argv[2])||200;
  if(process.argv.includes('mixed'))console.table(mixed(n));
  else if(!process.argv.includes('pairs'))console.table(sample(n));
  if(!process.argv.includes('sample')&&!process.argv.includes('mixed')){
    const results=pairs(n,process.argv.includes('mid')?5:9);console.table(results.flatMap(list=>list.slice(0,3)));
    if(process.argv.includes('all'))console.table(results.flat());
  }
}
