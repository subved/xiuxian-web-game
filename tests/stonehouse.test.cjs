'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const Q=G.X.quarry,art=require('../stone-art.js').YunStoneArt;
function player(lv=45){
  const s=role(lv);s.stones=200000;return s;
}
const reload=s=>G.restore(G.packSave(JSON.stringify(s)));
function buy(s,kind=1,size=1,window=.99,core=.1,save){
  let calls=0;
  const result=Q.buy(s,kind,size,Q.quote(s,kind,size),()=>calls++?core:window,save);
  if(!result)assert.equal(calls,2);
  return result;
}
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
test('3 类原石 × 3 种结构共 114 种开窗决策，返还率均为 95%，盈利率不高于 64%',()=>{
  let strategies=0,best=0,recover=0;
  for(const [kind,type] of Q.types.entries()){
    const choices=type.grades.map((g,row)=>{
      const all=[[ [100,g.quote] ],
        [[g.chance,g.win],[g.refund,100],[100-g.chance-g.refund,g.loss]]];
      if(g.cover)all.push([[g.chance,g.cover.win],[100-g.chance,g.cover.loss]]);
      for(const payouts of all){
        assert.equal(payouts.reduce((a,[prob])=>a+prob,0),100);
        assert.equal(payouts.reduce((a,[prob,value])=>a+prob*value,0),g.quote*100);
      }
      return all;
    });
    for(const [r,w] of type.weights.entries()){
      assert.equal(w.reduce((a,b)=>a+b),1000);
      if(r===1)assert.deepEqual(type.grades.map(g=>g.weight),w.map(n=>n/10));
      for(const a of choices[0])for(const b of choices[1])for(const c of choices[2]){
        const stats=f=>[a,b,c].reduce((v,out,i)=>v+w[i]*out.reduce((sum,[prob,pay])=>sum+prob*f(pay),0),0);
        assert.equal(stats(x=>x),9500000);
        best=Math.max(best,stats(x=>x>100));
        recover=Math.max(recover,stats(x=>x>=100));
        strategies++;
      }
      if(kind===2){
        const empty=type.grades.reduce((sum,g,j)=>sum+w[j]*(100-g.refund-g.chance),0);
        assert.equal(empty,[37800,47000,56200][r]);
      }
    }
  }
  assert.equal(strategies,114);
  assert.equal(best,64000);
  assert.equal(recover,76000);
});
test('每倍固定 100 灵石，七档均允许花完余额，少一枚、越档或改价不扣费',()=>{
  assert.equal(Q.baseCost,100);
  assert.deepEqual(Q.multipliers,[1,2,5,10,50,100,250]);
  assert.deepEqual(Q.prices,[100,200,500,1000,5000,10000,25000]);
  const reject=()=>assert.fail('无效交易不能抽签');
  for(const [i,price] of Q.prices.entries()){
    const s=player(9);s.stones=price;
    const q=Q.quote(s,0,i);
    assert.equal(q.reason,'');assert.equal(q.cost,price);
    assert.ok(Q.buy(s,0,i,{...q,cost:price-1},reject));
    assert.ok(Q.buy(s,0,i,Q.quote(s,0,(i+1)%7),reject));
    s.stones--;
    assert.match(Q.buy(s,0,i,q,reject),/还差 1 灵石/);
    assert.equal(s.stones,price-1);assert.equal(s.paths.quarry,undefined);
    s.stones++;
    assert.equal(Q.buy(s,0,i,q,()=>0),'');assert.equal(s.stones,0);
    const restored=reload(s);
    assert.equal(Q.finish(restored,1,0),'');assert.equal(restored.stones,price*.75);
  }
  const s=player();
  for(const i of [-1,.5,7,NaN,'1',undefined])assert.ok(Q.buy(s,1,i,Q.quote(s,1,i),reject));
  assert.equal(s.paths.quarry,undefined);assert.equal(s.stones,200000);
});
test('旧版各境界两档原石续开与新档混存，最高档三十倍结算可正常读档',()=>{
  const legacy=[0,100,200,400,600,1000,1600,2000,3000];
  for(let realm=1;realm<=8;realm++)for(const cost of [legacy[realm],legacy[realm]/5]){
    let s=player(realm*9);
    assert.equal(buy(s,0,0,.999,0),'');
    const h=s.paths.quarry;delete h.pending.multiple;
    h.spent=h.pending.cost=cost;
    s=reload(s);const before=s.stones;
    assert.equal(Q.finish(s,1,2),'');assert.equal(s.stones,before+cost*3);
    s=reload(s);s.lv=72;s.stones=25000;
    assert.equal(buy(s,2,6,.999,0),'');
    s=reload(s);assert.equal(s.stones,0);
    assert.equal(Q.finish(s,2,2),'');s=reload(s);
    assert.equal(s.stones,750000);assert.equal(s.paths.quarry.top,725000);
    assert.equal(s.paths.quarry.spent,25000+cost);
    assert.deepEqual(s.paths.quarry.recent.map(p=>p.cost),[25000,cost]);
  }
});
test('各境界、七档价格、每种结构均以实际购买和结算验证分支边界与整数性',()=>{
  const {clock,created}=player(),state=realm=>({clock,created,paths:{},lv:realm*9,stones:200000});
  const first=state(2);
  buy(first,2);
  const all=Q.table(first,2,first.paths.quarry.pending).slots.map(x=>x.role);
  assert.deepEqual([...all].sort(),[0,1,1,2]);
  for(const [kind,type] of Q.types.entries())for(const [role,w] of type.weights.entries()){
    const slot=all.indexOf(role);
    let start=0;
    for(const [row,g] of type.grades.entries()){
      const cores=[0,g.chance/100,(g.chance+g.refund)/100,.9999];
      for(let realm=type.unlock;realm<=8;realm++)for(const [size,price] of Q.prices.entries()){
        for(const c of new Set(cores)){
          const s=state(realm),q=Q.quote(s,kind,size,slot);
          let calls=0;
          assert.equal(Q.buy(s,kind,size,q,()=>calls++?c:start/1000),'');
          assert.equal(calls,2);
          const p=s.paths.quarry.pending;
          assert.equal(p.role,role);assert.equal(p.row,row);
          assert.equal(p.hit,c===0);
          assert.equal(p.refund,g.refund>0&&c===g.chance/100);
          assert.equal(p.cost,price);assert.equal(p.multiple,Q.multipliers[size]);
          for(const mode of [0,1,2]){
            const copy=structuredClone(s),before=copy.stones;
            const error=Q.finish(copy,copy.paths.quarry.count,mode);
            if(mode===1&&!g.cover){assert.ok(error);assert.deepEqual(copy,s);continue}
            const expected=mode===0?g.quote:mode===1?(p.hit?g.cover.win:g.cover.loss):p.hit?g.win:p.refund?100:g.loss;
            assert.equal(error,'');
            assert.equal(copy.stones-before,p.cost*expected/100);
            assert.ok(Number.isSafeInteger(copy.stones));
            assert.ok(Q.valid(copy));
          }
        }
      }
      start+=w[row];
    }
  }
});
test('同日三种原石可自由购买，跨零点、境界提升或时钟回拨不影响已付原石',()=>{
  let s=player(18);const before=s.clock;
  for(let i=1;i<=120;i++){
    assert.equal(buy(s,i%3,i%2),'');
    if(i<120)assert.equal(Q.finish(s,i,0),'');
  }
  assert.equal(s.paths.quarry.count,120);
  assert.equal(s.paths.quarry.recent.length,6);
  s=reload(s);s.clock+=2000;s.lv=72;
  assert.ok(buy(s,0));
  assert.equal(s.paths.quarry.pending.cost,100);
  const balance=s.stones;
  assert.equal(Q.finish(s,120,2),'');assert.equal(s.stones,balance+300);
  assert.ok(Q.finish(s,120,2));assert.equal(s.stones,balance+300);
  assert.equal(buy(s,0),'');s.clock=before;
  assert.ok(Q.finish(s,120,2));assert.equal(Q.finish(s,121,0),'');
  assert.ok(reload(s));
});
test('兼容旧版已买混沌石和旧履历，不重估旧石心，也不再受三次限制',()=>{
  for(const row of [0,1,2]){
    let s=player(18);
    const old={kind:2,row,realm:2,cost:200,hit:true};
    s.paths.quarry={day:G.Bonds.today(s.clock),count:3,used:3,spent:600,paid:1400,top:800,best:500,
      pending:old,recent:[{...old,row:1,mode:2},{...old,row:0,mode:2}]};
    s=reload(s);const before=s.stones;
    assert.equal(Q.finish(s,3,2),'');
    assert.equal(s.stones-before,[400,1000,6000][row]);
    s=reload(s);
    assert.equal(Q.inspect(s,1),'');
    assert.equal(buy(s,2,1,0,0),'');
    const after=s.stones;
    assert.equal(Q.finish(s,4,2),'');
    assert.equal(s.stones-after,280);
    assert.ok(reload(s));
  }
});
test('一桌只能鉴定一次，跨种类、换金额、刷新和跨日保留线索，写档失败不消耗机会',()=>{
  let s=player(),before=structuredClone(s);
  const t=Q.table(s,1),offer=Q.quote(s,1,0,1);
  assert.deepEqual(s,before);
  assert.equal(t.layout,0);
  const both=t.slots.findIndex(v=>v.skin&&(v.skin&(v.skin-1))!==0);
  assert.ok(both>=0);
  assert.ok(Q.inspect(s,both,()=>false));
  assert.deepEqual(s,before);
  assert.ok(Q.inspect(player(0),1));
  assert.ok(Q.inspect(s,-1));assert.ok(Q.inspect(s,4));
  assert.equal(Q.inspect(s,both),'');
  assert.equal(s.stones,before.stones);
  assert.ok(Q.buy(s,1,0,offer,()=>assert.fail('鉴定后不接受旧报价')));
  const solved=Q.table(s,1);
  assert.ok(solved.solved&&solved.inferred);
  assert.ok(s.paths.quarry.collection.solved);
  assert.equal(solved.slots[both].role>=0,true);
  assert.ok(solved.feedback);
  s=reload(s);
  s.clock+=2000;
  assert.deepEqual(Q.table(s,1),solved);
  assert.equal(Q.table(s,2).checked,both);
  assert.ok(Q.inspect(s,(both+1)%4));
  const q=Q.quote(s,2,0,2);
  const saved=structuredClone(s);
  assert.ok(Q.buy(s,2,0,q,()=>.2,()=>false));
  assert.deepEqual(s,saved);
  assert.equal(Q.buy(s,2,0,q,()=>.2),'');
  assert.ok(Q.inspect(s,0));
  const p=s.paths.quarry.pending;
  assert.equal(p.slot,2);assert.equal(p.role,solved.slots[2].role);
  assert.deepEqual(Q.table(s,1,p).slots.map(v=>v.role),solved.slots.map(v=>v.role));
  assert.equal(Q.finish(s,1,2),'');
  s=reload(s);
  assert.notEqual(Q.table(s,0).mine,t.mine);
  assert.equal(Q.table(s,0).checked,-1);
});
test('六局五矿四种鉴定，逐位推断、概率总和与实际石皮一致；任意换石或择时均保持 95%',()=>{
  const {clock,created}=player(),layouts=new Set(),mines=new Set(),tools=new Set();
  for(let day=0;day<5;day++){
    const s={clock:clock+day*86400000,created,lv:72,stones:200000,paths:{}};
    for(let seq=0;seq<12;seq++){
      const pre=Q.table(s,2);
      layouts.add(pre.layout);mines.add(pre.mine);tools.add(pre.tool);
      const truth=structuredClone(s);
      assert.equal(buy(truth,2),'');
      const actual=Q.table(truth,2,truth.paths.quarry.pending).slots.map(x=>x.role);
      assert.deepEqual([...actual].sort(),[0,1,1,2]);
      for(let spot=-1;spot<4;spot++){
        const copy=structuredClone(s);
        if(spot>=0)assert.equal(Q.inspect(copy,spot),'');
        for(const kind of [0,1,2]){
          const t=Q.table(copy,kind);
          assert.equal(t.checked,spot);
          for(const [i,v] of t.slots.entries()){
            assert.ok(v.odds[actual[i]]>0);
            if(i===spot||v.role!==-1)assert.equal(v.role,actual[i]);
            assert.equal(v.skin,pre.slots[i].skin);assert.ok(v.skinName);
            approx(v.odds.reduce((a,b)=>a+b),100);
            approx(v.weights.reduce((a,b)=>a+b),100);
            approx(v.empty+v.partial+v.even+v.profit,100);
            approx(v.weights.reduce((a,w,j)=>a+w*Q.types[kind].grades[j].quote,0),9500);
          }
        }
      }
      assert.equal(buy(s,2),'');
      assert.equal(Q.finish(s,seq+1,0),'');
    }
  }
  assert.deepEqual([layouts.size,mines.size,tools.size],[6,5,4]);
});
test('混沌石返本从开窗时固定，不可重复结算；拒绝伪造石皮、结构、返本和错位报价',()=>{
  let s=player(72);
  const q=Q.quote(s,2,1,2);
  for(const slot of [4,-1,2.5]){
    assert.ok(Q.buy(s,2,1,{...q,slot},()=>assert.fail('错误石位应拒绝')));
  }
  assert.ok(Q.buy(s,1,1,q));
  assert.equal(buy(s,2,1,0,.3),'');
  s=reload(s);
  const h=s.paths.quarry,p=h.pending;
  assert.ok(p.refund);assert.equal(p.row,0);
  for(const [key,bad] of Object.entries({skin:p.skin^1,hit:true,refund:1,role:(p.role+1)%3,tool:9,layout:6,seq:1,checked:4})){
    const copy=structuredClone(s);copy.paths.quarry.pending[key]=bad;
    assert.throws(()=>reload(copy),/赌石坊/);
  }
  assert.equal(Q.finish(s,1,2),'');
  assert.ok(Q.finish(s,1,2));
  assert.equal(s.stones,200000);
  assert.ok(reload(s));
});
test('拒绝越级、余额不足、超过上限、过期报价和伪造履历，旧档浏览不写数据',()=>{
  const s=player(),before=structuredClone(s);
  Q.status(s);Q.quote(s,1,0);assert.deepEqual(s,before);assert.equal(reload(s).paths.quarry,undefined);
  for(const [lv,k,b] of [[0,0,5000],[9,2,5000],[9,3,5000],[9,-1,5000],[9,.5,5000],[9,1,199],[72,2,1e12-5000]]){
    s.lv=lv;s.stones=b;const base=structuredClone(s);
    assert.ok(Q.buy(s,k,1,Q.quote(s,k,1),()=>assert.fail('拒单不抽签')));
    assert.deepEqual(s,base);
  }
  s.lv=9;s.stones=1000;
  const q=Q.quote(s,1,1);s.clock+=2000;
  assert.ok(Q.buy(s,1,1,q));assert.equal(s.stones,1000);
  assert.equal(buy(s),'');
  for(const [k,v] of [['hit',1],['kind',2],['row',3],['cost',999],['multiple',1],['multiple',3],['realm',2]]){
    const copy=structuredClone(s);copy.paths.quarry.pending[k]=v;
    assert.throws(()=>reload(copy),/赌石坊/);
  }
  assert.equal(Q.finish(s,1,1),'');s.paths.quarry.paid+=100;
  assert.throws(()=>reload(s),/赌石坊/);
});
test('扣费或结算写档失败原样回滚，读档不重抽，最近六次不会丢累计盈亏',()=>{
  let s=player(),before=structuredClone(s);
  assert.ok(buy(s,2,3,.99,0,()=>false));assert.deepEqual(s,before);
  for(let i=1;i<=9;i++){
    if(i%3===1)s.clock+=86400000;
    assert.equal(buy(s,2,3,.99,0),'');s=reload(s);before=structuredClone(s);
    assert.ok(Q.finish(s,i,1,()=>false));assert.deepEqual(s,before);
    assert.equal(Q.finish(s,i,1),'');s=reload(s);
  }
  const h=s.paths.quarry;
  assert.equal(h.count,9);assert.equal(h.recent.length,6);assert.equal(h.top,25000);
  assert.equal(h.best,2600);assert.equal(h.spent,9000);assert.equal(h.paid,234000);
  assert.equal(s.stones,425000);
});
test('万象独立进入赌石坊，坊市只卖余料，未解锁提示和石台均能返回万象',()=>{
  for(const lv of [0,9,45]){
    const s=player(lv),p=ui({[key]:JSON.stringify(s)}),find=q=>p.document.querySelector('#sheet '+q);
    p.click('#nav-journey');
    const before=p.state();
    assert.match(find('.stoneDoor').textContent,lv?/赌石坊.*四石选一/:/赌石坊.*筑基期开放/);
    p.click('#sheet .marketEntry');
    assert.equal(find('h2').textContent,'坊市');
    assert.equal(find('[data-a=x-go][data-id="12"]'),null);
    assert.ok(find('[data-a=x-offer]'));
    p.click('#sheet .jHead [data-a=x-go]');
    p.click('#sheet .stoneDoor');
    assert.equal(find('h2').textContent,'赌石坊');
    assert.equal(p.document.querySelector('#nav-journey').getAttribute('aria-current'),'true');
    assert.equal(find('#stoneShop [data-a=x-go][data-id="10"]'),null);
    assert.match(find('#stoneShop .jHead [data-a=x-go]').textContent,/万象/);
    if(!lv){
      assert.equal(find('[data-a=x-stoneAsk]'),null);
      p.click('#sheet .stoneBuy');
      assert.equal(find('h2').textContent,'万象');
      p.click('#sheet .stoneDoor');
    }
    p.click('#stoneShop .jHead [data-a=x-go]');
    assert.equal(find('h2').textContent,'万象');
    assert.deepEqual(p.state(),before);
  }
});
test('万象直达开窗，暂离与读档后可继续开石并查看履历，不影响出售余料',()=>{
  const s=player(),storage={[key]:JSON.stringify(s)},p=ui(storage);
  const enter=t=>{t.click('#nav-journey');t.click('#sheet .stoneDoor')};
  enter(p);p.click('#sheet [data-a=x-stoneAsk]');p.click('#popup .actions [data-a=close]');
  assert.equal(p.state().stones,s.stones);
  p.click('#sheet [data-a=x-stoneAsk]');p.click('#popup [data-a=x-stoneBuy]');
  const a=p.state();assert.equal(a.stones,s.stones-100);assert.ok(a.paths.quarry.pending);
  p.click('#stoneShop .jHead [data-a=x-go]');
  assert.match(p.document.querySelector('#sheet .stoneDoor').textContent,/继续开石/);
  p.click('#nav-home');const next=ui(storage);enter(next);
  assert.ok(!next.document.querySelector('#sheet [data-a=x-stoneAsk]'));
  assert.deepEqual(next.state().paths.quarry,a.paths.quarry);
  next.click('#sheet [data-a=x-stoneSell]');next.click('#sheet [data-a=x-stoneBook]');
  assert.match(next.document.getElementById('popup').textContent,/实际盈亏.*最近开石/s);
  assert.equal(next.state().paths.market,undefined);
  const h=next.state().paths.quarry;assert.equal(h.pending,null);assert.equal(h.recent.length,1);
  next.click('#popup .cross');next.click('#stoneShop .jHead [data-a=x-go]');
  assert.match(next.document.querySelector('#sheet .stoneDoor').textContent,/四石选一/);
});
test('石台演出分支按成交倍率区分，跳过或重播均不触发抽签和扣费',()=>{
  const s=player();buy(s,2);const p=s.paths.quarry.pending,copy=structuredClone(s);
  const stages=[art.scene(p,'open'),art.scene(p,'cut',0),art.scene(p,'cut',3000)];
  assert.equal(stages[2].duration,4500);assert.equal(art.outcome(3000),'逆天改命');
  assert.equal(art.outcome(0),'一场空');
  const ctx=new Proxy({canvas:{width:720,height:390},createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(obj,k)=>obj[k]||(()=>{})});
  function gradient(){return {addColorStop(){}}}
  for(const f of stages)for(const t of [0,f.hit-15,f.hit,f.hit+500,f.duration])art.frame(ctx,f,t);
  assert.deepEqual(s,copy);
});
test('开窗后余额接近上限，到账空间校验只按公开信息，不能借提示预判输赢',()=>{
  for(const core of [0,.99]){
    const s=player(72);
    assert.equal(buy(s,2,6,.999,core),'');
    s.stones=1e12-150000;
    const copy=structuredClone(s);
    assert.match(Q.finish(s,1,2),/750000/);
    assert.match(Q.finish(s,1,1),/650000/);
    assert.deepEqual(s,copy);
    assert.equal(Q.finish(s,1,0),'');
    assert.equal(s.stones,1e12);
    assert.ok(reload(s));
  }
});
test('实际石台选石、免费鉴定、切换种类和刷新后保留推理，可改买另一块并反复开石',()=>{
  const s=player(),store={[key]:JSON.stringify(s)};
  function enter(){
    const p=ui(store);
    p.click('#nav-journey');p.click('#sheet .stoneDoor');
    return p;
  }
  let p=enter();
  const slot=Q.table(s,1).slots.findIndex(v=>v.skin&&(v.skin&(v.skin-1))!==0);
  const other=(slot+1)%4;
  p.click('#sheet [data-a=x-stoneSlot][data-id="'+slot+'"]');
  p.click('#sheet [data-a=x-stoneInspect]');
  assert.equal(p.state().stones,s.stones);
  assert.equal(p.state().paths.quarry.checked,slot);
  p.click('#sheet [data-a=x-stonePick][data-id="2"]');
  assert.equal(p.document.querySelectorAll('#sheet .orePick .certain').length,4);
  p=enter();
  assert.equal(p.document.querySelectorAll('#sheet .orePick .certain').length,4);
  assert.equal(p.document.querySelector('#sheet [data-a=x-stoneInspect]'),null);
  for(let i=0;i<4;i++){
    p.click('#sheet [data-a=x-stoneSlot][data-id="'+other+'"]');
    p.click('#sheet [data-a=x-stoneAsk]');p.click('#popup [data-a=x-stoneBuy]');
    const pending=p.state().paths.quarry.pending;
    assert.equal(pending.slot,other);assert.equal(pending.checked,i?-1:slot);
    p.click('#sheet [data-a=x-stoneSell]');
    p.click('#sheet [data-a=x-stoneNext]');
    assert.ok(p.document.querySelector('#sheet [data-a=x-stoneInspect]'));
  }
  assert.equal(p.state().paths.quarry.count,4);
});

