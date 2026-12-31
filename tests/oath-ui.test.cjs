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
function replay(kind,id,legacy=false,prepare=()=>{}){
  const s=hero(kind===4?id:undefined);
  assert.ok(B.begin(G,s,kind,id));
  const m=s.bonds.raid;
  if(legacy){delete m.legend.half;delete m.legend.omens}
  // Start close to the threshold so the same test covers both openings.
  m.hp=Math.floor(m.max/2)+1;m.team[0].dealt=m.teamDamage=m.max-m.hp;
  prepare(m);
  const {document}=parseHTML('<html><body><div class="bondSheet" id="sheet"></div></body></html>');
  const get=q=>document.querySelector(q);
  const window={};
  let now=0,show,dialog;
  const ctx=vm.createContext({document,window,performance:{now:()=>now}});
  for(const name of ['motion','alliance','friends'])vm.runInContext(source(name),ctx);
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
    assert.ok(get('#yFightInfo').classList.contains('yRaidBreak'));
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
test('七宿共用固定提示栏，半血出招、命中、破招预警和结算始终保留原战场',()=>{
  for(const [id,star] of B.stars.entries()){
    const {m,get,round}=replay(4,id,false,m=>{
      for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:1000});
    });
    const field=get('.yRaidBreak .yWorldField'),stage=get('#allianceStage'),signals=get('.ySignals');
    assert.ok(field&&stage&&signals,star.name);
    function check(){
      assert.ok(get('.yRaidBreak .yWorldField')===field&&get('#allianceStage')===stage);
      assert.ok(stage.parentNode===field&&signals.parentNode===field);
      assert.ok(signals.contains(get('#yTell'))&&signals.contains(get('.yBurst')));
      assert.ok(get('#yOmen').hidden);
    }
    check();
    let seen=0;
    round(step=>{
      check();
      if(step.kind==='burst'){seen++;assert.ok(!get('.yBurst').hidden)}
    });
    assert.equal(seen,2,star.name);
    assert.ok(get('.yBurst').hidden);
    round();check();assert.ok(!get('#yTell').hidden);
    round();check();
    m.team[0].atk=m.max*5;
    for(let i=0;i<3&&!m.status;i++)round();
    check();assert.ok(m.status&&!get('.yControls').hidden);
  }
});
test('旧局没有半血线、额外招式或过期提示',()=>{
  const {get,round,details}=replay(0,6,true);
  assert.ok(!get('.yRaidBreak'));
  assert.ok(get('.yHalf').hidden);
  round(a=>assert.notEqual(a.kind,'burst'));
  assert.doesNotMatch(details(),/半血绝招|破阵|遁走/);
});

