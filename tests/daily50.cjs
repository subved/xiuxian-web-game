'use strict';
// Full progression with normal game actions. Advance the clock instead of
// sleeping. No direct edits to stats, inventory, unlocks or quest flags.
// Use the same strategy for both versions. The optional third argument
// points to a separate checkout of the engine under test.
const path=require('node:path');
const G=require(path.resolve(process.argv[4]||path.join(__dirname,'..'),'world.js'));
function rng(n){
  const roll=()=>{
    n=(n+0x6D2B79F5)|0;
    let t=Math.imul(n^n>>>15,1|n);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
  roll.state=()=>n;
  return roll;
}
const assert=require('node:assert/strict');
const {Road:R,X}=G;
function run(school=0,seed=931,expanded=false){
  const random=rng(seed),forgeRoll=rng(seed+4000),minute=60000;
  let s=G.fresh(0,random);
  G.chooseRole(s,'male','云游子');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);G.breathe(s);
  const act=(k,id=0)=>X.act(s,k,id,random);
  const equipArt=id=>{
    if(s.paths.artOwned[id]&&s.paths.artifact!==id)act('bind',id);
  };
  const days=()=>+(s.clock/R.day).toFixed(3);
  const progress=[],badges=[],snapshots=[],claimedAt=Array(5).fill(null);
  function collect(){
    for(let i=0;i<5;i++)if(X.treasureQuest(s,i).ready){
      assert.equal(claimedAt[i],null);
      act('claimTreasure',i);assert.ok(s.paths.artOwned[i]);
      claimedAt[i]=days();
    }
  }
  const power=()=>G.stats({...s,buffs:[0,0,0],paths:{...s.paths,effects:[0,0,0]}}).power;
  let maxAt=null,gateAt=null,manualAt=null,firstDayRank;
  const early=[];
  let onlineEnd=0;
  function attemptGate(){
    if(!G.atGate(s)||!G.ready(s))return;
    const to=G.realm(s.lv)+1;
    if(to>=6&&s.trialWon!==to&&!s.run&&!G.startTrial(s,to))fight();
    if(!G.breakthrough(s,to)){
      if(to===1)manualAt=s.clock;
      progress.push([G.realms[to],s.clock/R.day]);
    }
  }
  // For long absences, replay from the initial random state to locate
  // eligibility separately from the next manual breakthrough.
  const tick=(ms,offline=false)=>{
    if(!offline)assert.ok(s.clock+ms<=onlineEnd);
    const before=s.lv, mark=before<=8&&gateAt===null;
    const snapshot=mark&&ms>30000?JSON.stringify(s):null, seedAt=random.state();
    G.advance(s,s.clock+ms,random,{offline});
    if(before<s.lv&&before<9)early.push(...s.logs.filter(l=>l.time>s.clock-ms&&l.text.includes('境界突破')).reverse().map(l=>[l.text,l.time]));
    if(gateAt===null&&s.lv===8&&G.ready(s)&&G.requirements(s,1).every(r=>r.ok)){
      gateAt=s.clock;
      if(snapshot){
        let low=0,high=ms;
        while(high-low>1000){
          const mid=Math.floor((low+high)/2),copy=JSON.parse(snapshot);
          G.advance(copy,copy.clock+mid,rng(seedAt),{offline});
          if(copy.lv===8&&G.ready(copy)&&G.requirements(copy,1).every(r=>r.ok))high=mid;
          else low=mid;
        }
        gateAt-=ms-high;
      }
    }
    if(s.lv===G.MAX&&maxAt===null){
      const reached=s.logs.find(l=>l.text.includes(G.rank(G.MAX)));
      assert.ok(reached);
      maxAt=reached.time/R.day;
    }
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
    if(expanded){
      const third=G.schoolArts[school][2].id;
      if(s.known[third]&&s.active.length<3&&!s.active.includes(third))assert.equal(G.toggleSkill(s,third),'');
      for(const i of [4,2,1,3,0]){
        const over=x[X.wares[i][0]]-2000;
        if(over>=10&&s.stones<50000){
          const count=Math.min(X.sellable(s,i),Math.floor(over/10));
          if(count>0)assert.equal(X.trade(s,i,count),'');
        }
      }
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
    for(let j=0;j<4;j++)if(x.cores[j+6]>=240&&x.iron>=120&&!s.equip.concat(s.vault).some(g=>g?.seal===j))act('legend',j);
    G.equipAll(s);
    for(const item of s.vault.slice())if(item.seal!=null&&s.equip[item.slot]?.seal==null)G.equip(s,item.id);
    // Choose the actual pieces before investing stones. A final swap to a
    // newly crafted relic would otherwise remove the enhanced item at the gate.
    // Pre-probability checkouts need one attempt. Recheck the budget before every retry.
    for(let lev=0;lev<cap.forge;lev++)for(const g of s.equip)
      for(let tries=0;tries<=(G.forgePity??0)&&g?.forge===lev&&afford(G.itemForgePrice(g));tries++)
        G.forgeItem(s,g.id,forgeRoll);
    collect();
    for(const g of s.equip.filter(Boolean)){
      if(g.gem==null&&x.gems[0]&&G.divine(g))X.gearAction(s,g,'socket',0);
      if((g.mark||0)<x.depths[g.zone]&&(G.divine(g)||s.lv>=27&&s.lv<=35))X.gearAction(s,g,'inscribe');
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
    attemptGate();
  }
  for(let visit=0;visit<190;visit++){
    assert.equal(s.clock,visit*R.day);
    onlineEnd=visit*R.day+50*minute;
    if(maxAt!==null)break;
    stop();train();
    if(s.clears[0]){
      const a=s.paths;
      if(a.artOwned[1]&&a.deeds[1]<30){
        equipArt(1);
        while(a.deeds[1]<30&&a.herbs>=(X.basicHerbs||0)&&s.stones>=1000+G.pills[0].cost)assert.equal(G.craft(s,0),'');
      }
      for(let i=0;i<5;i++)if(X.canAwaken(a,i)){equipArt(i);act('awaken',i)}
      equipArt(2);
    }
    challenges();collect();
    if([1,7,14,30,45,60,75,90,95,100].includes(visit))
      snapshots.push([visit,G.rank(s.lv),power()]);
    const x=s.paths;
    const z=G.zones.filter(z=>!G.lock(s,z.i)).at(-1).i;
    equipArt([0,3,2].find(id=>x.artOwned[id]&&x.deeds[id]<X.deeds[id][1])??0);
    // Spend part of the session on an unlocked hard route for inscription stones.
    const previous=Math.max(0,z-2);
    if(s.paths.depths[previous]&&s.paths.runes<300){
      assert.equal(G.start(s,previous,1),'');tick(10*minute);stop();
    }
    assert.equal(G.start(s,z),'');
    if(visit>0&&s.clears[z]<5){
      for(let i=0;i<2;i++){tick(5*minute);train()}
    }
    while(s.clock<onlineEnd){
      const first=!visit, len=first?Math.min(30000,onlineEnd-s.clock):onlineEnd-s.clock;
      tick(len);
      if(first){
        if(s.clock%minute===0)G.equipAll(s);
        if(s.clock%(5*minute)===0)train();
        if(s.lv<9)attemptGate();
        if(s.clears[0]&&s.lv>=5&&s.run.z===0){
          stop();assert.equal(G.start(s,1),'');
        }
      }
    }
    if(!visit)firstDayRank=G.rank(s.lv);
    assert.equal(s.clock,onlineEnd);
    equipArt(4);
    assert.ok(s.run&&s.repeat&&s.speed===3);
    tick(R.day-50*minute,true);
    assert.ok(s.run&&s.repeat);
    s=G.restore(JSON.stringify(s));
  }
  const x=s.paths;
  return {school:G.schools[school].name,gateAt,manualAt,early,firstDayRank,grade:G.grades[s.fate.grade].name,seed,spirits:X.spiritCount(x),maxAt,days:days(),rank:G.rank(s.lv),power:power(),snapshots,
    learned:G.schoolArts[school].map(sp=>s.known[sp.id]),claimedAt,progress,badges,marks:s.road.marks,depths:x.depths,tower:x.floor,forge:s.equip.map(g=>g?.forge||0),pet:x.pets[x.companion]?.lv,
    artifact:x.artLv,style:x.mastery[x.style],inscriptions:s.equip.map(g=>g?.mark),relics:s.equip.map(g=>g?.seal),gear:s.equip.map(g=>g?.q),clears:s.clears};
}
module.exports={run};
if(require.main===module){
  const result=run(Number(process.argv[2]||0),Number(process.argv[3]||931),process.argv[5]==='expanded');
  console.log(JSON.stringify(result));
  assert.ok(result.maxAt>0&&result.rank===G.rank(G.MAX));
}
