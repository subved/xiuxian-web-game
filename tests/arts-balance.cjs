'use strict';
// Replay without accessing any player account. Run from the repository root.
// node tests/arts-balance.cjs . 0 10 > /tmp/arts.json  (suite, seeds per order)
// A different checkout can be supplied for matched before / after runs.
const path=require('node:path'),assert=require('node:assert/strict');
function harness(folder){
  const root=path.resolve(folder);
  const {G,rng,loadout}=require(root+'/tests/progression.cjs');
  const {endgame}=require(root+'/tests/endgame.cjs'),B=G.Bonds;
  // 0..3 are the four tiers of the final dungeon. Progressively better
  // equipment prevents a floor or ceiling across all four tiers. Compare
  // builds within each scene; the eight scenes are not equally geared.
  // 4/7 use the same level 80 hero against the dragon with four/one allies.
  // 5 is the final vow; 6 a level 76 challenger on tower floor 81.
  function hero(scene,i){
    const j=i%5,k=[17,61,44,35,93,48,69,23,56,88][i%10]+Math.floor(i/10)*10;
    const s=scene===3?endgame(k):loadout(9,j,k,Math.min(scene,2),scene?'farmed':'all');
    s.sect=j;s.paths.rank.fill(5);s.known.fill(5);s.fate.apt.fill(90);
    s.repeat=false;
    if(scene===1)s.lv=79;
    if(scene>=2&&scene!==3){
      s.lv=80;
      if(scene!==4&&scene!==7&&scene!==6)G.consume(s,1);
      if(scene!==6)s.equip[0]={...endgame(k).equip[0],id:s.equip[0].id};
    }
    if(scene===2)s.equip[2]={...endgame(k).equip[2],id:s.equip[2].id};
    if(scene===4||scene===7){
      for(const id of [20,2,0,5].slice(0,scene===4?4:1)){
        if(!s.bonds?.people[id])B.meet(s,id);
        Object.assign(s.bonds.people[id],{lv:s.lv,chapter:3,points:id===20?815:200});
        assert.ok(B.join(s,id));
      }
    }
    if(scene===5)s.road.marks[8]=7;
    if(scene===6){s.paths.floor=80;s.lv=76}
    return G.restore(JSON.stringify(s));
  }
  function fight(base,scene,ids,i){
    const s=structuredClone(base);s.active=ids;
    if(scene===4||scene===7){
      assert.ok(B.begin(G,s,0,6,0,true));
      const m=s.bonds.raid;while(B.turn(G,s)){}
      return [+(m.status===1),m.turn,m.teamDamage/m.max,m.team[0].hp/m.team[0].max];
    }
    assert.equal(scene===5?G.startVow(s,8):scene===6?G.startTower(s):G.start(s,9,scene),'');
    const rand=rng(202657+i*317),b=s.run,hp=b.hp;
    let n=0,turns=0;
    while(s.run&&++n<600)if(G.beat(s,rand))turns++;
    assert.ok(s.result&&!s.run,'encounter stalled');
    const won=+(s.result.status==='win');
    return [won,turns,won?1:scene>3?1-b.enemy/G.foe(b).hp:(b.w+1-b.enemy/G.foe(b).hp)/G.zones[9].mobs.length,b.hp/hp];
  }
  return {G,hero,fight};
}
function orders(n=25){
  const a=[];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j){
    a.push([i,j]);
    for(let k=0;k<n;k++)if(k!==i&&k!==j)a.push([i,j,k]);
  }
  return a;
}
function run(folder,scene,seeds,step=1){
  assert.ok(Number.isSafeInteger(scene)&&scene>=0&&scene<8);
  assert.ok(Number.isSafeInteger(seeds)&&seeds>0&&Number.isSafeInteger(step)&&step>0);
  const {hero,fight}=harness(folder);
  const bases=Array.from({length:seeds},(_,i)=>hero(scene,i));
  const out=[];
  for(const ids of orders().filter((_,i)=>i%step===0)){
    let wins=0,turns=0,progress=0,hp=0;
    for(const [i,s] of bases.entries()){
      const [w,t,p,h]=fight(s,scene,ids,i);
      wins+=w;turns+=w*t;progress+=p;hp+=h;
    }
    // The last two columns are mean progress and remaining HP in basis points.
    out.push([ids,wins,turns,Math.round(progress*10000/seeds),Math.round(hp*10000/seeds)]);
  }
  return {scene,seeds,out};
}
module.exports={harness,orders,run};
if(require.main===module)console.log(JSON.stringify(run(process.argv[2]||'.',+process.argv[3]||0,+process.argv[4]||10,+process.argv[5]||1)));
