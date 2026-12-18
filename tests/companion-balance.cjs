'use strict';
// node tests/companion-balance.cjs SAVE.json [checkout] [boss ID] [sample size]
// In-memory free trials. Only the private combat RNG varies between samples.
// Never publish the save, its path, or any identifying fields in the output.
const {readFileSync}=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [, ,file,root='.',target='8',size='1000']=process.argv;
const raw=readFileSync(file,'utf8'),G=require(path.resolve(root,'world.js')),B=G.Bonds;
const count=Number(size),id=Number(target);
assert.ok(Number.isSafeInteger(count)&&count>0&&B.worldIds.includes(id));
const seed=i=>{
  let a=(i+1217607)|0;
  a=Math.imul(a^a>>>16,0x7feb352d);
  a=Math.imul(a^a>>>15,0x846ca68b);
  return (a^a>>>16)>>>0;
};
function setup(){
  const s=G.restore(raw);
  assert.equal(s.bonds.party.length,4);
  assert.ok(!s.bonds.raid,'Use a save taken outside a party battle.');
  return s;
}
function run(s){
  assert.ok(B.begin(G,s,0,id,0,true),'This boss must already be unlocked.');
  const initial=s.bonds.raid;
  const titles=initial.team.map((u,i)=>i?B.roster[u.id].name:'主角');
  const inherit=initial.team.slice(1).map(u=>u.arts?B.companionInfo(G,u.id,u.arts.choice).name:'');
  function fight(random){
    const m=s.bonds.raid=structuredClone(initial);
    if(random!==undefined)m.magic.seed=random;
    const casts=titles.map(()=>0),actions=[];
    let lead=0,combo=0,gates=0,blocked=0,finishers=0,conflicts=0;
    while(!m.status){
      const t=m.turn+1,leadIndex=m.team.findIndex(u=>u.hp),before=m.tally.damage;
      if((t===8||t===18)&&B.preview(m)?.kind==='health')conflicts++;
      assert.ok(B.turn(G,s,false,e=>{
        e.actors.forEach((u,i)=>{if(u.cast)casts[i]++});
        if(leadIndex===0)lead+=m.tally.damage-before;
        combo+=m.tally.damage-before;
        const a=e.chargeMove;
        if(a){
          if(a.kind==='health'){gates++;if(a.blocked)blocked++}
          if(a.kind==='strike'&&!a.blocked&&!a.empty)finishers++;
          if(random===undefined)actions.push([t,a.name,a.blocked?'打断':a.resisted?'减半':a.empty?'未命中':'命中']);
        }
      }));
    }
    assert.equal(m.team.length,5);
    assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
    const alive=m.team.filter(u=>u.hp>0).length;
    const results={won:+(m.status===1),rounds:m.turn,alive,full:+(alive===5),
      hero:m.team[0].dealt-lead,companions:m.teamDamage-m.team[0].dealt-(combo-lead),combo,total:m.teamDamage,
      heroCasts:casts[0],allyCasts:casts.slice(1).reduce((n,v)=>n+v,0),gates,blocked,finishers,conflicts};
    if(random===undefined)Object.assign(results,{casts,actions,bySlot:m.team.map(u=>u.arts?.counts)});
    return results;
  }
  const actual=fight(),sum={};
  for(let i=0;i<count;i++){
    const point=fight(seed(i));
    for(const [k,v] of Object.entries(point))sum[k]=(sum[k]||0)+v;
  }
  const mean=Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,+(v/count).toFixed(3)]));
  const share=Object.fromEntries(['hero','companions','combo'].map(k=>[k,+(100*sum[k]/sum.total).toFixed(2)]));
  return {titles,inherit,count,actual,mean,share};
}
const base=setup(),results=[run(base)];
if(B.chooseCompanion){
  // Change one unlocked choice at a time without changing any stats or spending resources.
  for(const i of base.bonds.party)for(const k of B.companionUnlock.keys()){
    if(k===B.companionChoice(base.bonds.people[i]))continue;
    const s=setup();
    if(B.chooseCompanion(s,i,k))results.push(run(s));
  }
}
console.log(JSON.stringify(results,null,2));
