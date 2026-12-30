/* 七关风云 · The live game and offline settlement share this ledger.
 * Narrative and art stay in the lazy world map. Browsing never creates an order. */
(function(root){
'use strict';
function create(G){
  const gates=['照雪关','听潮渡','百草津','熔金隘','悬剑峡','鹤梁桥','回雁驿'];
  const sides=[[0,3],[3,1],[1,4],[4,2],[2,0],[0,1],[2,1]];
  const supplies=[{iron:18},{herbs:50},{iron:12,stones:100},{sand:10},{herbs:30,stones:120}];
  const names={iron:'玄铁',herbs:'灵草',sand:'洗髓砂',stones:'灵石'};
  const links=['风铃传剑','药师归谷','失踪匠人','冰港归舟','不灭灯芯','五宗会谈'];
  const minute=60000,deadline=90*minute,clue=30*minute;
  const inRange=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const week=s=>G.Bonds.week(G.Bonds.bossDay(s));
  const index=o=>3*o.gate+o.route;
  const school=o=>o.route===2?5:sides[o.gate][o.route];
  const link=(old,o)=>old&&old.gate!==o.gate&&school(old)===school(o)?school(o):-1;
  const recent=s=>s.caravan?.recent[0];
  const available=s=>!!s.clears[0]&&!s.caravan?.active&&week(s)>(recent(s)?.week??-1);
  const validOrder=o=>o&&inRange(o.gate,6)&&inRange(o.route,2)&&inRange(o.week,200000);
  function valid(s){
    const c=s.caravan;
    if(c===undefined)return true;
    if(!c||Array.isArray(c)||!s.clears?.[0]||!inRange(c.ends,(1<<21)-1)||!inRange(c.links,63)||
      !Array.isArray(c.recent)||c.recent.length>2)return false;
    const [last,prev]=c.recent,a=c.active;
    if(!c.recent.every(o=>validOrder(o)&&typeof o.fast==='boolean'&&(c.ends&(1<<index(o))))||
      (prev&&prev.week>=last.week)||(!last&&(c.ends||c.links)))return false;
    if(prev){
      const k=link(prev,last);
      if(k>=0&&!(c.links&(1<<k)))return false;
    }
    if(a===undefined)return !!last;
    return !!(validOrder(a)&&Number.isFinite(a.ms)&&a.ms>=0&&a.ms<deadline&&(!last||a.week>last.week));
  }
  function cargo(o){
    const amounts={},both=sides[o.gate];
    for(const k of o.route===2?both:[school(o),school(o)])
      for(const [item,n] of Object.entries(supplies[k]))amounts[item]=(amounts[item]||0)+n;
    return amounts;
  }
  const manifest=amounts=>Object.entries(amounts).map(([key,n])=>names[key]+' ×'+n).join('、');
  // The confirmation is bound to the week in which the preview was drawn.
  function accept(s,gate,route,stamp){
    const active={gate,route,week:stamp,ms:0};
    if(!validOrder(active)||stamp!==week(s)||!available(s))return false;
    const c=s.caravan??={ends:0,links:0,recent:[]};
    c.active=active;
    G.log(s,'七关风云 · 两车已往'+gates[gate]+'，挂机 90 分钟自动交付。','jade');
    return true;
  }
  // Called only by successful native actions. The assigned gate also guards
  // against unrelated actions, repeats, and a replay following settlement.
  function finish(s,gate,fast=true){
    const c=s.caravan,a=c?.active;
    if(!a||a.gate!==gate)return false;
    const row={gate,route:a.route,week:a.week,fast},k=link(c.recent[0],row);
    delete c.active;
    c.recent.unshift(row);c.recent.length=Math.min(2,c.recent.length);
    c.ends|=1<<index(row);
    if(k>=0)c.links|=1<<k;
    const goods=cargo(row);
    for(const [key,n] of Object.entries(goods)){
      const owner=key==='stones'?s:s.paths;
      const gain=Math.min(n,Math.max(0,1e12-owner[key]));
      owner[key]+=gain;goods[key]=gain;
    }
    G.log(s,'七关风云 · '+gates[gate]+'已交付，收到'+manifest(goods)+(k<0?'。':'，商路来信「'+links[k]+'」。'),'gold');
    return true;
  }
  function tick(s,ms){
    const a=s.caravan?.active;
    if(!a||!Number.isFinite(ms)||ms<=0)return;
    const previous=a.ms;
    a.ms+=ms;
    if(a.ms>=deadline)return finish(s,a.gate,false);
    if(previous<clue&&a.ms>=clue)G.log(s,'七关风云 · '+gates[a.gate]+'送回沿途线索，可在山河图查看。','jade');
  }
  return {gates,sides,links,minute,deadline,clue,week,index,school,link,recent,available,valid,cargo,manifest,accept,finish,tick};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunCaravan=create;
})(globalThis);
