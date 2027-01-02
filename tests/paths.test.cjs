'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js'),X=G.X;
const half=()=>.5,low=()=>0,high=()=>.9999;
const reload=s=>G.restore(JSON.stringify(s));
const tick=(s,ms,rng=half)=>G.advance(s,s.clock+ms,rng);
function hero(lv=0){
  const s=G.fresh(0,half);
  G.chooseRole(s,'female','梨月');
  s.lv=lv;s.xp=0;
  return s;
}
function fight(z,w,setup=()=>{}){
  const s=hero();s.clears.fill(1);s.lv=G.zones[z].lv;
  setup(s);
  assert.equal(G.start(s,z),'');
  const b=s.run;b.w=w;b.enemy=G.foe(b).hp;
  return s;
}
function pet(s,i,rng=half){
  s.paths.eggs[i]++;X.act(s,'hatch',i,rng);
  return s.paths.pets[i];
}

test('V7 读档保留在途战斗、穿戴和手动偏好，只有新角色默认三倍连战',()=>{
  const s=hero();assert.ok(s.repeat);assert.equal(s.speed,3);
  s.repeat=false;s.speed=1;s.equip[0]=G.item(s,0,true,low);G.start(s,0);tick(s,340);
  delete s.paths;delete s.run.tower;
  const newer=reload(s);
  assert.deepEqual(newer.paths,X.init());assert.deepEqual(newer.run,s.run);
  assert.equal(newer.repeat,false);assert.equal(newer.speed,1);assert.deepEqual(newer.equip,s.equip);
  tick(newer,710);assert.equal(newer.run.turn,1);assert.equal(newer.run.elapsed,0);
});

test('十境 130 关包含 112 种妖兽和 112 个命名招式，九尾灵狐在大乘六重守关',()=>{
  const ids=G.zones.flatMap(z=>z.mobs);
  assert.equal(G.beasts.length,112);assert.equal(new Set(G.beasts).size,112);
  assert.equal(G.monsterSkills.length,112);
  for(const z of G.zones){
    assert.equal(new Set(z.mobs).size,z.mobs.length);
    assert.equal(G.elite(z.i,z.mobs.length-1),false);
    assert.equal(z.mobs.filter(id=>id>=64).length,z.i===9?3:5);
  }
  assert.equal(ids.length,130);assert.equal(new Set(ids).size,112);
  assert.equal(new Set(G.monsterSkills.map(m=>m[0])).size,112);
  assert.deepEqual(G.zones.map(z=>G.beasts[z.boss]),['苍鬃狼王','寒潭蟒','赤鬃熊王','阴司鬼将','啸月白虎','金雷麒麟','镇泽玄武','吞星巨鲲','九尾灵狐','灭世雷龙']);
  assert.deepEqual(G.zones.filter(z=>z.mobs.includes(2)).map(z=>G.rank(z.lv)),['大乘六重']);
  for(const z of G.zones)for(const [w,id] of z.mobs.entries()){
    const b={z:z.i,w,turn:0},first=G.isBoss(b)?2:G.elite(z.i,w)?3:1;
    assert.equal(G.foe(b).id,id);assert.ok(G.moveFor(b)[1]);
    if(first>1)assert.equal(G.special(b,first-1),null);
    assert.equal(G.special(b,first)[0],G.monsterSkills[id][0]);
    assert.equal(G.special(b,first+1),null);
    assert.equal(G.special(b,first+(G.isBoss(b)?4:3))[0],G.moveFor(b)[0]);
  }
});

test('普通妖兽的毒伤、破甲、吸血及封脉直接改变实战结果',()=>{
  const snake=fight(0,3),p=G.stats(snake),m=G.foe(snake.run);
  const poison=G.beat(snake,half);
  assert.equal(poison.counter,'淬毒獠牙');
  assert.equal(poison.incoming,Math.round(m.atk*.88-p.def)+Math.round(p.hp*.02));
  const bug=fight(0,1),claw=G.beat(bug,half);
  assert.equal(claw.incoming,Math.round(G.foe(bug.run).atk*1.05-G.stats(bug).def*.65));
  const bat=fight(1,1),before=bat.run.enemy,drain=G.beat(bat,half);
  assert.equal(bat.run.enemy,before-drain.damage+Math.round(before*.06));
  const silk=fight(1,0);silk.run.cd[0]=3;
  assert.equal(G.beat(silk,half).counter,'寒丝');assert.equal(silk.run.cd[0],3);
});

