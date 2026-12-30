'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../world.js'),B=G.Bonds;
const s=G.fresh(1111,()=>.37);
// V4.2 paired fixture 2483. Freeze the initial kit rather than using a
// current account, so a later change to gear rolls won't rewrite this test.
function crossing(){
  function unit(id,max,atk,def,arts){
    return {id,hp:max,max,atk,def,role:0,plan:0,skill:id===-1?1:5,arts,
      dealt:0,taken:0,healed:0,control:0,guard:0,revived:false,frozen:0};
  }
  return {
    team:[unit(-1,839,141,45,{choice:0,favor:0,cd:[0,0],counts:[0,0,0]}),
      unit(0,560,101,19,{choice:2,favor:800,cd:[2,0],counts:[0,0]})],
    magic:{balance:128,stats:{atk:141,def:45,hp:839,crit:15,critDmg:186},active:[6,7],sect:2,
      factors:[1510,1510,1510,1590,1590,1590,3100,3100,1640,1540,1540,1540,1440,1440,1440,1510,1510,1590,1590,1640,1640,1540,1540,1440,1440],
      seed:817316617,kit:{balance:128,companion:0,pet:.16125408,grown:false,style:4,mastered:false,
        origin:-1,passive:{summon:.2,pet:.18},artifact:1,art:{form:0,heal:.015,craft:9,period:4,shelter:0},soul:false,gold:false},
      stones:22,relics:[false,false,false,false],partner:false,relicBonus:0,cd:Array(25).fill(0)},
    base:{hp:925,atk:65,def:13},pair:-1
  };
}
const run=(o={})=>B.duoRun(G,s,{z:1,id:0,main:6,seed:2483,snapshot:crossing(),...o});
const logs=r=>r.frames.flatMap(f=>f.log);
const at=(r,node,turn=0)=>r.frames.find(f=>f.node===node&&f.turn===turn);
test('寒月洞 2483 · 逆风预警放弃指定牌，留招打碎第二面镜盾',()=>{
  const snapshot=crossing(),r=run({snapshot});
  assert.deepEqual(snapshot,crossing());
  assert.equal(r.haz,1);
  assert.equal(r.risk,true);
  assert.deepEqual([...new Set(r.frames.map(f=>f.node))],[1,2,3,4,5,6,7,8,9,10]);
  assert.deepEqual(at(r,5,5).hp,[588,322]);
  assert.equal(at(r,5,5).tickets,3);
  assert.match(at(r,6).log.join(' '),/绳.*放弃指定机缘.*灵兽共鸣/);
  assert.equal(at(r,6).tickets,1);
  assert.equal(at(r,6).rope,15);
  assert.deepEqual(at(r,7,2).hp,[515,266]);
  assert.deepEqual(at(r,9).cards,[27,12,25]);
  assert.deepEqual(at(r,10,4).casts,[false,false]);
  assert.deepEqual([2,4,5].map(t=>at(r,10,t).shield),[740,1110,0]);
  assert.equal(r.win,true);assert.equal(r.turn,9);
  assert.deepEqual(at(r,10,9).hp,[568,350]);
});
test('寒月洞 2483 · 来信只取正式行卷，只改渡口从第六站复盘，不改写战果',()=>{
  const {key,role,ui}=require('./game-ui.cjs'),D=G.Voyage;
  const state=role(80);G.join(state,0);state.clears.fill(1);
  B.meet(state,0);Object.assign(state.bonds.people[0],{points:800,chapter:3,gear:7});
  const setup={id:0,z:1,main:6};
  const wrapped={...G,Bonds:{...B,duoSnapshot:crossing,duoRun:(g,x,o)=>B.duoRun(g,x,{...o,seed:2483})}};
  const open=()=>{
    const p=ui({[key]:JSON.stringify(state)});
    p.click('#nav-party');p.click('duo');p.click('duo-tab',1);p.click('duo-training-tab',2);
    return p;
  };
  D.depart(wrapped,state,setup,true);
  assert.doesNotMatch(open().document.getElementById('sheet').textContent,/渡口旧事/);
  const r=D.depart(wrapped,state,{...setup,skipSupplyInReplay:true}).entry;
  assert.equal(r.win,true);assert.equal(B.duoCards[r.forgone].name,'灵兽共鸣');
  r.o.seed=2483;
  const alt=D.compare(G,state,r,'shop');
  assert.equal(alt.entry.stop,7);assert.equal(alt.entry.why,'道友倒下');
  assert.deepEqual(at(alt,7,1).hp,[459,266]);assert.equal(at(alt,6).rope,25);
  const p=open();
  assert.match(p.document.getElementById('sheet').textContent,/渡口旧事.*灵兽共鸣/s);
  p.click('duo-report',1);p.click('duo-compare',4);
  assert.match(p.document.querySelector('.duoTracker').textContent,/第 6 站/);
  p.click('duo-skip');
  assert.equal(D.book(p.state()).serial,1);
  assert.ok(D.book(p.state()).recent[0].win);
});
test('追旗、失票与护送补给按站点结算。轻舟不支出船票',()=>{
  const r=run({seed:2,main:7});
  assert.ok(at(r,3,1).chase);
  assert.match(at(r,5,1).log.join(' '),/追兵箭/);
  const c=run({seed:10,main:3});
  assert.ok(Math.min(...at(c,8).hp.map((x,i)=>x/at(c,8).max[i]))>.2);
  assert.match(at(c,9).log.join(' '),/险渡余票/);
  assert.equal(at(c,8).tickets-at(c,9).tickets,1);
  const light=run({seed:10,main:3,light:true});
  assert.ok(light.frames.every((f,i)=>!i||f.tickets>=light.frames[i-1].tickets));
});
test('焰毒三轮追击只触发一次，青丘协战跨战保留且改由道友追击',()=>{
  const flame=run({z:2,main:4,seed:1});
  assert.equal(logs(flame).filter(l=>l.startsWith('地火引燃')).length,1);
  assert.match(at(flame,10,3).log.join(' '),/地火引燃/);
  const pet=run({z:8,main:6,seed:1});
  assert.match(at(pet,7,1).log.join(' '),/断索前架盾.*断索 ·/);
  assert.match(at(pet,10,4).log.join(' '),/青丘护渡 · 沈清霜追击.*各回10%/);
  const snapshot=crossing();Object.assign(snapshot.magic.kit,{companion:-1,pet:0});
  const plain=run({snapshot,rank:5,branch:6,force:true});
  assert.ok(plain.frames.every(f=>!f.options.some(n=>n>=25&&n<=28)&&!f.cards.includes(39)));
});
test('八种神兵分支的开场保底与替换，觉醒不增加第四张机缘',()=>{
  assert.equal(B.duoCards.length,41);
  for(let main=0;main<8;main++){
    const r=run({main,path:'safe',rank:5,branch:main,force:true});
    assert.ok(at(r,2).options.some(n=>(n-1>>2)===main));
    assert.ok(at(r,9).cards.includes(33+main));
    assert.ok(r.frames.every(f=>f.cards.length<=3&&new Set(f.cards).size===f.cards.length));
  }
  const mixed=run({main:0,rank:4,branch:2});
  assert.deepEqual(at(mixed,2).options,[3,10,8]);
});
test('回护可保护非掠阵同伴，整趟只付一次主角气血',()=>{
  const snapshot=crossing(),id=20;
  snapshot.team[0].def=1000;snapshot.base.hp=1700;
  Object.assign(snapshot.team[1],{id,hp:85,max:85,role:B.roster[id].role,def:1});
  const r=run({z:4,id,main:3,path:'safe',seed:1,snapshot});
  assert.equal(logs(r).filter(v=>v.startsWith('回护')).length,1);
  assert.match(logs(r).join(' '),/回护 · 主角付出 168，为许青筠挡下/);
  assert.ok(!logs(r).some(v=>v.startsWith('掠阵')));
});
test('隐首与三战护送各有固定面板和回合上限，不抽取机缘或改变存档',()=>{
  const profile=G.fresh(1111,()=>.37);
  G.chooseRole(profile,'male','南风');
  profile.lv=80;profile.clears.fill(1);
  assert.ok(B.meet(profile,20));
  Object.assign(profile.bonds.people[20],{lv:80,points:800,chapter:3,gear:10,skill:5});
  const before=JSON.stringify(profile);
  for(const mode of ['solo','hidden','escort']){
    const o={mode,seed:9,z:0,id:mode==='solo'?-1:20,route:0};
    const r=B.duoRun(G,profile,o);
    assert.ok(r.win);
    assert.deepEqual([...new Set(r.frames.map(f=>f.node))],mode==='escort'?[1,2,3]:[1]);
    const base=G.monster(0,G.zones[0].mobs.length-1,0);
    assert.equal(r.frames[0].total,Math.round(base.hp*(mode==='solo'?1:mode==='hidden'?2:.4)));
    assert.ok(r.frames.every(f=>!f.cards.length&&!f.tickets&&f.turn<=(mode==='escort'?8:15)));
  }
  assert.equal(JSON.stringify(profile),before);
});
test('旧行卷传入的十件秘宝及开篓约定均不再改变战斗或触发日志',()=>{
  const nodes=[10,5,10,10,3,10,10,10,5,5];
  for(const [id,node] of nodes.entries()){
    const o={z:id===7||id===0?2:1,main:id===2?4:6,seed:1};
    assert.deepEqual(run({...o,relics:[{id,node,slot:1}],promises:[2]}),run(o));
  }
  for(const mode of ['hidden','escort']){
    assert.deepEqual(run({mode,relics:[{id:4,node:1,slot:0}],promises:[2,0]}),run({mode,promises:[0]}));
  }
});
test('旧密函、岔路和拓印不干预开场机缘、夜宿、地形及战斗结果',()=>{
  const o={main:0,rank:4,branch:2};
  assert.deepEqual(run({...o,imprint:27}),run(o));
  const rest=run({seed:1});
  assert.match(at(rest,8).log.join(' '),/休整 · 二人各回复20%气血/);
  for(let letter=1;letter<=5;letter++){
    assert.deepEqual(run({seed:1,letter,fork:1}),rest);
  }
  assert.equal(B.duoPreview,undefined);
  assert.equal(B.duoHazard,undefined);
});
test('早期战斗按候选 D 固定，闯险滩和进商店不随队伍血量缩放',()=>{
  const a=run(),snapshot=crossing();
  snapshot.team.forEach(v=>{v.hp*=3;v.max*=3});
  const b=run({snapshot,path:'risk'});
  for(const [node,total] of [[1,1480],[3,2960],[5,3700],[7,3330],[10,7400]]){
    assert.equal(at(a,node,1).total,total);
    assert.equal(at(b,node,1).total,total);
  }
  assert.equal(at(run({path:'safe'}),3,1).total,1850);
});
