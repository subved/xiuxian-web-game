'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const {timeline}=require('./century.cjs');
const {Road:R,X}=G,day=R.day;
const save=s=>G.restore(JSON.stringify(s));
function novice(){
  const s=G.fresh(0,()=>.5);
  G.chooseRole(s,'female','云归客');
  return s;
}
test('exact XP alone unlocks all 80 transitions without advancing the clock',()=>{
  const {prices}=require('./xp-curve.cjs');
  assert.equal(prices.length,G.MAX);
  for(let i=0;i<G.MAX;i++){
    assert.equal(G.need(i),prices[i]);
    const s=novice();
    s.lv=i;s.xp=G.need(i)-1;
    assert.equal(G.ready(s),false);
    assert.equal(G.ascend(s,true),0);
    G.gain(s,1);
    assert.equal(s.lv,i%9===8?i:i+1);
    assert.equal(s.clock,0);
    assert.equal(G.ready(s),i%9===8);
    if(i%9!==8)assert.equal(s.xp,0);
  }
  assert.deepEqual(timeline('overflow'),Array(9).fill(0));
});
test('manual promotion spends one rank at a time and preserves surplus across reloads',()=>{
  let s=novice();
  s.auto=false;
  G.gain(s,G.need(0)+G.need(1)+2-s.xp);
  assert.equal(s.lv,0);assert.equal(G.forecast(s).wait,0);
  s=save(s);assert.ok(G.ready(s));G.breathe(s);assert.equal(s.lv,1);
  assert.equal(s.xp,G.need(1)+2);
  G.breathe(s);assert.equal(s.lv,2);assert.equal(s.xp,2);
  assert.equal(s.clock,0);
});
test('neither speed nor a multi-day absence grants extra practice, loot or estate ticks',()=>{
  for(const speed of [1,3]){
    const s=novice();s.speed=speed;s.paths.build.fill(2);
    G.gain(s,1e9);assert.equal(G.start(s,0),'');
    const t=save(s);
    const a=G.advance(s,3*day,rng(733),{offline:true}),b=G.advance(t,G.CAP,rng(733),{offline:true});
    assert.equal(a.dungeonSpeed,1);assert.equal(a.practice,day);assert.equal(a.delta,day);assert.equal(a.estate,day);assert.equal(a.dungeonTime,day);assert.equal(s.clock,3*day);
    assert.equal(s.paths.minutes,1440);
    for(const k of ['kills','stones','gear','materials','battleXP'])assert.deepEqual(a[k],b[k]);
    assert.deepEqual(s.run,t.run);
    assert.equal(G.advance(s,3*day),null);assert.equal(G.advance(s,day),null);
    G.advance(s,3*day+123);assert.equal(s.clock,3*day+123);
    assert.equal(s.paths.minutes,1440);
  }
});
test('one daily settlement gives the same practice and idle XP as three eight-hour settlements',()=>{
  const a=novice();G.consume(a,2);
  const b=save(a);G.advance(a,day);
  for(let i=1;i<=3;i++)G.advance(b,i*day/3);
  assert.equal(a.lv,b.lv);assert.ok(Math.abs(a.xp-b.xp)<.0001);
  assert.equal(a.clock,b.clock);assert.equal(a.paths.minutes,1440);
  assert.equal(b.paths.minutes,1440);
  const days=timeline('once');
  assert.equal(days.length,9);assert.ok(days.every((v,i)=>v>(days[i-1]||0)));
});
test('a gate banks excess XP but still checks materials and trial eligibility',()=>{
  const s=novice();s.lv=8;s.xp=G.need(8)-1;s.clears[0]=1;
  assert.match(G.breakthrough(s,1),/修为/);assert.equal(s.pills[0],2);
  G.gain(s,1+G.need(9)+G.need(10)+G.need(11)+5);
  assert.equal(s.lv,8);assert.ok(G.ready(s));
  assert.equal(G.breakthrough(s,1),'');assert.equal(s.pills[0],1);
  assert.equal(s.lv,12);assert.equal(s.xp,5);
  s.lv=53;s.xp=G.need(53)-1;assert.match(G.startTrial(s,6),/修为/);
  G.gain(s,1);assert.equal(G.startTrial(s,6),'');
  assert.equal(save(s).run.trial,6);
});
test('境界仍限制灵宠、法宝与心法，不再限制装备强化',()=>{
  const s=novice(),x=s.paths;
  G.join(s,0);s.clears[0]=1;s.stones=1e6;
  s.equip[0]=G.makeGear(s,0,0,2,()=>.5);s.equip[0].forge=2;
  x.eggs[0]=1;X.act(s,'hatch',0,rng(457));x.build[4]=10;
  X.clock(s,G.ESTATE_CAP,rng(126));assert.equal(x.pets[0].lv,5);
  s.clears[0]=3;X.act(s,'claimTreasure',0);x.essence=1000;x.cores[0]=1;x.iron=12;x.fruit=10;x.wisdom=1000;x.mastery[1]=1;
  assert.equal(G.forge(s,0),'');assert.equal(s.equip[0].forge,3);assert.equal(x.iron,11);
  const before=JSON.stringify(s);
  for(const message of [X.act(s,'feed',0),X.act(s,'temper'),X.act(s,'study',1)])assert.match(message,/上限/);
  assert.equal(JSON.stringify(s),before);
  s.lv=9;
  assert.equal(G.forge(s,0,()=>0),'');X.act(s,'feed',0);X.act(s,'temper');X.act(s,'study',1);
  assert.equal(s.equip[0].forge,4);assert.equal(x.fruit,9);assert.equal(x.artLv,2);assert.equal(x.mastery[1],2);
  X.clock(s,G.ESTATE_CAP,rng(70));assert.equal(x.pets[0].lv,8);
});
test('渡劫末期灵宠、法宝、心法依次开放；首到满级前后均可强化并突破 +12',()=>{
  assert.deepEqual([72,76,78,79,80].map(l=>{
    const {pet,art,style}=R.limit(l);return [pet,art,style];
  }),[[28,9,9],[29,9,9],[29,10,9],[30,10,10],[30,10,10]]);
  assert.equal(R.unlock(76,'art'),78);assert.equal(R.unlock(78,'pet'),79);
  const s=endgame(202);s.lv=79;s.auto=true;s.xp=G.need(79)-1;s.stones=1e7;
  s.paths.iron=15200;s.paths.runes=24;
  for(const g of s.equip){g.forge=11;g.mark=2}
  assert.equal(G.forge(s,0,()=>0),'');assert.equal(s.equip[0].forge,12);
  assert.equal(s.equip[0].mark,3);assert.equal(s.paths.runes,0);
  const next=G.Temper.quote(s,s.equip[0]);
  G.gain(s,1);assert.equal(s.lv,80);
  assert.deepEqual(G.Temper.quote(s,s.equip[0]),next);
  assert.equal(G.forge(s,0,()=>0),'');assert.equal(s.equip[0].forge,13);
  assert.equal(s.paths.iron,0);assert.equal(save(s).xp,0);
});
test('old v3 onboarding, mid-rank percentage, overflow and capped investments survive migration exactly once',()=>{
  const blank=G.fresh(0,()=>.5);delete blank.road;
  const first=save(blank);assert.deepEqual(first.road,R.init());assert.equal(first.xp,18);
  const s=novice();s.lv=8;s.xp=850;s.equip[0]=G.makeGear(s,0,0,1,()=>.5);s.equip[0].forge=12;delete s.road;
  const half=save(s);
  assert.deepEqual(half.road,R.init());assert.equal(half.xp,G.need(8)/2);
  assert.equal(half.equip[0].forge,12);assert.deepEqual(save(half),half);
  s.lv=53;s.xp=562590+187;s.trialWon=6;
  const trial=save(s);
  assert.deepEqual(trial.road,R.init());assert.equal(trial.xp,G.need(53)+187);
  assert.equal(trial.trialWon,6);
  s.lv=80;s.xp=0;assert.deepEqual(save(s).road,R.init());
});
test('seal unlocks use both current gear or milestones and minimum rank',()=>{
  const s=novice();s.paths.build.fill(1);
  assert.match(R.claim(G,s,1),/尚未/);
  s.lv=3;assert.equal(R.claim(G,s,1),'');
  assert.match(R.claim(G,s,1),/已点亮/);
  assert.match(G.startVow(s,0),/九重/);s.lv=8;assert.match(G.startVow(s,0),/三枚/);
  s.lv=30;s.paths.depths[2]=1;
  for(const i of [0,1])s.equip[i]=G.makeGear(s,2,i,4,rng(i+1));
  assert.match(R.claim(G,s,10),/尚未/);assert.equal(R.goal(G,s,3,1).page,'bag');
  s.paths.runes=16;s.paths.iron=22;s.stones=5000;
  for(const g of s.equip.filter(Boolean)){
    for(let i=0;i<5;i++)assert.equal(G.forgeItem(s,g.id,()=>0),'');
    assert.equal(g.mark,1);
  }
  assert.equal(s.paths.runes,0);
  assert.equal(R.claim(G,s,10),'');G.unequip(s,0);
  assert.equal(R.goal(G,save(s),3,1).done,true);
});
test('天门问道可凭掉落或铸造的神装点亮，穿戴和神藏均有效，旧道印不可重复领取',()=>{
  for(const hunt of [false,true])for(const wear of [false,true]){
    const s=novice();s.lv=72;
    assert.match(R.claim(G,s,24),/尚未/);
    const item=hunt?G.huntRelic(s,0,rng(2)):G.rollRelic(s,9,true,()=>0);
    G.keep(s,item);if(wear)assert.equal(G.equip(s,item.id),'');
    assert.equal(R.goal(G,s,8,0).label,'拥有任意一件神装');
    assert.equal(R.claim(G,s,24),'');assert.match(R.claim(G,save(s),24),/已点亮/);
  }
  const old=novice();old.lv=72;old.road.marks[8]=1;
  assert.equal(R.goal(G,save(old),8,0).done,true);assert.match(R.claim(G,save(old),24),/已点亮/);
});
test('27 claims and nine one-off bosses give exactly nine points per attribute without normal drops or repeats',()=>{
  let s=endgame(33);s.repeat=true;
  s.clears.fill(10);s.paths.floor=81;s.paths.build.fill(5);s.paths.mastery.fill(10);
  const before=G.bonuses(s),clears=s.clears.slice(),stones=s.stones;
  for(let c=0;c<9;c++){
    assert.match(G.startVow(s,c),/三枚/);
    for(let j=0;j<3;j++){
      const id=c*3+j;
      assert.equal(R.claim(G,s,id),'',R.goal(G,s,c,j).label);
      assert.match(R.claim(G,s,id),/已点亮/);
    }
    assert.equal(G.startVow(s,c),'');
    s=save(s);assert.equal(s.run.vow,c+1);
    assert.equal(G.foe(s.run).id,G.zones[R.chapters[c].z].boss);
    s.run.enemy=1;G.beat(s,rng(c+5));
    assert.equal(s.run,null);assert.equal(s.result.status,'win');
    assert.equal(s.result.reward.kills,0);assert.equal(s.road.marks[c],15);
    s=save(s);assert.match(G.startVow(s,c),/已圆满/);
  }
  assert.deepEqual(s.clears,clears);assert.equal(s.kills,0);assert.equal(s.stones,stones);
  for(const [,key] of R.rewards)assert.equal(G.bonuses(s)[key],before[key]+9);
});
test('chapter guard allows retries on retreat, defeat or timeout, with the last round still winnable',()=>{
  const s=novice();s.lv=80;s.road.marks[8]=7;
  assert.equal(G.startVow(s,8),'');G.finish(s,'leave');
  assert.equal(save(s).result.status,'leave');assert.equal(G.startVow(s,8),'');
  s.run.hp=1;G.beat(s,()=>.45);
  assert.equal(s.result.status,'loss');assert.equal(s.road.marks[8],7);
  assert.equal(G.startVow(s,8),'');
  const limit=R.chapters[8].turns;
  s.run.turn=limit-1;s.run.hp=1e10;
  G.beat(s,()=>.45);assert.equal(s.result.status,'loss');
  assert.equal(save(s).result.turn,limit);
  assert.equal(G.startVow(s,8),'');s.run.turn=limit-1;s.run.enemy=1;
  G.beat(s,()=>.45);assert.equal(save(s).result.status,'win');
});
test('invalid legacy time, seal and guard metadata are rejected',()=>{
  const s=novice();s.road={time:100*day+1,marks:s.road.marks,pace:4};assert.throws(()=>save(s),/问道/);
  s.road=R.init();s.road.marks[0]=8;assert.throws(()=>save(s),/问道/);
  s.road.marks[0]=1;s.road.marks[1]=1;assert.throws(()=>save(s),/问道/);
  s.road.marks=Array(9).fill(0);s.road.marks[0]=7;s.lv=8;
  G.startVow(s,0);s.run.turn=R.chapters[0].turns;
  assert.throws(()=>save(s),/问道/);
  s.run.turn=0;s.run.vow=2;assert.throws(()=>save(s),/问道/);
});
