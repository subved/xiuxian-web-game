'use strict';
// Design targets only. No elapsed-time table is imported into the game.
// Prices were calibrated before the per-minute schedule. Retain that
// independent baseline to catch accidental changes to the XP economy.
const baseRate=lv=>(2+lv*.22)*(1+Math.floor(lv/9)*.42)*.25*(1+.035*Math.max(0,Math.min(10,lv-8)));
const originalMinutes=[
  [.5,1.5,3,10,25,50,120,210,300],
  [360,410,460,510,560,610,660,710,760],
  [800,840,880,930,970,1010,1040,1070,1100],
  [1130,1160,1190,1220,1270,1310,1360,1410,1470],
  [1530,1590,1650,1700,1760,1820,1880,1930,1980],
  [2030,2080,2130,2190,2240,2290,2350,2400,2450],
  [2510,2560,2610,2670,2720,2770,2830,2880,2930],
  [2990,3040,3090,3150,3200,3250,3310,3360,3410],
  [3460,3510,3550,3590,3620,3660,3690,3720]
].flat();
// Effective static + combat income of a normally equipped character. These
// are calibration points per rank, never tied to an individual player's stats.
const reference=[
  [9,1.25],[17,1.46],[26,1.71],[35,1.845],[44,1.934],[53,1.995],[62,2.065],[71,2.22],[79,2.28]
];
const opening=[39,63,139,530,1570,3250,8200,15300,23200];
function factor(lv){
  if(lv<9)return (opening[lv]-(lv===0?18:0))/(baseRate(lv)*originalMinutes[lv]*60);
  for(let i=1;i<reference.length;i++){
    const [a,low]=reference[i-1],[b,high]=reference[i];
    if(lv<=b)return low+(high-low)*(lv-a)/(b-a);
  }
}
const originalPrices=originalMinutes.map((m,i)=>i<9?opening[i]:Math.round(m*60*baseRate(i)*factor(i)));
// Compare to the integer V20.45 price before rounding the discounted cost.
// The reference minutes are for pacing comparisons, not a minimum wait.
function percent(lv){return lv<3?100:lv<9?60:lv<18?75:lv<27?85:lv<45?90:100}
const prices=originalPrices.map((x,i)=>Math.round(x*percent(i)/100));
const minutes=originalMinutes.map((x,i)=>x*percent(i)/100);
if(require.main===module){
  for(let i=0;i<prices.length;i+=9)console.log('  '+prices.slice(i,i+9).join(',')+',');
}
module.exports={minutes,prices,factor,originalMinutes,originalPrices,percent};
