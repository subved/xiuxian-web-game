'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G}=require('./game-ui.cjs'),{loadout}=require('./progression.cjs'),{endgame}=require('./endgame.cjs');
const {Bonds:B,Voyage:D,Atlas:A}=G;
const kinds=['hunt','surge','grotto','mutant'];
function ready(s,id,level=s.lv,gear=0,skill=1){
  s.clears.fill(3);s.paths.depths.fill(3);
  B.meet(s,id);
  Object.assign(s.bonds.people[id],{lv:level,points:800,chapter:3,gear,skill});
  A.handle(s,'join',id);
  return s;
}
function trial(s,z,tier,kind,variant=0){
  const o=D.prepare(G,s,{zone:z,buddy:A.follow(s),preset:1,tier,encounter:kind,variant});
  return B.duoRun(G,s,o);
}
test('普通十站 · 五宗同级入境有胜有负，随行者养成仍有价值',()=>{
  let same=0,behind=0,late=0;
  for(let z=0;z<10;z++){
    let wins=0;
    for(let i=1;i<=30;i++){
      const s=ready(loadout(z,(i-1)%5,i,0,'all'),20),r=trial(s,z,0);
      wins+=+r.win;late+=+(r.win||r.stop>=7);
      s.bonds.people[20].lv=Math.max(0,s.lv-6);
      behind+=+trial(s,z,0).win;
    }
    assert.ok(wins>=3&&wins<=27,G.zones[z].name+' 普通胜场 '+wins+'/30');
    same+=wins;
  }
  assert.ok(same>=100&&same<=200&&same-behind>=30,{same,behind});
  assert.ok(late>=240,'多数完整阵容能走到断索或终站');
});
test('四档逐级加压，普通短奇遇及炼狱十站与旧战斗逐帧相同',()=>{
  for(let z=0;z<10;z++){
    const s=ready(endgame(5),20,80,10,5);
    for(const kind of [undefined,...kinds]){
      let previous=0;
      for(let tier=0;tier<4;tier++){
        const o=D.prepare(G,s,{zone:z,buddy:20,preset:1,tier,encounter:kind,variant:1});
        const snapshot=B.duoSnapshot(G,s,o),r=B.duoRun(G,s,{...o,snapshot});
        const hp=r.frames[0].total;
        assert.ok(hp>previous);previous=hp;
        if(tier===(kind?0:3)){
          delete snapshot.base.rules;
          assert.deepEqual(B.duoRun(G,s,{...o,snapshot}),r);
        }
      }
    }
  }
});
test('太初雷狱 · 神装队能胜四类炼狱奇遇并看到关键招式，装备不足仍可能失败',()=>{
  const s=ready(endgame(5),20,80,10);
  // Compare a +12 trial with the +21 道纹 build used for the full run and replays.
  for(const g of s.equip)g.mark=G.Temper.markAt(g.forge);
  for(const kind of kinds)assert.equal(trial(s,9,3,kind).win,kind!=='mutant',kind);
  for(const g of s.equip){g.forge=21;g.mark=G.Temper.markAt(g.forge)}
  assert.equal(G.start(s,9,3),'');
  const run=structuredClone(s.run);
  for(const [kind,signature] of [['hunt','穿林突袭'],['surge','群妖齐啸'],['mutant','天雷贯鼓'],['grotto','泉涌']]){
    const {entry,frames}=D.depart(G,s,{zone:9,buddy:20,preset:1,encounter:kind,variant:0},false,true);
    assert.equal(entry.o.tier,3);
    assert.ok(entry.win,kind);
    assert.ok(frames.some(f=>f.log.some(l=>l.includes(signature))),signature);
    const steps=frames.flatMap((f,i)=>D.expandRound(G,entry,f,i)?.steps||[]);
    for(const slot of [0,1])assert.ok(steps.some(a=>a.slot===slot&&a.damage>0));
    assert.ok(steps.some(a=>a.legendName===signature));
    const restore=G.restore(G.packSave(JSON.stringify(s)));
    assert.deepEqual(D.unpack(D.book(restore).recent[0].history),frames);
  }
  assert.deepEqual(s.run,run);
  assert.equal(D.book(s).serial,0);
  const early=ready(loadout(9,0,1,0,'all'),20);
  assert.equal(trial(early,9,3,'mutant').win,false);
});
test('旧战报拿现在试仍使用旧敌人，换路线、换装备和查看收藏不追发奖励',()=>{
  const s=ready(endgame(4),20,80,10,5);
  const old={...G,Bonds:{...B,duoSnapshot(...args){
    const snap=B.duoSnapshot(...args);
    delete snap.base.rules;return snap;
  }}};
  const {entry,frames}=D.depart(old,s,{zone:7,buddy:20,preset:1,tier:1});
  assert.ok(D.pin(s,entry.serial));
  const loaded=G.restore(G.packSave(JSON.stringify(s))),saved=D.book(loaded).saved[7];
  assert.deepEqual(D.unpack(saved.history),frames);
  assert.notEqual(trial(loaded,7,1).frames[0].total,frames[0].total);
  assert.deepEqual(D.compare(G,loaded,saved,'current').frames,frames);
  loaded.bonds.people[20].gear=0;
  const before=structuredClone(loaded);
  for(const choice of ['route','current']){
    const r=D.compare(G,loaded,saved,choice);
    assert.equal(r.frames[0].total,frames[0].total);
    if(choice==='current')assert.notEqual(r.frames[0].max[1],frames[0].max[1]);
  }
  assert.deepEqual(loaded,before);
});
