/* Real dungeon time only. Timers, travel draws and combat seeds are separate
 * from ordinary loot, the player’s active battle and multiplayer raid slots. */
(function(root){
'use strict';
let G;
const minute=60000,periods=[15,30,120,240];
const kinds=['meet','story','couple','rescue','trio','weapon','voyage','hunt','boss'];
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
function encounter(s,t,i,z,id,time){
  const seq=++t.seq,seed=draw(s,seq,8),people=s.bonds.people;
  const pick=ids=>ids[seed%ids.length];
  const friends=()=>people.flatMap((p,k)=>p&&k!==id?[k]:[]);
  const e={seq,kind:'meet',id:id<0?pick(friends()):id,z,guest:-1,variant:draw(s,seq,9)%3,win:true,time,serial:0,stones:0};
  if(i===1||i===3){
    const boss=i===3;
    e.kind=boss?'boss':'voyage';
    // An early sighting is a sparring match. Only a complete set of tracks
    // permits an official hidden-boss win and its manual choice of reward.
    const trial=boss&&!G.Atlas.open(s,z,'hidden',id,0);
    const result=G.Voyage.depart(G,s,{zone:z,buddy:id,preset:1,mode:boss?'hidden':'expedition'},trial,true);
    if(result.entry){
      e.serial=result.entry.serial||0;e.win=result.entry.win;
      if(trial)e.trial=true;
    }else e.kind='meet';
  }else if(i===2){
    e.kind='hunt';e.variant=G.Atlas.hunt(s,z,id,seed,time);
  }else if(id>=0){
    const next=(story(s,id)?.variant??-1)+1;
    if(G.TravelStories.home(id)===z&&next<3&&t.round[0]%2===0){
      e.kind='story';e.variant=next;t.stories[id]=e;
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
        const result=G.Bonds.duoRun(G,s,{z,id,guest:e.guest,seed,mode:'hidden'});
        e.win=result.win;e.turn=result.turn;
      }
    }
  }
  if(id>=0){
    e.stones=Math.floor(t.credit/20);t.credit%=20;
    t.paid+=e.stones;s.stones+=e.stones;
  }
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
    (e.trial===undefined||e.kind==='boss'&&e.trial===true&&!e.serial);
  return !!t&&num(t.seq)&&num(t.seen,t.seq)&&num(t.paid)&&num(t.credit,1e14)&&
    vector(t.left,(x,i)=>num(x,periods[i]*2*minute,1))&&vector(t.round,x=>num(x,t.seq))&&
    t.round.reduce((a,b)=>a+b,0)===t.seq&&Array.isArray(t.events)&&t.events.length===Math.min(20,t.seq)&&
    t.events.every((e,i)=>event(e)&&e.seq===t.seq-i)&&Array.isArray(t.stories)&&t.stories.length<=21&&
    t.stories.every((e,i)=>e==null||event(e)&&e.kind==='story'&&e.id===i&&e.z===G.TravelStories.home(i));
}
const api={init,status,read,events,story,valid,credit,tick};
root.YunTravelLog=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
