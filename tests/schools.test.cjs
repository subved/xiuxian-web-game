'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {X}=G;
const half=()=>.5,boss=G.zones[4].mobs.length-1;
const halfPoint=rate=>Math.round(rate*200+1e-8)/200;
const reload=s=>G.restore(JSON.stringify(s));
function hero(){
  const s=G.fresh(0,half);
  G.chooseRole(s,'male','临风');
  s.stones=1e7;
  return s;
}
function battle(active,w=0,prepare=()=>{}){
  const s=hero();
  s.lv=36;s.known.fill(1);s.active=active.slice();
  s.clears.fill(1);s.fate.root=1;s.fate.apt[1]=72;
  prepare(s);
  assert.equal(G.start(s,4),'');
  const b=s.run;b.w=w;b.enemy=G.foe(b).hp;
  return s;
}
test('五宗各五门，旧九门编号不变，二十五门均可习至五重',()=>{
  assert.equal(G.schools.length,5);assert.equal(G.spells.length,25);
  assert.equal(new Set(G.spells.map(v=>v.name)).size,25);
  assert.deepEqual(G.spells.slice(0,9).map(v=>v.name),['流云剑诀','万剑归宗','斩月式','回春术','缠藤咒','枯木逢春','惊雷诀','玄武印','九霄雷狱']);
  const s=hero();s.lv=80;s.xp=0;s.paths.wisdom=1e6;
  for(const [i,arts] of G.schoolArts.entries()){
    assert.equal(G.join(s,i),'');s.paths.rank[i]=4;
    assert.deepEqual(arts.map(v=>v.lv),[0,4,13,18,54]);
    assert.deepEqual(arts.map(v=>v.slot),[0,1,2,3,4]);
    assert.equal(G.price(s,arts[0].id),0);
    for(const sp of arts){
      assert.equal(sp.school,i);
      for(let n=0;n<5;n++)assert.equal(G.learn(s,sp.id),'');
      const before=s.stones;assert.ok(G.learn(s,sp.id));assert.equal(s.stones,before);
    }
  }
  assert.deepEqual(s.active,[0,1,2]);assert.deepEqual(reload(s),s);
});
test('灵根不限制拜师，转宗保留旧功法、五宗贡献与身份，门派加成只取当前宗门',()=>{
  for(let root=0;root<5;root++){
    const s=hero();s.fate.root=root;
    const baseline=G.stats(s);s.stones=1200;
    for(let i=0;i<5;i++){
      assert.equal(G.join(s,i),'');const x=s.paths;
      x.merit[i]=11+i;
      assert.equal(G.learn(s,G.schoolArts[i][0].id),'');
      if(i===4)assert.equal(G.stats(s).crit,baseline.crit+8);
    }
    assert.equal(s.stones,0);assert.ok(G.join(s,0));
    assert.equal(s.sect,4);assert.deepEqual(s.paths.merit,[11,12,13,14,15]);
    assert.equal(G.toggleSkill(s,0),'');assert.equal(G.toggleSkill(s,9),'');
    assert.deepEqual(reload(s).active,[3,9]);
    assert.match(G.learn(s,9),/沧澜宫/);
    s.lv=4;s.paths.merit[4]=20;
    X.act(s,'promote');assert.equal(s.paths.rank[4],1);
    const fireCrit=G.stats(s).crit;
    s.stones=300;G.join(s,3);assert.equal(G.stats(s).crit,fireCrit-8);
    assert.deepEqual(reload(s).paths.rank,[0,0,0,0,1]);
  }
});
test('灵犀谷只提高在宗时的功法回复，转宗后保留功法和同级身份修速',()=>{
  const s=battle([3,9]);s.paths.rank.fill(2);
  const rate=G.rate(s);
  assert.equal(G.join(s,1),'');assert.equal(G.schools[1].perk,'功法回复量 +10%');
  assert.equal(G.bonuses(s).speed,G.grades[s.fate.grade].speed+6);
  assert.ok(G.rate(s)>rate);
  const t=battle([3,9],0,h=>{h.paths.rank.fill(2);G.join(h,1)}),p=G.stats(t);
  assert.equal(G.join(s,4),'');assert.deepEqual(s.active,t.active);
  assert.deepEqual(G.forecast(s),G.forecast(t));
  s.run.hp=t.run.hp=1;
  const base=.07*G.skillFactor(t,3);
  assert.equal(G.beat(t,half).heal,Math.round((halfPoint(base*1.1)+.03)*p.hp));
  assert.equal(G.beat(s,half).heal,Math.round((halfPoint(base)+.03)*p.hp));
});
test('灵犀谷加成涵盖低血量回春和跨宗灼烧回复，排除神玉回复并遵守气血上限',()=>{
  for(const [id,extra] of [[18,.12],[23,.095]]){
    const s=battle([id],boss,h=>{G.join(h,1);h.equip[2]=G.makeGear(h,4,2,5,half)});
    const hp=G.stats(s).hp;s.run.hp=Math.floor(hp*.2);
    if(id===23)s.run.ember={damage:50,turns:1};
    const expected=halfPoint((G.spells[id].heal*G.skillFactor(s,id)+extra)*1.1)+.03;
    assert.equal(G.beat(s,half).heal,Math.round(hp*expected));
  }
  const s=battle([5],0,h=>G.join(h,1));s.run.hp=G.stats(s).hp-7;
  assert.equal(G.beat(s,half).heal,7);
});
test('传承需同时满足本宗身份和境界，拒绝操作不扣费，不能使用别宗职位',()=>{
  for(const [i,arts] of G.schoolArts.entries()){
    const s=hero();G.join(s,i);s.paths.rank.fill(5);
    for(const a of arts.slice(3)){
      const gold=s.stones;
      s.lv=a.lv-1;assert.match(G.learn(s,a.id),/解锁/);
      s.lv=a.lv;s.paths.rank[i]=a.rank-1;assert.match(G.learn(s,a.id),/需/);
      assert.equal(s.stones,gold);assert.equal(s.known[a.id],0);
      s.paths.rank[i]=a.rank;s.stones=G.price(s,a.id)-1;
      assert.match(G.learn(s,a.id),/还差/);assert.equal(s.stones,G.price(s,a.id)-1);
      s.stones=gold;assert.equal(G.learn(s,a.id),'');
    }
  }
});
test('所有 300 种双功法组合恰有一种关系，调序不改变五行关系',()=>{
  assert.equal(G.resonance([]),null);assert.equal(G.resonance([24]),null);
  const counts={same:0,grow:0,counter:0};
  for(let i=0;i<25;i++)for(let j=0;j<i;j++){
    const link=G.resonance([i,j]);counts[link.kind]++;
    assert.deepEqual(G.resonance([j,i]),link);
  }
  assert.deepEqual(counts,{same:50,grow:125,counter:125});
  for(const [a,b,name] of [[0,9,'金生水'],[9,3,'水生木'],[3,12,'木生火'],[12,6,'火生土'],[6,0,'土生金'],
    [0,3,'金克木'],[3,6,'木克土'],[6,9,'土克水'],[9,12,'水克火'],[12,0,'火克金']])
    assert.equal(G.resonance([a,b]).name,name);
});
test('同源只影响两门已装配功法，相生只在受生一方施法时回血，不加速静修',()=>{
  const s=battle([9]),factor=G.skillFactor(s,9),reserve=G.skillFactor(s,11),rate=G.rate(s);
  s.active.push(10);assert.equal(G.skillFactor(s,9),factor*1.05);
  assert.equal(G.skillFactor(s,11),reserve);assert.equal(G.rate(s),rate);
  const compare=ids=>{
    const t=battle(ids);t.run.hp=5;
    return G.beat(t,half).heal;
  };
  const p=G.stats(s),expected=Math.round(p.hp*(halfPoint(.035*factor)+.03));
  assert.equal(compare([9,0]),expected);assert.ok(expected>compare([9]));
  assert.equal(compare([0,9]),compare([0]));
});
test('第三格享受完整功法效果，战力和实战均仅对前两格应用五行',()=>{
  const s=battle([9,10,11]);
  assert.equal(G.skillFactor(s,11),G.skillFactor(battle([11]),11));
  const t=battle([0,10,9]);t.run.cd[0]=t.run.cd[10]=3;t.run.hp=1;
  const single=battle([9]);single.run.hp=1;
  const power=ids=>G.stats(battle(ids)).power;
  assert.ok(Math.abs((power([0,10,9])-power([0,10]))-(power([9])-power([])))<=2);
  const cast=G.beat(t,half),alone=G.beat(single,half);
  assert.equal(cast.skill,alone.skill);assert.equal(cast.heal,alone.heal);assert.equal(cast.damage,alone.damage);
});
test('相克只加强精英和首领的直接法术伤害，普通怪和普攻不变',()=>{
  const damage=(ids,w,blocked=false)=>{
    const s=battle(ids,w);if(blocked)s.run.cd.fill(3);
    return G.beat(s,half).damage;
  };
  const z=G.zones[4];
  assert.equal(damage([0,3],0),damage([0],0));
  for(const w of [z.elites[0]-1,z.mobs.length-1]){
    assert.ok(damage([0,3],w)>damage([0],w));
    assert.equal(damage([0,3],w,true),damage([0],w,true));
  }
});
test('赤霄灼烧只在随后两回合生效，第二回合可追击，撤离或更换敌人不会继承',()=>{
  const s=battle([12,13],boss);const b=s.run;
  G.beat(s,half);assert.equal(b.ember.turns,2);
  const t=reload(s),cold=reload(s);delete cold.run.ember;
  const overTime=b.ember.damage;
  const second=G.beat(s,half);
  assert.ok(second.damage>G.beat(cold,half).damage+overTime);
  assert.equal(b.ember.turns,1);assert.deepEqual(G.beat(t,half),second);
  const third=G.beat(s,half);assert.match(third.combo,/灼烧/);assert.equal(b.ember,undefined);
  const k=battle([12]);k.run.enemy=1;G.beat(k,half);assert.equal(k.run.ember,undefined);
  G.beat(k,half);assert.equal(k.run.w,1);assert.equal(k.run.ember,undefined);
  const r=battle([24]);G.beat(r,half);G.finish(r,'leave');G.start(r,4);
  assert.equal(r.run.ember,undefined);
});
test('五宗的高阶功法在对应条件下触发，冷却跨回合保留',()=>{
  const roll=(id,hp,enemy)=>{
    const s=battle([id],boss);s.run.hp=Math.floor(s.run.hp*hp);s.run.enemy=Math.floor(s.run.enemy*enemy);
    const before=s.run.enemy;
    const e=G.beat(s,half);
    return {e,back:before-s.run.enemy-e.damage};
  };
  assert.ok(roll(15,1,1).e.damage>roll(15,1,.5).e.damage);
  assert.ok(roll(16,1,.5).e.damage>roll(16,1,1).e.damage);
  assert.ok(roll(18,.2,1).e.heal>roll(18,.6,1).e.heal);
  assert.ok(roll(20,1,1).back>0);
  assert.ok(roll(22,1,1).e.incoming<roll(0,1,1).e.incoming);
  const f=battle([24,23],boss);G.beat(f,half);assert.equal(f.run.cd[24],8);
  f.run.hp=Math.floor(G.stats(f).hp/2);
  const noBurn=reload(f);delete noBurn.run.ember;
  assert.ok(G.beat(f,half).heal>G.beat(noBurn,half).heal);
});
test('V11.9 读档补齐两宗资质、贡献、功法和冷却，保留其他属性并校正木修资质',()=>{
  const s=battle([8,4]);s.sect=2;
  s.fate.apt=[99,67,81];s.known=[0,0,0,1,5,0,1,0,4];s.run.cd=[0,0,0,0,3,0,0,0,2];
  s.paths.rank=[0,2,3];s.paths.merit=[13,76,54];
  const t=reload(s);
  assert.deepEqual(t.fate.apt,[99,100,81,74,90]);assert.deepEqual(t.active,s.active);
  assert.deepEqual(t.paths.rank,[0,2,3,0,0]);assert.deepEqual(t.paths.merit,[13,76,54,0,0]);
  assert.deepEqual(t.known,s.known.concat(Array(16).fill(0)));
  assert.deepEqual(t.run.cd,s.run.cd.concat(Array(16).fill(0)));
  assert.deepEqual(reload(t),t);G.advance(t,2100,rng(200));
  assert.ok(t.run.turn>0);
});
test('拒绝非法宗门、资质、功法、冷却、灼烧和职级存档',()=>{
  const s=battle([24,23]);
  for(const change of [
    t=>t.sect=5,t=>t.fate.apt[4]=101,t=>t.known[24]=6,t=>t.run.cd[23]=11,
    t=>t.run.ember={turns:3,damage:50},t=>t.run.ember={turns:1,damage:-1},
    t=>t.paths.merit[4]=-1,t=>t.paths.rank[3]=6,t=>t.active=[25],t=>t.run.cd.pop()
  ]){
    const t=reload(s);change(t);assert.throws(()=>reload(t));
  }
});
test('自动战斗中的灼烧、相克和技能冷却，离线推进与逐回合结果一致',()=>{
  const s=battle([24,9]);s.sect=4;const t=reload(s),random=rng(631);
  G.advance(s,35000,rng(631));
  for(let k=1;k<=100;k++)G.advance(t,k*350,random);
  assert.deepEqual(s.run,t.run);assert.deepEqual(s.paths,t.paths);
  assert.ok(Math.abs(s.xp-t.xp)<1e-5);
});
test('功法基础直伤取整五、回复取半点，五重精进预览与实战保持一致',()=>{
  const changed=G.spells.filter(sp=>sp.mul!==G.legacySpells[sp.id].mul).map(sp=>[sp.id,Math.round((1+sp.mul)*100)]);
  assert.deepEqual(changed,[[4,325],[5,380],[6,330],[9,240],[11,410],[13,390],[15,340],[19,330]]);
  assert.equal(G.spells[3].heal,.07);assert.equal(G.spells[5].heal,.205);
  for(const sp of G.spells){
    assert.ok(Number.isInteger(sp.mul*20));
    assert.ok(Math.abs(sp.heal*200-Math.round(sp.heal*200))<1e-8);
    const s=hero();s.lv=80;s.active=[sp.id];s.fate.root=0;s.fate.apt[sp.school]=80;
    for(let rank=1;rank<=5;rank++){
      const ahead=G.spellPreview(s,sp.id,s.sect,rank);
      assert.equal(s.known[sp.id],rank-1);
      s.known[sp.id]=rank;
      const rates=G.spellPreview(s,sp.id),f=G.partyArts(s);
      assert.deepEqual(rates,ahead);
      f.stats.crit=0;
      const u={hp:1,max:10000,atk:1000};
      const ev=G.raidCast(f,u,90000,100000,false);
      assert.ok(Math.abs(ev.extra-rates.mul*(1+(sp.opening||0))*u.atk)<1e-7,sp.name);
      assert.equal(ev.heal,Math.round(u.max*(rates.heal+(rates.rescue||0))),sp.name);
      if(sp.burn)assert.equal(f.ember.damage,Math.round(u.atk*rates.burn));
      if(sp.id===6&&rank===5)assert.equal(rates.mul,5.8);
    }
  }
});
test('火莲劫在战斗中读档保留旧灼烧比例，重新进本才改用 45%',()=>{
  const s=battle([14],boss),f=s.run.fighter;
  f.balance=f.kit.balance=121;
  const t=reload(s);
  const firstTick=(a,rate)=>{
    const {stats,factors}=a.run.fighter;
    G.beat(a,half);
    assert.equal(a.run.ember.damage,Math.round(stats.atk*Math.round(rate*factors[14]/1000)/100));
  };
  firstTick(t,46);
  G.finish(t,'leave');assert.equal(G.start(t,4),'');
  t.run.w=boss;t.run.enemy=G.foe(t.run).hp;
  firstTick(t,45);
});
test('旧秘境和组队快照沿用原功法与暴伤，新开战斗才切换，拒绝未知数值版本',()=>{
  const s=battle([3],0,h=>G.join(h,1));
  const f=s.run.fighter;
  assert.equal(f.balance,128);assert.equal(f.stats.critDmg,150);
  f.balance=118;assert.throws(()=>reload(s));
  delete f.balance;assert.throws(()=>reload(s));
  delete f.kit.balance;
  f.stats.critDmg=160;s.run.hp=1;
  const old=reload(s),q=old.run.fighter;
  assert.equal(q.stats.critDmg,160);
  const legacy=.072*(q.factors[3]/1000)*1.1;
  assert.equal(G.beat(old,half).heal,Math.round(q.stats.hp*legacy));
  const prior=G.partyArts(s);delete prior.balance;
  assert.equal(G.raidCast(prior,{hp:1,max:10000,atk:100},900,1000,false).heal,Math.round(legacy*10000));
  G.finish(old,'leave');assert.equal(G.start(old,4),'');
  assert.equal(old.run.fighter.balance,128);assert.equal(old.run.fighter.stats.critDmg,150);
});
