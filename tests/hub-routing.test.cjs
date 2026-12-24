'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs');
const start=s=>ui({[key]:JSON.stringify(s)});
const find=(p,q)=>p.document.querySelector(q);
const go=(p,a,id,root='#sheet')=>p.click(root+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const dialog=(p,a,id)=>go(p,a,id,'#popup');
function page(p,nav,title){
  assert.equal(find(p,'#popup').open??false,false);
  assert.deepEqual(Array.from(p.document.querySelectorAll('#nav [aria-current="true"]'),b=>b.id),['nav-'+nav]);
  assert.equal(find(p,'#sheet .panelTitle h2').textContent,title);
}
function veteran(){
  const s=role(18);
  G.join(s,0);s.clears[0]=1;s.kills=1;s.paths.floor=6;
  return s;
}

test('宗门按是否拜师分流，五宗一览保留转宗确认、本门功法与事务回退',()=>{
  const p=start(role());
  p.click('#nav-sect');page(p,'sect','仙门择师');
  go(p,'school',0);dialog(p,'join',0);
  assert.equal(p.state().sect,0);
  p.click('#nav-sect');page(p,'sect','宗门事务');
  assert.ok(find(p,'#sheet [data-a=x-donate]'));
  assert.equal(find(p,'#sheet [data-a=x-go][data-id="0"]'),null);
  go(p,'schoolList');page(p,'sect','五宗一览');
  assert.equal(p.document.querySelectorAll('#sheet .school').length,5);
  const stones=p.state().stones;
  go(p,'school',1);dialog(p,'close');
  assert.equal(p.state().sect,0);assert.equal(p.state().stones,stones);
  go(p,'x-go',7);page(p,'sect','宗门事务');
  go(p,'spells');page(p,'spells','功法');
  go(p,'x-go',7);page(p,'sect','宗门事务');
  go(p,'schoolList');go(p,'school',1);dialog(p,'join',1);
  assert.equal(p.state().sect,1);assert.equal(p.state().stones,stones-300);
  p.click('#nav-sect');page(p,'sect','宗门事务');
  assert.match(find(p,'#sheet').textContent,new RegExp(G.schools[1].name));
});

test('秘境地图上方可预览未解锁通天塔，首通后显示进度，返回保留分区',()=>{
  let p=start(role());
  p.click('#nav-zones');
  assert.match(find(p,'#sheet .mapRoutes .towerEntry').textContent,/首通青竹林解锁/);
  assert.equal(find(p,'#sheet .mapDrop [data-id="8"]'),null);
  go(p,'chapter',1);go(p,'x-go',8);page(p,'zones','通天塔');
  assert.equal(find(p,'#sheet [data-a=x-tower]'),null);
  assert.match(find(p,'#sheet [data-a=zones]').textContent,/先通关青竹林/);
  go(p,'zones');page(p,'zones','历练');
  assert.ok(find(p,'#sheet [data-a=chapter][data-id="0"][aria-pressed=true]'));
  p=start(veteran());p.click('#nav-zones');
  assert.match(find(p,'#sheet .towerEntry').textContent,/6 \/ 81 层/);
  go(p,'chapter',1);go(p,'x-go',8);page(p,'zones','通天塔');
  assert.match(find(p,'#sheet [data-a=x-tower]').textContent,/挑战第 7 层/);
  go(p,'travel');page(p,'zones','历练');
  assert.ok(find(p,'#sheet .ancientMaps'));
  go(p,'x-go',8);go(p,'x-tower');
  assert.equal(p.state().run.tower,7);
  assert.equal(find(p,'#nav-zones').getAttribute('aria-current'),'true');
});

test('指引与百日问道直达宗门、历练，切回万象不会停留在之前的页面',()=>{
  const p=start(veteran());
  for(const [group,id,section,title] of [[1,7,'sect','宗门事务'],[2,8,'zones','通天塔']]){
    p.click('#nav-home');p.click('#task');dialog(p,'taskTab',group);dialog(p,'x-go',id);
    page(p,section,title);
    p.click('#nav-journey');page(p,'journey','万象');
    for(const old of [7,8,9])assert.equal(find(p,'#sheet [data-a=x-go][data-id="'+old+'"]'),null);
  }
  p.click('#nav-home');p.click('#home [data-a=road]');dialog(p,'roadPage',1);
  dialog(p,'x-go',8);page(p,'zones','通天塔');
});

test('山海藏珍和养成说明可逐级回名录，预览景致与阅读问道说明均不消耗资源',()=>{
  const p=start(role()),before=p.state();
  p.click('#person');dialog(p,'collection');dialog(p,'previewDecor',0);dialog(p,'collection');
  dialog(p,'profile');assert.equal(find(p,'#popup h3').textContent,'道友名录');
  dialog(p,'x-training');dialog(p,'road');dialog(p,'roadHelp');dialog(p,'roadBack');
  dialog(p,'x-training');assert.equal(find(p,'#popup h3').textContent,'境界与养成');
  dialog(p,'profile');assert.equal(find(p,'#popup h3').textContent,'道友名录');
  dialog(p,'realms');dialog(p,'road');
  assert.equal(p.document.querySelectorAll('#popup [data-a=realms]').length,1);
  dialog(p,'realms');assert.equal(find(p,'#popup h3').textContent,'九境图');
  assert.deepEqual(p.state(),before);
});
