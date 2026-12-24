'use strict';
// node tests/star-sim.cjs 120 [--json]
// Two consecutive Beijing weeks, one paid-out run per day. Identical seeds,
// hero gear and parties in the all-focus control and the adjusted-plan run.
// Does not read an account, carry over a player's save, or fabricate rewards.
const assert=require('node:assert/strict');
const {G,rng,loadout}=require('./progression.cjs'),B=G.Bonds;
const teams=[[0,2,5,7],[2,4,6,1],[1,7,8,3],[6,3,5,2],[8,7,0,3],[3,2,0,6],[5,9,4,7],[7,6,0,4]];
const monday=20003;
const tiers=['基础','混搭','高配'];
function build(realm,size,tier,seed,budget={}){
  const offset=Math.floor((seed-1)/teams.length)%3;
  const lv=9*realm+[1,3,6][tier]+offset;
  const z=G.zones.findLastIndex(zone=>zone.lv<=lv),school=(seed-1)%5;
  const s=loadout(z,school,seed,1,tier===2?'farmed':'all');
  s.lv=lv;s.sect=school;s.equip.fill(null);
  for(const id of teams[(seed-1)%teams.length].slice(0,size-1)){
    if(!s.bonds?.people[id])B.meet(s,id);
    Object.assign(s.bonds.people[id],{chapter:3,points:[220,450,830][tier],lv:lv-[4,2,0][tier],
      gear:[1,2,5][tier],skill:[1,3,5][tier]});
    assert.ok(B.join(s,id));
  }
  const x=s.paths,cap=G.Road.limit(lv),forge=cap.forge-2+tier;
  x.pets[x.companion].lv=Math.max(5,cap.pet-4+2*tier);
  x.artLv=Math.max(1,cap.art-2+tier);x.spirits[x.artifact]=x.artLv>=5;
  x.mastery[x.style]=Math.max(1,cap.style-2+tier);
  x.rank[school]=[0,2,5][tier];
  for(const sp of G.schoolArts[school].slice(0,tier===0?2:3)){
    if(G.studyLock(s,sp))continue;
    while(s.known[sp.id]<[1,3,5][tier])assert.equal(G.learn(s,sp.id),'');
  }
  // No drops are cherry-picked. Pay actual crafting and upgrade prices out
  // of a fixture wallet, allowing forge failures and in-game pity to fire.
  const loot=rng(2791+seed*317),upgrade=rng(9871+seed*73);
  const available=G.X.bossGear.map((_,i)=>i).filter(i=>{
    const r=G.X.bossRecipe(s,i);
    return r.lv<=lv&&r.zone.lv<=lv;
  });
  // Mix includes at most two different boss slots. The high tier uses the
  // latest unlocked recipe in each slot; fill missing slots with basics.
  const bossFor=[];
  if(tier){
    const order=available.slice().reverse();
    if(tier===1)order.push(...order.splice(0,(seed-1)%order.length));
    for(const id of order){
      bossFor[G.X.bossGear[id].slot]??=id;
      if(tier===1&&Object.keys(bossFor).length===2)break;
    }
  }
  Object.assign(budget,{lv,forge,ore:0,cores:0});
  const wallet=1e7,iron=1e6,runes=1000;
  s.stones=wallet;x.iron=iron;x.runes=runes;
  for(let slot=0;slot<4;slot++){
    const id=bossFor[slot];
    if(id===undefined)G.keep(s,G.makeRelic(s,z,slot,loot));
    else{
      const g=G.X.bossGear[id];
      budget.ore+=g.need;budget.cores+=g.cores;
      s.bonds.ores[id]=g.need;x.cores[g.zone]=g.cores;
      assert.match(G.X.act(s,'huntForge',id,loot),/^铸成/);
      assert.equal(s.bonds.ores[id]+x.cores[g.zone],0);
    }
    assert.equal(G.equip(s,s.vault.at(-1).id),'');
    const item=s.equip[slot];
    assert.ok(G.divine(item)&&item.locked&&item.slot===slot);
    while(item.forge<forge)assert.match(G.forgeItem(s,item.id,upgrade),/^$|^强化失败/);
    if(tier===2){
      // High tier assumes the corresponding dungeon has been cleared.
      x.depths[item.zone]=2;
      for(let n=0;n<2;n++)assert.match(G.X.gearAction(s,item,'inscribe'),/^已铭刻/);
      if(G.X.canAttune(s,item))assert.match(G.X.gearAction(s,item,'attune',0),/^已淬炼/);
    }
  }
  Object.assign(budget,{stones:wallet-s.stones,iron:iron-x.iron,runes:runes-x.runes});
  s.stones=0;x.iron=0;x.runes=0;
  return s;
}
function run(s,day,adjust,afterStart,observe){
  s.clock=day*B.day;
  B.tick(s,0);
  const {id}=B.huntInfo(s);
  const plan=adjust?[0,5,2,0,1,2,0][id]:0;
  // Assign one specialist. Other allies keep attacking the body.
  const party=s.bonds.party;
  const preferred=plan===2?[1,2,4]:[0,3,7,6];
  const chosen=preferred.map(role=>party.find(i=>B.roster[i].role===role)).find(i=>i!==undefined)??party[0];
  for(const i of party)assert.ok(B.plan(s,i,i===chosen?plan:0));
  assert.ok(B.begin(G,s,4,id));
  const m=s.bonds.raid;
  afterStart?.(m);
  while(B.turn(G,s,false,observe?.capture))observe?.round?.(m);
  assert.ok(m.status&&m.huntPrize&&B.validHuntFight(m));
  assert.equal(m.teamDamage,m.max-m.hp);
  s.bonds.raid=null;
  return m;
}
function add(rows,key,m,sweep=false){
  const r=rows[key]??={n:0,fallen:0,wipe:0,finale:0,win:0,sweep:0,early:0,first:0,quarter:0,half:0,broken:0,opportunities:0,damage:0,rounds:0,weekly:0,medals:0,shards:0,stones:0};
  r.n++;r.sweep+=+sweep;r.early+=+(m.status===1&&m.turn<3);r.first+=+(m.status===1&&m.turn<=3);r.win+=+(m.status===1);r.quarter+=+(m.teamDamage*4>=m.max);r.half+=+(m.teamDamage*2>=m.max);
  r.broken+=m.hunt.breaks;r.opportunities+=Math.min(m.cap/3-1,Math.floor(m.turn/3));
  r.wipe+=+m.team.every(u=>!u.hp);
  r.fallen+=+(!!m.phoenix||m.team.some(u=>u.revived||!u.hp));
  r.finale+=+(m.turn===m.cap);
  r.damage+=m.teamDamage/m.max;r.rounds+=m.turn;r.weekly+=+m.huntPrize.weekly;
  for(const k of ['stones','medals','shards'])r[k]+=m.huntPrize[k];
}
function summary(rows,weekly=true){
  const round=n=>Math.round(n*100)/100;
  return Object.fromEntries(Object.entries(rows).map(([key,r])=>{
    const percent=n=>round(100*n/r.n);
    return [key,{场次:r.n,胜率:percent(r.win),前三轮击杀:percent(r.first),第三轮前击杀:percent(r.early),'≥25%':percent(r.quarter),'≥50%':percent(r.half),
      有阵亡:percent(r.fallen),团灭率:percent(r.wipe),打到末轮:percent(r.finale),
      破招率:round(100*r.broken/(r.opportunities||1)),平均本体伤害:percent(r.damage),平均轮数:round(r.rounds/r.n),
      ...(weekly&&{七日全胜率:percent(7*r.sweep),周奖达成率:percent(7*r.weekly),周均灵石:round(7*r.stones/r.n),
      周均勋章:round(7*(r.medals+r.weekly*B.huntWeekly.medals)/r.n),
      周均残页:round(7*(r.shards+r.weekly*B.huntWeekly.shards)/r.n)})}];
  }));
}
function simulate(seeds){
  assert.ok(Number.isSafeInteger(seeds)&&seeds>0);
  const groups={},realms={},stars={},weeks={},gear={},coverage=new Set();
  assert.equal((monday+3)%7,0);
  for(let realm=1;realm<=8;realm++)for(const tier of [0,1,2])for(const size of [2,5]){
    const profile=tiers[tier]+size+'人';
    for(let seed=1;seed<=seeds;seed++){
      const budget={},base=build(realm,size,tier,seed,budget);
      if(size===2){
        const p=G.stats(base),key=G.rank(realm*9).slice(0,2)+tiers[tier];
        for(const g of base.equip)coverage.add(G.itemName(g));
        const row=gear[key]??={};
        for(const [k,v] of Object.entries({...budget,hp:p.hp,atk:p.atk,def:p.def,power:p.power}))
          row[k]=(row[k]??0)+v/seeds;
      }
      for(const adjust of [false,true]){
        const s=structuredClone(base),mode=adjust?'按机制':'全员集火';
        let wins=0;
        for(let day=monday;day<monday+14;day++){
          const m=run(s,day,adjust);
          assert.equal(m.hunt.realm,realm);
          if((day-monday)%7===0)wins=0;
          if(m.status===1)wins++;
          add(groups,mode+profile,m,wins===7);
          if(adjust){
            add(realms,G.rank(realm*9).slice(0,2)+profile,m,wins===7);
            add(stars,B.stars[m.target].name,m);
            add(weeks,B.huntVariant(m.when,m.target)?'变招周':'常规周',m,wins===7);
          }
        }
      }
    }
  }
  for(const row of Object.values(gear))for(const key in row)row[key]=Math.round(row[key]);
  return {seeds,coverage:Array.from(coverage),gear,groups:summary(groups),realms:summary(realms),stars:summary(stars,false),weeks:summary(weeks)};
}
module.exports={build,run,simulate};
if(require.main===module){
  const out=simulate(Number(process.argv[2]||120));
  if(process.argv.includes('--json'))console.log(JSON.stringify(out));
  else for(const k of ['coverage','gear','groups','realms','stars','weeks'])console.table(out[k]);
}
