'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {completeRaid,watchRaid,G,role,ui,key}=require('./game-ui.cjs'),{Bonds:B,X}=G;
const reload=s=>G.restore(JSON.stringify(s));
function team(n=2,first=0){
  const s=role(80);s.xp=0;
  for(const id of [first,2,5,7].slice(0,n-1)){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:210,chapter:3});assert.ok(B.join(s,id));
  }
  return s;
}
function trial(id,size=2,first=0){
  const s=team(size,first);assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;m.auto=false;
  for(const u of m.team){u.atk=1;u.hp=u.max=1e7;u.def=0}
  return s;
}
function lower(m,pct){
  const loss=m.hp-Math.floor(m.max*pct/100);
  assert.ok(loss>=0);m.teamDamage+=loss;m.team[0].dealt+=loss;m.hp-=loss;
}
function tick(s){
  let event;assert.ok(B.turn(G,s,false,x=>event=x));
  assert.equal(s.bonds.raid.teamDamage,s.bonds.raid.team.reduce((n,u)=>n+u.dealt,0));
  return event;
}
test('八位首领十六种绝招，二至五人血量与攻击相同，跨两道血线先预告再逐轮施放',()=>{
  assert.deepEqual(B.thresholds,[65,30]);
  const seen=new Set();
  for(const id of B.worldIds){
    const moves=B.bossMoves(id);assert.equal(moves.length,2);
    for(const move of moves)seen.add(move.name);
    for(const size of [2,3,4,5]){
      let s=trial(id,size),m=s.bonds.raid;
      assert.equal(m.power,B.worldPower(id));assert.ok(m.power>B.previousWorldPower(id));
      assert.equal(m.max,B.worldHP(id));assert.equal(B.chargedMove(m),undefined);
      // Isolate the V20.97 charge queue, without the later two-turn escape.
      delete m.oath;
      lower(m,29);
      assert.equal(tick(s).technique,undefined);
      assert.deepEqual([m.moves.reached,m.moves.used],[2,0]);
      for(const k of [0,1]){
        s=reload(s);m=s.bonds.raid;
        assert.equal(B.chargedMove(m).name,moves[k].name);
        const round=tick(s),c=round.technique;
        assert.deepEqual([c.index,c.name,c.blocked],[k,moves[k].name,false]);
        assert.equal(m.moves.used,k+1);
        if(k===0){
          if(id===0)assert.ok(m.minions);
          if(id===1){
            assert.equal(round.steps.find(a=>a.kind==='boss').view.team[0].frozen,1);
            // A healer acting after the boss can already have lifted the ice.
            assert.equal(m.team[0].frozen,size===3||size===5?0:1);
          }
          if(id===4){assert.equal(m.legend.phase,1);assert.equal(m.shield,0)}
          if(id===5)assert.equal(m.charge,1);
          if(id===8)assert.equal(m.bleed.turns,2);
        }
      }
      assert.equal(B.chargedMove(m),undefined);
      assert.equal(tick(s).technique,undefined);
      assert.deepEqual(reload(s),s);
      completeRaid(s);assert.equal(s.bonds.medals,0);assert.equal(s.bonds.worldDay,-1);
    }
  }
  assert.equal(seen.size,16);
});
test('伤害实际扣到本体才越线，回血不重置，最后一击不会触发临死反击',()=>{
  const s=trial(6),m=s.bonds.raid;
  lower(m,66);m.shield=1e6;
  tick(s);assert.equal(m.moves.reached,0);
  m.shield=0;lower(m,65);tick(s);assert.equal(m.moves.reached,1);
  m.hp=m.max;assert.equal(tick(s).technique.index,0);
  lower(m,60);assert.equal(tick(s).technique,undefined);assert.equal(m.moves.reached,1);
  m.team[0].atk=m.max;
  const ev=tick(s);assert.ok(ev.defeated);assert.equal(ev.technique,undefined);
  assert.equal(B.chargedMove(m),undefined);
  assert.ok(ev.actors.every(a=>a.taken===0));
});
test('旧版朱雀涅槃前记下血线，回复后跨过同一血线也不会重复释放',()=>{
  let s=trial(2);const m=s.bonds.raid;delete m.oath;delete m.legend;
  lower(m,20);tick(s);
  assert.ok(m.hp>m.max*.3);assert.equal(m.phase,1);assert.equal(m.moves.reached,2);
  s=reload(s);tick(s);tick(s);
  lower(s.bonds.raid,28);tick(s);tick(s);assert.equal(tick(s).technique,undefined);
  assert.equal(s.bonds.raid.moves.used,2);
});
test('天威优先，绝招顺延。合击只打断当前绝招，中途读档不丢下一招',()=>{
  let s=trial(6),m=s.bonds.raid;
  for(let i=0;i<3;i++)tick(s);
  lower(m,29);tick(s);assert.ok(B.surgeAt(m));
  assert.equal(tick(s).technique,undefined);
  assert.equal(m.moves.used,0);assert.ok(m.logs.some(x=>x.includes('天威降临')));
  assert.equal(tick(s).technique,undefined); // 6: break, leaving both gates queued
  assert.equal(m.moves.used,0);assert.equal(m.legend.omens.records.length,1);
  m.charge=0;
  const control=reload(s),armed=tick(control);
  assert.equal(armed.technique.blocked,false);
  m.charge=3;s=reload(s);m=s.bonds.raid;assert.equal(B.turn(G,s,true),false);const block=tick(s);
  assert.ok(block.technique.blocked);
  assert.ok(block.actors[0].taken<armed.actors[0].taken);
  assert.deepEqual([m.moves.broken,m.moves.used,m.charge],[1,1,1]);
  assert.equal(B.chargedMove(m).name,'灭世龙息');
  assert.equal(tick(s).chargeMove.kind,'strike'); // 8: fixed lock
  assert.equal(tick(s).technique,undefined); // 9: 天威
  assert.equal(m.moves.used,1);
  m.charge=0;
  const last=tick(s);assert.equal(m.turn,10);assert.ok(last.technique.all);assert.ok(last.actors.every(a=>a.hit));
  assert.deepEqual(reload(s),s);
});
test('合击仍可打断冻结，旧版战斗的单次封招仍可打断吸血',()=>{
  const s=trial(1),m=s.bonds.raid;lower(m,64);tick(s);m.charge=3;m.auto=true;
  assert.equal(tick(s).technique.blocked,true);assert.equal(m.team[0].frozen,0);
  const older=trial(3,2,6);delete older.bonds.raid.oath;delete older.bonds.raid.legend;older.bonds.raid.rules=70;older.bonds.raid.power=B.v74WorldPower(3);
  const t=reload(older),r=t.bonds.raid;
  lower(r,29);tick(t);tick(t);
  // 洛凝月在第三轮施法封招。
  const ev=tick(t);assert.ok(ev.stopped);assert.ok(ev.technique.blocked);
  assert.ok(ev.actors.every(a=>a.taken===0));assert.equal(r.moves.broken,1);
});
test('旧规则 56 按原攻击续战，没有补发招式，试剑台和变阵也没有首领血线',()=>{
  for(const id of B.worldIds){
    const s=trial(id),m=s.bonds.raid;
    delete m.oath;delete m.legend;m.rules=56;m.cap=15;m.max=m.hp=B.previousWorldHP(id);m.power=B.previousWorldPower(id);delete m.moves;
    lower(m,25);const t=reload(s);
    for(let k=0;k<4;k++)assert.equal(tick(t).technique,undefined);
    assert.deepEqual(reload(t),t);
    t.bonds.raid.power=B.worldPower(id);assert.throws(()=>reload(t));
  }
  const s=team();require('./legacy-party.cjs')(G,s,1);assert.equal(s.bonds.raid.moves,undefined);
  s.bonds.raid=null;s.paths.floor=81;
  assert.ok(B.begin(G,s,0,4,0,true,0));assert.equal(s.bonds.raid.moves,undefined);
});
test('世界首领保留战丹倍率，流派和功法在开战时确定，拒绝损坏的招式进度',()=>{
  const base=team();base.paths.eggs[0]=1;X.act(base,'hatch',0,()=>.4);
  for(let id=0;id<5;id++){
    const s=structuredClone(base);s.paths.style=id;s.paths.mastery[id]=10;
    const t=structuredClone(s);t.paths.medicine[6]=1;assert.equal(X.drink(t,6),'');
    for(const a of [s,t])assert.ok(B.begin(G,a,0,6,0,true));
    assert.ok(s.bonds.raid.pet>0);assert.equal(t.bonds.raid.pet,2*s.bonds.raid.pet);
    const copy=reload(t);copy.paths.style=-1;copy.active=[];
    for(let n=0;n<3;n++){tick(t);tick(copy)}
    assert.deepEqual(t.bonds.raid,copy.bonds.raid);
  }
  const s=trial(6);
  for(const o of [{reached:3},{used:1},{broken:1}]){
    const bad=structuredClone(s);Object.assign(bad.bonds.raid.moves,o);assert.throws(()=>reload(bad));
  }
});
test('拒绝损坏的流派及灵宠快照',()=>{
  for(const o of [{style:5},{pet:-1},{gold:1}]){
    const bad=trial(6);Object.assign(bad.bonds.raid.magic.kit,o);assert.throws(()=>reload(bad));
  }
});
test('出战预览、气血刻度、蓄势文本、自动打断和战报一致',()=>{
  const p=ui({[key]:JSON.stringify(team())});
  p.click('#nav-party');p.click('page',4);p.click('rehearse',6);
  assert.match(p.document.querySelector('#popup').textContent,/65%.*惊雷锁魄.*30%.*灭世龙息/);
  const s=trial(6),m=s.bonds.raid;lower(m,60);tick(s);m.charge=3;
  const q=ui({[key]:JSON.stringify(s)});
  q.click('#nav-party');q.click('page',7);
  assert.equal(q.document.querySelectorAll('.yGates>b').length,2);
  for(const action of ['run','step','combo','quit','surrender','fast','tactic']){
    assert.equal(q.document.querySelector('[data-a=y-'+action+']'),null);
  }
  assert.match(q.document.querySelector('#yTell').textContent,/惊雷锁魄.*将自动合击打断/);
  q.step(2600);assert.equal(q.state().bonds.raid.moves.broken,1);
  watchRaid(q);
  assert.equal(q.document.querySelector('.yControls .yStats'),null);
  q.click('details');
  assert.ok(q.document.querySelector('#popup .yStats'));
  assert.match(q.document.querySelector('#popup .yReport').textContent,/首领绝招.*成功施放 0 次.*被打断 1 次.*已蓄势未出手 0 次/);
});

