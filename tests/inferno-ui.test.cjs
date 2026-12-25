'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');

function player(){
  const s=role(80);
  s.clears.fill(1);s.paths.depths.fill(2);
  return s;
}

test('炼狱绝技仅在首领折叠说明和首领头像内出现，切换难度重新收起',()=>{
  const p=ui({[key]:JSON.stringify(player())});
  const popup=p.document.getElementById('popup');
  const select=tier=>p.click('#popup .tier'+tier);
  const intro=()=>popup.querySelector('details.bossIntro');
  p.click('#nav-zones');
  for(const {i,name} of G.zones){
    const [move,desc]=G.inferno[i];
    if(i===0||i===6)p.click('#sheet [data-a=chapter][data-id="'+Number(i===6)+'"]');
    p.click('#sheet [data-a=zone][data-id="'+i+'"]');
    for(const tier of [0,1,2]){
      select(tier);
      assert.ok(!popup.textContent.includes(move),name);
    }
    select(3);
    assert.ok(!intro().hasAttribute('open'),name);
    assert.ok(intro().textContent.includes(move)&&intro().textContent.includes(desc),name);
    assert.equal(popup.textContent.split(move).length,2,name);
    intro().setAttribute('open','');
    p.click('#popup .route .boss button');
    assert.ok(popup.textContent.includes(move)&&popup.textContent.includes(desc),name);
    p.click('#popup [data-a=mode]');
    assert.ok(!intro().hasAttribute('open'),name);
    p.click('#popup .route .elite button');
    assert.ok(!popup.textContent.includes(move),name);
    p.click('#popup [data-a=mode]');
    intro().setAttribute('open','');
    select(2);
    assert.ok(!intro().hasAttribute('open')&&!popup.textContent.includes(move),name);
    p.click('#popup .route .boss button');
    assert.ok(!popup.textContent.includes(move),name);
    p.click('#popup [data-a=close]');
  }
});

test('减弱动态仍有本回合的绝技提示，续战旧局不补发',()=>{
  for(const legacy of [false,true]){
    const s=player();s.lv=15;s.reduced=true;G.setSpeed(s,1);
    assert.equal(G.start(s,0,3),'');
    s.run.w=G.zones[0].mobs.length-1;s.run.enemy=G.foe(s.run).hp;
    if(legacy)delete s.run.inferno;
    const p=ui({[key]:JSON.stringify(s)});
    p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
    const cue=()=>p.document.getElementById('fightEffect').textContent.includes(G.inferno[0][0]);
    assert.equal(cue(),false);
    p.step(G.turnMs);
    assert.equal(cue(),!legacy);
    p.step(G.turnMs);
    assert.equal(cue(),false);
  }
});
