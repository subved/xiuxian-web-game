'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs');
const B=G.Bonds,X=G.X,save=s=>({[key]:JSON.stringify(s)});
const reopen=s=>G.restore(JSON.stringify(s));
function inventory(cores,iron=500){
  const s=role(80);s.xp=0;s.clears.fill(1);B.meet(s,B.bambooId);s.paths.cores=cores;s.paths.iron=iron;return s;
}
const by=(p,q)=>p.document.querySelector(q);
const go=(p,a,id,root='#sheet')=>p.click(root+' [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]'));
function forge(p){
  p.click('#nav-journey');go(p,'x-forgeTab',0);go(p,'x-forgeTab',1);
}
test('行囊有前六境的精魄，铸造显示真实总数、可用各类、缺口和来源，不会混用',()=>{
  const s=inventory([12,6,2,3,4,18,0,0,0,0]);
  const p=ui(save(s));p.click('#nav-bag');go(p,'cores');go(p,'x-forgeTab',1,'#popup');
  const title=by(p,'.coreSummary').textContent;
  assert.match(title,/精魄总计 45 枚/);assert.match(title,/前六境 45 枚/);assert.match(title,/上古四境 0 枚/);
  for(const [id,name] of ['沧溟','星澜','青丘','劫天'].entries()){
    const line=by(p,'.legendRecipe[data-zone="'+(id+6)+'"]');
    assert.ok(line.textContent.includes(G.zones[id+6].name));
    assert.ok(line.textContent.includes(name+'精魄0 / 240'));
    assert.ok(line.textContent.includes('还缺'+name+'精魄 ×240'));
    assert.ok(line.querySelector('[data-a=x-legend]').disabled);
    const copy=structuredClone(s);assert.match(X.act(copy,'legend',id),/还缺/);assert.deepEqual(copy,s);
  }
  go(p,'cores');assert.ok(by(p,'#popup').textContent.includes('可铸镇海玄武袍'));
  go(p,'close',null,'#popup');go(p,'zone',6);assert.match(by(p,'#popup').textContent,/大荒泽/);
});
test('四件神装逐项展示对应库存，玄铁不足或精魄差一枚时不能误扣，铸造和读档后同步',()=>{
  for(let id=0;id<4;id++){
    const z=id+6,core=G.zones[z].prefix+'精魄';
    for(const [count,iron] of [[239,120],[240,119],[241,120]]){
      const s=inventory([5,7,9,11,13,15,26,48,71,360],iron);s.paths.cores[z]=count;
      const p=ui(save(s));forge(p);
      const row=()=>by(p,'#sheet .legendRecipe[data-zone="'+z+'"]');
      assert.ok(row().textContent.includes(core+count+' / 240'));
      if(count<240||iron<120){
        assert.ok(row().querySelector('[data-a=x-legend]').disabled);
        assert.ok(row().textContent.includes((iron<120?'玄铁':core)+' ×1'));
        assert.deepEqual(p.state().paths.cores,s.paths.cores);
      }else{
        go(p,'x-legend',id);const after=p.state(),want=[...s.paths.cores];want[z]=1;
        assert.equal(after.vault.at(-1).seal,id);assert.equal(after.paths.iron,0);
        assert.deepEqual(after.paths.cores,want);assert.ok(row().textContent.includes(core+'1 / 240'));
        assert.ok(row().querySelector('[data-a=x-legend]').disabled);
        const q=ui(save(after));q.click('#nav-bag');go(q,'filter',4);go(q,'relicGuide');
        const detail=by(q,'#popup .legendRecipe[data-zone="'+z+'"]');
        assert.ok(detail.textContent.includes(core+'1 / 240'));assert.match(detail.textContent,/持有 ×1/);
      }
    }
  }
});
test('打开铸造或图鉴时后台战斗首通大荒泽，沧溟精魄从 239 增至 240 并立即点亮铸造',()=>{
  for(const guide of [false,true]){
    const s=inventory([6,0,0,0,0,0,239,0,0,0]);
    s.clears.fill(0,6);s.repeat=false;
    assert.equal(G.start(s,6),'');s.run.w=G.zones[6].mobs.length-1;s.run.enemy=1;
    const p=ui(save(s));
    if(guide){p.click('#nav-bag');go(p,'filter',4);go(p,'relicGuide')}else forge(p);
    const row=()=>by(p,(guide?'#popup':'#sheet')+' .legendRecipe[data-zone="6"]');
    assert.match(row().textContent,/沧溟精魄239 \/ 240/);p.step(400);
    assert.equal(p.state().paths.cores[6],240);assert.match(row().textContent,/沧溟精魄240 \/ 240/);
    assert.match(row().textContent,/材料已齐/);
    if(!guide)assert.equal(!!row().querySelector('[data-a=x-legend]').disabled,false);
  }
});
test('全名录同日可读八章，两条分歧独立保存，补完支线不重复结算每日奖励',()=>{
  for(const {id,fav,like} of B.roster)for(const route of [0,1]){
    const s=role(80);s.clears.fill(1);assert.ok(B.meet(s,id));
    const b=s.bonds,p=b.people[id],stamp=s.clock;p.points=800;
    const read=k=>assert.ok(B.chapter(s,id,k,k===5?route:0),id+' '+k+' '+B.next(s,p));
    assert.equal(B.chapter(s,id,1,0),false);
    read(0);read(1);read(2);
    assert.equal(B.next(s,p),'先一同游历一次');
    assert.equal(B.continueSide(s,id,0),null);
    B.act(s,id,0);B.act(s,id,5,0);
    const other=B.gifts.findIndex((_,k)=>k!==like&&k!==fav);
    B.give(s,id,other);read(3);assert.equal(B.next(s,p),'先完成任一支线');
    const before={points:p.points,gifts:b.gifts.slice(),acts:p.acts};
    assert.ok(B.continueSide(s,id,0));assert.equal(B.continueSide(s,id,0),null);
    assert.equal(B.continueSide(s,id,1,other),null);
    assert.ok(B.continueSide(s,id,1,like));before.gifts[like]--;
    assert.equal(B.continueSide(s,id,1,fav),null);assert.equal(B.give(s,id,fav),null);
    assert.equal(B.continueSide(s,id,2,100),null);
    assert.ok(B.continueSide(s,id,2,1));assert.ok(B.continueSide(s,id,2,2));
    assert.equal(B.continueSide(s,id,2,3),null);
    assert.equal(B.act(s,id,5,3),null);
    assert.deepEqual({points:p.points,gifts:b.gifts,acts:p.acts},before);
    assert.equal(p.talks,2);assert.equal(p.travels,3);
    assert.ok(B.side(s,id,0));read(4);read(5);assert.equal(B.next(s,p),'先完成三条支线');
    assert.ok(B.side(s,id,1));assert.ok(B.side(s,id,2));read(6);read(7);
    assert.equal(s.clock,stamp);assert.equal(p.age,0);assert.equal(p.chapter,8);
    assert.equal(B.bit(p.choices,5),!!route);assert.equal(p.ending,1);
    assert.equal(B.chapter(s,id,7,0),false);assert.equal(B.side(s,id,2),false);
    assert.deepEqual(reopen(s).bonds,b);
  }
});
test('旧档仍有好感、章节和支线条件，达标后无须等相识日数',()=>{
  const s=role(27);B.meet(s,0);const p=s.bonds.people[0];
  Object.assign(p,{chapter:6,points:699,age:0,side:7,travels:3,talks:2,choices:32});
  assert.match(B.next(s,p),/好感达到 700/);assert.ok(!B.chapter(s,0,6,0));
  p.points=800;
  const q=ui(save(s));q.click('#nav-bonds');q.click('profile');q.click('tab',1);
  assert.doesNotMatch(by(q,'#sheet').textContent,/相识满|还需.*小时/);
  q.click('read',6);q.click('chapter',6);q.click('read',7);q.click('chapter',7);
  const t=q.state().bonds.people[0];assert.equal(t.choices,32);assert.equal(t.chapter,8);assert.equal(t.age,0);
});
test('炼气期许青筠当天可在传记页完成交谈、寄礼、游历及终章，既有结缘不受影响',()=>{
  const s=role(0),id=B.bambooId;G.chooseRole(s,'male');s.clears[0]=1;B.meet(s,id);B.vow(s,id,2);
  const {click,state,document}=ui(save(s));
  click('#nav-bonds');click('profile',id);click('daily',1);click('give',0);click('close');click('tab',1);
  function read(k){click('read',k);click('chapter',k)}
  read(0);read(1);read(2);click('daily',5);click('travel',50);click('close');read(3);
  click('daily',0);click('close');click('sideMore',0);click('close');click('side',0);click('close');
  click('sideMore',1);click('sideGift',B.roster[id].like);click('close');click('side',1);click('close');
  for(let k=1;k<=2;k++){click('sideMore',2);click('sideWalk',k);click('close')}
  click('side',2);click('close');read(4);read(5);read(6);read(7);
  assert.match(document.getElementById('sheet').textContent,/传记 8\/8/);
  const b=reopen(state()).bonds;assert.equal(b.partner,id);assert.equal(b.people[id].age,0);
  assert.equal(b.people[id].ending,3);assert.equal(b.people[id].side,7);
});
