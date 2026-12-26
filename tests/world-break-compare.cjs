'use strict';
// Build both checkouts first. Use 80 seeds per party.
// node tests/world-break-compare.cjs ../stable134 80 [--json]
const assert=require('node:assert/strict');
const path=require('node:path');
const [root,count='80',format]=process.argv.slice(2),n=Number(count);
assert.ok(root&&Number.isSafeInteger(n)&&n>0,'Expected previous checkout and positive seed count');
const prior=require(path.resolve(root,'world.js'));
const {G}=require('./progression.cjs');
const {choose}=require('./star-vault.cjs');
const {build}=require('./star-sim.cjs');
const parties=[[2,0],[2,1],[5,1],[5,2]];
const totals=()=>({n:0,gained:0,lost:0,before:{},after:{}});
// Timing may change. Verify that original attack stats and ratios do not.
function stats(B,id){
  const {percent,splash,count,rank}=B.halfMove(0,id);
  return {hp:B.worldHP(id),power:B.worldPower(id),defense:B.worldDefense(id),
    stages:[0,1,2].map(i=>B.stageRaise(i)),half:{percent,splash,count,rank},
    strike:B.signature(id).percent,
    moves:B.bossMoves(id).map(({effect,aim,power,health})=>({effect,aim,power,health}))};
}
function add(t,row){
  for(const [k,v] of Object.entries(row))t[k]=(t[k]??0)+v;
}
const byRound={};
function drill(api,id,base,side){
  const s=structuredClone(base),B=api.Bonds,left=B.worldRemaining(s);
  assert.ok(B.setBossPlan(s,0,true));
  assert.ok(B.begin(api,s,0,id,0,true));
  const m=s.bonds.raid,o=m.legend.omens;
  const hits={surge:0,health:0,strike:0,echo:0,half:0,checks:0,broken:0,failed:0,overlap:0};
  while(!m.status){
    const surge=B.surgeAt(m);
    assert.ok(B.turn(api,s,false,e=>{
      // Count special resolutions, even if interrupted. A regular hit, recurring
      // passive, cast warning or a multi-target hit is not a second special.
      const half=m.legend.half===e.turn,omen=o.records.at(-1);
      const check=omen?.round===e.turn;
      const sky=surge&&e.steps.some(a=>a.kind==='boss');
      if(sky)hits.surge++;
      if(half)hits.half++;
      if(e.chargeMove)hits[e.chargeMove.kind]++;
      // V20.132 folded the penalty into the ordinary attack. Later versions
      // must emit exactly one independent skill per failed objective, even
      // when the shield absorbs all damage.
      const casts=e.steps.filter(a=>a.kind==='heavy').length;
      if(o.version)assert.equal(casts,+!!(check&&!omen.broken));
      if(check){
        const outcome=omen.broken?'broken':'failed';
        hits.checks++;hits[outcome]++;
        const row=byRound[e.turn]??={before:{},after:{}};
        add(row[side],{checks:1,broken:+omen.broken,failed:+!omen.broken,casts});
      }
      if([sky,half,check,e.chargeMove].filter(Boolean).length>1)hits.overlap++;
    }));
  }
  assert.equal(hits.checks,o.records.length);
  assert.equal(B.worldRemaining(s),left);
  assert.ok(m.turn<=30);
  return {win:+(m.status===1),wipe:+m.team.every(u=>!u.hp),rounds:m.turn,
    halfDamage:+(m.teamDamage*2>=m.max),ore:B.raidLoot(m,false).ore,...hits};
}
assert.deepEqual(prior.Bonds.worldIds,G.Bonds.worldIds);
const all=totals(),groups=parties.map(totals),bosses=[];
for(const [r,id] of G.Bonds.worldIds.entries()){
  const boss={boss:G.Bonds.bosses[id][0],...totals()};
  assert.deepEqual(stats(G.Bonds,id),stats(prior.Bonds,id),boss.boss);
  for(const [i,[size,tier]] of parties.entries()){
    for(let seed=1;seed<=n;seed++){
      // Same four basic divine items and companion line-up for both builds.
      const base=choose(build(r+1,size,tier,seed),seed,tier?12:1,tier);
      const a=drill(prior,id,base,'before'),b=drill(G,id,base,'after');
      for(const total of [all,groups[i],boss]){
        total.n++;total.gained+=+(b.win>a.win);total.lost+=+(b.win<a.win);
        add(total.before,a);add(total.after,b);
      }
    }
  }
  bosses.push(boss);
}
if(format==='--json')console.log(JSON.stringify({bosses,groups:groups.map((g,i)=>({party:parties[i],...g})),all,byRound}));
else console.table([...bosses,{boss:'合计',...all}].map(({boss,n,gained,lost,before:a,after:b})=>({
  boss,n,before:a.win,after:b.win,winRate:[a,b].map(x=>(100*x.win/n).toFixed(2)+'%').join('→'),
  deltaPP:+((b.win-a.win)*100/n).toFixed(2),gained,lost,
  wipe:[a.wipe,b.wipe].join('→'),breaks:[a,b].map(x=>x.broken+'/'+x.checks).join('→'),
  specialOverlap:[a.overlap,b.overlap].join('→')
})));
