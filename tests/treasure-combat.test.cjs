'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const {X,Bonds:B}=G;
const C=globalThis.YunCombat,half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
const close=(v,n)=>assert.ok(Math.abs(v-n)<1e-8,v+' != '+n);
function hero(id,form=0,shadows=[0,1]){
  const s=role(80),x=s.paths;
  s.clears.fill(1);x.depths.fill(3);s.known.fill(5);s.active=[2,8,24];
  x.artOwned.fill(true);x.artLv=10;x.spirits.fill(true);x.deeds[3]=1000;
  x.furnace.rounds=20;x.furnace.seen.fill(true);x.furnace.learn.fill(3);x.furnace.slots.fill(true);
  x.relicBook.passed.fill(true);x.relicBook.skins.fill(true);
  X.act(s,'bind',id);X.act(s,'form',3*id+form);
  shadows.forEach((v,i)=>X.act(s,'shadow',i*4+v));
  assert.equal(x.artifact,id);assert.equal(x.relicBook.forms[id],form);
  return s;
}
function kit(id,form,shadows){
  const s=hero(id,form,shadows),f=G.partyArts(s),x=f.kit,p={hp:10000,atk:10000};
  const act=(n,target={},hp=10000,critical=false,turn=n)=>{
    const b={round:n,turn,hp,cd:f.cd};
    return {...X.support(f,b,p,critical,target),hp:b.hp};
  };
  return {s,f,x,p,act};
}

