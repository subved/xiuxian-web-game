'use strict';
// Matched single-rank experiments. Start on the earliest possible day of the
// rank with no carried XP. Keep combat, crafting time and future ranks out.
const {G,rng}=require('./progression.cjs');
const assert=require('node:assert/strict');
function example(name,game=G){
  const s=game.fresh(0,()=>.5),x=s.paths;
  game.chooseRole(s,'female','临溪');
  if(name==='start')return s;
  const max=name==='max',mid=name==='mid';
  s.lv=mid?31:max?78:79;s.road.time=game.Road.at[s.lv];s.xp=0;
  s.fate.grade=mid?1:max?3:2;
  game.join(s,name==='sword'||mid?0:1);
  x.rank[s.sect]=mid?3:5;x.build[1]=mid?8:10;
  const random=rng(711);
  // Historical V11.6 builds exercise legacy saves. V11.7 no longer rolls speed.
  const stats=['atk','def','hp','arts','critDmg'];
  const slotWithSpeed=mid?2:max?4:3;
  s.equip=[0,1,2,3].map(i=>{
    const z=[9,6,8,7][i],it=mid?game.makeGear(s,3,i,3,random):
      max&&i===0?game.rollRelic(s,7,false,()=>0):game.legend(s,z,random);
    const keys=i<slotWithSpeed?['speed',...stats]:stats;
    it.mods=keys.slice(0,it.mods.length).map(k=>[k,Math.round((mid?8:max?16:14)*game.affixes[k].scale)]);
    return it;
  });
  if(max){
    x.artOwned[4]=true;x.artifact=4;x.artLv=10;x.spirits[4]=true;
    x.eggs[0]=1;game.X.act(s,'hatch',0,random);
    Object.assign(x.pets[0],{trait:4,rare:true});
  }
  return game.restore(JSON.stringify(s));
}
function measure(name,game=G){
  const s=example(name,game),copy=()=>game.restore(JSON.stringify(s));
  const clearance=t=>{
    const xp=game.need(t.lv)-t.xp,cycle=game.Road.left(t);
    // Measure each timed rate up to expiry, then finish at the remaining rate.
    const high=Math.max(0,t.paths.effects[0]-t.clock),low=Math.max(0,t.buffs[2]-t.clock);
    const segments=game.forecast?[high,low]:[Math.min(high,low),Math.abs(high-low)];
    let left=xp,ms=0;
    for(const elapsed of segments){
      if(!elapsed)continue;
      const rate=game.rate(t);
      if(rate*elapsed>=left*1000)break;
      left-=rate*elapsed/1000;ms+=elapsed;game.advance(t,t.clock+elapsed);
    }
    ms+=Math.ceil(left*1000/game.rate(t));
    return Math.max(ms,cycle);
  };
  const baseline=clearance(copy());
  const timed=type=>{
    const t=copy();
    if(game.practiceStop?.(t))return {rate:game.rate(t),savedSeconds:0,skipped:true};
    if(type!=='essence')assert.equal(game.consume(t,2),'');
    if(type!=='clear'){t.paths.medicine[2]=1;game.X.act(t,'drink',2)}
    const rate=game.rate(t),estimate=game.forecast?.(t).wait;
    const ms=clearance(t);
    if(estimate!=null)assert.ok(Math.abs(estimate-ms)<=1);
    return {rate,savedSeconds:(baseline-ms)/1000};
  };
  const raw=(2+s.lv*.22)*(1+Math.floor(s.lv/9)*.42)*.25;
  return {name,rank:game.rank(s.lv),cycleHours:game.Road.left(s)/3600000,
    multiplier:+(game.rate(s)/raw).toFixed(3),baseHours:baseline/3600000,
    clear:timed('clear'),essence:timed('essence'),both:timed('both')};
}
// Change one source at a time. Hold rank, elapsed cycles, items and other
// choices fixed, including sect rank when comparing the two sect passives.
function sensitivity(){
  const mid=example('mid'),late=example('sword'),rows=[];
  const row=(base,label,change)=>{
    const s=G.restore(JSON.stringify(base)),x=s.paths;
    change(s,x);
    const a=G.forecast(base),b=G.forecast(G.restore(JSON.stringify(s)));
    rows.push({rank:G.rank(s.lv),label,percent:b.pct,hours:+(b.wait/3600000).toFixed(3),
      hoursSaved:+((a.wait-b.wait)/3600000).toFixed(3)});
  };
  row(mid,'原配装',()=>{});
  row(mid,'玄阶换天阶',s=>s.fate.grade=3);
  row(mid,'八级聚灵阵升至十级',(_,x)=>x.build[1]=10);
  row(mid,'移除八级聚灵阵',(_,x)=>x.build[1]=0);
  row(mid,'改为同身份灵犀谷', (s,x)=>{x.rank[1]=x.rank[0];s.sect=1});
  row(mid,'改为外门弟子',(s,x)=>x.rank[s.sect]=0);
  row(mid,'四阶山河图',(_,x)=>{x.artOwned[4]=true;x.artifact=4;x.artLv=4});
  for(const rare of [false,true])row(mid,rare?'变异聚灵灵宠':'普通聚灵灵宠',(s,x)=>{
    x.eggs[0]=1;G.X.act(s,'hatch',0,rng(712));
    Object.assign(x.pets[0],{trait:4,rare});
  });
  row(mid,'少一条 8% 聚气',s=>s.equip[0].mods[0]=['crit',4]);
  row(late,'原配装',()=>{});
  row(late,'吞星灵戒换普通神戒',s=>delete s.equip[3].seal);
  row(late,'第 4 件装备增加 14% 聚气',s=>s.equip[3].mods[4]=['speed',14]);
  row(late,'改为同身份灵犀谷',(s,x)=>{x.rank[1]=x.rank[0];s.sect=1});
  return rows;
}
module.exports={example,measure,sensitivity};
if(require.main===module){
  for(const n of ['start','mid','sword','valley','max'])console.log(JSON.stringify(measure(n)));
  console.table(sensitivity());
}
