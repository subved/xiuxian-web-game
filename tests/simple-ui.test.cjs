'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const get=(p,q)=>p.document.querySelector(q);
const visible=p=>Array.from(p.document.querySelectorAll('#nav button:not([hidden])'),b=>b.dataset.a);
const compact=['home','zones','party','bag','journey'];
const classic=['home','zones','party','journey','bonds','bag','sect','spells'];
function switchBar(p){
  p.click('#settingsButton');p.click('#popup [data-a=navMode]');p.click('#popup .cross');
}
function hub(p,id){
  p.click('#nav-journey');p.click('#sheet .hubTop [data-a='+id+']');
}

test('默认五项，万象可直达仙缘、好友、宗门和功法，切换布局保持当前页，只记录在本机',()=>{
  const s=role(0),saved={[key]:JSON.stringify(s)},p=ui(saved);
  assert.deepEqual(visible(p),compact);
  for(const [id,name] of [['bonds','仙缘'],['sect','仙门择师'],['spells','功法']]){
    hub(p,id);
    assert.equal(get(p,'#sheet h2').textContent,name);
    assert.equal(get(p,'#nav [aria-current=true]').id,'nav-journey');
  }
  const before=p.state();switchBar(p);
  assert.deepEqual(visible(p),classic);
  assert.equal(get(p,'#nav [aria-current=true]').id,'nav-spells');
  assert.equal(get(p,'#sheet h2').textContent,'功法');
  const q=ui(saved);
  assert.deepEqual(visible(q),classic);
  for(const app of [p,q]){
    hub(app,'player-open');
    assert.equal(get(app,'#popup h3').textContent,'玩家好友');
    app.click('#popup .cross');
    assert.equal(get(app,'#sheet h2').textContent,'万象');
  }
  q.click('#nav-bonds');switchBar(q);
  assert.deepEqual(visible(q),compact);
  assert.equal(get(q,'#nav [aria-current=true]').id,'nav-journey');
  assert.deepEqual(visible(ui(saved)),compact);
  assert.deepEqual(p.state(),before);
});

test('新手先看当前任务和青竹林，其余九境可预览，首通后自动展示地图',()=>{
  const s=role(0),p=ui({[key]:JSON.stringify(s)});
  assert.ok(get(p,'#hunt').hidden);
  p.click('#task');
  assert.match(get(p,'#questFocus').textContent,/凝神吐纳/);
  assert.ok(!get(p,'#handbook').hasAttribute('open'));
  get(p,'#handbook').setAttribute('open','');
  p.click('#popup [data-a=taskList]');p.click('#popup [data-a=taskBack]');
  assert.ok(get(p,'#handbook').hasAttribute('open'));
  p.click('#popup [data-a=log]');assert.equal(get(p,'#popup h3').textContent,'修行纪事');
  p.click('#popup .cross');p.click('#nav-zones');
  const zones=p=>p.document.querySelectorAll('#sheet .zone:not([hidden])').length;
  assert.equal(zones(p),1);
  p.click('#sheet [data-a=allRoutes]');assert.equal(zones(p),6);
  p.click('#sheet [data-a=chapter][data-id="1"]');assert.equal(zones(p),4);
  assert.equal(p.state().run,null);
  s.clears[0]=1;
  const q=ui({[key]:JSON.stringify(s)});q.click('#nav-zones');assert.equal(zones(q),6);
  assert.ok(!get(q,'#sheet .firstTrail'));
  assert.ok(get(q,'#sheet .fellowBar'));
});

test('选择师门按资质推荐，确认拜师后免费学习，再入宗门优先显示本门，转宗费用保留',()=>{
  const s=role(0);
  const p=ui({[key]:JSON.stringify(s)});hub(p,'sect');
  const apt=p.state().fate.apt,school=apt.indexOf(Math.max(...apt));
  assert.equal(+get(p,'#sheet [data-a=school]').dataset.id,school);
  p.click('#sheet [data-a=school]');
  assert.ok(get(p,'#popup .catalog details:not([open])'));
  assert.ok(!get(p,'#popup [data-a=join]').closest('details'));
  p.click('#popup [data-a=join]');
  const id=G.schoolArts[school][0].id;
  const learn='#sheet [data-a=learn][data-id="'+id+'"]';
  assert.ok(!get(p,learn).closest('details'));p.click(learn);
  assert.deepEqual(p.state().active,[id]);
  hub(p,'sect');
  assert.ok(get(p,'#sheet .homeSchool .school.current'));
  assert.match(get(p,'#sheet details[data-fold=transfer]').textContent,/300 灵石/);
  assert.equal(p.state().stones,s.stones);
});

