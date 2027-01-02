'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs');
const R=G.Road,round=Math.round;

test('九境共用九重档位，主角基础属性和四种神装只在最终结算取整',()=>{
  const s=role(0);s.fate.root=2;
  const items=G.slots.map((_,i)=>G.makeRelic(s,0,i,()=>.5));
  for(let lv=0;lv<=80;lv++){
    s.lv=lv;
    const pct=[100,110,120,135,145,155,180,190,215][lv%9];
    const b=1.099**(9*Math.floor(lv/9))*pct/100;
    assert.equal(R.rankPercent(lv),pct);
    const {atk,def,hp,critDmg}=G.stats(s);
    assert.deepEqual([atk,def,hp,critDmg],[round(22*b),round(5*b),round(175*b),150],G.rank(lv));
    items.forEach((it,i)=>{
      const pct=lv<11?75:lv<20?85:95;
      const expected=round([8.5,4,52.8,5.5][i]*3.4*b*pct/100);
      assert.equal(G.boost(s,it),expected,G.rank(lv)+' '+G.slots[i]);
    });
    if(lv)assert.ok(R.rankPower(lv)>R.rankPower(lv-1));
  }
});

test('80 档静修按整数分钟基础叠加灵根，保留旧修为需求、毫秒余量和圆满上限',()=>{
  const {prices}=require('./xp-curve.cjs');
  const s=role(0);s.fate.grade=0;s.auto=false;
  for(let lv=0;lv<80;lv++){
    s.lv=lv;s.xp=.000013;
    const realm=Math.floor(lv/9),step=[3,9,8,10,12,14,16,18,19][realm];
    const base=[30,87,223,364,538,746,988,1264,1576][realm]+step*(lv%9)+(lv>=4&&lv<=8?2:0);
    assert.equal(R.baseMinute(lv),base);
    assert.equal(G.need(lv),prices[lv]);
    const rate=round(base/60*1100)/1000;
    assert.equal(G.rate(s),rate);
    const t=structuredClone(s);
    G.advance(s,s.clock+60001,()=>.5,{offline:true});
    for(const ms of [10,49991,10000])G.advance(t,t.clock+ms,()=>.5);
    assert.equal(s.xp,t.xp);assert.equal(round(s.xp*1e6),13+round(rate*1000)*60001);
  }
  s.lv=80;assert.equal(R.baseMinute(80),0);assert.equal(G.rate(s),0);
});

test('下一重预览和实得属性一致，突破和满级有明确提示，查看不消耗修为',()=>{
  for(const lv of [2,5,7,8,54,79,80]){
    const s=role(lv),p=ui({[key]:JSON.stringify(s)}),orig=p.state();
    p.click('#rate');
    const text=p.document.querySelector('#practiceBody').textContent;
    if(lv===80)assert.doesNotMatch(text,/升至/);
    else{
      const next=structuredClone(orig);next.lv++;
      const m=G.stats(next);
      assert.ok(text.includes('升至'+G.rank(lv+1)));
      for(const k of ['atk','def','hp'])assert.ok(text.includes('→ '+m[k].toLocaleString('en-US')));
      if(lv===8)assert.match(text,/新境为基准/);
      if(lv===79)assert.match(text,/圆满后停止静修/);
    }
    assert.deepEqual(p.state(),orig);
  }
});

test('12 种毒击按90%攻击加2%气血，老战斗继续用88%，其余招式不受影响',()=>{
  assert.equal(G.monsterSkills.filter(x=>x[1].includes('毒伤')).length,12);
  for(const z of G.zones)for(let w=0;w<z.mobs.length;w++){
    const b={z:z.i,w},now=G.moveFor(b);
    for(const balance of [121,128])assert.deepEqual(G.moveFor({...b,fighter:{balance}}),now);
    for(const fighter of [{balance:117},{}]){
      const old=G.moveFor({...b,fighter});
      if(now[1].includes('毒伤')){
        assert.deepEqual(now.slice(2),[.9,0,.02]);
        assert.deepEqual(old.slice(2),[.88,0,.02]);
      }else assert.deepEqual(old,now);
    }
  }
});

test('十处秘境、八件首领神装和星戒在九境各重同部位同主属性，强化始终最后计算',()=>{
  const s=role(0),roll=()=>.5;
  const found=G.zones.flatMap(({i})=>G.slots.map((_,j)=>G.makeRelic(s,i,j,roll)));
  const items=[...found,...G.X.bossGear.map((_,i)=>G.huntRelic(s,i,roll)),
    {...G.makeRelic(s,1,3,roll,true),value:49,star:true}];
  // Mimic pre-20.176 receipts, including the strongest ninth-realm drop.
  for(const g of found)g.value=round([8.5,4,48,5.5][g.slot]*G.zones[g.zone].scale*3.4);
  const old=structuredClone(items);
  for(let lv=0;lv<=80;lv++){
    s.lv=lv;
    const pct=lv<11?75:lv<20?85:95;
    for(const g of items){
      const raw=[8.5,4,52.8,5.5][g.slot]*3.4*R.rankPower(lv)*pct/100;
      for(const [level,k] of [[0,1],[5,1.15],[12,2.42],[20,2.9],[21,2.96],[30,3.5]]){
        assert.equal(G.boost(s,g,level),round(raw*k));
      }
    }
  }
  assert.deepEqual(items,old);
});

test('神装玉佩气血提高 10%，旧佩和两件首领佩同样生效，仙品玉佩保持原值',()=>{
  const s=role(50),roll=()=>.5;
  const set=G.makeGear(s,6,2,4,roll);
  assert.equal(set.value,round(48*230*2.52*1.05));
  const raw=48*3.4*R.rankPower(s.lv)*.95;
  const old={...G.makeRelic(s,0,2,roll),value:round(raw),forge:12,mark:3,forgeFails:5};
  s.equip[2]=old;
  const restored=G.restore(JSON.stringify(s));
  assert.deepEqual(restored.equip[2],old);
  for(const g of [restored.equip[2],G.makeRelic(s,6,2,roll),G.huntRelic(s,1,roll),G.huntRelic(s,4,roll)]){
    if(g!==restored.equip[2])assert.equal(g.value,round(raw*1.1));
    assert.equal(G.boost(restored,g,12),round(raw*1.1*2.42));
  }
  assert.equal(G.boost(restored,set,12),round(set.value*2.42));
});

test('旧神装换上后随主角升重，读档保留原有词条、强化、保底和掉落记录',()=>{
  const s=role(10);
  const sword=s.equip[0]={...G.makeRelic(s,0,0,()=>.5),value:29,forge:18,mark:5,forgeFails:7};
  const t=G.restore(JSON.stringify(s));
  assert.deepEqual(t.equip[0],sword);
  assert.equal(G.boost(t,sword,0),56);
  const quote=G.Temper.quote(t,sword);
  t.lv=11;
  assert.equal(G.boost(t,sword,0),69);
  assert.deepEqual(G.Temper.quote(t,sword),quote);
  assert.deepEqual(t.equip[0],sword);
});
