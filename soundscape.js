/* 云岫问仙 · 松风入弦
 * Instrumental adaptations from the 1884 Shanghai edition of J. A. Van Aalst,
 * Chinese Music, printed pp. 19, 27–30, 44. Cornell scan cu31924067290001.
 * Melody excerpts only. Time values, transposition, instrumentation,
 * ornament, doubling and repeat structure are for this game. No recordings.
 */
(function(root){
'use strict';
const music={
  // Letters in the lower octave are A B c d e f g, a is high A.
  flower:'A4 A2 c2 d2 B1 B1 d2 | c6 d2 A4 c4 | A4 A2 c2 d2 B1 B1 d2 | c6 d2 A4 c4 | A4 c4 c4 d2 B2 | c6 d2 A4 c4 | c4 A4 G2 c1 A1 F4 | F6 G2 F4 _4 | A8 F4 G4 | c6 d2 c4 _4 | G8 A2 G2 F2 D2 | D8 F8 | G4 A2 D2 c6 B2 | d2 c2 A2 G2 c8',
  ballad:'e4 g4 | d6 B2 A4 B4 | d8 e2 d2 e2 a2 | d2 e2 d2 c2 A2 G2 A2 c2 | d8 g6 g2 | d6 c2 A4 c4 | d4 _2 e2 a4 e2 _2 | d8 a2 e2 a2 e1 d1 | c8 d3 c1 A2 c2',
  north:'d3 f1 d2 c2 | A2 A2 c2 _2 | d3 f1 d2 c2 | A6 _2 | A4 f4 | d3 e1 d2 c2 | d4 d2 F2 | G4 G2 F2 | A2 G2 A2 c2 | d2 f2 d2 c2 | A4 A2 c2 | A4 A2 G2 | F2 G2 A2 c2 | A2 G2 F2 G2 | D3 D1 D2 C2 | D4 _4 | F6 A2 | G4 F4 | A2 G2 A2 c2 | A2 G2 F2 G2 | D3 D1 D2 C2 | D4 _4',
  welcome:'A c d e A G e d | c d G e A G e e',
  offering:'A c d e g c a g | d c g e c d e d | e c a e d d g d | A G c A c d c A',
  ritual:'g e c d e g e a | e e d d c a g a | g e c d e d c A',
  farewell:'A c d e a g a e | c a e g c d c a | e g a e e d c a | e g c a e d c A'
};
const midi={C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74,e:76,f:77,g:79,a:81};
const scores=Object.fromEntries(Object.entries(music).map(([k,v])=>[k,v.split(/\s+/).filter(n=>n!=='|').map(n=>[midi[n[0]]||0,Number(n.slice(1)||4)/4])]));
// A scene is a suite of complete statements of the indicated excerpt(s).
const scenes={
  arrival:['入山','迎神',54,-5,'welcome',8,'xiao qin zheng qin'],
  home:['洞府','鲜花',51,-5,'flower',5,'qin xiao qin zheng'],
  study:['宗门','十二重楼',56,-7,'ballad',6,'zheng qin xiao'],
  travel:['秘境','妈妈好明白',71,-5,'north',6,'zheng xiao qin'],
  abyss:['幽境','亚献',64,-10,'ritual',9,'qin xiao zheng'],
  boss:['首领','十二重楼 · 急奏',92,-12,'ballad',7,'zheng qin'],
  trial:['试炼','初献',69,-7,'offering',5,'xiao qin zheng'],
  thunder:['天劫','彻馔',85,-12,'farewell',6,'zheng xiao qin']
};
function sceneFor(s,view,boss){
  if(!s.sex)return 'arrival';
  if(view==='zones'){
    const b=s.run;
    if(b?.trial===8||b?.z===9&&(b.trial||boss))return 'thunder';
    if(b?.trial||b?.vow||b?.tower)return 'trial';
    if(boss&&b)return 'boss';
    return (b?.z??s.result?.z??0)>=3?'abyss':'travel';
  }
  return view==='home'?'home':'study';
}
function create(){
  let ctx,master,channels,echo,env,deck,loopTimer,idleStart=0,duckUntil=0;
  let disabled=false,playing='',ambience='',hold='',windowAt=0,miss=false;
  const bank=new Map(),last=new Map();
  // A dedicated PRNG keeps the audio independent of combat / drop draws.
  let seed=0x72756e65;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  function gain(to,v=1){
    const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;
  }
  function ramp(g,v,time=.06){
    const a=g.gain,t=ctx.currentTime;
    if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
    else {const from=a.value;a.cancelScheduledValues(t);a.setValueAtTime(from,t)}
    a.linearRampToValueAtTime(v,t+time);
  }
  function unlock(){
    if(disabled||document.hidden)return;
    try{
      if(!ctx){
        const AC=root.AudioContext||root.webkitAudioContext;
        if(!AC){miss=true;return}
        ctx=new AC();const comp=ctx.createDynamicsCompressor();
        comp.threshold.value=-16;comp.ratio.value=5;comp.connect(ctx.destination);
        master=gain(comp,.8);channels={};
        for(const key of ['music','battle','ui','ambient'])channels[key]=gain(master,0);
        echo=ctx.createDelay();echo.delayTime.value=.28;
        const filter=ctx.createBiquadFilter();filter.frequency.value=2800;
        echo.connect(filter);const wet=gain(channels.music,.18);filter.connect(wet);wet.connect(echo);
        idleStart=ctx.currentTime;loopTimer=setInterval(schedule,190);
      }
      if(ctx.state!=='running')ctx.resume().then(()=>{miss=false}).catch(()=>{miss=true});
    }catch{miss=true}
  }
  function sample(key,len,gen){
    if(!bank.has(key)){
      const rate=24000,buf=ctx.createBuffer(1,Math.ceil(rate*len),rate),a=buf.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=gen(i/rate,i/a.length,i);
      bank.set(key,buf);
    }
    return bank.get(key);
  }
  // Physical pluck with a damped delay line. The flute has breath noise,
  // a soft onset, delayed vibrato and a slightly drifting second partial.
  function instrument(key){
    const flute=key==='xiao',z=key==='zheng',freq=flute?392:z?330:220;
    const l=Math.round(24000/freq);
    if(bank.has(key))return [bank.get(key),flute?freq:24000/(l+.5)];
    const ring=new Float32Array(l);let prev=0,phase=0;
    for(let i=0;i<l;i++)ring[i]=.33*noise()+.43*Math.sin(i/l*6.283)+.21*Math.sin(i/l*12.566);
    const buf=sample(key,flute?3.5:4.2,(t,p,i)=>{
      if(flute){
        phase+=6.283*freq/24000*(1-.012*Math.exp(-t*23)+.0028*Math.sin(t*31)*Math.min(t*2,1));
        return (.52*Math.sin(phase)+.068*Math.sin(2*phase)+.038*Math.sin(3*phase)+noise()*.012)*Math.min(1,t*9,10*(1-p))*(.9+.07*Math.sin(17*t));
      }
      const x=ring[i%l];ring[i%l]=(.5*x+.5*prev)*(z?.996:.993);prev=x;
      return (x+.15*Math.sin(6.283*24000*t/(l+.5))*Math.exp(-2*t))*Math.min(1,t*400,(1-p)*9);
    });
    return [buf,flute?freq:24000/(l+.5)];
  }
  function play(buf,to,t,level,rate=1,len=0,loop=false){
    const src=ctx.createBufferSource(),amp=gain(to,level);
    src.buffer=buf;src.playbackRate.value=rate;src.loop=loop;src.connect(amp);
    src.start(t);
    if(len){
      amp.gain.setValueAtTime(level,t+len*.68);
      amp.gain.linearRampToValueAtTime(0,t+len);
      src.stop(t+len+.005);
    }
    src.onended=()=>{src.disconnect();amp.disconnect()};
    return src;
  }
  function note(d,voice,n,t,duration,level){
    const [buf,base]=instrument(voice),rate=440*2**((n-69)/12)/base;
    play(buf,d.bus,t,level,rate,Math.min(buf.duration/rate,voice==='xiao'?duration*1.09+.1:duration+1.95));
  }
  function schedule(){
    if(!deck||disabled||document.hidden||ctx.state==='closed')return;
    const d=deck,now=ctx.currentTime;
    const [, , ,shift,k,count,vo]=scenes[d.id],parts=vo.split(' '),score=scores[k];
    if(d.next<now-.5)d.next=now+.04;
    while(d.next<now+.72){
      const [pitch,beats]=score[d.i],t=Math.max(now+.005,d.next),duration=d.beat*beats;
      const voice=parts[d.round%parts.length],p=pitch+shift;
      if(pitch&&d.audible){
        const v=.33*(.86+.14*Math.cos(d.i*1.23));
        note(d,voice,p,t,duration,v);
        if(d.i%4===0||beats>=2)note(d,'qin',p-12,t+.018,duration,v*.55);
        if(d.round%3===1&&voice!=='xiao'&&beats>=.75)note(d,'xiao',p,t+.08,duration,v*.35);
        if(d.accent&&d.i%2===0)play(effect('drum'),d.bus,t,.28);
      }
      d.next+=duration;
      if(++d.i===score.length){d.i=0;d.round=(d.round+1)%count}
    }
  }
  function change(id){
    if(playing===id)return;
    if(deck){const old=deck;ramp(old.bus,0,1.3);setTimeout(()=>old.bus.disconnect(),1550)}
    const bus=gain(channels.music,0);bus.connect(echo);
    deck={id,bus,i:0,round:0,beat:60/scenes[id][2],audible:true,next:ctx.currentTime+.03,accent:['boss','trial','thunder'].includes(id)};
    playing=id;ramp(bus,1,1.35);schedule();
  }

  // Non-musical effects. Each row controls length, impact resonances,
  // filtered air and decay. All samples are short, cached and locally rendered.
  const fx={
    tap:[.075,880,480,.35,7],page:[.18,180,80,.92,4],close:[.135,430,178,.55,5],
    strike:[.25,226,58,.74,7],blade:[.42,1380,490,.6,6],heavy:[.54,150,37,.44,5],
    leaf:[.54,610,770,.69,4],ice:[.6,1820,1550,.38,6],fire:[.67,200,48,.94,4],
    bolt:[.85,135,41,.84,4.5],ward:[.38,635,281,.32,4],recover:[.64,380,890,.26,3],
    roar:[1.12,135,45,.29,2.1],hurt:[.33,165,65,.46,5],vanish:[.62,500,70,.88,4],
    charge:[.58,98,455,.8,1.6],wind:[1.15,140,390,.94,1.7],drum:[.71,127,45,.11,6],
    gold:[.47,1570,1490,.11,5],gem:[1.1,2075,2040,.055,5],seal:[1.52,327,305,.14,3.6],
    level:[.91,482,1120,.2,3.6],forge:[.47,804,719,.25,7],bubbles:[.59,192,288,.44,3],
    crack:[.45,492,127,.93,6],pet:[.34,680,1200,.13,4],ink:[.31,92,129,.89,4],
    rain:[.14,1337,580,.41,6],bird:[.37,2140,3210,.057,2.1],dew:[.6,390,824,.08,6],
    miss:[.29,249,84,.36,6],win:[1.29,393,364,.13,3],loss:[1.2,188,55,.46,3]
  };
  function effect(k){
    if(bank.has(k))return bank.get(k);
    const [len,f0,f1,hiss,decay]=fx[k]||fx.tap;
    let phase=0,lp=0;
    const grow=['charge','wind','roar','fire','vanish','leaf'].includes(k);
    const soft=k==='wind'||k==='roar'||k==='bolt'||k==='fire';
    return sample(k,len,(t,p)=>{
      const freq=f1+(f0-f1)*(grow?1-p:Math.exp(-p*7));
      phase+=freq*6.283/24000*(1+(k==='roar'?.13*Math.sin(153*t):k==='bird'?.12*Math.sin(t*39):k==='bubbles'?.42*Math.sin(72*t):0));
      const rnd=noise();lp+=(rnd-lp)*(soft?.052:.39);
      const body=Math.sin(phase)+.34*Math.sin(phase*2.037)+.18*Math.sin(phase*4.13);
      const env=Math.min(1,t/(grow?.08:.003),(1-p)*9)*Math.exp(-decay*p);
      const flutter=k==='bolt'||k==='bubbles'?.73+.27*Math.cos(81*t):1;
      return (.56*body*(1-hiss)+lp*hiss*(soft?3.1:1.3))*env*flutter;
    });
  }
  function hit(k,ch='ui',vol=.64,delay=0,gate=.08){
    if(!ctx||disabled||document.hidden||ctx.state==='closed'||!k)return;
    const t=ctx.currentTime+delay,key=ch+k;
    if(t-(last.get(key)??-100)<gate)return;
    last.set(key,t);play(effect(k),channels[ch],t,vol,1+noise()*.035);
  }
  const fields=[
    ['竹林',740,2,'bird'],['寒潭',230,1,'dew'],['地火',180,1,'fire'],['深涧',125,4,'rain'],
    ['山风',370,2,'wind'],['雷云',195,3,'bolt'],['沼泽',530,2,'bubbles'],['潮汐',320,2,'dew'],
    ['林泉',610,3,'bird'],['劫雷',115,2,'bolt'],['细雨',1760,.7,'rain'],['松涛',330,2,'bird']
  ];
  let nextAccent=0;
  function field(i){
    const [label,hz,q,accent]=fields[i],now=ctx.currentTime;
    if(ambience!==label){
      if(env){
        const old=env;ramp(old.g,0,1);
        old.src.stop(now+1.1);old.wave.stop(now+1.1);
        setTimeout(()=>{old.g.disconnect();old.filter.disconnect()},1350);
      }
      const g=gain(channels.ambient,0),filter=ctx.createBiquadFilter();
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;filter.connect(g);
      const wave=ctx.createOscillator(),depth=gain(filter.frequency,hz*.28);
      wave.frequency.value=.09;wave.connect(depth);wave.start();
      const src=play(sample('breeze',3.5,()=>noise()),filter,now,.88,1,0,true);
      env={g,src,filter,wave};ramp(g,.82,1.2);ambience=label;nextAccent=now+1;
    }
    if(now>=nextAccent){hit(accent,'ambient',accent==='bird'?.29:.56);nextAccent=now+6+noise()*3}
  }
  let mixKey='',reduceMix=false;
  function sync({state:s,view,boss,weather,settings:o,paused,preview,cinema}){
    if(!ctx)return;
    disabled=paused||s.quiet||document.hidden;
    if(disabled){
      if(ctx.state==='running')ctx.suspend().catch(()=>{});
      return;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const now=ctx.currentTime;
    let id=preview||sceneFor(s,view,boss);
    if(!preview&&view==='zones'&&s.run&&!s.run.vow&&!s.run.tower&&!s.run.trial){
      // A brief boss encounter should not restart the same cue every few seconds.
      if(boss&&hold!=='boss'&&now>=windowAt){windowAt=now+22;hold='boss'}
      if(!boss)hold='';
      if(now<windowAt-15)id=playing==='thunder'||boss&&s.run.z===9?'thunder':'boss';
      else if(now<windowAt&&boss)id=s.run.z>=3?'abyss':'travel';
    }else{hold='';windowAt=0}
    if(o.music&&playing!==id)change(id);
    if(deck)deck.audible=!!o.music;
    if(o.ambient)field(view==='zones'&&s.run?s.run.z:weather==='rain'?10:weather==='snow'?1:11);
    reduceMix=!!(o.sleep&&now-idleStart>600);
    const quiet=cinema||now<duckUntil;
    const key=[o.music,o.battle,o.ui,o.ambient,reduceMix,quiet,o.eco].join();
    if(mixKey!==key){
      mixKey=key;
      for(const k of Object.keys(channels)){
        let v=(o[k]/100)**1.5*(k==='ambient'?.48:k==='music'?1.05:.88);
        if(k==='music'&&quiet)v*=.32;
        if(reduceMix&&k!=='ui')v*=.4;
        ramp(channels[k],v,.18);
      }
    }
  }
  function combat(ev,speed,{defeated,loss,gear,guard,stun,reflected,charge}){
    const fast=speed===3,gap=fast?.78:.1,impact=fast?.075:.23;
    if(ev.skill!=='普攻')hit(['blade','leaf','bolt','ice','fire'][ev.school]||'blade','battle',.64,0,gap);
    else hit('strike','battle',.42,0,gap);
    if(ev.critical)hit('heavy','battle',.91,impact,fast?1:.2);
    else if(ev.blocked||guard)hit('ward','battle',.52,impact,gap);
    if(stun)hit('ice','battle',.49,impact,gap);
    if(reflected)hit('ward','battle',.49,impact,gap);
    if(ev.heal>1)hit('recover','battle',.32,impact,fast?1.5:.5);
    if(ev.counter)hit(/火|灼|炎/.test(ev.counter)?'fire':/雷|电/.test(ev.counter)?'bolt':'roar','battle',.46,impact,gap);
    else if(ev.incoming&&!fast)hit('hurt','battle',.41,.42);
    if(charge)hit('charge','battle',.49,impact,.9);
    if(defeated||loss)hit(loss?'loss':ev.boss?'win':'vanish','battle',.66,impact,gap);
    if(gear>=0)hit(gear>=4?'gem':'gold','battle',.57,impact+.06,gear>=4?.1:gap);
  }
  function interact(mute){
    disabled=mute;if(!mute)unlock();
    if(ctx)idleStart=ctx.currentTime;
  }
  return {interact,sync,hit,combat,duck(sec){if(ctx)duckUntil=ctx.currentTime+sec},
    pause(){disabled=true;if(ctx)ctx.suspend().catch(()=>{})},
    info:()=>({playing,ambience,reduceMix,miss,state:ctx?.state||'waiting'}),
    destroy(){clearInterval(loopTimer);if(ctx)ctx.close().catch(()=>{})}};
}
root.YunSound={create,scenes,scores,sceneFor};
})(typeof window==='undefined'?module.exports:window);