test('空行囊保留神藏，自动回收启用后不收入折叠区，面板刷新保留阅读位置',()=>{
  const s=role(9),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bag');assert.ok(get(p,'#sheet .packTools .furnaceEntry'));
  p.click('#sheet [data-a=filter][data-id="4"]');assert.ok(get(p,'#sheet .vaultBanner'));
  s.paths.furnace.mode=1;
  const q=ui({[key]:JSON.stringify(s)});q.click('#nav-bag');
  assert.ok(!get(q,'#sheet .furnaceEntry').closest('details'));
  get(q,'#sheet .packTools').setAttribute('open','');
  q.click('#sheet [data-a=filter][data-id="1"]');
  assert.ok(get(q,'#sheet .packTools[open]'));
});

test('归山报告收起材料与击败数，关键收益和继续修行按钮常显',()=>{
  const s=role(18);G.start(s,0);
  const p=ui({[key]:JSON.stringify(s)},undefined,120000);
  const details=get(p,'#popup .awayDetails');
  assert.ok(details&&!details.hasAttribute('open'));
  assert.match(details.textContent,/击败.*秘境灵石.*洞府灵石/s);
  const facts=get(p,'#popup .facts');
  assert.ok(!facts.closest('details'));
  assert.match(facts.textContent,/灵石合计.*通关.*装备.*掉落丹药/s);
  assert.ok(!get(p,'#popup .popbody .actions [data-a=close]').closest('details'));
});

test('洞府常用入口与临时状态分行，连战和药效变化不替换地图或首领按钮',()=>{
  const s=role(9);s.clears[0]=1;s.buffs[1]=s.clock+1000;G.start(s,0);
  const p=ui({[key]:JSON.stringify(s)});
  const atlas=get(p,'.homeLinks #atlasHome'),boss=get(p,'.homeLinks #worldHome');
  assert.ok(!atlas.hidden&&!boss.hidden);
  assert.ok(get(p,'.homeLinks #task'));
  assert.equal(get(p,'.homeUpdates #hunt').hidden,false);
  assert.ok(get(p,'.homeUpdates #effects .buff'));
  assert.equal(get(p,'#worldState').textContent,'3/3');
  p.step(1000);
  assert.equal(get(p,'.homeUpdates #effects .buff'),null);
  switchBar(p);
  assert.equal(get(p,'.homeLinks #atlasHome'),atlas);
  assert.equal(get(p,'.homeLinks #worldHome'),boss);
  assert.equal(get(p,'.homeUpdates .history').dataset.a,'log');
  p.click('#hunt');
  assert.ok(p.state().run);
  assert.ok(get(p,'#liveArena'));
});

test('洞府可直接打开山河图，各入口按原路返回，底栏和角色进度不变',()=>{
  for(const lv of [0,55]){
    const p=ui({[key]:JSON.stringify(role(lv))});
    const before=p.state();
    for(const layout of [compact,classic]){
      if(layout===classic)switchBar(p);
      assert.equal(get(p,'#home #atlasHome').hidden,false);
      p.click('#atlasHome');
      assert.ok(get(p,'#sheet #atlasRoot'));
      assert.equal(get(p,'#sheet .partyBack').textContent,'‹ 洞府');
      p.click('#sheet .partyBack');
      assert.equal(get(p,'#home').hidden,false);
      assert.equal(get(p,'#sheet').hidden,true);
      assert.equal(get(p,'#nav [aria-current=true]').id,'nav-home');
      assert.deepEqual(visible(p),layout);
    }
    assert.deepEqual(p.state(),before);
    for(const [id,name] of [['journey','万象'],['bonds','仙缘']]){
      p.click('#nav-'+id);
      p.click('#sheet [data-a=atlas]');
      assert.equal(get(p,'#sheet .partyBack').textContent,'‹ '+name);
      p.click('#sheet .partyBack');
      assert.equal(get(p,'#sheet h2').textContent,name);
    }
  }
});
