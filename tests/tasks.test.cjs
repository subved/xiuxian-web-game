'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid,completeRaid}=require('./game-ui.cjs');
const task=name=>{const i=G.missions.findIndex(m=>m[0]===name);assert.notEqual(i,-1,name);return i};
const reload=s=>G.restore(JSON.stringify(s));
const play=s=>ui({[key]:JSON.stringify(s)});
const get=(p,q)=>p.document.querySelector(q);
const popup=p=>get(p,'#popup');
const focus=p=>get(p,'#questFocus');
const press=(p,a,id,root='#popup')=>p.click(root+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const tab=(p,i)=>press(p,'taskTab',i);
function destination(p){
  if(popup(p).open)return get(p,'#popup h3').textContent;
  const profile=get(p,'#sheet .yBio h3');
  if(profile)return profile.textContent;
  const title=get(p,'#sheet h2').textContent;
  const current=get(p,'#sheet .travelTabs [aria-pressed=true]');
  return current?title+' · '+current.textContent.replace(/\d+$/,''):title;
}
const clean=el=>assert.doesNotMatch(el.textContent,/NaN|undefined|null|\[object Object\]/);

test('从吐纳到青竹林，领奖后直接显示下一步，拜师和免费学法术都能从指引前往',()=>{
  const s=role(0),p=play(s);
  p.click('#task');assert.match(focus(p).textContent,/凝神吐纳.*5 秒/s);
  press(p,'go','home');p.click('#meditate');p.click('#task');
  assert.match(focus(p).textContent,/已达成.*拜入仙门/s);
  press(p,'claim');assert.equal(p.state().quest,1);assert.equal(p.state().stones,s.stones+30);
  assert.ok(popup(p).open);assert.match(focus(p).textContent,/师承.*拜师/);
  press(p,'sect');press(p,'school',0,'#sheet');press(p,'join',0);
  p.click('#nav-home');p.click('#task');
  press(p,'claim');assert.ok(focus(p).textContent.includes(G.schoolArts[0][0].name));
  press(p,'spells');press(p,'learn',G.schoolArts[0][0].id,'#sheet');
  p.click('#nav-home');p.click('#task');press(p,'claim');assert.match(focus(p).textContent,/苍鬃狼王/);
  press(p,'zone',0);assert.equal(popup(p).dataset.page,'zone');
  assert.equal(p.state().run,null);assert.equal(p.state().stones,s.stones+230);
});
test('主线十处秘境逐一定位正确路线，尚未解锁时提示当前境界与解锁条件',()=>{
  const missions=G.missions.filter(m=>m[2]==='zones');
  assert.deepEqual(missions.map(m=>m[5]),G.zones.map(z=>z.i));
  for(const m of missions){
    const z=G.zones[m[5]],s=role(z.lv);
    s.quest=G.missions.indexOf(m);s.clears.fill(1,0,z.i);
    G.join(s,0);G.learn(s,0);
    const p=play(s);p.click('#task');clean(focus(p));
    assert.ok(focus(p).textContent.includes(G.beasts[z.boss]),z.name);
    press(p,'zone',z.i);assert.equal(get(p,'#popup h3').textContent,z.name);
    assert.equal(p.state().run,null);
    if(!z.i)continue;
    s.lv--;const t=play(s);t.click('#task');
    assert.ok(focus(t).textContent.includes(G.rank(s.lv)));assert.ok(focus(t).textContent.includes(G.lock(s,z.i)));
  }
});
test('破境指引直接读实际缺口，筑基、金丹、满级分别定位到对应界面',()=>{
  const s=role(8);s.quest=task('筑就道基');s.clears[0]=1;s.pills[0]=0;s.xp=G.need(8);
  let p=play(s);p.click('#task');assert.match(focus(p).textContent,/聚灵丹.*还缺 1 枚/);
  press(p,'pills');assert.equal(get(p,'#sheet h2').textContent,'丹房');
  s.quest=task('金丹大道');s.lv=17;s.clears[1]=1;s.crafted=1;s.questBonus=3200;s.stones=123;
  p=play(s);p.click('#task');assert.match(focus(p).textContent,/再炼 2 枚.*还缺 77 枚/);
  press(p,'realms');assert.match(get(p,'#pathDetail').textContent,/金丹/);
  s.lv=79;s.quest=task('渡劫圆满');p=play(s);p.click('#task');press(p,'road');
  assert.equal(popup(p).dataset.page,'road');
});
test('四类手册共 25 项，详细玩法和主线一览均可返回，不扣材料、不读信、不改档',()=>{
  for(const lv of [0,80]){
    const s=role(lv);s.quest=lv?G.missions.length:0;
    if(lv){s.clears.fill(1);s.paths.build.fill(2);G.join(s,2)}
    const p=play(s),before=p.state();p.click('#task');let count=0;
    for(const [i,title] of ['入门','养成','历练','仙缘'].entries()){
      tab(p,i);clean(popup(p));
      assert.equal(get(p,'.lessonTabs [aria-pressed="true"]').textContent,title);
      const entries=Array.from(p.document.querySelectorAll('#taskLessons details'));
      count+=entries.length;
      for(const [j,entry] of entries.entries()){
        assert.ok(entry.querySelector('summary small').textContent);
        assert.ok(entry.querySelector('p').textContent.length>16);
        const help=entry.querySelector('[data-a=guide]');
        if(!help)continue;
        const topic=help.dataset.id;
        const selector='#taskLessons details:nth-child('+(j+1)+')';
        for(const it of p.document.querySelectorAll('#taskLessons details'))it.removeAttribute('open');
        get(p,selector).setAttribute('open','');
        press(p,'guide',topic,selector);
        assert.equal(get(p,'#popup details[open]').dataset.topic,topic);
        press(p,'taskBack');
        assert.equal(get(p,'.lessonTabs [aria-pressed="true"]').textContent,title);
        assert.ok(get(p,selector).hasAttribute('open'));
      }
    }
    assert.equal(count,25);
    press(p,'taskList');assert.equal(p.document.querySelectorAll('.questList li').length,G.missions.length);
    assert.equal(p.document.querySelectorAll('.questList [aria-current]').length,lv?0:1);
    press(p,'taskBack');assert.deepEqual(p.state(),before);
    if(lv){
      assert.match(focus(p).textContent,/仙途圆满/);press(p,'profile');
      assert.match(popup(p).textContent,/30 \/ 30/);
    }
  }
});
test('早期已领渡劫奖励的角色补完新任务后跳过渡劫，不漏发两处秘境奖励',()=>{
  const s=completed();delete s.questVersion;s.quest=15;s.claimedCap=true;
  const p=play(s);p.click('#task');press(p,'taskList');
  assert.match(get(p,'.questList li:nth-child(29)').textContent,/已领取/);
  assert.match(popup(p).textContent,/已领 16 \/ 30/);
  press(p,'taskBack');
  for(let i=0;i<12;i++)press(p,'claim');
  assert.equal(get(p,'#questFocus h4').textContent,'天宫问心');
  assert.match(focus(p).textContent,/万雷归寂/);
  press(p,'claim');assert.equal(p.state().quest,29);
  press(p,'claim');assert.equal(p.state().quest,30);assert.equal(p.state().stones,s.stones+5100+9000+20000);
  assert.equal(get(p,'#questFocus [data-a=claim]'),null);
  assert.deepEqual(reload(p.state()),p.state());
});
test('打开指引期间首通只更新主线，保留选中的手册与滚动位置',()=>{
  const s=role(12);s.quest=task('初探秘境');G.start(s,0);s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  const p=play(s);p.click('#task');tab(p,1);const before=get(p,'#taskLessons details');
  assert.match(get(p,'#lessonState1').textContent,/已孵化 0 种/);
  popup(p).scrollTop=77;p.step(360);
  assert.match(get(p,'#lessonState1').textContent,/灵卵 1 枚/);
  assert.equal(get(p,'#taskLessons details'),before);assert.equal(popup(p).scrollTop,77);
  assert.ok(get(p,'#questFocus [data-a=claim]'));assert.equal(p.state().quest,s.quest);
  assert.ok(p.state().run);press(p,'claim');assert.equal(p.state().quest,task('灵宝加身'));
});
test('其他秘境进行中可从指引返回战斗，撤退执行预约且刷新或离线不会重新开战',()=>{
  for(const repeat of [false,true]){
    const s=role(9);s.clears[0]=1;s.quest=task('寒月试炼');s.repeat=repeat;
    s.paths.artOwned.fill(true);G.X.act(s,'bind',0);
    G.start(s,0);s.run.enemy=1;G.beat(s,()=>.5);G.X.act(s,'bind',1);
    const store={[key]:JSON.stringify(s)},p=ui(store);
    p.click('#task');assert.match(focus(p).textContent,/青竹林.*撤退/);
    press(p,'adventure');assert.equal(popup(p).open,false);assert.ok(get(p,'#liveArena'));
    press(p,'home',null,'#sheet');
    p.click('#hunt');assert.ok(p.state().run);
    press(p,'leave',null,'#sheet');const out=p.state();
    assert.equal(out.paths.artifact,1);assert.equal(out.run,null);assert.equal(out.result.status,'leave');
    assert.deepEqual(out.result.reward,s.run.reward);assert.equal(out.repeat,repeat);
    assert.equal(get(p,'#sheet [data-a=leave]'),null);
    const back=ui(store,undefined,600000).state();
    assert.equal(back.run,null);assert.equal(back.kills,s.kills);assert.deepEqual(back.result,out.result);
  }
});
test('修行手册各条直达实际页面，低境界与满级均不会自动开战或消费',()=>{
  for(const late of [false,true]){
    const s=role(late?80:0);
    if(late){s.clears.fill(1);s.paths.build.fill(1);G.join(s,0);G.learn(s,0)}
    const pages=[
      [late?'宗门功法':'仙门择师','九境图','历练 · 秘境','行囊','丹房','洞府设置'],
      ['洞府经营','灵宠','法宝',late?'修行流派':'仙门择师',late?'宗门功法':'仙门择师',late?'宗门事务':'仙门择师','坊市'],
      ['历练 · 秘境','百日问道',late?'通天塔':'青竹林',late?'炼器坊':'洞府经营','山中奇遇','炼器坊','历练 · 仙盟',late?'历练 · 七宿悬赏':'九境图',late?'历练 · 世界首领':'九境图'],
      ['仙缘 · 仙缘录','仙缘 · 传书','仙缘 · 仙府']
    ];
    for(const [i,group] of pages.entries())for(const [j,label] of group.entries()){
      const p=play(s);p.click('#task');tab(p,i);
      p.click('#taskLessons details:nth-child('+(j+1)+') .lessonActions .btn');
      const page=destination(p);
      assert.ok(page.includes(label),[late,i,j,label,page].join(' / '));
      const after=p.state();
      assert.equal(after.run,null);assert.equal(after.stones,s.stones);assert.equal(after.quest,s.quest);
      assert.equal(G.Bonds.worldRemaining(after),G.Bonds.worldLimit);
    }
  }
});
function completed(){
  const s=role(80),B=G.Bonds;
  G.join(s,0);G.learn(s,0);G.learn(s,1);s.clears.fill(3);G.craft(s,0);
  s.equip[0]=G.makeGear(s,0,0,1,()=>.5);G.forge(s,0);
  s.paths.merit[0]=20;s.paths.eggs[0]=1;
  for(const op of ['build','hatch','style','promote','claimTreasure'])G.X.act(s,op,0,()=>.5);
  G.Road.claim(G,s,0);assert.equal(G.startTower(s),'');G.advance(s,s.clock+60000,()=>.5);
  assert.equal(s.paths.floor,1);
  B.catchUpMeetings(s);
  for(let c=0;c<3;c++)assert.ok(B.chapter(s,B.bambooId,c,0));
  assert.ok(B.join(s,B.bambooId));assert.ok(B.begin(G,s,0,8,0,true));completeRaid(s);
  s.bonds.raid=null;return s;
}
test('已提前达成的 30 项主线逐项领取，重开无重复奖励',()=>{
  const s=completed();
  const p=play(s),amounts=[30,100,100,60,60,150,150,200,300,250,200,400,260,300,400,400,500,500,600,800,1000,1100,1500,2200,5000,6000,8000,9000,10000,20000];
  assert.equal(G.missions.length,30);assert.equal(new Set(G.missions.map(m=>m[0])).size,30);
  p.click('#task');
  let stones=s.stones;
  for(const [i,gold] of amounts.entries()){
    assert.equal(get(p,'#questFocus h4').textContent,G.missions[i][0]);
    press(p,'claim');assert.equal(p.state().quest,i+1);assert.equal(p.state().stones,stones+=gold);
  }
  const t=play(p.state());t.click('#task');
  assert.equal(get(t,'#questFocus [data-a=claim]'),null);assert.equal(t.state().stones,stones);
  assert.match(focus(t).textContent,/仙途圆满/);
});

test('V20.71 的 19 个领奖进度都保留原任务身份，插入任务可补领，重载不重复',()=>{
  const legacy=['凝神吐纳','初探秘境','灵宝加身','拜入仙门','初习仙术','炉火初燃','寒月试炼','筑就道基','烈焰淬身','金丹大道','踏破幽冥','凌霄之巅','踏雷问道','雾锁大荒','星河归海','天宫问心','渡劫圆满','万雷归寂'];
  const oldGold=[30,60,60,100,100,150,260,400,600,1000,1500,2200,5000,6000,8000,9000,10000,20000];
  const fixture=completed();delete fixture.questVersion;
  for(let k=0;k<=18;k++){
    const old={...fixture,quest:k};
    let s=reload(old);
    assert.equal(s.stones,old.stones);assert.equal(G.paidCount(s),k);assert.deepEqual(reload(s),s);
    const expected=G.missions.filter(m=>!legacy.slice(0,k).includes(m[0]));
    assert.equal(expected.length,30-k);
    for(const m of expected){
      assert.equal(G.missions[s.quest][0],m[0]);
      assert.equal(G.claim(s),m[4]);s=reload(s);
    }
    assert.equal(s.quest,30);assert.equal(s.questCarry,undefined);assert.equal(G.claim(s),0);
    assert.equal(s.stones-old.stones,5100+oldGold.slice(k).reduce((n,v)=>n+v,0));
  }
  assert.throws(()=>reload({...fixture,quest:19}));
  for(const questCarry of [[0],[1,1],[3,1],[5],[31],['3'],42]){
    assert.throws(()=>reload({...fixture,questVersion:2,quest:0,questCarry}));
  }
});

test('十二项新主线均需实际达成，指引直达目标且打开页面不发奖、不扣资源',()=>{
  const cases=[
    ['安家栖云','洞府经营'],['灵卵初生','灵宠'],['初试锋芒','灵剑详情'],['心法入门','修行流派'],
    ['道印初明','百日问道'],['五行合参','宗门功法'],['展卷识友','许青筠'],['登塔试剑','通天塔'],
    ['同道同行','历练 · 仙盟'],['万界初会','历练 · 世界首领'],['名列内门','宗门事务'],['寻宝有成','法宝']
  ];
  assert.equal(cases.length,G.missions.filter(m=>m.legacy===undefined).length);
  for(const [name,title] of cases){
    const s=role(18);s.quest=task(name);
    G.join(s,0);G.learn(s,0);s.clears[0]=3;s.clears[1]=1;
    s.equip[0]=G.makeGear(s,0,0,1,()=>.5);s.paths.eggs[0]=1;
    if(name==='寻宝有成')G.forge(s,0);
    if(name==='名列内门')s.paths.merit[0]=G.X.rankCost[1];
    const B=G.Bonds;B.catchUpMeetings(s);
    if(['同道同行','万界初会'].includes(name))for(let i=0;i<3;i++)assert.ok(B.chapter(s,B.bambooId,i,0));
    if(name==='万界初会')B.join(s,B.bambooId);
    const p=play(s),before=p.state();p.click('#task');clean(focus(p));
    assert.equal(G.claim(s),0,name);assert.equal(get(p,'#questFocus [data-a=claim]'),null);
    p.click('#questFocus .btn.primary');
    assert.equal(destination(p),title,name);
    if(name==='道印初明')assert.match(popup(p).textContent,/初入云山/);
    const t=p.state();assert.equal(t.quest,s.quest);assert.equal(t.stones,before.stones);
    assert.equal(t.run,null);assert.equal(t.bonds.raid,null);
    assert.equal(B.worldRemaining(t),B.worldLimit);
  }
});

test('免费试阵在战报结算后才满足主线，刷新后可领奖一次，不扣次数，不额外结算首领奖励',()=>{
  const s=role(9),B=G.Bonds;s.quest=task('万界初会');s.clears[0]=1;
  B.catchUpMeetings(s);for(let i=0;i<3;i++)B.chapter(s,B.bambooId,i,0);B.join(s,B.bambooId);
  const p=play(s),before=p.state();p.click('#task');assert.match(focus(p).textContent,/试阵不扣/);
  press(p,'y-world');p.click('rehearse',8);p.click('sim',8);
  assert.equal(G.claim(p.state()),0);assert.equal(B.worldRemaining(p.state()),B.worldLimit);
  watchRaid(p);p.click('finish');const t=p.state();
  assert.equal(t.bonds.medals,0);assert.equal(t.bonds.shards,0);assert.equal(t.bonds.worldWins,0);
  assert.equal(t.stones,before.stones);assert.equal(t.bonds.worldLesson,true);
  const next=play(t);next.click('#task');press(next,'claim');
  assert.equal(next.state().stones,before.stones+500);assert.equal(next.state().quest,s.quest+1);
  assert.equal(B.worldRemaining(next.state()),B.worldLimit);
});
test('世界首领败北也算，通天塔变阵、七宿悬赏和旧大比不算，旧档首场扣次未结算不可提前领取',()=>{
  const B=G.Bonds,s=role(18);s.quest=task('万界初会');s.sect=0;s.paths.floor=81;
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:240});B.join(s,0);
  for(const args of [[0,B.formations[0].boss,0,true,0],[1,7],[2,7],[3,0],[4,B.huntId(B.bossDay(s))]]){
    const t=reload(s);
    if(args[0]===1||args[0]===2)require('./legacy-party.cjs')(G,t,args[0]);
    else assert.ok(B.begin(G,t,...args));
    completeRaid(t);
    assert.equal(G.claim(t),0);
  }
  assert.ok(B.begin(G,s,0,8));delete s.questVersion;s.quest=8;
  assert.equal(reload(s).bonds.worldLesson,undefined);
  completeRaid(s);assert.equal(s.bonds.worldLesson,true);
  delete s.bonds.worldLesson;s.bonds.raid=null;
  assert.equal(reload(s).bonds.worldLesson,true);
  assert.throws(()=>reload({...s,questVersion:2,bonds:{...s.bonds,worldLesson:1}}));
});

