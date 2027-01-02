'use strict';
// node tests/forge-balance.cjs 300 attack   (or defense, crit, mixed, early, gates, supply, costs, all)
// Use the same script on the previous version to compare +12 天纹 and early milestones.
// Every sample has a different native combat seed. Varying only the loot RNG is insufficient.
const assert=require('node:assert/strict');
const {G,rng,fight,loadout,stages}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const builds={attack:[0,0,0,0],defense:[1,1,1,1],crit:[2,2,2,2],mixed:[0,1,2,0]};
const levels=G.Temper?.cap?[12,15,18,20,21,24,27,30]:G.Temper?[12,15,18,20]:[12];
const pct=(wins,n)=>+(100*wins/n).toFixed(2);

function battle(s,z,tier,i){
  const out=fight(s,z,tier,i);
  assert.equal(out.stalled,0,'战斗超时');
  return out.win;
}

// Fix the same four boss relics, active spells, pet and artifact across the five styles.
// This measures the effect of upgrading, not each style's best possible build.
function high(n,build){
  const rows=G.X.styles.map(([style])=>({style,...Object.fromEntries(levels.map(k=>['+'+k,0]))}));
  for(let i=1;i<=n;i++){
    const base=endgame(i);
    base.created=1231337;base.kills=790+i;
    for(const level of levels){
      for(const gear of base.equip){
        gear.forge=level;
        gear.mark=G.Temper?G.Temper.markAt(level):3;
        gear.attune=builds[build][gear.slot];
      }
      for(const [style,row] of rows.entries()){
        const s=structuredClone(base);
        s.paths.style=style;s.paths.mastery[style]=10;
        row['+'+level]+=battle(s,9,3,i);
      }
    }
  }
  const average={style:'五流派均值'};
  for(const level of levels){
    const key='+'+level;
    average[key]=pct(rows.reduce((sum,row)=>sum+row[key],0),n*rows.length);
    for(const row of rows)row[key]=pct(row[key],n);
  }
  return [...rows,average];
}

// Single-zone fixtures, not a lifetime simulation. Equip no dropped marks; only those
// unlocked automatically at the selected gear level. Columns show choosing 锋锐 or not.
function early(n){
  return G.zones.map((zone,z)=>{
    const level=stages[z][0],mark=G.Temper?.markAt(level)||0;
    let none=0,sharp=0;
    for(let i=1;i<=n;i++)for(let school=0;school<G.schools.length;school++){
      const s=loadout(z,school,i,0,'all');
      for(const gear of s.equip){
        if(mark)gear.mark=mark;
        delete gear.attune;
      }
      const win=battle(structuredClone(s),z,0,i);
      none+=win;
      if(!mark){sharp+=win;continue}
      for(const gear of s.equip)gear.attune=0;
      sharp+=battle(s,z,0,i);
    }
    const count=n*G.schools.length;
    return {zone:zone.name,level,mark,none:pct(none,count),sharp:pct(sharp,count)};
  });
}

// Compare both sides of a mark threshold, using actual enhancement charges and
// the same seed for both fights. Force a successful upgrade to isolate its effect.
function gates(n){
  const T=G.Temper;
  assert.ok(T,'灵纹自动升级需要合并版引擎');
  return T.marks.slice(1).map(({level,mark},index)=>{
    const z=index===0?3:index===1?6:9,tier=index<2?0:3;
    let before=0,after=0;
    for(let i=1;i<=n;i++){
      const s=index<2?loadout(z,(i-1)%G.schools.length,i,tier,'all'):endgame(i);
      if(index>=2){
        s.created=1231337;s.kills=790+i;
        s.paths.style=(i-1)%G.X.styles.length;s.paths.mastery[s.paths.style]=10;
      }
      for(const g of s.equip){
        g.forge=level-1;
        if(index){g.mark=index;g.attune=0}
        else{delete g.mark;delete g.attune}
      }
      before+=battle(structuredClone(s),z,tier,i);
      const {stones,iron}=T.prices(level);
      // At the first mark the comparison also selects 锋锐 on each item.
      const attuning=index?0:s.equip.reduce((sum,g)=>sum+G.X.attunePrices[g.q],0);
      s.stones=stones*4;s.paths.iron=iron*4+attuning;
      for(const g of s.equip){
        assert.equal(G.forgeItem(s,g.id,()=>0),'');
        assert.equal(g.mark,index+1);
        assert.equal(g.forge,level);
        if(!index)G.X.gearAction(s,g,'attune',0);
        assert.equal(g.attune,0);
      }
      assert.deepEqual([s.stones,s.paths.iron],[0,0]);
      after+=battle(s,z,tier,i);
    }
    return {zone:G.zones[z].name,tier:G.tiers[tier].name,level,mark,
      before:pct(before,n),after:pct(after,n)};
  });
}

