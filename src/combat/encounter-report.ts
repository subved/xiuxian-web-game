import type {Match} from '../affinity/model';
import {roster} from '../affinity/roster';
import {starTell} from './hunt';
import {specs,trials,trialsFor,goalText,progressValue,rateAt,modernBreak,signatureBreak,breakName,
  specialText,effectText,type BreakRecord} from './world-break';

// UI text only uses catalogue strings and validated scalar snapshots. A team
// member is always looked up in the actual fight, never in today's party.
const member=(m:Match,i:number)=>m.team[i]!.id<0?'主角':roster[m.team[i]!.id]!.name;
const introLine=(id:number)=>specs[id]!.goals.map(g=>goalText(id,g)).join(' 或 ');
export function breakIntro(id:number){
  const s=specs[id];
  if(!s)return '';
  const schedule=trials.map(t=>'<span style="display:inline-block">第 '+t+' 轮 '+rateAt(t)+'%</span>').join('　');
  return '<details class="yBreakBook"><summary><b>破招 · '+s.name+'</b>　'+introLine(id)+'</summary>'+
    '<p>每次出招前两轮满足任一条件，即可免除本次专属技能，不增加伤害。常规攻击照常结算。</p>'+
    '<p>未破时，首领在常规攻击后施放「'+s.name+'」。'+specialText(id)+'。伤害均按各人气血上限计算。</p>'+
    '<p><b>出招轮次 · 全队基础伤害</b><br>'+schedule+'</p>'+
    '<p>护盾与减伤有效。出招当轮的合击、封招无法拦下专属技能。</p>'+
    '<p>'+explain(id)+' '+s.advice+'</p></details>';
}
function explain(id:number){
  if(id===8||id===3)return '每轮每位实际回过气血的施术者计一次，满血空疗不计。'+(id===8?'轮末每位有队伍护盾的存活队员计一次。':'');
  if(id===0||id===4)return '仅检查落招前一轮结束时的'+(id===0?'树根':'护盾')+'。施法按主角功法与道友专属、传承实际出手计。';
  if(id===5)return '轮末每位有队伍护盾的存活队员计一次。施法按功法、专属和传承计。';
  if(id===2)return '本体伤害按首领气血上限计算，回血不抵消已打伤害。抗封不算封招成功。';
  return '每人每轮直接打伤本体最多计一次命中。合击、反震与持续扣血不单算命中或施法。'+(id===6?'伤害看两轮打掉的本体气血总量，按气血上限计算。':'');
}
const lossLabel=(m:Match)=>modernBreak(m)?'全队追加损血 ':'全队本击损血 ';
function resultText(m:Match,r:BreakRecord){
  if(!r.broken)return '未破 · '+lossLabel(m)+r.lost;
  if(signatureBreak(m))return '已破招 · 免除本次专属技能';
  if(modernBreak(m))return '已破招 · 免除本次追加重击';
  return ['','第一条件达成','第二条件达成','成功封招','自动合击'][r.via]+' · 已破招';
}
function values(m:Match,r:BreakRecord){
  return specs[m.target]!.goals.map((g,i)=>goalText(m.target,g,i?r.b:r.a)).join('，');
}
export function breakLive(m:Match,inProgress=false){
  const o=m.legend?.omens;
  if(!o||m.kind!==0||m.status)return '';
  const id=m.target,s=specs[id]!,r=o.records[o.records.length-1];
  if(r&&r.round===m.turn)return '<span class="yBreakCue" data-safe="'+r.broken+'"><b>'+breakName(m)+'</b>　'+resultText(m,r)+
    (signatureBreak(m)&&!r.broken?'<br>'+effectText(m,r):'')+'</span>';
  const at=trialsFor(m).find(t=>t>=m.turn&&t<=m.turn+3);
  if(!at)return '';
  const p=o.progress,finalized=at===m.turn||at===m.turn+1&&!inProgress;
  const row=s.goals.map(g=>p&&g[0]==='mixed'?'普攻命中 '+p.basics+'/2、施法 '+p.casts+'/2':
    goalText(id,g,p&&(g[0]!=='clear'||finalized)?progressValue(m,p,g):undefined));
  const ready=p&&s.goals.some(g=>(g[0]!=='clear'||finalized)&&progressValue(m,p,g)>=g[1]);
  const rate=rateAt(at,m)+'%';
  if(signatureBreak(m)){
    const hint=ready?'已达标':(finalized?'未达标':'未破')+' · 全队 '+rate;
    return '<span class="yBreakCue" data-safe="'+!!ready+'"><b>第 '+at+' 轮 · '+breakName(m)+'</b>　'+hint+
      '<br>'+row.join(' 或 ')+(ready?'':'<br>'+specialText(id))+'</span>';
  }
  const hint=modernBreak(m)?(ready?'已达标':(finalized?'未达标':'未破时')+'追加 '+rate):
    (ready?'已达标':finalized?'待拦截':'未破全队 '+rate);
  return '<span class="yBreakCue" data-safe="'+!!ready+'"><b>第 '+at+' 轮 · '+breakName(m)+'</b>　'+
    hint+'<br>'+row.join(' 或 ')+'</span>';
}
function starMiss(m:Match){
  const h=m.legend?.omens?.miss;
  if(!h)return '';
  const view={...m,legend:{...m.legend!,phase:h.phase,aux:h.aux,stack:h.stack}};
  const {name,hint,value}=starTell(view);
  let reason=hint;
  if(m.target===0)reason=value+'。'+hint;
  if(m.target===1)reason='余盾 '+h.value+'。可让输出道友破盾留招。';
  if(m.target===2&&h.slot>=0){
    const marked=member(m,h.slot),max=m.team[h.slot]!.max;
    reason=h.stack===3?'全队本击有人损血。'+hint:marked+'被点名，损血 '+h.value+' / '+max+
      (h.down?'，当场倒下。':'。')+'打断或保住目标，损血不超过 '+Math.floor(max*.15)+'。';
  }
  if(m.target===4)reason='地影剩 '+h.value+' 气血。'+(h.phase===2?'招式命中 '+h.aux+'/3。':'')+'试试先清小怪。';
  if(m.target===5)reason=['火浪未被盾吸收，火后也没有有效治疗。','火浪后缺少有效治疗，提前治疗不计。','火浪没有被护盾吸收，需提前套盾。'][h.phase]!;
  if(m.target===6&&h.phase===1)reason='持续伤害 '+Math.min(2,h.stack+h.value)+'/2 轮，后手招式'+(h.late?'已命中。':'未命中。');
  return '第 '+h.round+' 轮「'+name+'」未破。'+reason;
}
const sources=['首领攻击','半血绝招','未破重击','星宿招式','天威轮','蓄势招式','群攻'];
const sourceName=(m:Match,i:number)=>i===2&&signatureBreak(m)?'「'+breakName(m)+'」':sources[i];
function firstDown(m:Match){
  const p=m.legend?.omens?.fall;
  if(!p)return '';
  return '第 '+p.round+' 轮，'+member(m,p.slot)+'被'+sourceName(m,p.source)+'击倒。';
}
function hardest(m:Match){
  const p=m.legend?.omens?.peak;
  if(!p)return '';
  const src=sourceName(m,p.source);
  return '第 '+p.round+' 轮'+src+'，'+member(m,p.slot)+'损失 '+p.lost+' 气血。';
}
export function breakSummary(m:Match){
  const o=m.legend?.omens;
  if(!o)return '';
  if(m.kind===4&&o.miss)return starMiss(m);
  const miss=o.records.filter(r=>!r.broken).sort((a,b)=>b.lost-a.lost)[0];
  if(miss)return '第 '+miss.round+' 轮「'+breakName(m)+'」未破。'+values(m,miss)+'。'+lossLabel(m)+miss.lost+'。'+
    (signatureBreak(m)?effectText(m,miss)+'。':'');
  if(m.status!==1&&m.hp>0&&m.team.some(u=>u.hp)&&m.turn===m.cap)return '达到回合上限，首领还剩 '+m.hp+' 气血。试试提高本体输出。';
  if(o.records.length)return '已化解全部 '+o.records.length+(signatureBreak(m)?' 次「'+breakName(m)+'」。':' 次重击。')+(firstDown(m)||hardest(m));
  if(o.fall)return firstDown(m);
  if(m.hunt?.breaks)return '成功破招 '+m.hunt.breaks+' 次。'+hardest(m);
  return hardest(m)||(m.status===1?'首领未能施展'+(signatureBreak(m)?'专属技能':'重击')+'便已落败。':'本场尚未遇到破招判定。');
}
export function breakReport(m:Match){
  const o=m.legend?.omens;
  if(!o||!m.status)return '';
  const summary=breakSummary(m),big=hardest(m),fall=firstDown(m),broken=o.records.filter(r=>r.broken).length;
  const bad=!!o.miss||broken<o.records.length;
  const skill=signatureBreak(m)?'「'+breakName(m)+'」':'';
  const detail=o.records.map(r=>'<p><b>第 '+r.round+' 轮'+skill+'　'+resultText(m,r)+'</b><br>'+values(m,r)+
    (skill&&!r.broken?'<br>'+effectText(m,r):'')+'</p>').join('');
  const tip=bad&&m.kind===0?specs[m.target]!.advice:
    !bad&&o.fall&&m.status!==1?(o.fall.source===4?'可调整队伍的护盾与回复，撑过天威。':'可对比护卫危者与半血救援。'):'';
  const outcome=m.status===1?'击败首领':m.team.every(u=>!u.hp)?'全队倒下':m.turn>=m.cap?'回合耗尽':'战斗结束';
  return '<div class="yReview" data-miss="'+bad+'"><strong>战局复盘 · '+outcome+
    (m.kind===4?'　破招 '+m.hunt!.breaks+' 次':o.records.length?'　破招 '+broken+'/'+o.records.length:'')+
    '</strong><p>'+summary+(fall&&!summary.includes(fall)?'首位倒下 · '+fall:'')+tip+'</p>'+
    (big&&!summary.includes(big)?'<p>单人最大损血　'+big+'</p>':'')+
    (detail?'<details><summary>逐次查看破招</summary>'+detail+'</details>':'')+'</div>';
}
