'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G}=require('./game-ui.cjs'),B=G.Bonds;

// No combat RNG or character progress is needed to check a single effect.
function sample(id){
  const low={hp:300,max:1000,guard:0,revived:true};
  const u={id,hp:id===16?800:300,max:1000,atk:200,guard:50,arts:{}};
  const m={magic:{balance:128},team:[low,u,{hp:0}],turn:3,hp:id===14?500:800,max:1000,shield:10,
    poison:1,burn:1,combo:true,weaken:1};
  const act=(kind,points=200,choice=0)=>B.companionEffect(G,m,u,low,kind,choice,points);
  return {m,u,low,act};
}
test('21 名道友分别在 600 好感触发自身被动，在 1000 好感仅增强专属技',()=>{
  const passives=new Set();
  for(const {id,name} of B.roster){
    const {act}=sample(id),info=B.companionInfo(G,id);
    passives.add(info.passive);
    for(const text of [info.signatureText,info.passive,info.passiveText,info.mastery])
      assert.ok(text&&!text.includes('undefined'),name);
    const kind=id===7?2:id===19?0:1;
    assert.notDeepEqual(act(kind,600),act(kind,599),name);
    for(const k of [0,1,2]){
      const at=points=>sample(id).act(k,points);
      assert.deepEqual(at(600),at(999),name);
      if(k===1)assert.notDeepEqual(at(1000),at(999),name);
      else assert.deepEqual(at(1000),at(999),name);
    }
  }
  assert.equal(passives.size,B.roster.length);
});

test('传承保留原术法的开场、斩杀、救援、灼烧、反震、护体和封招属性',()=>{
  for(const {id,name} of B.roster)for(let choice=0;choice<3;choice++){
    const info=B.companionInfo(G,id,choice),sp=G.spells[info.spell];
    const label=name+' · '+info.name;
    for(const hot of [false,true])for(const healthy of [false,true]){
      const {act,m,low,u}=sample(id);
      m.hp=healthy?800:500;low.hp=healthy?500:300;m.burn=hot?1:0;
      const e=act(2,500,choice);
      const boost=healthy?sp.opening:sp.execute;
      const asPercent=x=>Math.round(x*75+1e-8)/100;
      const asHalf=x=>Math.round(x*150+1e-8)/200;
      const damage=1+asPercent(sp.mul)*(1+(boost||0))*(1+(hot&&sp.kindle||0));
      const healing=u.max*asHalf(sp.heal+(!healthy&&sp.rescue||0)+(hot&&sp.leech||0));
      assert.ok(Math.abs(e.mul-damage)<1e-8,label);
      assert.ok(Math.abs(e.heal-healing)<1e-8,label);
      assert.equal(e.protect,asHalf(sp.guard||0),label);
      assert.equal(e.reflect,asPercent(sp.reflect||0),label);
      assert.equal(e.stun,!!sp.stun,label);
      assert.equal(e.burn,0,label);
      if(sp.burn){
        const burn=Math.round(u.atk*asPercent(sp.burn));
        assert.deepEqual(u.arts.ember,{damage:burn,turns:2},label);
        assert.equal(act(0).burn,burn,label);
        assert.equal(act(1).burn,burn,label);
        assert.equal(act(0).burn,0,label);
      }
      assert.equal(u.arts.ember,undefined,label);
    }
  }
});

test('火系传承可利用主角与同队道友的灼烧，不消耗他人的剩余轮次',()=>{
  const {m,act}=sample(8);m.burn=0;
  const base=act(2).mul;
  const ember={damage:30,turns:1};
  m.magic.ember=ember;
  const hot=act(2).mul;
  assert.ok(hot>base);
  delete m.magic.ember;m.team[0].arts={ember};
  assert.equal(act(2).mul,hot);
  assert.deepEqual(ember,{damage:30,turns:1});
});
test('传承说明与实际结算共用整点伤害、半点回复，旧战继续采用未取整的原系数',()=>{
  for(const {id} of B.roster)for(let k=0;k<3;k++){
    const {text}=B.companionInfo(G,id,k);
    for(const v of text.matchAll(/([\d.]+)%/g))assert.equal(Number(v[1])*2%1,0,text);
  }
  const {m,act}=sample(20);
  assert.match(B.companionInfo(G,20).text,/71%.*5\.5%/);
  assert.equal(act(2).mul,1.71);
  assert.equal(act(2).heal,55);
  delete m.magic.balance;
  assert.equal(act(2).mul,1+.95*.75);
  assert.equal(act(2).heal,1000*.75*.072);
  const blade=sample(0);blade.m.hp=400;
  assert.equal(blade.act(2).mul,2.8);
  delete blade.m.magic.balance;
  assert.equal(blade.act(2).mul,1+2.42*.75);
});

test('道友被动、专属与逆鳞按开战版本结算，说明使用新战数值，雪照锋芒仍为 12%',()=>{
  for(const balance of [undefined,117,121,128]){
    const local=id=>{
      const x=sample(id);x.m.magic.balance=balance;
      return x;
    };
    const current=balance===128;
    for(const [id,prev,now] of [[0,12,12],[6,18,20],[9,24,25],[12,8,10],[14,13,15],[16,9,10]]){
      const {act}=local(id);
      assert.equal(act(0,599).mul,1);
      assert.equal(act(0,600).mul,1+(current?now:prev)/100);
      assert.ok(B.companionInfo(G,id).passiveText.includes('直伤提高 '+now+'%'));
    }
    for(const [id,prev,now] of [[1,16,15],[3,18,20],[6,16,15],[9,17,15],[10,18,20],
      [11,12,10],[14,22,20],[16,14,15],[19,12,10]]){
      const {act}=local(id);
      assert.equal(act(1,1000).mul,act(1,999).mul*(1+(current?now:prev)/100));
      assert.ok(B.companionInfo(G,id).mastery.includes('直伤提高 '+now+'%'));
    }
    const dragon=local(18);
    assert.equal(dragon.act(0,600).reflect,current?.20:.22);
    dragon.u.hp=500;assert.equal(dragon.act(0,600).reflect,0);
    assert.match(B.companionInfo(G,18).passiveText,/反震所受伤害的 20%/);
    const fire=local(8);
    fire.act(2,200,1);
    assert.equal(fire.u.arts.ember.damage,balance===undefined?69:current?68:70);
  }
});