test('选石、鉴石、确认与履历不显示具体概率，按当前线索重算档位',()=>{
  const s=player(72),p=ui({[key]:JSON.stringify(s)});
  const shop=()=>p.document.getElementById('stoneShop'),popup=()=>p.document.getElementById('popup');
  const labels=el=>[...el.querySelectorAll('.stoneChance')].map(x=>x.textContent);
  const level=x=>x<5?'微':x<25?'小':x<50?'中':'大';
  const found=new Set();
  p.click('#nav-journey');p.click('#sheet .stoneDoor');
  for(const checked of [false,true]){
    if(checked)p.click('#sheet [data-a=x-stoneInspect]');
    for(let k=0;k<3;k++){
      p.click(`#sheet [data-a=x-stonePick][data-id="${k}"]`);
      const table=Q.table(p.state(),k);
      for(const [i,v] of table.slots.entries()){
        p.click(`#sheet [data-a=x-stoneSlot][data-id="${i}"]`);
        assert.doesNotMatch(shop().textContent,/[%％]|返还率/);
        assert.match(shop().querySelector('.oreRates').textContent,k?/切空/:/亏损/);
        assert.deepEqual(labels(shop()),[v.profit,k?v.empty:v.partial,v.peak].map(level));
        const candidates=Q.roles.filter((_,j)=>v.odds[j]>0);
        assert.equal(shop().querySelector('.orePick[aria-pressed=true] small').textContent,
          candidates.length===3?'待辨':candidates.join('或'));
        p.click('#sheet [data-a=x-stoneAsk]');
        assert.doesNotMatch(popup().textContent,/[%％]|返还率|长期平均/);
        assert.match(popup().textContent,/坊主报价/);
        assert.deepEqual(labels(popup()),v.weights.map(level));
        for(const label of [...labels(shop()),...labels(popup())])found.add(label);
        p.click('#popup .actions [data-a=close]');
      }
    }
  }
  assert.equal(found.size,4);
  assert.equal(p.state().stones,s.stones);
  p.click('#sheet [data-a=x-stoneAsk]');p.click('#popup [data-a=x-stoneBuy]');
  p.click('#sheet [data-a=x-stoneCut]');
  assert.doesNotMatch(shop().textContent,/[%％]/);
  p.click('#sheet [data-a=x-stoneBook]');
  assert.match(popup().textContent,/实际盈亏/);
  assert.doesNotMatch(popup().textContent,/[%％]|返还率/);
});

