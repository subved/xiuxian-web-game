'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const {orders}=require('./arts-balance.cjs');
const reload=s=>G.restore(JSON.stringify(s));
function caster(ids,lv=80){
  const s=role(lv);G.join(s,0);s.known.fill(5);s.active=ids.slice();return s;
}
const unit={hp:800,max:1000,atk:100};
const cast=(book,u=unit)=>G.raidCast(book,u,9000,10000,false);
test('所有双、三功法顺序都能轮转，流光不会挤掉第三格。所有连招双向可用',()=>{
  const all=orders(),s=caster([]);
  assert.equal(new Set(all.map(ids=>ids.join())).size,14400);
  assert.equal(all.filter(ids=>ids.length===2).length,600);
  for(const ids of all){
    s.active=ids;const book=G.partyArts(s);
    for(const id of ids)assert.equal(cast(book).id,id);
  }
  const ids=[1,4,7,10,13];
  assert.equal(Object.keys(G.duos).length,10);
  for(const a of ids)for(const b of ids)if(a!==b){
    s.active=[a,b];const book=G.partyArts(s);cast(book);
    const [label]=G.duo(G.spells[a].school,G.spells[b].school);
    assert.ok(cast(book).notes.includes(label),label);
  }
});
test('同源只影响前两格，灵刺限额、雷印提前破防、碎冰和灼烧专长生效',()=>{
  const book=ids=>G.partyArts(caster(ids));
  const wood=book([5,3,18]),full={...unit,hp:1000};
  const burst=cast(wood,full),low=cast(book([5,3,18]),{...unit,hp:1});
  assert.ok(burst.notes.includes('灵刺'));assert.ok(!low.notes.includes('灵刺'));
  assert.ok(Math.abs(burst.extra-low.extra-100*3.4)<1e-6);
  const earth=book([6,7,8]);cast(earth);assert.ok(cast(earth).notes.includes('雷印破防'));
  const water=book([9,10,11]);cast(water);assert.ok(cast(water).notes.includes('碎冰'));
  const fire=book([14,13,24]);cast(fire);
  assert.equal(fire.ember.damage,Math.round(unit.atk*(Math.round(G.spells[14].burn*fire.factors[14]/10*1.2+1e-8)/100)));
  const metal=book([16,2,0]);
  assert.ok(G.raidCast(metal,unit,5000,10000,false).notes.includes('决胜'));
  assert.equal(G.resonance([0,1]).power,1.05);assert.equal(G.resonance([0,3]).damage,1.10);
});
test('流光不改变技能冷却，盘根不叠盾，反复续燃有上限',()=>{
  const book=G.partyArts(caster([1,10,0]));cast(book);cast(book);
  assert.equal(book.cd[1],G.spells[1].cd-1);assert.equal(book.cd[10],G.spells[10].cd);
  const root=G.partyArts(caster([3,6,7]));cast(root);cast(root);
  assert.equal(root.weave.shell,50);
  const burn=G.partyArts(caster([12,3]));
  for(let i=0;i<50;i++){
    burn.cd.fill(8);burn.cd[i%2?3:12]=0;cast(burn);
    assert.ok(burn.ember.damage<=200);
  }
});
test('推荐搭配不跨越学习和筑基要求，不消耗资源，配装方案与出战快照保留',()=>{
  const s=caster([0,1],8);s.known.fill(0);s.known[0]=s.known[1]=1;
  const before=structuredClone(s);
  for(const id of [5,-1,99,1.5])assert.ok(G.useArtSet(s,id));
  assert.deepEqual(s,before);
  s.lv=18;assert.ok(G.useArtSet(s,5));s.known.fill(1);G.Plans.save(s,0);
  const gold=s.stones,known=s.known.slice(),book=G.partyArts(s);
  for(let i=0;i<G.artSets.length;i++){
    assert.equal(G.useArtSet(s,i),'');assert.deepEqual(reload(s).active,G.artSets[i][2]);
    assert.equal(s.stones,gold);assert.deepEqual(s.known,known);
    assert.deepEqual(s.plans[0].skills,[0,1]);assert.deepEqual(book.active,[0,1]);
  }
});
test('功法页可预览十种连招、查看未学功法、直接装配与换位',()=>{
  const s=caster([0,1,2]);s.known[24]=0;
  const p=ui({[key]:JSON.stringify(s)}),pop=p.document.querySelector('#popup');
  p.click('#nav-spells');p.click('[data-a=artSets]');
  assert.equal(pop.querySelectorAll('.artSet').length,8);assert.match(pop.textContent,/赤霄殿 · 未学/);
  p.click('[data-a=useArtSet][data-id="5"]');assert.deepEqual(p.state().active,[3,9,5]);
  p.click('[data-a=elements]');assert.equal(pop.querySelectorAll('.artsRule').length,15);
  assert.match(pop.textContent,/水生木/);assert.match(pop.textContent,/盘根/);
  p.click('[data-a=close]');p.click('[data-a=skill][data-id="0"]');
  assert.match(pop.textContent,/流光/);assert.match(pop.textContent,/截脉/);
});
test('旧雷狱战斗保留原始属性，大荒泽久战时敌方回复和护盾衰减，读档不重置',()=>{
  const s=caster([3,4,5]);s.clears.fill(3);s.paths.depths.fill(3);
  assert.equal(G.start(s,9,1),'');const b=s.run;
  b.rules=56;b.w=G.zones[9].mobs.length-1;b.enemy=G.foe(b).hp;
  assert.ok(b.enemy>G.foe({...b,rules:57}).hp);
  assert.deepEqual(reload(s).run,b);
  const t=caster([]);t.clears.fill(3);assert.equal(G.start(t,6),'');
  const x=t.run;x.w=G.zones[6].mobs.length-1;x.turn=19;x.enemy=G.foe(x).hp;
  assert.equal(G.marshRecovery(x),1);G.beat(t,()=>.5);
  assert.equal(x.ward,Math.round(G.foe(x).hp*.03));
  assert.equal(G.marshRecovery(reload(t).run),.5);
  x.turn=31;delete x.ward;x.enemy=G.foe(x).hp;G.beat(t,()=>.5);
  assert.equal(x.ward,undefined);assert.equal(G.marshRecovery(reload(t).run),0);
  x.turn=33;const hp=x.enemy,e=G.beat(t,()=>.5);assert.equal(x.enemy,Math.max(0,hp-e.damage));
});
test('新战条件增伤、相克和燃尽按整五档生效，旧快照仍按开战时的档位结算',()=>{
  const u={...unit,atk:1000};
  for(const version of [128,121,117,undefined]){
    const current=version===128;
    function book(ids){
      const f=G.partyArts(caster(ids));
      if(!current)f.balance=f.kit.balance=version;
      f.factors.fill(1000);
      return f;
    }
    const damage=(id,hp,burn=false)=>{
      const f=book([id]);
      if(burn)f.ember={damage:100,turns:1};
      return G.raidCast(f,u,hp,10000,false).extra;
    };
    const near=(v,expected)=>assert.ok(Math.abs(v-expected)<1e-7,version+' · '+v+' / '+expected);
    const wind=version?2400:2420,fire=version?2900:2920;
    near(damage(15,5000),wind);
    near(damage(15,5001),wind*(current?1.20:1.22));
    near(damage(16,5001),4350);
    near(damage(16,5000),4350*(current?1.30:1.32));
    near(damage(13,5000),fire);
    // The existing tick and the first fire mark explosion stay outside the bonus.
    near(damage(13,5000,true),100+350+fire*(current?1.40:1.42));
    const fireLotus=book([14]);cast(fireLotus,u);
    assert.deepEqual(fireLotus.ember,{damage:current?450:460,turns:2});
    for(const info of [{boss:true},{boss:false,elite:true}]){
      const counter=G.raidCast(book([0,3]),u,9000,10000,false,info);
      near(counter.extra,1550*(current?1.10:1.09));
      assert.equal(counter.arts.link.damage,current?1.10:1.09);
      assert.match(counter.arts.link.effect,current?/\+10%/:/\+9%/);
    }
    const empty=book([3,13]);cast(empty,u);
    assert.ok(cast(empty,u).notes.includes('燃尽'));
    assert.deepEqual(empty.ember,{damage:current?240:264,turns:2});
  }
});
test('燃尽只封顶增幅，低伤正常增长，达到上限或超限时只刷新两回合',()=>{
  const u={...unit,atk:1000};
  for(const [tick,expected] of [[1000,1200],[1800,2000],[2000,2000],[3276,3276]]){
    for(const turns of [1,2]){
      const book=G.partyArts(caster([5]));
      book.weave={last:4,prev:14};book.ember={damage:tick,turns};
      const event=cast(book,u);
      assert.ok(event.notes.includes('灼烧 '+tick)&&event.notes.includes('燃尽'));
      assert.deepEqual(book.ember,{damage:expected,turns:2});
      for(let i=1;i<=2;i++){
        const next=cast(book,u);
        assert.equal(next.id,undefined);assert.ok(next.notes.includes('灼烧 '+expected));
      }
      assert.equal(book.ember,undefined);
    }
  }
});
test('木接火同时点燃时保留更高灼烧，非燃尽仍按原规则替换',()=>{
  for(const last of [1,0]){
    const book=G.partyArts(caster([12]));
    book.ember={damage:3276,turns:1};book.weave={last,prev:last?5:0};
    const u={...unit,atk:1000};cast(book,u);
    const normal=Math.round(u.atk*(Math.round(G.spells[12].burn*book.factors[12]/10+1e-8)/100));
    assert.deepEqual(book.ember,{damage:last?3276:normal,turns:2});
  }
  const book=G.partyArts(caster([24]));
  book.ember={damage:1000,turns:1};book.weave={last:1,prev:5};book.factors[24]=6000;
  cast(book,{...unit,atk:1000});assert.deepEqual(book.ember,{damage:3000,turns:2});
});
test('秘境高伤续燃可中途读档，离线与在线保持一致',()=>{
  const s=require('./endgame.cjs').endgame(1);s.active=[5];
  assert.equal(G.start(s,9,3),'');
  const b=s.run;b.w=G.zones[9].mobs.length-1;b.enemy=G.foe(b).hp;
  const tick=G.stats(s).atk*3;b.ember={damage:tick,turns:1};b.weave={last:4,prev:14};
  const t=reload(s);G.setSpeed(s,1);G.setSpeed(t,1);
  G.advance(s,s.clock+G.turnMs,()=>.5);
  G.advance(t,t.clock+G.turnMs,()=>.5,{offline:true});
  assert.deepEqual(s.run.ember,{damage:tick,turns:2});assert.deepEqual(reload(s).run,t.run);
});
test('流光双向凝剑，冷却仅自然递减，封招不消耗，下一次普攻只追击一次',()=>{
  for(const ids of [[1,21,2],[21,1,22],[0,9],[9,0]]){
    const book=G.partyArts(caster(ids));
    assert.equal(cast(book).id,ids[0]);
    const cast2=cast(book);assert.equal(cast2.arts.chain,'03');
    assert.equal(book.cd[ids[0]],G.spells[ids[0]].cd-1);
    assert.equal(book.weave.echo,true);
    if(ids.length===3){
      const third=cast(book);assert.equal(third.id,ids[2]);assert.ok(!third.arts.chain);
      assert.equal(book.weave.echo,true);
      const skip=G.raidCast(book,unit,9000,10000,true);assert.equal(skip.extra,0);assert.ok(book.weave.echo);
    }
    const basic=cast(book);assert.equal(basic.id,undefined);
    assert.equal(basic.arts.chain,'echo');assert.ok(basic.notes.includes('剑影追击'));
    assert.ok(Math.abs(basic.extra-unit.atk*1.8)<1e-7);
    assert.equal(book.weave.echo,undefined);
    book.cd.fill(2);assert.equal(cast(book).extra,0);
  }
});
test('十五种合参只在对应的功法和敌人上生效，连招可由第三格触发',()=>{
  const all=new Set();
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const ids=[i*3,j*3+1],link=G.resonance(ids),book=G.partyArts(caster(ids));
    const first=cast(book),second=cast(book);
    for(const [k,v] of [first,second].entries()){
      const active=link.kind!=='grow'||link.to===G.spells[ids[k]].school;
      assert.deepEqual(v.arts.link,active?link:undefined);
      if(active)all.add(v.arts.link.name);
    }
    assert.equal(second.arts.chain,i===j?undefined:[i,j].sort().join(''));
  }
  assert.equal(all.size,15);
  const s=caster([0,3,9]);s.clears.fill(1);G.start(s,4);
  const first=G.beat(s,()=>.5);assert.equal(first.arts.link,undefined);
  const b=G.partyArts(s);cast(b);cast(b);const third=cast(b);
  assert.equal(third.arts.link,undefined);assert.equal(third.arts.chain,'13');
  for(const id of [12,13]){
    const steam=G.partyArts(caster([id,9]));cast(steam);const v=cast(steam);
    assert.equal(v.arts.chain,'34');assert.equal(!!v.arts.hot,id===12);
  }
});
test('剑影可跨存档，离线追击与在线相同，换敌时清除，旧版连招状态可读',()=>{
  const s=require('./endgame.cjs').endgame(1);s.active=[1,21,2];
  assert.equal(G.start(s,9,3),'');G.setSpeed(s,1);
  const b=s.run;b.w=G.zones[9].mobs.length-1;b.enemy=G.foe(b).hp;
  G.beat(s,()=>.5);const second=G.beat(s,()=>.5);
  assert.equal(second.arts.chain,'03');assert.ok(b.weave.echo);
  const t=reload(s),other=reload(s);
  assert.equal(G.beat(other,()=>.5).skill,'斩月式');
  const hit=G.beat(other,()=>.5);assert.equal(hit.arts.chain,'echo');assert.equal(hit.skill,'普攻');
  assert.match(hit.combo,/剑影追击/);
  G.advance(s,s.clock+2*G.turnMs,()=>.5);G.advance(t,t.clock+2*G.turnMs,()=>.5,{offline:true});
  assert.deepEqual(reload(s).run,t.run);
  assert.ok(!s.run.weave.echo);
  const legacy=reload(s);legacy.run.weave={last:3,prev:21,used:true};
  assert.deepEqual(reload(legacy).run.weave,legacy.run.weave);
  const bad=reload(s);bad.run.weave.echo=2;assert.throws(()=>reload(bad));
  b.w=0;b.between=1;b.enemy=0;b.weave.echo=true;G.beat(s,()=>.5);
  assert.equal(b.w,1);assert.equal(b.weave,undefined);
});
