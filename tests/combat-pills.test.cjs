'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs'),{X,Bonds:B}=G;
const reload=s=>G.restore(JSON.stringify(s)),min=60000;
const take=(s,id,grade=0)=>id===1?G.consume(s,1):X.drink(s,3*(id-3)+grade);
function ready(){
  const s=role(18);
  s.paths.eggs[0]=1;X.act(s,'hatch',0,()=>.4);
  s.paths.medicine.fill(1);
  return s;
}
test('三攻两守的六种搭配，正反顺序、精确倍率、独立到期',()=>{
  for(const a of [1,6,5])for(const d of [4,7])for(const order of [[a,d],[d,a]]){
    const s=ready(),base=G.stats(s),pet=X.petAttack(s),b=G.Road.rankPower(s.lv);
    assert.ok(pet>0);
    for(const id of order)assert.equal(take(s,id,id===d?1:0),'');
    const t=reload(s),st=G.stats(t);
    assert.deepEqual([X.attackPill(t),X.defensePill(t)],[a,d]);
    assert.equal(st.atk,a===1?Math.round(22*b*1.10):base.atk);
    assert.equal(st.crit,base.crit+(a===6?15:0));
    assert.equal(X.petAttack(t),pet*(a===5?2:1));
    assert.equal(st.def,d===7?Math.round(5*b*(1+G.bonuses(s).def/100)*1.3):base.def);
    assert.equal(X.support(t,{round:1,turn:1,hp:200},st,false).guard,d===4?.94:1);
    G.advance(t,t.clock+10*min);
    assert.deepEqual([X.attackPill(t),X.defensePill(t)],[-1,d]);
    G.advance(t,t.clock+10*min);
    assert.deepEqual([X.attackPill(t),X.defensePill(t)],[-1,-1]);
  }
});
test('连续换攻丹和防丹只暂停同类，库存不足不换，离线后可免费恢复并续时',()=>{
  const s=ready();
  for(const id of [1,4])assert.equal(take(s,id),'');
  G.advance(s,s.clock+12345);
  for(const id of [6,7])assert.equal(take(s,id,1),'');
  assert.deepEqual(s.paths.pausedPills,{1:10*min-12345,4:10*min-12345});
  G.advance(s,s.clock+789);
  assert.equal(take(s,5,2),'');
  const before=structuredClone(s);
  assert.ok(take(s,1));assert.ok(take(s,4));assert.ok(X.activatePill(s,5));
  assert.deepEqual(s,before);
  const t=reload(s);
  G.advance(t,t.clock+60*min);
  assert.deepEqual([X.attackPill(t),X.defensePill(t)],[-1,-1]);
  assert.deepEqual(t.paths.pausedPills,{1:10*min-12345,4:10*min-12345,6:20*min-789});
  for(const id of [1,4])assert.equal(X.activatePill(t,id),'');
  assert.deepEqual(t.paths.medicine,before.paths.medicine);assert.deepEqual(t.pills,before.pills);
  assert.equal(t.buffs[1]-t.clock,10*min-12345);
  assert.equal(t.paths.effects[1]-t.clock,10*min-12345);
  assert.equal(take(t,6),'');
  assert.equal(t.paths.effects[3]-t.clock,30*min-789);
  assert.deepEqual(t.paths.pausedPills,{1:10*min-12345});
  assert.deepEqual(reload(t),t);
});
test('旧档按保存时点各留最长一枚，重复读档与校时不重复计入，损坏的余时记录会被拒绝',()=>{
  const s=ready();
  s.buffs[1]=s.clock+3*min;
  for(const [i,n] of [12,6,9,13,11].entries())s.paths.effects[i]=s.clock+n*min;
  const t=reload(s);
  assert.deepEqual([X.attackPill(t),X.defensePill(t)],[6,7]);
  assert.deepEqual(t.paths.pausedPills,{1:3*min,4:6*min,5:9*min});
  assert.deepEqual(reload(t),t);
  G.syncSavedClock(t,t.clock-2*min);
  assert.deepEqual(t.paths.pausedPills,{1:3*min,4:6*min,5:9*min});
  assert.equal(t.paths.effects[3]-t.clock,13*min);
  assert.equal(t.paths.effects[4]-t.clock,11*min);
  assert.deepEqual(reload(t),t);
  for(const invalid of [null,[],{1:0},{4:-1},{1:.5},{2:1},{6:100},{'05':100},{7:'1'}]){
    t.paths.pausedPills=invalid;assert.throws(()=>reload(t));
  }
});
test('聚灵丹调息及凝元丹优先接续清心丹与两种战丹独立',()=>{
  const s=ready(),xp=s.xp+G.instant(s,60);
  assert.equal(G.consume(s,0),'');assert.equal(s.xp,xp);assert.equal(s.buffs[0]-s.clock,5*min);
  assert.equal(G.consume(s,2),'');assert.equal(X.drink(s,0),'');
  const forecast=G.forecast(s);
  assert.deepEqual(forecast.queue,[['凝元丹',30,10*min],['清心丹',20,10*min]]);
  for(const id of [1,7,5,4,6])assert.equal(take(s,id),'');
  assert.deepEqual(G.forecast(reload(s)),forecast);
  G.advance(s,s.clock+10*min);
  assert.deepEqual(G.forecast(s).queue,[['清心丹',20,10*min]]);
});
test('世界首领沿用个人属性和协战倍率，金身只保护本人，换丹和重载不改已开战的属性',()=>{
  for(const a of [1,5,6])for(const d of [4,7]){
    const s=ready();
    B.meet(s,0);Object.assign(s.bonds.people[0],{points:210,chapter:3});assert.ok(B.join(s,0));
    for(const id of [a,d])assert.equal(take(s,id),'');
    const st=G.stats(s),pet=X.petAttack(s);
    assert.ok(B.begin(G,s,0,0,0,true));
    assert.equal(take(s,d===4?7:4),'');assert.equal(take(s,a===1?5:1),'');
    const t=reload(s),m=t.bonds.raid;
    assert.equal(m.team[0].atk,st.atk);
    assert.equal(m.team[0].def,st.def);assert.equal(m.pet,pet);
    assert.equal(m.magic.kit.gold,d===4);assert.equal(m.magic.stats.crit,st.crit);
    m.turn=2;B.turn(G,t);
    for(const u of m.team){
      const raw=Math.max(1,m.power*.84*1.05-u.def);
      assert.equal(u.taken,Math.round(raw*(u.id===-1&&d===4?.94:1)));
    }
    m.magic.kit.gold=2;assert.throws(()=>reload(t));
  }
});
test('药效管理中显示一攻一守，零库存仍可恢复，切换不消耗已服丹药',()=>{
  const s=ready();
  for(const id of [1,4,5,7])assert.equal(take(s,id),'');
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#app header [data-a=pills]');p.click('#sheet [data-a=pillTab][data-id="3"]');
  const active=()=>Array.from(p.document.querySelectorAll('#sheet .pillEffect[data-state="active"]'),el=>+el.dataset.pill);
  assert.deepEqual(active(),[5,7]);
  for(const id of [1,4])p.click(`#sheet [data-a=resumeDan][data-id="${id}"]`);
  assert.deepEqual(active(),[1,4]);
  const t=p.state();
  assert.deepEqual(t.pills,s.pills);assert.deepEqual(t.paths.medicine,s.paths.medicine);
  assert.deepEqual(t.paths.pausedPills,{5:10*min,7:10*min});
});

