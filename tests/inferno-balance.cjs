'use strict';
// Run the same script on two revisions. E.g. node tests/inferno-balance.cjs 100 10 all 0 json
// The fourth argument skips that many loadouts for an independent validation set.
const assert=require('node:assert/strict');
const {G,loadout,rng}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const tier=3,finalZone=9;
const arts={
  凝冰控场:[9,10,11],长途续航:[3,9,5],破甲速攻:[15,16,24],烈火斩杀:[14,13,16],
  护体渡劫:[22,20,18],三控组合:[4,21,10],混合回复:[3,2,9]
};
const profiles=['local','base','dragon','elite','hunt'];
const weights={atk:3,def:1,hp:1.35,arts:1.3,crit:3,critDmg:1};
function relics(s,z,i,count,forge,attune){
  const rand=rng(3124*i+10);
  return G.slots.map((_,slot)=>{
    let best,score=-1;
    for(let j=0;j<count;j++){
      const item=G.makeRelic(s,z,slot,rand);
      const value=item.mods.reduce((v,[k,x])=>v+(weights[k]||0)*x,0);
      if(value>score){score=value;best=item}
    }
    best.forge=forge;best.mark=2;
    if(attune)best.attune=0;
    return best;
  });
}
// At the unlock level: rotate all five schools, learned arts and development caps by level.
function local(z,i){
  const school=(i-1)%G.schools.length;
  const s=loadout(z,school,Math.ceil(i/G.schools.length),tier,'all');
  const x=s.paths,cap=G.Road.limit(s.lv);
  s.equip=relics(s,z,i,1,cap.forge,false);
  x.artLv=cap.art;x.mastery[x.style]=cap.style;x.pets[x.companion].lv=cap.pet;
  x.spirits[x.artifact]=cap.art>=5;x.rank[school]=5;
  s.active=G.schoolArts[school].slice(0,3).filter(sp=>sp.lv<=s.lv).map(sp=>sp.id);
  for(const id of s.active)s.known[id]=5;
  return G.restore(JSON.stringify(s));
}
// At the cap: same attack-focused setup as endgame.cjs. Swap only the pet for dragon.
// Base = one roll / slot, elite = best of 40 / slot, hunt = the four boss relics.
function veteran(profile,skills,i){
  const s=endgame(i,profile==='dragon'?7:6);
  if(profile!=='hunt')s.equip=relics(s,finalZone,i,profile==='elite'?40:1,12,true);
  s.fate.apt[3]=96;s.fate.apt[4]=95;
  s.paths.rank.fill(5);s.active=skills.slice();
  return G.restore(JSON.stringify(s));
}
function fight(template,z,seed){
  const s=structuredClone(template);
  s.auto=false;s.repeat=true;s.speed=3;s.kills=790+seed;s.created=1231337;
  s.paths.depths[z]=tier; // farmed, no first-clear rewards
  const loot=rng(2026820+seed*313);
  assert.equal(G.start(s,z,tier),'');
  const b=s.run,max=b.hp;
  let ticks=0,turns=0,min=1,revived=false,hit=false,broken=false;
  while(!G.pendingResult(b)){
    ticks++;
    assert.ok(s.run&&ticks<20000,`stalled z=${z} seed=${seed}`);
    if(!b.between&&G.isBoss(b))turns++;
    const event=G.beat(s,loot,null); // fixed loot stream, native seeded combat stream
    if(!event)continue;
    min=Math.min(min,b.hp/max);
    if(event.revived)revived=true;
    if(event.inferno?.fx==='hit')hit=true;
    if(event.inferno?.fx==='break')broken=true;
  }
  const win=Number(G.pendingResult(b)==='win');
  return {win,ticks:ticks+b.between,reach:Number(turns>0),hit:+hit,broken:+broken,
    turns:win*turns,min:win*min,revived:win*revived,mobs:b.reward.kills-win};
}
function sample(profile,z,style,sets,runs,skip=0){
  const total={};
  for(let i=skip+1;i<=skip+sets;i++){
    const s=profile==='local'?local(z,i):veteran(profile,arts[style],i);
    for(let j=1;j<=runs;j++){
      const row=fight(s,z,(i-1)*runs+j);
      for(const [key,n] of Object.entries(row))total[key]=(total[key]||0)+n;
    }
  }
  const {win,ticks,reach,hit,broken,turns,min,revived,mobs}=total;
  const n=sets*runs,hours=ticks*G.turnMs/3/3600000;
  const drops=(mobs/G.dropOdds.mob+win/G.dropOdds.boss)*G.tiers[tier].drop;
  const ratio=(a,b,scale=100,d=1)=>b?+(a*scale/b).toFixed(d):null;
  // Min hp, turns and revival use wins only. hit/broken measure the share
  // of boss fights displaying that outcome at least once, not damage dealt.
  // Per-hour estimates assume a constant loadout and include travel, losses and retry delay.
  return {zone:G.zones[z].name,profile,style,n,win:ratio(win,n),reach:ratio(reach,n),
    hit:ratio(hit,reach),broken:ratio(broken,reach),turns:ratio(turns,win,1),
    minHp:ratio(min,win),revived:ratio(revived,win),clearsPerHour:ratio(win,hours,1),
    coresPerHour:ratio(win*G.zones[z].bossMaterials,hours,1,2),relicsPerDay:ratio(drops,hours,24,2)};
}
function run(sets=100,runs=10,group='all',skip=0){
  assert.ok([sets,runs,skip].every(Number.isSafeInteger)&&sets>0&&runs>0&&skip>=0);
  const rows=[];
  for(const profile of group==='all'?profiles:group.split(',')){
    assert.ok(profiles.includes(profile),'unknown profile '+profile);
    if(profile==='local'){
      for(const z of G.zones)rows.push(sample(profile,z.i,'五宗',sets,runs,skip));
    }else{
      for(const style of Object.keys(arts))rows.push(sample(profile,finalZone,style,sets,runs,skip));
    }
  }
  return rows;
}
module.exports={run,sample,fight,local,veteran,arts};
if(require.main===module){
  const [sets='100',runs='10',group='all',skip='0',format]=process.argv.slice(2);
  const rows=run(Number(sets),Number(runs),group,Number(skip));
  if(format==='json')console.log(JSON.stringify(rows));
  else console.table(rows);
}
