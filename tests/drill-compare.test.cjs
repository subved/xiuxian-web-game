'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid}=require('./game-ui.cjs'),B=G.Bonds;
function hero(lv=80,party=[0,2,5,7]){
  const s=role(lv);
  s.clock+=3600000;G.join(s,0);
  for(const id of party){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{chapter:3,points:450,skill:3,gear:2,lv:Math.max(0,lv-2)});
    assert.ok(B.join(s,id));assert.ok(B.plan(s,id,0));
  }
  return s;
}
function world(s,id,allowed){
  const p=ui({[key]:JSON.stringify(s)},allowed);
  p.click('#worldHome');
  if(!s.bonds?.raid){p.click('worldList');p.click('pickWorld',id)}
  return p;
}
const get=(p,q)=>p.document.querySelector(q);
const readTable=p=>[...get(p,'#popup .yProbe').querySelectorAll('tbody tr')].map(row=>
  [...row.querySelectorAll('td')].map(el=>el.textContent));
const fmt=i=>Math.floor(i).toLocaleString('en-US');
function checkSide(table,col,base,target,auto,plans){
  const copy=structuredClone(base);copy.bonds.raid=null;
  B.setBossPlan(copy,0,auto);
  if(plans)copy.bonds.party.forEach((id,i)=>B.plan(copy,id,plans[i]));
  assert.ok(B.begin(G,copy,0,target,0,true));
  const m=copy.bonds.raid;
  while(B.turn(G,copy)){}
  assert.equal(table[0][col],(m.status===1?'胜利':'未能取胜')+' · '+m.turn+' 轮');
  assert.equal(table[1][col],fmt(B.damageTotal(m)));
  const records=m.legend?.omens?.records||[];
  assert.equal(table[4][col],records.length?records.filter(e=>e.broken).length+' / '+records.length:'未触发');
  assert.equal(table[5][col],fmt(records.reduce((v,e)=>v+e.lost,0)));
}
test('八位首领对比按当前存档建立独立试阵，不计任务、消耗或奖励，修改仅涉及一人',()=>{
  for(const id of B.worldIds){
    const s=hero();s.bonds.worldDay=B.bossDay(s);s.bonds.worldUsed=B.worldLimit;
    const p=world(s,id),before=p.state();
    const intro=get(p,'#sheet .yBreakBook').textContent;
    assert.ok(intro.includes(B.specialText(id)));
    assert.match(intro,/第 6 轮 20%.*第 11 轮 15%.*第 15 轮 25%.*第 20 轮 20%.*第 24 轮 30%.*第 28 轮 25%/);
    assert.equal(B.worldRemaining(before),0);
    assert.equal(get(p,'[data-a=y-prep]').disabled,true);
    p.click('compareDrill',id);
    assert.match(get(p,'#popup').textContent,/不扣次数/);
    assert.match(get(p,'#popup .yProbe table').textContent,/追加损血/);
    p.click('probeMode',0);p.click('probeAlly',2);p.click('probePlan',4);
    const table=readTable(p);
    checkSide(table,0,before,id,false);checkSide(table,1,before,id,false,[0,0,4,0]);
    assert.match(get(p,'.yProbeChanges').textContent,/秦岳.*集火首领 → 半血救援/);
    p.click('probeMode',1);
    checkSide(readTable(p),1,before,id,true);
    p.click('probeMode',0);
    assert.deepEqual(readTable(p),table);
    p.click('close');assert.deepEqual(p.state(),before);
    assert.equal(B.worldRemaining(p.state()),0);
  }
});
test('对比后采用只改战术，下一次免费试阵才生效，不动七宿开关',()=>{
  const s=hero();B.setBossPlan(s,4,true);
  const p=world(s,4),before=p.state();
  p.click('compareDrill',4);p.click('probeMode',0);p.click('probeAlly',1);p.click('probePlan',5);
  p.click('useProbe');
  B.plan(before,2,5);
  assert.deepEqual(p.state(),before);
  assert.equal(get(p,'#popup').open,false);
  p.click('rehearse',4);p.click('sim',4);
  assert.deepEqual(p.state().bonds.raid.team.slice(1).map(u=>u.plan),[0,5,0,0]);
  assert.equal(get(p,'#sheet [data-a=y-compareDrill]'),null);
  watchRaid(p);
  const finished=p.state();
  p.click('compareDrill',4);p.click('probeMode',1);
  checkSide(readTable(p),1,finished,4,true);
  assert.deepEqual(p.state(),finished);
  p.click('useProbe');
  B.setBossPlan(finished,0,true);
  assert.deepEqual(p.state(),finished);
  p.click('finish');
  assert.equal(B.usesBossPlan(p.state(),0),true);
  assert.equal(B.usesBossPlan(p.state(),4),true);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
});
test('对比取消不影响两人已结算的正式战报，自动布阵预览不写入手动偏好',()=>{
  const s=hero(18,[2]);B.setBossPlan(s,0,true);
  const p=world(s,8);
  p.click('prep',8);p.click('begin',8);watchRaid(p);
  const before=p.state();assert.equal(B.worldRemaining(before),B.worldLimit-1);
  p.click('compareDrill',8);p.click('probeMode',0);p.click('probePlan',4);
  const rows=readTable(p);
  checkSide(rows,0,before,8,true);checkSide(rows,1,before,8,false,[4]);
  p.click('#popup .cross');
  assert.deepEqual(p.state(),before);p.click('finish');
  assert.equal(B.worldRemaining(p.state()),B.worldLimit-1);
});
test('境界或组队条件不符不能试阵，采用时存档不可写会还原布阵与个人战术',()=>{
  const newbie=world(hero(9),6);
  assert.equal(get(newbie,'[data-a=y-compareDrill]').disabled,true);
  const solo=world(hero(18,[]),8);
  assert.equal(get(solo,'[data-a=y-compareDrill]'),null);
  let writable=true;
  const s=hero();B.setBossPlan(s,0,true);
  const p=world(s,0,k=>k!==key||writable),before=p.state();
  p.click('compareDrill',0);p.click('probeMode',0);p.click('probePlan',4);
  writable=false;p.click('useProbe');
  assert.match(get(p,'#popup').textContent,/存档写入失败/);
  writable=true;p.click('close');p.click('page',3);
  assert.deepEqual(p.state().bonds,before.bonds);
});
test('自动布阵中改一人按有效战术对照，采用时提示并保存一致的阵容，阵外道友不受影响',()=>{
  const s=hero();B.setBossPlan(s,0,true);
  const p=world(s,0),before=p.state(),plans=B.bossPlans(before,0,0).slice();
  p.click('compareDrill',0);p.click('probeMode',0);p.click('probeAlly',1);
  plans[1]=plans[1]===6?5:6;
  p.click('probePlan',plans[1]);
  const notice=get(p,'.yProbe>small').textContent;
  assert.match(notice,/切回个人偏好/);
  const b=before.bonds;
  for(const [j,id] of b.party.entries())if(b.strategy[id]!==plans[j]){
    assert.ok(notice.includes(B.roster[id].name));assert.ok(notice.includes(B.strategies[plans[j]]));
  }
  checkSide(readTable(p),0,before,0,true);
  checkSide(readTable(p),1,before,0,false,plans);
  assert.deepEqual(p.state(),before);
  p.click('useProbe');
  B.setBossPlan(before,0,false);b.party.forEach((id,j)=>B.plan(before,id,plans[j]));
  assert.deepEqual(p.state(),before);
  p.click('rehearse',0);p.click('sim',0);
  assert.deepEqual(p.state().bonds.raid.team.slice(1).map(u=>u.plan),plans);
});
test('推演期间独立秘境继续，重新选择同一阵容时初始随机流与战果保持不变',()=>{
  const s=hero();
  assert.equal(G.start(s,0),'');s.run.enemy=1;
  const p=world(s,6);
  const before=p.state();
  p.click('compareDrill',6);p.click('probeMode',0);p.click('probePlan',3);
  const first=readTable(p);
  p.step(8000);p.click('probePlan',4);p.click('probePlan',3);
  assert.ok(p.state().kills>before.kills);
  assert.deepEqual(readTable(p),first);
  checkSide(first,0,before,6,false);checkSide(first,1,before,6,false,[3,0,0,0]);
  assert.equal(p.state().bonds.raid,null);
});
test('天龙试阵出战前说明两种破法，观战进度与重进、战报和战况共用同一场记录',()=>{
  const p=world(hero(),6);
  assert.match(get(p,'#sheet .yBreakBook').textContent,/混沌灭世.*或.*出招前两轮.*免除本次专属技能，不增加伤害.*常规攻击后施放「混沌灭世」.*合击、封招无法拦下/s);
  assert.doesNotMatch(get(p,'#sheet .yBreakBook').textContent,/首领承伤 \+20%/);
  p.click('rehearse',6);
  assert.equal(get(p,'#popup .yBreakBook').textContent,get(p,'#sheet .yBreakBook').textContent);
  assert.match(get(p,'#popup .yRaidRules').textContent,/第 6、11、15、20、24、28 轮判定破招，未破时施放专属技能/);
  p.click('sim',6);
  const cue=()=>get(p,'#sheet #yOmen');
  assert.ok(cue().hidden);
  for(let i=1;i<=6;i++){
    p.step(2700);
    const saved=p.state().bonds.raid;
    assert.equal(saved.turn,i);
    assert.equal(cue().innerHTML,B.breakLive(saved));
    if(i===3){
      assert.match(cue().textContent,/第 6 轮.*混沌灭世.*全队 20%/);
      assert.ok(cue().textContent.includes(B.specialText(6)));
    }
    if(i===4){
      const now=cue().textContent;
      assert.match(now,/\d+\/\d+/);
      p.click('page',4);
      assert.equal(get(p,'#sheet [data-a=y-compareDrill]'),null);
      p.click('page',7);
      assert.equal(cue().textContent,now);
    }
  }
  assert.match(cue().textContent,/已破招|未破/);
  watchRaid(p);
  assert.ok(cue().hidden);
  const done=p.state().bonds.raid,summary=B.breakSummary(done);
  assert.ok(get(p,'#sheet .yReview').textContent.includes(summary));
  const lines=get(p,'#sheet .yReview details').querySelectorAll('p');
  assert.equal(lines.length,done.legend.omens.records.length);
  done.legend.omens.records.forEach((r,i)=>{
    assert.ok(lines[i].textContent.includes('第 '+r.round+' 轮「混沌灭世」'));
    if(!r.broken)assert.ok(lines[i].textContent.includes(B.effectText(done,r)));
  });
  p.click('details');
  assert.ok(get(p,'#popup .yReview').textContent.includes(summary));
  assert.deepEqual(p.state().bonds.raid,done);
});
test('七宿结算和战况使用七宿复盘，不显示世界首领的试阵入口或重击预告',()=>{
  const s=hero(),target=B.huntInfo(s).id,p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('#sheet .yPartyCards [data-a=y-starHunt]');
  p.click('starStart',target);watchRaid(p);
  const m=p.state().bonds.raid;
  assert.equal(get(p,'#sheet [data-a=y-compareDrill]'),null);
  assert.ok(get(p,'#sheet #yOmen').hidden);
  assert.ok(get(p,'#sheet .yReview').textContent.includes(B.breakSummary(m)));
  p.click('details');
  assert.ok(get(p,'#popup .yReview').textContent.includes(B.breakSummary(m)));
  assert.deepEqual(p.state().bonds.raid,m);
});