test('九种成色与封本选项只显示相应到账额和概率档位',()=>{
  // These rolls select the same row across all three possible structures.
  const mid=[.73,.59,.82];
  const levels=[['中大','大大','中大'],['小大','大大','中大'],['中小大','小大小','小大']];
  for(let k=0;k<3;k++)for(let row=0;row<3;row++){
    const s=player(72);
    assert.equal(buy(s,k,1,[0,mid[k],.99][row]),'');
    const pending=s.paths.quarry.pending,g=Q.grade(pending);
    assert.equal(pending.row,row);
    const p=ui({[key]:JSON.stringify(s)});
    p.click('#nav-journey');p.click('#sheet .stoneDoor');
    const el=p.document.getElementById('stoneShop');
    assert.doesNotMatch(el.textContent,/[%％]/);
    for(const [code,spec] of [['Cut',g],['Cover',g.cover]]){
      const btn=el.querySelector(`[data-a=x-stone${code}]`);
      if(!spec){assert.ok(!btn);continue}
      const amounts=[spec.win,...(spec.refund?[100]:[]),spec.loss];
      assert.deepEqual([...btn.querySelectorAll('span')].map(x=>Number(x.textContent.replace(/\D/g,''))),
        amounts.map(r=>Q.amount(pending,r)));
      assert.equal([...btn.querySelectorAll('.stoneChance')].map(x=>x.textContent).join(''),levels[k][row]);
    }
  }
});

