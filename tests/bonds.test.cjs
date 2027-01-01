'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {completeRaid,watchRaid,G,start,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
function team(lv=18,ids=[0,2,5,6]){
  const s=role(lv);
  for(const i of ids){
    assert.ok(B.meet(s,i));const p=s.bonds.people[i];p.points=255;p.chapter=3;
    assert.ok(B.join(s,i));
  }
  return s;
}
test('旧档无须初始化仙缘即可继续；启用后在线和离线按真实时间增长，不改变挂机随机流',()=>{
  const s=role();G.start(s,0);G.setSpeed(s,1);const before=restore(s);
  assert.ok(!s.bonds);B.meet(s,0);const copy=restore(s);
  G.advance(s,s.clock+3600000,()=>.94);G.advance(before,before.clock+3600000,()=>.94);
  G.advance(copy,copy.clock+3600000,()=>.94,{offline:true});
  assert.equal(s.bonds.hours,1);assert.deepEqual(copy.bonds,s.bonds);
  const {bonds,...actual}=s,{bonds:first,...expected}=before;assert.ok(first.bambooPending);
  // The two rosters allow different incidental meetings. All other state,
  // including the timers, loot and an empty bonus balance, must be identical.
  for(const save of [actual,expected]){
    save.duo=structuredClone(save.duo);
    assert.ok(save.duo.travel.events.length);
    for(const e of save.duo.travel.events){
      assert.equal(e.kind,'meet');assert.equal(e.stones,0);
      assert.ok((save===actual?bonds:first).people[e.id]);delete e.id;
    }
  }
  assert.deepEqual(copy.duo,s.duo);assert.deepEqual(actual,expected);
  assert.deepEqual(restore(s).bonds,bonds);
});
test('每位成年角色的八章、分歧、支线、隐藏事件和结局均可达，不重复发奖',()=>{
  assert.equal(new Set(B.roster.map(r=>r.book)).size,21);
  assert.equal(B.roster.filter(r=>r.female).length,11);
  assert.equal(new Set(B.interludes.flat()).size,84);
  assert.ok(B.interludes.every(lines=>lines.length===4&&lines.every(line=>line.length>12)));
  const chapters=new Set();
  // The same daily routine progresses faster after a dungeon encounter.
  const milestones={14:[4,6],11:[5,4],13:[6,4],18:[6,3],17:[6,4],10:[6,2],20:[7,2]};
  for(const n of B.roster){
    assert.ok(n.age>=18);
    const i=n.id,v=B.stories[i];assert.equal(v.length,13);assert.notEqual(v[10],v[11]);
    const [firstGrade,weddingDay]=milestones[i]||[4,7];
    for(const line of v.slice(0,8))chapters.add(line);
    const s=role(80);s.romanceTarget='any';s.clears.fill(1);assert.ok(B.meet(s,i));assert.equal(B.meet(s,i),false);
    const b=s.bonds,p=b.people[i];
    let marriage=0;
    for(let d=0;d<36;d++){
      if(d)G.advance(s,s.clock+B.day,()=>.41,{offline:true});
      if(!b.gifts[n.fav])assert.ok(B.craft(s,n.fav));
      B.give(s,i,n.fav);assert.equal(B.give(s,i,n.like),null);
      for(let k=0;k<3;k++){
        for(const id of [0,2,3,4,5,8])B.act(s,i,id);
        for(let j=0;j<3;j++)B.side(s,i,j);
        while(B.chapter(s,i,p.chapter,i%2)){}
      }
      if(d===0)assert.equal(B.grade(p,false),firstGrade,n.name);
      if(p.chapter===8&&b.partner===-1){
        if(i!==B.bambooId){
          assert.ok(B.vow(s,i,0));
          if(!b.gifts[5])assert.ok(B.craft(s,5));
          assert.ok(B.vow(s,i,1));
        }
        assert.ok(B.vow(s,i,2));marriage=d+1;
      }
      if(p.points===1000)break;
    }
    assert.equal(marriage,weddingDay,n.name);assert.equal(p.points,1000);assert.equal(p.side,7);assert.equal(B.bit(p.choices,5),!!(i%2));
    assert.ok(B.secret(s,i,0));assert.ok(B.secret(s,i,1));assert.equal(p.ending,7);
    const old=JSON.stringify(b);assert.equal(B.chapter(s,i,7,1),false);assert.equal(B.side(s,i,0),false);
    assert.equal(B.secret(s,i,0),false);assert.equal(JSON.stringify(b),old);
    assert.equal(restore(s).bonds.partner,i);
  }
  assert.equal(chapters.size,168);
});
test('偏好线索不算作送礼；授礼、来信与缺货都遵循资源约束',()=>{
  const s=role();B.meet(s,0);const b=s.bonds,p=b.people[0],id=b.mail[0].id;
  B.act(s,0,3);p.chapter=5;p.side=7;assert.equal(B.secret(s,0,0),false);
  assert.equal(B.sideGoals(p,0)[1][2],false);assert.ok(B.receive(s,id));assert.equal(B.receive(s,id),false);
  assert.equal(B.give(s,0,6),30);assert.equal(b.gifts[6],0);assert.ok(B.secret(s,0,0));
  s.paths.wisdom=0;assert.equal(B.craft(s,6),false);
  G.advance(s,s.clock+48*3600000,()=>.32,{offline:true});assert.equal(p.age,24);
  assert.equal(b.mail.length,7);assert.equal(p.acts,0);
  assert.equal(B.give(s,0,3),-3);assert.ok(B.validate(s));
});
test('结缘仍需八章、修为、好感和信物，多位道侣独立双修，静修取最高值',()=>{
  const s=team(),b=s.bonds,rate=G.rate(s);s.romanceTarget='any';
  for(const i of [0,2]){
    const p=b.people[i];p.chapter=8;p.points=830;
    assert.ok(B.vow(s,i,0));if(!b.gifts[5])B.craft(s,5);assert.ok(B.vow(s,i,1));
  }
  s.lv=8;assert.equal(B.vow(s,0,2),false);s.lv=18;
  assert.ok(B.vow(s,0,2));assert.ok(B.vow(s,2,2));assert.equal(B.bonus(s),3);
  assert.ok(B.selectPartner(s,0));
  assert.ok(G.rate(s)>rate);b.medals=50;
  for(let i=0;i<14;i++)assert.ok(B.household(s,4));
  assert.equal(B.bonus(s),10);assert.equal(B.household(s,4),false);
  B.household(s,0);assert.equal(B.bonus(s),3);B.household(s,0,2);assert.equal(G.rate(s),rate);
  assert.ok(B.vow(s,0,3));assert.equal(b.people[0].chapter,8);
  assert.equal(B.vow(s,2,2),false);assert.equal(restore(s).bonds.partner,2);
});
test('八位世界首领每日共享三次，跨午夜续战不占第二天机会',()=>{
  let s=team(80);const d=B.today(start);
  assert.equal(B.worldRemaining(s),3);
  assert.ok(B.begin(G,s,0,1));assert.equal(s.bonds.worldDay,d);
  assert.equal(B.worldRemaining(s),2);
  assert.ok(B.turn(G,s));s=restore(s);assert.equal(s.bonds.raid.turn,1);
  assert.equal(B.begin(G,s,0,2),false);
  G.advance(s,s.clock+999);assert.equal(B.bossDay(s),d);
  G.advance(s,s.clock+1);assert.equal(B.bossDay(s),d+1);
  assert.equal(B.worldRemaining(s),3);
  assert.equal(B.begin(G,s,0,2),false);
  completeRaid(s);s.bonds.raid=null;
  assert.ok(B.begin(G,s,0,4));completeRaid(s);const rewards=s.bonds.medals;
  assert.equal(completeRaid(s),false);assert.equal(B.turn(G,s),false);assert.equal(s.bonds.medals,rewards);
  s.bonds.raid=null;s=restore(s);
  for(const [i,id] of [8,4].entries()){
    assert.equal(B.worldRemaining(s),2-i);
    assert.ok(B.begin(G,s,0,id));completeRaid(s);s.bonds.raid=null;s=restore(s);
  }
  assert.equal(B.worldRemaining(s),0);
  for(const target of B.worldIds)assert.equal(B.begin(G,s,0,target),false);
  const old=team(80);B.reconcile(old,d);assert.equal(B.worldRemaining(old),2);
  assert.ok(B.begin(G,old,0,6));assert.equal(B.worldRemaining(old),1);
  for(const kind of [1,2])assert.equal(B.begin(G,s,kind,7),false);
  assert.ok(B.begin(G,s,4,B.huntId(B.bossDay(s))));assert.equal(s.bonds.raid.team.length,5);
});
test('旧版会遁走的速攻阵容照常战至击败，半血绝招只放一次，换队重战不重发首胜',()=>{
  for(const i of [5,6]){
    let s=require('./endgame.cjs').endgame(1);s.active.push(12);
    for(const id of [0,2,5,6,7,9]){
      B.meet(s,id);Object.assign(s.bonds.people[id],{points:800,chapter:8,lv:80,skill:6,gear:5});
      if(id<7)assert.ok(B.join(s,id));
    }
    assert.ok(B.begin(G,s,0,i));
    while(B.turn(G,s))s=restore(s);
    const m=s.bonds.raid;
    assert.equal(m.status,1);assert.equal(m.oath,undefined);assert.ok(m.turn>m.legend.half+2);
    assert.ok(m.first&&m.earned===4&&m.team.some(u=>u.hp));assert.ok(m.legend.half);
    const medals=s.bonds.medals;
    assert.equal(B.turn(G,s),false);assert.equal(s.bonds.medals,medals);
    s.bonds.raid=null;
    for(const id of [5,6,7,9])assert.ok(B.join(s,id));
    assert.ok(B.begin(G,s,0,i));completeRaid(s);
    assert.equal(s.bonds.raid.status,1);assert.ok(!s.bonds.raid.first);
    assert.equal(s.bonds.medals,medals+10+8*i);
    s=restore(s);assert.equal(B.turn(G,s),false);assert.equal(s.bonds.medals,medals+10+8*i);
  }
});
test('胜负和首胜奖励一次结算，所有首领均可击败，战报和阵容可恢复',()=>{
  // Check both tiers. +12 still wins every fight, but the fourth boss
  // now needs more damage to qualify for the highest personal reward.
  for(const forge of [12,20])for(let i=0;i<7;i++){
    let s=require('./endgame.cjs').endgame(1);s.active.push(12);
    for(const g of s.equip){g.forge=forge;g.mark=G.Temper.markAt(forge)}
    // Late bosses punish the old all-purpose lineup. Keep first-clear and
    // replay assertions on a team that can actually complete this encounter.
    for(const id of (i>=5?[0,2,7,9]:[0,2,5,6])){
      B.meet(s,id);Object.assign(s.bonds.people[id],{points:800,chapter:8,lv:80,skill:6,gear:5});
      assert.ok(B.join(s,id));
    }
    assert.ok(B.begin(G,s,0,i));
    const before=structuredClone(s.bonds.raid.team);assert.equal(before.length,5);
    for(let t=0;t<s.bonds.raid.cap&&!s.bonds.raid.status;t++){
      assert.ok(B.turn(G,s));s=restore(s);
    }
    const b=s.bonds,m=b.raid;assert.equal(m.status,1);assert.equal(m.earned,forge===12&&i===3?3:4);assert.ok(m.first);
    const repeat=2*(1+Math.floor(m.teamDamage*4*(i+1)/m.max));
    assert.equal(b.medals,repeat+5);assert.ok(m.team.some(u=>u.dealt>0));
    assert.equal(B.turn(G,s),false);assert.equal(completeRaid(s),false);
    const medals=b.medals;b.raid=null;assert.ok(B.begin(G,s,0,i));completeRaid(s);
    assert.ok(!b.raid.first);assert.equal(b.medals,medals+repeat);
  }
  const bare=team(80);assert.ok(B.begin(G,bare,0,6));while(B.turn(G,bare)){}
  assert.equal(bare.bonds.raid.status,2);
  const solo=team(18,[0]);B.begin(G,solo,0,0);while(B.turn(G,solo)){}
  assert.equal(solo.bonds.raid.status,2);solo.bonds.raid=null;
  assert.equal(B.worldRemaining(solo),2);assert.ok(B.begin(G,solo,0,0));
});
test('自动合击、成员限制、独立切磋和仙庭后日谈',()=>{
  const s=team(80,[0,1,2,3]),b=s.bonds;
  assert.ok(B.joint(s,0));assert.equal(B.joint(s,0),false);
  B.meet(s,4);assert.equal(B.join(s,4),false);assert.ok(B.plan(s,0,5));
  assert.ok(B.begin(G,s,3,0));assert.equal(b.worldDay,-1);completeRaid(s);b.raid=null;
  assert.equal(B.begin(G,s,3,0),false);assert.ok(B.begin(G,s,0,6));
  const m=b.raid;m.auto=false;assert.equal(B.comboName(m),'双剑归宗');
  assert.equal(B.turn(G,s,true),false);for(let i=0;i<3;i++)B.turn(G,s);
  assert.equal(B.turn(G,s,true),false);assert.equal(m.turn,3);assert.ok(B.turn(G,s));assert.ok(m.combo);
  b.people[0].chapter=8;b.people[0].points=1000;b.victories=64;
  assert.ok(B.ascend(s));assert.ok(B.ascend(s));assert.equal(B.ascend(s),false);
  assert.equal(restore(s).bonds.ascend,2);
});
test('导入非法的仙缘记录不会替换正常存档',()=>{
  const good=team();B.begin(G,good,0,0);
  for(const mutate of [b=>b.party.push(100),b=>b.people[0].points=1001,b=>b.mail[0].from=-1,
    b=>b.raid.target=7,b=>b.raid.team[1].id=88,b=>b.raid.logs=[{}],b=>b.gifts[0]=-1]){
    const s=structuredClone(good);mutate(s.bonds);assert.throws(()=>restore(s),/仙缘/);
  }
});
test('离线报告只展示实际收益和必要提醒，玩法说明可查看当前倍速及离线上限',()=>{
  for(const speed of [1,3]){
    const s=role();G.setSpeed(s,speed);G.start(s,0);
    const {click,document,state}=ui({[key]:JSON.stringify(s)},undefined,120000);
    const popup=document.getElementById('popup');
    assert.ok(popup.open);assert.match(popup.textContent,/归山有获/);
    assert.match(popup.textContent,/秘境离线 .*1 倍速/);
    assert.match(popup.textContent,/灵石合计/);
    assert.doesNotMatch(popup.textContent,/当前已恢复|秘境在线按所选|离线最多结算/);
    assert.equal(state().speed,speed);
    assert.ok(G.autoDungeon(state()));
    click('#popup [data-a="close"]');click('#app [data-a="settings"]');
    assert.doesNotMatch(popup.textContent,/离线最多结算/);
    click('#popup [data-a="guide"]');
    click('#popup [data-a=guide][data-id=idle]');
    assert.ok(popup.textContent.includes('当前为 '+speed+' 倍连战'));
    assert.match(popup.textContent,/固定 1 倍速。洞府、秘境与静修每次离线最多结算 24 小时/);
  }
  const s=role(8);s.clears[0]=1;s.xp=G.need(8);s.pills[0]=1;
  const {document}=ui({[key]:JSON.stringify(s)},undefined,60000);
  assert.match(document.getElementById('popup').textContent,/筑基条件已齐/);
});
test('没有连战时离线静修也不重复提示，玩法说明仍可查看结算规则',()=>{
  const s=role(2);
  s.repeat=false;
  const {click,document}=ui({[key]:JSON.stringify(s)},undefined,120000);
  const popup=document.getElementById('popup');
  assert.ok(popup.open);
  assert.match(popup.textContent,/离线静修/);
  assert.doesNotMatch(popup.textContent,/恢复|秘境在线|倍速|离线最多结算/);
  click('#popup [data-a="close"]');click('#app [data-a="settings"]');click('#popup [data-a="guide"]');
  assert.match(popup.textContent,/挂机与离线收益/);
  click('#popup [data-a=guide][data-id=idle]');
  assert.match(popup.textContent,/固定 1 倍速。洞府、秘境与静修每次离线最多结算 24 小时/);
  assert.doesNotMatch(popup.textContent,/当前为 [13] 倍连战/);
});
const portraitEditions={
  顾长歌:'v20.9',陆离:'v20.9',司命:'v20.9',
  洛凝月:'v20.11',姬如焰:'v20.11',敖玄:'v20.11',
  沈清霜:'v20.87',苏晚棠:'v20.87',江蓠:'v20.118',叶红绫:'v20.87',秦岳:'v20.87',
  谢听澜:'v20.118',白九璃:'v20.87',宁无心:'v20.87',花知意:'v20.87',云梦瑶:'v20.87',
  慕容雪:'v20.87',墨无涯:'v20.118',萧无尘:'v20.87',林凡:'v20.120'
};
function checkBase(face,id){
  assert.ok(face);
  assert.equal(face.dataset.mood,'0');
  assert.equal(face.getAttribute('aria-label'),B.roster[id].name+' · 立绘');
  const edition=portraitEditions[B.roster[id].name];
  assert.equal(face.classList.contains('single'),!!edition);
  const src=edition?`art/bonds/${edition}/p${id}.webp`:`art/bonds/p${id}.webp?v=v19.1`;
  assert.ok(face.style.backgroundImage.includes(src));
  assert.doesNotMatch(face.getAttribute('style'),/--face-|--mood-row/);
}
test('重绘的二十位道友各自使用配套头像与立绘，其他头像沿用原素材',()=>{
  const {click,document}=ui({[key]:JSON.stringify(role(1))});
  click('#nav-bonds');
  for(const {id,name} of B.roster){
    const icon=document.querySelector(`.yPerson[data-id="${id}"] .yThumb`);
    assert.ok(icon,name);
    const edition=portraitEditions[name];
    if(edition){
      assert.ok(icon.style.backgroundImage.includes(`art/bonds/${edition}/i${id}.webp`),name);
      assert.equal(icon.style.backgroundSize,'100%');
      click('profile',id);click('enlarge',id);
      checkBase(document.querySelector('.yGallery .yFace'),id);
      click('#popup .cross');click('page');
    }else if(id===B.bambooId)assert.ok(icon.style.backgroundImage.includes('art/bonds/i20.webp'));
    else assert.ok(icon.style.backgroundPosition,name);
  }
});
test('21 人四种心境均显示原始立绘，心境文字、存档和好感加成照常保留',()=>{
  const s=role(80),portraits=new Map();s.clears.fill(1);
  for(const r of B.roster)assert.ok(B.meet(s,r.id));
  for(const [mood,name] of B.moods.entries()){
    for(const p of s.bonds.people)p.mood=mood;
    const {click,document,state}=ui({[key]:JSON.stringify(s)});
    click('#nav-bonds');
    for(const {id} of B.roster){
      click('profile',id);
      const face=document.querySelector('.yBio .yFace');
      checkBase(face,id);
      if(!mood)portraits.set(id,face.outerHTML);
      assert.equal(face.outerHTML,portraits.get(id));
      assert.ok(document.querySelector('.yBio').textContent.includes(mood===2&&!B.canRomance(s,id)?'忧心':name));
      assert.equal(state().bonds.people[id].mood,mood);
      click('page');
    }
    click('profile',0);click('daily',0);
    checkBase(document.querySelector('#popup .yFace'),0);
    assert.equal(state().bonds.people[0].points,mood===1?26:25);
  }
});
test('画卷循环预览所有原画，放大与赠礼均无表情层，无心境切换按钮',()=>{
  const s=role(1);assert.ok(B.meet(s,0));s.bonds.people[0].mood=2;
  const {click,document,state}=ui({[key]:JSON.stringify(s)});
  click('#nav-bonds');const before=state().bonds;click('gallery');
  const gallery=document.querySelector('#popup .yGallery');
  assert.equal(gallery.querySelector('[data-a="y-mood"]'),null);
  checkBase(gallery.querySelector('.yFace'),0);
  click('browse',-1);checkBase(gallery.querySelector('.yFace'),B.roster.length-1);
  for(const r of B.roster){click('browse',1);checkBase(gallery.querySelector('.yFace'),r.id)}
  click('#popup .cross');assert.deepEqual(state().bonds,before);
  click('profile',0);click('enlarge',0);
  checkBase(document.querySelector('.yGallery .yFace'),0);
  click('browse',1);click('#popup .cross');
  checkBase(document.querySelector('.yBio .yFace'),0);
  assert.deepEqual(state().bonds,before);
  click('daily',1);click('give',6);
  checkBase(document.querySelector('#popup .yFace'),0);
});
test('界面实测：旧角色结识、读传记、赠礼收起、来信领取、刷新后保留',()=>{
  const initial=role(),storage={[key]:JSON.stringify(initial)};
  const {click,document,state}=ui(storage);
  click('#nav-bonds');click('profile');click('meet');click('chapter');
  click('tab');click('daily',1);click('give',6);click('close');
  assert.ok(!document.getElementById('popup').open);
  assert.equal(state().bonds.people[0].points,85);click('page',1);click('all');
  const reopened=ui(storage);reopened.click('#nav-bonds');
  assert.ok(reopened.state().bonds.mail.every(m=>m.claimed));
  assert.equal(reopened.state().bonds.people[0].points,85);
});
test('首领面板：取消不扣次、确定即入档、退出重开可续战、同角色读旧档不重置',()=>{
  const s=team(80);s.clock-=4000;const raw=JSON.stringify(s),storage={[key]:raw};
  let game=ui(storage);const {click,state}=game;
  click('#nav-party');click('page',4);click('prep',6);click('close');
  assert.equal(state().bonds.worldDay,-1);click('prep',6);click('begin',6);
  const d=state().bonds.worldDay;assert.equal(d,B.today(s.clock));
  game=ui(storage);game.click('#nav-party');game.click('page',7);
  game.step(2500);assert.equal(game.state().bonds.raid.turn,1);
  watchRaid(game);game.click('finish');
  assert.equal(game.state().bonds.worldDay,d);
  storage[key]=raw;game=ui(storage);game.click('#nav-party');game.click('page',4);
  assert.equal(game.state().bonds.worldDay,d);
  assert.equal(B.worldRemaining(game.state()),2); // The restored backup predates midnight.
  assert.equal(game.state().bonds.worldUsed,1);
});

