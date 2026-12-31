/* 七关风云 · The live game and offline settlement share this ledger.
 * Browsing the map, the guild or an order preview never writes to the ledger. */
(function(root){
'use strict';
function create(G){
  const gates=['照雪关','听潮渡','百草津','熔金隘','悬剑峡','鹤梁桥','回雁驿'];
  const sides=[[0,3],[3,1],[1,4],[4,2],[2,0],[0,1],[2,3,4]];
  const supplies=[{iron:18},{herbs:50},{iron:12,stones:100},{sand:10},{herbs:30,stones:120},{iron:9,herbs:25}];
  const names={iron:'玄铁',herbs:'灵草',sand:'洗髓砂',stones:'灵石'};
  const links=['风铃传剑','药师归谷','失踪匠人','冰港归舟','不灭灯芯','五宗会谈'];
  const minute=60000,deadline=90*minute,clue=30*minute;
  const inRange=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const isGate=k=>inRange(k,6),isSect=i=>inRange(i,4);
  const week=s=>G.Bonds.week(G.Bonds.bossDay(s));
  const index=o=>3*o.gate+o.route;
  const link=(old,o)=>old&&old.gate!==o.gate&&school(old)===school(o)?school(o):-1;
  const recent=s=>s.caravan?.recent[0];
  const available=s=>!!s.clears[0]&&!s.caravan?.active&&week(s)>(recent(s)?.week??-1);
  const routes=k=>k===6?6:3;
  const validRoute=(k,r)=>isGate(k)&&inRange(r,routes(k)-1);
  const manifest=amounts=>Object.entries(amounts).map(([key,n])=>names[key]+' ×'+n).join('、');
  const onePerSect=fn=>supplies.slice(0,5).map((_,i)=>fn(i));
  const goods=ids=>{
    const amounts={};
    for(const i of ids)for(const [item,n] of Object.entries(supplies[i]))amounts[item]=(amounts[item]||0)+n;
    return amounts;
  };
  const hubs=['t','a','w','p','v'];
  const marks=['冰灯台','引潮灯','施药亭','铜绞盘','点名碑','水戏台','高脚仓'];
  const facilities=['天工剑庐','百草圃','天工堡','观潮台','地火炉'];
  const cities=['望津镇','青篁坞','砺石城','海陵港','栖云村'];
  const alternates=[2,4,0,1,3];
  // 24 live routes. Bits 24 and 25 are archival only: the Lingxi wagons that
  // crossed the old 回雁驿 must not turn into new sea or fire shipments.
  const station=[[2,2],[3,3],[4,4],[2,3],[2,4],[3,4],[1,1],[2,1]];
  function pair(o){
    if(o.gate===6)return station[o.route].slice();
    const duo=sides[o.gate];
    return o.route===2?duo.slice():[duo[o.route],duo[o.route]];
  }
  function school(o){
    const [left,right]=pair(o);
    return left===right?left:5;
  }
  const entry=n=>n<18?{gate:Math.floor(n/3),route:n%3}:{gate:6,route:n-18};
  const savedRoute=(k,r)=>isGate(k)&&inRange(r,k===6?7:2);
  const known=(c,o)=>!!(c.ends&(1<<index(o)));
  const boolean=x=>typeof x==='boolean';
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const vector=(a,n,ok)=>Array.isArray(a)&&a.length===n&&a.every(ok);
  const rankOf=(s,i)=>isSect(i)?s.paths?.rank?.[i]??-1:-1;
  const rankHere=s=>rankOf(s,s.sect);
  const bitCount=n=>n.toString(2).split('1').length-1;
  function cargo(o){
    const ids=pair(o);
    if(inRange(o.swap,11))ids[Math.floor(o.swap/6)]=o.swap%6;
    return goods(ids);
  }
  function blank(){
    return {
      ends:0,links:0,recent:[],count:0,stars:0,points:onePerSect(()=>0),
      policies:onePerSect(()=>({wish:-1,fast:false,guard:true,sign:true,chief:-1,post:-1})),
      guards:onePerSect(()=>-1),style:gates.map(()=>-1),pinned:0,cases:[],series:[],version:2
    };
  }
  // Progress can be inferred from distinct outcomes even when the first
  // release only kept the last two serials. Repeated outcomes count again
  // only if both serials provide independent evidence of delivery.
  function build(c,o){
    c.ends|=1<<index(o);
    for(const i of pair(o))c.points[i]=Math.min(8,c.points[i]+1);
    if(!(c.pinned&(1<<o.gate)))c.style[o.gate]=o.route;
  }
  function migrate(s){
    const old=s?.caravan;
    if(!object(old)||old.version!==undefined||!validHistory(old,true))return;
    const c=blank();
    const moved=o=>o.gate===6&&o.route>0?o.route+5:o.route;
    const id=o=>({gate:o.gate,route:moved(o),week:o.week});
    for(let j=0;j<21;j++)if(old.ends&(1<<j))build(c,id(entry(j)));
    c.recent=old.recent.map(o=>({...id(o),fast:o.fast}));
    const [last,prev]=c.recent;
    if(prev&&index(prev)===index(last))build(c,last);
    for(const o of [...c.recent].reverse())c.style[o.gate]=o.route;
    c.links=old.links;
    for(let i=0;i<5;i++)if(c.links&(1<<i))c.points[i]=Math.max(4,c.points[i]);
    if(old.active)c.active={...id(old.active),ms:old.active.ms};
    s.caravan=c;
  }
  function footprints(c){
    const touched=[0,0,0,0,0];
    for(let j=0;j<26;j++)if(c.ends&(1<<j)){
      const o=entry(j);
      for(const i of pair(o))if(sides[o.gate].includes(i))touched[i]|=1<<o.gate;
    }
    return touched;
  }
  function territory(c,home,rank){
    const used=footprints(c).map(bitCount);
    const tiers=c.points.map((p,i)=>p>=8&&used[i]>=2?3:
      p>=4&&(used[i]>=2||!!(c.links&(1<<i)))?2:p>=2?1:0);
    const flags=[];
    for(const o of c.recent){
      if(flags.some(f=>f.gate===o.gate))continue;
      flags.push({gate:o.gate,route:o.route,held:false,signed:o.signed??-1});
    }
    const guard=c.guards[home];
    if(rank>=3&&tiers[home]>=2&&isGate(guard)&&!flags.some(f=>f.gate===guard))
      flags.push({gate:guard,route:sides[guard].indexOf(home),held:true,signed:-1});
    const counts=onePerSect(i=>{
      const leads=flags.filter(o=>sides[o.gate].includes(i)&&school(o)===i).length;
      const co=leads>0&&i===home&&rank>=4&&flags.some(o=>o.signed===i);
      return leads+Number(co);
    });
    const markets=tiers.map((lv,i)=>lv>=2&&counts[i]>=2);
    const peaks=markets.map((open,i)=>open&&i===home&&rank>=3&&counts[i]===3);
    return {used,tiers,counts,flags,markets,peaks};
  }
  function view(s){
    const c=s.caravan||blank(),home=s.sect,rank=rankHere(s);
    return {home,rank,...territory(c,home,rank),points:c.points.slice(),
      stars:c.stars,count:c.count,style:c.style.slice(),policies:c.policies.map(p=>({...p})),
      cases:c.cases.map(x=>({...x}))};
  }
  // A garrison may complete a three-gate chain while the player is away.
  // Memorials become available only once its owner is active again.
  function rejoin(s){
    const c=s.caravan,h=s.sect;
    if(c?.version===2&&isSect(h)&&territory(c,h,rankHere(s)).peaks[h])c.stars|=1<<h;
  }
  function manage(s,key,value){
    if(!s.clears[0]||!Number.isInteger(value))return false;
    const c=s.caravan||blank(),{home:h,rank,tiers}=view(s),p=c.policies[h],tier=tiers[h];
    if(key==='case'){
      const item=c.cases.find(x=>x.school===Math.floor(value/2));
      if(!inRange(value,11)||!item||(item.choice!==-1&&!(c.links&32)))return false;
      item.choice=value%2;
    }else{
      if(rank<0||!p)return false;
      switch(key){
        case 'wish':
          if(value!==-1&&!(isGate(value)&&sides[value].includes(h)))return false;
          p.wish=value;break;
        case 'style':{
          const o=entry(value);
          if(!inRange(value,25)||!known(c,o)||!(footprints(c)[h]&(1<<o.gate)))return false;
          c.pinned|=1<<o.gate;c.style[o.gate]=o.route;break;
        }
        case 'fast':case 'guard':case 'sign':{
          const need={fast:1,guard:3,sign:4}[key];
          if(!inRange(value,1)||rank<need||tier<(need===1?1:2))return false;
          p[key]=!!value;
          if(key==='guard'&&!value)c.guards[h]=-1;
          break;
        }
        case 'chief':
          if(tier<1||rank<5||value!==-1&&(![2*h,2*h+1].includes(value)||!s.bonds?.people?.[value]))return false;
          p.chief=value;break;
        case 'post':
          if(tier<3||rank<5||value!==-1&&(!isGate(value)||sides[value].includes(h)||c.style[value]<0))return false;
          p.post=value;break;
        default:return false;
      }
    }
    s.caravan=c;
    return true;
  }
  // All switches and prices are evaluated before the order. Reopening the
  // panel, changing school or upgrading during transit cannot alter it.
  function quote(s,gate,route,opt,strict,automatic=false){
    if(!validRoute(gate,route)||!object(opt))return null;
    if(strict&&Object.keys(opt).some(k=>!['swap','borrow','guard'].includes(k)))return null;
    const c=s.caravan||blank(),before=view(s),{home:h,rank,tiers,markets,policies}=before;
    const order={gate,route,week:week(s),ms:0},cart=pair(order),p=policies[h];
    const hall=rank>=1&&tiers[h]>=1&&cart.includes(h);
    const swaps=[],borrows=[];
    if(hall&&(automatic||tiers[h]>=3||p.fast))order.minutes=60;
    const [last,exit]=c.recent,{guard=-1,swap=-1,borrow=-1}=opt;
    let reassign=-1;
    if(rank>=3&&tiers[h]>=2&&(automatic||p.guard)&&exit&&exit.gate!==last.gate&&exit.gate!==gate&&
      sides[exit.gate].includes(h)&&school(exit)===h){
      if(c.guards[h]===-1||c.guards[h]===gate)order.hold=h;
      else reassign=exit.gate;
    }
    // New expeditions need no policy switches, cargo swaps or co-signatures.
    // Preserve the original terms of older confirmed orders and simulations.
    if(automatic){
      order.simple=true;
      return {before,order,goods:cargo(order)};
    }
    if(hall&&rank>=2)for(let k=0;k<7;k++){
      if(k!==gate&&sides[k].includes(h))borrows.push(k);
    }
    if(rank>=4&&tiers[h]>=2&&cart[0]!==cart[1]&&cart.includes(h)&&p.sign)order.signed=h;
    if(guard!==-1){
      if(guard===reassign)order.hold=h;
      else if(strict)return null;
    }
    function offer(slot,type,via){
      const id=slot*6+type;
      if(type===cart[slot]||swaps.some(x=>x.id===id))return;
      swaps.push({id,label:'第'+(slot+1)+'车换'+manifest(supplies[type])+' · '+via});
    }
    for(let slot=0;slot<2;slot++){
      if(hall&&cart[slot]===h&&(tiers[h]>=3||!p.fast))offer(slot,alternates[h],'货栈');
      if(cart[0]!==cart[1]&&(c.links&32))offer(slot,5,'议事亭');
      markets.forEach((open,i)=>{if(open)offer(slot,i,cities[i])});
      if(rank===5&&tiers[h]===3&&p.post===gate)offer(slot,h,'分舵');
    }
    if(swaps.some(x=>x.id===swap))order.swap=swap;
    else if(strict&&swap!==-1)return null;
    if(borrows.includes(borrow))order.borrow=borrow;
    else if(strict&&borrow!==-1)return null;
    return {before,order,swaps,borrows,reassign,goods:cargo(order)};
  }
  function start(s,order){
    const c=s.caravan??=blank();
    c.active=order;
    G.log(s,'七关风云 · 两车已往'+gates[order.gate]+'，挂机 '+(order.minutes??90)+' 分钟自动交付。','jade');
    return true;
  }
  function accept(s,gate,route,stamp,opt={}){
    if(!inRange(stamp,200000)||stamp!==week(s)||!available(s))return false;
    const q=quote(s,gate,route,opt,true);
    return !!q&&start(s,q.order);
  }
  function council(c,land){
    // Each city can submit one unique petition. First choose a newly linked
    // road, then prefer the most involved school and break ties by recency.
    const scores=onePerSect(()=>0),seen=onePerSect(()=>-1);
    let newest=isSect(c.firstLink)&&!c.cases.some(x=>x.school===c.firstLink)?c.firstLink:-1;
    c.series.forEach((n,j)=>{
      for(const i of pair(entry(n))){scores[i]++;seen[i]=j}
      if(j){
        const l=link(entry(c.series[j-1]),entry(n));
        if(isSect(l)&&!c.cases.some(x=>x.school===l))newest=l;
      }
    });
    const candidates=[0,1,2,3,4].filter(i=>scores[i]&&(c.links&(1<<i))&&!c.cases.some(x=>x.school===i));
    candidates.sort((i,j)=>scores[j]-scores[i]||seen[j]-seen[i]||i-j);
    const pick=newest>=0?newest:candidates[0]??5;
    if(pick===5)c.cases=c.cases.filter(x=>x.school!==5);
    c.cases.push({school:pick,open:pick!==5&&land.markets[pick],choice:-1});
    c.series=[];delete c.firstLink;
  }
  function deliver(s,c,a,fast){
    const row={gate:a.gate,route:a.route,week:a.week,fast};
    if(isSect(a.signed))row.signed=a.signed;
    const [last,exit]=c.recent,k=link(last,row),old=c.stars;
    delete c.active;
    // An incoming banner displaces every previous garrison here, including
    // one dormant because its owner changed schools since the last delivery.
    c.guards=c.guards.map(g=>g===a.gate?-1:g);
    if(isSect(a.hold)&&exit&&(a.simple||c.policies[a.hold].guard)){
      // An older save may have explicitly disabled the garrison. Enable it
      // only when a real order (or its private preview copy) earns a guard.
      c.policies[a.hold].guard=true;
      c.guards[a.hold]=exit.gate;
    }
    c.recent=last?[row,last]:[row];
    if(k>=0)c.links|=1<<k;
    // A letter unlocked by order 4n+1 still belongs in the new council.
    if(!c.series.length&&isSect(k))c.firstLink=k;
    build(c,row);c.count++;c.series.push(index(row));
    const land=territory(c,s.sect,rankHere(s));
    land.peaks.forEach((peak,i)=>{if(peak)c.stars|=1<<i});
    if(c.series.length===4){
      if(!a.simple)council(c,land);
      else{c.series=[];delete c.firstLink}
    }
    return {k,festival:c.stars!==old};
  }
  // Simulation copies only the small ledger. It never pays cargo, appends a
  // gameplay log, advances the clock or consumes the real week's allowance.
  function project(s,a){
    const c=s.caravan?JSON.parse(JSON.stringify(s.caravan)):blank();
    deliver(s,c,{...a,week:Math.max(a.week,(c.recent[0]?.week??-1)+1)},false);
    return {...s,caravan:c};
  }
  function arrived(s){
    const a=s.caravan?.active;
    return a?project(s,a):s;
  }
  function simpleQuote(s,gate,route,reason){
    const q=quote(s,gate,route,{},false,true);
    return {gate,route,...q,after:view(project(s,q.order)),reason};
  }
  // Outside the home territory, keep finding unseen endings. Once every
  // ending is known, pair consecutive deliveries to unlock missing letters.
  function explore(s,choice){
    const c=s.caravan||blank(),last=recent(s),archive=choice===7;
    let best;
    for(let gate=0;gate<gates.length;gate++){
      if(isGate(choice)&&gate!==choice)continue;
      const n=routes(gate);
      for(let j=1;j<=n;j++){
        const route=(c.style[gate]+j)%n,o={gate,route};
        const fresh=!known(c,o),missing=!(c.links&(1<<school(o)));
        if(archive&&!fresh&&!missing)continue;
        const letter=missing&&link(last,o)>=0,untouched=c.style[gate]<0;
        const score=8*fresh+4*letter+2*untouched+Number(missing);
        if(!best||best.score<score){
          const reason=letter?'打通商路 · '+links[school(o)]:untouched?'初访此关':
            fresh?'寻访未录旧闻':missing?'寻访商路':'重游故地';
          best={gate,route,score,reason};
        }
      }
    }
    return best?simpleQuote(s,best.gate,best.route,best.reason):null;
  }
  // No choice means a recommendation. Choices 0..6 are always physical
  // gates; 7 is an optional archive search, never stored as a gate number.
  function simple(s,choice){
    if(choice!==undefined&&!inRange(choice,7))return null;
    const h=s.sect,v=view(s);
    if(choice===7)return isSect(h)&&v.tiers[h]===3&&(v.stars&(1<<h))?explore(s,7):null;
    if(!isSect(h)||(isGate(choice)&&!sides[choice].includes(h)))return explore(s,choice);
    const guard=s.caravan?.guards[h];
    let best,score=-1;
    for(const [gate,local] of sides.entries()){
      if(!local.includes(h)||(choice!==undefined&&choice!==gate))continue;
      const q=simpleQuote(s,gate,local.indexOf(h),'本门承运'),a=q.after;
      // Compare the actual post-delivery flags, including legacy co-signs.
      // At three flags refresh the garrison, letting another flag take over.
      const value=100*a.counts[h]+10*a.tiers[h]+2*a.used[h]+Number(gate===guard);
      if(value<=score)continue;
      if(a.peaks[h])q.reason=v.peaks[h]?'维持三关鼎盛':'达成三关鼎盛';
      else if(a.tiers[h]>v.tiers[h])q.reason=facilities[h]+'可升至 '+a.tiers[h]+' 级';
      else if(a.counts[h]>v.counts[h])q.reason='本门可据 '+a.counts[h]+'/3 关';
      else if(a.used[h]>v.used[h])q.reason='开拓本门新关';
      best=q;score=value;
    }
    return best;
  }
  function dispatch(s,choice,stamp){
    if(arguments.length!==3||!inRange(choice,7)||!inRange(stamp,200000)||
      stamp!==week(s)||!available(s))return false;
    const q=simple(s,choice);
    return !!q&&start(s,q.order);
  }
  function preview(s,gate,route,opt={}){
    const q=quote(s,gate,route,opt,false);
    if(!q)return null;
    return {...q,after:view(project(s,q.order))};
  }
  function simulate(s,gate,route,opt={}){
    const q=quote(s,gate,route,opt,false);
    return q?project(s,q.order):s;
  }
  function finish(s,gate,fast=true){
    const c=s.caravan,a=c?.active;
    if(!a||gate!==(fast?(a.borrow??a.gate):a.gate))return false;
    const {k,festival}=deliver(s,c,a,fast);
    const amounts=cargo(a);
    for(const [key,n] of Object.entries(amounts)){
      const owner=key==='stones'?s:s.paths;
      const gain=Math.min(n,Math.max(0,1e12-owner[key]));
      owner[key]+=gain;amounts[key]=gain;
    }
    G.log(s,'七关风云 · '+gates[a.gate]+'已交付，收到'+manifest(amounts)+(k<0?'。':'，商路来信「'+links[k]+'」。'),'gold');
    if(festival)G.log(s,'三关鼎盛 · '+G.schools[s.sect].name+'盛会开幕，山门永久留名。','gold');
    return true;
  }
  function tick(s,ms){
    const a=s.caravan?.active;
    if(!a||!Number.isFinite(ms)||ms<=0)return;
    const previous=a.ms;
    a.ms+=ms;
    if(a.ms>=(a.minutes??90)*minute)return finish(s,a.gate,false);
    if(previous<clue&&a.ms>=clue)G.log(s,'七关风云 · '+gates[a.gate]+'送回沿途线索，可在五宗经营查看。','jade');
  }
  function validHistory(c,old=false){
    const good=o=>object(o)&&inRange(o.week,200000)&&isGate(o.gate)&&
      (old?inRange(o.route,2):savedRoute(o.gate,o.route));
    if(!inRange(c.ends,(1<<(old?21:26))-1)||!inRange(c.links,63)||
      !Array.isArray(c.recent)||c.recent.length>2)return false;
    const [last,prev]=c.recent,a=c.active;
    if(!c.recent.every(o=>good(o)&&boolean(o.fast)&&known(c,o))||
      (prev&&prev.week>=last.week)||(!last&&(c.ends||c.links)))return false;
    if(prev&&prev.gate!==last.gate){
      const owner=o=>old&&o.gate===6?[2,1,5][o.route]:school(o);
      if(owner(last)===owner(prev)&&!(c.links&(1<<owner(last))))return false;
    }
    if(a===undefined)return !old||!!last;
    return !!(good(a)&&Number.isFinite(a.ms)&&a.ms>=0&&a.ms<deadline&&(!last||a.week>last.week));
  }
  function valid(s){
    const c=s?.caravan;
    if(c===undefined)return true;
    if(!object(c)||!s.clears?.[0]||c.version!==2||!validHistory(c))return false;
    if(!inRange(c.stars,31)||!inRange(c.count,200000)||!inRange(c.pinned,127)||
      !vector(c.points,5,n=>inRange(n,8))||!vector(c.guards,5,n=>n===-1||isGate(n))||
      !vector(c.style,7,(r,k)=>r===-1?!(c.pinned&(1<<k)):savedRoute(k,r)&&known(c,{gate:k,route:r}))||
      !vector(c.series,c.count%4,n=>inRange(n,25)&&!!(c.ends&(1<<n)))||
      !Array.isArray(c.cases)||c.cases.length>Math.min(6,Math.floor(c.count/4))||
      !c.cases.every(x=>object(x)&&inRange(x.school,5)&&boolean(x.open)&&[-1,0,1].includes(x.choice)&&
        (x.school===5?!x.open:c.links&(1<<x.school)))||
      new Set(c.cases.map(x=>x.school)).size!==c.cases.length)return false;
    if(c.series.some((n,i)=>{const o=c.recent[c.series.length-1-i];return o&&index(o)!==n}))return false;
    if(c.firstLink!==undefined&&(!isSect(c.firstLink)||!c.series.length||
      school(entry(c.series[0]))!==c.firstLink||!(c.links&(1<<c.firstLink))))return false;
    const [last,prev]=c.recent;
    if((c.count>0&&!last)||(c.count>1&&!prev))return false;
    const low=blank();
    for(let n=0;n<26;n++)if(c.ends&(1<<n)){
      const o=entry(n);
      if(c.style[o.gate]===-1)return false;
      build(low,o);
    }
    if(last&&prev&&index(last)===index(prev))build(low,last);
    if(c.points.some((p,i)=>p<low.points[i]||p>0&&!low.points[i]))return false;
    const {tiers,used}=territory(c,s.sect,rankHere(s));
    if(!vector(c.policies,5,(p,i)=>{
      if(!object(p)||!(p.wish===-1||isGate(p.wish)&&sides[p.wish].includes(i))||
        !boolean(p.fast)||!boolean(p.guard)||!boolean(p.sign))return false;
      const rank=rankOf(s,i),lv=tiers[i];
      if((c.stars&(1<<i))&&(rank<3||lv<2||used[i]<3))return false;
      if(p.fast&&(rank<1||lv<1)||!p.guard&&(rank<3||lv<2)||!p.sign&&(rank<4||lv<2))return false;
      if(p.chief!==-1&&(rank!==5||lv<1||![2*i,2*i+1].includes(p.chief)||!s.bonds?.people?.[p.chief]))return false;
      if(p.post!==-1&&(rank!==5||lv<3||!isGate(p.post)||sides[p.post].includes(i)||c.style[p.post]<0))return false;
      const k=c.guards[i],r=k===-1?-1:sides[k].indexOf(i);
      return k===-1||(rank>=3&&lv>=2&&p.guard&&r>=0&&c.guards.indexOf(k)===i&&
        known(c,{gate:k,route:r})&&c.recent.every(o=>o.gate!==k));
    }))return false;
    const signature=o=>o.signed===undefined||(isSect(o.signed)&&school(o)===5&&
      rankOf(s,o.signed)>=4&&tiers[o.signed]>=2&&sides[o.gate].includes(o.signed)&&pair(o).includes(o.signed));
    if(!c.recent.every(signature))return false;
    const a=c.active;
    if(!a)return true;
    if(a.simple!==undefined&&(a.simple!==true||a.swap!==undefined||a.borrow!==undefined||a.signed!==undefined))return false;
    if(!signature(a)||![undefined,60,90].includes(a.minutes)||a.ms>=(a.minutes??90)*minute)return false;
    const cart=pair(a);
    if(a.minutes===60&&!cart.some(i=>rankOf(s,i)>=1&&tiers[i]>=1))return false;
    if(a.swap!==undefined){
      if(!inRange(a.swap,11))return false;
      const source=cart[Math.floor(a.swap/6)],dest=a.swap%6;
      if(source===dest)return false;
      // Mutable policies and even the current school can change in transit.
      // Check the permanent prerequisites, never re-price a confirmed order.
      const hall=alternates[source]===dest&&tiers[source]>=1&&rankOf(s,source)>=1;
      const post=rankOf(s,dest)===5&&tiers[dest]===3&&c.style[a.gate]>=0&&!sides[a.gate].includes(dest);
      const market=tiers[dest]>=2&&used[dest]>=2;
      const common=dest===5&&(c.links&32)&&school(a)===5;
      if(!hall&&!post&&!market&&!common)return false;
    }
    if(a.borrow!==undefined&&(!isGate(a.borrow)||a.gate===a.borrow||
      !pair(a).some(i=>sides[a.borrow].includes(i)&&tiers[i]>=1&&rankOf(s,i)>=2)))return false;
    if(a.hold!==undefined&&(!isSect(a.hold)||!prev||prev.gate===last.gate||prev.gate===a.gate||
      !sides[prev.gate].includes(a.hold)||school(prev)!==a.hold||rankOf(s,a.hold)<3||tiers[a.hold]<2))return false;
    return true;
  }
  return {gates,sides,links,minute,deadline,clue,week,index,school,link,recent,available,valid,cargo,manifest,accept,finish,tick,
    pair,hubs,marks,facilities,routes,migrate,rejoin,view,manage,preview,simulate,arrived,simple,dispatch};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunCaravan=create;
})(globalThis);
