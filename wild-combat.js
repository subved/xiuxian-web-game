/* 放虎归山 · 在独立的战斗快照上打一场，不触碰正在挂机的角色。 */
(function(root){
'use strict';
function create(G){
  const limit=30;
  // Every preview uses the exact monster and stats that will be sent to beat.
  // Classify by the original move, retaining its cooldown, effects and boss aura.
  const pools=Array.from({length:3},()=>[[],[]]);
  for(const zone of G.zones)zone.mobs.forEach((id,w)=>{
    const z=zone.i,boss=G.isBoss({z,w}),elite=G.elite(z,w),move=G.moveFor({z,w});
    const sustain=move[5]||move[6]||(boss&&G.tactics[z][2]==='shield');
    const role=boss?2:elite?1:0;
    pools[role][sustain?0:1].push({z,w,id,boss,elite});
  });
  // Keep the encounter random stream separate from loot and the player's active run.
  function seedFor(c,stream){
    let x=c.seed^Math.imul(c.wins+1,0x9e3779b1)^Math.imul(stream+1,0x85ebca6b);
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return (x^(x>>>16))>>>0;
  }
  function stats(c){
    // Keep the training mark for the biography, not a permanent stat boost.
    const rematch=c.trained&&c.last?.win===false;
    const scale=1.099**c.lv*(1+.06*Math.min(6,c.wins)+.02*c.grade)*(rematch?1.16:1);
    const bonus={hp:0,atk:0,def:0,arts:25+(c.insight||0)*3},trait=G.X.traits[c.talent];
    if(trait)bonus[trait[1]]+=trait[2]*(c.grade>=3?2:1);
    const value=(base,key)=>Math.round(base*scale*(1+bonus[key]/100));
    return {hp:value(175,'hp'),atk:value(22,'atk'),def:value(5,'def'),
      crit:c.awakened?15:10,critDmg:c.grade===4?180:160,arts:bonus.arts};
  }
  // Base HP, ATK, DEF and extra growth from 炼气五重 to 金丹五重. During that
  // span the player unlocks a second art and then a third active slot. Tie the
  // opponent only to the original level, never to the learned skills or gear.
  const stages=[
    [260,22,4,.06],[308,23,5,.12],[350,25,6,.36],[370,26,6,.42],
    [405,27,7,.57],[462,31,7,.72],[525,35,8,.80]
  ];
  function routes(c){
    const tier=c.wins===0?0:c.wins<3?1:2;
    const [health,attack,defense,growth]=stages[Math.min(c.wins,stages.length-1)];
    const maturity=Math.min(1,Math.max(0,c.lv-4)/18);
    const scale=1.099**c.lv*(1+.12*Math.max(0,c.wins-6))*(1+growth*maturity);
    const intro=c.id===1&&c.mob===32&&!c.wins;
    return pools[tier].map((pool,route)=>{
      const options=pool.filter(m=>m.id!==c.mob);
      const index=seedFor(c,route)%options.length;
      const target=intro?options.find(m=>m.z===1+route&&m.w===0):options[index];
      const {z,id,boss,elite}=target,move=G.moveFor(target),tactic=G.tactics[z];
      const skill=boss?move[0]+' · '+tactic[0]:move[0];
      const desc=boss?'第 2 回合起每 4 回合'+move[1]+'，每 4 回合'+tactic[1]:
        (elite?'第 3 回合':'第 1 回合')+'起每 3 回合'+move[1];
      const value=(base,k,offset)=>Math.max(1,Math.round(
        base*k*scale*(route?1.06:1)*(.77+.46*seedFor(c,2+route*3+offset)/4294967296)));
      return {...target,name:G.beasts[id],skill,desc,hp:value(health,route ? .86 : 1.12,0),
        atk:value(attack,route?1.15:.87,1),def:value(defense,route ? .8 : 1.2,2)};
    });
  }
  function pupil(c){
    const p=stats(c),link=G.resonance(c.arts);
    // The animal has no sect, equipment, companions or pills. Its aptitude is
    // already in p.arts. Use the same skill rank, resonance and casting code.
    const owner={active:c.arts,known:G.spells.map(()=>1),fate:{apt:G.schools.map(()=>0)}};
    return {balance:root.YunCombat.currentBalance,stats:p,active:c.arts.slice(),sect:-1,relics:[false,false,false,false],
      factors:G.spells.map(sp=>Math.round(G.skillFactor(owner,sp.id,p,link)*1000)),
      kit:{companion:-1,style:-1,artifact:-1,origin:-1,passive:{},art:{}}};
  }
  function duel(c,enemy,hero=null,retry=false){
    const fighter=hero?G.partyArts(hero):pupil(c);
    fighter.seed=seedFor(c,8+enemy.id*3+(hero?2:retry?1:0));
    const b={rules:65,wild:true,fighter,z:enemy.z,w:enemy.w,tier:0,turn:0,round:0,hp:fighter.stats.hp,
      enemy:enemy.hp,cd:G.spells.map(()=>0),history:[]};
    const battle={run:b,paths:G.X.init(),repeat:true};
    const log=[];
    while(b.hp>0&&b.enemy>0&&b.turn<limit){
      // Supplying the rival skips ordinary dungeon loot and first clears only.
      const e=G.beat(battle,undefined,null,enemy);
      const hit=e.skill+(e.critical?'暴击':'')+' −'+e.damage+(e.heal?'，回复 '+e.heal:'');
      const reply=e.stun?'定身':e.counter||'反击';
      log.push('第 '+b.turn+' 回合 · '+hit+(e.combo?' · '+e.combo:'')+
        (b.enemy||e.reflected?' · '+reply+' −'+e.incoming:'')+(e.reflected?' · 反震':''));
      if(log.length>5)log.shift();
    }
    if(b.hp&&b.enemy)log[log.length-1]+=' · 时限已到';
    return {win:b.enemy===0,turns:b.turn,hp:b.hp,enemy:b.enemy,log};
  }
  return {stats,routes,duel,limit};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunWildCombat=create;
})(globalThis);
