'use strict';
// Compare a checkout of V11.11 with the current worktree using identical seeds.
// Usage: node tests/routes.cjs 100 [path-to-checkout] [quick|tiers|entry|farm|end|revisit]
const path=require('node:path'),assert=require('node:assert/strict');
const n=Number(process.argv[2]||100),suite=process.argv[4]||'quick';
assert.ok(Number.isInteger(n)&&n>0);
assert.ok(['quick','tiers','entry','farm','end','revisit'].includes(suite));
const root=path.resolve(process.argv[3]||path.join(__dirname,'..'),'tests');
const {G,loadout,rng,fight}=require(path.join(root,'progression.cjs'));
const {endgame}=require(path.join(root,'endgame.cjs'));
const round=x=>+x.toFixed(2);
// Previous best same-school pairs for endgame comparison.
const pairs=[[0,2],[3,17],[7,20],[9,22],[24,23]];
function revisit(z,j,i,tier){
  // One map ahead on Nightmare, two on Inferno, then use the late-game build.
  const from=z+tier-1;
  const s=from<10?loadout(from,j,i,0,'farmed'):endgame(i);
  if(from>=10){s.sect=j;s.paths.rank[j]=5;s.active=pairs[j]}
  s.clears[z]=3;s.paths.depths[z]=tier-1;
  return s;
}
function trial(z,tier,profile){
  let total=0,wins=0,duration=0,boss=0,turns=0,health=0;
  const schools=[];
  for(const j of G.schools.keys()){
    let clears=0;
    for(let i=1;i<=n;i++){
      const s=profile==='revisit'?revisit(z,j,i,tier):loadout(z,j,i,tier,profile);
      const r=fight(s,z,tier,i);assert.equal(r.stalled,0);
      boss+=G.isBoss(s.result);total++;wins+=r.win;clears+=r.win;duration+=r.seconds;turns+=r.round;health+=r.hp;
    }
    schools.push(round(100*clears/n));
  }
  return {n:total,win:round(100*wins/total),boss:round(100*boss/total),time:round(duration/(wins||1)),hp:round(100*health/(wins||1)),turns:round(turns/(wins||1)),schools};
}
function entry(){
  let total=0,success=0,minute=0,three=0;
  const schools=[];
  for(const j of G.schools.keys()){
    let cleared=0;
    for(let i=1;i<=n;i++){
      const r=rng(146443+i),s=G.fresh(0,r);
      G.chooseRole(s,'female','初夏');G.join(s,j);G.learn(s,G.schoolArts[j][0].id);G.start(s,0);
      let lost=false;
      for(let t=1;t<=515&&!s.clears[0];t++){
        G.advance(s,t*350,r);
        if(G.pendingResult(s.run)==='loss')lost=true;
        if(t%86===0||G.pendingResult(s.run)==='loss')G.equipAll(s);
        if(t===172&&!s.clears[0])minute++;
      }
      success+=!lost&&s.clears[0]>0;three+=s.clears[0]>0;total++;
      if(s.clock<=60200&&s.clears[0]>0)cleared++;
    }
    schools.push(round(100*cleared/n));
  }
  return {n:total,first:round(100*success/total),minute:round(100*(1-minute/total)),three:round(100*three/total),schools};
}
function farm(z){
  // Fixed ten-minute window per hero, no first-time rewards or auto-equipping.
  const values={wins:0,kills:0,xp:0,stones:0,pills:0,gear:0,cores:0,iron:0};
  let total=0;
  for(const j of G.schools.keys())for(let i=1;i<=n;i++){
    const s=loadout(z,j,i,0,'farmed'),before=s.paths.iron;
    s.clears[z]=3;s.kills=100;s.repeat=true;s.auto=false;
    G.start(s,z);G.advance(s,600000,rng(i*317+912343));total++;
    const {wins,reward:r}=s.run;
    for(const k of ['kills','xp','stones','gear','cores'])values[k]+=r[k];
    values.wins+=wins;values.pills+=r.pills.reduce((a,b)=>a+b,0);values.iron+=s.paths.iron-before;
  }
  return Object.fromEntries(Object.entries(values).map(([k,v])=>[k,round(v/total)]));
}
function late(){
  const wins=G.schools.map(()=>0);
  for(let i=1;i<=n;i++){
    const base=endgame(i);
    for(const [j,ids] of pairs.entries()){
      const s=structuredClone(base);s.sect=j;s.paths.rank[j]=5;s.active=ids;
      const r=fight(s,9,3,i);assert.equal(r.stalled,0);wins[j]+=r.win;
    }
  }
  return wins.map(w=>round(w*100/n));
}
if(suite==='entry')console.log(JSON.stringify(entry()));
else if(suite==='end')console.log(JSON.stringify(late()));
else for(const z of G.zones){
  const a={name:z.name};
  if(suite==='quick')for(const k of ['previous','all','farmed'])a[k]=trial(z.i,0,k);
  if(suite==='tiers')for(const t of [1,2,3])a[t]=trial(z.i,t,'farmed');
  if(suite==='revisit')for(const t of [2,3])a[t]=trial(z.i,t,'revisit');
  if(suite==='farm')a.farm=farm(z.i);
  console.log(JSON.stringify(a));
}
