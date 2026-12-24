/* 万宝谱 · 装备分流、回收炉、战帖与夺法。所有账目随角色保存。 */
(function(root){
'use strict';
function create(G){
  const list=[
    ['苍鬃狼王',100,0,[0,1,'先声'],[3,1,'群猎']],
    ['寒潭蟒',200,1,[2,1,'寒甲'],[1,1,'凝露']],
    ['赤鬃熊王',300,2,[6,1,'焚爪引火'],[7,1,'流火散钱']],
    ['阴司鬼将',400,3,[9,1,'百鬼送行'],[5,1,'百器夜行']],
    ['九尾灵狐',2000,8,[8,2,'幻心'],[5,2,'幻影先行']],
    ['灭世雷龙',3000,9,[0,2,'三雷归一'],[2,2,'收雷入塔']],
    ['深海魔蛟',1000,7,[8,1,'封冰照影'],[7,2,'寒潭封钱']],
    ['焚天朱雀',1500,2,[1,2,'余烬'],[4,1,'焚星']],
    ['九幽魔尊',2000,3,[9,2,'以血还命'],[6,2,'夺魄']],
    ['烛九阴',2500,9,[3,2,'借明日'],[4,2,'逆刻']]
  ].map(([name,cost,z,...choices],i)=>({name,cost,z,world:[1,2,3,5][i-6],
    forms:choices.map(([id,form,name],j)=>({id,form,name,code:i*2+j}))}));
  const forms=list.flatMap(r=>r.forms),bool=v=>typeof v==='boolean';
  const int=(n,max=1e12,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const array=(a,n,p)=>Array.isArray(a)&&a.length===n&&a.every(p);
  const stats=()=>({sold:0,stones:0,fed:0,essence:0});
  const defaults={includeMarked:true,includeForged:false};
  const init=()=>({
    mode:0,mask:3,...defaults,target:1500,from:1,stats:stats(),held:[],
    rounds:0,count:0,limit:0,slots:Array(4).fill(false),trained:false,credits:0,
    seen:list.map(()=>false),learn:list.map(()=>0),dragon:false,
    day:-1,tickets:1,war:-1,pending:false,level:0,value:0,last:null
  });
  function migrate(s){
    if(!s?.paths)return;
    const saved=s.paths.furnace;
    if(saved!==undefined){
      // V20.101 included marks when enabled and always protected forge progress.
      if(saved&&typeof saved==='object'&&saved.includeMarked===undefined&&saved.includeForged===undefined)
        Object.assign(saved,defaults);
      return;
    }
    const f=s.paths.furnace=init(),b=s.bonds,m=b?.raid;
    for(const [i,r] of list.entries()){
      if(i<6)f.seen[i]=s.clears?.[r.z]>0;
      else f.seen[i]=!!(b?.victories&(1<<r.world));
    }
    // A crafted robe is durable proof even when all of its ore was spent.
    const robe=[s.equip,s.vault,s.divineEquip].some(a=>Array.isArray(a)&&a.some(g=>g?.hunt===2));
    f.dragon=f.seen[6]||b?.ores?.[2]>0||robe||!!(m&&m.kind===0&&!m.drill&&m.target===1);
    f.day=G.Bonds.today(s.clock);
  }
  function challenge(s,name){
    if(name===list[6].name)s.paths.furnace.dragon=true;
  }
  function see(s,name){
    const i=list.findIndex(r=>r.name===name);
    if(i<0)return;
    challenge(s,name);
    const f=s.paths.furnace;
    if(!f.seen[i]){
      f.seen[i]=true;
      G.log(s,'记下「'+name+'」的招式，已收入回收炉。','jade');
    }
  }
  const knownX=(x,id,form)=>int(id,9)&&(form===0||forms.some(a=>a.id===id&&a.form===form&&
    (x.furnace.learn[a.code>>1]&(1<<(a.code%2)))));
  const known=(s,id,form)=>knownX(s.paths,id,form);
  function size(s){
    const f=s.paths.furnace;
    return f.limit||(f.rounds<3?12:G.realm(s.lv)<4?40:60);
  }
  function tickets(s){
    const f=s.paths.furnace,day=f.day<0?G.Bonds.today(s.created??s.clock):f.day;
    return Math.min(3,f.tickets+Math.max(0,G.Bonds.today(s.clock)-day));
  }
  function valid(f,x){
    return !!f&&int(f.mode,2)&&int(f.mask,15,1)&&bool(f.includeMarked)&&bool(f.includeForged)&&
      int(f.target,1e9,1)&&int(f.from,1e12,1)&&Array.isArray(f.held)&&f.held.length<=G.BAG&&
      !!f.stats&&Object.keys(stats()).every(k=>int(f.stats[k]))&&bool(f.trained)&&bool(f.dragon)&&
      int(f.rounds)&&int(f.credits,f.rounds)&&array(f.slots,4,bool)&&
      array(f.seen,10,bool)&&array(f.learn,10,(n,i)=>int(n,3)&&(!n||f.seen[i]))&&
      f.learn.filter(Boolean).length+f.credits<=f.rounds&&
      int(f.count,59)&&(!f.count?f.limit===0:(f.rounds<3?f.limit===12:[40,60].includes(f.limit))&&f.count<f.limit)&&
      int(f.day,2e6,-1)&&int(f.tickets,3)&&int(f.war,19,-1)&&bool(f.pending)&&int(f.value,1300*f.count)&&
      int(f.level,G.MAX)&&(f.war===-1?!f.pending&&!f.value&&!f.level:
        f.seen[f.war>>1]&&!f.learn[f.war>>1]&&f.day>=0&&f.tickets<3&&
        (!x||x.artOwned?.[forms[f.war].id]===true)&&(f.pending?f.count>0&&!f.value:f.value>=5*f.count))&&
      (f.last===null||bool(f.last?.win)&&list.some(r=>f.last.name===r.name)&&int(f.last.turns,30,1)&&
        int(f.last.stones,117000)&&Array.isArray(f.last.log)&&f.last.log.length<=5&&f.last.log.every(x=>typeof x==='string'&&x.length<=180));
  }
  const target=s=>G.X.nextEssence(s.paths);
  function stamp(s){
    const f=s.paths.furnace;
    return [s.created,s.name,f.mode,f.mask,f.includeMarked,f.includeForged,f.target,f.from].join('/');
  }
  function opponent(s,code){
    if(!int(code,19))return null;
    const f=s.paths.furnace,lv=f.war===code?f.level:s.lv,r=G.realm(lv);
    const source=list[code>>1],z=source.z,w=G.zones[z].mobs.length-1;
    const move=G.moveFor({z,w}),tactic=G.tactics[z],scale=1.099**lv;
    // The enemy is a furnace phantom, not a live raid. Borrow the matching
    // dungeon move set; the fight itself uses the complete solo combat engine.
    return {z,w,id:G.zones[z].boss,name:source.name+'·炉影',
      hp:Math.round((780+160*r+35*r*r)*scale),
      atk:Math.round((58+7*r+2*r*r)*scale),def:Math.round((6+2*r)*scale),
      skill:move[0]+' · '+tactic[0],desc:'第 2 回合起每 4 回合'+move[1]+'，每 4 回合'+tactic[1]};
  }
  function quote(s,code,war=false){
    if(!int(code,19))return {reason:'没有这道夺法'};
    const x=s.paths,f=x.furnace,i=code>>1,source=list[i],choice=forms[code];
    const cost=f.learn[i]?0:source.cost,wisdom=cost?24:0;
    const reason=!f.seen[i]?'请先见识'+source.name+'的招式':
      known(s,choice.id,choice.form)?'已学会这道夺法':
      f.war>=0&&(f.war>>1)===i?'已为此招接下战帖':
      war&&f.war>=0?'已有待结算的战帖':
      war&&!cost?'补习另一式请用普通炉':
      cost&&!x.artOwned[choice.id]?'请先领取'+G.X.treasures[choice.id][0]:
      war&&!tickets(s)?'战帖已用完':
      !war&&!f.credits?'请先完成一炉普通回收':
      x.essence<cost||x.wisdom<wisdom?'器韵或心得不足':'';
    return {code,source,choice,cost,wisdom,war,reason,
      stamp:[stamp(s),code,war,cost,f.rounds,f.learn[i],f.war,war?s.lv:0,war?+!!f.count:0].join('/')};
  }
  function study(s,request,war){
    const x=s.paths,f=x.furnace,q=quote(s,request?.code,war);
    if(q.reason)return q.reason;
    if(request?.reason||q.stamp!==request?.stamp||request?.cost!==q.cost||request?.wisdom!==q.wisdom)
      return '研究条件已改变，请重新确认';
    x.essence-=q.cost;x.wisdom-=q.wisdom;
    if(war){
      f.tickets=tickets(s)-1;f.day=Math.max(f.day,G.Bonds.today(s.clock));
      f.war=q.code;f.pending=f.count>0;f.level=s.lv;
      return '战帖已接 · 下一整炉迎战'+q.source.name+'炉影';
    }
    f.credits--;f.learn[q.code>>1]|=1<<(q.code%2);
    return '夺法成功 · '+q.choice.name;
  }
  function resolve(s){
    const f=s.paths.furnace,i=f.war>>1;
    const enemy=opponent(s,f.war),seed=(s.created^Math.imul(f.rounds,0x9e3779b1))>>>0;
    const {win,turns,log}=G.WildCombat.duel({wins:0,seed},enemy,s);
    const stones=Math.floor(f.value*(win?1.5:.75)),name=list[i].name;
    f.last={name,win,turns,stones,log:log.slice(-5).map(line=>line.slice(0,180))};
    f.learn[i]=win?3:1<<(f.war%2);
    const text=win?'胜，双式齐得':'败，保留'+forms[f.war].name;
    G.log(s,'战帖 · '+name+' '+text+'，收炉得 '+stones+' 灵石。',win?'gold':'jade');
    f.value=0;f.level=0;f.war=-1;
    return stones;
  }
  // A sale has exactly one payout owner. Ordinary equipment settles now.
  // A reserved furnace withholds the whole base value until its last item.
  function sell(s,g,auto=false){
    const x=s.paths,f=x.furnace,value=G.sellPrice(g);
    if(auto){f.stats.sold++;f.stats.stones+=value}
    if(!x.artOwned.some(Boolean))return value;
    if(!f.count)f.limit=size(s);
    f.slots[g.slot]=true;
    const reserved=f.war>=0&&!f.pending;
    if(reserved)f.value+=value;
    if(++f.count===f.limit){
      f.rounds++;f.count=0;f.limit=0;
      if(reserved)return resolve(s);
      f.pending=false;f.credits++;
    }
    return reserved?0:value;
  }
  function feed(s,g,auto){
    const amount=G.X.foodValue(g),x=s.paths;
    x.essence+=amount;
    if(auto){x.furnace.stats.fed++;x.furnace.stats.essence+=amount}
  }
  const safe=g=>g.q<4&&!g.locked&&!g.firstClear&&
    !g.pins?.length&&!g.preserve&&g.attune===undefined;
  const spares=s=>G.recycleList(s,s.paths.furnace.mode?s.paths.furnace:undefined);
  const matches=(f,g)=>safe(g)&&!!(f.mask&(1<<g.q));
  const filling=(x,essence)=>x.furnace.mode===2&&x.artOwned.some(Boolean)&&essence<x.furnace.target;
  function hold(s,g){
    const held=s.paths.furnace.held;
    held.push(g);
    if(held.length===1||held.length===G.BAG-20)
      G.log(s,'行囊已满，受保护装备已暂存 '+held.length+' 件。暂存满 '+G.BAG+' 件将暂停秘境。','gold');
    if(held.length===G.BAG)
      G.log(s,'暂存已满，秘境暂停。请腾出行囊空间，取回暂存装备后再出发。','gold');
    return null;
  }
  // Include the incoming drop in single-slot and complete-set advice. An
  // ordinary overflow sale can never bypass an enabled quality filter or
  // consume an existing item from before the most recent explicit opt-in.
  function drop(s,g){
    const x=s.paths,f=x.furnace,full=s.bag.length>=G.BAG;
    // While enabled only this freshly rolled item may be processed.
    // In particular, never cannibalize an older, crafted or unequipped item
    // to make space for a non-matching new drop.
    const eligible=f.mode&&g.id>=f.from&&matches(f,g);
    if(!eligible){
      if(!full){s.bag.push(g);return null}
      if(f.mode)return hold(s,g);
    }
    const view={...s,bag:s.bag.concat(g)};
    const spare=spares(view).filter(safe);
    let item=spare.includes(g)?g:null;
    if(!full&&!item){s.bag.push(g);return null}
    if(!f.mode){
      // Retain the ordinary overflow sale when automation is off.
      // Protect the previous recommended set as well as the new one.
      let score=item?G.score(s,item):Infinity,old;
      for(const candidate of spare){
        if(candidate===g)continue;
        const value=G.score(s,candidate);
        if(value>=score)continue;
        if(!old)old=new Set(G.recycleList(s));
        if(old.has(candidate)){item=candidate;score=value}
      }
      if(item&&item!==g)s.bag[s.bag.indexOf(item)]=g;
    }
    if(!item)return hold(s,g);
    if(filling(x,x.essence)){
      feed(s,item,true);
      return {fed:true,stones:0,essence:G.X.foodValue(item)};
    }
    return {fed:false,stones:sell(s,item,true)};
  }
  function preview(s){
    const x=s.paths,f=x.furnace;
    const p={...stats(),ids:[],soldIds:[],fedIds:[],markedIds:[],forged:[],stamp:stamp(s)};
    for(const g of spares(s)){
      if(!matches(f,g))continue;
      p.ids.push(g.id);
      if(g.mark)p.markedIds.push(g.id);
      // Recheck the exact enhancement investment at confirmation, even if
      // the price and ID did not change while the preview was open.
      if(g.forge||g.forgeFails)p.forged.push([g.id,g.forge,g.forgeFails||0]);
      if(filling(x,x.essence+p.essence)){
        p.fedIds.push(g.id);p.fed++;p.essence+=G.X.foodValue(g);
      }else{
        p.soldIds.push(g.id);p.sold++;p.stones+=G.sellPrice(g);
      }
    }
    p.stamp+='/'+[f.rounds,f.count,f.war,f.value].join('/');
    return p;
  }
  function apply(s,arg){
    const p=preview(s);
    if(!p.ids.length)return '暂无符合条件的闲置装备';
    if(!arg||Object.keys(p).some(k=>JSON.stringify(arg[k])!==JSON.stringify(p[k])))
      return '回收清单已变化，请重新预览';
    const remove=new Set(p.ids),eaten=new Set(p.fedIds);
    let income=0;
    s.bag=s.bag.filter(g=>{
      if(!remove.has(g.id))return true;
      if(eaten.has(g.id))feed(s,g,false);else income+=sell(s,g);
      return false;
    });
    s.stones+=income;
    return '已处理 '+p.ids.length+' 件 · 灵石 +'+income+' · 器韵 +'+p.essence;
  }
  function act(s,key,arg){
    const x=s.paths,f=x.furnace;
    switch(key){
      case 'config':{
        if(!arg||arg.stamp!==stamp(s))return '回收规则已变化，请重新确认';
        const {mode,mask,target,includeMarked=f.includeMarked,includeForged=f.includeForged}=arg;
        if(!bool(includeMarked)||!bool(includeForged))return '请重新选择灵纹和强化装备的回收规则';
        if(!int(mode,2)||!int(mask,15,1)||!int(target,1e9,1))return '请选择品质并填写有效的库存目标';
        if(mode===2&&!x.artOwned.some(Boolean))return '领取第一件法宝后可补足器韵';
        if(f.mode===mode&&f.mask===mask&&f.target===target&&
          f.includeMarked===includeMarked&&f.includeForged===includeForged)return '回收规则未改变';
        Object.assign(f,{mode,mask,target,includeMarked,includeForged,from:s.uid});
        if(mode)f.stats=stats();
        return mode?'后续新增掉落将按规则处理':'自动回收已暂停';
      }
      case 'apply':return apply(s,arg);
      case 'study':return study(s,arg,false);
      case 'war':return study(s,arg,true);
      case 'teach':
        if(f.trained)return '已完成教学炉';
        if(!x.artOwned.some(Boolean))return '请先领取一件法宝';
        f.trained=true;
        return '教学炉已完成 · 演示材料不计入普通回收';
      case 'take':{
        const n=Math.min(f.held.length,G.BAG-s.bag.length);
        if(n<=0)return f.held.length?'请先腾出行囊位置':'没有暂存装备';
        s.bag.push(...f.held.splice(0,n));
        return '已取回 '+n+' 件暂存装备';
      }
      default:return '回收操作无效';
    }
  }
  return {init,migrate,challenge,see,valid,known,knownX,list,size,tickets,target,stamp,opponent,quote,act,preview,sell,drop};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunFurnace=create;
})(globalThis);
