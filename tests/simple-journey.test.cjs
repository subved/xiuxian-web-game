'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const fixture=s=>({[key]:JSON.stringify(s)});
const find=(p,q)=>p.document.querySelector(q);
const list=(p,q)=>Array.from(p.document.querySelectorAll(q));
const use=(p,a,id,where='#sheet')=>p.click(where+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const main=p=>list(p,'#sheet .hubTop strong,#sheet .hubMain strong').map(el=>el.textContent);
const essentials=['仙缘','宗门','功法'];

test('万象 · 只记本机展开偏好，不改玩家存档，首通后移动三项且无重复入口',()=>{
  const s=role(0),storage=fixture(s),p=ui(storage);
  p.click('#nav-journey');
  const before=storage[key];
  assert.deepEqual(main(p),essentials);
  assert.ok(find(p,'#moreWays').hidden);
  assert.equal(find(p,'.hubMore').getAttribute('aria-expanded'),'false');
  assert.ok(find(p,'#moreWays [data-a=wild]'));
  use(p,'x-more');
  assert.ok(!find(p,'#moreWays').hidden);
  assert.equal(find(p,'.hubMore').getAttribute('aria-expanded'),'true');
  assert.equal(storage[key],before);
  const next=p.state();next.clears[0]=1;
  storage[key]=JSON.stringify(next);
  const q=ui(storage);q.click('#nav-journey');
  assert.deepEqual(main(q),[...essentials,'洞府经营','丹房','灵宠']);
  assert.ok(!find(q,'#moreWays').hidden);
  for(const action of ['[data-a=pills]','[data-a=x-go][data-id="1"]','[data-a=x-go][data-id="2"]','[data-a=wild]']){
    assert.equal(list(q,'#sheet '+action).length,1);
    if(action!=='[data-a=wild]')assert.ok(!find(q,'#moreWays '+action));
  }
  const remote=ui(fixture(next));remote.click('#nav-journey');
  assert.ok(find(remote,'#moreWays').hidden);
  use(q,'x-more');assert.ok(find(q,'#moreWays').hidden);
});

test('新角色前八项主线不经过更多玩法，拜师、学习、首通、穿戴、建造、炼丹、孵化逐一领奖',()=>{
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
