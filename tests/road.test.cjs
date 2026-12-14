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
test('81 ranks cover 100 full days even with unlimited XP, gate materials and repeated reloads',()=>{
  assert.equal(R.at.length,G.MAX+1);
  assert.deepEqual(R.at.filter((_,i)=>i%9===0||i===G.MAX).map(v=>v/day),[0,.5,4,10,18,29,43,60,80,100]);
  for(let i=0;i<G.MAX;i++){
    assert.ok(Number.isSafeInteger(R.at[i+1])&&R.at[i+1]>R.at[i]);
    const s=novice();
    s.lv=i;s.road.time=R.at[i+1]-1;G.gain(s,1e12);
    assert.equal(s.lv,i);
    assert.equal(R.left(s),1);
    assert.equal(G.ready(s),false);
    assert.equal(G.ascend(s,true),0);
    G.advance(s,1);
    assert.equal(s.lv,i%9===8?i:i+1);
    if(G.atGate(s)&&s.lv===i)assert.equal(G.ready(s),true);
  }
  assert.deepEqual(timeline('overflow'),[.5,4,10,18,29,43,60,80,100]);
});
test('first rank needs 30 seconds and enough XP with auto on or off',()=>{
  let s=novice();
  s.auto=false;
  G.gain(s,1e6);G.consume(s,0);G.consume(s,2);
  G.advance(s,29999);G.breathe(s);assert.equal(s.lv,0);
  s=save(s);G.advance(s,30000);assert.equal(s.lv,0);
  assert.ok(G.ready(s));G.breathe(s);assert.equal(s.lv,1);
  assert.equal(R.left(s),90000);
  const slow=novice();slow.xp=0;
  G.advance(slow,30000);
  assert.equal(R.left(slow),0);assert.equal(slow.lv,0);
  G.gain(slow,G.need(0)-slow.xp);assert.equal(slow.lv,1);
});
test('neither speed nor a multi-day absence grants extra cycles, loot or estate ticks',()=>{
  for(const speed of [1,3]){
    const s=novice();s.speed=speed;s.paths.build.fill(2);
    G.gain(s,1e9);assert.equal(G.start(s,0),'');
    const t=save(s);
    const a=G.advance(s,3*day,rng(733),{offline:true}),b=G.advance(t,G.CAP,rng(733),{offline:true});
    assert.equal(a.dungeonSpeed,1);assert.equal(a.practice,day);assert.equal(a.delta,day);assert.equal(a.estate,day);assert.equal(a.dungeonTime,day);assert.equal(s.road.time,day);
    assert.equal(s.paths.minutes,1440);
    for(const k of ['kills','stones','gear','materials','battleXP'])assert.deepEqual(a[k],b[k]);
    assert.deepEqual(s.run,t.run);
    assert.equal(G.advance(s,3*day),null);assert.equal(G.advance(s,day),null);
    G.advance(s,3*day+123);assert.equal(s.road.time,day+123);
    assert.equal(s.paths.minutes,1440);
  }
});
test('one daily settlement gives the same practice and idle XP as three eight-hour settlements',()=>{
  const a=novice();G.consume(a,2);
  const b=save(a);G.advance(a,day);
  for(let i=1;i<=3;i++)G.advance(b,i*day/3);
  assert.equal(a.lv,b.lv);assert.ok(Math.abs(a.xp-b.xp)<.0001);
  assert.equal(a.road.time,b.road.time);assert.equal(a.paths.minutes,1440);
  assert.equal(b.paths.minutes,1440);
  assert.equal(timeline('once').at(-1),139);
});
test('gate keeps banked time and XP, never consumes items early and still checks trial timing',()=>{
  const s=novice();s.clears[0]=1;G.gain(s,1e9);
  G.advance(s,R.at[9]-1);
  assert.equal(s.lv,8);assert.match(G.breakthrough(s,1),/周天/);
  assert.equal(s.pills[0],2);G.advance(s,R.at[12]-1);
  assert.equal(s.lv,8);assert.equal(s.road.time,R.at[12]-1);
  assert.equal(G.breakthrough(s,1),'');assert.equal(s.pills[0],1);
  assert.equal(s.lv,11);assert.ok(s.xp>0);
  s.lv=53;s.road.time=R.at[54]-1;assert.match(G.startTrial(s,6),/周天/);
  s.road.time++;assert.equal(G.startTrial(s,6),'');
  assert.equal(save(s).run.trial,6);
});
test('investment cap applies before spending and also to pet garden XP',()=>{
  const s=novice(),x=s.paths;
  G.join(s,0);s.clears[0]=1;s.stones=1e6;
  s.equip[0]=G.makeGear(s,0,0,2,()=>.5);s.forge[0]=2;
  x.eggs[0]=1;X.act(s,'hatch',0,rng(457));x.build[4]=10;
  X.clock(s,G.ESTATE_CAP,rng(126));assert.equal(x.pets[0].lv,5);
  s.clears[0]=3;X.act(s,'claimTreasure',0);x.essence=1000;x.fruit=10;x.wisdom=1000;x.mastery[1]=1;
  const before=JSON.stringify(s);
  for(const message of [G.forge(s,0),X.act(s,'feed',0),X.act(s,'temper'),X.act(s,'study',1)])assert.match(message,/上限/);
  assert.equal(JSON.stringify(s),before);
  s.lv=9;s.road.time=R.at[9];
  assert.equal(G.forge(s,0),'');X.act(s,'feed',0);X.act(s,'temper');X.act(s,'study',1);
  assert.equal(s.forge[0],3);assert.equal(x.fruit,9);assert.equal(x.artLv,2);assert.equal(x.mastery[1],2);
  X.clock(s,G.ESTATE_CAP,rng(70));assert.equal(x.pets[0].lv,8);
});
test('final power upgrades follow the new tribulation milestones through day 100',()=>{
  assert.deepEqual([72,76,78,79,80].map(l=>[R.at[l]/60000,...Object.values(R.limit(l))]),
    [[115200,10,28,9,9],[129310,11,29,9,9],[136590,11,29,10,9],[140280,11,30,10,10],[144000,12,30,10,10]]);
  assert.equal(R.unlock(76,'forge'),80);assert.equal(R.unlock(80,'forge'),null);
  const s=endgame(202);s.lv=79;s.road.time=day*100-1;s.forge.fill(11);s.stones=1e7;
  G.gain(s,1e12);assert.match(G.forge(s,0),/上限/);
  G.advance(s,1);assert.equal(G.forge(s,0),'');assert.equal(s.forge[0],12);
  assert.equal(save(s).xp,0);
});
test('old v3 onboarding, mid-rank percentage, overflow and capped investments survive migration exactly once',()=>{
  const blank=G.fresh(0,()=>.5);delete blank.road;
  const first=save(blank);assert.equal(first.road.time,0);assert.equal(first.xp,18);
  const s=novice();s.lv=8;s.xp=850;s.forge[0]=12;delete s.road;
  const half=save(s);
  assert.equal(half.road.time,(R.at[8]+R.at[9])/2);assert.equal(half.xp,G.need(8)/2);
  assert.equal(half.forge[0],12);assert.deepEqual(save(half),half);
  s.lv=53;s.xp=562590+187;s.trialWon=6;
  const trial=save(s);
  assert.equal(trial.road.time,R.at[54]);assert.equal(trial.xp,G.need(53)+187);
  assert.equal(trial.trialWon,6);
  s.lv=80;s.xp=0;assert.equal(save(s).road.time,day*100);
});
test('seal unlocks use both current gear or milestones and minimum rank',()=>{
  const s=novice();s.paths.build.fill(1);
  assert.match(R.claim(G,s,1),/尚未/);
  s.lv=3;assert.equal(R.claim(G,s,1),'');
  assert.match(R.claim(G,s,1),/已点亮/);
  assert.match(G.startVow(s,0),/九重/);s.lv=8;assert.match(G.startVow(s,0),/三枚/);
  s.lv=30;s.road.time=R.at[30];s.paths.depths[2]=1;
  for(const i of [0,1])s.equip[i]=G.makeGear(s,2,i,4,rng(i+1));
  assert.match(R.claim(G,s,10),/尚未/);s.paths.runes=999;
  for(const g of s.equip.filter(Boolean))X.gearAction(s,g,'inscribe');
  assert.equal(R.claim(G,s,10),'');G.unequip(s,0);
  assert.equal(R.goal(G,save(s),3,1).done,true);
});
test('27 claims and nine one-off bosses give exactly nine points per attribute without normal drops or repeats',()=>{
  let s=endgame(33);s.road.time=R.at[80];s.repeat=true;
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
  const s=novice();s.lv=80;s.road.time=100*day;s.road.marks[8]=7;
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
test('invalid cycle, seal and guard metadata are rejected',()=>{
  const s=novice();s.road.time=100*day+1;assert.throws(()=>save(s),/问道/);
  s.road.time=0;s.road.marks[0]=8;assert.throws(()=>save(s),/问道/);
  s.road.marks[0]=1;s.road.marks[1]=1;assert.throws(()=>save(s),/问道/);
  s.road.marks=Array(9).fill(0);s.road.marks[0]=7;s.lv=8;
  G.startVow(s,0);s.run.turn=R.chapters[0].turns;
  assert.throws(()=>save(s),/问道/);
  s.run.turn=0;s.run.vow=2;assert.throws(()=>save(s),/问道/);
});
