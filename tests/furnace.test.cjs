'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const {Furnace:F,Bonds:B,X}=G;
const half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
function role(lv=18){
  const s=G.fresh(Date.UTC(2024,0,1,15,59,59),half);
  G.chooseRole(s,'female','青竹');s.lv=lv;s.auto=false;s.xp=0;
  const x=s.paths;x.artOwned[0]=true;x.artifact=0;x.artLv=1;
  return s;
}
const config=(s,mode,mask=3,target=1500)=>F.act(s,'config',{mode,mask,target,stamp:F.stamp(s)});
const item=(s,i=0,q=0,z=0)=>G.makeGear(s,z,i%4,q,half);
function batch(s,n,q=0,z=0){
  const batch=Array.from({length:n},(_,i)=>item(s,i,q,z));
  s.bag.push(...batch);
  return G.recycle(s,batch.map(g=>g.id));
}
test('战前设置默认暂停，旧装备另行预览，过期清单不能按旧价吞噬、出售或套用另一角色的规则',()=>{
  const s=role(),x=s.paths,f=x.furnace;
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  const old=item(s);F.drop(s,old);
  assert.deepEqual([f.mode,f.mask,f.target,s.bag[0]],[0,3,1500,old]);
  const req={mode:2,mask:3,target:1,stamp:F.stamp(s)};
  config(s,1);F.act(s,'config',req);assert.equal(f.mode,1);
  const t=role();t.name='另一个角色';F.act(t,'config',req);assert.equal(t.paths.furnace.mode,0);
  for(const [mode,mask,target] of [[-1,3,10],[1,0,10],[1,16,10],[2,1,-1],[2,3,1e9+1],[2,3,1.2]])config(s,mode,mask,target);
  assert.deepEqual([f.mode,f.mask,f.target],[1,3,1500]);assert.deepEqual(s.bag,[old]);
  const price=F.preview(s),stones=s.stones;
  assert.deepEqual(price.soldIds,[old.id]);old.locked=true;F.act(s,'apply',price);
  assert.equal(s.stones,stones);assert.deepEqual(s.bag,[old]);old.locked=false;
  config(s,2,3,1);F.act(s,'apply',price);assert.deepEqual(s.bag,[old]);
  const pre=F.preview(s);assert.deepEqual(pre.fedIds,[old.id]);F.act(s,'apply',pre);F.act(s,'apply',pre);
  assert.equal(x.essence,2);assert.equal(s.stones,stones);assert.equal(f.count,0);
  assert.equal(F.drop(s,item(s)).stones,5);assert.equal(f.count,1);
  config(s,0);assert.equal(f.mask,3);assert.equal(x.essence,2);assert.equal(f.stats.sold,1);
  F.drop(s,item(s));assert.equal(s.bag.length,1);assert.deepEqual(reload(s),s);
});
test('按库存整件切换，吞噬不入炉；仙品、锁定、强化记录、首通、定向保留与推荐装备均保留',()=>{
  const s=role(),x=s.paths,f=x.furnace;
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  config(s,2,15,5);
  for(let i=0;i<3;i++)assert.ok(F.drop(s,item(s)).fed);
  assert.equal(x.essence,6);assert.equal(f.count,0);assert.equal(f.stats.stones,0);
  assert.equal(F.drop(s,item(s,0,3)).stones,55);
  const keep=[{q:4},{locked:true},{forge:1},{forge:7,forgeFails:1},{firstClear:true},{attune:0},{preserve:true}];
  for(const props of keep){
    const g=Object.assign(item(s,1,props.q||0),props);
    assert.equal(F.drop(s,g),null);assert.ok(s.bag.includes(g));
  }
  assert.equal(F.preview(s).ids.length,0);
  assert.deepEqual(f.stats,{sold:1,stones:55,fed:3,essence:6});
  const t=role();config(t,1);const best=item(t,0,1,5);
  assert.equal(F.drop(t,best),null);assert.deepEqual(t.bag,[best]);
  assert.equal(F.drop(t,item(t)).stones,5);
  assert.deepEqual(t.bag,[best]);assert.deepEqual(reload(t),t);
});
test('教学炉不占进度；首件法宝、四部位、前三炉及升境后下一炉的容量',()=>{
  const s=role(),x=s.paths,f=x.furnace;
  x.artOwned[0]=false;x.artifact=-1;x.artLv=0;
  assert.equal(batch(s,4),20);assert.equal(f.count,0);assert.ok(!f.slots.some(Boolean));
  x.artOwned[0]=true;x.artifact=0;x.artLv=1;
  F.act(s,'teach');F.act(s,'teach');
  assert.equal(f.trained,true);assert.equal(f.credits,0);assert.equal(f.rounds,0);
  assert.equal(batch(s,35),175);assert.equal(f.rounds,2);assert.equal(f.count,11);
  assert.equal(X.treasureQuest(s,5).ready,false);
  batch(s,1);assert.equal(f.rounds,3);assert.equal(f.credits,3);assert.ok(f.slots.every(Boolean));
  assert.equal(X.treasureQuest(s,5).ready,true);assert.equal(F.size(s),40);
  batch(s,1);s.lv=36;assert.equal(F.size(s),40);assert.equal(F.size(reload(s)),40);
  batch(s,39);assert.equal(F.size(s),60);assert.equal(f.count,0);
  assert.equal(batch(s,120),600);assert.deepEqual([f.rounds,f.credits],[6,6]);
  assert.deepEqual(reload(s),s);
});
test('十道敌招各收一次费用，二十种夺法不重复扣款，已满图鉴仍可正常回收',()=>{
  const s=role(80),x=s.paths,f=x.furnace;x.artOwned.fill(true);
  x.essence=13000;x.wisdom=240;
  assert.equal(F.list.length,10);assert.equal(F.list.reduce((v,a)=>v+a.cost,0),13000);
  assert.ok(F.quote(s,0).reason);
  for(const [i,r] of F.list.entries()){
    F.see(s,r.name);F.see(s,r.name);
    for(const [j,a] of r.forms.entries()){
      assert.equal(a.name,X.forms[a.id][a.form][0]);assert.equal(a.code,2*i+j);
      assert.ok(F.quote(s,a.code).reason);
      batch(s,F.size(s));const q=F.quote(s,a.code),before=[x.essence,x.wisdom];
      assert.equal(q.reason,'');assert.equal(q.cost,j?0:r.cost);assert.equal(q.wisdom,j?0:24);
      assert.ok(!F.known(s,a.id,a.form));
      F.act(s,'study',{...q,cost:123456});
      assert.deepEqual([x.essence,x.wisdom],before);assert.equal(f.credits,1);
      F.act(s,'study',q);F.act(s,'study',q);
      assert.ok(F.known(s,a.id,a.form));assert.equal(f.credits,0);
      assert.deepEqual([x.essence,x.wisdom],[before[0]-q.cost,before[1]-q.wisdom]);
    }
  }
  assert.deepEqual([x.essence,x.wisdom],[0,0]);assert.ok(f.learn.every(n=>n===3));
  assert.equal(batch(s,60),300);assert.equal(f.rounds,21);assert.deepEqual(reload(s),s);
});
test('接帖锁定下一整炉，先付费；同炉保存续战、胜败各只计一笔，不能重用已收的炉',()=>{
  for(const win of [false,true]){
    let s=win?endgame(1):role(0);const x=s.paths;
    x.artOwned[0]=true;x.wisdom=24;x.essence=100;F.see(s,'苍鬃狼王');
    assert.equal(batch(s,5),25);
    const q=F.quote(s,0,true);
    assert.equal(q.reason,'');assert.equal(F.tickets(s),1);
    const before=F.opponent(s,0);
    F.act(s,'war',q);F.act(s,'war',q);
    assert.deepEqual([x.essence,x.wisdom,x.furnace.pending,F.tickets(s)],[0,0,true,0]);
    assert.deepEqual(F.opponent(s,0),before);assert.equal(batch(s,7),35);
    assert.equal(x.furnace.pending,false);assert.equal(x.furnace.credits,1);
    assert.ok(F.quote(s,0).reason);assert.equal(batch(s,11),0);
    assert.equal(x.furnace.value,55);s=reload(s);
    const initial=s.stones,f=s.paths.furnace;G.start(s,0);const run=structuredClone(s.run);
    assert.equal(batch(s,1),win?90:45);assert.equal(f.last.win,win);
    assert.equal(s.stones,initial+(win?90:45));assert.deepEqual(s.run,run);
    assert.equal(f.war,-1);assert.ok(f.last.turns>0&&f.last.turns<=30);
    assert.equal(f.credits,1);assert.equal(f.learn[0],win?3:1);
    assert.ok(F.quote(s,1,true).reason);assert.deepEqual(reload(s),s);
    s.clock+=24*3600000;assert.equal(F.tickets(s),1);
    s.clock+=10*24*3600000;assert.equal(F.tickets(s),3);
  }
});
test('秘境秒杀和首领出招可登记，首通过滤；世界首领演练不写入，正式挑战可跨存档',()=>{
  const s=role(80);s.paths.artOwned.fill(true);config(s,1,15);s.repeat=false;
  assert.equal(G.start(s,0),'');s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  G.beat(s,half);assert.ok(s.paths.furnace.seen[0]);assert.equal(s.bag[0].firstClear,true);
  const gear=s.bag[0];G.equip(s,gear.id);G.unequip(s,gear.slot);
  for(let i=0;i<4;i++)s.equip[i]=item(s,i,4,9);
  const fresh=reload(s);
  assert.equal(fresh.bag[0].firstClear,true);assert.equal(F.preview(fresh).ids.length,0);
  assert.equal(G.recycleList(fresh).length,0);assert.equal(X.feedable(fresh).length,0);
  const early=role(0);G.start(early,0);early.run.w=G.zones[0].mobs.length-1;
  early.run.enemy=G.foe(early.run).hp;early.run.turn=1;
  G.beat(early,half);assert.ok(early.paths.furnace.seen[0]);
  for(const drill of [true,false]){
    const t=endgame(2);B.meet(t,0);Object.assign(t.bonds.people[0],{points:210,chapter:3});assert.ok(B.join(t,0));
    assert.ok(B.begin(G,t,0,1,0,drill));
    assert.equal(t.paths.furnace.dragon,!drill);assert.ok(!t.paths.furnace.seen[6]);
    while(B.turn(G,t)){}
    assert.equal(t.paths.furnace.seen[6],!drill);assert.deepEqual(reload(t),t);
  }
});
test('满包与暂存满时保留旧装备、暂停并可读档；清理后手动取回再开战',()=>{
  const s=role(80),f=s.paths.furnace;s.clears.fill(1);
  s.bag=Array.from({length:G.BAG},(_,i)=>item(s,i));
  const before=s.bag.map(x=>x.id);config(s,1);
  const fresh=item(s,0,4,8);F.drop(s,fresh);
  assert.deepEqual(s.bag.map(x=>x.id),before);assert.deepEqual(f.held,[fresh]);
  f.held.push(...Array.from({length:G.BAG-2},()=>item(s,0,4)));
  assert.equal(G.start(s,0,1),'');s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  G.beat(s,half);
  assert.equal(s.run,null);assert.equal(s.result.status,'win');
  assert.equal(f.held.length,G.BAG);assert.equal(f.held.at(-1).firstClear,true);assert.equal(s.clears[0],2);
  assert.match(G.start(s,0,1),/暂存/);assert.deepEqual(reload(s),s);
  const id=s.bag[0].id;G.recycle(s,[id]);F.act(s,'take');
  assert.equal(f.held.length,G.BAG-1);assert.ok(s.bag.includes(fresh));
  assert.equal(G.start(s,0,1),'');assert.deepEqual(reload(s),s);
});
test('旧档回填首领来源，存档拒绝损坏的筛选、器影、战帖和重复的暂存装备',()=>{
  const old=role();old.clears[0]=2;delete old.paths.furnace;
  old.vault.push(G.huntRelic(old,2,half));
  const s=reload(old);assert.equal(s.paths.furnace.seen[0],true);assert.equal(s.paths.furnace.mode,0);
  assert.ok(s.paths.furnace.dragon);assert.ok(!s.paths.furnace.seen[6]);
  assert.deepEqual(reload(s),s);
  for(const corrupt of [{mask:16},{war:1},{slots:[true]},{count:12,limit:12},{value:1},{tickets:4},{target:0},{learn:Array(10).fill(4)}]){
    const t=structuredClone(s);Object.assign(t.paths.furnace,corrupt);assert.throws(()=>reload(t));
  }
  const g=item(s);s.bag.push(g);s.paths.furnace.held.push(g);assert.throws(()=>reload(s));
});
test('一倍速在线与离线回收等价，资源台账守恒，法宝升级和夺法均保持手动',()=>{
  const a=endgame(7);a.speed=1;a.repeat=true;a.paths.essence=0;a.paths.omen=0;a.paths.wisdom=777;
  a.buffs.fill(0);a.paths.effects.fill(0);config(a,2,3,17);
  assert.equal(G.start(a,0,0),'');const b=reload(a),r=rng(81977);
  const end=a.clock+4*3600000;while(a.clock<end)G.advance(a,Math.min(a.clock+20000,end),r);
  G.advance(b,end,rng(81977),{offline:true});
  const f=b.paths.furnace;
  assert.deepEqual(a.paths.furnace,f);assert.deepEqual(a.bag,b.bag);assert.equal(a.stones,b.stones);
  assert.ok(f.stats.fed>0&&f.stats.sold>0);assert.equal(b.paths.essence,f.stats.essence);
  assert.equal(b.run.reward.gear,b.bag.length+f.stats.fed+f.stats.sold+b.run.reward.divine);
  assert.equal(f.stats.sold,b.run.reward.recycled);assert.equal(f.war,-1);assert.ok(f.learn.every(v=>!v));
  assert.deepEqual(reload(b),b);
});

