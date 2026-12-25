'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {completeRaid,expireRaid,watchRaid,G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function team(size=2,lv=18){
  const s=role(lv);s.xp=0;
  for(const i of [0,2,5,7].slice(0,size-1)){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:210,chapter:3});assert.ok(B.join(s,i));
  }
  return s;
}
test('八位共用次数，狼王从筑基起开放，金狮不占首领位置，人数不改变气血与奖励',()=>{
  assert.deepEqual(B.worldIds,[8,0,1,2,3,4,5,6]);
  assert.ok(B.lock(team(2,8),0,8));assert.ok(B.lock(team(1,9),0,8));
  for(const size of [2,3,4,5]){
    const s=team(size,9);
    assert.equal(B.lock(s,0,8),'');assert.ok(B.lock(s,0,0));assert.ok(B.lock(s,0,7));
    assert.ok(B.begin(G,s,0,8));
    const m=s.bonds.raid;assert.equal(m.team.length,size);
    assert.equal(m.max,B.worldHP(8));
    m.team[0].atk=1e6;B.turn(G,s);
    assert.equal(m.teamDamage,m.max);assert.equal(m.status,1);
    const b=reload(s).bonds;
    assert.deepEqual([b.medals,b.shards,b.victories,b.wolfBest],[11,4,128,1]);
    s.bonds.raid=null;s.lv=80;
    assert.equal(B.worldRemaining(s),2);
    for(const id of B.worldIds)assert.equal(B.lock(s,0,id),'');
    assert.ok(B.begin(G,s,0,8,0,true));completeRaid(s);
    assert.deepEqual([s.bonds.medals,s.bonds.shards],[11,4]);
  }
});
test('八位世界首领同一血量与攻击，2～5 人均可试阵，血量超过旧满队两倍，威压分段提高',()=>{
  for(const k of B.worldIds){
    const base=1.099**B.bossLevel(k);
    assert.ok(B.worldHP(k)>6*Math.round(base*(k===8?1180:1580+k*75)));
    assert.ok(B.worldPower(k)>Math.round(base*(k===8?30:38)));
    for(const size of [2,3,4,5]){
      const s=team(size,80);assert.ok(B.begin(G,s,0,k,0,true));
      const m=s.bonds.raid;
      assert.deepEqual([m.max,m.hp,m.power,m.cap],[B.worldHP(k),B.worldHP(k),B.worldPower(k),30]);
      for(const u of m.team){u.atk=1;u.hp=u.max=1e7}
      while(m.turn<11)assert.ok(B.turn(G,s));
      assert.deepEqual(m.logs.filter(x=>x.includes('威压')).map(x=>x.match(/\d+%/)[0]),['30%','15%']);
      assert.deepEqual(reload(s).bonds.raid,m);
    }
  }
});
test('旧双人战斗带应变功法续打，不重算血量、不重复扣次，新开试阵固定满血',()=>{
  const s=team();s.known.fill(1);s.active=[0,1];B.begin(G,s,0,0);
  const m=s.bonds.raid;m.cap=15;delete m.oath;delete m.legend;delete m.rules;delete m.moves;m.magic.reaction={id:2,when:3};
  m.max=Math.round(3*Math.round(1.099**18*1580)*.75);m.hp=m.max-100;
  m.teamDamage=m.team[0].dealt=100;m.power=Math.round(1.099**18*38);
  const t=reload(s),b=t.bonds;
  assert.deepEqual(b.raid.magic.active,[0,1,2]);assert.equal(b.raid.magic.reaction,undefined);
  assert.equal(b.raid.hp,m.hp);assert.equal(b.raid.max,m.max);
  B.turn(G,t);assert.ok(b.raid.teamDamage>=100);completeRaid(t);b.raid=null;
  assert.equal(B.worldRemaining(t),2);assert.ok(B.begin(G,t,0,0,0,true));
  assert.equal(b.raid.max,B.worldHP(0));
});
test('狼啸、撕咬和群攻可续打，伤害汇总包含同伴，未满队不按人头分奖',()=>{
  for(const size of [2,3,4,5]){
    let s=team(size,9);B.begin(G,s,0,8);
    for(const u of s.bonds.raid.team){u.max=u.hp=1e5;u.atk=10}
    for(let r=1;r<=6;r++){
      let event;assert.ok(B.turn(G,s,false,e=>event=e));s=reload(s);
      const m=s.bonds.raid;
      assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
      if(r===2)assert.ok(m.bleed);
      if(r===3){assert.ok(!m.bleed);assert.ok(event.actors.every(u=>u.hit))}
    }
    const m=s.bonds.raid;
    assert.ok(m.logs.some(a=>a.includes('群狼突袭'))&&m.logs.some(a=>a.includes('狼啸')));
    assert.ok(m.tally.uses);assert.ok(completeRaid(s));
    assert.equal(s.bonds.medals,2);assert.equal(s.bonds.shards,0);
  }
});
test('治疗后再次打出的本体伤害累计。打盾与树卫不计，合击、持续伤害计入，超时只发一次',()=>{
  let s=team();B.begin(G,s,0,0);
  for(const u of s.bonds.raid.team){u.max=u.hp=1e6;u.atk=240}
  let m=s.bonds.raid;m.shield=1e6;B.turn(G,s);
  assert.equal(m.teamDamage,0);m.shield=0;m.team[0].frozen=1;m.team[1].plan=1;m.minions=1e6;
  B.turn(G,s);assert.equal(m.teamDamage,0);
  m.team[1].plan=0;m.poison=3;m.burn=3;
  for(let k=0;k<6;k++){B.turn(G,s);s=reload(s)}
  m=s.bonds.raid;
  assert.ok(m.teamDamage>m.max-m.hp);
  assert.ok(m.tally.uses&&m.team[1].dealt>0);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  assert.ok(completeRaid(s));
  const expected=Math.floor(4*Math.min(m.teamDamage,m.max)/m.max);
  assert.deepEqual([s.bonds.medals,s.bonds.shards],[2*(1+expected),expected+(B.progress(m)>=.5?2:B.progress(m)>=.1?1:0)]);
  assert.equal(completeRaid(s),false);assert.deepEqual(reload(s),s);
});
test('旧版涅槃可使累计超过一条血，满额仍需击败才有首胜。承接历史战斗最高进度',()=>{
  const s=team(2,36);B.begin(G,s,0,2);
  const m=s.bonds.raid;delete m.oath;delete m.legend;m.team[1].atk=2*m.max;m.team[0].atk=100;
  // 沈清霜 now lands the first blow. The hero damages the reborn target.
  B.turn(G,s);
  assert.ok(m.hp>0&&m.teamDamage>m.max);assert.equal(B.progress(m),1);expireRaid(s);
  assert.deepEqual([s.bonds.medals,s.bonds.shards,s.bonds.victories],[26,6,0]);
  const old=team();B.begin(G,old,0,0);const prior=old.bonds.raid;
  prior.cap=15;delete prior.oath;delete prior.legend;delete prior.rules;delete prior.moves;delete prior.magic;delete prior.teamDamage;
  prior.hp=prior.max=3*Math.round(1.099**18*1580);prior.peak=7000;prior.earned=1;
  const t=reload(old);B.turn(G,t);
  const next=t.bonds.raid;
  assert.equal(next.teamDamage,7000+next.team.reduce((n,u)=>n+u.dealt,0));
  assert.deepEqual(reload(t),t);
});
test('世界首领主角锁定三门主动功法，刷新与改装不影响在途战斗，拒绝损坏的战斗记录',()=>{
  const s=team(2,27);s.known.fill(2);s.active=[12,13,2];
  B.begin(G,s,0,1);const t=reload(s);t.active=[6,9];
  const ids=[];
  for(let i=0;i<4;i++){
    B.turn(G,s,false,e=>ids.push(e.art));B.turn(G,t);
    assert.deepEqual(s.bonds.raid,reload(t).bonds.raid);
  }
  assert.deepEqual(ids.slice(0,3),[12,13,2]);
  for(const bad of [m=>m.magic.active=[1,1],m=>m.magic.cd[0]=99,m=>m.magic.weave.cold=2,
    m=>m.magic.active.push(1),m=>m.power++,m=>m.teamDamage=-1,m=>m.max++]){
    const x=structuredClone(s);bad(x.bonds.raid);assert.throws(()=>reload(x));
  }
});
test('界面两人可挑战狼王、查看累计伤害和战报，其他首领保持原顺序',()=>{
  const s=team(2,9),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('page',4);
  p.click('worldList');
  assert.deepEqual(Array.from(p.document.querySelectorAll('#popup [data-a=y-pickWorld]'),el=>+el.dataset.id),B.worldIds);
  p.click('pickWorld',8);
  p.click('prep',8);
  assert.match(p.document.querySelector('#popup').textContent,/出战阵容\s*2 \/ 5.*第 6 轮.*第 11 轮/s);
  assert.doesNotMatch(p.document.querySelector('#popup').textContent,/统一 100% 气血|奖励不分摊/);
  p.click('begin',8);watchRaid(p);
  assert.match(p.document.querySelector('#sheet').textContent,/全队累计伤害/);
  assert.equal(p.state().bonds.raid.team.length,2);
});
test('组队传递合参及剑影事件，读档后追击一次，动画信息不进入存档',()=>{
  const s=team(2,27);s.known.fill(2);s.active=[1,21,2];assert.ok(B.begin(G,s,0,1));
  const events=[],turn=x=>assert.ok(B.turn(G,x,false,e=>events.push(e)));
  turn(s);turn(s);assert.equal(events[1].arts.chain,'03');assert.equal(events[1].arts.link.name,'金生水');
  const t=reload(s);turn(t);turn(t);const m=t.bonds.raid;
  assert.equal(events[3].art,-1);assert.equal(events[3].arts.chain,'echo');
  assert.ok(m.logs.some(msg=>msg.includes('剑影追击')));
  assert.ok(!m.magic.weave.echo);assert.equal(m.arts,undefined);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  const invalid=structuredClone(t);invalid.bonds.raid.magic.weave.echo='yes';assert.throws(()=>reload(invalid));
  assert.deepEqual(reload(t).bonds.raid,m);
});

