'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {X,Bonds:B}=G,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const companion=(s,id=1,change={})=>X.adoptWild(s,{
  id,mob:32,z:0,wins:5,arts:[12,4,0],spell:12,grade:2,talent:1,rare:false,awakened:true,
  story:['竹根下的小徒弟。','去寒月洞历练。','回来时剑上还沾着霜。'],...change
},half);
function owner(){
  const s=role(63);s.clears.fill(1);s.paths.depths.fill(3);s.known.fill(1);s.active=[];
  return s;
}
test('奇遇同种灵宠独立保留，孵化、天赋择优与出战位置互不覆盖',()=>{
  const s=owner(),x=s.paths;
  x.eggs[0]=2;X.act(s,'hatch',0,half);X.act(s,'hatch',0,()=>0);
  const old=structuredClone(x),i=companion(s),j=companion(s,2,{talent:0,grade:4,rare:true});
  assert.deepEqual([i,j,x.companion],[9,10,0]);
  assert.deepEqual(x.pets.slice(0,9),old.pets);assert.deepEqual(x.hatch,old.hatch);
  assert.equal(companion(s),-1);assert.equal(x.pets.length,11);
  X.act(s,'adopt',1);assert.equal(x.pets[0].rare,true);
  assert.deepEqual(x.pets[i].wild.story,['竹根下的小徒弟。','去寒月洞历练。','回来时剑上还沾着霜。']);
  assert.equal(x.pets[j].trait,0);assert.ok(x.pets[j].rare);
  assert.deepEqual(reload(s).paths.pets,x.pets);
  const before=structuredClone(x);X.act(s,'capture',i);X.act(s,'hatch',i);
  assert.deepEqual(x,before);
});
test('灵宠沿用境界上限、御灵丹和原身精魄，首宠自动出战，普通灵卵池仍为九种',()=>{
  for(const {z,mob} of G.Wild.catalog){
    const s=owner(),x=s.paths,i=companion(s,1,{z,mob});
    assert.equal(i,x.companion);assert.equal(x.eggs.length,9);
    const pet=x.pets[i];
    for(let j=0;j<3;j++)X.act(s,'feed',i);
    assert.equal(pet.lv,5);x.cores[z]=3;
    const attack=X.petAttack(s);X.act(s,'evolve',i);
    assert.equal(x.cores[z],0);assert.equal(X.petAttack(s),attack*1.6);
    pet.lv=20;assert.ok(Number.isFinite(G.stats(s).power));assert.ok(Number.isFinite(G.displayStats(s).power));
    const evolved=X.petAttack(s);
    x.medicine[6]=1;assert.equal(X.drink(s,6),'');assert.equal(X.petAttack(s),evolved*2);
    assert.deepEqual(reload(s).paths.pets,x.pets);
  }
});
test('灵兽园保留初遇、复仇与最后一战的回忆，旧小传更替后仍可查阅',()=>{
  const s=owner(),story=['初遇','百折不挠 · 赢下再战','第三场','第四场','第五场'];
  const i=companion(s,1,{story});
  story[1]='已离去';
  assert.deepEqual(reload(s).paths.pets[i].wild.story,['初遇','百折不挠 · 赢下再战','第五场']);
});
test('山中灵宠在配装、出战和作战快照内不能放归，空位复用不误删同种',()=>{
  const s=owner(),x=s.paths,i=companion(s),j=companion(s,2);
  assert.ok(X.releaseWild(s,i,1));G.Plans.save(s,0);X.act(s,'deploy',j);
  assert.match(X.releaseWild(s,i,1),/配装/);
  assert.equal(G.applyPlan(s,0),'');assert.equal(x.companion,i);s.plans[0]=null;
  assert.equal(G.start(s,0),'');X.act(s,'deploy',j);
  assert.match(X.releaseWild(s,i,1),/战斗/);G.finish(s,'leave');
  assert.equal(X.releaseWild(s,i,1),'');assert.equal(x.pets[i],null);
  assert.equal(reload(s).paths.companion,j);
  assert.equal(companion(s,3),i);assert.ok(X.releaseWild(s,i,1));
  assert.equal(x.pets[i].wild.id,3);
  for(let id=4;id<=X.wildCap+1;id++)assert.ok(companion(s,id)>=9);
  assert.ok(X.wildFull(s));assert.equal(companion(s,100),-1);
  assert.equal(X.releaseWild(s,i,3),'');assert.ok(!X.wildFull(s));
  assert.equal(companion(s,100),i);assert.deepEqual(reload(s).paths.pets,x.pets);
});
test('奇遇宠独立协战替换本能，25 门功法在秘境与组队面对相同目标逐回合一致',()=>{
  for(const sp of G.spells){
    const s=owner();companion(s,1,{arts:[sp.id],spell:sp.id});
    assert.equal(G.start(s,7,3),'');
    const b=s.run,book=G.partyArts(s),p=book.stats;
    b.w=G.zones[7].mobs.length-1;b.fighter.stats.def=p.def=1e7;
    const m=G.foe(b);
    for(let t=1;t<=3;t++){
      b.hp=p.hp;b.enemy=m.hp;
      const cast=G.raidCast(book,{...p,max:p.hp},m.hp,m.hp,false,
        {boss:true,def:m.def,turn:t,move:!!G.special(b,t),rage:b.rage});
      const ev=G.beat(s);
      assert.deepEqual([ev.damage,ev.heal,ev.stun,ev.combo],
        [cast.damage,cast.heal,cast.stun,cast.notes.join('·')],sp.name);
      assert.equal(ev.combo.includes('灵宠·'+sp.name),t===2);
      assert.equal(b.fighter.kit.wild.cd,t===1?0:sp.cd-(t-2));
      assert.deepEqual(b.fighter.kit.wild,book.kit.wild);
      assert.deepEqual(reload(s).run.fighter.kit,b.fighter.kit);
    }
  }
});
test('灵宠战前功法锁定，换招不干扰秘境和世界首领，战后可用本能或新功法',()=>{
  const s=owner(),i=companion(s);assert.equal(G.start(s,0),'');
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:240});assert.ok(B.join(s,0));
  assert.ok(B.begin(G,s,0,5));
  const expected=structuredClone(s);X.teachWild(s,i,4);
  assert.match(X.teachWild(s,i,16),/未曾学过/);
  assert.equal(G.partyArts(s).kit.wild.spell,4);
  const loaded=reload(s);
  assert.equal(loaded.run.fighter.kit.wild.spell,12);
  while(B.turn(G,expected)){
    assert.ok(B.turn(G,loaded));assert.deepEqual(loaded.bonds.raid,expected.bonds.raid);
  }
  X.teachWild(s,i,-1);
  const k=G.partyArts(s),stats=k.stats,cast=G.raidCast(k,{...stats,max:stats.hp},1e6,1e6,false,{turn:2});
  assert.deepEqual(cast.notes,['协击']);
  assert.equal(k.kit.wild.cd,0);
});
test('后手焰铠、主宠天罡震岳与法宝反震可叠到 347%，续战不丢失也不重复',()=>{
  for(const tower of [false,true]){
    const s=owner(),x=s.paths;
    s.lv=80;s.active=[12,20];companion(s,1,{arts:[20],spell:20});
    if(tower){x.artifact=2;x.artOwned[2]=true;x.spirits[2]=true;x.artLv=10}
    B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:200});assert.ok(B.join(s,0));
    assert.ok(B.begin(G,s,0,5,0,true));
    assert.ok(B.turn(G,s));assert.ok(B.turn(G,s));
    const hero=s.bonds.raid.team[0];
    assert.ok(Math.abs(hero.response.reflect-(tower?3.47:3.25))<1e-10);
    const resumed=reload(s);
    for(const value of [-.01,3.471,'3.47',null]){
      const bad=structuredClone(s);bad.bonds.raid.team[0].response.reflect=value;
      assert.throws(()=>reload(bad),{code:'SAVE_VALIDATE'});
    }
    const rate=hero.response.reflect;
    let boss;
    assert.ok(B.turn(G,s));assert.ok(B.turn(G,resumed,false,e=>boss=e.steps.find(a=>a.kind==='boss')));
    assert.ok(boss.actors[0].taken>0);
    assert.equal(boss.damage,Math.round(boss.actors[0].taken*rate));
    assert.deepEqual(resumed.bonds.raid,s.bonds.raid);
    assert.equal(hero.response.reflect,tower?.22:0);
  }
});
test('奇遇宠存档校验覆盖来源、偷师、故事、出战身份与战斗冷却',()=>{
  const s=owner(),i=companion(s);assert.equal(G.start(s,0),'');
  for(const edit of [
    (p,k)=>p.wild.mob=33,(p,k)=>p.wild.arts=[12,12],(p,k)=>p.wild.story=['甲'.repeat(181)],
    (p,k)=>p.wild.spell=3,(p,k)=>k.wild.cd=10,(p,k)=>k.wild.id++,
    (p,k)=>k.wild.ember={turns:3,damage:9},(p,k)=>k.wild.weave={cold:5},
    (p,k)=>k.wild.spell=6,(p,k)=>delete k.wild
  ]){
    const t=structuredClone(s);edit(t.paths.pets[i],t.run.fighter.kit);
    assert.throws(()=>reload(t));
  }
  const old=owner();assert.deepEqual(reload(old).paths.pets,Array(9).fill(null));
});
test('灵兽园分栏、回忆文本、切招、确认放归和普通灵卵入口完整',()=>{
  const s=owner(),i=companion(s,1,{story:['<b>故人</b>']});
  const p=ui({[key]:JSON.stringify(s)}),sheet=()=>p.document.getElementById('sheet');
  const go=(a,id,host='#sheet')=>p.click(host+' [data-a="x-'+a+'"][data-id="'+id+'"]');
  p.click('#nav-journey');go('go',2);
  assert.match(sheet().textContent,/灰竹鼠/);assert.match(sheet().textContent,/<b>故人<\/b>/);
  assert.doesNotMatch(sheet().textContent,/NaN|undefined|捕捉灵卵/);
  go('teachWild',4);assert.equal(p.state().paths.pets[i].wild.spell,4);
  go('deploy',i);go('askRelease',i);p.click('#popup [data-a="close"]');
  assert.equal(p.state().paths.pets.length,10);
  go('askRelease',i);go('releaseWild',1,'#popup');
  assert.equal(p.state().paths.pets.length,9);assert.match(sheet().textContent,/捕捉灵卵/);
});

test('奇遇宠进化后 19 升 20 时，预览含同心，培养实得与预测一致',()=>{
  const s=owner(),i=companion(s);s.lv=36;
  Object.assign(s.paths.pets[i],{power:80,growth:110,lv:19,xp:400,evo:true});
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');p.click('#sheet [data-a=x-go][data-id="2"]');
  const forecast=p.document.querySelector('.petTrain').textContent;
  assert.match(forecast,/培养一次 → 20 级 · 经验 25 \/ 500.*含同心 \+15%/);
  const hit=s=>Math.round(G.stats(s).atk*X.combatKit(s).pet).toLocaleString('en-US');
  const before=hit(p.state());
  p.click('#sheet [data-a=x-feed]');
  assert.equal(p.state().paths.pets[i].lv,20);
  assert.ok(forecast.includes(before+' → '+hit(p.state())));
});