test('三档灵纹遵循自动回收品质，器韵达标后转分解，保护条件与普通装备相同',()=>{
  const s=role(),x=s.paths,f=x.furnace;
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  const marked=(mark,q=1)=>Object.assign(item(s,0,q),{mark});
  config(s,2,2,5);
  for(const mark of [1,2])assert.ok(F.drop(s,marked(mark)).fed);
  const g=marked(3);
  assert.deepEqual(F.drop(s,g),{fed:false,stones:G.sellPrice(g)});
  assert.equal(f.count,1);assert.equal(x.essence,8);
  assert.deepEqual(f.stats,{sold:1,stones:G.sellPrice(g),fed:2,essence:8});
  for(const props of [{q:2},{locked:true},{firstClear:true},{forge:1},{forgeFails:1},
    {attune:0},{pins:[0]},{preserve:true}]){
    const hold=Object.assign(marked(1),props);
    assert.equal(F.drop(s,hold),null);assert.ok(s.bag.includes(hold));
  }
  assert.deepEqual(F.preview(s).ids,[]);
  const t=role();config(t,1,15);
  const best=Object.assign(item(t,0,3,8),{mark:3});
  assert.equal(F.drop(t,best),null);
  const high=Object.assign(item(t,0,4,0),{mark:1});
  assert.equal(F.drop(t,high),null);assert.deepEqual(t.bag,[best,high]);
  assert.deepEqual(reload(t),t);
});
test('灵纹旧装不追溯。满包只处理新掉落，旧装需预览确认，暂停与手动批量仍保留灵纹',()=>{
  const s=role(),f=s.paths.furnace;
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  const marked=()=>Object.assign(item(s,1,1),{mark:2});
  const old=marked();s.bag.push(old);
  while(s.bag.length<G.BAG)s.bag.push(Object.assign(item(s,0),{locked:true}));
  assert.equal(F.drop(s,marked()),null);assert.equal(f.held.length,1);
  config(s,1,2);
  assert.ok(!G.recycleList(s).includes(old)&&!G.X.feedable(s).includes(old));
  const drop=marked();assert.equal(F.drop(s,drop).stones,G.sellPrice(drop));
  assert.equal(s.bag.length,300);assert.ok(s.bag.includes(old));assert.equal(f.held.length,1);
  const preview=F.preview(s);assert.deepEqual(preview.markedIds,[old.id]);
  old.mark=0;assert.match(F.act(s,'apply',preview),/重新预览/);assert.ok(s.bag.includes(old));
  old.mark=2;old.locked=true;assert.equal(F.preview(s).ids.length,0);assert.ok(s.bag.includes(old));
  old.locked=false;config(s,0,2);assert.deepEqual(F.preview(s).ids,[]);
  config(s,1,2);F.act(s,'apply',F.preview(s));
  assert.equal(s.bag.length,299);assert.ok(!s.bag.includes(old));assert.equal(f.count,2);
  F.act(s,'take');assert.equal(f.held.length,0);assert.equal(s.bag.length,300);
  assert.deepEqual(reload(s),s);
});

