import {links} from '../affinity/roster';
import {canRomance,type Character,type Match} from '../affinity/model';
export const bosses=[
 ['上古树皇','召唤树卫，树卫存活时每回合回复气血','枯木逢春','青枝引'],
 ['深海魔蛟','每三回合封冻一人，医修能提前解冻','玄海冰牢','沧海潮'],
 ['焚天朱雀','全队持续灼烧，首次濒危时涅槃回血','赤羽涅槃','朱雀羽'],
 ['九幽魔尊','每三回合吸取气血，封锁下一轮的术法','噬灵夺魄','幽冥引'],
 ['太古玄武','定期凝盾，护盾存在时反震攻击者','山河反震','玄甲印'],
 ['烛九阴','每四轮逆转时序，消去合击气势并封冻两人','回溯天轮','流光轮'],
 ['混沌天龙','气血降至 70% 和 35% 时狂暴，末阶段全体雷击','万雷陨世','雷龙珠'],
 ['镇岳金狮','金狮镇守，破阵后可得演武勋章','金狮长啸','狮心令'],
 ['碧眼妖狼王','狼啸蓄势，撕咬流血，第三轮群狼突袭','群狼突袭','苍林驭狼']
] as const;
export function comboName(m:Pick<Match,'pair'>&Partial<Pick<Match,'team'>>,s?:Character){
  if(m.pair!==-2)return links[m.pair]?.[3]??'同道合击';
  // The earned combat effect is unchanged. A hidden vow cannot name the
  // skill on the party preview, an active battle, or an old battle report.
  if(s&&!s.bonds?.partners.some(({id})=>canRomance(s,id)&&s.bonds!.people[id]!.points>=1000&&
      (m.team?m.team.some(u=>u.id===id):s.bonds!.party.includes(id))))return '同袍协力';
  return '同心共命';
}
