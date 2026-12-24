'use strict';
// Generate identical traces on two checkouts. Copy this and power-calibration.cjs
// to V20.86/tests, run each in its own Node process, and compare the JSONL files.
// A display estimate is deliberately requested during every new-version fight.
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {sample}=require('./power-calibration.cjs');
const {endgame}=require('./endgame.cjs');
const B=G.Bonds;
function checkUI(s){
  if(!G.displayStats)return;
  const before=JSON.stringify(s);
  assert.ok(G.displayStats(s).power>0);
  assert.equal(JSON.stringify(s),before);
}
function trace(kind,id,s,run){
  const hash=createHash('sha256');
  const log=o=>hash.update(JSON.stringify(o)+'\n');
  log(s);
  log(G.stats(s));
  checkUI(s);
  run(log);
  log(s);
  console.log(JSON.stringify([kind,id,hash.digest('hex')]));
}
function solo(kind,id,s,start,seed){
  trace(kind,id,s,log=>{
    const random=rng(seed);s.repeat=false;
    assert.equal(start(),'');
    log(s.run);
    for(let j=0;s.run&&j<5000;j++){
      if(j%10===0)checkUI(s);
      const ev=G.advance(s,s.clock+350,random);
      log([ev,s.run?.hp,s.run?.enemy,s.run?.fighter.seed,s.run?.turn]);
    }
    assert.equal(s.run,null);
  });
}
function run(n){
  for(let z=0;z<10;z++)for(let t=0;t<4;t++)for(let i=1;i<=n;i++){
    const s=sample(z,t,i+5000);
    solo('dungeon',[z,t,i],s,()=>G.start(s,z,t),i*9259+382);
  }
  for(let i=1;i<=n;i++){
    const base=endgame(i);
    base.kills=i*1393;
    if(i%2)base.active.push(1);
    for(const size of [2,5]){
      const s=structuredClone(base);
      for(const id of [20,2,0,5].slice(0,size-1)){
        if(!s.bonds?.people[id])B.meet(s,id);
        Object.assign(s.bonds.people[id],{lv:s.lv,chapter:3,points:id===20?815:200});
        assert.ok(B.join(s,id));
      }
      for(const [kind,id] of [...B.worldIds.map(id=>[0,id]),[1,7],[2,7],[3,20]]){
        const copy=structuredClone(s);
        copy.equip.forEach(g=>g.forge=i%13);
        trace(['boss','expedition','alliance','duel'][kind],[i,size,id],copy,log=>{
          if(B.huntInfo&&(kind===1||kind===2))require('./legacy-party.cjs')(G,copy,kind);
          else assert.ok(B.begin(G,copy,kind,id));
          const m=copy.bonds.raid;
          log(m);checkUI(copy);
          while(B.turn(G,copy,false,log))if(m.turn%5===0)checkUI(copy);
          assert.ok(m.status);
        });
      }
    }
    for(const to of [6,7,8]){
      const s=structuredClone(base);s.lv=to*9-1;s.xp=G.need(s.lv);
      solo('trial',[i,to],s,()=>G.startTrial(s,to),i*79);
    }
    const tower=structuredClone(base);tower.paths.floor=i*7%81;
    solo('tower',i,tower,()=>G.startTower(tower),i*47);
    const vow=structuredClone(base),chapter=i%9;vow.road.marks[chapter]=7;
    solo('vow',i,vow,()=>G.startVow(vow,chapter),i*17);
    const auto=structuredClone(base);
    trace('offline',i,auto,log=>{
      auto.repeat=true;
      assert.equal(G.start(auto,9,i%4),'');
      log(G.advance(auto,auto.clock+1800000,rng(953*i),{offline:true}));
      checkUI(auto);log(G.gearAdvice(auto).best);log(G.recycleList(auto));
      log(G.equipAll(auto));
    });
  }
}
if(require.main===module)run(Number(process.argv[2]||50));