test('新版续战显示已锁定的道友，切换观战模式、收起和重进不改变战果',()=>{
  const s=trial(3,5),m=s.bonds.raid;
  delete m.legend.omens; // Resume a pre-132 snapshot, skipping round six.
  m.turn=6;m.team[2].healed=100000;tick(s);
  assert.deepEqual(m.moves.lock,[2]);
  const expected=structuredClone(s);completeRaid(expected);
  const store={[key]:JSON.stringify(s)},p=ui(store);
  p.click('#worldHome');
  const find=selector=>p.document.querySelector(selector);
  assert.ok(find('#sheet.yBossScreen #allianceStage.yWorldStage'));
  assert.match(find('#yTell').textContent,/冥王夺魄.*苏晚棠/);
  assert.equal(find('#yWard').hidden,false);
  assert.match(find('.yLineup .locked').textContent,/苏晚棠/);
  assert.equal(p.document.querySelectorAll('.yLineup .locked').length,1);
  p.click('pace');p.click('page',4);
  assert.equal(find('#sheet.yBossScreen'),null);
  p.step(5000);
  assert.deepEqual(p.state().bonds.raid,m);
  const q=ui(store);q.click('#worldHome');
  assert.match(q.document.querySelector('#yTell').textContent,/冥王夺魄.*苏晚棠/);
  watchRaid(q);
  assert.deepEqual(q.state().bonds.raid,expected.bonds.raid);
  q.click('details');
  assert.match(q.document.querySelector('#popup').textContent,/杀招.*余招.*抵挡封招/s);
  q.click('#popup .cross');
  q.click('finish');assert.equal(q.document.querySelector('#sheet.yBossScreen'),null);
});

test('进行中的 70 版首领战不显示新抗封、定时杀招或新版全屏控件',()=>{
  const s=trial(6),m=s.bonds.raid;delete m.oath;delete m.legend;m.rules=70;m.power=B.v74WorldPower(6);m.turn=7;
  const p=ui({[key]:JSON.stringify(s)});p.click('#worldHome');
  assert.ok(p.document.querySelector('#allianceStage'));
  assert.equal(p.document.querySelector('.yBossScreen,#yWard,[data-a=y-pace]'),null);
  p.step(2600);
  assert.equal(p.state().bonds.raid.turn,8);
  assert.equal(p.state().bonds.raid.moves.strikeCast,undefined);
});
