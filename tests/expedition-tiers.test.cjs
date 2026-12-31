'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const {Bonds:B,Atlas:A,Voyage:D}=G;
function party(z=7,tier=3){
  const s=role(80);
  G.join(s,0);s.clears.fill(1);s.paths.depths.fill(3);
  for(const id of [8,20]){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{chapter:3,points:800,gear:10});
  }
  A.handle(s,'join',20);
  assert.equal(G.start(s,z,tier),'');
  return s;
}
const reload=s=>G.restore(JSON.stringify(s));
const depart=(s,encounter,variant=0)=>D.depart(G,s,{
  zone:s.run.z,buddy:20,preset:1,encounter,variant,
  ...(encounter==='trio'?{mode:'hidden',guest:8,seed:1337}:{mode:'expedition'})
},false,true);
const steps=({entry,frames})=>frames.flatMap((f,i)=>D.expandRound(G,entry,f,i)?.steps||[]);

test('十境远征继承实际挂机难度，保留普通路线、种子与旧行卷',()=>{
  for(let z=0;z<10;z++){
    let previous=0,seed;
    for(let tier=0;tier<4;tier++){
      const s=party(z,tier);
      const {entry,frames}=depart(s);
      assert.equal(entry.o.tier,tier);
      assert.equal(entry.o.seed,seed??=entry.o.seed);
      assert.ok(frames[0].total>previous);
      previous=frames[0].total;
      assert.ok(D.valid(s));
      if(tier)assert.ok(D.describe(entry).includes(G.tiers[tier].name));
      else{
        delete entry.o.tier;
        assert.deepEqual(B.duoRun(G,s,{...entry.o,snapshot:entry.snapshot}).frames,frames);
        assert.deepEqual(D.unpack(D.book(reload(s)).recent[0].history),frames);
      }
    }
  }
});

test('困难精英、噩梦合围、炼狱半血变化与十境专属招式进入逐招回放',()=>{
  const logs=[],actions=[];
  for(let tier=0;tier<4;tier++){
    const fight=depart(party(6,tier));
    logs.push(fight.frames.flatMap(f=>f.log).join(' '));
    actions.push(steps(fight).map(v=>v.legendName));
    assert.equal(fight.frames.some(f=>f.name.startsWith('真形 · ')),tier===3);
  }
  assert.doesNotMatch(logs[0],/精英 · 铁甲/);
  assert.match(logs[1],/精英 · 铁甲/);
  assert.doesNotMatch(logs[1],/合围/);
  assert.match(logs[2],/连弩.*合围/);
  assert.doesNotMatch(logs[2],/真形显露/);
  assert.match(logs[3],/真形显露 · 下轮发动泽底惊潮/);
  assert.ok(actions[3].includes('泽底惊潮'));
});

test('四类特殊战斗均由双人真实出手，独立回放且不改动挂机、修行、战利品、隐首与原有远征',()=>{
  // A level-80 hero with no equipment can still see every move in Nightmare.
  // Inferno victories with boss relics are covered by expedition-balance.
  const s=party(7,2),other=reload(s),serials=new Set();
  const clean=v=>{
    const value=JSON.parse(JSON.stringify(v));
    delete value.duo.voyages;
    return value;
  };
  const before=clean(s);
  for(const [kind,nodes,move] of [
    ['hunt',1,'穿林突袭'],['surge',3,'群妖齐啸'],['mutant',2,'陨星沉海'],['grotto',2,'泉涌']
  ]){
    const fight=depart(s,kind),{entry,frames}=fight;
    assert.ok(entry.win);
    assert.equal(new Set(frames.map(f=>f.node)).size,nodes);
    assert.ok(frames.every(f=>f.turn&&G.zones[7].mobs.includes(D.mob(G,entry.o,f))));
    const actions=steps(fight);
    for(const slot of [0,1])assert.ok(actions.some(a=>a.slot===slot&&a.damage>0));
    assert.ok(actions.some(a=>a.kind==='boss'&&a.legendName===move));
    assert.deepEqual(clean(s),before);
    assert.equal(D.book(s).serial,0);
    assert.equal(D.book(s).marks.length,0);
    assert.ok(!serials.has(entry.serial));serials.add(entry.serial);
    const restored=reload(s),r=D.book(restored).recent[0];
    assert.deepEqual(D.unpack(r.history),frames);
    assert.deepEqual(steps({entry:r,frames}),actions);
  }
  assert.deepEqual(depart(s),depart(other));
});

test('稀有妖兽与地方志和本境贴图一致，第三位帮手有独立战报与动作',()=>{
  for(let z=0;z<10;z++){
    const s=party(z);
    for(let variant=0;variant<4;variant++){
      const {entry,frames}=depart(s,'hunt',variant);
      assert.equal(frames[0].name,A.book[z].rare[variant]);
      const mob=D.mob(G,entry.o,frames[0]);
      assert.ok(G.zones[z].mobs.includes(mob));
      if(z===0)assert.ok(frames[0].name.endsWith(G.beasts[mob]));
    }
  }
  const s=party(8),fight=depart(s,'trio');
  const cast=steps(fight).find(a=>a.slot===2);
  assert.ok(cast);
  assert.deepEqual(cast.actors.map(a=>a.id),[-1,20,8]);
  assert.equal(cast.view.team[2].id,8);
  assert.equal(D.book(s).serial,0);
  assert.ok(!s.duo.atlas.maps[8].duo);
  const r=D.book(reload(s)).recent[0];
  assert.deepEqual(steps({entry:r,frames:D.unpack(r.history)}),steps(fight));
});

test('高光和手动收藏分别保留，覆盖近三条后不重复发奖，非法编号和人物被拒绝',()=>{
  const s=party();
  const rare=depart(s,'hunt').entry;
  assert.ok(D.pin(s,rare.serial));
  const trio=depart(s,'trio').entry;
  assert.ok(D.spotlight(s,trio.serial));
  for(let k=0;k<4;k++)depart(s,'mutant');
  const a=reload(s),b=D.book(a);
  assert.equal(b.recent.length,3);
  assert.equal(b.saved[7].serial,rare.serial);
  assert.equal(b.spotlight.serial,trio.serial);
  assert.equal(D.records(a).length,5);
  for(const edit of [v=>v.spotlight.o.guest=20,v=>v.spotlight.serial=1,v=>v.recent[0].o.tier=4,
    v=>v.recent[0].o.encounter='trio',v=>v.saved[7].o.variant=4]){
    const broken=reload(a);
    edit(D.book(broken));
    assert.throws(()=>reload(broken));
  }
  assert.ok(D.spotlight(a,0));
  assert.equal(D.records(a).length,4);
  assert.equal(D.book(a).saved[7].serial,rare.serial);
});