test('旧秘境存档切换妖兽时可正常续战，冷却结束也无法手动追击',()=>{
  const s=fight(0,0),b=s.run;
  assert.equal(G.assist(s,half),null);
  assert.equal(b.turn,0);assert.equal(G.special(b)[0],'啮足');
  b.cooldown=2;
  b.enemy=1;G.beat(s,half);
  assert.equal(b.between,1);assert.equal(b.interrupted,undefined);
  const mid=reload(s);G.beat(mid,half);assert.equal(mid.run.w,1);
  assert.equal(G.beat(mid,half).counter,'双镰斩');assert.equal(mid.run.cooldown,0);assert.equal(G.assist(mid,half),null);
});

test('灵宠均可在指定秘境获得，首杀给灵卵，再捕捉消耗来源秘境精魄',()=>{
  for(const {mob,id,z} of X.pets){
    const w=G.zones[z].mobs.indexOf(mob);assert.ok(w>=0);
    const s=fight(z,w),x=s.paths;
    s.run.enemy=1;G.beat(s,half);
    assert.equal(x.eggs[id],1);assert.equal(x.seals,undefined);
    for(const rng of [half,low,low])X.drops(s,{z,w},mob,rng);
    const cost=id===6||id===7?6:3;
    assert.equal(x.eggs[id],1);x.cores[z]=cost-1;
    X.act(s,'capture',id);assert.equal(x.eggs[id],1);assert.equal(x.cores[z],cost-1);
    x.cores[z]++;X.act(s,'capture',id);assert.equal(x.eggs[id],2);assert.equal(x.cores[z],0);
    assert.equal(reload(s).paths.eggs[id],2);
  }
});

test('灵宠培养、变异、进化、同种取舍可读档，重新出战不丢等级',()=>{
  const s=hero(),x=s.paths,wolf=pet(s,0);
  assert.equal(x.companion,0);assert.equal(wolf.rare,false);
  for(let j=0;j<3;j++)X.act(s,'feed',0);
  assert.equal(wolf.lv,5);assert.equal(wolf.xp,50);
  const base=X.petAttack(s);x.cores[0]=3;s.stones=150;
  X.act(s,'evolve',0);assert.ok(wolf.evo);assert.equal(x.cores[0],0);assert.equal(s.stones,0);assert.equal(X.petAttack(s),base*1.6);
  pet(s,0,low);assert.ok(x.hatch.rare);
  const copy=reload(s);X.act(copy,'adopt',1);
  const kept=copy.paths.pets[0];assert.ok(kept.evo&&kept.rare);assert.equal(kept.lv,5);assert.equal(kept.xp,50);
  assert.equal(copy.paths.hatch,null);X.act(copy,'deploy',0);assert.equal(X.petAttack(copy),0);
  X.act(copy,'deploy',0);assert.ok(X.petAttack(copy)>0);
});

test('寒潭蟒冻结、玄武减伤，神凰在同一轮仅可救主一次',()=>{
  const boss=G.zones[0].mobs.length-1,frost=fight(0,boss,h=>pet(h,1));frost.run.round=4;
  assert.equal(G.beat(frost,half).incoming,0);
  const s=fight(0,boss,h=>pet(h,6)),b=s.run;s.repeat=false;
  pet(s,4);X.act(s,'deploy',4);assert.equal(X.support(s,b,G.stats(s),false).guard,.84);
  assert.equal(b.fighter.kit.companion,6);b.hp=1;G.beat(s,half);
  assert.equal(b.hp,Math.ceil(G.stats(s).hp*.35));assert.ok(reload(s).run.revived);
  b.hp=1;G.beat(s,half);assert.equal(s.result.status,'loss');
});

