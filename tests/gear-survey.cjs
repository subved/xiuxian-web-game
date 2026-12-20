'use strict';
// node tests/gear-survey.cjs /path/to/v20.88 400
// The previous checkout is a separate, frozen oracle for the panel score.
const assert=require('node:assert/strict'),path=require('node:path');
const {rng}=require('./progression.cjs'),{endgame}=require('./endgame.cjs');
const G=require(path.resolve(process.env.GAME_DIST||'.','world.js'));
const Old=require(path.resolve(process.argv[2],'world.js'));
const n=+(process.argv[3]||400),offset=+(process.argv[4]||0);let count=0,picks=0,multi=0,oldBad=0;
for(let seed=offset;seed<offset+n;seed++){
  const r=rng(13251+seed*173),pick=n=>Math.floor(n*r());
  const s=endgame(seed+1);s.lv=35+pick(46);s.paths.rank.fill(5);
  const style=pick(5);s.paths.style=style;s.paths.mastery.fill(10);s.known.fill(5);s.sect=pick(5);
  const newPet=seed%4?pick(9):3,pet=s.paths.pets[6];
  s.paths.pets[6]=null;s.paths.pets[newPet]={...pet,id:newPet};s.paths.companion=newPet;
  s.paths.artifact=pick(5);s.paths.spirits.fill(true);s.paths.deeds[3]=pick(1100);s.paths.effects.fill(0);
  if(pick(2))s.paths.effects[pick(2)?1:4]=600000;
  s.buffs.fill(0);if(pick(2))s.paths.effects[pick(2)?3:2]=600000;
  s.active=seed%4?[...new Set([pick(25),pick(25),pick(25)])]:[3,5,19];
  s.equip.fill(null);
  const choices=G.slots.map((_,i)=>{
    let boss=G.X.bossGear.map((g,k)=>g.slot===i?k:-1).filter(v=>v>=0);
    const values=[];
    for(let j=0;j<4;j++){
      const z=seed%3===0?G.X.schoolsBySet.indexOf(style):pick(3)+7;
      const g=seed%5===0?G.makeRelic(s,z,i,r):j===1&&seed%2?G.makeRelic(s,z,i,r):j>=2&&seed%3?G.huntRelic(s,boss[j-2],r):G.makeGear(s,z,i,2+pick(3),r);
      g.mark=pick(4);g.forge=pick(13);if(pick(4))g.attune=pick(3);
      if(j===0){if(seed%7===0&&pick(2)){values.push(null);continue}s.equip[i]=g}else G.keep(s,g);
      values.push(g);
    }
    return values;
  });
  const before=Old.displayStats(s).power;
  let max=before; const adv=G.gearAdvice(s);
  for(const a of choices[0])for(const b of choices[1])for(const c of choices[2])for(const d of choices[3]){
    const set=[a,b,c,d],old=Old.displayRating(s,set),p=G.displayRating(s,set);
    assert.deepEqual(p,old,'power '+seed+'/'+count);
    max=Math.max(max,p.power);count++;
  }
  assert.equal(adv.gain,max-before,'gain at '+seed);
  assert.equal(Old.displayStats(s,adv.best).power,max,'best at '+seed);
  if(adv.gain)picks++;
  if(adv.best.filter((g,k)=>g!==s.equip[k]).length>1)multi++;
  if(Old.displayStats(s,Old.bestSet(s)).power<before)oldBad++;
  const order=structuredClone(s);G.equipAll(order);assert.equal(G.displayStats(order).power,max);
  const old=JSON.stringify(order);assert.equal(G.equipAll(order),0);assert.equal(JSON.stringify(order),old);
}
console.log({n,count,picks,multi,oldBad})
