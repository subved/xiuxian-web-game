import {halfRate,wholeRate} from './rounding';

// Values are percentage points. Mastery begins at rank 0, treasures at rank 1.
// The final column applies from 炼虚 onward. Later relics omit early columns.
type Step=readonly [base:number,perRank:number,extraAtFive?:number,extraAtTen?:number];
function points([base,perRank,five=0,ten=0]:Step,n:number,rank:number){
  return base+n*perRank+(rank>=5?five:0)+(rank>=10?ten:0);
}
const sword:Step[]=[[17,3],[20,3],[22,4],[31,5],[44,8],[55,10]];
const hp:Step[]=[[4,1],[4,1],[5,1],[6,2],[10,2,2],[12,3]];
const thorns:Step[]=[[1,0],[1,.5],[1,.5],[1.5,.5],[2.5,.5],[3.5,.5]];
const poison:Step[]=[[3.5,.5],[4.5,.5],[5.5,.5],[7,1],[10,1.5],[12,2]];
const pet:Step[]=[[17,1],[19,2],[23,2],[31,3],[43,5],[55,6]];
const spellBase=[3,4,5,7,9,12];

export function styleGrowth(id:number,realm:number,lv:number,k:number){
  const r=Math.min(5,realm),mastered=Math.max(0,lv-7);
  const value=(steps:Step[])=>points(steps[r]!,lv,lv);
  switch(id){
    case 0:return {crit:r===4?3+lv:Math.round((4+lv)*k),blade:value(sword)/100};
    case 1:return {arts:spellBase[r]!+(r>=4?2:1)*lv};
    case 2:return {atk:mastered*15,hp:value(hp),thorns:(value(thorns)+(mastered?1:0))/100};
    case 3:return {poison:(value(poison)+2*mastered)/100};
    case 4:return {summon:(value(sword)+70*mastered)/100,
      // Old saves may have more invested ranks than their current realm permits.
      pet:r<5&&lv>r+1?wholeRate((.55+.06*lv)*k):value(pet)/100};
    default:return {};
  }
}

// Each form has its own growth. Do not derive a secondary hit from an
// already-rounded primary hit. Separate the two spirit states where they differ.
const swordQi:Step[][]=[
  [[11,0],[13,2],[15,2],[20,3],[28,5],[36,6]],
  [[14,0],[17,3],[18,4],[25,5],[39,6,1],[48,8]]
];
const opening:Step[][]=[
  [[19,0],[23,3],[25,5],[36,6],[51,9],[66,10,4,2]],
  [[26,0],[30,5],[34,6],[47,8],[70,11,1],[87,14,2,1]]
];
const follow:Step[][]=[
  [[8,0],[9,1],[11,1],[14,2],[21,3,1],[25,4,1,1]],
  [[10,0],[12,2],[14,2],[19,3],[28,4,1],[35,5,2,2]]
];
const healing:Step[]=[[1.5,0],[2,0],[2,.5],[3,.5],[4.5,.5,.5],[5,1]];
const towerBase=[1.5,2,2.5,3.5,4,6];
const cold:Step[][]=[
  [[4,0],[4.5,.5],[6,.5],[9.5,.5,.5],[11,1]],
  [[5,.5],[5.5,.5],[8,.5],[11,1],[14.5,1,1,.5]]
];
const banner:Step[][]=[[[39,7,1],[49,9]],[[91,16,1],[114,20,3,2]],[[43,7,3,2]]];
const chart:Step[][][]=[
  [[[4,.5],[6,.5,.5],[8,.5,1,.5]],[[5.5,.5],[8.5,.5,.5],[10.5,.5,2,1]]],
  [[[24,2,1],[32,2,3,2]],[[30,3],[40,3,2,1]]],
  [[[13.5,1,1,.5]],[[16.5,1.5]]]
];
// 千机匣: per form and spirit state, the three lines are sword, robe and
// ring. Jade keeps its small half-point unlocks. Its full precision is needed
// to calculate the second slot when the same shadow is equipped twice.
const shadows:Step[][][][]=[
  [
    [[[54,4],[74,6],[107,9,1],[132,12]],[[3.5,.5],[4.5,.5],[7,.5,.5],[9.5,.5,1,1]],[[4,1],[5,1],[8,1],[11,1]]],
    [[[66,6],[91,8],[132,12],[165,15]],[[4.5,.5],[6,.5],[9.5,.5,.5],[11,1]],[[5,1],[7,1],[11,1],[14,1,1,1]]]
  ],[
    [[[60,6],[83,8],[121,11,1],[153,13,4,2]],[[4,.5],[5.5,.5],[8.5,.5,.5],[9.5,1]],[[5,1],[6,1],[10,1],[13,1,1]]],
    [[[76,7],[103,10],[151,14],[190,17,1,1]],[[5,.5],[7,.5],[10,1],[13,1,.5,.5]],[[6,1],[8,1],[13,1],[17,1,1,2]]]
  ],[
    [[[112,10,1,1]],[[8,.5,.5,.5]],[[8,1]]],
    [[[142,12,3,2]],[[10,.5,1.5,1]],[[12,1]]]
  ]
];
const lamp:Step[][]=[[[24,2,1,1],[32,2,3,2]],[[13,1,1,1],[18,1,2,1]],[[35,3,1,1],[44,4]]];
const coin:Step[][]=[[[54,4,4,2],[66,6]],[[27,2,2,1],[33,3]],[[65,5,4,2],[80,7,1,1]]];