test('领取法宝后可切换，吞噬保留高分、锁定、锁词条、神装和已穿戴装备',()=>{
  const s=hero(),x=s.paths;
  X.act(s,'bind',0);assert.equal(x.artifact,-1);s.clears[0]=1;
  s.clears[1]=1;s.crafted=12;x.build[3]=2;X.act(s,'claimTreasure',1);
  s.lv=36;s.clears[3]=5;for(const id of [0,1,2])pet(s,id);
  X.act(s,'claimTreasure',3);X.act(s,'bind',3);assert.equal(x.artifact,3);
  const list=[0,1,2,3,4].map(q=>G.makeGear(s,0,0,q,half));s.bag=list.slice();
  list[1].locked=true;list[2].mark=1;x.iron=10;
  X.gearAction(s,list[2],'attune',0);assert.equal(list[2].attune,0);assert.ok(list[2].locked);
  X.gearAction(s,list[3],'pin',0);
  s.equip[1]=G.makeGear(s,0,1,0,half);G.keep(s,G.makeRelic(s,7,3,half));
  X.devour(s,[...list,s.equip[1],s.vault[0]].map(g=>g.id));
  assert.deepEqual(s.bag,list.slice(1));assert.ok(s.equip[1]);assert.equal(s.vault.length,1);
  assert.equal(x.essence,X.foodValue(list[0]));
  s.lv=36;x.essence=10000;x.iron=80;x.cores[1]=10;x.wisdom=120;s.stones=10000;
  X.act(s,'awaken');assert.ok(!x.spirits[3]);
  for(let j=0;j<4;j++)X.act(s,'temper');
  x.deeds[3]=300;X.act(s,'inquire',6+X.questions[3].answer);X.act(s,'awaken');assert.ok(reload(s).paths.spirits[3]);assert.equal(x.wisdom,96);
  assert.ok(X.support(s,{round:2},G.stats(s),false).damage>0);
});

test('洞府在线与离线共用收成时间，切种、停炉及全天上限均生效',()=>{
  const s=hero(),x=s.paths;s.stones=180;s.auto=false;
  for(let i=0;i<6;i++)X.act(s,'build',i);
  assert.deepEqual(x.build,[1,1,1,1,1,1]);assert.equal(s.stones,0);
  X.act(s,'autoBrew',2);pet(s,0);const other=reload(s);
  tick(s,75*60000+1234);for(let i=0;i<4500;i++)tick(other,1000);tick(other,1234);
  assert.deepEqual(other.paths,x);assert.ok(Math.abs(other.xp-s.xp)<1e-6);
  assert.equal(x.rest,1234);assert.equal(s.stones,150);assert.equal(x.iron,21);
  assert.equal(x.wisdom,40);assert.equal(s.pills[1],10);assert.equal(x.herbs,0);
  assert.equal(x.pets[0].lv,2);assert.equal(x.omen,-1);assert.equal(x.minutes,75);
  X.act(s,'sow');X.act(s,'autoBrew',0);
  const report=tick(s,2*G.CAP);
  assert.equal(report.delta,G.CAP);assert.equal(x.fruit,290);assert.equal(x.minutes,1515);
  assert.deepEqual(reload(s).paths,x);
});

test('炼丹判定成功和品阶，叠加时长，离线结算在药效到期处分段',()=>{
  const s=hero(),x=s.paths;s.auto=false;
  X.act(s,'brew',0,low);assert.equal(x.herbs,12);
  X.act(s,'build',3);X.act(s,'brew',0,high);assert.equal(x.herbs,6);assert.equal(s.crafted,0);
  X.act(s,'brew',0,low);assert.equal(x.medicine[2],1);
  const base=G.rate(s);
  X.act(s,'drink',2);assert.equal(x.effects[0],1800000);
  x.medicine[0]++;X.act(s,'drink',0);assert.equal(x.effects[0],2400000);
  const boosted=G.rate(s);assert.ok(boosted>base);
  tick(s,3000000);assert.equal(G.rate(s),base);
  assert.ok(Math.abs(s.xp-boosted*2400-base*600)<1e-5);
});

