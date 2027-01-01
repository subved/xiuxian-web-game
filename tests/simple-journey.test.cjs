'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const fixture=s=>({[key]:JSON.stringify(s)});
const find=(p,q)=>p.document.querySelector(q);
const list=(p,q)=>Array.from(p.document.querySelectorAll(q));
const use=(p,a,id,where='#sheet')=>p.click(where+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const main=p=>list(p,'#sheet .hubTop strong,#sheet .hubMain strong').map(el=>el.textContent);
test('万象 · 首通前后与旧展开偏好均不影响全部入口，浏览不改档',()=>{
  for(const cleared of [false,true]){
    for(const old of [undefined,'0','1']){
      const s=role(cleared?36:0);s.clears[0]=Number(cleared);
      const storage=fixture(s),pref=key+'.moreWays';
      if(old!==undefined)storage[pref]=old;
      const p=ui(storage),before=storage[key];p.click('#nav-journey');
      assert.deepEqual(main(p),['仙缘','好友','宗门','功法','洞府经营','丹房','灵宠','法宝','炼器坊','通天塔']);
      assert.ok(!find(p,'#sheet [data-a=x-more],#moreWays'));
      assert.equal(list(p,'#sheet .content button').length,14);
      for(const selector of ['[data-a=wild]','.marketEntry','.stoneDoor','.atlasEntry']){
        assert.equal(list(p,'#sheet '+selector).length,1);
      }
      assert.ok(list(p,'#sheet .content button').every(el=>!el.closest('[hidden],details')));
      assert.equal(storage[key],before);assert.equal(storage[pref],old);
    }
  }
});

test('仙缘录 · 好感决定主图、常用道友、筛选和前尘往事，同分沿用图鉴顺序',()=>{
  const s=role(80),B=G.Bonds;
  for(const [id,points] of [[12,720],[4,600],[19,660],[0,600],[7,990],[3,20],[1,80]]){
    assert.ok(B.meet(s,id));s.bonds.people[id].points=points;
  }
  assert.ok(G.Atlas.handle(s,'join',1));
  const p=ui(fixture(s)),ids=q=>list(p,q).map(el=>Number(el.dataset.id));
  const expected=[7,12,19,0,4,1,3],hero=()=>Number(find(p,'.yHero').dataset.id);
  p.click('#nav-bonds');
  assert.equal(hero(),7);
  assert.deepEqual(ids('.yFamiliar'),expected.slice(1,5));
  assert.deepEqual(ids('.yDirectory .yPerson').slice(0,7),expected);
  assert.equal(p.state().bonds.chosen,1);assert.equal(G.Atlas.follow(p.state()),1);
  p.click('archiveList');
  assert.deepEqual(ids('#popup [data-a=y-archive]'),expected);
  p.click('#popup .cross');
  p.click('filter',1);assert.deepEqual(ids('.yDirectory .yPerson'),expected);
  p.click('filter',2);assert.equal(hero(),7);
  assert.deepEqual(ids('.yDirectory .yPerson').slice(0,5),[7,0,4,1,3]);
  p.click('filter',3);assert.equal(hero(),12);
  assert.deepEqual(ids('.yDirectory .yPerson').slice(0,2),[12,19]);
  p.click('filter',0);p.click('profile',19);p.click('page',0);
  assert.equal(p.state().bonds.chosen,19);assert.equal(hero(),7);
  assert.deepEqual(p.state().bonds.people,s.bonds.people);
});

test('仙缘录 · 新角色推荐可结识的道友，未解锁人物排在可结识者之后',()=>{
  const s=role(0),p=ui(fixture(s));p.click('#nav-bonds');
  assert.ok(G.Bonds.canMeet(s,Number(find(p,'.yHero').dataset.id)));
  assert.equal(list(p,'.yFamiliar').length,0);
  const cards=list(p,'.yDirectory .yPerson'),index=cards.findIndex(el=>el.classList.contains('locked'));
  assert.ok(index>0&&cards.slice(index).every(el=>el.classList.contains('locked')));
});

test('新角色前八项主线可直达目标，拜师、学习、首通、穿戴、建造、炼丹、孵化逐一领奖',()=>{
  const s=role(0);s.auto=true;
  let p=ui(fixture(s));
  const task=(a,id)=>use(p,a,id,'#questFocus');
  const claim=i=>{
    p.click('#nav-home');p.click('#task');task('claim');
    assert.equal(p.state().quest,i);
  };
  p.click('#task');task('go','home');p.click('#meditate');claim(1);
  task('sect');use(p,'school',0);use(p,'join',0,'#popup');claim(2);
  task('spells');const id=G.schoolArts[0][0].id;
  const free=find(p,'#sheet [data-a=learn][data-id="'+id+'"]');
  assert.ok(free&&!free.closest('details'));
  use(p,'learn',id);assert.deepEqual(p.state().active,[id]);claim(3);
  task('zone',0);use(p,'start',0,'#popup');
  const after=p.state();G.advance(after,after.clock+720000,()=>.18,{offline:true});
  assert.ok(after.clears[0]&&after.paths.eggs[0]);
  p=ui(fixture(after));if(find(p,'#popup').open)use(p,'close',null,'#popup');
  claim(4);task('bag');use(p,'best');claim(5);
  task('x-go',1);use(p,'x-build',0);claim(6);
  task('go','pills');use(p,'craft',0);claim(7);
  task('x-go',2);use(p,'x-hatch',0);claim(8);
  const end=p.state();
  assert.ok(end.paths.pets[0]&&end.equip.some(Boolean)&&end.crafted&&end.paths.build[0]);
});

test('入口 · 丹房直达灵田和丹炉，已满级建筑仍可查看，闲宠巡查返回灵宠',()=>{
  const s=role(36);s.clears[0]=1;s.paths.build[0]=s.paths.build[3]=10;
  s.paths.eggs[0]=1;G.X.act(s,'hatch',0,()=>.5);
  const p=ui(fixture(s));
  p.click('#nav-journey');use(p,'pills');p.click('#sheet .danField');
  assert.equal(find(p,'#sheet [data-a=x-build]').dataset.id,'0');
  p.click('#nav-journey');use(p,'pills');use(p,'pillTab',1);p.click('#sheet .danMaster [data-a=x-go]');
  assert.equal(find(p,'#sheet [data-a=x-build]').dataset.id,'3');
  p.click('#nav-journey');use(p,'x-go',2);
  assert.ok(find(p,'.petAdvanced:not([open]) [data-a=y-patrol]'));
  use(p,'y-patrol');assert.match(find(p,'#sheet').textContent,/闲宠探路/);
  use(p,'x-returnPet');assert.equal(find(p,'.petPick.picked').dataset.id,'0');
  assert.deepEqual(p.state().paths.build,s.paths.build);
});

test('仙缘 · 有熟人时不推荐陌生人，传记只差一章时直接去读，未代玩家阅读',()=>{
  const s=role(38),B=G.Bonds;
  for(const i of [4,7,1]){B.meet(s,i);Object.assign(s.bonds.people[i],{points:i===7?200:40,chapter:i===7?2:1})}
  const p=ui(fixture(s));p.click('#nav-journey');use(p,'bonds');
  assert.ok(s.bonds.people[find(p,'#sheet .yHero').dataset.id]);
  assert.ok(find(p,'.yDirectory:not([open]) .yGrid'));
  assert.equal(list(p,'.yDirectory .yPerson').length,B.roster.length);
  p.click('#nav-party');p.click('page',3);p.click('choose');
  const top=find(p,'#popup [data-a=y-visitInvite]');
  assert.equal(top.dataset.id,'7');assert.match(top.textContent,/第三章/);
  p.click('visitInvite',7);assert.equal(p.state().bonds.people[7].chapter,2);
  assert.equal(p.state().bonds.party.length,0);
});