test('道友攻防气血只取自身境界，世界首领、七宿悬赏、通天塔变阵不受主角上下六重限制',()=>{
  // Current realm attack and defense/HP percentages, including the 4/7/9 jumps.
  const samples=[[0,100,100],[2,148,120],[3,178,135],[9,100,100],[15,238,180],[16,255,190],
    [62,240,215],[73,113,110],[74,126,120],[80,235,215]];
  for(const [lv,attack,body] of samples){
    const base=team(2,80);
    base.bonds.people[0].lv=lv;
    assert.equal(B.teamLevel(base,0),lv);
    const stat=({max,atk,def})=>({max,atk,def});
    const open=(hero,kind)=>{
      const s=structuredClone(base);s.lv=hero;
      if(kind==='tower'){
        s.paths.floor=81;
        assert.ok(B.begin(G,s,0,B.formations[0].boss,0,true,0));
      }else if(kind==='star')assert.ok(B.begin(G,s,4,B.huntInfo(s).id));
      else assert.ok(B.begin(G,s,0,8));
      const unit=s.bonds.raid.team[1];
      assert.equal(unit.hp,unit.max);
      assert.equal(B.teamLevel(s,0),lv);
      assert.deepEqual(reload(s).bonds.raid.team[1],unit);
      return stat(unit);
    };
    const reference=open(Math.max(lv,9),'world');
    const p=base.bonds.people[0],r=B.roster[0];
    const start=lv-lv%9,scale=1.13; // 85 + 19 aptitude + 5 favor + 4 skill
    const val=(n,pct)=>Math.round(n*1.099**start*pct/100*scale);
    assert.deepEqual(reference,{max:val(r.role===1?340:210,body),atk:val(26+2.5*start,attack),def:val(7,body)});
    const preview=B.companionStats(G,0,p);
    assert.equal(preview.percent,113);
    assert.deepEqual(reference,{max:preview.hp,atk:preview.atk,def:preview.def});
    for(const hero of [9,80])for(const kind of ['world','star','tower'])
      assert.deepEqual(open(hero,kind),reference);
  }
});
test('历史协战属性快照可续战，下一场按道友实际境界出战，独自切磋的对手保留原强度',()=>{
  for(const kind of [0,4]){
    const s=team(2,80),p=s.bonds.people[0];
    p.lv=74;
    const begin=t=>B.begin(G,t,kind,kind===0?6:B.huntInfo(t).id);
    assert.ok(begin(s));
    const {raid}=s.bonds,initial=structuredClone(raid.team[1]);
    p.lv=62; // Old battles could snapshot level 74 for a level 62 companion.
    const restored=reload(s);
    assert.equal(B.teamLevel(restored,0),62);
    assert.deepEqual(restored.bonds.raid,raid);
    assert.ok(B.turn(G,restored));assert.ok(B.turn(G,s));
    assert.deepEqual(restored.bonds.raid,s.bonds.raid);
    const next=team(2,80);next.bonds.people[0].lv=62;
    assert.ok(begin(next));
    for(const field of ['max','atk','def'])assert.ok(next.bonds.raid.team[1][field]<initial[field]);
  }
  const a=team(2,80),b=team(2,80);
  a.bonds.people[0].lv=62;b.bonds.people[0].lv=74;
  for(const s of [a,b])assert.ok(B.begin(G,s,3,0));
  assert.equal(a.bonds.raid.team.length,1);
  assert.equal(a.bonds.raid.max,b.bonds.raid.max);
  assert.equal(a.bonds.raid.power,b.bonds.raid.power);
});

