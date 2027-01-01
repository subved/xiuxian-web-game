'use strict';
// node tests/siege-balance.cjs 50 [firstSeed]
// Pair the same team, school and weekly event in each gear comparison.
// 九重 levels the whole party with no new rolls or higher enhancement.
// The reference uses four local basic relics with the marks earned by forging.
// No chosen affixes, boss relics, wall swords or trained rescue units.
const assert=require('node:assert/strict');
const {G}=require('./game-ui.cjs');
const {rng}=require('./progression.cjs');
const {local}=require('./inferno-balance.cjs');
const B=G.Bonds;
const teams=[[4,5,0,1],[5,2,0,1],[8,6,2,4],[3,2,0,6],[7,6,0,4],[7,5,9,4]];
function team(gate,seed,kind='神装'){
  const z=gate+3,s=local(z,seed),loot=rng(3124*seed+10);
  const forge=B.wallForge[gate];
  for(let slot=0;slot<4;slot++){
    if(kind==='仙品'||kind==='玄品'){
      const g=G.makeGear(s,z,slot,kind==='仙品'?4:3,loot);
      s.equip[slot]=g;
    }
    const gear=s.equip[slot];
    gear.forge=kind==='未强化'?0:forge;
    const mark=G.Temper.markAt(gear.forge);
    if(mark)gear.mark=mark;
    else delete gear.mark;
    if(mark&&gate===B.wallGates.length-1)gear.attune=0;
  }
  s.lv=kind==='九重'?(gate+3)*9-1:B.wallLevels[gate];
  for(const id of teams[(seed-1)%teams.length]){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv:s.lv,gear:gate+3,chapter:3,points:800,skill:gate+3});
    assert.ok(B.join(s,id));
  }
  for(const [k,[a,b]] of B.links.entries())if([a,b].every(id=>s.bonds.party.includes(id)))s.bonds.joints|=1<<k;
  const t=G.restore(JSON.stringify(s));
  assert.deepEqual(t.bonds.party,s.bonds.party);
  assert.ok(t.equip.every(g=>g&&g.forge===(kind==='未强化'?0:forge)));
  assert.equal(t.equip.filter(G.divine).length,kind==='仙品'||kind==='玄品'?0:4);
  return t;
}
function fight(template,gate,w,plan='推荐'){
  const s=structuredClone(template);
  s.bonds.wall={cleared:gate,marks:B.wallMarks.map(()=>null),wins:0};
  if(B.wallInfo(s).w!==w)s.clock+=7*B.day;
  const {aim,out}=B.wallInfo(s);
  assert.equal(B.wallInfo(s).w,w);
  assert.ok(B.wallRoute(s,gate,plan==='剑幕'?1:plan==='长河'?2:0,-1,1));
  assert.ok(B.wallStart(G,s,aim,plan==='剑幕'||plan==='长河'?[]:out,plan==='连破'));
  return s.bonds.wall.report;
}
function sample(n,start=1){
  const rows=[];
  for(let gate=0;gate<7;gate++){
    const counts={};
    for(let i=start;i<start+n;i++)for(const kind of ['玄品','仙品','未强化','神装','九重']){
      const s=team(gate,i,kind);
      for(const plan of (kind==='神装'?['推荐','剑幕','连破','长河']:['推荐'])){
        const col=kind==='神装'?(plan==='推荐'?'神装推荐':plan):kind;
        const a=counts[col]??={win:0,kill:0,turns:0};
        for(const w of [0,1]){
          const r=fight(s,gate,w,plan);
          a.win+=Number(r.rank>=2);a.kill+=Number(r.rank===3);a.turns+=r.frames.length;
        }
      }
    }
    const row={关隘:B.wallGates[gate]};
    for(const [label,a] of Object.entries(counts))row[label]=[a.win,a.kill].map(x=>Math.round(50*x/n)).join('/')+' '+(a.turns/(2*n)).toFixed(1);
    rows.push(row);
  }
  return rows;
}
module.exports={team,fight,sample};
if(require.main===module){
  console.log('守成含斩帅% / 斩帅%  平均轮数');
  console.table(sample(Number(process.argv[2]||30),Number(process.argv[3]||1)));
}
