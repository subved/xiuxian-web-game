'use strict';
// Full progression with normal game actions. Advance the clock instead of
// sleeping. No direct edits to stats, inventory, unlocks or quest flags.
const {G,rng}=require('./progression.cjs');
const assert=require('node:assert/strict');
const {Road:R,X}=G;
function run(school=0,seed=931,rotate=false,allDay=false,foreground=false){
  const random=rng(seed),forgeRoll=rng(seed+4000),minute=60000;
  let s=G.fresh(0,random);
  G.chooseRole(s,'male','云游子');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);G.breathe(s);
  const act=(k,id=0)=>X.act(s,k,id,random);
  const equipArt=id=>{
    if(s.paths.artOwned[id]&&s.paths.artifact!==id)act('bind',id);
  };
  const days=()=>+(s.clock/R.day).toFixed(3);
  const progress=[],badges=[],snapshots=[],claimedAt=Array(5).fill(null),forgeMilestones=[];
  function collect(){
    for(let i=0;i<5;i++)if(X.treasureQuest(s,i).ready){
      assert.equal(claimedAt[i],null);
      act('claimTreasure',i);assert.ok(s.paths.artOwned[i]);
      claimedAt[i]=days();
      act('inquire',2*i+X.questions[i].answer);
      assert.ok(s.paths.relicBook.passed[i]);
    }
    if(!rotate)equipArt(2);
  }
  const power=()=>G.stats({...s,buffs:[0,0,0],paths:{...s.paths,effects:[0,0,0]}}).power;
  let maxAt=null;
  const tick=(ms,offline=false)=>{
    G.advance(s,s.clock+ms,random,{offline});
    if(s.lv===G.MAX&&maxAt===null)maxAt=days();
  };
  function train(){
    const x=s.paths,cap=R.limit(s.lv);
    while(G.claim(s)){}
    collect();
    if(x.artifact>=0)X.devour(s,X.feedable(s).map(g=>g.id));
    G.recycle(s,G.recycleList(s).map(g=>g.id));G.equipAll(s);
    const reserve=s.lv<27?500:s.lv<54?1500:5000;
    const afford=price=>s.stones>=reserve+price;
    for(const {id} of G.schoolArts[school]){
      while(s.known[id]<5&&afford(G.price(s,id))&&!G.learn(s,id)){}
    }
    for(let i=0;i<3;i++)if(s.crafted<3&&s.stones>=G.pills[i].cost&&x.herbs>=(X.basicHerbs||0))G.craft(s,i);
    for(const id of [1,2,0,5,4,3])if(x.build[id]<10&&afford(X.buildCost(x.build[id])))act('build',id);
    if(x.build[0]&&!x.crop)act('sow');
    if(s.clears[1]&&x.build[3]>=2)
      while(s.crafted<12&&x.herbs>=(X.basicHerbs||0)&&afford(G.pills[0].cost))assert.equal(G.craft(s,0),'');
    for(const i of [0,1,2,6])if(x.eggs[i]&&!x.pets[i])act('hatch',i);
    if(x.pets[6]&&x.companion!==6)act('deploy',6);
    const p=x.pets[x.companion];
    if(p){
      while(p.lv<cap.pet&&(X.canFeed?X.canFeed(x,p):x.fruit||x.herbs>=5))act('feed',p.id);
      if(!p.evo&&afford(150))act('evolve',p.id);
    }
    if(x.artifact>=0){
      if(x.artLv>=5&&!x.spirits[x.artifact])act('awaken',x.artifact);
      while(x.artLv<cap.art&&afford(x.artLv*100)&&x.essence>=X.artNeed(x.artLv)){const old=x.artLv;act('temper');if(x.artLv===old)break}
    }
    if(x.style!==1)act('style',1);
    for(const i of [1,2])while(x.mastery[i]<cap.style&&x.wisdom>=X.learnCost(x.mastery[i]))act('study',i);
    for(let j=0;j<5;j++)act('promote');
    // Equip what has actually dropped before investing in upgrades.
    G.equipAll(s);
    // The historical budget schedule keeps runs comparable. +12 is the
    // benchmark target, not a restriction on the player's enhancement level.
    const target=Math.min(cap.forge??12,12);
    for(let lev=0;lev<target;lev++)for(const g of s.equip){
      for(let tries=0;tries<=(G.forgePity??0)&&g?.forge===lev&&afford(G.itemForgePrice(g));tries++){
        if(G.Temper?.quote(s,g).reason)break;
        G.forgeItem(s,g.id,forgeRoll);
      }
    }
    collect();
    for(const g of s.equip.filter(Boolean)){
      if(g.attune==null&&G.divine(g)&&X.canAttune(s,g))X.gearAction(s,g,'attune',0);
    }
    const threshold=[5,8,12][forgeMilestones.length];
    if(threshold&&s.equip.every(g=>g?.forge>=threshold)){
      forgeMilestones.push({level:threshold,day:days(),runes:x.runes});
    }
    if(s.pills[2]>12&&s.buffs[2]<=s.clock)G.consume(s,2);
    if(s.pills[1]>12&&s.buffs[1]<=s.clock)G.consume(s,1);
  }
  function stop(){if(s.run)G.finish(s,'leave')}
  function fight(){
    for(let t=0;t<160&&s.run;t++){
      if(!s.run.cooldown)G.assist(s,random);
      tick(350);
    }
    stop();return s.result.status==='win';
  }
  function challenges(){
    const x=s.paths;
    for(let j=0;j<10&&x.floor<81;j++)if(G.startTower(s)||!fight())break;
    for(let c=0;c<9;c++){
      const ch=R.chapters[c];
      if(s.lv<c*9)break;
      for(let j=0;j<3;j++){
        if(R.has(s,c,j))continue;
        const [kind,z,t]=ch.tasks[j];
        if(kind==='tier'&&s.lv>=c*9+3*j&&x.depths[z]<t&&s.clears[z]){
          for(let k=x.depths[z]+1;k<=t;k++){
            if(G.start(s,z,k))break;
            tick(minute);stop();if(x.depths[z]<k)break;
          }
        }
        R.claim(G,s,3*c+j);
      }
      if(x.depths[ch.z]===0&&s.clears[ch.z]&&s.lv>=ch.lv&&!G.start(s,ch.z,1)){
        tick(2*minute);stop();
      }
      if(!G.startVow(s,c)&&fight())badges.push([c+1,days()]);
    }
    const to=G.realm(s.lv)+1;
    if(G.atGate(s)&&G.ready(s)){
      if(to>=6&&s.trialWon!==to&&!G.startTrial(s,to))fight();
      if(!G.breakthrough(s,to))progress.push([G.rank(s.lv),days()]);
    }
  }
  for(let visit=0;visit<260;visit++){
    stop();train();
    if(rotate&&s.clears[0]){
      const a=s.paths;
      for(let i=0;i<5;i++)if(X.canAwaken(a,i)){equipArt(i);act('awaken',i)}
      equipArt(2);
    }
    challenges();collect();
    if([1,7,14,30,45,60,75,90,95,100].includes(visit))
      snapshots.push([visit,G.rank(s.lv),power()]);
    const x=s.paths;
    if(s.lv===G.MAX&&s.road.marks.every(v=>v===15)&&s.equip.every(g=>g?.forge===12)&&
      x.pets[x.companion]?.lv===30&&x.artLv===10&&x.mastery[x.style]===10&&(!rotate||X.spiritCount(x)===5))break;
    const z=G.zones.filter(z=>!G.lock(s,z.i)).at(-1).i;
    const start=s.clock;
    if(rotate)equipArt([0,3,2].find(id=>x.artOwned[id]&&!x.spirits[id])??0);
    // Farm a previously cleared hard route for the next automatic mark.
    const previous=Math.max(0,z-2);
    if(s.paths.depths[previous]&&s.paths.runes<300){
      assert.equal(G.start(s,previous,1),'');tick(10*minute);stop();
    }
    assert.equal(G.start(s,z),'');
    if(s.clears[z]<5){
      for(let i=0;i<2;i++){tick(5*minute);train()}
    }
    tick(start+50*minute-s.clock);
    if(!allDay)stop();
    if(rotate)equipArt(4);
    // For the all-day profile, keep the same run active until the next visit.
    tick(R.day-50*minute,!foreground);
    if(allDay)assert.ok(s.run&&s.repeat);
    s=G.restore(JSON.stringify(s));
  }
  const x=s.paths;
  return {school:G.schools[school].name,grade:G.grades[s.fate.grade].name,seed,rotate,allDay,foreground,spirits:X.spiritCount(x),maxAt,days:days(),rank:G.rank(s.lv),power:power(),snapshots,forgeMilestones,
    learned:G.schoolArts[school].map(sp=>s.known[sp.id]),claimedAt,progress,badges,marks:s.road.marks,depths:x.depths,tower:x.floor,forge:s.equip.map(g=>g?.forge||0),pet:x.pets[x.companion]?.lv,
    artifact:x.artLv,style:x.mastery[x.style],inscriptions:s.equip.map(g=>g?.mark),relics:s.equip.map(g=>G.relicInfo(g)?.name),gear:s.equip.map(g=>g?.q),clears:s.clears};
}
const sampleSeeds=[931,932,933,934,935,936,937,938,939,952];
function completed(r){
  return r.learned.every(level=>level===5)&&r.claimedAt.every(v=>v!==null)&&(!r.rotate||r.spirits===5)&&r.maxAt!=null&&r.marks.every(v=>v===15)&&r.forge.every(v=>v===12)&&
    r.pet===30&&r.artifact===10&&r.style===10;
}
module.exports={run,completed,sampleSeeds};
if(require.main===module){
  const school=Number(process.argv[2]||0);
  const seeds=process.argv[3]==='series'?sampleSeeds:[Number(process.argv[3]||931)];
  for(const seed of seeds){
    const foreground=process.argv.includes('foreground');
    const result=run(school,seed,process.argv.includes('rotate'),foreground||process.argv.includes('all-day'),foreground);
    console.log(JSON.stringify({...result,complete:completed(result)}));
    if(!completed(result)||!(result.maxAt>0))process.exitCode=1;
  }
}
