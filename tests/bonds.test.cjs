'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js')),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
const start=Date.UTC(2024,3,3,15,59,59);
function role(lv=18){
  const s=G.fresh(start,()=>.4);G.chooseRole(s,'female','云初');s.auto=false;s.lv=lv;
  s.paths.wisdom=s.paths.herbs=s.paths.iron=s.paths.fruit=500;
  s.stones=10000;s.pills[2]=60;return s;
}
function team(lv=18,ids=[0,2,5,6]){
  const s=role(lv);
  for(const i of ids){
    assert.ok(B.meet(s,i));const p=s.bonds.people[i];p.points=255;p.chapter=3;
    assert.ok(B.join(s,i));
  }
  return s;
}
test('旧档无须初始化仙缘即可继续；启用后在线和离线按真实时间增长，不改变挂机随机流',()=>{
  const s=role();G.start(s,0);const before=restore(s);
  assert.ok(!s.bonds);B.meet(s,0);const copy=restore(s);
  G.advance(s,s.clock+3600000,()=>.94);G.advance(before,before.clock+3600000,()=>.94);
  G.advance(copy,copy.clock+3600000,()=>.94,{offline:true});
  assert.equal(s.bonds.hours,1);assert.deepEqual(copy.bonds,s.bonds);
  const {bonds,...actual}=s;assert.deepEqual(actual,before);
  assert.deepEqual(restore(s).bonds,bonds);
});
test('每位成年角色的八章、分歧、支线、隐藏事件和结局均可达，不重复发奖',()=>{
  assert.equal(new Set(B.roster.map(r=>r.book)).size,20);
  assert.equal(B.roster.filter(r=>r.female).length,10);
  assert.equal(new Set(B.interludes.flat()).size,80);
  assert.ok(B.interludes.every(lines=>lines.length===4&&lines.every(line=>line.length>12)));
  const chapters=new Set();
  for(const n of B.roster){
    assert.ok(n.age>=18);
    const i=n.id,v=B.stories[i];assert.equal(v.length,13);assert.notEqual(v[10],v[11]);
    for(const line of v.slice(0,8))chapters.add(line);
    const s=role(80);assert.ok(B.meet(s,i));assert.equal(B.meet(s,i),false);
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
      if(d===0)assert.equal(B.grade(p,false),3);
      if(p.chapter===8&&b.partner===-1){
        assert.ok(B.vow(s,i,0));assert.ok(B.vow(s,i,1));assert.ok(B.vow(s,i,2));marriage=d+1;
      }
      if(p.points===1000)break;
    }
    assert.equal(marriage,12);assert.equal(p.points,1000);assert.equal(p.side,7);assert.equal(B.bit(p.choices,5),!!(i%2));
    assert.ok(B.secret(s,i,0));assert.ok(B.secret(s,i,1));assert.equal(p.ending,7);
    const old=JSON.stringify(b);assert.equal(B.chapter(s,i,7,1),false);assert.equal(B.side(s,i,0),false);
    assert.equal(B.secret(s,i,0),false);assert.equal(JSON.stringify(b),old);
    assert.equal(restore(s).bonds.partner,i);
  }
  assert.equal(chapters.size,160);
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
test('结缘需要八章、修为、好感和信物；只保留一位道侣，解除后保留剧情',()=>{
  const s=team(),b=s.bonds,rate=G.rate(s);
  for(const i of [0,2]){
    const p=b.people[i];p.chapter=8;p.points=830;
    assert.ok(B.vow(s,i,0));if(!b.gifts[5])B.craft(s,5);assert.ok(B.vow(s,i,1));
  }
  s.lv=8;assert.equal(B.vow(s,0,2),false);s.lv=18;
  assert.ok(B.vow(s,0,2));assert.equal(B.vow(s,2,2),false);assert.equal(B.bonus(s),3);
  assert.ok(G.rate(s)>rate);b.medals=50;
  for(let i=0;i<14;i++)assert.ok(B.household(s,4));
  assert.equal(B.bonus(s),10);assert.equal(B.household(s,4),false);
  B.household(s,0);assert.equal(G.rate(s),rate);assert.ok(B.vow(s,0,3));assert.equal(b.people[0].chapter,8);
  assert.ok(B.vow(s,2,2));assert.equal(restore(s).bonds.partner,2);
});
test('世界首领仅一次，七个目标共享额度，跨午夜续战不占第二天机会',()=>{
  let s=team(80);const d=B.today(start);
  assert.ok(B.begin(G,s,0,1));assert.equal(s.bonds.worldDay,d);
  assert.ok(B.turn(G,s));s=restore(s);assert.equal(s.bonds.raid.turn,1);
  assert.equal(B.begin(G,s,0,2),false);
  G.advance(s,s.clock+999);assert.equal(B.bossDay(s),d);
  G.advance(s,s.clock+1);assert.equal(B.bossDay(s),d+1);
  assert.equal(B.begin(G,s,0,2),false);
  B.surrender(s);s.bonds.raid=null;
  assert.ok(B.begin(G,s,0,4));B.surrender(s);const rewards=s.bonds.medals;
  assert.equal(B.surrender(s),false);assert.equal(B.turn(G,s),false);assert.equal(s.bonds.medals,rewards);
  s.bonds.raid=null;s=restore(s);
  for(let i=0;i<7;i++)assert.equal(B.begin(G,s,0,i),false);
  const old=team(80);B.reconcile(old,d);assert.equal(B.begin(G,old,0,6),false);
  assert.ok(B.begin(G,s,1,7));assert.equal(s.bonds.raid.team.length,3);
});
test('胜负和四档奖励一次结算，所有首领均可击败，战报和阵容可恢复',()=>{
  for(let i=0;i<7;i++){
    let s=team(18+i*9);assert.ok(B.begin(G,s,0,i));
    const before=structuredClone(s.bonds.raid.team);assert.equal(before.length,5);
    for(let t=0;t<16&&!s.bonds.raid.status;t++){
      assert.ok(B.turn(G,s));s=restore(s);
    }
    const b=s.bonds,m=b.raid;assert.equal(m.status,1);assert.equal(m.earned,4);assert.ok(m.first);
    assert.equal(b.medals,10+4*i);assert.ok(m.team.some(u=>u.dealt>0));
    assert.equal(B.turn(G,s),false);assert.equal(B.surrender(s),false);
    b.raid=null;assert.equal(B.begin(G,s,0,0),false);
  }
  const solo=team(18,[0]);B.begin(G,solo,0,0);while(B.turn(G,solo)){}
  assert.equal(solo.bonds.raid.status,2);solo.bonds.raid=null;
  assert.equal(B.begin(G,solo,0,0),false);
});
test('战术合击、成员限制、独立切磋和仙庭后日谈',()=>{
  const s=team(80,[0,1,2,3]),b=s.bonds;
  assert.ok(B.joint(s,0));assert.equal(B.joint(s,0),false);
  B.meet(s,4);assert.equal(B.join(s,4),false);assert.ok(B.plan(s,0,5));
  assert.ok(B.begin(G,s,3,0));assert.equal(b.worldDay,-1);B.surrender(s);b.raid=null;
  assert.equal(B.begin(G,s,3,0),false);assert.ok(B.begin(G,s,0,6));
  const m=b.raid;m.auto=false;assert.equal(B.comboName(m),'双剑归宗');
  assert.equal(B.turn(G,s,true),false);for(let i=0;i<3;i++)B.turn(G,s);
  assert.ok(B.turn(G,s,true));assert.ok(m.combo);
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
const key='yunxiu.save.v3';
function ui(storage,canWrite=()=>true,awayMs=0){
  const read=f=>readFileSync(path.join(base,f),'utf8');
  const {document,Event}=parseHTML(read('index.html'));
  for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.open=true;d.close=()=>d.open=false}
  let now=JSON.parse(storage[key]).clock+awayMs,loop;
  const window={Yun:G,addEventListener(){}};
  const ctx=vm.createContext({window,document,performance:{now:()=>now},setInterval:f=>loop=f,setTimeout(){},clearTimeout(){},
    localStorage:{getItem:k=>storage[k]??null,setItem(k,v){if(!canWrite())throw Error('quota');storage[k]=v}},
    Date:class extends Date{static now(){return now}}});
  for(const name of ['journey.js','friends.js','game.js'])vm.runInContext(read(name),ctx);
  return {document,state:()=>JSON.parse(storage[key]),step(){now+=1500;loop()},
    click(name,id=0){
      const q=name.startsWith('#')?name:'[data-a="y-'+name+'"][data-id="'+id+'"]';
      const target=document.querySelector('#popup '+q)&&document.getElementById('popup').open?
        document.querySelector('#popup '+q):document.querySelector(q);
      assert.ok(target&&!target.disabled,q);
      target.dispatchEvent(new Event('click',{bubbles:true}));
    }};
}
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
  assert.match(popup.textContent,/固定 1 倍速。洞府、秘境与静修每次离线最多结算 24 小时/);
  assert.doesNotMatch(popup.textContent,/当前为 [13] 倍连战/);
});
test('七项导航中丹房归入万象，炼丹、服丹、工坊和顶部快捷入口均可使用',()=>{
  const s=role(),{click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  assert.equal(document.querySelectorAll('#nav .navItem').length,7);
  assert.equal(get('#nav-pills'),null);
  click('#nav-journey');click('#sheet [data-a="pills"]');
  assert.equal(get('#sheet h2').textContent,'丹房');
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  click('#sheet [data-a="craft"][data-id="2"]');
  assert.equal(state().pills[2],s.pills[2]+1);
  click('#sheet [data-a="use"][data-id="2"]');
  assert.equal(state().pills[2],s.pills[2]);
  assert.ok(state().buffs[2]>s.clock);
  click('#sheet [data-a="journey"]');
  assert.equal(get('#sheet h2').textContent,'万象');
  click('#sheet [data-a="x-go"][data-id="4"]');
  assert.equal(get('#sheet h2').textContent,'丹器工坊');
  click('#nav-home');click('#app header [data-a="pills"]');
  assert.ok(get('#sheet .alchemy'));
});
test('炉火初燃仍可从仙途指引前往丹房、炼丹并领取任务奖励',()=>{
  const s=role(5);
  s.quest=G.missions.findIndex(m=>m[2]==='pills');
  assert.ok(s.quest>=0);
  const {click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  click('#task');
  assert.match(get('#popup').textContent,/炉火初燃/);
  assert.equal(get('#popup [data-a="go"]').textContent,'前往丹房');
  click('#popup [data-a="go"]');
  assert.equal(get('#sheet h2').textContent,'丹房');
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  click('#sheet [data-a="craft"][data-id="2"]');
  const stones=state().stones;
  click('#nav-home');click('#task');click('#popup [data-a="claim"]');
  assert.equal(state().quest,s.quest+1);
  assert.equal(state().stones,stones+G.missions[s.quest][4]);
});
test('仙缘录的二十位道友各用一张透明图集，四种心境只切换局部图层',()=>{
  const s=role(36),origins=new Map();
  for(const r of B.roster)assert.ok(B.meet(s,r.id));
  for(const [mood,name] of B.moods.entries()){
    for(const p of s.bonds.people)p.mood=mood;
    const {click,document}=ui({[key]:JSON.stringify(s)});
    click('#nav-bonds');
    for(const {id,name:who} of B.roster){
      click('profile',id);
      const face=document.querySelector('.yBio .yFace');
      assert.equal(face.dataset.mood,String(mood));
      assert.equal(face.getAttribute('aria-label'),who+' · '+name);
      assert.ok(face.style.backgroundImage.includes('art/bonds/p'+id+'.webp'));
      if(mood){
        const val=k=>face.style.getPropertyValue('--'+k);
        const origin=[val('face-x'),val('face-y')];
        assert.ok(origin.every(x=>parseFloat(x)>0&&parseFloat(x)<50));
        if(mood===1)origins.set(id,origin);
        assert.deepEqual(origin,origins.get(id));
        assert.equal(val('mood-row'),(mood-1)*50+'%');
      }
      click('page');
    }
  }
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
  click('#nav-bonds');click('page',4);click('prep',6);click('close');
  assert.equal(state().bonds.worldDay,-1);click('prep',6);click('begin',6);
  const d=state().bonds.worldDay;assert.equal(d,B.today(s.clock));
  game=ui(storage);game.click('#nav-bonds');game.click('page',4);game.click('page',7);
  game.click('run');game.click('step');assert.equal(game.state().bonds.raid.turn,1);
  game.click('quit');game.click('surrender');game.click('finish');
  assert.equal(game.state().bonds.worldDay,d);
  storage[key]=raw;game=ui(storage);game.click('#nav-bonds');game.click('page',4);
  assert.equal(game.state().bonds.worldDay,d);
  assert.ok([...game.document.querySelectorAll('[data-a="y-prep"]')].every(b=>b.disabled));
});

test('仙府展示同伴、切换景致，亲密阶段预览与实际好感一致',()=>{
  const s=team(),p=s.bonds.people[0];Object.assign(p,{chapter:8,points:965,confess:true,token:true,likes:1<<6});
  const storage={[key]:JSON.stringify(s)},game=ui(storage),{click,document,state}=game;
  click('#nav-bonds');click('profile');click('tab',3);click('proposal');click('vow',2);click('close');
  assert.equal(state().bonds.partner,0);click('house',2);
  assert.equal(document.querySelectorAll('.yEstate.e2 .yGarden i').length,2);
  assert.ok(document.querySelector('.yGarden i').getAttribute('style').includes('sword-peach'));
  click('profile');click('daily',1);assert.match(document.getElementById('popup').textContent,/挚爱 \+4/);
  click('give',6);assert.equal(state().bonds.people[0].points,969);
});

test('世界首领开战时若存档无法写入，可在恢复后重新确认，次数只扣一次',()=>{
  const s=team(80),storage={[key]:JSON.stringify(s)};
  let ok=true;
  const {click,state,document}=ui(storage,()=>ok);
  click('#nav-bonds');click('page',4);click('prep',0);ok=false;click('begin',0);
  assert.match(document.getElementById('insideNote').textContent,/未开战/);
  assert.equal(state().bonds.worldDay,-1);
  assert.equal(state().bonds.raid,null);
  ok=true;click('begin',0);
  assert.equal(state().bonds.worldDay,B.today(start));assert.equal(state().bonds.raid.target,0);
});
test('同一设备先导入已挑战的存档，再读当天旧备份，首领挑战仍锁定',()=>{
  const s=team(80),backup=JSON.stringify(s);
  B.begin(G,s,0,1);B.surrender(s);s.bonds.raid=null;
  const storage={[key]:JSON.stringify(s)};
  ui(storage).click('#nav-bonds');
  storage[key]=backup;
  const next=ui(storage);next.click('#nav-bonds');next.click('page',4);
  assert.equal(next.state().bonds.worldDay,B.today(start));
  assert.ok([...next.document.querySelectorAll('[data-a="y-prep"]')].every(b=>b.disabled));
});
