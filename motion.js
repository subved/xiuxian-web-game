/* One timeline for native, WebGL and the skill viewer. The clock is measured
 * from the resolved turn, so adding cels never changes the simulation rate. */
(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
const arc=x=>4*x*(1-x);
const attacks=new WeakMap();
// Pose numbers match the two 4 by 4 character sheets. The forward foot stays
// planted through frames 6–8. The last four poses are guard and flinch cels.
const sword=[.012,.055,.093,.131,.172,.214,.255,.334,.386,.443,.501];
// One fast turn has just over 9 refreshes at 30 Hz or 4 at 15 Hz.
// Reserve a refresh for the strike and another for the response, regardless
// of the offset between the combat timer and requestAnimationFrame.
const quick=[1,4,7,8,10,12,14,15,11];
const economical=[3,7,10,14];
function heroFrame(p,hit,guard,loss,compact=false,low=false){
  if(compact&&p<1){
    const row=low?economical:quick;
    const index=row[Math.min(row.length-1,Math.floor(p*row.length))];
    if(index<12)return index;
    if(!hit)return 11;
    if(guard)return 12;
    return loss&&index===15?14:index;
  }
  if(p>=1)return 0;
  if(hit&&p>=.55){
    if(p<.62)return 12;
    if(guard)return p<.765?12:p<.9?11:0;
    if(p<.669)return 13;
    if(p<.754||loss)return 14;
    if(p<.786)return 13;
    if(p<.865)return 15;
    if(p<.911)return 9;
    return p<.956?10:0;
  }
  if(p>=.61)return 0;
  for(let i=0;i<sword.length;i++)if(p<sword[i])return i;
  return 11;
}
// Per-species movements. The entry order matches the immutable bestiary IDs.
// [pullback, reach, launch height, hit recoil, hit lift, windup, return end]
const styles={
  pounce:[.105,1.66,.31,.25,.15,.491,.84],
  rush:  [.145,1.91,.035,.13,.035,.487,.862],
  wing:  [.045,1.76,.51,.18,.25,.444,.896],
  coil:  [.13,1.43,.12,.235,.095,.492,.823],
  claw:  [.065,1.37,.135,.215,.13,.48,.805],
  crush: [.08,1.13,.25,.115,.055,.445,.894],
  spell: [.045,.27,.1,.18,.135,.437,.87],
  sting: [.072,.70,.07,.15,.095,.475,.822]
};
const families=[
  'pounce coil spell wing sting pounce wing crush rush spell crush coil pounce rush wing coil',
  'spell pounce rush crush pounce claw spell spell wing crush claw crush pounce wing pounce coil',
  'pounce claw rush pounce sting sting pounce coil pounce sting crush claw spell sting claw spell',
  'wing rush rush crush wing spell pounce pounce spell pounce coil wing crush rush rush wing',
  'pounce wing pounce rush crush pounce wing rush wing claw pounce wing sting crush rush wing',
  'wing spell spell rush wing crush rush spell crush wing pounce wing pounce wing pounce crush',
  'wing coil crush wing claw sting pounce spell wing pounce spell wing spell spell claw crush'
].flatMap(row=>row.split(' '));
function family(mob){return families[mob]||'pounce'}
function beat(t,critical,fast){
  if(!critical||fast||t<=.28)return t;
  return t<.35 ? .28:.28+(t-.35)*.72/.65;
}
// Duration is fixed at the moment a turn resolves. Never use the next
// round's speed, and always reserve a recovery window before it begins.
// Party playback has its own clock. Never change the saved dungeon speed.
const partySpeed=fast=>fast?2:1;
const partyDuration=fast=>867/partySpeed(fast);
function duration(speed,finisher=false,party=false){
  if(party)return partyDuration(speed>1);
  return speed===.5?1734:speed===3?303:finisher?1000:867;
}
function progress(now,cue){
  return cue?beat(clamp((now-cue.at)/cue.duration),cue.critical,cue.fast):1;
}
// Frame 7 and the spell release share the hit window on both renderers.
// Retain the extended hand through the hit, then lower it before recoiling.
const rest=[16,17,18,19,18,17];
const seals=[20,21,22,23,24,25];
function dotFrame(frame,p,t,skill,down,revive,still,fast=false,fps=60){
  if(still)return down?31:0;
  if(down&&p>=.64)return 28+Math.min(3,Math.floor((p-.64)*12));
  if(p>=1)return rest[Math.floor(t*4)%rest.length];
  if(revive&&p>=.58){
    // A rescue reaches the ground once and rises through the same poses.
    if(p>=.95)return 0;
    const step=clamp((p-.58)/.37);
    return 28+Math.round(3*(1-Math.abs(2*step-1)));
  }
  const sparse=fast&&fps<=15,compact=fast&&fps<=30;
  if(skill&&p<.55){
    if(sparse)return p<.22?22:p<.47?26:27;
    if(compact)return p<.10?21:p<.21?24:p<.37?26:27;
    if(p<.245)return seals[Math.floor(p*seals.length/.245)];
    return p<.37?26:p<.495?27:11;
  }
  // Fast playback must show a strike, even between consecutive refreshes.
  const contact=compact ? .22 : .235;
  const release=sparse ? .47 : compact ? .345 : .349;
  if(!skill&&p>=contact&&p<release)return 7;
  // Avoid another overhead attack after recoil.
  if(p>.85&&frame>=9&&frame<=10)return 11;
  return frame;
}
function familiarFrame(f,enemy){
  const cue=attacks.get(f.arena);
  if(!cue||f.reduced||f.settings.eco||cue.mob!=null&&cue.mob!==f.mob)return 0;
  const p=progress(f.now,cue);
  if(enemy)return p>.55&&p<.79&&canReturn(cue)?1:p>=.26&&p<.43&&!cue.absorbed?2:0;
  return p>.13&&p<.38?1:p>.6&&p<.75&&cue.incoming?2:0;
}
function track(p,actor,hero,lead,fast,fps){
  const phase=(x,d)=>clamp((p-x)/d);
  const gone=!actor.hp,fall=actor.fall?smooth(phase(.68,.29)):Number(gone);
  const rise=actor.revive?arc(phase(0,.58)):0;
  const impact=actor.hit||actor.taken>0;
  const recoil=impact?arc(phase(.594,.27)):0;
  const attacking=actor.damage>0||actor.cast;
  const charge=attacking?arc(phase(0,.19)):0;
  const run=attacking?smooth(phase(.126,.136))-smooth(phase(.331,.205)):0;
  const flinch=recoil>.10||fall>.01;
  let frame=0;
  if(hero){
    if(attacking||impact&&p>=.55)frame=heroFrame(p,impact,false,gone,fast&&fps<=30,fps<=15);
    if(fall>0)frame=14;
  }else if(flinch)frame=5;
  else if(attacking)frame=p<.12?1:p<.218?2:p<.366?3:p<.517?4:0;
  const state=fall>0?'death':rise>0?'revive':flinch?'hit':!attacking?'idle':
    p<.126?'charge':p<.218?'move':p<.366?'attack':p<.54?'move':'idle';
  return {state,frame,charge,run:run*(lead?1:.26),recoil,fall,rise};
}
function strike(host,cue){attacks.set(host,cue)}
function canReturn(cue){
  return !!(cue?.incoming&&!cue.stun&&(!cue.defeated||cue.reflected));
}
function action(f,a,b,cue){
  cue=cue||attacks.get(f.arena);
  if(f.reduced||(cue?.mob!=null&&cue.mob!==f.mob))cue=undefined;
  const still=f.reduced||f.settings.eco,t=still?0:f.time;
  const p=progress(f.now,cue);
  // A downed enemy stays out until the encounter changes, including the
  // small delay between the end of a visual and the next simulation tick.
  const down=p===1&&!!cue?.defeated&&cue.mob!=null;
  const fallen=p===1&&f.settings.dots&&cue?.loss&&cue.mob!=null;
  if(p===1)cue=undefined;
  const phase=(start,duration)=>clamp((p-start)/duration);
  const move=family(f.mob);
  const [wind,reach,jump,weight,lift,prepare,land]=styles[move];
  const response=canReturn(cue),hit=!!cue?.incoming;
  const compact=!!cue?.fast&&f.settings.fps<=30;
  const low=compact&&f.settings.fps<=15;
  let frame=heroFrame(p,hit,cue?.guard,cue?.loss,compact,low);
  if(f.settings.dots)frame=dotFrame(frame,p,t,cue?.skill,fallen||cue?.loss,cue?.revive,still,cue?.fast,f.settings.fps);
  const gather=arc(phase(0,.201));
  const dash=smooth(phase(.139,.127))-smooth(phase(.335,.2));
  const block=hit?arc(phase(.619,.239)):0;
  const flash=p<.26||(f.settings.dots&&cue?.absorbed)?0:1-phase(.26,.155);
  const r=a.r,run=Math.min(Math.max(0,b.x-a.x-b.r*.83-r*1.09),r*(cue?.skill?1.22:1.69));
  const cast=f.settings.dots&&cue?.skill;
  const glide=cast?arc(phase(.075,.41)):0;
  const dx=still?0:run*dash*(cast ? .47 : 1)-r*(.102*gather+(cue?.guard ? .075:.225)*block);
  const dy=still?0:Math.sin(t*2.65)*1.4+r*(.046*gather-(cast ? .15*glide : .105*arc(phase(.14,.223)))-.074*block);
  const stagger=cue?.reflected&&p>=.687;
  const contact=stagger ? .687:.26;
  const hurt=!!cue&&(!cue.absorbed||stagger);
  const impact=phase(contact,move==='crush' ? .244:.208);
  const knock=hurt?arc(impact):0;
  const heavy=cue?.critical||cue?.charged;
  const fallAt=cue?.reflected&&cue.defeated ? .76 : .58;
  const fall=cue?.defeated||cue?.loss ? smooth(phase(fallAt,1-fallAt)) : 0;
  // Hold the last reaction briefly before the monster dissolves.
  const vanished=down?1:!cue?.defeated?0:f.settings.dots?
    smooth(phase(fallAt+.05,.95-fallAt)):fall;
  const dying=(cue?.defeated&&!cue.reflected)||stagger;
  const hurtEnd=dying ? 1 : cue?.stun ? .706 : heavy ? .467 : .421;
  const hurtPose=hurt&&p>=contact&&p<hurtEnd;
  const brace=response?arc(phase(prepare,.568-prepare)):0;
  const drive=response?smooth(phase(.536,.094))-smooth(phase(.668,land-.668)):0;
  let enemyFrame=hurtPose?2:response&&p>=.529&&p<(move==='spell' ? .78:.731)?1:0;
  if(low){
    if(hurt&&p>=.25&&p<.5)enemyFrame=2;
    if(response&&p>=.54&&p<.80&&!stagger)enemyFrame=1;
  }
  const space=Math.max(0,b.x-a.x-a.r*.98-b.r*.83);
  const pull=knock*weight*(heavy?1.26:1)+wind*brace;
  const wide=f.settings.dots&&f.arena?.classList?.contains('boss');
  const push=Math.min(pull*b.r,Math.max(0,(f.w||b.x*1.36)-b.x-b.r*(wide?1.34:1.12)-1));
  const stride=drive*Math.min(space,b.r*reach*(cue?.charged?1.11:1));
  // The flier crests *before* contact. Heavy bodies drop at the impact point.
  const airborne=response?arc(phase(move==='wing' ? .423:.5,move==='wing' ? .22:.145)):0;
  const floating=move==='wing'||move==='spell';
  const rise=jump*airborne+lift*knock+(floating ? .068*drive:-.044*brace);
  const ex=b.x+(still?0:push-stride);
  const baseline=still?0:Math.sin(t*(floating ? 3.1 : 2.1)+(f.mob||0)*.78)*(floating?3:1.2);
  const ey=b.y+(still?0:baseline-Math.min(b.r*rise,Math.max(0,b.y-b.r*(wide?1.41:1.11)-2)));
  return {cue,p,frame,dx,dy,dash,gather,fall,vanished,block,knock,flash,ex,ey,
    enemyFrame,move,brace,drive,air:still?0:rise,reflected:!!stagger};
}
root.YunMotion={action,beat,heroFrame,dotFrame,familiarFrame,canReturn,family,strike,track,progress,duration,partySpeed,partyDuration};
})(typeof window==='undefined'?module.exports:window);