test('定向炼器受通关、丹炉和容量限制，成功后按指定部位入包',()=>{
  const s=hero(),x=s.paths;
  x.cores[1]=2;X.act(s,'build',3);s.stones=160;
  X.act(s,'smith',7,low);assert.equal(s.bag.length,0);
  s.clears[1]=1;X.act(s,'smith',7,low);
  const [it]=s.bag;assert.equal(it.slot,3);assert.equal(it.zone,1);assert.equal(it.q,4);assert.ok(it.locked);
  assert.equal(s.stones,0);assert.equal(x.iron,0);assert.equal(x.cores[1],0);
  x.cores[1]=2;x.iron=6;s.stones=160;
  while(s.bag.length<G.BAG)s.bag.push(G.item(s,1,false,half));
  X.act(s,'smith',7,low);assert.equal(x.cores[1],2);assert.equal(s.stones,160);reload(s);
});

test('定向炼器仅仙品自动锁定，珍品和玄品可手动锁定，失败不改变已有装备',()=>{
  const s=hero(18),x=s.paths;
  s.clears[1]=1;x.build[3]=1;x.cores[1]=8;x.iron=24;s.stones=640;
  for(const [roll,q,locked] of [[.5,2,false],[.2,3,false],[0,4,true]]){
    const rolls=[0,roll];
    const msg=X.act(s,'smith',7,()=>rolls.shift()??.5);
    const item=s.bag.at(-1);
    assert.equal(item.q,q);assert.equal(item.locked,locked);
    assert.equal(item.forge,0);assert.equal(item.mark,undefined);
    assert.equal(msg,'炼成'+G.qualities[q]+G.itemName(item)+(locked?'，已锁定':'，已收入行囊'));
  }
  assert.deepEqual(reload(s).bag.map(g=>g.locked),[false,false,true]);
  for(const g of s.bag.slice(0,2))G.toggleLock(s,g.id);
  const before=structuredClone(s.bag);
  assert.match(X.act(s,'smith',7,high),/炉火失控/);
  assert.deepEqual(reload(s).bag,before);assert.ok(before.every(g=>g.locked));
  assert.equal(s.gearCount,3);assert.equal(x.cores[1]+x.iron+s.stones,0);
});

test('十境的首领和小怪都只掉基础神装，旧铸造指令不扣材料也不占用装备序号',()=>{
  const s=hero(80),x=s.paths;
  for(const {i:z} of G.zones)for(const boss of [false,true])for(const info of G.baseRelics){
    const {slot}=info,seq=[0,(slot+(info.type===6?.75:.25))/4],it=G.rollRelic(s,z,boss,()=>seq.shift()??.5);
    assert.equal(it.forge,0);assert.equal(it.mark,undefined);
    assert.equal(G.relicInfo(it),info);assert.equal(it.zone,z);assert.equal(it.slot,slot);
    assert.equal(it.seal,undefined);assert.equal(it.hunt,undefined);assert.ok(it.locked);
    assert.equal(G.rollRelic(s,z,boss,()=>.001),null);
  }
  x.cores.fill(1000);x.iron=5000;
  const before=structuredClone(s);
  for(let id=0;id<4;id++)assert.equal(X.act(s,'legend',id,half),'未知操作');
  assert.deepEqual(s,before);assert.equal(G.legend,undefined);assert.equal(X.legendRecipe,undefined);
});

