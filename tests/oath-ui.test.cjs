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
  if(legacy)delete m.oath;
  // Start close to the threshold so the same test covers both openings.
  m.hp=Math.floor(m.max/2);m.teamDamage=m.max-m.hp;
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

for(const offset of [0,7])test('战前能看到速攻条件，七宿预告按所选日期显示 · '+(offset?'变招周':'常规周'),()=>{
  const s=hero(0,offset),p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-zones');p.click('page',4);p.click('worldList');p.click('pickWorld',6);
  assert.ok(p.document.querySelector('.yWorldScroll').textContent.includes(B.oathGuide(0,6)));
  p.click('rehearse',6);
  assert.ok(p.document.querySelector('#popup').textContent.includes(B.oathGuide(0,6)));
  p.click('close');p.click('starHunt');
  const today=B.huntInfo(s).day,monday=today-(today+3)%7;
  for(let day=monday;day<monday+7;day++){
    const id=B.huntId(day);p.click('starView',id);
    assert.ok(p.document.querySelector('.yStarSky').textContent.includes(B.oathGuide(4,id,day)));
  }
});

for(const [kind,id] of [[0,6],[4,2]]){
  test((kind===4?'七宿':'世界首领')+'速攻预警随最后一击出现，两轮内与原有预警并行，遁走明确显示伤害结算',()=>{
    const {m,get,round,details}=replay(kind,id);
    const panel=get('.yOath'),rule=B.oathInfo(m);
    assert.ok(!get('.yHalf').hidden&&panel.hidden);
    assert.doesNotMatch(get('#yFightInfo').textContent,/快进/);
    round((a,v,ms)=>{
      const triggered=a.last&&v===a.view;
      assert.equal(panel.hidden,!triggered);
      if(triggered)assert.ok(ms>=1200);
    });
    assert.equal(panel.dataset.state,'open');
    assert.ok(panel.textContent.includes(rule.name));
    assert.match(panel.textContent,/余 2 轮.*第 3 轮末.*遁走/);
    assert.ok(details().includes(B.oathGuide(kind,id,m.when)));
    assert.ok(get('.yHalf').hidden);
    if(!kind)assert.equal(get('#yTell').hidden,false);
    round();
    assert.equal(panel.dataset.state,'last');
    assert.ok(panel.textContent.includes(B.oathInfo(m).value));
    if(kind===4)assert.equal(get('#yTell').hidden,false);
    round((a,v,ms)=>{
      const failed=a.last&&v===a.view;
      assert.equal(get('.yControls').hidden,true);
      assert.equal(panel.dataset.state,failed?'lost':'last');
      if(failed)assert.ok(ms>=1800);
    });
    assert.equal(m.oath.phase,3);
    assert.ok(m.hp>0&&m.team.some(u=>u.hp>0));
    assert.match(get('.yOathReport').textContent,/破阵失手.*首领遁走.*计入奖励/);
    assert.doesNotMatch(get('.yControls').textContent,/全队倒下|团灭/);
    assert.ok(details().includes('首领遁走'));
  });
}

test('破阵和抢杀在实际命中后各显示独立结果，旧记录不显示速攻机制',()=>{
  for(const id of [6,3]){
    const {get,m,round}=replay(0,id);
    round();
    if(id===6)m.charge=3; // The combo supplies another distinct attack type.
    else{m.teamDamage+=m.hp-1;m.hp=1}
    let contact=0;
    while(m.oath.phase===1&&!m.status){
      round((a,v,ms)=>{
        if(a.before.oath.phase!==1||a.view.oath.phase!==2)return;
        const reached=v===a.view;
        assert.equal(get('.yOath').dataset.state==='won',reached);
        if(reached){contact++;assert.ok(ms>=1000)}
      });
    }
    assert.equal(contact,1);
    assert.equal(m.oath.phase,2);
    assert.equal(!!m.oath.race,id===3);
    if(m.oath.race){
      assert.match(get('.yOathReport').textContent,/抢杀成功/);
      assert.doesNotMatch(get('.yOathReport').textContent,/待毒火|待治疗/);
    }else assert.match(get('.yOath').textContent,/破阵成功/);
  }
  const old=replay(0,6,true);old.round();
  assert.ok(old.get('.yHalf').hidden&&old.get('.yOath').hidden);
  assert.ok(!old.details().includes('速攻'));
});