function filters(s,includeMarked,mode=1){
  return F.act(s,'config',{mode,mask:2,target:200,includeMarked,stamp:F.stamp(s)});
}
test('灵纹自动回收与分解多余相互独立，补器韵与回收炉旧装预览始终排除强化装',()=>{
  for(const mode of [1,2])for(const marked of [false,true])for(const forged of [false,true]){
    const s=role(),f=s.paths.furnace;
    s.equip=G.slots.map((_,i)=>item(s,i,4,9));
    s.recycleRules={includeMarked:!marked,includeForged:forged};
    const gear=()=>[{}, {mark:3}, {forge:3,forgeFails:1}, {forge:1,mark:2}].map(props=>Object.assign(item(s,0,1),props));
    const old=gear();s.bag.push(...old);
    const eligible=[true,marked,false,false];
    filters(s,marked,mode);assert.deepEqual(s.bag,old);
    const fresh=gear();
    for(const [i,g] of fresh.entries()){
      const result=F.drop(s,g);
      assert.equal(result!==null,eligible[i]);
      if(result)assert.equal(result.fed,mode===2);
    }
    assert.equal(f.stats[mode===2?'fed':'sold'],1+Number(marked));
    const p=F.preview(s);
    assert.deepEqual(p.ids,old.filter((_,i)=>eligible[i]).map(g=>g.id));
    assert.equal(p.markedIds.length,+marked);
    assert.deepEqual(G.recycleList(s),[old[0]]);
    assert.deepEqual(X.feedable(s),[old[0]]);
    assert.match(F.act(s,'apply',p),/^已处理/);
    assert.deepEqual(s.bag,[...old,...fresh].filter((_,i)=>!eligible[i%4]));
    assert.deepEqual(reload(s),s);
  }
});
test('手动允许分解灵纹与强化也不绕过锁定、首通、配装和推荐保护，满包不吞旧装',()=>{
  const s=role(),f=s.paths.furnace;
  const planned=Object.assign(item(s,0,1),{mark:2,forge:2});
  s.equip[0]=planned;G.Plans.save(s,0);
  s.bag.push(planned);assert.ok(G.Plans.kept(s,planned));
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  s.recycleRules={includeForged:true,includeMarked:true};
  filters(s,true);
  for(const props of [{locked:true},{firstClear:true},{attune:0},{pins:[0]},{preserve:true}]){
    const g=Object.assign(item(s,0,1),{mark:1,forge:3},props);
    assert.equal(F.drop(s,g),null);assert.ok(s.bag.includes(g));
  }
  assert.deepEqual(G.previewRecycle(s).items,[]);
  assert.deepEqual(F.preview(s).ids,[]);
  const t=role();filters(t,true);
  const best=Object.assign(item(t,1,1,8),{mark:2,forge:3});
  assert.equal(F.drop(t,best),null);assert.deepEqual(G.previewRecycle(t,s.recycleRules).items,[]);
  filters(s,false);
  while(s.bag.length<G.BAG)s.bag.push(Object.assign(item(s,1,1),{forge:2}));
  const before=s.bag.slice(),both=Object.assign(item(s,1,1),{mark:2,forge:2});
  assert.equal(F.drop(s,both),null);assert.deepEqual(f.held,[both]);assert.deepEqual(s.bag,before);
  filters(s,true,0);
  assert.deepEqual(F.preview(s).ids,[]);
  const paused=Object.assign(item(s,1,1),{forge:3});
  assert.equal(F.drop(s,paused),null);assert.deepEqual(f.held,[both,paused]);assert.deepEqual(s.bag,before);
});
test('旧档保留自动灵纹规则，旧版强化选择不授权手动分解，非法设置不能生效',()=>{
  const legacy=role();config(legacy,1,2);const old=legacy.paths.furnace;
  delete legacy.recycleRules;
  old.stats.sold=42;delete old.includeMarked;
  const s=reload(legacy),f=s.paths.furnace;
  assert.deepEqual([f.mode,f.mask,f.stats.sold,f.includeMarked],[1,2,42,true]);
  const keep={includeMarked:false,includeForged:false};
  assert.deepEqual(s.recycleRules,keep);
  for(const includeMarked of [true,false]){
    Object.assign(old,{includeMarked,includeForged:true});
    const upgraded=reload(legacy);
    assert.equal(upgraded.paths.furnace.includeMarked,includeMarked);
    assert.ok(!('includeForged' in upgraded.paths.furnace));
    assert.deepEqual(upgraded.recycleRules,keep);
  }
  for(const props of [{includeMarked:1},{includeForged:'true'},{includeMarked:null}]){
    const t=structuredClone(s);Object.assign(t.paths.furnace,props);assert.throws(()=>reload(t));
    const snap=structuredClone(f);
    F.act(s,'config',{mode:1,mask:3,target:100,stamp:F.stamp(s),...props});assert.deepEqual(f,snap);
    const u=structuredClone(s);Object.assign(u.recycleRules,props);assert.throws(()=>reload(u));
    assert.equal(G.previewRecycle(s,u.recycleRules),null);
  }
  s.equip=G.slots.map((_,i)=>item(s,i,4,9));
  s.bag.push(item(s,0,1));const prior=F.preview(s);filters(s,false);
  assert.match(F.act(s,'apply',prior),/重新预览/);
});