test('十宝三十式面对同一敌人，单人与组队出招、冷却及随机序列一致，法宝快照可反复读档',()=>{
  for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    const s=hero(i,j,[3,3]),label=X.treasures[i][0]+'·'+X.forms[i][j][0];
    assert.ok(Number.isFinite(G.displayRating(s).power),label);
    assert.equal(G.start(s,7,3),'');
    const b=s.run,f=G.partyArts(s),p=f.stats;
    b.w=G.zones[7].mobs.length-1;
    b.fighter.stats.def=p.def=1e7;
    const m=G.foe(b);assert.equal(b.fighter.kit.skin,true);
    X.act(s,'form',3*i+(j+1)%3);
    X.act(s,'shadow',0);
    assert.equal(b.fighter.kit.art.form,j);
    for(let t=1;t<=12;t++){
      b.hp=Math.round(p.hp*(t%2?.39:.75));b.enemy=Math.floor(m.hp*.9);
      const u={...p,max:p.hp,hp:b.hp};
      const cast=G.raidCast(f,u,b.enemy,m.hp,false,
        {boss:true,def:m.def,turn:t,move:!!G.special(b,t),rage:b.rage});
      const ev=G.beat(s);
      assert.deepEqual([ev.skill,ev.critical,ev.damage,ev.heal,ev.stun,ev.combo,b.cd,b.fighter.seed],
        [G.spells[cast.id]?.name||'普攻',cast.critical,cast.damage,cast.heal,cast.stun,cast.notes.join('·'),f.cd,f.seed],label+' 第 '+t+' 回合');
      if(t===4||t===12)assert.deepEqual(reload(s).run.fighter.kit,b.fighter.kit,label);
    }
  }
});
test('法宝出战只读取开战时的器影和招式，离线续战与在线同速一致，查看战力不动角色',()=>{
  for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    const s=hero(i,j,[1,1]);
    G.setSpeed(s,1);G.setRepeat(s,true);
    assert.equal(G.start(s,0),'');
    const prev=structuredClone(s);
    assert.ok(Number.isFinite(G.displayStats(s).power));
    assert.deepEqual(s,prev);
    X.act(s,'form',3*i+(j+1)%3);
    G.advance(s,s.clock+1050,half);
    const copy=reload(s);
    G.advance(s,s.clock+50000,half);
    G.advance(copy,copy.clock+50000,half,{offline:true});
    assert.deepEqual(copy.run,s.run);
    assert.equal(copy.run.fighter.kit.art.form,(j+1)%3);
  }
});
test('天机盘周天只认真实空档，冷却同值优先左格，四回合只缩短一次',()=>{
  const {f,act}=kit(4,0);
  f.active=[2,1,0];f.cd.splice(0,3,3,6,6);
  close(act(1).guard,.82);assert.deepEqual(f.cd.slice(0,3),[3,6,5]);
  close(act(2).guard,.82);close(act(4).guard,.82);
  assert.deepEqual(f.cd.slice(0,3),[3,6,5]);
  close(act(5).guard,.82);assert.deepEqual(f.cd.slice(0,3),[3,5,5]);
  assert.equal(act(9,{sealed:true}).guard,1);assert.equal(act(9,{frozen:true}).guard,1);
  assert.equal(act(9,{spell:2}).guard,1);
  f.cd[0]=0;assert.equal(act(9).guard,1);
  f.active=[];assert.equal(act(9).guard,1);
  const s=hero(4);s.paths.spirits[4]=false;
  close(X.artifactStats(s,4,0).guard,.14);close(X.artifactStats(s,4,1).fire,.55);close(X.artifactStats(s,4,2).guard,.24);
});
test('焚星仅蓄一颗，下次主动功法主攻获得加成，逆刻只缩短其他功法',()=>{
  const a=kit(4,1);a.f.cd.fill(7);
  a.act(1,{sealed:true});assert.equal(a.x.echo.charged,undefined);
  a.act(2);a.act(3);assert.equal(a.act(4,{spell:0}).direct,1.7);
  assert.equal(a.act(5,{spell:0}).direct,undefined);
  const b=kit(4,2);b.f.active=[1,0,2];b.f.cd.fill(7);
  b.act(1,{spell:1});b.act(2,{spell:0});
  assert.equal(b.act(3).guard,1);
  close(b.act(4,{spell:1}).guard,.7);
  assert.deepEqual(b.f.cd.slice(0,3),[6,7,7]);
});
test('剑气换敌清空，群猎的潜伏保留魂衣，借明日双追击后轮空',()=>{
  const first=kit(0,1),tri=kit(0,2);
  const crit=(a,n,t)=>a.act(n,{},10000,true,t).damage;
  assert.equal(crit(first,1,1),21600);assert.equal(crit(first,2,2),8400);assert.equal(crit(first,3,1),21600);
  assert.deepEqual([1,2,3,4,5].map(n=>crit(tri,n,n<3?n:n-2)),[0,0,0,0,43200]);
  const hunt=kit(3,1),borrow=kit(3,2);
  const hiding=hunt.act(2);close(hiding.guard,.82);assert.equal(hiding.damage,0);
  assert.equal(hunt.act(4).damage,52900);
  assert.equal(borrow.act(2).damage,39200);assert.equal(borrow.act(4).damage,0);
});
test('鼎的凝露盾持续两回合，余烬判定低血与冷却。寒甲按敌人首次直击，收雷入塔受上限约束',()=>{
  const a=kit(1,1),b=kit(1,2),c=kit(2,1),d=kit(2,2);
  const hurt=(actor,n,attack,direct=true)=>C.treasureHit(actor.x,n,attack,10000,direct);
  assert.equal(a.act(4).healing,0);assert.equal(hurt(a,4,800),0);assert.equal(hurt(a,5,800),200);
  a.act(8);assert.equal(hurt(a,10,800),800);
  assert.equal(b.act(1,{},4000).healing,0);close(b.act(2,{},3999).healing,.21);
  assert.equal(b.act(7,{},3000).healing,0);close(b.act(8,{},3000).healing,.21);
  close(c.act(1).guard,.925);assert.equal(hurt(c,1,1000,false),1000);
  assert.equal(hurt(c,2,1000),750);assert.equal(hurt(c,3,1000),1000);
  c.act(4,{},10000,false,1);assert.equal(hurt(c,4,1000),750);
  assert.equal(d.act(1).reflect,0);assert.equal(hurt(d,1,2999),2999);assert.equal(hurt(d,2,3000),1800);
  assert.equal(hurt(d,5,5000),5000);assert.equal(hurt(d,6,5000),3200);
});
test('千机匣逐敌计时，重复器影第二格七五折，双袍延续一回合，戒不放大当前主攻',()=>{
  const a=kit(5,0,[0,0]),b=kit(5,1,[1,1]),c=kit(5,2,[2,3]);
  assert.deepEqual([1,2,3,4].map(n=>a.act(n).damage),[0,30000,0,22500]);
  assert.equal(a.act(6,{},10000,false,1).damage,0);
  close(b.act(4).guard,(1-.23)*(1-.175));close(b.act(5).guard,1-.175);close(b.act(6).guard,1);
  close(c.act(1).healing,.06);assert.equal(c.act(3).direct,undefined);
  close(c.act(4).direct,1.21);assert.equal(c.act(5).direct,undefined);
});
test('焚心灯只在安全血线施法时扣血，第三次返还受禁疗和减疗约束',()=>{
  for(const [form,cost,direct] of [[0,400,1.55],[1,200,1.3],[2,800,1.8]]){
    const a=kit(6,form);
    assert.equal(a.act(1,{spell:0},4000).hp,4000);
    assert.equal(a.act(1).hp,10000);
    const lit=a.act(2,{spell:0});
    assert.equal(lit.hp,10000-cost);close(lit.direct,direct);
    assert.equal(a.act(4,{spell:0}).hp,10000);
    assert.equal(a.act(5,{spell:0}).hp,10000-cost);
    close(a.act(8,{spell:0}).healing,cost/2/10000);
  }
  for(const [info,expected] of [[{},200],[{ban:true},0],[{reduced:true},100]]){
    const {f}=kit(6,0);f.active=[1];f.kit.echo={count:2};
    const u={hp:10000,max:10000,atk:1000};
    const cast=G.raidCast(f,u,50000,50000,false,{turn:7,...info});
    assert.equal(cast.heal,expected);assert.equal(u.hp,9600);
  }
});
test('落宝金钱连出三面触发双效，锁定首面后每第三次只补另一面半效',()=>{
  const a=kit(7,0),b=kit(7,1),c=kit(7,2);
  for(const t of [1,3,5])assert.equal(a.act(t,{flip:.1}).damage,12000);
  assert.equal(a.x.echo.shell,800);assert.equal(a.x.echo.count,0);
  assert.equal(b.act(1,{flip:.8}).damage,0);assert.equal(b.x.echo.shell,400);
  assert.equal(b.act(2,{flip:.1}).damage,6000);
  assert.equal(c.act(1,{flip:.8}).damage,0);assert.equal(c.act(3,{flip:.1}).damage,0);
  assert.equal(c.act(5,{flip:.1}).damage,7250);assert.equal(c.x.echo.shell,1000);
});
test('照妖镜共享抵消冷却，封冰照影只挡冰封，幻心受控多次不叠加',()=>{
  const a=kit(8,0),b=kit(8,1),c=kit(8,2);
  function cast({f},turn,frozen,sealed=false){
    return G.raidCast(f,{hp:10000,max:10000,atk:10000},1e6,1e6,sealed,{turn,frozen});
  }
  assert.ok(cast(a,1,true).notes.includes('照妖破障'));
  assert.equal(cast(a,2,true).damage,0);assert.equal(cast(a,3,false,true).id,undefined);
  assert.ok(cast(a,7,false,true).notes.includes('照妖破障'));
  assert.equal(cast(b,1,false,true).id,undefined);assert.ok(cast(b,2,true).notes.includes('照妖破障'));
  assert.equal(cast(b,5,true).damage,0);assert.ok(cast(b,6,true).notes.includes('照妖破障'));
  assert.equal(cast(c,1,true).damage,0);assert.equal(cast(c,2,true).damage,0);
  assert.deepEqual(c.act(3).notes,['幻心']);assert.equal(c.act(4).damage,0);
});
test('借命纸人后于神凰触发，每场只救一次。还命依赖击杀或二成气血，百鬼送行仅重放主攻',()=>{
  function duel(form,hp){
    const s=hero(9,form);s.active=[];assert.equal(G.start(s,0),'');
    const b=s.run,p=b.fighter.stats,m={atk:50000,def:0,hp};
    Object.assign(p,{atk:1000,def:0,hp:10000,crit:0});b.enemy=hp;b.hp=10000;
    return {b,m,f:b.fighter.kit,act:()=>G.beat(s,half,half,m)};
  }
  const x=duel(0,1e6);x.f.companion=6;
  x.act();assert.equal(x.b.hp,3500);assert.ok(!x.f.echo.spent);
  x.act();assert.equal(x.b.hp,1);assert.ok(x.f.echo.owed);
  assert.equal(x.act().damage,1300);assert.equal(x.b.hp,0);
  const a=duel(0,2300);a.act();a.act();assert.equal(a.b.enemy,0);assert.equal(a.b.hp,1);
  const b=duel(1,2200);b.act();assert.equal(b.b.enemy,0);assert.equal(b.b.hp,1);
  const c=duel(1,2400);c.f.style=0;c.f.mastered=true;c.f.passive={blade:.5};c.b.round=2;
  c.act();assert.equal(c.b.enemy,0);assert.equal(c.f.echo.last,1000);
  const d=duel(1,2701);d.f.style=0;d.f.passive={blade:.5};d.b.round=2;d.act();
  assert.equal(d.b.enemy,1);assert.equal(d.b.hp,0);
  const e=duel(2,8000);e.act();e.b.hp=2000;e.m.atk=1;
  assert.equal(e.act().damage,500);assert.ok(e.b.hp>0);assert.equal(e.f.echo.owed,undefined);
  e.m.atk=50000;e.act();assert.equal(e.b.hp,0);
});
test('组队中途读档保留器灵计数，切换法宝不干扰本场，伪造的战斗状态无法导入',()=>{
  for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    const s=hero(i,j);
    B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:240});assert.ok(B.join(s,0));
    assert.ok(B.begin(G,s,0,6,0,true));assert.ok(B.turn(G,s));
    X.act(s,'bind',(i+1)%10);
    const t=reload(s);
    assert.equal(t.bonds.raid.magic.kit.artifact,i);
    while(B.turn(G,s))assert.deepEqual(B.turn(G,t),true);
    assert.deepEqual(s.bonds.raid,t.bonds.raid);
    for(const field of [{count:3},{spent:true,owed:true,unknown:1},{ring:2},{next:-1}]){
      const bad=structuredClone(t);bad.bonds.raid.magic.kit.echo=field;assert.throws(()=>reload(bad));
    }
  }
});

