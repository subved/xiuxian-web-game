// These targets can be fought only as part of a twelve-round defence.
// Camps, incoming waves and the commander have independent target state.
export const siegeKinds={wave:5,commander:6,camp:7} as const;
export const siegeMissions=['驭兽鼓','悬剑台'] as const;
export const siegeBosses=['赤鬃熊王','阴司鬼将'] as const;
export const waves=[3,3,2,2,3,1,3,2,1,1,0,0] as const;
const defending={family:'siege',tab:'wall',title:'剑气长城',page:10,planBit:0,cap:waves.length,order:'formation'} as const;
function targets(role:keyof typeof siegeKinds,names:readonly string[]){
  return names.map((name,id)=>Object.freeze({...defending,role,kind:siegeKinds[role],id,name}));
}
export const siegeTargets=[
  ...targets('wave',['攻城妖兵']),...targets('camp',siegeMissions),...targets('commander',siegeBosses)
];
export type SiegeEnemy=typeof siegeTargets[number];
