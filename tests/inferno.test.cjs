'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {local}=require('./inferno-balance.cjs');
const C=global.YunCombat;

function step(b,t,{damage=100,stun=false,id,hit=1}={}){
  const cast={damage,stun,id};
  b.turn=t;
  const x=C.infernoCast(b,1000,cast);
  C.infernoReply(x,b,1000,1000,200,stun);
  const sign=C.infernoAfter(x,b,hit,stun);
  return {...x,damage:cast.damage,sign};
}
const room=z=>({z,enemy:1000,inferno:{}});
function dungeon(z,tier=3,i=7){
  const s=local(z,i);
  s.repeat=true;s.auto=false;s.paths.depths[z]=3;
  assert.equal(G.start(s,z,tier),'');
  return s;
}
function enterBoss(s){
  const b=s.run;b.w=G.zones[b.z].mobs.length-1;
  b.enemy=G.foe(b).hp;
  return b;
}
const read=s=>G.restore(JSON.stringify(s));

test('双狼夹击只在首轮和第三轮发动，压血逐只驱散，定身挡住夹击',()=>{
  const b=room(0);
  assert.equal(step(b,1).boost,90);
  assert.equal(step(b,2).boost,0);
  b.enemy=700;
  assert.equal(step(b,3).boost,45);
  assert.equal(step(b,3,{stun:true}).boost,0);
  assert.equal(step(b,5).boost,0);
  b.enemy=400;
  assert.equal(step(b,3).boost,0);
});
test('入场冰鳞只保留一回合余盾，后续沿用凝冰原盾，破盾消除碎爆',()=>{
  const b=room(1);
  b.turn=1;C.openIce(b,1000);assert.equal(b.ward,300);
  b.inferno.ice=19;delete b.ward;b.turn=2;C.openIce(b,1000);
  assert.equal(b.ward,19);assert.equal(b.inferno.ice,undefined);
  assert.equal(step(b,2).sign.fx,'ready');
  delete b.ward;
  assert.equal(step(b,3).field,100);
  assert.equal(step(b,4).field,0);
  b.ward=0;
  assert.equal(step(b,6).sign.fx,'break');
  assert.equal(step(b,7).field,0);
});
test('打断焚爪阻止点火，已燃地火只烧两次，减伤与护衣生效',()=>{
  const b=room(2);
  step(b,2,{stun:true});assert.equal(step(b,3).field,0);
  step(b,6);
  const fire=step(b,7,{stun:true});
  assert.equal(fire.field,30);
  assert.equal(C.infernoHit(fire,0,.5,1000),15);
  assert.equal(C.infernoHit(fire,8,1,1000,{types:[0,2]}),29);
  assert.equal(step(b,8).field,30);
  assert.equal(step(b,9).field,0);
});
test('半血魂灯只亮一次，限存两次行动、上限一成半，定身退回先前扣伤',()=>{
  const b=room(3);
  assert.equal(step(b,1).damage,100);
  b.turn=2;
  const x=C.infernoCast(b,1000,{damage:100,stun:false});
  b.rage=true; // the current action crosses the phase threshold
  C.infernoReply(x,b,1000,1000,200,false);
  assert.equal(x.inferno.fx,'ready');
  assert.equal(step(b,3).damage,60);
  assert.equal(step(b,4,{stun:true}).damage,140);
  assert.equal(step(b,5).damage,100);
  assert.deepEqual(b.inferno,{lamp:0});
  b.inferno={};
  assert.equal(step(b,3,{damage:350}).damage,210);
  assert.equal(step(b,4,{damage:350}).damage,340);
  assert.equal(step(b,5).damage,100);
});
test('虎爪须造成气血伤害，啸月才加力，打断后不继承',()=>{
  const b=room(4);
  step(b,1,{hit:0});assert.equal(step(b,2).boost,0);
  step(b,5);assert.equal(step(b,6).boost,15);
  step(b,9);assert.equal(step(b,10,{stun:true}).boost,0);
  assert.equal(b.inferno.wind,undefined);
});
test('踏云逐电按真实出手计数，定身后保留两枚蹄印',()=>{
  const b=room(5);
  assert.deepEqual([1,2,3,4,5,6,7].map(t=>step(b,t,{stun:t===3}).boost),[0,0,0,25,0,0,25]);
});
test('负碑镇泽只看护体后第一回合的余盾，破盾和疲劳都有效',()=>{
  const b=room(6);b.ward=2;
  assert.equal(step(b,5).boost,30);
  assert.equal(step(b,9,{stun:true}).boost,0);
  assert.equal(step(b,21).boost,15);
  assert.equal(step(b,33).boost,0);
  b.ward=0;assert.equal(step(b,13).sign.fx,'break');
  delete b.ward;assert.equal(step(b,17).boost,0);
});
test('星潮最多三层，打断鲸吞只削弱本次潮汐',()=>{
  const b=room(7);
  function wave(t,stun){step(b,t-1,{stun});return step(b,t).field}
  assert.deepEqual([wave(3,true),wave(7),wave(11,true),wave(15),wave(19)],[0,80,80,120,120]);
});
test('双影分别由两门功法照破，普攻与重复功法无效，定身可阻止重召',()=>{
  const b=room(8);
  assert.equal(step(b,1).damage,90);
  assert.equal(step(b,2,{id:0}).damage,95);
  assert.equal(step(b,3,{id:0}).field,50);
  step(b,4);assert.equal(step(b,5,{id:3}).damage,95);
  assert.equal(step(b,6,{id:0}).damage,100);
  assert.equal(step(b,7).field,0);
  step(b,8,{stun:true});assert.equal(step(b,9).damage,100);
});
test('雷劫不降本体攻击，跨过多档可存印，抵雷不免普攻，雷击与本体取高',()=>{
  const b=room(9);
  assert.equal(step(b,7).sign.fx,'ready');
  assert.equal(step(b,8).field,0);
  b.enemy=490;b.rage=true;
  const a=step(b,8);
  assert.equal(b.inferno.shelter,1);
  assert.equal(C.infernoHit(a,450,1,1000),450);
  assert.equal(step(b,9).field,0);
  const x=step(b,10);
  assert.equal(C.infernoHit(x,900,1,1000),900);
  assert.equal(C.infernoHit(x,250,1,1000),650);
  assert.equal(C.infernoHit(x,0,.6,1000),390);
  b.enemy=250;
  assert.equal(step(b,11).field,0);
  assert.equal(step(b,12,{stun:true}).field,650);
  assert.equal(step(b,13).field,0);
  assert.equal(b.inferno.broken,3);
});
test('普通至噩梦不携带炼狱状态，小怪不触发绝技，旧战斗在下次连战时切换',()=>{
  for(let z=0;z<10;z++){
    for(let tier=0;tier<3;tier++){
      const s=dungeon(z,tier),b=enterBoss(s);
      assert.equal(b.inferno,undefined);
      assert.equal(G.beat(s,rng(31),null).inferno,undefined);
    }
    const s=dungeon(z);
    assert.equal(G.beat(s,rng(32),null).inferno,undefined);
    assert.deepEqual(s.run.inferno,{});
  }
  const s=dungeon(1);
  delete s.run.inferno;
  const old=read(s),b=old.run;
  const loot=rng(66);
  for(let i=0;i<1000&&!G.pendingResult(b);i++)assert.equal(G.beat(old,loot,null)?.inferno,undefined);
  assert.ok(G.pendingResult(b));assert.equal(b.inferno,undefined);
  while(b.between)G.beat(old,loot,null);
  assert.deepEqual(b.inferno,{});assert.equal(b.w,0);
});
test('机制读档拒绝伪造的层数、跨首领字段、无来源的抵雷和负余盾',()=>{
  const s=dungeon(1);s.run.inferno.ice=1;
  assert.throws(()=>read(s),/炼狱/);
  for(const [z,a] of [[1,{ice:-1}],[2,{embers:3}],[3,{stored:1e12}],[6,{wind:true}],[8,{art:25}],[9,{shelter:1}]]){
    const p=dungeon(z);enterBoss(p).inferno=a;
    assert.throws(()=>read(p),/炼狱/);
  }
});
test('十张图从入口到首领连续两轮，每个首领回合读档都不改变事件与结算',()=>{
  for(let z=0;z<10;z++){
    // Enter after three more ranks so both runs reach the actual boss.
    const s=local(z,7);s.lv=Math.min(G.MAX,s.lv+3);
    s.repeat=true;s.auto=false;s.paths.depths[z]=3;
    for(const g of s.equip){
      g.forge=z===9?20:z+4;
      g.mark=G.Temper.markAt(g.forge)||undefined;
    }
    assert.equal(G.start(s,z,3),'');
    const b=s.run;
    let rounds=0,sign=false;
    for(let k=0;k<2000&&rounds<2;k++){
      const snapshot=G.isBoss(b)?read(s):null;
      const event=G.beat(s,rng(k+21),null);
      if(snapshot){
        assert.deepEqual(event,G.beat(snapshot,rng(k+21),null));
        assert.deepEqual(b.inferno,snapshot.run.inferno);
        assert.deepEqual(b.reward,snapshot.run.reward);
        assert.equal(b.hp,snapshot.run.hp);assert.equal(b.enemy,snapshot.run.enemy);
      }
      if(event?.inferno){sign=true;assert.equal(event.inferno.z,z)}
      if(G.pendingResult(b)&&b.between===3)rounds++;
    }
    assert.equal(rounds,2);assert.ok(sign,G.zones[z].name);
  }
});