test('旧战沿用原剑气、兽魂和器影精度，重开后使用新数值',()=>{
  const s=hero(0,1);assert.equal(G.start(s,0),'');
  const f=s.run.fighter;
  assert.equal(f.kit.balance,128);
  const bad=structuredClone(s);
  delete bad.run.fighter.kit.art.later;
  assert.throws(()=>reload(bad));
  f.kit.balance=118;assert.throws(()=>reload(s));
  delete f.balance;delete f.kit.balance;delete f.kit.art.later;f.kit.art.blade=1.215;
  const t=reload(s),st={atk:10000,hp:10000};
  const hit=(f,turn=1)=>X.support(f,{round:turn,turn,hp:st.hp,cd:f.cd},st,true,{}).damage;
  assert.equal(hit(t.run.fighter),21870);
  assert.equal(hit(t.run.fighter,2),8505);
  f.balance=f.kit.balance=117;
  const rounded=reload(s).run.fighter;
  assert.equal(hit(rounded),21900);
  assert.equal(hit(rounded,2),8500);
  G.finish(t,'leave');assert.equal(G.start(t,0),'');
  assert.equal(hit(t.run.fighter),21600);
  const flag=kit(3,2),box=kit(5,1,[1,1]);
  delete flag.x.balance;delete box.x.balance;
  flag.x.art.strike=2.30; // Legacy kits stored 引魂 before the 85% form factor.
  assert.equal(flag.act(2).damage,39100);
  close(box.act(4).guard,(1-.23)*(1-.23*.75));
});