test('道友按资质、好感分别取整，装备和专属每级各四点，双满共八十点',()=>{
  for(const r of B.roster){
    for(const points of [200,219,220,259,260,800,979,980,1000]){
      const read=(gear,skill)=>B.companionStats(G,r.id,{lv:0,gear,skill,points});
      const v=read(0,1),cap=read(10,10);
      assert.equal(v.aptitude,Math.round(r.apt/5));
      assert.equal(v.favor,Math.round(points/40));
      assert.equal(v.nextFavor,points<980?40*v.favor+20:null);
      assert.equal(v.percent,85+v.aptitude+v.favor+4);
      assert.equal(read(1,1).percent,v.percent+4);
      assert.equal(read(0,2).percent,v.percent+4);
      assert.equal(cap.percent,85+v.aptitude+v.favor+80);
      assert.equal(cap.hp,Math.round((r.role===1?340:210)*(cap.percent/100)));
    }
  }
});
test('赠装与精进预览和下一战一致，九级赠玄品、仙品只升一级，另计好感跨档',()=>{
  const s=team(2,80),a=s.bonds.people[0];
  Object.assign(a,{lv:0,skill:8,gear:9});s.bonds.shards=50;
  s.equip[0]=G.makeRelic(s,8,0,()=>.5);
  s.bag=[3,4].map(q=>G.makeGear(s,0,0,q,()=>.5));
  const p=ui({[key]:JSON.stringify(s)}),text=()=>p.document.getElementById('popup').textContent;
  p.click('#nav-bonds');p.click('profile',0);p.click('daily',12);
  assert.equal(text().match(/装备等级 \+1（9 → 10 级）/g).length,2);
  assert.doesNotMatch(text(),/装备等级 \+2/);
  assert.match(text(),/装备 \+4 个百分点，好感 \+1 个百分点/);
  p.click('equipAsk',s.bag[0].id);
  assert.match(text(),/好感 210 → 220 · 系数 177% → 182%/);
  assert.match(text(),/攻击 46 → 47.*防御 12 → 13.*气血 372 → 382/);
  p.click('equip',s.bag[0].id);
  assert.equal(p.state().bonds.people[0].gear,10);
  assert.equal(p.state().bonds.people[0].points,220);
  p.click('#nav-party');p.click('page',3);p.click('upgrade',0);
  assert.match(text(),/182% → 186%（\+4 个百分点）/);
  assert.match(text(),/攻击 47 → 48.*防御 13 → 13.*气血 382 → 391/);
  p.click('spend',0);
  const next=reload(p.state());
  assert.ok(B.begin(G,next,0,8));
  const u=next.bonds.raid.team[1];
  assert.deepEqual([u.atk,u.def,u.max],[48,13,391]);
});
test('剑修与魔修专属按 215% 和 280% 结算，同心合击 115%，历史开战快照不变',()=>{
  for(const [id,was,now] of [[0,2139,2150],[11,2790,2800]])for(const prior of [false,true]){
    const s=role(80);s.clears.fill(1);
    B.meet(s,id);Object.assign(s.bonds.people[id],{lv:80,chapter:3,points:210});
    assert.ok(B.join(s,id));assert.ok(B.begin(G,s,0,6,0,true));
    const m=s.bonds.raid,u=m.team[1];
    if(prior)m.magic.balance=m.magic.kit.balance=117;
    u.arts.cd[0]=0;u.atk=m.team[0].atk=1000;m.charge=3;m.pair=-2;
    assert.ok(B.turn(G,s));
    assert.equal(u.dealt,prior?was:now);
    assert.equal(m.tally.damage,prior?2280:2300);
    assert.ok(B.companionInfo(G,id).signatureText.includes(now/10+'%'));
  }
});

test('两种护卫仅调整护卫者的基础直伤，护盾仍为防御七成，旧战读档保留 92%',()=>{
  assert.deepEqual(B.guardTactic,{damage:90,shield:70});
  for(const plan of [2,3])for(const balance of [121,128]){
    const s=team(2,80);assert.ok(B.plan(s,0,plan));assert.ok(B.begin(G,s,0,6,0,true));
    const a=s.bonds.raid.magic;
    a.balance=a.kit.balance=balance;
    const resumed=reload(s),m=resumed.bonds.raid,[hero,ally]=m.team;
    hero.max=ally.max=ally.hp=1e7;hero.hp=1e6;hero.atk=1;
    ally.atk=1000;ally.def=100;ally.arts.cd=[1,1];
    let event;assert.ok(B.turn(G,resumed,false,e=>event=e));
    const hit=event.steps.find(step=>step.kind==='ally'&&step.slot===1);
    assert.equal(hit.damage,balance===128?900:920);
    assert.equal(hit.view.team[0].guard-hit.before.team[0].guard,70);
  }
});