test('V20.72 任一主线进度只补已领任务的差额，补领与新档最终收益一致',()=>{
  const old=[30,100,100,60,60,30,150,40,60,50,40,80,260,60,80,400,100,100,600,160,1000,220,1500,2200,5000,6000,8000,9000,10000,20000];
  const fixture=completed(),balance=fixture.stones;
  for(let quest=0;quest<=30;quest++){
    const claimed=old.slice(0,quest).reduce((sum,n)=>sum+n,0);
    const expected=old.slice(0,quest).reduce((sum,n,i)=>sum+(G.missions[i].legacy===undefined?n*4:0),0);
    const s=reload({...fixture,quest,stones:balance+claimed});
    assert.equal(s.stones,balance+claimed+expected);
    assert.equal(s.logs.filter(l=>l.text.includes('已补发')).length,expected?1:0);
    assert.equal(s.quest,quest);assert.deepEqual(reload(s),s);
    while(G.claim(s)){}
    assert.equal(s.stones,balance+69560);
    assert.equal(s.questBonus,4080);assert.deepEqual(reload(s),s);
  }
  assert.throws(()=>reload({...fixture,quest:30,questBonus:4081}));
  assert.throws(()=>reload({...fixture,quest:0,questBonus:-1}));
});
test('从 18 项旧档跳过已领主线，分批更新和切换设备只补未付部分',()=>{
  const old=completed();delete old.questVersion;old.quest=18;
  const s=reload(old);assert.equal(G.paidCount(s),18);assert.equal(s.stones,old.stones);
  // The first two lessons were claimed for 30 and 40 before V20.73.
  const half={...s,quest:8,questCarry:s.questCarry.filter(i=>i>8),stones:s.stones+70};
  const p=play(half);const paid=p.state();
  assert.equal(paid.stones,old.stones+350);assert.equal(G.paidCount(paid),20);
  assert.ok(paid.logs.some(l=>l.text.includes('已补发 280 灵石')));
  p.click('#task');assert.match(focus(p).textContent,/300 灵石/);
  press(p,'claim');const next=p.state();assert.equal(next.stones,old.stones+650);
  assert.deepEqual(reload(next),next);
  // An older client still in use paid only 50 for the following lesson.
  const again=reload({...next,quest:10,stones:next.stones+50});
  assert.equal(again.stones,old.stones+900);assert.deepEqual(reload(again),again);
  while(G.claim(again)){}
  assert.equal(again.stones,old.stones+5100);assert.deepEqual(reload(again),again);
});
