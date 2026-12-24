'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const {X}=G,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const noRoll=()=>assert.fail('操作被拒绝时不应重新抽取天赋');
function owned(id){
  const s=role(76),x=s.paths;
  x.eggs[id]=1;X.act(s,'hatch',id,half);
  Object.assign(x.pets[id],{lv:8,xp:53,evo:true});
  return s;
}

test('孵化与洗练沿用公示的 4% 变异概率和同一判定边界',()=>{
  assert.equal(X.petMutation,.04);
  const s=role(76),x=s.paths;
  x.eggs[0]=3;
  X.act(s,'hatch',0,()=>X.petMutation-Number.EPSILON);assert.ok(x.pets[0].rare);
  X.act(s,'petWash',0,()=>X.petMutation);assert.equal(x.hatch.rare,false);
  X.act(s,'petAgain',0,()=>X.petMutation-Number.EPSILON);assert.ok(x.hatch.rare);
});

test('九种灵宠洗练等价于先捕捉再孵化，已有同种灵卵时只用一枚',()=>{
  for(const {id,z,capture} of X.pets)for(const eggs of [0,2]){
    const s=owned(id),x=s.paths;
    x.eggs[id]=eggs;x.cores.fill(30);
    const expected=structuredClone(s);
    assert.equal(X.petWashCost(x,id),eggs?0:capture);
    if(!eggs)X.act(expected,'capture',id);
    X.act(expected,'hatch',id,()=>0);
    X.act(s,'petWash',id,()=>0);
    assert.deepEqual(s,expected);
    assert.equal(x.cores[z],eggs?30:30-capture);
    assert.equal(x.eggs[id],eggs?1:0);
    assert.ok(x.hatch.rare&&!x.pets[id].rare);
  }
});

test('已有待选灵宠时连点和跨灵宠洗练均被拦截，恢复存档仍可择一，灵果只返一次',()=>{
  for(const useNew of [0,1]){
    const s=owned(6),x=s.paths;
    x.eggs[5]=2;X.act(s,'hatch',5,half);
    x.cores[8]=12;
    const old=structuredClone(x.pets[6]);
    X.act(s,'petWash',6,()=>0);
    const t=reload(s),y=t.paths;
    assert.deepEqual(y,x);
    const baby=structuredClone(y.hatch);
    for(const id of [6,5])X.act(t,'petWash',id,noRoll);
    X.act(t,'hatch',5,noRoll);
    assert.deepEqual(y,x);
    X.act(t,'adopt',useNew);
    X.act(t,'adopt',1-useNew);
    assert.equal(y.hatch,null);
    assert.equal(y.fruit,x.fruit+1);
    assert.equal(y.companion,6);
    assert.deepEqual(y.pets[6],useNew?{...baby,lv:8,xp:53,evo:true}:old);
    assert.deepEqual(reload(t).paths,y);
  }
});

test('灵卵足够可在零精魄时洗练，灵卵耗尽和精魄不足时不扣材料',()=>{
  const s=owned(7),x=s.paths;
  x.eggs[7]=1;
  X.act(s,'petWash',7,half);assert.equal(x.hatch.id,7);
  X.act(s,'adopt',0);
  x.cores.fill(60);x.cores[9]=5;x.eggs[8]=1;
  const before=structuredClone(s);
  assert.equal(X.petWashCost(x,7),6);
  assert.match(X.act(s,'petWash',7,noRoll),/需 6 枚.*精魄/);
  assert.deepEqual(s,before);
  x.cores[9]=6;
  X.act(s,'petWash',7,half);
  assert.equal(x.hatch.id,7);assert.equal(x.cores[9],0);
  assert.equal(x.eggs[8],1);
});

test('未孵化、奇遇灵宠和无效编号不能洗练，普通孵化不会自动花费精魄',()=>{
  const s=owned(0),x=s.paths;
  s.known.fill(1);x.cores.fill(20);x.eggs[1]=1;
  const wild=X.adoptWild(s,{id:1,mob:32,z:0,wins:5,arts:[0],spell:0,grade:2,
    talent:1,rare:false,awakened:true,story:[]},half);
  assert.equal(wild,X.pets.length);
  const before=structuredClone(s);
  for(const id of [1,wild,100,-1,0.1,'0',undefined,null]){
    assert.equal(X.petWashCost(x,id),null);
    X.act(s,'petWash',id,noRoll);
  }
  X.act(s,'hatch',0,noRoll);
  assert.deepEqual(s,before);
});

test('战中洗练并采用新天赋，当前秘境与组队战斗沿用开战时的灵宠',()=>{
  const s=owned(0),B=G.Bonds;
  s.paths.eggs[0]=1;
  assert.equal(G.start(s,0),'');
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:240});
  assert.ok(B.join(s,0));assert.ok(B.begin(G,s,0,5));
  const before=reload(s);
  X.act(s,'petWash',0,()=>0);X.act(s,'adopt',1);
  const after=reload(s);
  assert.notEqual(X.petAttack(after),X.petAttack(before));
  assert.deepEqual(after.run.fighter,before.run.fighter);
  assert.deepEqual(after.bonds.raid,before.bonds.raid);
});

test('保留再洗等同于保留原宠再洗练，用完同种灵卵再花精魄，每次只返一枚灵果',()=>{
  for(const {id,z,capture} of X.pets){
    const s=owned(id),x=s.paths;
    x.pets[id].rare=true;x.eggs[id]=2;x.cores[z]=capture*2;
    X.act(s,'petWash',id,half);
    const expected=structuredClone(s),fruit=x.fruit;
    for(const rng of [()=>.8,()=>0]){
      X.act(expected,'adopt',0);
      X.act(expected,'petWash',id,rng);
      X.act(s,'petAgain',id,rng);
      assert.deepEqual(s,expected);
    }
    assert.equal(x.eggs[id],0);assert.equal(x.cores[z],capture);
    assert.equal(x.fruit,fruit+2);
    assert.ok(x.hatch.rare);
    const restored=reload(s);
    X.act(restored,'petAgain',id,noRoll);
    assert.deepEqual(restored.paths,x);
  }
});

test('无候选、编号不匹配、精魄不足或灵果已满时再洗不扣费、不放归，仍能选择原候选',()=>{
  const s=owned(0),x=s.paths;
  x.eggs[1]=2;X.act(s,'hatch',1,half);
  x.eggs[0]=1;x.cores.fill(30);
  const initial=structuredClone(s);
  X.act(s,'petAgain',0,noRoll);assert.deepEqual(s,initial);
  X.act(s,'petWash',0,half);
  x.cores[0]=2;
  const before=structuredClone(s);
  for(const id of [1,0,undefined,-1])X.act(s,'petAgain',id,noRoll);
  assert.deepEqual(s,before);
  x.cores[0]=3;x.fruit=1e12;
  const full=structuredClone(s);
  X.act(s,'petAgain',0,noRoll);assert.deepEqual(s,full);
  const restored=reload(before);
  X.act(restored,'adopt',1);
  assert.deepEqual(restored.paths.pets[0],{...before.paths.hatch,lv:8,xp:53,evo:true});
  assert.equal(restored.paths.fruit,before.paths.fruit+1);
});
