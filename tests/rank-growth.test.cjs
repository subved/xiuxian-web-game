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
      const scale=b<2.6 ? .8 : b<6.1 ? .9 : 1;
      const expected=round(Math.max(it.value,[8.5,4,48,5.5][i]*3.4*b)*scale);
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

test('仅前两图基础神装折减，成长追平，不改存档原值、词条、神通或强化倍率',()=>{
  const s=role(5),roll=()=>.5;
  const bamboo=G.makeRelic(s,0,0,roll),moon=G.makeRelic(s,1,0,roll);
  const red=G.makeRelic(s,2,0,roll),wolf=G.huntRelic(s,0,roll);
  const star={...G.makeRelic(s,1,3,roll,true),star:true};
  const old=structuredClone([bamboo,moon,red,wolf,star]);
  assert.deepEqual([bamboo,moon,red,wolf,star].map(g=>G.boost(s,g)),[36,68,176,176,49]);
  for(const lv of [0,5,12,21,80]){
    s.lv=lv;
    const power=R.rankPower(lv);
    for(const [g,discount] of [[bamboo,lv<=5 ? .8 : lv===12 ? .9 : 1],[moon,lv<=12 ? .9 : 1],[red,1],[wolf,1]]){
      const raw=Math.max(g.value,8.5*3.4*power)*discount;
      for(const [level,k] of [[0,1],[5,1.15],[12,2.42],[20,2.9],[21,2.91]])
        assert.equal(G.boost(s,g,level),round(raw*k));
    }
  }
  assert.equal(G.boost(s,bamboo),G.boost(s,red));
  assert.deepEqual([bamboo,moon,red,wolf,star],old);
});
