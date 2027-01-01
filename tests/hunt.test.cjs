'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,expireRaid,completeRaid,key,ui,watchRaid}=require('./game-ui.cjs'),{Bonds:B,X}=G;
const reload=s=>G.restore(JSON.stringify(s));
const rates=[200,400,700,1100,1600,2400,3600,5000];
const zero=()=>Array(8).fill(0);
function team(){
  const s=role(80);s.xp=0;
  for(const i of [0,1,2,5]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:250,chapter:3});assert.ok(B.join(s,i));
  }
  return s;
}
function begin(s,id,drill=false){
  assert.ok(B.begin(G,s,0,id,0,drill));
  const m=s.bonds.raid;assert.equal(m.rules,75);assert.equal(m.team.length,5);
  return m;
}
function resources(s){
  const b=s.bonds;
  return [s.stones,s.paths.iron,b.medals,b.shards,b.gifts[8],...b.party.map(i=>b.people[i].points),...b.ores];
}
function only(i,n){const a=zero();a[i]=n;return a}
test('首领战各档边界按本体实伤结算，打满仍未取胜只发六份，不发首胜',()=>{
  for(const [i,id] of B.worldIds.entries()){
    const max=B.worldHP(id),threshold=p=>Math.ceil(max*p/100);
    for(const [damage,count,extra] of [[0,0,0],[1,1,0],[threshold(10)-1,1,0],[threshold(10),2,1],
      [threshold(25)-1,2,1],[threshold(25),3,1],[threshold(50)-1,3,1],[threshold(50),4,2],
      [threshold(75)-1,4,2],[threshold(75),5,2],[max-1,5,2],[max,6,2],[max+10,6,2]]){
      const s=team(),m=begin(s,id);
      m.teamDamage=m.team[0].dealt=damage;
      const pct=Math.min(1,damage/max);
      const medals=damage?2*(1+Math.floor(pct*(i?i*4:2))):0;
      const shards=Math.floor(pct*(i?4:2))+extra;
      const t=reload(s);assert.ok(expireRaid(t));
      assert.deepEqual(resources(t),[10000+count*rates[i],500+count*(i+1),medals,shards,1,
        ...Array(4).fill(damage?252:250),...only(i,count)],id+' / '+damage);
      assert.equal(t.bonds.victories,0);assert.equal(B.turn(G,t),false);assert.deepEqual(reload(t),t);
    }
  }
});
test('免费试阵不入账，八位首领的首次击败另得八份对应锻材，复战不重复发放',()=>{
  for(const [i,id] of B.worldIds.entries()){
    const s=team(),b=s.bonds,before=resources(s);
    for(const attempt of [0,1,2]){
      const m=begin(s,id,!attempt);
      m.team[0].atk=m.max*5;
      assert.ok(completeRaid(s));assert.equal(m.status,1);
      assert.equal(m.first,attempt===1);
      assert.equal(B.worldRemaining(s),3-attempt);
      if(!attempt){
        assert.deepEqual(resources(s),before);assert.equal(b.victories,0);assert.equal(B.prize(m),0);
      }else{
        const medals=attempt*(i?2+8*i:6)+5,shards=attempt*(i?6:4)+(i?3:0);
        assert.deepEqual(resources(s),[10000+rates[i]*8*attempt,500+8*(i+1)*attempt,medals,shards,
          1+attempt,...Array(4).fill(250+10*attempt),...only(i,8*attempt+8)]);
        assert.equal(b.victories,1<<B.victoryId(id));
      }
      assert.deepEqual(reload(s),s);assert.equal(completeRaid(s),false);b.raid=null;
    }
  }
});
for(const balance of [undefined,117,121,128])test('V20.'+(balance??96)+' 八位首领跨两段后按当前一档增伤，攻击不会反推更高防御',()=>{
  const old=balance===undefined;
  for(const [i,id] of B.worldIds.entries()){
    const previous=B.v74WorldPower(id);
    for(const [pct,stage] of [[66,0],[65,1],[31,1],[30,2]]){
      const s=team(),m=begin(s,id,true);
      delete m.oath;delete m.legend;
      if(old){delete m.magic.balance;delete m.magic.kit.balance;m.magic.stats.critDmg+=10}
      else m.magic.balance=m.magic.kit.balance=balance;
      for(const u of m.team){u.atk=1;u.def=0;u.hp=u.max=1e8}
      m.hp=Math.floor(m.max*pct/100);m.teamDamage=m.team[0].dealt=m.max-m.hp;
      assert.equal(m.power,Math.round(previous*1.25));
      assert.equal(B.worldDefense(id),Math.round(previous*.9));
      let event;assert.ok(B.turn(G,s,false,e=>event=e));
      assert.equal(m.moves.reached,stage);
      // First counter has no round pressure, wolf howl or charge. A dragon's
      // natural rage and the tree guardian's support still apply independently.
      const attack=m.power*[1,1.25,old?1.5:1.55][stage];
      const extra=id===0?attack*(balance===128?.25:.26):id===2?1e8*.035:0;
      const expected=attack*(1+.18*m.phase)*(m.phase===2?.84*1.05:1.22*1.1)+extra;
      assert.equal(event.actors[event.reply].taken,Math.round(expected),i+' / '+pct);
      assert.deepEqual(reload(s),s);
    }
  }
});
test('旧档按首胜位图一次补齐，狼王位于最高位，清空或反复读档不会再发',()=>{
  const s=team();delete s.bonds.ores;s.bonds.victories=128|1|4|64;
  const t=reload(s);
  assert.deepEqual(t.bonds.ores,[8,8,0,8,0,0,0,8]);
  assert.deepEqual(reload(t),t);t.bonds.ores.fill(0);assert.deepEqual(reload(t).bonds.ores,zero());
  for(const bad of [null,[],Array(9).fill(0),only(1,-1),only(6,1.5),only(4,'8')]){
    t.bonds.ores=bad;assert.throws(()=>reload(t));
  }
});
test('旧局跨日续战保留旧攻击、旧奖励，首胜补锻材。新局使用新数值且不重复扣次',()=>{
  for(const rules of [74,75]){
    const s=team(),m=begin(s,8);
    if(rules===74){m.rules=74;m.power=128;delete m.oath;delete m.legend;delete s.bonds.ores}
    m.team[0].atk=1e6;
    G.advance(s,s.clock+2000);
    const t=reload(s),b=t.bonds;
    assert.equal(B.worldRemaining(t),3);assert.equal(b.raid.power,rules===74?128:160);
    assert.ok(B.turn(G,t));assert.equal(b.raid.status,1);assert.ok(b.raid.first);
    assert.deepEqual([b.medals,b.shards,b.ores[0]],rules===74?[8,2,8]:[11,4,16]);
    assert.equal(t.stones-s.stones,rules===74?0:1600);
    assert.equal(t.paths.iron-s.paths.iron,rules===74?0:8);
    assert.deepEqual(reload(t),t);b.raid=null;
    const next=begin(t,8);
    assert.equal(B.worldRemaining(t),2);assert.equal(next.power,160);assert.equal(next.max,107109);
    next.power=128;assert.throws(()=>reload(t));
  }
});
test('八件首领神装按境界解锁，每件只铸一次，材料足额才扣，余料只可折本件洗髓砂',()=>{
  const s=team(),x=s.paths,b=s.bonds;
  assert.deepEqual(X.bossGear.map(g=>g.iron),[600,1200,1800,2400,3000,3600,4200,4800]);
  assert.equal(X.bossGear.length,8);
  const names=['啸月狼牙剑','青帝回春佩','沧浪蛟鳞袍','南明离火戒','九幽蚀心佩','山河镇岳袍','烛阴流光戒','混沌天龙剑'];
  for(const [i,id] of B.worldIds.entries()){
    const cores=160+20*i,need=[24,30,36,42,48,54,60,72][i],iron=600*(i+1),z=i+2;
    const r=X.bossRecipe(s,i);
    assert.deepEqual([r.gear.name,r.boss,r.gear.cores,r.gear.need,r.gear.iron,r.zone.i],[names[i],id,cores,need,iron,z]);
    s.lv=B.bossLevel(id);x.cores[z]=cores;x.iron=iron;b.ores[i]=need;
    function reject(op){
      const before=structuredClone(s);assert.ok(X.act(s,op,i));assert.deepEqual(s,before);
    }
    for(const [obj,key] of [[x.cores,z],[x,'iron'],[b.ores,i],[s,'lv']]){
      obj[key]--;assert.equal(X.bossRecipe(s,i).ready,false);reject('huntForge');obj[key]++;
    }
    assert.equal(b.victories,0);assert.equal(X.bossRecipe(s,i).ready,true);reject('oreTrade');
    const count=s.gearCount,uid=s.uid,vault=s.vault.length;
    assert.match(X.act(s,'huntForge',i,()=>.4),/铸成/);
    const g=s.vault.at(-1);assert.equal(g.mark,undefined);
    assert.deepEqual([G.itemName(g),g.hunt,g.zone,g.slot,g.q,g.locked,g.forge,g.mods.length,g.id],
      [names[i],i,z,[0,2,1,3,2,1,3,0][i],5,true,0,5,uid]);
    assert.deepEqual([b.ores[i],x.cores[z],x.iron,s.stones,s.gearCount,s.vault.length],[0,0,0,10000,count+1,vault+1]);
    assert.deepEqual(reload(s),s);
    x.iron=iron;x.cores[z]=cores;b.ores[i]=need;reject('huntForge');
    assert.equal(G.equip(s,g.id),'');reject('huntForge');
    const sand=x.sand;b.ores[i]=15;
    assert.match(X.act(s,'oreTrade',i),/洗髓砂/);assert.equal(b.ores[i],7);assert.equal(x.sand,sand+24);
    reject('oreTrade');assert.deepEqual(reload(s),s);
  }
  assert.equal(G.divineCount(s),8);assert.ok(X.setCounts(s.equip).every(n=>!n));
  for(const change of [{hunt:8},{seal:0},{hunt:-1},{slot:2},{zone:0}]){
    const copy=structuredClone(s);Object.assign(copy.equip[0],change);assert.throws(()=>reload(copy));
  }
  s.vault.push({...s.equip[0],id:s.uid++});assert.throws(()=>reload(s));
});
test('首领页到战报和配方，区分预估与到账，首胜分列，铸造折砂后收起、重进不重复发放',()=>{
  const s=team();
  // A first victory completes the recipe with exactly one trade left.
  s.bonds.ores[0]=16;s.paths.cores[2]=160;s.paths.iron=700;
  const store={[key]:JSON.stringify(s)};
  let p=ui(store);
  const find=q=>p.document.querySelector(q);
  p.click('#worldHome');p.click('worldList');p.click('pickWorld',8);
  p.click('rewardList',8);
  const rows=p.document.querySelectorAll('#popup .yLootTable tbody tr');
  assert.equal(rows.length,7);
  assert.deepEqual([...rows[3].children].map(td=>td.textContent),['50%','4','800','4','4','3']);
  assert.deepEqual([...rows[6].children].map(td=>td.textContent),['击败','8','1,600','8','6','4']);
  p.click('#popup .cross');
  for(const trial of [true,false]){
    p.click(trial?'rehearse':'prep',8);
    assert.equal(find('#popup .yLootTable,#popup .yForgeGoal'),null);
    p.click(trial?'sim':'begin',8);watchRaid(p);
    const report=find('.yHuntLoot').textContent;
    assert.match(report,/碧瞳狼牙 ×8.*灵石 \+1,600.*玄铁 \+8.*勋章 \+6.*残页 \+4.*凤凰翎羽 ×1/s);
    assert.match(find('.yLootFirst').textContent,/碧瞳狼牙 ×8.*勋章 \+5.*苍林驭狼/);
    if(trial){
      assert.match(report,/预计奖励.*未发放/);p.click('finish');
      assert.deepEqual(resources(p.state()),resources(s));
      assert.equal(B.worldRemaining(p.state()),3);
    }else{
      assert.match(report,/首胜加奖/);assert.match(report,/碧瞳狼牙 32 \/ 24/);
      assert.deepEqual(resources(p.state()),[11600,708,11,4,2,...Array(4).fill(260),...only(0,32)]);
    }
  }
  p.click('[data-a="x-bossRecipe"][data-id="0"]');
  assert.match(find('.huntRecipe').textContent,/啸月狼牙剑.*铸后余 8.*赤霄精魄.*160 \/ 160.*铸后余 108/s);
  p.click('[data-a="x-huntForge"]');
  assert.equal(find('[data-a="x-huntForge"]'),null);
  p.click('[data-a="x-oreTrade"]');assert.ok(find('[data-a="x-oreTrade"]').disabled);
  const after=p.state();
  assert.deepEqual([after.vault[0].hunt,after.paths.cores[2],after.paths.sand,after.paths.iron,after.bonds.ores[0]],[0,0,28,108,0]);
  p=ui(store);p.click('#worldHome');assert.match(find('.yHuntLoot').textContent,/已铸成/);
  p.click('finish');p=ui(store);
  assert.equal(p.state().bonds.raid,null);assert.equal(B.worldRemaining(p.state()),2);
  assert.deepEqual(resources(p.state()),resources(after));assert.deepEqual(p.state().vault,after.vault);
});
test('未击败天龙的战报显示本体伤害档和下一档，关闭后保存实际收益',()=>{
  const s=team(),m=begin(s,6);m.teamDamage=m.team[0].dealt=Math.ceil(m.max/4);
  assert.ok(expireRaid(s));
  const store={[key]:JSON.stringify(s)},p=ui(store);
  p.click('#worldHome');
  const report=p.document.querySelector('.yHuntLoot').textContent;
  assert.match(report,/部分奖励.*混沌龙髓 ×3.*灵石 \+15,000.*玄铁 \+24.*勋章 \+16.*残页 \+2/s);
  assert.match(report,/50%.*4 份混沌龙髓.*20,000 灵石/);
  assert.doesNotMatch(report,/首胜加奖|凤凰翎羽/);p.click('finish');
  assert.deepEqual(resources(ui(store).state()),[25000,524,16,2,1,...Array(4).fill(252),...only(7,3)]);
});