test('余额不足时提示差额，不混入百分比',()=>{
  const s=player(45);s.stones=99;
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');p.click('#sheet .stoneDoor');
  const shop=p.document.getElementById('stoneShop');
  assert.ok(shop.querySelector('[data-a=x-stoneAsk]').hasAttribute('disabled'));
  assert.match(shop.textContent,/还差 1 灵石/);
  assert.doesNotMatch(shop.textContent,/[%％]/);
});

test('界面依次切换七档，确认显示扣后余额，取消不扣费，开完下一桌默认一倍',()=>{
  const s=player(18);s.stones=25000;
  const p=ui({[key]:JSON.stringify(s)}),shop=()=>p.document.getElementById('stoneShop');
  p.click('#nav-journey');p.click('#sheet .stoneDoor');
  const fee=()=>shop().querySelector('[data-a=x-stoneFee]');
  for(let step=0;step<14;step++){
    if(step)p.click('#sheet [data-a=x-stoneFee]');
    const i=step%7,cost=Q.prices[i];
    assert.equal(shop().querySelectorAll('[data-a=x-stoneFee]').length,1);
    assert.equal(fee().textContent.trim(),Q.multipliers[i]+'×');
    assert.ok(fee().getAttribute('aria-label').endsWith('切换至 '+Q.multipliers[(i+1)%7]+' 倍'));
    assert.ok(shop().querySelector('[data-a=x-stoneAsk]').textContent.includes(cost.toLocaleString('en-US')+' 灵石'));
    assert.equal(p.state().stones,25000);assert.equal(p.state().paths.quarry,undefined);
  }
  p.click('#sheet [data-a=x-stonePick][data-id="2"]');
  p.click('#sheet [data-a=x-stoneInspect]');
  p.click('#sheet [data-a=x-stoneAsk]');
  const dialog=p.document.getElementById('popup');
  assert.match(dialog.textContent,/250倍.*25,000 灵石.*扣费后剩余 0/s);
  p.click('#popup .actions [data-a=close]');assert.equal(p.state().stones,25000);
  p.click('#sheet [data-a=x-stoneAsk]');p.click('#popup [data-a=x-stoneBuy]');
  assert.equal(p.state().stones,0);assert.equal(p.state().paths.quarry.pending.cost,25000);
  p.click('#sheet [data-a=x-stoneSell]');p.click('#sheet [data-a=x-stoneNext]');
  assert.equal(fee().textContent.trim(),'1×');
});

test('倍率按钮在余额不足时仍可连点，循环回到可购买档位，不消耗已鉴线索',()=>{
  const s=player(18);s.stones=100;
  const p=ui({[key]:JSON.stringify(s)}),ask=()=>p.document.querySelector('#sheet [data-a=x-stoneAsk]');
  p.click('#nav-journey');p.click('#sheet .stoneDoor');
  p.click('#sheet [data-a=x-stoneInspect]');
  const ledger=p.state().paths.quarry;
  for(let i=1;i<7;i++){
    p.click('#sheet [data-a=x-stoneFee]');
    assert.ok(ask().hasAttribute('disabled'));
    assert.ok(ask().textContent.includes('还差 '+(Q.prices[i]-100).toLocaleString('en-US')+' 灵石'));
  }
  p.click('#sheet [data-a=x-stoneFee]');
  assert.ok(!ask().hasAttribute('disabled'));assert.match(ask().textContent,/100 灵石/);
  assert.deepEqual(p.state().paths.quarry,ledger);assert.equal(p.state().stones,100);
  p.click('#sheet [data-a=x-stoneAsk]');
  assert.match(p.document.getElementById('popup').textContent,/1倍.*100 灵石.*扣费后剩余 0/s);
});
