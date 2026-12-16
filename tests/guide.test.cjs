'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {G,key,role,ui}=require('./game-ui.cjs');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const start=s=>ui({[key]:JSON.stringify(s)});
const go=(p,a,id,root='#sheet')=>p.click(root+' [data-a="'+a+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
const find=(p,selector)=>p.document.querySelector(selector);

function help(p,topic,rule){
  const before=p.state(),sheet=find(p,'#sheet'),markup=sheet.innerHTML;
  const button=find(p,'#sheet .panelHelp');
  assert.ok(button,topic);
  assert.equal(button.dataset.id,topic);
  p.click('#sheet .panelHelp');
  assert.equal(find(p,'#popup').dataset.page,'guide');
  const current=find(p,'#popup details[open]');
  assert.equal(current.dataset.topic,topic);
  assert.match(current.textContent,rule);
  assert.doesNotMatch(find(p,'#popup').textContent,/NaN|undefined|\[object Object\]/);
  p.click('#popup .cross');
  assert.equal(sheet.innerHTML,markup);
  assert.deepEqual(p.state(),before);
}

test('青云剑宗独立立绘覆盖择师、师承详情、宗门事务，主角沿用原头像',()=>{
  const css=readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(css,/\.master\.m0\s*\{[^}]*master-qingyun\.webp[^}]*background-size:\s*cover/);
  assert.match(css,/\.sprite\.s0\s*\{[^}]*wanderer\.webp/);
  const pic=readFileSync(path.join(root,'art/master-qingyun.webp'));
  assert.equal(pic.subarray(8,12).toString(),'WEBP');
  assert.ok(!pic.equals(readFileSync(path.join(root,'art/wanderer.webp'))));
  const p=start(role());
  p.click('#nav-sect');
  assert.equal(p.document.querySelectorAll('.school .master').length,5);
  assert.ok(find(p,'.school .master.m0'));
  go(p,'school',0);
  assert.ok(find(p,'#popup .schoolIntro .master.m0'));
  go(p,'join',0,'#popup');
  p.click('#nav-journey');go(p,'x-go',7);
  assert.ok(find(p,'#sheet .master.m0.elderFace'));
  assert.match(find(p,'#sheet').textContent,/5 枚换 10 贡献/);
  assert.doesNotMatch(find(p,'#sheet').textContent,/精英材料掉率/);
  help(p,'school',/首领给 2 至 11 贡献/);
});

test('洞府设置的玩法介绍分五类，十六个主题均可查阅且初始只展开一个',()=>{
  const p=start(role(8));
  p.click('#app [data-a=settings]');go(p,'guide',undefined,'#popup');
  const all=()=>Array.from(p.document.querySelectorAll('#popup .guideTabs button'));
  assert.deepEqual(all().map(b=>b.textContent),['修行','养成','装备','历练','仙缘']);
  const topics=new Set();
  for(const button of all()){
    go(p,'guide',button.dataset.id,'#popup');
    assert.equal(all().filter(b=>b.getAttribute('aria-pressed')==='true').length,1);
    assert.equal(find(p,'#popup details[open]').dataset.topic,button.dataset.id);
    assert.equal(p.document.querySelectorAll('#popup details[open]').length,1);
    for(const item of p.document.querySelectorAll('#popup details')){
      assert.ok(item.querySelector('summary').textContent);
      assert.ok(item.querySelectorAll('p').length>=2);
      assert.doesNotMatch(item.textContent,/NaN|undefined|\[object Object\]/);
      topics.add(item.dataset.topic);
    }
  }
  assert.equal(topics.size,16);
});

test('点击玩法自动定位对应页签，保留库存、配方、收成倒计时及失败警告',()=>{
  const s=role(25);s.clears[0]=1;s.paths.build[3]=2;s.paths.cores[0]=13;
  const p=start(s);
  for(const [nav,topic,hint] of [
    ['zones','zones',/战败后保留/],['sect','school',/5,000 灵石/],['spells','study',/最多装配两门/],['bag','bag',/200 个装备格/]
  ]){
    p.click('#nav-'+nav);
    help(p,topic,hint);
  }
  go(p,'filter',4);help(p,'relic',/前六境精魄/);
  for(const [i,topic,rule] of [[1,'farm',/山河图/],[2,'pets',/4%/],[3,'treasure',/五条任务/],[6,'study',/八重/],[8,'tower',/每周一/],[9,'farm',/奇遇/]]){
    p.click('#nav-journey');go(p,'x-go',i);
    help(p,topic,rule);
  }
  p.click('#nav-journey');go(p,'x-forgeTab',0);
  assert.match(find(p,'#sheet').textContent,/失败会损耗材料/);
  help(p,'forge',/洗练只替换/);
  go(p,'x-forgeTab',1);
  assert.match(find(p,'#sheet').textContent,/精魄总计 13 枚/);
  help(p,'relic',/240 枚、玄铁 120 份/);
  p.click('#nav-journey');go(p,'pills');
  go(p,'pillTab',1);
  assert.match(find(p,'#sheet').textContent,/开炉失败会损耗材料/);
  assert.doesNotMatch(find(p,'#sheet').textContent,/分别持续/);
  help(p,'alchemy',/10、20、30 分钟/);
  go(p,'pillTab',2);go(p,'x-autoBrew',1);
  assert.ok(find(p,'#harvestClock'));
  help(p,'alchemy',/先收灵草，再炼丹/);
});

test('仙缘各页按相处、结缘、队伍和首领显示规则，确认挑战仍提示扣次',()=>{
  const s=role(35);G.chooseRole(s,'male');G.Bonds.meet(s,0);
  const friend=s.bonds.people[0];friend.points=350;friend.chapter=3;s.bonds.party=[0];
  const p=start(s);p.click('#nav-bonds');
  help(p,'bonds',/不限相识天数/);
  p.click('profile',0);p.click('tab',3);help(p,'partner',/无须筑基或白玉簪/);
  for(const [i,topic,rule] of [[1,'bonds',/每四小时/],[2,'partner',/同心共命/],[3,'party',/前两位/],[4,'boss',/第 5、9、13 轮/]]){
    p.click('page',i);help(p,topic,rule);
  }
  assert.doesNotMatch(find(p,'#sheet').textContent,/天威|每削减 25%/);
  assert.match(find(p,'#sheet').textContent,/今日可挑战 1 次/);
  p.click('prep',0);assert.match(find(p,'#popup').textContent,/开战即扣次/);
  p.click('#popup .cross');assert.equal(p.state().bonds.worldDay,-1);
});
