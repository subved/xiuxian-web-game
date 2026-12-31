'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../duo-training.js'),Q=require('../duo-questions.js');
const hour=3600000,advance=(s,n)=>T.tick(s,n*hour);
const trio=[20,8,17];
function state(ids=trio){
  const s={created:129,lv:80,clears:Array(10).fill(1),pills:[0,0,8],stones:101,bonds:{
    people:Array.from({length:21},()=>({gear:0,need:0,points:200,lv:80})),mail:[],medals:13}};
  for(const i of ids)assert.ok(T.toggle(s,i));
  return s;
}
test('一条真实时间线，三人逐站轮值。撤下保留个人进度，随行不积攒新时间',()=>{
  const s=state(),b=s.duo.training;
  assert.equal(T.toggle(s,0),false);
  advance(s,200);
  assert.deepEqual(trio.map(i=>b.people[i].step),[2,2,2]);
  assert.equal(b.total,0);
  advance(s,3);T.toggle(s,8);T.toggle(s,17);s.duo.follower=20;
  advance(s,12);assert.equal(b.elapsed,3*hour);
  T.toggle(s,8);advance(s,1);assert.equal(b.people[8].count,1);
  assert.equal(b.people[20].step,2);assert.equal(b.people[17].step,2);
  assert.equal(T.validate(JSON.parse(JSON.stringify(s))),true);
  T.toggle(s,8);T.toggle(s,20);advance(s,24);
  assert.equal(b.total,1);assert.equal(b.elapsed,0);
});
test('方向下一卷生效，五路成卷记录行记，单人负伤第四个时段交卷，校卷只扣一次',()=>{
  const s=state([20]),b=s.duo.training,p=b.people[20],ally=s.bonds.people[20];
  advance(s,4);T.setDirection(s,20,1);ally.need=2;
  advance(s,8);assert.equal(p.proof,true);assert.equal(p.step,2);assert.equal(b.total,0);
  const miss=p.miss;
  T.toggle(s,20);advance(s,12);T.toggle(s,20);advance(s,4);
  assert.equal(p.miss,miss);assert.equal(p.done,1);assert.equal(ally.need,2);
  for(let k=1;k<=4;k++){T.setDirection(s,20,k);advance(s,16)}
  assert.equal(b.seals,undefined);assert.equal(b.authors[0],20);
  assert.deepEqual([b.total,p.count,b.notes.length,p.done],[5,5,12,31]);
  assert.deepEqual([s.pills[2],s.stones,s.bonds.mail.length,s.bonds.medals,ally.points,ally.gear],[8,101,0,13,200,0]);
  assert.ok(T.validate(s));
});
test('整趟轮值校卷后仍是本人，主动疗伤不返还校卷时间，旧伤无需等待',()=>{
  const s=state([]);s.bonds.people[20].need=2;
  T.toggle(s,20);T.toggle(s,8);T.handle(s,'mode',1);
  const b=s.duo.training;
  advance(s,12);assert.ok(b.people[20].proof);assert.equal(b.cursor,0);
  s.bonds.people[20].need=0;advance(s,4);
  assert.equal(b.people[20].count,1);assert.equal(b.people[8].step,0);
  advance(s,12);assert.equal(b.people[8].count,1);
  advance(s,8);s.bonds.people[20].need=2;advance(s,4);
  assert.equal(b.people[8].step,1);
  s.duo.follower=8;advance(s,4);assert.ok(b.people[20].proof);
  assert.ok(T.validate(s));
});
test('复测包全部 168 个传书相位，21 人三人轮值，九十天不治疗',()=>{
  for(const [week,expected] of [[0,140.82],[1,142.32]]){
    let total=0;
    for(let phase=0;phase<168;phase++){
      const s=state();T.handle(s,'wait',week);
      for(let j=phase;j<phase+540;j++){
        const i=j%21;
        if((Math.floor(j/21)+i)%8===4)s.bonds.people[i].need=2;
        advance(s,4);
      }
      assert.ok(T.validate(s));total+=s.duo.training.total;
    }
    assert.equal(Number((total/168).toFixed(2)),expected);
  }
});
test('健康轮值的第 68 小时第一段、第 248 小时第一景。未开地图保留草稿，补开后自动落款',()=>{
  const s=state(),b=s.duo.training;s.clears.fill(0);s.lv=0;
  for(let n=1;n<=540;n++){
    advance(s,4);
    if(n===16)assert.equal(b.authors.length,0);
    if(n===17)assert.equal(b.authors.length,1);
    if(n===61)assert.equal(b.authors.length,3);
    if(n===62)assert.equal(b.authors.length,4);
  }
  assert.equal(b.total,180);assert.deepEqual(trio.map(i=>b.people[i].count),[60,60,60]);
  assert.equal(T.illustrated(s),8);assert.equal(b.extra.reduce((a,n)=>a+n,0),28);
  s.clears.fill(1);assert.equal(T.illustrated(s),36);
  assert.equal(b.extra.reduce((a,n)=>a+n,0),28);
  assert.ok(T.validate(s));
});
test('二十一把神兵按原装备级和本人事迹升阶。正式首胜可早于独行，分支免费切换',()=>{
  const s=state([]);
  assert.equal(new Set(T.wishes.map(w=>w.name)).size,21);
  for(let i=0;i<21;i++){
    const a=s.bonds.people[i],rank=()=>T.weapon(s,i).stage;
    assert.equal(rank(),0);a.gear=1;assert.equal(rank(),1);a.gear=10;assert.equal(rank(),2);
    assert.ok(T.complete(s,i,'win'));assert.equal(T.complete(s,i,'win'),false);
    assert.equal(T.choose(s,i,1),false);
    T.toggle(s,i);advance(s,12);T.toggle(s,i);assert.equal(rank(),3);
    a.gear=7;T.complete(s,i,'wish');assert.equal(rank(),4);
    assert.ok(T.choose(s,i,1));assert.equal(T.weapon(s,i).branch,T.wishes[i].branches[1]);
    a.gear=10;assert.equal(rank(),5);assert.ok(T.choose(s,i,0));assert.equal(s.stones,101);
  }
  assert.equal(s.duo.training.links.length,3);assert.ok(T.validate(s));
});
test('卧读奇遇只抽室内事件，无合适事件时保留个人保底。回信不得重复',()=>{
  const s=state([20]),p=s.duo.training.people[20];p.miss=4;s.bonds.people[20].need=2;
  advance(s,8);assert.equal(p.seen,1);assert.equal(p.miss,0);
  p.miss=4;advance(s,16);assert.equal(p.miss,4);assert.equal(p.seen,1);
  assert.equal(T.handle(s,'reply',2000),true);assert.equal(T.handle(s,'reply',2001),false);
  assert.equal(T.handle(s,'reply',2008),false);
  assert.ok(T.validate(s));
});
test('两策题库 80 类 2362 局，重现寒月洞 2312 号浅滩焰毒、险滩御灵',()=>{
  let count=0,paired=0;
  for(let t=0;t<80;t++){
    assert.ok(Q.count(t)>1);
    for(let j=0;j<Q.count(t);j++){
      const x=Q.get(t,j);
      assert.ok(!x.a.stop!==!x.b.stop);
      assert.ok(x.seed>=2251&&x.seed<=2500);
      assert.ok(x.buddy<21&&x.style<5&&x.hazard<3);
      if((t===10||t===14)&&x.seed===2312){
        paired++;assert.deepEqual([x.buddy,x.style,x.hazard],[1,2,1]);
        assert.deepEqual([x.a.hero,x.a.friend,x.a.turn,x.b.hero,x.b.friend,x.b.turn],
          t===10?[70,80,9,63,65,10]:[52,50,5,58,65,8]);
        assert.equal(x.a.stop,t===10?0:10);
      }
      count++;
    }
  }
  assert.equal(count,2362);assert.equal(paired,2);
});
test('旧档移除密函，来信、个人行记、神兵与绘卷均保留，旧携带操作无效',()=>{
  const s=state([20]),p=s.duo.training.people[20];
  p.miss=4;s.bonds.people[20].gear=5;
  for(let j=0;j<5;j++){T.setDirection(s,20,j);advance(s,12)}
  const before=structuredClone(s);
  s.duo.training.seals=62;
  assert.ok(T.valid(s));T.migrate(s);T.migrate(s);
  assert.equal(T.handle(s,'carry',1,{go:()=>assert.fail('已撤下的携带入口仍可用')}),false);
  assert.deepEqual(s,before);assert.equal(T.weapon(s,20).stage,3);
  assert.equal(p.done,31);assert.equal(T.illustrated(s),1);
  const c={bridgeLetter:()=> '渡口旧事'};
  for(const key of ['thumb','act','card','tip','heading','tray','row','bar'])c[key]=(...args)=>args.join(' ');
  T.handle(s,'edit',20);
  const screens=[T.render(s,c),...[1,2,3].map(n=>{T.handle(s,'tab',n);return T.render(s,c)})];
  assert.match(screens[0],/下趟去处|本趟去处/);
  assert.doesNotMatch(screens.join(''),/密函|携带|静室函|百工函|故友函|探敌函|岔路函|carry/);
  assert.match(screens[1],/五路皆通/);assert.match(screens[2],/待回信.*渡口旧事.*写成一卷/);
});
test('轮值、神兵、来信、绘卷可读，战题暂停且旧答题记录保持原样',()=>{
  const s=state([]),ctx={};
  for(const key of ['thumb','act','card','tip','heading','tray','row','bar'])ctx[key]=(...args)=>args.join(' ');
  for(const n of [0,1,2,3]){
    T.handle(s,'tab',n,ctx);assert.doesNotMatch(T.render(s,ctx),/undefined|NaN/);
  }
  T.handle(s,'add',20);T.handle(s,'direction',2);
  for(let n=0;n<3;n++)advance(s,24);
  assert.equal(s.duo.training.people[20].done,4);
  s.duo.training.attempts[0]=1;
  const before=JSON.stringify(s);
  T.handle(s,'tab',3);assert.doesNotMatch(T.render(s,ctx),/双策|两策/);
  for(const key of ['solve','sample','retry'])assert.equal(T.handle(s,key,2),false);
  assert.equal(before,JSON.stringify(s));assert.ok(T.validate(s));
});
test('真实道友时钟错开半小时，先交卷再负伤。整段离线与分段和存档重载一致',()=>{
  const G=require('../world.js'),half=()=>.5;
  const s=G.fresh(Date.UTC(2024,3,3),half);
  G.chooseRole(s,'female','清宁');s.auto=false;s.lv=16;
  assert.ok(G.Bonds.meet(s,0));
  const move=(state,hours)=>G.advance(state,state.clock+hours*hour,half,{offline:true});
  move(s,7.5);assert.ok(T.toggle(s,0));
  const split=G.restore(JSON.stringify(s));
  move(s,12.5);move(split,12);move(split,.5);
  assert.equal(s.bonds.people[0].need,2);
  assert.equal(s.duo.training.elapsed,hour/2);
  assert.equal(s.duo.training.total,1);
  assert.deepEqual(s.duo.training,split.duo.training);
  assert.deepEqual(G.restore(JSON.stringify(s)).duo,s.duo);
});
test('仙缘入口能设定历练，绘卷阅读与仙府留影独立于随行和战斗',()=>{
  const {G,role,key,ui}=require('./game-ui.cjs');
  const s=role(16);G.Bonds.meet(s,0);
  let p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bonds');p.click('duo',1);p.click('duo-training-add',0);p.click('duo-training-direction',2);
  p.click('duo-training-tab',1);assert.match(p.document.querySelector('#sheet').textContent,/霜华断剑/);
  const state=p.state();assert.equal(state.duo.training.people[0].dir,2);
  for(let j=0;j<15;j++)advance(state,24);
  p=ui({[key]:JSON.stringify(state)});p.click('#nav-bonds');p.click('duo',1);p.click('duo-training-tab',3);
  assert.doesNotMatch(p.document.querySelector('#sheet').textContent,/两策战题/);
  p.click('duo-training-page',0);assert.ok(!p.document.querySelector('[data-a=y-duo-training-solve]'));p.click('duo-training-hang',0);
  p.click('duo-training-tab',1);p.click('duo-training-portrait',0);
  const saved=p.state();assert.match(T.estate(saved),/青竹林/);
  assert.match(T.estate(saved),/沈清霜/);assert.equal(T.validate(saved),true);
  assert.deepEqual(G.restore(JSON.stringify(saved)).duo,saved.duo);
});
test('仙缘录只保留独立历练入口，档案直达本人神兵，随行切换后原路返回',()=>{
  const {G,role,key,ui}=require('./game-ui.cjs');
  const s=role(18);G.Bonds.meet(s,0);G.Bonds.meet(s,1);
  const p=ui({[key]:JSON.stringify(s)}),q=x=>p.document.querySelector('#sheet '+x);
  p.click('#nav-bonds');assert.equal(q('[data-a=y-duo][data-id="0"]'),null);
  p.click('duo',1);assert.equal(q('h2').textContent,'独立历练');
  p.click('#sheet .partyBack');assert.ok(q('.yGrid'));
  p.click('profile',1);p.click('weapon',1);
  assert.ok(q('.travel-duo').textContent.includes(G.Training.wishes[1].name));
  assert.equal(q('[data-a=y-duo-training-preset]'),null);
  p.click('duo-training-follow',1);assert.equal(G.Atlas.follow(p.state()),1);
  p.click('duo-training-unfollow',1);assert.equal(G.Atlas.follow(p.state()),-1);
  p.click('duo-training-atlas',1);assert.ok(q('.daAtlas').textContent.includes(G.Training.wishes[1].wish));
  p.click('#sheet .partyBack');assert.ok(q('.yBio').textContent.includes(G.Bonds.roster[1].name));
  assert.equal(p.state().run,null);
});
test('一键安排只补空位，跳过随行，保留已排方向、进度与物品',()=>{
  const s=state([20]);T.setDirection(s,20,2);advance(s,5);
  const b=s.duo.training,old=structuredClone(b.people[20]);
  s.duo.follower=1;s.bonds.people[2].need=2;s.bonds.people[3].points=600;
  s.bonds.people[1].points=s.bonds.people[2].points=900;
  assert.ok(T.handle(s,'fill',0));assert.deepEqual(b.queue,[20,3,0]);
  assert.equal(b.elapsed,hour);assert.deepEqual(b.people[20],old);
  assert.equal(s.duo.follower,1);assert.equal(s.pills[2],8);
  const filled=JSON.stringify(s);
  assert.equal(T.handle(s,'fill',0),false);assert.equal(JSON.stringify(s),filled);
  assert.ok(T.valid(s));
});
