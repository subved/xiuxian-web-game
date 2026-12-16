// One record per completed attempt. A zero node means a win. Count at 1x
// including the intermediate moves and the three-turn repeat interval.
type Attempt=[number,number];
type History=Record<number,Attempt[]>;
interface Journey {tracks?:History}
interface Room {z:number;tier:number;w:number;round:number}
export function record(s:Journey,b:Room,win:boolean){
  const history=s.tracks??(s.tracks={}),id=b.z*4+b.tier;
  const recent=history[id]??(history[id]=[]);
  recent.push([win?0:b.w+1,b.round+b.w+3]);
  if(recent.length>10)recent.shift();
}
export function valid(s:Journey,zones:{mobs:number[]}[]){
  if(s.tracks===undefined)return true;
  const log=s.tracks;
  return !!log&&!Array.isArray(log)&&typeof log==='object'&&Object.entries(log).every(([key,rows])=>{
    const id=Number(key),zone=zones[Math.floor(id/4)];
    return !!zone&&String(id)===key&&Number.isInteger(id)&&id>=0&&Array.isArray(rows)&&rows.length<=10&&
      rows.every(v=>Array.isArray(v)&&v.length===2&&Number.isSafeInteger(v[0])&&v[0]>=0&&v[0]<=zone.mobs.length&&
        Number.isSafeInteger(v[1])&&v[1]>=3&&v[1]<=1e12+30);
  });
}
export function summary(s:Journey,z:number,tier:number){
  const records=s.tracks?.[z*4+tier]||[],losses=new Map<number,number>();
  let wins=0,turns=0,stuck=0,top=0;
  for(const [node,length] of records){
    turns+=length;
    if(!node){wins++;continue}
    const count=1+(losses.get(node)||0);losses.set(node,count);
    if(count>=top){top=count;stuck=node}
  }
  return {total:records.length,wins,turns,stuck,top};
}