test('仙府展示同伴、切换景致，亲密阶段预览与实际好感一致',()=>{
  const s=team(),p=s.bonds.people[0];s.romanceTarget='any';Object.assign(p,{chapter:8,points:965,confess:true,token:true,likes:1<<6});
  const storage={[key]:JSON.stringify(s)},game=ui(storage),{click,document,state}=game;
  click('#nav-bonds');click('profile');click('tab',3);click('proposal');click('vow',2);click('close');
  assert.equal(state().bonds.partner,0);click('house',2);
  assert.equal(document.querySelectorAll('.yEstate.e2 .yGarden i').length,2);
  const [lead,companion]=document.querySelectorAll('.yGarden i');
  assert.match(lead.dataset.sheet,/dot\/h1\.webp/);
  assert.match(companion.dataset.sheet,/dot\/c0\.webp/);
  assert.equal(lead.style.backgroundSize,'400% 800%');
  assert.equal(companion.style.backgroundSize,'600% 300%');
  click('profile');click('daily',1);assert.match(document.getElementById('popup').textContent,/挚爱 \+4/);
  click('give',6);assert.equal(state().bonds.people[0].points,969);
});

test('世界首领开战时若存档无法写入，可在恢复后重新确认，次数只扣一次',()=>{
  const s=team(80),storage={[key]:JSON.stringify(s)};
  let ok=true;
  const {click,state,document}=ui(storage,()=>ok);
  click('#nav-party');click('page',4);click('worldList');click('pickWorld',0);click('prep',0);ok=false;click('begin',0);
  assert.match(document.getElementById('insideNote').textContent,/未开战/);
  assert.equal(state().bonds.worldDay,-1);
  assert.equal(state().bonds.raid,null);
  ok=true;click('begin',0);
  assert.equal(state().bonds.worldDay,B.today(start));assert.equal(state().bonds.raid.target,0);
});
test('同一设备先导入已挑战的存档，再读当天旧备份，保留最高使用次数',()=>{
  const s=team(80),backup=JSON.stringify(s);
  B.begin(G,s,0,1);completeRaid(s);s.bonds.raid=null;
  const storage={[key]:JSON.stringify(s)};
  ui(storage).click('#nav-bonds');
  storage[key]=backup;
  const next=ui(storage);next.click('#nav-party');next.click('page',4);
  assert.equal(next.state().bonds.worldDay,B.today(start));
  assert.equal(B.worldRemaining(next.state()),2);
  for(const id of B.worldIds){
    next.click('worldList');next.click('pickWorld',id);
    assert.equal(next.document.querySelector('.yWorldActions [data-a=y-prep]').disabled,false);
  }
});
