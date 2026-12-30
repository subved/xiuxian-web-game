/* Real dungeon time only. Timers, travel draws and combat seeds are separate
 * from ordinary loot, the player’s active battle and multiplayer raid slots. */
(function(root){
'use strict';
let G;
const minute=60000,periods=[15,30,120,240];
const roads=['surge','spring','mutant','grotto'];
const kinds=['meet','story','couple','rescue','trio','weapon','voyage','hunt','boss',...roads];
const init=game=>{G=game};
const data=s=>s.duo?.travel;
const story=(s,id)=>data(s)?.stories[id]??null;
const visible=(s,e)=>e.kind!=='couple'||!!G.Bonds.activePartner(s,e.id);
const events=s=>data(s)?.events.filter(e=>visible(s,e))??[];
function read(s){
  const t=data(s);
  if(t)t.seen=t.seq;
}
function draw(s,seq,channel){
  let n=(s.created^Math.imul(seq+1,0x9e3779b9)^Math.imul(channel+1,0x85ebca6b))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
const interval=(s,i,n)=>(periods[i]+draw(s,n,i)%(periods[i]+1))*minute;
function fresh(s){
  return {seq:0,seen:0,paid:0,credit:0,round:[0,0,0,0],left:periods.map((_,i)=>interval(s,i,0)),events:[],stories:[]};
}
// Without a follower only meetings advance. A new friend can track
// beasts immediately. The two combat clocks wait for the bond requirement.
const solo=[0],tracking=[0,2],all=[0,1,2,3];
function timers(s,id){return id<0?solo:G.Voyage.eligible(s,id)?all:tracking}
function status(s){
  const id=G.Atlas.follow(s),z=G.isDungeon(s.run)?s.run.z:-1,t=data(s);
  const active=z>=0&&!!s.clears[z]&&(id>=0||!!s.bonds?.people.some(Boolean));
  const left=t?.left??fresh(s).left,indices=timers(s,id);
  return {id,z,active,next:Math.min(...indices.map(i=>left[i])),
    count:t?.seq||0,unread:events(s).filter(e=>e.seq>t.seen).length};
}
// Carry fractions forward. First-clear grants, estate income, repeat views
// and all simulated events have no part in this budget.
function credit(s,amount){
  const t=data(s);
  if(t&&G.Atlas.follow(s)>=0)t.credit+=amount;
}
// Keep a single real battle apart from the rotating journal and the player's
// pinned collection. An unread first victory outranks a routine repeat.
const weight=e=>e.first?6:e.kind==='boss'?5:e.kind==='hunt'&&e.found?4:
  ['grotto','mutant','trio'].includes(e.kind)?3:e.kind==='voyage'?1:2;
function retain(s,t,e){
  if(!e.serial)return;
  if(!t.reel||t.reel.seq<=t.seen||weight(e)>=weight(t.reel)){
    G.Voyage.spotlight(s,e.serial);
    t.reel=e;
  }
}
// Capture small before/after deltas, even if a day of encounters rolls off
// the 20-note list. The atlas and personal stories remain authoritative.
function snapshot(s){
  const t=data(s);
  return {seq:t?.seq||0,iron:t?.iron||0,herbs:t?.herbs||0,springs:t?.springs||0,
    acts:G.Bonds.roster.map((_,i)=>(story(s,i)?.variant??-1)+1),
    maps:G.zones.map((_,z)=>{
      const m=s.duo?.atlas?.maps[z];
      return (m?.found||0)&15|(m?.duo?16:0);
    })};
}
function recap(s,start){
  if(!start)return;
  const t=data(s),end=snapshot(s);
  const maps=end.maps.map((v,i)=>v&~start.maps[i]);
  const acts=end.acts.map((v,i)=>v>start.acts[i]?((1<<v)-(1<<start.acts[i])):0);
  if(!maps.some(Boolean)&&end.seq===start.seq)return;
  const reel=t?.reel?.seq>start.seq?t.reel:t?.events.find(e=>e.seq>start.seq&&e.serial);
  return {maps,acts,iron:end.iron-start.iron,herbs:end.herbs-start.herbs,springs:end.springs-start.springs,
    serial:reel?.serial||0,weight:reel?weight(reel):0};
}
function combine(a,b){
  if(!a||!b)return a||b;
  const out={...a,...(a.weight>b.weight?{serial:a.serial,weight:a.weight}:{serial:b.serial,weight:b.weight})};
  for(const k of ['maps','acts'])out[k]=a[k].map((v,i)=>v|b[k][i]);
  for(const k of ['iron','herbs','springs'])out[k]+=b[k];
  return out;
}
function encounter(s,t,i,z,id,time){
  const seq=++t.seq,seed=draw(s,seq,8),people=s.bonds.people;
  const pick=ids=>ids[seed%ids.length];
  const friends=()=>people.flatMap((p,k)=>p&&k!==id?[k]:[]);
  const e={seq,kind:'meet',id:id<0?pick(friends()):id,z,guest:-1,variant:draw(s,seq,9)%3,win:true,time,serial:0,stones:0};
  const ready=id>=0&&G.Voyage.eligible(s,id);
  function special(){
    const guest=e.kind==='trio';
    const {entry}=G.Voyage.depart(G,s,{zone:z,buddy:id,preset:1,mode:guest?'hidden':'expedition',
      tier:s.run.tier,encounter:e.kind,variant:e.variant,...(guest?{guest:e.guest,seed}:{})},false,true);
    if(!entry){if(guest){e.kind='meet';e.guest=-1}return}
    e.serial=entry.serial;e.win=entry.win;e.turn=entry.turn;
    if(!e.win)return;
    const material=e.kind==='surge'?'iron':e.kind==='grotto'?'herbs':null;
    if(material&&s.paths[material]<1e12){
      s.paths[material]++;t[material]=(t[material]||0)+1;e.material=material;
    }
  }
  if(i===1||i===3){
    const boss=i===3;
    e.kind=boss?'boss':'voyage';
    // An early sighting is a sparring match. Only a complete set of tracks
    // permits an official hidden-boss win and its manual choice of reward.
    const trial=boss&&!G.Atlas.open(s,z,'hidden',id,0);
    const first=boss&&!trial&&!s.duo.atlas.maps[z].duo;
    const result=G.Voyage.depart(G,s,{zone:z,buddy:id,preset:1,mode:boss?'hidden':'expedition',tier:boss?0:s.run.tier},trial,true);
    if(result.entry){
      e.serial=result.entry.serial||0;e.win=result.entry.win;
      if(trial)e.trial=true;
      if(first&&e.win)e.first=true;
    }else e.kind='meet';
  }else if(i===2){
    const found=s.duo.atlas?.maps[z]?.found||0;
    e.kind='hunt';e.variant=G.Atlas.hunt(s,z,id,seed,time);
    if(found!==s.duo.atlas.maps[z].found)e.found=true;
    if(ready)special();
  }else if(id>=0){
    const next=(story(s,id)?.variant??-1)+1;
    if(G.TravelStories.home(id)===z&&next<3&&t.round[0]%2===0){
      e.kind='story';e.variant=next;t.stories[id]=e;
    }else if(ready&&t.round[0]%4===1){
      // Reuse a meeting slot, never a new clock or a combat/loot draw.
      // One of each in a cycle. Changing maps or buddies cannot reroll it.
      e.kind=roads[(Math.floor(t.round[0]/4)+draw(s,0,11))%roads.length];
      if(e.kind==='spring'){
        t.springUntil=time+10*minute;t.springs=(t.springs||0)+1;
      }else special();
    }else{
      const choices=['meet','rescue'];
      if(G.Bonds.activePartner(s,id))choices.push('couple');
      if(G.Training.weapon(s,id).stage)choices.push('weapon');
      const guests=friends().filter(k=>G.Voyage.eligible(s,k));
      if(guests.length&&G.Voyage.eligible(s,id))choices.push('trio');
      const pool=choices.filter(k=>k!==t.events[0]?.kind);
      e.kind=pick(pool);
      if(e.kind==='trio'){
        e.guest=guests[draw(s,seq,10)%guests.length];
        special();
      }
    }
  }
  if(id>=0){
    e.stones=Math.floor(t.credit/20);t.credit%=20;
    t.paid+=e.stones;s.stones+=e.stones;
  }
  retain(s,t,e);
  t.events.unshift(e);if(t.events.length>20)t.events.pop();
}
function tick(s,ms){
  if(!Number.isFinite(ms)||ms<1||!G.isDungeon(s.run)||!s.clears[s.run.z]||!s.bonds)return;
  const id=G.Atlas.follow(s);
  if(id<0&&!s.bonds.people.some(Boolean))return;
  const t=data(s)||((s.duo||={}).travel=fresh(s)),indices=timers(s,id);
  let rest=Math.min(1440*minute,Math.floor(ms));
  while(rest>0){
    let step=rest;
    for(const i of indices)step=Math.min(step,t.left[i]);
    rest-=step;
    for(const i of indices){
      if((t.left[i]-=step)>0)continue;
      encounter(s,t,i,s.run.z,id,s.clock-rest);
      t.left[i]=interval(s,i,++t.round[i]);
    }
  }
}
function valid(s){
  const t=data(s);if(t===undefined)return true;
  const num=(x,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  const vector=(a,check)=>Array.isArray(a)&&a.length===4&&a.every(check);
  const event=e=>!!e&&num(e.seq,t.seq,1)&&kinds.includes(e.kind)&&num(e.id,20)&&num(e.z,9)&&
    (e.kind==='trio'?num(e.guest,20)&&e.guest!==e.id&&num(e.turn,15,1):e.guest===-1)&&
    num(e.variant,e.kind==='hunt'?3:2)&&typeof e.win==='boolean'&&num(e.time)&&num(e.serial)&&num(e.stones,t.paid)&&
    (e.trial===undefined||e.kind==='boss'&&e.trial===true&&!e.serial)&&
    (e.first===undefined||e.kind==='boss'&&e.first===true&&e.win&&e.serial)&&
    (e.found===undefined||e.kind==='hunt'&&e.found===true)&&
    (e.material===undefined||e.win&&e.serial&&(e.kind==='surge'&&e.material==='iron'||e.kind==='grotto'&&e.material==='herbs'));
  return !!t&&num(t.seq)&&num(t.seen,t.seq)&&num(t.paid)&&num(t.credit,1e14)&&
    (t.springUntil===undefined||num(t.springUntil,s.clock+10*minute))&&
    ['iron','herbs','springs'].every(k=>t[k]===undefined||num(t[k],t.seq))&&
    (t.reel===undefined||event(t.reel)&&t.reel.serial>0)&&
    vector(t.left,(x,i)=>num(x,periods[i]*2*minute,1))&&vector(t.round,x=>num(x,t.seq))&&
    t.round.reduce((a,b)=>a+b,0)===t.seq&&Array.isArray(t.events)&&t.events.length===Math.min(20,t.seq)&&
    t.events.every((e,i)=>event(e)&&e.seq===t.seq-i)&&Array.isArray(t.stories)&&t.stories.length<=21&&
    t.stories.every((e,i)=>e==null||event(e)&&e.kind==='story'&&e.id===i&&e.z===G.TravelStories.home(i));
}
const api={init,status,read,events,story,valid,credit,tick,snapshot,recap,combine};
root.YunTravelLog=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
