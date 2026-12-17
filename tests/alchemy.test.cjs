'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs'),{X}=G;
const reload=s=>G.restore(JSON.stringify(s)),min=60000;

test('三张基础丹方均需灵草与灵石，单炼、十炉、缺料与非法数量',()=>{
  for(let id=0;id<3;id++){
    const s=role(),cost=[65,95,110][id];
    const one=structuredClone(s);
    for(let j=0;j<10;j++)assert.equal(G.craft(one,id),'');
    assert.equal(G.craft(s,id,10),'');assert.deepEqual(one,s);
    assert.equal(s.paths.herbs,470);assert.equal(s.stones,10000-cost*10);assert.equal(s.crafted,10);
    for(const n of [0,-1,1.5,2,11,NaN])assert.ok(G.craft(s,id,n));
    assert.deepEqual(one,s);
    s.paths.herbs=29;let old=structuredClone(s);
    assert.match(G.craft(s,id,10),/灵草不足/);assert.deepEqual(s,old);
    s.stones=cost-1;old=structuredClone(s);
    assert.match(G.craft(s,id),/灵石不足/);assert.deepEqual(s,old);
  }
});
test('十炉确认时再次核对库存，取消、改价与再次确认都不会重复扣料',()=>{
  const s=role();s.paths.build[3]=5;s.paths.herbs=30;s.paths.autoPill=0;
  s.paths.minutes=4;s.paths.rest=59000;
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#app header [data-a=pills]');p.click('#sheet [data-a=askCraft][data-id="1"]');
  assert.match(p.document.getElementById('popup').textContent,/灵草 ×30.+灵石 ×950/);
  p.click('#popup .cross');assert.equal(p.state().stones,s.stones);
  p.click('#sheet [data-a=askCraft][data-id="1"]');
  p.step(1000);
  p.click('#popup [data-a=craftTen]');
  assert.equal(p.state().paths.herbs,24);assert.equal(p.state().pills[1],1);
  assert.equal(p.state().stones,s.stones);assert.equal(p.state().crafted,2);
});
test('三种火候与五阶丹道的概率归一，文火只出上品，武火失败不计入成丹',()=>{
  const s=role(),x=s.paths;
  for(let lv=1;lv<=10;lv++)for(const [tier,n] of [0,30,150,600,2000].entries()){
    x.build[3]=lv;s.crafted=n;
    assert.equal(X.alchemyRank(s).tier,tier);
    for(const fire of [0,1,2]){
      X.act(s,'fire',fire);
      const {chance,quality}=X.brewOdds(s);
      assert.ok(quality.every(v=>v>=0));assert.equal(quality.reduce((u,v)=>u+v),100);
      assert.equal(chance,[X.success(x),Math.min(100,X.success(x)+20),X.success(x)-15][fire]);
      assert.equal(quality[2],fire===1?0:8+lv+2*tier+(fire===2?30:0));
    }
  }
  X.act(s,'fire',1);assert.match(X.act(s,'brewTen',3,()=>.99),/不足/);
  x.wisdom=600;
  assert.match(X.act(s,'brewTen',3,()=>.99),/上品10/);
  assert.deepEqual([x.herbs,x.fruit,x.wisdom,x.medicine[10]],[230,100,0,10]);
  X.act(s,'fire',2);
  assert.match(X.act(s,'brew',0,()=>.9),/损毁/);
  assert.equal(x.herbs,224);assert.equal(s.crafted,2010);
});
test('连炼途中升阶，下炉立即享受新的极品率，单炉与十炉结果一致',()=>{
  const s=role();s.crafted=29;s.paths.build[3]=10;
  const other=structuredClone(s);
  X.act(s,'brewTen',1,()=>.19);
  for(let j=0;j<10;j++)X.act(other,'brew',1,()=>.19);
  assert.deepEqual(s,other);assert.deepEqual(s.paths.medicine.slice(3,6),[0,1,9]);
});
test('金丹期解锁破妄和玄甲，同种续时，一攻一守可同时生效，到期独立',()=>{
  const s=role(17),x=s.paths;x.build[3]=10;
  const old=structuredClone(s);
  for(const i of [3,4])assert.match(X.act(s,'brew',i),/未达/);
  assert.deepEqual(s,old);
  s.lv=18;
  for(const i of [3,4])X.act(s,'brew',i,()=>0);
  const base=G.stats(s);
  assert.equal(X.drink(s,11),'');assert.equal(G.stats(s).crit,base.crit+10);
  x.medicine[9]=1;assert.equal(X.drink(s,9),'');
  assert.equal(x.effects[3]-s.clock,40*min);
  assert.equal(X.drink(s,14),'');assert.ok(G.stats(s).def>base.def);
  assert.equal(G.stats(s).crit,base.crit+10);assert.deepEqual(reload(s),s);
  G.advance(s,s.clock+30*min);assert.equal(G.stats(s).def,base.def);
  assert.equal(G.stats(s).crit,base.crit+10);
  G.advance(s,s.clock+10*min);assert.equal(G.stats(s).crit,base.crit);
});
test('自动炼丹先收后炼，保留灵草且不超过目标，离线分段与停炉一致',()=>{
  const s=role(),x=s.paths;x.build[0]=4;x.build[3]=10;x.herbs=31;
  X.act(s,'herbReserve',1);X.act(s,'pillTarget',1);X.act(s,'autoBrew',2);
  const t=reload(s);
  G.advance(s,s.clock+5*min);assert.equal(x.herbs,32);assert.equal(s.pills[1],2);
  for(let j=1;j<12;j++)G.advance(s,s.clock+5*min,()=>.25);
  G.advance(t,t.clock+60*min,()=>.25,{offline:true});
  assert.deepEqual(reload(s).paths,t.paths);assert.equal(t.paths.herbs,46);
  assert.equal(s.pills[1],12);assert.equal(t.crafted,11);assert.equal(t.stones,s.stones);
  G.consume(t,1);G.advance(t,t.clock+5*min);
  assert.equal(t.pills[1],12);assert.equal(t.crafted,12);
  X.act(t,'autoBrew',0);G.consume(t,1);G.advance(t,t.clock+5*min);
  assert.equal(t.pills[1],11);assert.equal(t.crafted,12);
});
test('旧九格库存原位扩展，时钟回拨保留续服，拒绝冲突药效和损坏字段',()=>{
  const s=role(),x=s.paths;x.medicine=[0,1,2,3,4,5,6,7,8];x.effects=[s.clock+min,0,s.clock+2*min];
  const t=reload(s);assert.deepEqual(t.paths.medicine,[...x.medicine,0,0,0,0,0,0]);
  assert.deepEqual(t.paths.effects,[...x.effects,0,0]);assert.deepEqual(reload(t),t);
  G.consume(t,0);G.reserveDose(t);G.syncSavedClock(t,t.clock-1000);
  assert.equal(t.buffs[0]-t.clock,5*min);assert.deepEqual(reload(t),t);
  for(const patch of [{fire:3},{herbReserve:-1},{pillTarget:1.5},{effects:[0,0,0,-1,s.clock+2]},{pausedPills:{2:60000}},{pausedPills:{5:-1}},{medicine:[1]}]){
    const v=structuredClone(t);Object.assign(v.paths,patch);assert.throws(()=>reload(v));
  }
  for(const v of [0,-1,1.5,289])assert.throws(()=>reload({...t,queuedPills:v}));
});
test('聚灵丹不跳调息，待服不重复扣库存，主动取回和修为已足均退还',()=>{
  const s=role();s.pills[0]=12;
  G.consume(s,0);const xp=s.xp;
  for(let j=0;j<6;j++)assert.equal(G.reserveDose(s),'');
  assert.equal(s.xp,xp);assert.equal(s.pills[0],5);assert.ok(G.consume(s,0));
  const t=reload(s);
  G.advance(t,t.clock+5*min-1);assert.equal(t.queuedPills,6);
  const before=t.xp;
  G.advance(t,t.clock+1);
  assert.ok(Math.abs(t.xp-before-G.instant(t,60)-G.rate(t)/1000)<.000001);
  assert.equal(t.queuedPills,5);assert.equal(t.pills[0],5);
  assert.equal(G.returnDoses(t),5);assert.equal(G.returnDoses(t),0);
  assert.equal(t.pills[0],10);assert.equal(t.buffs[0]-t.clock,5*min);
  s.lv=79;s.xp=G.need(s.lv)-1;G.advance(s,s.clock+1000);
  assert.equal(s.queuedPills,undefined);assert.equal(s.pills[0],11);
});
test('聚灵丹整日续服上限，服完不动新掉落的丹药，长离线与分段一致',()=>{
  const s=role();s.pills[0]=400;G.consume(s,0);
  for(let i=0;i<G.doseLimit;i++)assert.equal(G.reserveDose(s),'');
  assert.ok(G.reserveDose(s));assert.equal(s.pills[0],111);
  const t=reload(s);G.advance(s,s.clock+2*G.CAP,()=>.3,{offline:true});
  for(let j=0;j<3;j++)G.advance(t,t.clock+G.CAP/3,()=>.3,{offline:true});
  assert.equal(t.xp,s.xp);assert.equal(s.pills[0],111);assert.equal(s.queuedPills,undefined);
  assert.equal(t.queuedPills,undefined);assert.deepEqual(reload(s),s);
});
test('修速明细计入续服与强弱药效接续，预计与实际精确到毫秒',()=>{
  for(const seconds of [100,330,600,935,1262,1980,2879,4000]){
    const s=role();s.pills[0]=14;s.paths.medicine[1]=1;G.consume(s,0);
    for(let i=0;i<10;i++)G.reserveDose(s);
    G.consume(s,2);X.drink(s,1);
    s.xp=G.need(s.lv)-seconds*G.forecast(s).permanent;
    const time=G.forecast(s).wait;
    G.advance(s,s.clock+time-1);assert.ok(!G.ready(s),seconds+' 秒时过早达标');
    G.advance(s,s.clock+1);assert.ok(G.ready(s),seconds+' 秒时未达标');
  }
});
function hands(s){
  const timers=new Map();
  const p=ui({[key]:JSON.stringify(s)},undefined,0,undefined,undefined,{
    setTimeout(fn,ms){timers.set(fn,ms);return fn},
    clearTimeout(id){timers.delete(id)}
  });
  const b=id=>p.document.querySelector('#sheet [data-dose="'+id+'"]');
  const fire=(id,type)=>{
    const event=new p.document.defaultView.Event(type,{bubbles:true});
    Object.assign(event,{pointerId:5,detail:1,button:0,clientX:12,clientY:8});
    b(id).dispatchEvent(event);
  };
  function advance(times){
    for(let j=0;j<times;j++){
      const fn=[...timers.keys()].find(f=>[380,190,105].includes(timers.get(f)));
      if(!fn)return j;
      timers.delete(fn);fn();
    }
    return times;
  }
  p.click('#app header [data-a=pills]');
  return {...p,b,fire,advance};
}
test('长按服丹跨越药效刷新与收成，松手后的浏览器点击不多吃，短按与取消独立',()=>{
  const s=role();s.pills[1]=30;s.paths.minutes=4;s.paths.rest=59000;s.paths.build[0]=1;
  const p=hands(s);
  p.fire(1,'pointerdown');p.fire(1,'pointerup');p.fire(1,'click');
  assert.equal(p.state().pills[1],29);
  p.fire(1,'pointerdown');assert.equal(p.advance(3),3);p.step(1000);
  assert.equal(p.advance(3),3);p.fire(1,'pointerup');p.fire(1,'click');
  assert.equal(p.advance(1),0);assert.equal(p.state().pills[1],23);
  assert.equal(p.state().buffs[1],s.clock+70*min);assert.equal(p.state().paths.herbs,501);
  p.fire(1,'pointerdown');p.advance(2);p.fire(1,'pointercancel');assert.equal(p.advance(1),0);
  assert.equal(p.state().pills[1],21);
  p.fire(0,'pointerdown');assert.equal(p.advance(9),2);assert.equal(p.state().queuedPills,1);
  p.click('#sheet [data-a=takeBack]');assert.equal(p.state().pills[0],1);
});
test('药效管理长按只用同名丹，自动按品质接续，指定品质用尽和切页就停',()=>{
  const s=role();s.paths.medicine.splice(0,6,3,1,2,8,3,5);
  const p=hands(s);
  p.click('#sheet [data-a=pillTab][data-id="1"]');
  p.click('#sheet [data-a=danGrade][data-id="2"]');
  p.fire(3,'pointerdown');assert.equal(p.advance(10),2);
  assert.deepEqual(p.state().paths.medicine.slice(0,3),[3,1,0]);
  p.click('#sheet [data-a=danGrade][data-id="2"]');
  p.click('#sheet [data-a=pillTab][data-id="3"]');
  p.fire(3,'pointerdown');assert.equal(p.advance(10),4);
  assert.equal(p.state().paths.effects[0]-s.clock,110*min);
  assert.deepEqual(p.state().paths.medicine.slice(0,6),[0,0,0,8,3,5]);
  p.fire(4,'pointerdown');p.advance(2);
  p.click('#nav-home');assert.equal(p.advance(4),0);
  assert.equal(p.state().paths.medicine[5],3);
});