test('洞府只列生效中的一攻一守一修，计时刷新保留按钮和两个原有入口',()=>{
  const s=ready();
  for(const id of [1,4,6,7])assert.equal(take(s,id),'');
  assert.equal(G.consume(s,2),'');assert.equal(X.drink(s,0),'');
  const p=ui({[key]:JSON.stringify(s)}),get=q=>p.document.querySelector(q);
  const strip=get('#effects'),doses=()=>Array.from(strip.querySelectorAll('button'));
  assert.deepEqual(doses().map(b=>b.querySelector('b').textContent),['破妄丹','玄甲丹','凝元丹']);
  const [attack,defense,practice]=doses();
  assert.ok(strip.classList.contains('full'));
  assert.equal(attack.lastElementChild.textContent,'10:00');
  p.step(1000);
  assert.equal(doses()[0],attack);
  assert.equal(attack.lastElementChild.textContent,'09:59');
  assert.match(defense.getAttribute('aria-label'),/玄甲丹.*9分59秒.*药效管理/);
  assert.match(practice.getAttribute('aria-label'),/凝元丹.*9分59秒.*修速明细/);
  p.click('#effects [data-a=rates]');assert.match(get('#practiceBody').textContent,/凝元丹.*清心丹/s);
  p.click('#popup .cross');p.click('#effects [data-kind=defense]');
  assert.equal(get('#sheet .craftTabs .chosen').textContent,'药效管理');
  p.click('#nav-home');
  p.step(10*min-1000);
  assert.equal(doses().length,1);assert.match(strip.textContent,/清心丹10:00/);
  assert.ok(!strip.classList.contains('full'));
  p.step(10*min);assert.equal(strip.innerHTML,'');
});

