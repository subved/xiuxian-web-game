/* 十境同游 · Only a fresh, eligible departure can advance the persistent book.
 * Battles resolve synchronously and are saved before showing the first frame.
 * An interrupted playback never needs to re-enter combat or grant a prize. */
(function(root){
'use strict';
const clamp=(n,top,alt=0)=>Number.isInteger(n)&&n>=0&&n<=top?n:alt;
const clone=v=>JSON.parse(JSON.stringify(v));
const modes=['expedition','escort','hidden','solo'];
const schools=['剑势','合鸣','守护','回春','焰毒','背水','御灵','破阵'];
const health=[30,30,60,60,40,40,50,50],risk=[60,60,80,80,70,70,70,70];
const version=42;
const empty=()=>({serial:0,recent:[],saved:[],marks:[],prints:[],weeks:[],plans:{}});
const book=s=>s.duo?.voyages||empty();
function write(s){
  const d=s.duo||(s.duo={});
  return d.voyages||(d.voyages=empty());
}
function eligible(s,id){
  const p=s.bonds?.people?.[id];
  return !!p&&p.points>=200&&p.chapter>=3;
}
function knownZone(s,z){return Number.isInteger(z)&&z>=0&&z<10&&!!s.clears[1]&&(z<2||!!s.clears[z])}
function furthest(s){
  for(let i=9;i>=0;i--)if(knownZone(s,i))return i;
  return -1;
}
function picked(s){
  const plan=book(s).plans.expedition;
  // V20.141 wrote the default zero even when nobody touched the map.
  // An explicit zero in the new selector is a real choice.
  const id=plan?.pick??(plan?.z||-1);
  return knownZone(s,id)?id:-1;
}
function selectZone(s,id){
  if(id===-1?furthest(s)<0:!knownZone(s,id))return false;
  const plans=write(s).plans;
  plans.expedition={...plans.expedition,pick:id,z:id<0?furthest(s):id};
  return true;
}
function seedOf(a,b){
  let x=(a|0)^Math.imul(b+1,0x9e3779b1);
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>1)||1;
}
const week=s=>Math.floor((Math.floor((s.clock+28800000)/86400000)+3)/7);
const weeklyZone=w=>((w-2974)%10+10)%10;
const defaultPrefs=(B,i)=>B.duoPrefs[i].slice();
function applySchool(B,o,main){
  if(!Number.isInteger(main)||!schools[main])return;
  Object.assign(o,{main,sub:main^1,prefs:defaultPrefs(B,main),heal:health[main],risk:risk[main]});
}
// A preset only chooses existing, unlocked options. It never runs a fight,
// inspects a future draw or changes the player's shared party.
const gearKeys=['main','sub','prefs','path','risk','heal','hold','force','plan','imprint','letter','fork','relics'];
const loadout=o=>Object.fromEntries(gearKeys.map(k=>[k,o[k]]));
function custom(s,o){
  const last=book(s).plans[o.mode];
  const prior=last?.preset?last.manual:last;
  return {...o,...(o.preset&&prior?.main!=null?loadout(prior):{}),preset:0};
}
function equipPreset(G,s,o,z,mode,preset){
  const long=mode==='expedition',steady=preset===2,rush=preset===3;
  // Prefer breaking a shield, dispelling a mark or burning through healing
  // in the realms that reward it. Spirit cards require an equipped pet.
  const school=[0,7,4,3,7,1,4,2,s.paths.companion>=0?6:1,2][z];
  applySchool(G.Bonds,o,steady?2:rush?0:school);
  o.path=steady?'safe':rush?'risk':'plan';
  o.plan=steady?4:rush?0:[0,5,0,4,5,0,4,3,0,3][z];
  o.force=false;o.hold=undefined;o.challenge=0;o.fork=0;
  const letters=G.Training.letters(s);
  o.letter=long?((steady?[3,1,2]:[2,3,1]).find(i=>letters.includes(i))||0):0;
  const prints=book(s).prints;
  o.imprint=long?(o.prefs.find(i=>prints.includes(i))||0):0;
  const owned=G.Atlas.treasures(s);
  const priority=steady?[4,0,3,6,9]:rush?[5,1,4,9,0]:[z,4,0,5,3,9,6,1];
  const items=[...new Set([...priority,...owned])].filter(i=>owned.includes(i));
  o.relics=items.slice(0,owned.length>=3?2:1).map((id,slot)=>({
    id,slot,node:long?(id===4?7:10):mode==='escort'?3:1
  }));
}
function prepare(G,s,request={}){
  const B=G.Bonds,A=G.Atlas,T=G.Training,b=book(s);
  const mode=modes.includes(request.mode)?request.mode:modes[0],long=mode==='expedition';
  const o={...b.plans[mode],...request};
  const currentWeek=week(s),weekly=long&&Number.isInteger(request.week)&&request.week<=currentWeek&&request.week>currentWeek-64;
  const chosen=long?picked(s):-1;
  const z=weekly?weeklyZone(request.week):long?
    clamp(request.zone??request.z,9,chosen<0?Math.max(0,furthest(s)):chosen):clamp(request.zone??o.z,9);
  const ids=B.roster.map((_,i)=>i).filter(i=>eligible(s,i));
  const id=mode==='solo'?-1:request.buddy??(ids.includes(o.id)?o.id:ids.includes(s.duo?.follower)?s.duo.follower:ids[0]??-1);
  // Older plans and explicit options stay manual, including intentionally
  // empty slots. Feeding a prepared preset back in recomputes it for the map.
  const explicit=gearKeys.some(k=>Object.hasOwn(request,k))||request.challenge!==undefined;
  const preset=mode==='solo'?0:clamp(request.preset??(explicit?0:o.preset),3,o.main==null?1:0);
  if(preset)equipPreset(G,s,o,z,mode,preset);
  const w=id<0?null:T.weapon(s,id);
  const main=clamp(o.main,7,2),sub=clamp(o.sub,7,main^1);
  const challenge=long?clamp(o.challenge,3):0;
  const letter=long&&challenge!==1&&!(weekly&&o.letter===5)&&T.letters(s).includes(o.letter)?o.letter:0;
  const imprint=long&&challenge!==1&&b.prints.includes(o.imprint)?clamp(o.imprint,32):0;
  const fork=letter===5&&o.fork===1?1:0;
  const seed=weekly?seedOf(4210,request.week):seedOf(s.created+z*12347,b.serial*2+fork);
  const prefs=Array.isArray(o.prefs)?[...new Set(o.prefs.filter(i=>i>0&&clamp(i,32)))].slice(0,3):defaultPrefs(B,main);
  const relics=[],available=A.treasures(s),nodes=long?[1,3,5,7,10]:mode==='escort'?[1,2,3]:[1];
  if(mode!=='solo'&&Array.isArray(o.relics))for(const r of o.relics){
    if(!r||!available.includes(r.id)||!nodes.includes(r.node)||![0,1].includes(r.slot)||
      (r.slot===1&&available.length<3)||relics.some(i=>i.id===r.id||i.slot===r.slot))continue;
    relics.push({id:r.id,node:r.node,slot:r.slot});
  }
  const plan=clamp(o.plan,6,s.bonds?.strategy[id]||0);
  return {mode,id,z,seed,preset,main,sub:sub===main?main^1:sub,prefs,rank:w?.stage||0,branch:w?.branch??-1,
    path:['safe','risk'].includes(o.path)?o.path:'plan',risk:clamp(o.risk,100,risk[main]),heal:clamp(o.heal,100,health[main]),
    hold:clamp(o.hold,15,-1)>=0?o.hold:undefined,force:!!o.force,plan,letter,imprint,fork,challenge,
    light:challenge===2,route:clamp(o.route,2),relics,promises:id>=0&&['escort','expedition'].includes(mode)?A.promises(s,id):[],
    ...(weekly?{week:request.week}:{}),trial:!!request.trial};
}
function lock(G,s,o,trial=false){
  if(o.mode!=='solo'&&!eligible(s,o.id))return '请选好感达到 200 且已读完传记第三章的道友';
  if(o.mode!=='expedition')return G.Atlas.open(s,o.z,o.mode,o.id,o.route,trial)?'':'请回地方志查看解锁条件';
  if(!s.clears[1])return '任意难度首通寒月洞后，开启青竹林与寒月洞远征';
  if(!knownZone(s,o.z))return '先通关'+G.zones[o.z].name;
  if(o.challenge===3&&book(s).marks[o.z]?.first!==o.id)return '故人印需要邀请本境首胜时的道友';
  if(o.week!==undefined&&o.week!==week(s)&&!trial)return '往期战题只可试跑';
  return '';
}
function remember(s,o){
  const {mode,id,z,preset}=o,plans=write(s).plans,old=plans[mode];
  const manual=old?.preset?old.manual:old?.main!=null?loadout(old):null;
  plans[mode]={...loadout(o),id,z,preset,...(preset&&manual?{manual}:{}),
    ...(mode==='expedition'?{pick:picked(s)}:{})};
}
// Share repeated labels, card lists and maximum health across frames. All
// recorded log lines are original events, independent of future rule changes.
function packFrames(frames){
  const labels=[],lookup=new Map();
  function key(t){if(!lookup.has(t)){lookup.set(t,labels.length);labels.push(t)}return lookup.get(t)}
  const rows=frames.map(f=>[f.node,f.turn,key(f.name),...f.hp,...f.guard,f.enemy,f.total,f.shield,
    f.tickets,Number(f.chase),f.rope,key(f.cards.join(',')),key(JSON.stringify([f.options,f.cd,f.casts,f.combo])),...f.log.map(key)]);
  return {labels,rows,max:frames[0].max};
}
function unpack({max,labels,rows}){
  const n=max.length;
  return rows.map(([node,turn,title,...r])=>{
    const hp=r.splice(0,n),guard=r.splice(0,n);
    const [enemy,total,shield,tickets,chase,rope,cards,detail,...log]=r;
    const [options,cd,casts,combo]=JSON.parse(labels[detail]);
    return {node,turn,name:labels[title],hp,guard,max,enemy,total,shield,tickets,chase:!!chase,rope,
      options,cd,casts,combo,cards:labels[cards]?labels[cards].split(',').map(Number):[],log:log.map(i=>labels[i])};
  });
}
// Store only the values the shared stage consumes. A full multiplayer view
// includes the combat kit and logs, repeated for every strike and every save.
function packActions(rounds){
  const state=v=>[v.hp,v.shield,...v.team.flatMap(u=>[u.hp,u.guard])];
  return rounds.map(round=>{
    if(!round?.steps?.length)return null;
    return [state(round.steps[0].before),...round.steps.map(a=>{
      const owner=a.actors[a.slot];
      return [a.kind,a.slot,a.art,owner?.skill??0,owner?.spell??-1,owner?.name||a.legendName||'',+a.stopped,
        a.damage,a.arts??null,state(a.view),...a.actors.map(u=>[u.taken,u.heal,
          +u.cast|u.fall<<1|u.hit<<2|u.revive<<3|u.shield<<4])];
    })];
  });
}
function expandRound(G,r,f,index){
  const row=r.history?.actions?.[index];
  if(!row?.length||!f.turn)return;
  function decode([hp,shield,...team]){
    return {hp,shield,team:f.max.map((max,i)=>{
      const id=i?r.o.id:-1;
      return {id,role:i?G.Bonds.roster[id].role:0,hp:team[i*2],guard:team[i*2+1],max};
    })};
  }
  let prior=decode(row[0]);
  const steps=row.slice(1).map(([kind,slot,art,skill,spell,label,stop,damage,arts,hp,...stats])=>{
    const before=prior,view=prior=decode(hp);
    const actors=view.team.map(({id,role,hp},i)=>{
      const [taken,heal,flags]=stats[i];
      return {id,role,hp,taken,heal,cast:!!(flags&1),fall:!!(flags&2),hit:!!(flags&4),revive:!!(flags&8),
        shield:!!(flags&16),damage:slot===i?damage:0,
        ...(i===slot&&id>=0&&{name:label,skill:skill===2&&!G.spells[spell]?0:skill,spell})};
    });
    return {kind,slot,art,arts,before,view,actors,damage,turn:f.turn,stopped:!!stop,combo:kind==='combo',
      legendName:slot<0?label:'',defeated:!view.hp,focus:Math.max(0,slot),
      reply:kind==='boss'?actors.findIndex(a=>a.hit):-1,shieldLoss:Math.max(0,before.shield-view.shield),minionLoss:0};
  });
  return {turn:f.turn,steps};
}
function describe(r){return r.win?'第 '+r.turn+' 轮胜出':'第 '+r.stop+' 站 · '+r.why}
function depart(G,s,request,trial=false){
  const o=prepare(G,s,request),error=lock(G,s,o,trial);
  if(error)return {error};
  const snapshot=G.Bonds.duoSnapshot(G,s,o);
  const rounds=[],result=G.Bonds.duoRun(G,s,{...o,snapshot:clone(snapshot)},rounds);
  const {win,why,stop,turn,cards,risk,haz,frames}=result;
  const last=frames[frames.length-1],low=Math.min(...last.hp.map((n,i)=>n/last.max[i]));
  const entry={v:version,o,win,why,stop,turn,cards,risk,haz,low,snapshot,sex:s.sex,history:{...packFrames(frames),actions:packActions(rounds)}};
  if(trial)return {entry,frames,trial:true};
  if(result.forgone)entry.forgone=result.forgone;
  const b=write(s);
  if(o.week===undefined)remember(s,o);
  entry.serial=++b.serial;
  let note='';
  if(o.mode==='expedition'){
    if(win){
      const m=b.marks[o.z]||(b.marks[o.z]={first:o.id,schools:0,count:0,seals:0});
      m.count++;
      m.schools|=1<<o.main;
      m.seals|=1|(!o.relics.length?2:0)|(turn<=8?4:0)|(o.challenge?4<<o.challenge:0);
      m.fast=Math.min(m.fast||15,turn);
      if(m.count===1)note='行卷初成 · 可从手牌中选一张拓印';
      if(G.Training.complete(s,o.id,'win'))note+=(note?'。':'')+G.Bonds.roster[o.id].name+'已记下神兵远征事迹';
    }
    if(o.week!==undefined&&win){
      const prev=b.weeks.find(w=>w.week===o.week);
      if(!prev||turn<prev.turn||turn===prev.turn&&low>prev.low){
        b.weeks=[{week:o.week,turn,low},...b.weeks.filter(w=>w!==prev)].slice(0,52);
      }
    }
  }else note=G.Atlas.settle(s,{...o,zone:o.z,buddy:o.id,trial:false},result)||'';
  entry.note=note;
  b.recent=[entry,...b.recent].slice(0,3);
  return {entry,frames,trial:false};
}
function records(s){
  const b=book(s);
  return [...b.recent,...b.saved.filter(v=>v&&!b.recent.some(x=>x.serial===v.serial))];
}
function pin(s,serial){
  const b=book(s),r=b.recent.find(v=>v.serial===serial);
  if(!r)return false;
  b.saved[r.o.z]=r;
  return true;
}
function imprint(s,serial,id){
  const record=records(s).find(v=>v.serial===serial);
  if(!record?.win||record.o.mode!=='expedition'||!clamp(id,32)||!record.cards.includes(id))return false;
  write(s).prints[record.o.z]=id;
  return true;
}
function compare(G,s,r,choice){
  if(!r.snapshot||r.v!==version)return {error:'这份战报仅供回看'};
  const o=clone(r.o);
  if(choice==='current'){
    if(o.id>=0&&!eligible(s,o.id))return {error:'原道友暂时无法上阵'};
    const w=G.Training.weapon(s,o.id);
    o.rank=w?.stage||0;o.branch=w?.branch??-1;
  }else{
    o.snapshot=clone(r.snapshot);
    if(choice==='route')o.path=r.risk?'safe':'risk';
    else if(choice==='shop'&&r.forgone)o.skipSupplyInReplay=true;
    else if(choice==='hold')o.hold=(o.hold??([5,6].includes(o.main)&&o.z===1?4:0))===4?0:4;
    else if(choice==='heal')o.heal=o.heal>=50?30:60;
    else return {error:'请选择一种试跑方式'};
  }
  const rounds=[];let result;
  try{result=G.Bonds.duoRun(G,s,o,rounds)}
  catch{return {error:'阵容记录不完整，仍可查看原战报'}}
  const {frames,...stats}=result;
  return {entry:{...stats,o,history:{actions:packActions(rounds)},snapshot:o.snapshot??G.Bonds.duoSnapshot(G,s,o),sex:choice==='current'?s.sex:r.sex},frames,trial:true,original:r};
}
function valid(s){
  const b=s.duo?.voyages;
  if(b===undefined)return true;
  const number=(x,max=1e14,min=0)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  const list=(a,limit,each)=>Array.isArray(a)&&a.length<=limit&&a.every(each);
  const optional=f=>v=>v===null||f(v);
  const card=i=>number(i,40,1);
  function record(r){
    if(!r||!number(r.serial,b.serial,1)||!r.o||!modes.includes(r.o.mode)||!number(r.o.z,9)||
      !number(r.o.id,20,r.o.mode==='solo'?-1:0)||!number(r.o.main,7)||!number(r.turn,15)||
      !number(r.stop,10)||!number(r.haz,2)||!list(r.cards,3,card)||typeof r.win!=='boolean'||
      (r.forgone!==undefined&&!number(r.forgone,32,1)))return false;
    const h=r.history;
    if(!h||!list(h.max,2,x=>number(x,1e14,1))||h.max.length!==(r.o.mode==='solo'?1:2)||
      !list(h.labels,4096,x=>typeof x==='string')||!list(h.rows,60,row=>list(row,256,x=>number(x)))||!h.rows.length)return false;
    if(h.actions!==undefined){
      const n=h.max.length,health=a=>list(a,2+2*n,x=>number(x))&&a.length===2+2*n;
      const label=x=>typeof x==='string'&&x.length<=128;
      const cue=x=>!x||typeof x==='object'&&(!x.chain||label(x.chain))&&(!x.link||
        (['same','grow','counter'].includes(x.link.kind)&&number(x.link.from,4)&&number(x.link.to,4)&&label(x.link.name)));
      const step=a=>Array.isArray(a)&&a.length===10+n&&['ally','combo','boss','status','frozen'].includes(a[0])&&
        number(a[1],n-1,-3)&&(a[1]>=0||!['ally','frozen'].includes(a[0]))&&number(a[2],999,-1)&&number(a[3],10,-1)&&
        number(a[4],999,-1)&&label(a[5])&&number(a[6],1)&&number(a[7])&&cue(a[8])&&health(a[9])&&
        a.slice(10).every(u=>Array.isArray(u)&&u.length===3&&number(u[0])&&number(u[1])&&number(u[2],31));
      if(!list(h.actions,h.rows.length,optional(a=>Array.isArray(a)&&a.length>=2&&a.length<=12&&health(a[0])&&a.slice(1).every(step))))return false;
    }
    try{
      return unpack(h).every(f=>number(f.node,10,1)&&number(f.turn,15)&&typeof f.name==='string'&&
        list(f.log,256,x=>typeof x==='string')&&list(f.options,3,card)&&list(f.cards,3,card)&&
        list(f.cd,2,row=>list(row,3,x=>number(x)))&&list(f.casts,2,v=>typeof v==='boolean'));
    }catch{return false}
  }
  return b&&number(b.serial)&&b.plans&&typeof b.plans==='object'&&!Array.isArray(b.plans)&&
    list(b.marks,10,optional(m=>m&&number(m.first,20)&&number(m.count)&&number(m.schools,255)&&number(m.seals,63)&&number(m.fast,15)))&&
    list(b.weeks,52,w=>w&&number(w.week)&&number(w.turn,15)&&Number.isFinite(w.low))&&
    list(b.prints,10,optional(i=>number(i,32,1)))&&list(b.recent,3,record)&&list(b.saved,10,optional(record));
}
const moduleApi={valid,prepare,custom,applySchool,eligible,knownZone,furthest,picked,selectZone,lock,depart,book,remember,pin,records,imprint,compare,packFrames,unpack,expandRound,
  week,weeklyZone,schools,describe,version};
root.YunDuo=moduleApi;
if(typeof module!=='undefined'&&module.exports)module.exports=moduleApi;
})(typeof window!=='undefined'?window:globalThis);