export function treasureGrowth(id:number,form:number,realm:number,lv:number,awake:boolean,
  k:number,deeds:number,slots:number[]){
  const r=Math.min(5,realm),spirit=Number(awake);
  const rate=k*(.5+.05*lv)*(awake?1:.8);
  const step=(s:Step)=>points(s,lv-1,lv)/100;
  // Locked forms still have a preview. Outside the normal investment range
  // use the original scaled value, never an extrapolated late-realm bonus.
  function tier(steps:Step[],fallback:number){
    const curve=steps[r+steps.length-6];
    return !curve||(r<5&&lv>r+1)?fallback:step(curve);
  }
  switch(id){
    case 0:{
      const crit=Math.round((3+lv)*k),base=(awake?.40+.08*lv:.30+.06*lv)*k;
      if(form===1)return {form,crit,blade:tier(opening[spirit]!,wholeRate(base*1.8)),
        later:tier(follow[spirit]!,wholeRate(base*.7))};
      if(form===2)return {form,crit,blade:tier([awake?[174,28,4,2]:[131,21,2,2]],wholeRate(base*3.6))};
      return {form,crit,blade:tier(swordQi[spirit]!,wholeRate(base))};
    }
    case 1:{
      const heal=form===2?tier([[6.5,1,.5],[7.5,1.5]],halfRate((.06+.015*lv)*k)):
        tier(healing,halfRate((.04+.01*lv)*k));
      return {form,heal,craft:8+lv,period:form===2?6:4,shelter:awake?halfRate(.15*k):0};
    }
    case 2:{
      const base=towerBase[r]!+(r>=4?1:.5)*(lv-1);
      const guard=form===1?tier([[1,.5],[1,.5],[1.5,.5],[2,.5],[3,.5]],halfRate(base/200)):base/100;
      return {form,guard,reflect:awake&&form!==2?wholeRate(.22*k):0,
        cold:form===1?tier(cold[spirit]!,halfRate(.25*rate)):0,
        block:form===2?tier([awake?[22,2]:[17.5,1.5,.5,.5]],halfRate(.4*rate)):0,cap:.18};
    }
    case 3:{
      const souls=Math.floor(Math.min(1000,deeds)/10),base=40+lv*9;
      const scaled=(n:number)=>wholeRate(n*k*(form===1?2.3:form===2?.85:1)/100);
      // Only replace the zero-soul curve. Preserve the exact original increase
      // at every ten-soul threshold, independent of the current rank adjustment.
      const zero=scaled(base);
      const strike=wholeRate(tier(banner[form]!,zero)+scaled(base+souls)-zero);
      return {form,strike,period:awake?2:3};
    }
    case 4:{
      const raw=form===2?(awake?.30:.24):form===1?(awake?.7:.55):(awake?.18:.14);
      const value=tier(chart[form]![spirit]!, (form===1?wholeRate:halfRate)(raw*k*(.5+.05*lv)));
      return {form,guard:form===1?0:value,fire:form===1?value:0};
    }
    case 5:{
      const [a,b]=slots,effect=rate*(form===1?1.15:form===2?.85:1),lines=shadows[form]![spirit]!;
      // Keep the fractional remainder. Duplicate penalty applies before rounding.
      function shadow(index:number,raw:number,round=wholeRate){
        const original=round(raw);
        return Math.round((raw+tier(lines[index]!,original)-original)*1e9)/1e9;
      }
      return {form,a,b,blade:shadow(0,3*effect),guard:shadow(1,.20*effect,halfRate),heal:.07*effect,ring:shadow(2,.25*effect)};
    }
    case 6:return {form,cost:[.04,.02,.08][form],fire:tier([lamp[form]![spirit]!],wholeRate([.55,.3,.8][form]!*rate))};
    case 7:{
      const blade=tier([coin[form]![spirit]!],wholeRate([1.2,.6,1.45][form]!*rate));
      const raw=halfRate([.08,.04,.1][form]!*rate);
      const shield=form===1?raw:tier([[(form===2?(awake?5.5:3.5):(awake?3.5:2)),.5]],raw);
      return {form,blade,shield,period:form===1?1:2};
    }
    case 8:return {form,blade:tier([awake?[51,4,2,1]:[41,3,2,2]],wholeRate(.9*rate)),period:[6,4,0][form]};
    case 9:return {form,fire:tier([lamp[1]![spirit]!],wholeRate(.3*rate)),repeat:tier([coin[0]![spirit]!],wholeRate(1.2*rate))};
    default:return {};
  }
}
