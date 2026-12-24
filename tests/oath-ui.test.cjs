'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const source=name=>fs.readFileSync(path.join(base,name+'.js'),'utf8');

function hero(star,offset=0){
  const s=role(80);
  const day=Array.from({length:7},(_,i)=>20003+offset+i).find(d=>B.huntId(d)===star);
  s.clock=day===undefined?s.clock+3600000:day*B.day;
  for(const i of [0,1,2,3]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:300,chapter:3});B.join(s,i);
  }
  B.tick(s,0);return s;
}

// Feed actual recorded action snapshots to the HUD one contact at a time.
// As in the game, the underlying turn has already committed before playback.
function replay(kind,id,legacy=false){
  const s=hero(kind===4?id:undefined);
  assert.ok(B.begin(G,s,kind,id));
  const m=s.bonds.raid;
  if(legacy)delete m.legend.half;
  // Start close to the threshold so the same test covers both openings.
  m.hp=Math.floor(m.max/2)+1;m.team[0].dealt=m.teamDamage=m.max-m.hp;
  const {document}=parseHTML('<html><body><div class="bondSheet" id="sheet"></div></body></html>');
  const get=q=>document.querySelector(q);
  const window={};
  let now=0,show,dialog;
  const ctx=vm.createContext({document,window,performance:{now:()=>now}});
  for(const name of ['alliance','friends'])vm.runInContext(source(name),ctx);
  const mode=window.YunSpectate,pace=mode.create();
  window.YunAlliance=(_stage,_m,_sex,_bench,_read,present)=>{
    show=present;return Object.assign(()=>{},{advance(){},clock:()=>now});
  };
  const app=window.YunFriends.create({G,read:()=>s,n:String,safe:String,close(){},markSection(){},
    popup(_name,text){dialog=parseHTML(text).document.querySelector('.yUI').textContent},
    btn:(key,label,cl)=>'<button class="'+cl+'" data-a="'+key+'">'+label+'</button>'});
  app.handle('page',7);
  function round(check=()=>{}){
    let e;
    assert.ok(B.turn(G,s,false,event=>{e=event}));
    for(const [i,step] of e.steps.entries()){
      const length=mode.duration(step,kind,pace);
      const a={...step,last:i===e.steps.length-1,finished:e.finished&&i===e.steps.length-1};
      for(const view of [step.before,step.view]){
        a.state=view;show(a,view);
        check(a,view,length);
        now+=length/2;
      }
    }
    show();
  }
  return {m,get,round,details(){app.handle('details');return dialog}};
}

for(const offset of [0,7])test('战前折叠半血绝招和选人规则，保留七宿两周预告 · '+(offset?'变招周':'常规周'),()=>{
  const s=hero(0,offset),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('page',4);p.click('worldList');p.click('pickWorld',6);
  assert.ok(p.document.querySelector('.yWorldScroll details.bossIntro').textContent.includes(B.halfGuide(0,6)));
  for(const action of ['rehearse','prep']){
    p.click(action,6);
    const intro=p.document.querySelector('#popup details.bossIntro');
    assert.ok(!intro.hasAttribute('open'));
    assert.ok(intro.textContent.includes(B.halfGuide(0,6)));
    assert.ok(intro.querySelector('.yMoveBook'));
    assert.ok(!intro.querySelector('button,.yLootTable,.yBossPlan'));
    intro.setAttribute('open','');
    p.click('close');
  }
  p.click('#sheet .partyBack');p.click('#sheet .yPartyCards [data-a=y-starHunt]');
  const today=B.huntInfo(s).day,monday=today-(today+3)%7;
  for(let day=monday;day<monday+7;day++){
    const id=B.huntId(day);p.click('starView',id);
    assert.ok(p.document.querySelector('.yStarSky details.bossIntro').textContent.includes(B.halfGuide(4,id,day)));
  }
});


for(const [kind,id] of [[0,6],[4,2]]){
  test((kind===4?'七宿':'世界首领')+'独立展示半血绝招，命中前不提前泄露伤害，命中后回到原定行动',()=>{
    const {m,get,round,details}=replay(kind,id);
    const panel=get('.yBurst'),rule=B.halfMove(kind,id);
    assert.ok(!get('.yHalf').hidden&&panel.hidden);
    assert.doesNotMatch(get('#yFightInfo').textContent,/快进|速攻|遁走|破阵/);
    assert.ok(details().includes(B.halfGuide(kind,id)));
    let shots=0;
    round((a,v,ms)=>{
      const active=a.kind==='burst';
      assert.equal(panel.hidden,!active);
      if(!active)return;
      assert.ok(ms>=1200);assert.ok(get('.yOrder').hidden);
      assert.ok(panel.textContent.includes(rule.name));
      assert.match(get('.yRaidTicker').textContent,/半血绝招/);
      if(v===a.before){
        shots++;assert.match(panel.textContent,/立即出招.*目标/s);assert.doesNotMatch(panel.textContent,/−/);
      }else{
        assert.match(panel.textContent,/已施放.*(气血 −|格挡)/s);
        assert.match(get('.yRaidTicker').textContent,/承伤最高|全员未损血/);
      }
    });
    assert.equal(shots,1);assert.ok(get('.yHalf').hidden&&panel.hidden);
    assert.equal(m.legend.half,1);
    assert.ok(details().includes('第 1 轮已施放'));
    if(!kind)assert.equal(get('#yTell').hidden,false);
    round(a=>assert.notEqual(a.kind,'burst'));
    if(kind)assert.equal(get('#yTell').hidden,false);
    m.team[1].atk=m.max*3;
    for(let i=0;i<3&&!m.status;i++)round();
    assert.equal(m.status,1);assert.ok(get('.yBurstReport').textContent.includes(rule.name));
    assert.ok(details().includes('第 1 轮已施放'));
    assert.doesNotMatch(get('.yControls').textContent,/破阵|遁走/);
  });
}
test('旧局没有半血线、额外招式或过期提示',()=>{
  const {get,round,details}=replay(0,6,true);
  assert.ok(get('.yHalf').hidden);
  round(a=>assert.notEqual(a.kind,'burst'));
  assert.doesNotMatch(details(),/半血绝招|破阵|遁走/);
});
