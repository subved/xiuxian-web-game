'use strict';
// Optional companion for a connected test handset. Read only battery statistics.
// https://developer.android.com/tools/dumpsys
// https://android.googlesource.com/platform/frameworks/base/+/android16-qpr2-release/services/core/java/com/android/server/BatteryService.java
const {execFileSync}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
function parse(source){
  if(/UPDATES STOPPED/i.test(source))throw Error('设备报告电池读数已被模拟，请使用真实电量数据。');
  const fields=new Map();
  for(const line of source.split(/\r?\n/)){
    const m=line.trim().match(/^([^:]+):\s*(\S+)$/);
    if(m)fields.set(m[1].toLowerCase(),m[2].toLowerCase());
  }
  const scale=Number(fields.get('scale')),level=Number(fields.get('level'));
  if(!Number.isFinite(level)||!Number.isFinite(scale)||scale<=0||level<0||level>scale)throw Error('设备没有返回可用的电量数据。');
  const status=Number(fields.get('status'));
  const power=[...fields].filter(([k])=>k.endsWith(' powered')).map(([,v])=>v);
  const plugged=power.some(x=>x==='true')||status===2||status===5;
  const raw=Number(fields.get('temperature'));
  return {batteryPercent:+(level/scale*100).toFixed(2),batteryCelsius:Number.isFinite(raw)?raw/10:null,
    unplugged:!plugged&&(status===3||power.length>0&&power.every(v=>v==='false'))};
}
function summary(log){
  const temperatures=log.map(r=>r.batteryCelsius).filter(Number.isFinite);
  const first=log[0],last=log[log.length-1];
  const falling=log.length>=2&&log.every((r,i)=>r.unplugged&&(!i||r.batteryPercent<=log[i-1].batteryPercent));
  return {seconds:last.seconds,peakBatteryCelsius:temperatures.length?Math.max(...temperatures):null,
    riseBatteryCelsius:first.batteryCelsius===null||last.batteryCelsius===null?null:+(last.batteryCelsius-first.batteryCelsius).toFixed(1),
    devicePercentagePoints:falling?+(first.batteryPercent-last.batteryPercent).toFixed(2):null};
}
async function run(minutes){
  if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error('请指定 1 至 180 分钟。');
  const log=[],start=Date.now();
  for(let i=0;i<=minutes*2;i++){
    if(i)await delay(Math.max(0,start+30000*i-Date.now()));
    const output=execFileSync('adb',['shell','dumpsys','battery'],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']});
    const sample={seconds:Math.round((Date.now()-start)/1000),...parse(output)};
    log.push(sample);console.log(JSON.stringify(sample));
  }
  console.log(JSON.stringify(summary(log)));
}
if(require.main===module)run(Number(process.argv[2]||15)).catch(error=>{
  console.error(error.code==='ENOENT'?'未找到 adb，无法采集实体手机温度与电量。':error.message);
  process.exitCode=1;
});
module.exports={parse,summary};
