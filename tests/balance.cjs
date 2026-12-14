'use strict';
// Run with node tests/balance.cjs. These simulations do not touch browser saves.
const G=require('../world.js');
function random(a){
  return ()=>{
    a|=0;a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
const percent=(x,n)=>(x/n*100).toFixed(1)+'%';
function sample(z,slots,tier=0){
  let wins=0,casts=0,hp=0;
  for(let school=0;school<G.schools.length;school++)for(let i=1;i<=1000;i++){
    const s=G.fresh(0,random(i+3810));
    G.chooseRole(s,'male','流云');s.lv=G.zones[z].lv;s.xp=0;s.stones=10000;s.repeat=false;
    s.clears=s.clears.map((v,j)=>Number(j<z||(j===z&&tier>0)));
    G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
    if(s.lv>=4)G.learn(s,G.schoolArts[school][1].id);
    const drops=random(i+141224);
    // First unfiltered drop at each distinct slot. No rarity, mod, or score filter.
    for(let k=0;k<slots;){
      const it=G.item(s,z,false,drops);
      if(s.equip[it.slot])continue;
      s.equip[it.slot]=it;k++;
    }
    const error=G.start(s,z,tier);
    if(error)throw Error(error);
    const b=s.run,rng=random(i*317+912343);
    let cast=false;
    while(s.run){
      const boss=G.isBoss(b);
      const event=G.advance(s,s.clock+350,rng);
      if(boss&&event?.counter)cast=true;
    }
    if(s.result.status==='win'){
      wins++;if(cast)casts++;hp+=b.hp/G.stats(s).hp;
    }
  }
  return {秘境:G.zones[z].name,难度:tier?'困难':'普通',件数:slots,通关数:wins,
    通关率:percent(wins,1000*G.schools.length),胜局剩余气血:wins?percent(hp,wins):'—',
    胜局首领施法率:wins?percent(casts,wins):'—'};
}
const rows=[0,1,2,4].map(n=>sample(0,n));
for(const z of [1,2,3])rows.push(sample(z,4));
rows.push(sample(0,4,1));
console.table(rows);
let full=0,power=0;
for(let school=0;school<G.schools.length;school++)for(let i=0;i<500;i++){
  const rng=random(142776+i),s=G.fresh(0,rng);
  G.chooseRole(s,'female');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
  // Equip every 86 ticks (30.1 seconds) and on each defeat. Let auto-repeat restart.
  for(let tick=1;tick<=172;tick++){
    if(!s.run)G.start(s,0);
    const event=G.advance(s,s.clock+350,rng);
    if(tick%86===0||event?.incoming&&G.pendingResult(s.run)==='loss')G.equipAll(s);
  }
  if(s.equip.every(Boolean))full++;
  power+=G.stats(s).power;
}
console.log('青竹林 '+500*G.schools.length+' 次开局，约一分钟穿齐四件占比',percent(full,500*G.schools.length),'平均战力',Math.round(power/(500*G.schools.length)));