test('洞府长时药效显示时分或天时，倒计时在一小时内恢复分秒，满级隐藏修炼丹',()=>{
  const s=ready();s.buffs[1]=s.clock+60*min;s.paths.effects[1]=s.clock+26*60*min;
  s.paths.effects[0]=s.clock+125*min;
  const p=ui({[key]:JSON.stringify(s)}),timers=()=>Array.from(p.document.querySelectorAll('#effects button'),b=>b.lastElementChild.textContent);
  assert.deepEqual(timers(),['1时00分','1天2时','2时05分']);
  p.step(1000);assert.deepEqual(timers(),['59:59','1天1时','2时04分']);
  s.lv=G.MAX;
  const strip=ui({[key]:JSON.stringify(s)}).document.querySelector('#effects');
  assert.equal(strip.querySelectorAll('button').length,2);
  assert.equal(strip.querySelector('[data-a=rates]'),null);
});

test('赤阳攻击提高一成，破妄加十五个百分点，配方与药效管理显示相同数值',()=>{
  const s=ready(),p=ui({[key]:JSON.stringify(s)});
  p.click('#app header [data-a=pills]');
  const tab=id=>p.click('#sheet [data-a=pillTab][data-id="'+id+'"]');
  const recipe=id=>p.document.querySelector('#danStock-'+id).closest('.danRecipe').textContent;
  assert.match(recipe(1),/赤阳丹.*攻击 \+10%/s);
  tab(1);assert.match(recipe(6),/破妄丹.*暴击率 \+15%/s);
  tab(3);
  for(const [i,stat] of [[1,'攻击 +10%'],[6,'暴击率 +15%']]){
    assert.equal(p.document.querySelector('.pillEffect[data-pill="'+i+'"] .danStat').textContent,stat);
  }
  assert.equal(X.pillBonus(1),'攻击 +10%');assert.equal(X.pillBonus(6),'暴击率 +15%');
});
test('破妄直接增加暴击率，三种品级只改变持续时间，百点封顶，切回赤阳不叠加',()=>{
  for(const grade of [0,1,2]){
    const s=ready(),base=G.stats(s);
    assert.equal(take(s,6,grade),'');assert.equal(G.stats(s).crit,base.crit+15);
    assert.equal(s.paths.effects[3]-s.clock,(grade+1)*10*min);
    assert.equal(take(s,1),'');assert.equal(G.stats(s).crit,base.crit);
    assert.equal(X.activatePill(s,6),'');assert.equal(G.stats(s).atk,base.atk);
  }
  const high=ready();
  for(let i=0;i<4;i++){
    high.equip[i]=G.makeGear(high,1,i,4,()=>.4);
    high.equip[i].mods=[['crit',19]];
  }
  const base=G.stats(high);assert.ok(base.crit>85&&base.crit<100);
  assert.equal(take(high,6),'');assert.equal(G.stats(high).crit,100);
});
test('单人和组队锁定同一战丹数值，战中换丹或重载只影响下一场',()=>{
  for(const id of [1,6]){
    const s=ready();B.meet(s,0);Object.assign(s.bonds.people[0],{points:230,chapter:3});assert.ok(B.join(s,0));
    const base=G.stats(s);assert.equal(take(s,id),'');assert.equal(G.start(s,0),'');assert.ok(B.begin(G,s,0,0,0,true));
    const {stats}=s.run.fighter;assert.deepEqual(s.bonds.raid.magic.stats,stats);
    assert.equal(stats.atk,id===1?Math.round(22*G.Road.rankPower(s.lv)*1.1):base.atk);
    assert.equal(stats.crit,base.crit+(id===6?15:0));
    assert.equal(take(s,id===1?6:1),'');const t=reload(s);
    assert.deepEqual(t.run.fighter.stats,stats);assert.deepEqual(t.bonds.raid.magic.stats,stats);
    assert.notEqual(G.stats(t).atk,stats.atk);assert.notEqual(G.stats(t).crit,stats.crit);
    while(B.turn(G,t)){}
    t.bonds.raid=null;assert.ok(B.begin(G,t,0,0,0,true));
    assert.equal(t.bonds.raid.magic.stats.crit,G.stats(t).crit);assert.equal(t.bonds.raid.magic.stats.atk,G.stats(t).atk);
  }
});
