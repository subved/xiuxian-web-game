interface Item {id:number;slot:number;q:number}
type Trigger={id:number;when:number};
interface Plan {reaction?:Trigger;ids:(number|null)[];style:number;pet:number;skills:number[]}
interface Owner {
  lv:number;reaction?:Trigger;uid:number; equip:(Item|null)[];bag:Item[];vault:Item[];active:number[];known:number[];sect:number;
  paths:{style:number;companion:number;pets:unknown[]};plans?:(Plan|null)[];
}
const index=(n:number)=>Number.isInteger(n)&&n>=0&&n<3;
const unique=(values:unknown[])=>new Set(values).size===values.length;
export function validTrigger(s:Owner,ids:number[],t?:Trigger){
  return t===undefined||!!t&&s.lv>=9&&Number.isInteger(t.id)&&!!s.known[t.id]&&!ids.includes(t.id)&&Number.isInteger(t.when)&&t.when>=0&&t.when<=3;
}
export function valid(s:Owner){
  if(!validTrigger(s,s.active,s.reaction))return false;
  if(s.plans===undefined)return true;
  return Array.isArray(s.plans)&&s.plans.length===3&&s.plans.every(p=>p===null||(
    !!p&&Number.isInteger(p.style)&&p.style>=-1&&p.style<5&&(p.style<0||s.sect>=0)&&
    Number.isInteger(p.pet)&&(p.pet===-1||!!s.paths.pets[p.pet])&&
    Array.isArray(p.skills)&&p.skills.length<=2&&unique(p.skills)&&p.skills.every(i=>Number.isInteger(i)&&s.known[i])&&
    validTrigger(s,p.skills,p.reaction)&&Array.isArray(p.ids)&&p.ids.length===4&&unique(p.ids.filter(x=>x!==null))&&
    p.ids.every(id=>id===null||Number.isSafeInteger(id)&&id>0&&id<s.uid)
  ));
}
export function kept(s:Owner,g:Item){return !!s.plans?.some(plan=>plan?.ids.includes(g.id))}
export function save(s:Owner,i:number){
  if(!index(i))return false;
  const entries=s.plans??(s.plans=[null,null,null]);
  entries[i]={...(s.reaction?{reaction:{...s.reaction}}:{}),ids:s.equip.map(g=>g?.id??null),style:s.paths.style,pet:s.paths.companion,skills:s.active.slice()};
  return true;
}
export function clear(s:Owner,i:number){
  if(!s.plans||!index(i))return false;
  s.plans[i]=null;return true;
}
export function preview(s:Owner,i:number,limit:number){
  const p=s.plans?.[i];
  if(!index(i)||!p)return {error:'未保存该方案'} as const;
  const inventory=[...s.bag,...s.vault,...s.equip.filter((g):g is Item=>!!g)];
  const pool=new Map(inventory.map(g=>[g.id,g]));
  const equip=p.ids.map((id,slot)=>{
    const g=id===null?null:pool.get(id);
    return g?.slot===slot?g:null;
  });
  if(p.ids.some((id,j)=>id!==null&&!equip[j]))return {error:'方案中的装备已失效，请重新保存'} as const;
  const rest=inventory.filter(g=>!p.ids.includes(g.id)),bag=rest.filter(g=>g.q!==5);
  if(bag.length>limit)return {error:'请先为换下的装备腾出行囊空间'} as const;
  return {equip,bag,vault:rest.filter(g=>g.q===5),reaction:p.reaction&&{...p.reaction},active:p.skills.slice(),style:p.style,pet:p.pet} as const;
}
export function apply(s:Owner,i:number,limit:number){
  const plan=preview(s,i,limit);
  if('error' in plan)return plan.error;
  s.equip=plan.equip;s.bag=plan.bag;s.vault=plan.vault;s.active=plan.active;
  if(plan.reaction)s.reaction=plan.reaction;else delete s.reaction;
  s.paths.style=plan.style;s.paths.companion=plan.pet;
  return '';
}