for(const old of [false,true])test((old?'旧战重击':'首领专属技能')+'不受当轮封招影响，只在命中后显示损血和实际效果',()=>{
  const {m,get,round}=replay(0,8,false,m=>{
    if(old)m.legend.omens.version=133;
    m.turn=5;m.hp=m.max=1e9;m.team[0].dealt=m.teamDamage=0;
    m.magic.active=[4];m.magic.cd[4]=0;m.magic.factors[4]=100;
    m.legend.omens.progress={heals:0,wards:0,casts:0,hits:0,basics:0,damage:0,stop:0,clear:0};
    for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:1,def:0,guard:0});
  });
  const cue=get('#yOmen'),panel=get('.yBurst'),ticker=get('.yRaidTicker');
  const signals=get('.yRaidBreak .yWorldField > .ySignals'),stage=get('.yWorldField > #allianceStage');
  assert.ok(signals&&stage);
  function checkField(){
    assert.ok(get('.ySignals')===signals&&get('#allianceStage')===stage);
    assert.ok(signals.parentNode===stage.parentNode&&signals.contains(get('.yMoment')));
    assert.ok(cue.parentNode===signals&&panel.parentNode===signals);
  }
  checkField();
  assert.match(cue.textContent,old?/未达标追加 20%/:/未达标 · 全队 20%/);
  assert.equal(cue.textContent.includes(B.specialText(8)),!old);
  const order=[];
  round((step,view)=>{
    if(step.kind==='boss'&&view===step.view){
      assert.ok(step.stopped);assert.match(ticker.textContent,/封招成功/);
      assert.doesNotMatch(cue.textContent,/追加损血/);
      order.push('封招');
    }
    if(step.kind!=='heavy')return;
    checkField();
    assert.ok(!panel.hidden&&cue.hidden&&get('.yOrder').hidden);
    assert.match(panel.textContent,old?/未破重击.*血月狼潮/s:/专属技能.*血月狼潮/s);
    assert.doesNotMatch(ticker.textContent,/被打断|封招成功|半血绝招/);
    if(view===step.before){
      assert.match(panel.textContent,old?/追加全队.*目标/s:/未破招.*全队受击/s);
      if(!old)assert.ok(panel.textContent.includes(B.specialText(8)));
      assert.doesNotMatch(panel.textContent,/−/);
    }else{
      assert.match(panel.textContent,/已施放.*气血 −/s);
      assert.match(ticker.textContent,old?/未破重击.*承伤最高/:/专属技能.*承伤最高/);
      if(!old)assert.ok(panel.textContent.includes(B.effectText(m,m.legend.omens.records[0])));
      order.push('追加');
    }
  });
  assert.deepEqual(order,['封招','追加']);
  checkField();
  assert.equal(cue.hidden,false);assert.ok(panel.hidden);
  assert.ok(cue.textContent.includes('全队追加损血 '+m.legend.omens.records[0].lost));
  if(!old)assert.ok(cue.textContent.includes(B.effectText(m,m.legend.omens.records[0])));
  round();checkField();
  assert.ok(cue.hidden&&panel.hidden);
  round();checkField();
  assert.equal(cue.hidden,old);
  if(!old)assert.match(cue.textContent,/第 11 轮.*血月狼潮.*全队 15%/);
});

test('第 8 轮杀招与半血冲突，先显示天威再预警顺延的半血',()=>{
  const {m,get,round,details}=replay(0,6,false,m=>{
    m.turn=7;m.moves.reached=m.moves.used=1;
    for(const u of m.team)u.hp=u.max=1e7;
  });
  assert.match(get('#yTell').textContent,/九霄劫雷/);
  round();
  assert.equal(m.legend.omens.halfDue,8);assert.ok(get('#yTell').hidden);
  assert.match(get('#surge').textContent,/天威将至/);
  assert.match(details(),/第 8 轮触发，顺延/);
  round();
  assert.equal(get('#yTell').hidden,false);
  assert.match(get('#yTell').textContent,/四象雷劫.*下轮开始时施放/);
  assert.ok(get('#yWard').hidden);
  const steps=[];
  round((step,view)=>{
    if(view===step.before){
      steps.push(step.kind);
      if(step.kind==='burst')assert.match(get('.yBurst').textContent,/顺延出招/);
    }
  });
  assert.equal(steps[0],'burst');assert.equal(m.legend.half,10);
});

test('世界首领破招免除专属技能，下一轮不显示增伤，旧树皇仍按原版预警与结算',()=>{
  const prepare=m=>{
    m.turn=5;m.hp=m.max=1e9;m.team[0].dealt=m.teamDamage=0;
    for(const u of m.team)u.hp=u.max=1e7;
    m.legend.omens.progress={heals:0,wards:0,casts:4,hits:0,basics:0,damage:0,stop:0,clear:0};
  };
  const {m,get,round}=replay(0,0,false,prepare),cue=get('#yOmen');
  assert.match(cue.textContent,/万藤绞杀.*已达标/);
  round();
  assert.match(cue.textContent,/已破招.*免除本次专属技能/);
  assert.doesNotMatch(cue.textContent,/承伤 \+20%/);
  round(()=>assert.ok(cue.hidden));
  assert.ok(!m.logs.some(line=>/破招奏效|首领承伤 \+20%/.test(line)));
  assert.ok(cue.hidden);
  assert.match(B.halfGuide(0,0),/穿林棘雨.*顺延/);
  m.legend.omens.version=133;
  m.turn=6;
  assert.match(B.breakLive(m),/万藤绞杀.*已破招.*免除本次追加重击/);
  delete m.legend.omens.version;
  assert.match(B.halfGuide(0,0,m),/万木穿心.*立即/);
  assert.match(B.breakLive(m),/万木穿心.*第二条件达成/);
  assert.doesNotMatch(B.breakLive(m),/承伤 \+20%/);
});