// Four hours at 1x. Already cleared tiers exclude all one-time rewards.
// Keep the same original +12 地纹 benchmark on the pre-merge revision.
function supply(n){
  return [[0,1,'early'],[0,3,'late'],[9,2,'late'],[9,3,'late']].map(([z,tier,profile])=>{
    const total={iron:0,stones:0,wins:0};
    for(let i=1;i<=n;i++){
      const s=profile==='early'?loadout(1,(i-1)%G.schools.length,i,0,'all'):endgame(i);
      if(profile==='late'&&G.Temper)for(const gear of s.equip)gear.mark=G.Temper.markAt(gear.forge);
      const x=s.paths,before=[x.iron,s.stones];
      s.repeat=true;x.depths[z]=tier;s.clears[z]=3;
      Object.assign(x.furnace,{mode:1,mask:15,from:s.uid,includeMarked:true});
      assert.equal(G.start(s,z,tier),'');
      const report=G.advance(s,s.clock+4*3600000,rng(11+i),{offline:true});
      total.iron+=x.iron-before[0];
      total.stones+=s.stones-before[1];total.wins+=report.wins;
    }
    const row={zone:G.zones[z].name,tier:G.tiers[tier].name,profile};
    for(const key of Object.keys(total))row[key]=+(total[key]/n).toFixed(1);
    return row;
  });
}

// Rebuilding after a downgrade starts a new streak on the lower target.
// The higher target keeps its own pity. Every attempt has the full cost.
function costs(){
  const T=G.Temper,rows=[],sum={attempts:0,stones:0,iron:0};
  let previous={attempts:0,stones:0,iron:0};
  for(let level=0;level<(T.cap??20);level++){
    const q=T.quote({stones:1e12,paths:{iron:1e12}},{forge:level,mark:T.markAt(level)});
    const p=1-q.chance/100;
    let failures=0;
    for(let i=1;i<=T.pity;i++)failures+=p**i;
    const next={};
    for(const key of ['attempts','stones','iron']){
      const unit=key==='attempts'?1:q[key];
      next[key]=(1+failures)*unit+(q.down<level?failures*previous[key]:0);
      sum[key]+=4*next[key];
    }
    previous=next;
    rows.push({level:level+1,chance:q.chance,attempts:+sum.attempts.toFixed(2),
      stones:Math.round(sum.stones),iron:Math.round(sum.iron)});
  }
  return rows;
}

if(require.main===module){
  const group=process.argv[3]||'attack',n=Number(process.argv[2]||100);
  assert.ok(Number.isSafeInteger(n)&&n>0);
  assert.ok(Object.hasOwn(builds,group)||['early','gates','supply','costs','all'].includes(group));
  const result={};
  for(const name of Object.keys(builds))if(group==='all'||group===name)result[name]=high(n,name);
  if(group==='early'||group==='all')result.early=early(n);
  if(group==='gates'||(group==='all'&&G.Temper))result.gates=gates(n);
  if(group==='supply'||group==='all')result.supply=supply(Math.min(n,5));
  if(group==='costs'||(group==='all'&&G.Temper))result.costs=costs();
  if(process.argv[4]==='json')console.log(JSON.stringify(result));
  else for(const [name,rows] of Object.entries(result)){
    console.log(name==='costs'?'四件装备从 +0 起累计期望消耗':name==='supply'?'材料均值 · 4 小时 × '+Math.min(n,5)+' 组':name+' · 通关率 % · 每组 '+(name==='early'?n*G.schools.length:n)+' 次');
    console.table(rows);
  }
}