test('万魂幡按十魂成档，保留零头，千魂封顶。派生招式与器影只在最后取整',()=>{
  const s=hero(3),a=s.paths;
  for(const [deeds,strike] of [[9,1.30],[10,1.31],[11,1.31],[999,2.29],[1000,2.30],[1001,2.30]]){
    a.deeds[3]=deeds;
    assert.equal(X.artifactStats(s).strike,strike);
    assert.equal(a.deeds[3],deeds);
  }
  assert.equal(X.artifactPreview(s,3,2).strike,1.96);
  a.relicBook.shadows=[1,1];
  assert.deepEqual(X.artifactPreview(s,5,1).shadows,[.23,.175]);
  s.lv=18;a.artLv=1;
  const first=X.artifactPreview(s,0,1);
  assert.equal(first.blade,.34);assert.equal(first.later,.14);
});

test('万魂幡三式单独按阶成长，保留每个十魂档实际贡献和原有上限',()=>{
  const s=hero(3),x=s.paths;
  for(const [realm,form] of [[4,0],[4,1],[5,0],[5,1],[7,2],[8,0],[8,1],[8,2]]){
    s.lv=realm*9+8;
    const k=X.training(s).combat*[1,2.3,.85][form];
    for(let lv=1;lv<=G.Road.limit(s.lv).art;lv++){
      x.artLv=lv;x.deeds[3]=0;
      const base=X.artifactPreview(s,3,form).strike,old=40+lv*9;
      for(let souls=0;souls<=100;souls++){
        x.deeds[3]=souls*10+9;
        const delta=Math.round((old+souls)*k+1e-8)-Math.round(old*k+1e-8);
        close(X.artifactPreview(s,3,form).strike,base+delta/100);
      }
    }
  }
});

