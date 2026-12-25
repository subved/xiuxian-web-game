'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const B=G.Bonds;
const popup=p=>p.document.querySelector('#popup');
const sheet=p=>p.document.querySelector('#sheet');
const options=p=>[...popup(p).querySelectorAll('[data-a=y-setArt]')];
function ready(points,chapter=3){
  const s=role(80);
  s.clears.fill(1);
  for(const r of B.roster){
    assert.ok(B.meet(s,r.id));
    Object.assign(s.bonds.people[r.id],{points,chapter});
  }
  return s;
}
function album(s){
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bonds');
  return p;
}
function profile(p,id){
  p.click('profile',id);p.click('tab',2);p.click('arts',id);
}
test('道友档案展示 21 人专属、被动、满好感强化和三个传承选项，选择只改该道友',()=>{
  const s=ready(1000),p=album(s);
  for(const r of B.roster){
    const id=r.id,info=B.companionInfo(G,id,0);
    profile(p,id);
    const text=popup(p).textContent;
    for(const part of [r.sect,r.skill,info.passive,info.passiveText,info.signatureText,info.mastery]){
      assert.ok(part&&text.includes(part),r.name+' · '+part);
    }
    assert.doesNotMatch(text,/undefined|NaN/);
    assert.equal(options(p).length,3);
    options(p).forEach((button,k)=>{
      const art=B.companionInfo(G,id,k);
      assert.ok(button.textContent.includes(art.name));
      assert.ok(button.textContent.includes(art.text));
      assert.ok(button.textContent.includes('冷却 '+art.cd+' 轮'));
    });
    p.click('setArt',id*3+2);
    assert.equal(options(p)[2].getAttribute('aria-pressed'),'true');
    p.click('close');
    assert.ok(sheet(p).textContent.includes(B.companionInfo(G,id,2).name));
    p.click('page',0);
  }
  const loaded=G.restore(JSON.stringify(p.state()));
  assert.ok(loaded.bonds.people.every(c=>c.choice===2));
  assert.equal(loaded.bonds.shards,s.bonds.shards);
  assert.deepEqual(loaded.active,s.active);
});
test('传承、被动与强化按各自好感开启，未读完第三章可预选但不能入队',()=>{
  const s=ready(199,2);
  const steps=[199,200,399,400,599,600,799,800,999,1000];
  steps.forEach((points,i)=>s.bonds.people[i].points=points);
  const p=album(s);
  steps.forEach((points,i)=>{
    profile(p,i);
    const list=options(p),traits=popup(p).querySelectorAll('.yArtTrait');
    assert.match(popup(p).textContent,/读完传记第三章/);
    assert.ok(sheet(p).querySelector('[data-a=y-join]').disabled);
    assert.equal(list[0].getAttribute('aria-pressed'),String(points>=200));
    assert.equal(list[1].disabled,points<400);
    assert.equal(list[2].disabled,points<800);
    assert.equal(traits[1].textContent.includes('已生效'),points>=600);
    assert.equal(traits[2].textContent.includes('已生效'),points>=1000);
    if(points===400){p.click('setArt',i*3+1);assert.equal(p.state().bonds.people[i].choice,1)}
    p.click('close');p.click('page',0);
  });
  assert.deepEqual(p.state().bonds.party,[]);
});
test('仙盟与培养共用传承，切换不影响已开始的首领战、战术和残页升级',()=>{
  const s=ready(800),id=20;
  s.bonds.shards=3;
  assert.ok(B.join(s,id));assert.ok(B.begin(G,s,0,8,0,true));
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-party');p.click('page',3);
  p.click('arts',id);p.click('setArt',id*3+1);
  const skill=B.companionInfo(G,id,1);
  p.click('upgrade',id);
  assert.ok(popup(p).textContent.includes(skill.name));
  assert.match(popup(p).textContent,/护卫时自身基础伤害按 90%.*防御 70% 的护盾/);
  p.click('strat',id*10+5);p.click('spend',id);p.click('arts',id);
  assert.equal(options(p)[1].getAttribute('aria-pressed'),'true');
  const b=p.state().bonds;
  assert.equal(b.people[id].choice,1);assert.equal(b.strategy[id],5);
  assert.equal(b.shards,0);assert.equal(b.people[id].skill,2);
  assert.deepEqual(b.raid,s.bonds.raid);
  assert.equal(b.raid.team[1].arts.choice,0);
});
test('好感下降时标记本场可用的传承，可以取消原来的偏好',()=>{
  const s=ready(760);
  s.bonds.people[0].choice=2;
  const p=album(s);profile(p,0);
  assert.match(popup(p).textContent,/自动换回/);
  assert.equal(options(p)[0].getAttribute('aria-pressed'),'true');
  assert.ok(options(p)[2].disabled);
  p.click('setArt',0);
  assert.doesNotMatch(popup(p).textContent,/自动换回/);
  assert.equal(p.state().bonds.people[0].choice,0);
});
