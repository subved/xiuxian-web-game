// IDs 1..32 are ordinary cards, 33..40 are the eight awakenings.
// The two lists are parallel to the permanent weapon branch IDs.
export const duoPrefs=[[2,1,3],[5,6,8],[11,10,12],[13,15,16],[17,20,18],[22,23,21],[25,26,27],[29,30,32]];
export const family=(id:number)=>id>32?id-33:(id-1)>>2;
export const duoCards=[
 ['无',''],
 ['剑心通明','普攻直伤提高50%。'],
 ['先声夺人','每人首次普攻追击300%，自身加10%盾。'],
 ['三叠浪','全队第3、6、9次普攻追击150%。'],
 ['断流','敌气血不足30%时，普攻直伤提高80%。'],
 ['并肩','同轮双施法，主角追击100%。首次气势+1，两人各加10%盾。'],
 ['一唱一和','一人普攻、一人施法，道友追击150%。'],
 ['剑出同门','首次合击，两人各加15%盾。'],
 ['余音','前两次合击，主角各追击150%。'],
 ['同生共死','一人获得原生盾，另一人获得该盾量的50%。'],
 ['碎盾回击','每轮我方首次破盾，失盾者追击100%。'],
 ['结阵','每场开战时各加10%盾。'],
 ['留一线','首次受击后气血不足30%且存活，受击者加15%盾。'],
 ['甘露','每场胜利后两人各回血10%。'],
 ['分泉','首次有效治疗，另一人回复实际治疗量的50%。'],
 ['雨歇','第4轮开始时低血者回血20%。'],
 ['草木回青','每人首次受击后气血不足40%且存活，回血10%。'],
 ['余烬','首次命中后连续四轮末造成主角攻击75%的灼烧。'],
 ['万毒归宗','灼烧、毒伤提高50%。'],
 ['双生藤','同轮既有灼烧又有毒伤，道友追击150%。'],
 ['借火','前两次造成持续伤害，各为低血者回血10%。'],
 ['背水一战','自身气血不足30%，普攻或主动招式直伤提高100%。'],
 ['浴火重生','第7轮起，原复生未救回时以30%气血复生。整趟一次。'],
 ['临危不退','首次受击后气血不足50%且存活者，下轮减伤30%。'],
 ['破釜','一人气血不足40%，另一人普攻追击200%，每场一次。'],
 ['灵兽共鸣','灵宠基础协战伤害提高100%。'],
 ['护主','前两次协战，低血者加10%盾，另一人加5%盾。'],
 ['衔药','首次协战后各回血10%。'],
 ['逐影','第二次协战，主角追击300%。'],
 ['裂甲','首面敌盾消去75%，两人各加15%盾。'],
 ['破阵追击','打破敌盾时道友追击400%，每场一次。追击不连锁。'],
 ['听雷','第3轮全队减伤20%。'],
 ['以守为攻','每轮首次承受敌方直伤且存活，受击者追击80%。'],
 ['万剑同归','每人前两次普攻各追击150%。'],
 ['日月交辉','前两次同轮双施法，各追击150%。'],
 ['万竹同荫','第1、3轮各加15%盾。'],
 ['春归','第2、4轮各回血15%。'],
 ['赤焰长明','前六轮末造成道友攻击80%的灼烧。'],
 ['孤城灯火','首次致命伤前，受击者加25%盾，另一人加10%盾。'],
 ['万灵来朝','前三次协战，主角各追击150%。'],
 ['开天','消去首面敌盾。第4轮末仍未遇盾，主角改为追击250%。']
].map(([name,desc])=>({name:name!,desc:desc!}));
export const duoBosses=[
 ['断桥猿王','第2轮末未各自普攻，猿王得20%盾。第4轮末有余盾则追击前位150%。'],
 ['霜潭镜主','第2、4轮末分别加10%、15%镜盾，第5轮末余盾超过5%则两人各受20%霜击。'],
 ['赤炉金乌','第4、8轮未受灼烧或毒伤则回血10%。双焰毒连烧三轮可引地火。'],
 ['夜河摆渡人','第3轮末标记低血者，第4至6轮未获有效治疗则受25%伤害。'],
 ['天门执戟使','开场25%盾，第2、9轮末有余盾则追击后位150%。'],
 ['逐日云鲸','第3、4轮均未双施法，接下来的三轮减伤30%。第8轮各受10%天风。'],
 ['镇潮蛟','第3轮各受20%潮击，第6轮未受灼烧或毒伤则回血15%。'],
 ['沉星鲲影','第2、5轮前后位先后受15%伤害。两次都未保住护盾，第7轮追击低血者150%。'],
 ['十灯幻主','第3轮需双施法或曾协战且仍有护盾，否则敌得20%盾。第6轮余盾未破则回血10%。'],
 ['雷狱鼓王','第3、6、9轮各受10%、15%、20%雷击。前一轮双施法可抵消5个百分点。']
].map(([name,desc])=>({name:name!,desc:desc!}));
// The voyage owns its route and encounters. 7 is the siege camp, never a voyage.
export const voyageKind=8;
export const voyageTargets=duoBosses.map(({name},id)=>Object.freeze({
  family:'duo',kind:voyageKind,id,name,order:'speed',speed:100,cap:15,planBit:0,
  tab:'duo',page:11,title:'十境同游'
} as const));
export type VoyageTarget=typeof voyageTargets[number];
export const hiddenNames=['守溪山魈','镜下寒螭','藏薪石傀','抹名判官','镇阶金猊','吞笺云兽','翻潮鼍王','沉舟星魇','窃火面狐','劫炉雷夔'];
export const relicNames=['过溪竹篓','冰梅窗棂','掌心火匣','无名灯拓','守关石牌','回声云笺','听潮茶壶','星海舷灯','两岸灯架','报劫风铃'];
export const hazards=['洪峰','逆风','石闸'];
// Scenario D. Coefficients are fixed against this map's ordinary boss,
// unaffected by the player's level, gear, number of clears or team strength.
const finalHp=[13,8,10,11,10.5,12,12,11,11,10],finalAtk=[5.5,3.5,4.5,5,5.5,7,8,8,9,9];
const earlyHp=[5,4,4,3.5,3.5,3.5,3.5,3,3,3],earlyAtk=[4,3,3,3,3.5,4,4.5,4.5,4.5,4.5];
const stages:Record<number,[number,number,number,number]>={
  1:[40,60,70,8],3:[50,60,70,8],4:[80,80,85,8],5:[100,85,90,10],7:[90,80,90,8]
};
export function duoStats(base:{hp:number;atk:number;def:number},z:number,node:number,risk:boolean,mode:string){
  const [health,attack,defense,cap]=mode==='solo'||mode==='hidden'?[mode==='solo'?100:200,100,100,15] as const:
    node===10?[100*finalHp[z]!,100*finalAtk[z]!,100,15] as const:
    mode==='escort'?stages[[0,1,4,5][node]!]! : stages[node===3&&risk?4:node]!;
  const scaled=mode==='expedition'&&node!==10;
  const hp=Math.round(base.hp*Math.round(health*(scaled?earlyHp[z]!:1))/100);
  const power=Math.round(base.atk*Math.round(attack*(scaled?earlyAtk[z]!:1))/100);
  return {hp,max:hp,power,def:Math.round(base.def*defense/100),cap};
}