test('三十式逐境逐阶可读档，同阶认主、突破与升阶不会降低已有战斗效果',()=>{
  const s=hero(0),x=s.paths;x.deeds[3]=0;
  const unlock=[[0,0,8],[0,0,4],[1,1,8],[4,4,7],[3,4,7],[2,2,7],[5,5,5],[6,6,6],[7,7,7],[8,8,8]];
  for(let id=0;id<10;id++)for(let form=0;form<3;form++){
    x.artifact=id;x.relicBook.forms[id]=form;
    const seen=new Map();
    for(let realm=unlock[id][form];realm<=8;realm++){
      s.lv=realm*9+8;
      for(let lv=1;lv<=G.Road.limit(s.lv).art;lv++)for(let awake=0;awake<=1;awake++){
        x.artLv=lv;x.spirits[id]=!!awake;
        const kit=X.combatKit(s);
        assert.ok(C.validTreasure(kit,0),[realm,id,form,lv,awake].join('/'));
        const {period,a,b,...values}=X.artifactPreview(s,id,form);
        if(id===5){
          for(const key of ['blade','guard','heal','ring','shadows'])delete values[key];
          for(let slot=0;slot<4;slot++){
            x.relicBook.shadows=[slot,slot];
            const [first,second]=X.artifactPreview(s,id,form).shadows;
            values['first'+slot]=first;values['second'+slot]=second;
          }
        }
        for(const key of [[realm,lv-1,awake],[realm-1,lv,awake],[realm,lv,awake-1]]){
          const old=seen.get(key.join('/'));
          if(old)for(const field in values)assert.ok(values[field]>=old[field],
            [realm,id,form,lv,awake,field,old[field],values[field]].join('/'));
        }
        seen.set([realm,lv,awake].join('/'),values);
      }
    }
  }
});
