'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const play=s=>ui({[key]:JSON.stringify(s)});
const get=(p,q)=>p.document.querySelector(q);
const popup=p=>get(p,'#popup');
const focus=p=>get(p,'#questFocus');
const press=(p,a,id,root='#popup')=>p.click(root+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const tab=(p,i)=>press(p,'taskTab',i);
const clean=el=>assert.doesNotMatch(el.textContent,/NaN|undefined|null|\[object Object\]/);

test('从吐纳到青竹林，领奖后直接显示下一步，拜师和免费学法术都能从指引前往',()=>{
  const s=role(0),p=play(s);
  p.click('#task');assert.match(focus(p).textContent,/凝神吐纳.*5 秒/s);
  press(p,'go','home');p.click('#meditate');p.click('#task');
  assert.match(focus(p).textContent,/已达成.*初探秘境/s);
  press(p,'claim');assert.equal(p.state().quest,1);assert.equal(p.state().stones,s.stones+30);
  assert.ok(popup(p).open);assert.match(focus(p).textContent,/先去.*拜师/);
  press(p,'sect');press(p,'school',0,'#sheet');press(p,'join',0);
  p.click('#nav-home');p.click('#task');
  assert.ok(focus(p).textContent.includes(G.schoolArts[0][0].name));
  press(p,'spells');press(p,'learn',G.schoolArts[0][0].id,'#sheet');
  p.click('#nav-home');p.click('#task');assert.match(focus(p).textContent,/苍鬃狼王/);
  press(p,'zone',0);assert.equal(popup(p).dataset.page,'zone');
  assert.equal(p.state().run,null);assert.equal(p.state().stones,s.stones+30);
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
  const s=role(8);s.quest=7;s.clears[0]=1;s.pills[0]=0;s.xp=G.need(8);
  let p=play(s);p.click('#task');assert.match(focus(p).textContent,/聚灵丹.*还缺 1 枚/);
  press(p,'pills');assert.equal(get(p,'#sheet h2').textContent,'丹房');
  s.quest=9;s.lv=17;s.clears[1]=1;s.crafted=1;s.stones=123;
  p=play(s);p.click('#task');assert.match(focus(p).textContent,/再炼 2 枚.*还缺 77 枚/);
  press(p,'realms');assert.match(get(p,'#pathDetail').textContent,/金丹/);
  s.lv=79;s.quest=16;p=play(s);p.click('#task');press(p,'road');
  assert.equal(popup(p).dataset.page,'road');
});
test('四类手册共 24 项，详细玩法和主线一览均可返回，不扣材料、不读信、不改档',()=>{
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
    assert.equal(count,24);
    press(p,'taskList');assert.equal(p.document.querySelectorAll('.questList li').length,G.missions.length);
    assert.equal(p.document.querySelectorAll('.questList [aria-current]').length,lv?0:1);
    press(p,'taskBack');assert.deepEqual(p.state(),before);
    if(lv){
      assert.match(focus(p).textContent,/仙途圆满/);press(p,'profile');
      assert.match(popup(p).textContent,/18 \/ 18/);
    }
  }
});
test('旧档已领过的渡劫奖励不再显示待领，按原顺序跳过且不重复发奖',()=>{
  const s=role(80);s.clears.fill(1);s.quest=15;s.claimedCap=true;
  const p=play(s);p.click('#task');press(p,'taskList');
  assert.match(get(p,'.questList li:nth-child(17)').textContent,/已领取/);
  press(p,'taskBack');assert.match(focus(p).textContent,/万雷归寂/);
  press(p,'claim');assert.equal(p.state().quest,17);
  press(p,'claim');assert.equal(p.state().quest,18);assert.equal(p.state().stones,s.stones+9000+20000);
  assert.equal(get(p,'#questFocus [data-a=claim]'),null);
  assert.deepEqual(G.restore(JSON.stringify(p.state())),p.state());
});
test('打开指引期间首通只更新主线，保留选中的手册与滚动位置',()=>{
  const s=role(12);s.quest=1;G.start(s,0);s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  const p=play(s);p.click('#task');tab(p,1);const before=get(p,'#taskLessons details');
  assert.match(get(p,'#lessonState1').textContent,/已孵化 0 种/);
  popup(p).scrollTop=77;p.step(360);
  assert.match(get(p,'#lessonState1').textContent,/灵卵 1 枚/);
  assert.equal(get(p,'#taskLessons details'),before);assert.equal(popup(p).scrollTop,77);
  assert.ok(get(p,'#questFocus [data-a=claim]'));assert.equal(p.state().quest,1);
  assert.ok(p.state().run);press(p,'claim');assert.equal(p.state().quest,2);
});
test('其他秘境进行中可从指引返回战斗，撤退执行预约且刷新或离线不会重新开战',()=>{
  for(const repeat of [false,true]){
    const s=role(9);s.clears[0]=1;s.quest=6;s.repeat=repeat;
    s.paths.artOwned.fill(true);G.X.act(s,'bind',0);
    G.start(s,0);s.run.enemy=1;G.beat(s,()=>.5);G.X.act(s,'bind',1);
    const store={[key]:JSON.stringify(s)},p=ui(store);
    p.click('#task');assert.match(focus(p).textContent,/青竹林.*撤退/);
    press(p,'zones');assert.equal(popup(p).open,false);press(p,'home',null,'#sheet');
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
      [late?'宗门功法':'仙门择师','九境图','秘境历练','行囊','丹房','洞府设置'],
      ['洞府经营','灵宠','法宝',late?'修行流派':'仙门择师',late?'宗门功法':'仙门择师',late?'宗门事务':'仙门择师','坊市'],
      ['秘境历练','百日问道',late?'通天塔':'青竹林',late?'炼器坊':'洞府经营','山中奇遇','炼器坊'],
      ['仙缘','飞剑传书','仙盟',late?'万界会猎':'九境图','同心仙府']
    ];
    for(const [i,group] of pages.entries())for(const [j,label] of group.entries()){
      const p=play(s);p.click('#task');tab(p,i);
      p.click('#taskLessons details:nth-child('+(j+1)+') .lessonActions .btn');
      const where=popup(p).open?'#popup h3':'#sheet h2';
      assert.ok(get(p,where)?.textContent.includes(label),[late,i,j,label,get(p,where)?.textContent].join(' / '));
      const after=p.state();
      assert.equal(after.run,null);assert.equal(after.stones,s.stones);assert.equal(after.quest,s.quest);
      assert.equal(G.Bonds.worldRemaining(after),G.Bonds.worldLimit);
    }
  }
});
test('主线顺序与灵石奖励兼容，已提前达成的 18 项逐项领取，重开无重复奖励',()=>{
  const s=role(80);
  G.join(s,0);G.learn(s,0);s.clears.fill(1);s.crafted=1;
  s.equip[0]=G.makeGear(s,0,0,1,()=>.5);
  const p=play(s),amounts=[30,60,60,100,100,150,260,400,600,1000,1500,2200,5000,6000,8000,9000,10000,20000];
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
