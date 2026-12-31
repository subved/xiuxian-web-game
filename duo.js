/* 十境同游 · Only a fresh, eligible departure can advance the persistent book.
 * Battles resolve synchronously and are saved before showing the first frame.
 * An interrupted playback never needs to re-enter combat or grant a prize. */
(function(root){
'use strict';
const clamp=(n,top,alt=0)=>Number.isInteger(n)&&n>=0&&n<=top?n:alt;
const clone=v=>JSON.parse(JSON.stringify(v));
const modes=['expedition','escort','hidden','solo'];
const detours=['hunt','surge','mutant','grotto'];
const names={hunt:'稀有追猎',surge:'妖兽暴动',mutant:'首领异变',grotto:'洞天福地',trio:'三人偶遇'};
const tiers=['普通','困难','噩梦','炼狱'];
// A second journal sequence keeps every old voyage seed and serial stable.
const sideBase=1000000000;
function label(o){
  const kind=o.encounter?names[o.encounter]:'双人远征';
  return o.tier?tiers[o.tier]+' · '+kind:o.encounter?kind:'';
}
function mob(G,o,f){
  if(detours.includes(o.encounter))return G.Bonds.detourEnemy(G,o.z,o.encounter,f.node,o.variant).mob;
}
const schools=['剑势','合鸣','守护','回春','焰毒','背水','御灵','破阵'];
const health=[30,30,60,60,40,40,50,50],risk=[60,60,80,80,70,70,70,70];
// Previous journals replay their saved frames. Re-simulating their old
// equipment under the new rules would not be a single-change comparison.
const version=43;
const empty=()=>({serial:0,recent:[],saved:[],marks:[],weeks:[],plans:{}});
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
const gearKeys=['main','sub','prefs','path','risk','heal','hold','force','plan'];
const loadout=o=>Object.fromEntries(gearKeys.map(k=>[k,o[k]]));
function custom(s,o){
  const last=book(s).plans[o.mode];
  const prior=last?.preset?last.manual:last;
  return {...o,...(o.preset&&prior?.main!=null?loadout(prior):{}),preset:0};
}
function equipPreset(G,s,o,z,preset){
  const steady=preset===2,rush=preset===3;
  // Prefer breaking a shield, dispelling a mark or burning through healing
  // in the realms that reward it. Spirit cards require an equipped pet.
  const school=[0,7,4,3,7,1,4,2,s.paths.companion>=0?6:1,2][z];
  applySchool(G.Bonds,o,steady?2:rush?0:school);
  o.path=steady?'safe':rush?'risk':'plan';
  o.plan=steady?4:rush?0:[0,5,0,4,5,0,4,3,0,3][z];
  o.force=false;o.hold=undefined;o.challenge=0;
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
  // A map change recalculates a preset but preserves a manual plan.
  const explicit=gearKeys.some(k=>Object.hasOwn(request,k))||request.challenge===2||request.challenge===3;
  const preset=mode==='solo'?0:clamp(request.preset??(explicit?0:o.preset),3,o.main==null?1:0);
  if(preset)equipPreset(G,s,o,z,preset);
  const w=id<0?null:T.weapon(s,id);
  const main=clamp(o.main,7,2),sub=clamp(o.sub,7,main^1);
  // Keep the original challenge IDs, seal bits and ordinary seed sequence.
  const challenge=long&&(o.challenge===2||o.challenge===3)?o.challenge:0;
  const trio=mode==='hidden'&&request.encounter==='trio';
  const encounter=trio||long&&detours.includes(request.encounter)?request.encounter:undefined;
  const sequence=encounter?(b.special||0)*2+1:b.serial*2;
  const seed=trio&&Number.isInteger(request.seed)?request.seed>>>0:
    weekly?seedOf(4210,request.week):seedOf(s.created+z*12347,sequence);
  const prefs=Array.isArray(o.prefs)?[...new Set(o.prefs.filter(i=>i>0&&clamp(i,32)))].slice(0,3):defaultPrefs(B,main);
  const plan=clamp(o.plan,6,s.bonds?.strategy[id]||0);
  return {mode,id,z,seed,preset,main,sub:sub===main?main^1:sub,prefs,rank:w?.stage||0,branch:w?.branch??-1,
    path:['safe','risk'].includes(o.path)?o.path:'plan',risk:clamp(o.risk,100,risk[main]),heal:clamp(o.heal,100,health[main]),
    hold:clamp(o.hold,15,-1)>=0?o.hold:undefined,force:!!o.force,plan,challenge,
    light:challenge===2,route:clamp(o.route,2),promises:id>=0&&['escort','expedition'].includes(mode)?A.promises(s,id):[],
    ...(long?{tier:clamp(request.tier,3)}:{}),
    ...(encounter?{encounter,variant:clamp(request.variant,3)}:{}),
    ...(encounter==='trio'?{guest:request.guest}:{}),
    ...(weekly&&!encounter?{week:request.week}:{}),trial:!!request.trial};
}
function lock(G,s,o,trial=false,automatic=false){
  if(o.mode!=='solo'&&!eligible(s,o.id))return '请选好感达到 200 且已读完传记第三章的道友';
  if(o.encounter){
    if(o.encounter==='trio'&&(o.guest===o.id||!eligible(s,o.guest)))return '暂无可同行的第三位道友';
    return automatic&&G.isDungeon(s.run)&&s.run.z===o.z&&s.clears[o.z]&&G.Atlas.follow(s)===o.id?'':'请在重游秘境时触发奇遇';
  }
  if(o.mode!=='expedition')return G.Atlas.open(s,o.z,o.mode,o.id,o.route,trial)?'':'请回地方志查看解锁条件';
  if(automatic&&G.isDungeon(s.run)&&s.run.z===o.z&&s.clears[o.z])return '';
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
      const id=i===2?r.o.guest:i?r.o.id:-1;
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
function describe(r){
  const title=label(r.o);
  return (title?title+' · ':'')+(r.win?'第 '+r.turn+' 轮胜出':'第 '+r.stop+' 站 · '+r.why);
}
function depart(G,s,request={},trial=false,automatic=false){
  if(automatic&&G.isDungeon(s.run)&&(!request.mode||request.mode==='expedition'))request={...request,tier:s.run.tier};
  const o=prepare(G,s,request);
  if(request.encounter!==o.encounter||o.encounter&&request.week!==undefined)return {error:'奇遇类型无效'};
  const error=lock(G,s,o,trial,automatic);
  if(error)return {error};
  const snapshot=G.Bonds.duoSnapshot(G,s,o);
  const rounds=[],result=G.Bonds.duoRun(G,s,{...o,snapshot:clone(snapshot)},rounds);
  const {win,why,stop,turn,cards,risk,haz,frames}=result;
  const last=frames[frames.length-1],low=Math.min(...last.hp.map((n,i)=>n/last.max[i]));
  const entry={v:version,o,win,why,stop,turn,cards,risk,haz,low,snapshot,sex:s.sex,history:{...packFrames(frames),actions:packActions(rounds)}};
  if(trial)return {entry,frames,trial:true};
  if(result.forgone)entry.forgone=result.forgone;
  const b=write(s);
  if(!automatic&&o.week===undefined)remember(s,o);
  let note='';
  if(o.encounter){
    b.special=(b.special||0)+1;
    entry.serial=sideBase+b.special;
    // The travel log alone settles sightings and detour rewards.
    note=o.encounter==='hunt'?frames[0].name:'';
  }else entry.serial=++b.serial;
  if(!o.encounter&&o.mode==='expedition'){
    G.Caravan.finish(s,5);
    if(win){
      const m=b.marks[o.z]||(b.marks[o.z]={first:o.id,schools:0,count:0,seals:0});
      m.count++;
      m.schools|=1<<o.main;
      m.seals|=1|(turn<=8?4:0)|(o.challenge?4<<o.challenge:0);
      m.fast=Math.min(m.fast||15,turn);
      if(m.count===1)note='本境首胜已记入行卷';
      if(G.Training.complete(s,o.id,'win'))note+=(note?'。':'')+G.Bonds.roster[o.id].name+'已记下神兵远征事迹';
    }
    if(o.week!==undefined&&win){
      const prev=b.weeks.find(w=>w.week===o.week);
      if(!prev||turn<prev.turn||turn===prev.turn&&low>prev.low){
        b.weeks=[{week:o.week,turn,low},...b.weeks.filter(w=>w!==prev)].slice(0,52);
      }
    }
  }else if(!o.encounter)note=G.Atlas.settle(s,{...o,zone:o.z,buddy:o.id,trial:false},result)||'';
  entry.note=note;
  b.recent=[entry,...b.recent].slice(0,3);
  return {entry,frames,trial:false};
}
function records(s){
  const b=book(s);
  const rows=[...b.recent,...b.saved.filter(v=>v&&!b.recent.some(x=>x.serial===v.serial))];
  if(b.spotlight&&!rows.some(x=>x.serial===b.spotlight.serial))rows.push(b.spotlight);
  return rows;
}
function spotlight(s,serial){
  const b=book(s);
  if(serial===0){delete b.spotlight;return true}
  const r=records(s).find(v=>v.serial===serial);
  if(!r)return false;
  b.spotlight=r;
  return true;
}
function pin(s,serial){
  const b=book(s),r=records(s).find(v=>v.serial===serial);
  if(!r)return false;
  b.saved[r.o.z]=r;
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
  try{
    // Change the party alone. V20.153 expeditions have an unmarked base
    // and must keep their original enemies even with today's equipment.
    if(choice==='current'&&o.mode==='expedition'){
      o.snapshot=G.Bonds.duoSnapshot(G,s,o);
      o.snapshot.base=clone(r.snapshot.base);
    }
    result=G.Bonds.duoRun(G,s,o,rounds);
  }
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
    if(!r||!r.o||!modes.includes(r.o.mode)||!number(r.o.z,9)||
      !number(r.o.id,20,r.o.mode==='solo'?-1:0)||!number(r.o.main,7)||!number(r.turn,15)||
      !number(r.stop,10)||!number(r.haz,2)||!list(r.cards,3,card)||typeof r.win!=='boolean'||
      (r.forgone!==undefined&&!number(r.forgone,32,1)))return false;
    const o=r.o,trio=o.encounter==='trio',size=trio?3:o.mode==='solo'?1:2;
    if(o.tier!==undefined&&(!number(o.tier,3)||o.mode!=='expedition'))return false;
    if(o.encounter!==undefined){
      if(!number(r.serial,sideBase+(b.special||0),sideBase+1)||!number(o.variant,3))return false;
      if(trio?(o.mode!=='hidden'||!number(o.guest,20)||o.guest===o.id):
        (o.mode!=='expedition'||!detours.includes(o.encounter)))return false;
    }else if(!number(r.serial,b.serial,1))return false;
    const h=r.history;
    if(!h||!list(h.max,size,x=>number(x,1e14,1))||h.max.length!==size||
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
        list(f.cd,size,row=>list(row,3,x=>number(x)))&&list(f.casts,size,v=>typeof v==='boolean'));
    }catch{return false}
  }
  return b&&number(b.serial)&&b.plans&&typeof b.plans==='object'&&!Array.isArray(b.plans)&&
    list(b.marks,10,optional(m=>m&&number(m.first,20)&&number(m.count)&&number(m.schools,255)&&number(m.seals,63)&&number(m.fast,15)))&&
    list(b.weeks,52,w=>w&&number(w.week)&&number(w.turn,15)&&Number.isFinite(w.low))&&
    (b.prints===undefined||list(b.prints,10,optional(i=>number(i,32,1))))&&
    (b.special===undefined||number(b.special,1e14-sideBase))&&
    (b.spotlight===undefined||record(b.spotlight))&&list(b.recent,3,record)&&list(b.saved,10,optional(record));
}
// Called only after validation. Never edit historical frames, the character's
// ordinary gear, or the hidden-boss reward/claim flags in the gazetteer.
function migrate(s){
  const b=s.duo?.voyages;
  if(!b)return;
  delete b.prints;
  for(const m of b.marks)if(m)m.seals&=~(2|8);
  function clean(o){
    if(!o||typeof o!=='object')return;
    delete o.letter;delete o.imprint;delete o.fork;delete o.relics;
    if(o.challenge===1)o.challenge=0;
    if(Array.isArray(o.promises)&&o.promises.includes(2))o.promises=o.promises.filter(i=>i!==2);
  }
  for(const plan of Object.values(b.plans)){
    clean(plan);clean(plan?.manual);
  }
  for(const r of [...b.recent,...b.saved,b.spotlight]){
    if(!r)continue;
    clean(r.o);
    if(r.v===version||typeof r.note!=='string')continue;
    r.note=r.note.replace('行卷初成 · 可从手牌中选一张拓印','本境首胜已记入行卷');
    if(r.note.includes('开光'))r.note=r.o.mode==='solo'?'隐首已收录':'双人首胜已记入地方志';
  }
}
const moduleApi={valid,migrate,prepare,custom,applySchool,eligible,knownZone,furthest,picked,selectZone,lock,depart,book,remember,pin,records,compare,packFrames,unpack,expandRound,
  week,weeklyZone,schools,describe,version,label,mob,spotlight};
root.YunDuo=moduleApi;
if(typeof module!=='undefined'&&module.exports)module.exports=moduleApi;
})(typeof window!=='undefined'?window:globalThis);
