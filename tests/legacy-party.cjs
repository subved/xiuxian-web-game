'use strict';
// Recreate a paid, pre-V20.95 save without reintroducing either start path
// into the client. A drill supplies the common equipment and member snapshot.
module.exports=function legacyParty(G,s,kind){
  const B=G.Bonds,b=s.bonds;
  if(kind!==1&&kind!==2||b.raid||!B.begin(G,s,0,0,0,true))throw Error('invalid retired-party fixture');
  const m=b.raid,realm=Math.floor(s.lv/9),base=1.099**s.lv;
  for(const key of ['difficulty','drill','tally','teamDamage','moves','bossState','legend','oath'])delete m[key];
  Object.assign(m,{rules:65,kind,target:7,cap:10});
  m.team.length=Math.min(m.team.length,3);
  const ids=b.party.slice(0,2);
  m.pair=B.combo(s,ids);
  m.ward=b.partners.reduce((v,p)=>ids.includes(p.id)?Math.max(v,p.pledge+1):v,0);
  m.max=m.hp=Math.round(base*(kind===1?2340+realm*2230:3000+realm*3220));
  m.power=Math.round(base*(kind===1?30+realm*7:38+realm*9));
  b[kind===1?'expDay':'leagueDay']=m.when;
  return true;
};