test('锁词条洗练保留原位，重铸按标价扣除，升纹后可花费玄铁切换属性并保留锁定',()=>{
  const s=hero(),x=s.paths,g=G.makeGear(s,2,1,3,low);
  s.bag.push(g);x.sand=18;x.iron=40;s.stones=800;
  const pinned=g.mods[1];
  X.gearAction(s,g,'pin',1);
  assert.equal(X.washCost(g),18);X.gearAction(s,g,'wash',0,high);
  assert.ok(g.locked);assert.equal(g.mods[1],pinned);assert.equal(x.sand,0);
  assert.equal(new Set(g.mods.map(m=>m[0])).size,3);
  X.gearAction(s,g,'reforge',0,half);assert.equal(g.q,3);assert.equal(s.stones,800);
  X.gearAction(s,g,'pin',1);X.gearAction(s,g,'reforge',0,half);
  assert.equal(g.q,4);assert.equal(g.mods.length,4);assert.equal(x.iron,0);assert.equal(s.stones,0);
  s.clears[1]=1;x.iron=1180;s.stones=6650;
  assert.match(X.gearAction(s,g,'attune',0),/强化至 \+5/);assert.equal(g.attune,undefined);
  for(let i=0;i<5;i++)assert.equal(G.forgeItem(s,g.id,half),'');
  assert.equal(g.mark,1);assert.ok(!('runes' in x));
  const cost=[s.stones,x.iron];
  X.gearAction(s,g,'attune',0);assert.equal(g.attune,0);
  X.gearAction(s,g,'attune',1);assert.equal(g.attune,1);
  assert.ok(g.locked);assert.equal(G.recycle(s,[g.id]),0);
  X.gearAction(s,g,'attune',3);assert.equal(g.attune,undefined);
  assert.deepEqual([s.stones,x.iron],[cost[0],cost[1]-100]);assert.equal(G.toggleLock(s,g.id),'');reload(s);
});

test('两件和四件套装与灵纹属性在穿脱时实时计算',()=>{
  const s=hero();
  for(let slot=0;slot<4;slot++)s.equip[slot]=G.makeGear(s,0,slot,0,half);
  const base=G.bonuses(s,[null,null,null,null]);
  const two=G.bonuses(s,[...s.equip.slice(0,2),null,null]);
  assert.equal(two.atk-base.atk,5);assert.equal(two.speed,base.speed);
  assert.equal(G.bonuses(s).speed-base.speed,10);
  s.equip[0].mark=3;X.gearAction(s,s.equip[0],'attune',0);
  assert.equal(G.bonuses(s).atk-base.atk,11);
  G.unequip(s,0);assert.equal(G.bonuses(s).speed,base.speed);assert.equal(G.bonuses(s).atk,two.atk);
});

test('五种心法可切换并精进，剑气、缩短冷却、反震、叠毒与召灵分别生效',()=>{
  const s=hero(),x=s.paths;
  X.act(s,'style',0);assert.equal(x.style,-1);
  G.join(s,0);x.wisdom=50;
  const cast=(i,t)=>{X.act(s,'style',i);X.act(s,'study',i);
    const b={turn:t,round:t,cd:[2]};return [X.support(s,b,G.stats(s),false),b]};
  assert.ok(cast(0,3)[0].damage>0);assert.equal(cast(1,4)[1].cd[0],1);
  assert.ok(cast(2,1)[0].thorns>0);assert.ok(cast(3,7)[0].notes.includes('毒伤×5'));
  assert.ok(cast(4,2)[0].damage>0);assert.equal(x.wisdom,0);
  assert.deepEqual(reload(s).paths.mastery,[1,1,1,1,1]);
});

test('五宗贡献、兑换和晋升按宗门保留，境界不足时不扣贡献',()=>{
  const s=hero(),x=s.paths;
  G.join(s,0);s.pills[1]=10;
  X.act(s,'donate',1);X.act(s,'donate',1);X.act(s,'promote');
  assert.equal(x.rank[0],0);assert.equal(x.merit[0],20);assert.equal(s.pills[1],0);
  s.lv=4;X.act(s,'promote');assert.equal(x.merit[0],0);assert.equal(x.rank[0],1);
  x.merit[0]=48;const before=x.wisdom;X.sectTrade(s,'exchange',2,3,false);assert.equal(x.wisdom,before+90);assert.equal(x.merit[0],0);
  s.stones=600;G.join(s,1);X.drops(s,{z:0,w:2},34,low);X.drops(s,{z:0,w:G.zones[0].mobs.length-1},35,low);
  assert.deepEqual(x.merit,[0,3,0,0,0]);G.join(s,0);assert.deepEqual(x.rank,[1,0,0,0,0]);
  s.lv=80;x.merit[0]=X.rankCost.slice(2).reduce((n,v)=>n+v,0);
  for(let k=0;k<5;k++)X.act(s,'promote');
  assert.equal(x.rank[0],5);assert.equal(x.merit[0],0);reload(s);
});

test('整点不再触发山中奇遇，旧操作无法结算',()=>{
  const s=hero();
  assert.equal('omens' in X,false);assert.equal('omenMinutes' in X,false);
  assert.equal(s.paths.omen,-1);
  X.clock(s,3600000,()=>assert.fail('整点不应消耗随机数'));
  assert.equal(s.paths.minutes,60);assert.equal(s.paths.omen,-1);
  assert.ok(!s.logs.some(l=>l.text.includes('待抉择')));
  const before=structuredClone(s);
  for(const choice of [0,1])assert.equal(X.act(s,'omen',choice,low),'未知操作');
  assert.deepEqual(s,before);
});

test('旧档清除山中奇遇待办，保留已获资源和其他日志，反复读档不补发',()=>{
  const s=hero();s.paths.sand+=12;s.paths.medicine[0]++;
  G.log(s,'云游药师 · 心得 +12，凝元丹 ×1','gold');
  G.log(s,'奇遇灵宠已归山。');
  const settled=reload(s);
  for(let id=-1;id<=6;id++){
    const old=structuredClone(s);old.paths.omen=id;
    G.log(old,'奇遇「古修遗府」待抉择，可在万象中查看。','gold');
    const migrated=reload(old);
    assert.deepEqual(migrated,settled);
    assert.deepEqual(reload(migrated),settled);
  }
});

test('通天塔未解锁不能进入，撤退和战败均不发奖励，挑战记录可恢复',()=>{
  const s=hero();assert.ok(G.startTower(s));s.clears[0]=1;
  assert.equal(G.startTower(s),'');assert.ok(G.startTower(s));
  assert.equal(reload(s).run.tower,1);G.finish(s,'leave');assert.equal(s.paths.floor,0);
  assert.equal(G.startTower(s),'');tick(s,60000);
  assert.equal(s.result.status,'loss');assert.equal(s.stones,120);
  assert.equal(reload(s).paths.floor,0);assert.equal(s.kills,0);
});

test('逐层实战登顶 81 层，首通奖励只发一次，不污染秘境掉落、通关和连战',()=>{
  const s=hero(G.MAX),x=s.paths;
  G.join(s,2);s.stones=1e7;s.clears[0]=1;
  s.equip=[7,5,4,6].map(i=>({...G.huntRelic(s,i,half),forge:12}));
  for(const id of [6,8])for(let j=0;j<5;j++)G.learn(s,id);
  let total=s.stones;
  for(let f=1;f<=81;f++){
    assert.equal(G.startTower(s),'');assert.equal(s.run.tower,f);
    assert.equal(G.foe(s.run).id,X.guardian(f).id);
    tick(s,30000);total+=120*f;
    assert.equal(s.run,null);assert.equal(s.result.status,'win','第 '+f+' 层');
    assert.equal(s.stones,total);assert.equal(reload(s).paths.floor,f);
  }
  assert.ok(G.startTower(s));assert.equal(s.stones,total);
  assert.equal(x.gems,undefined);assert.equal(x.sand,4+2*81+81*82/2+113);assert.ok(x.cores.every(n=>n===0));
  assert.equal(s.kills,0);assert.equal(s.gearCount,0);assert.equal(s.clears.join(''),'1000000000');
});

test('拒绝损坏的宠物、词条、宝石、建筑、法宝和跳层记录',()=>{
  const s=hero();pet(s,0);pet(s,0);s.bag.push(G.makeGear(s,0,1,3,half));
  s.bag[0].locked=true;s.clears[0]=1;G.startTower(s);reload(s);
  for(const change of [
    r=>r.paths.pets[0]=null,r=>r.paths.hatch.id=2,r=>r.paths.pets[0].lv=31,
    r=>r.paths.companion=5,r=>r.bag[0].pins=[0,0],r=>r.bag[0].gem=3,r=>r.bag[0].attune=3,
    r=>r.paths.build[3]=-2,r=>r.paths.awake=true,r=>r.run.tower=4,r=>r.paths.rest=60000
  ]){
    const t=reload(s);change(t);assert.throws(()=>reload(t));
  }
});
