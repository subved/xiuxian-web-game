'use strict';
// node tests/star-relic-balance.cjs . 120 [--json]
// Two complete Beijing weeks per seed, across the same four-divine-piece
// characters and party plans as star-sim.cjs. No player saves are loaded.
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(process.argv[2]||'.');
const {G,rng}=require(root+'/tests/progression.cjs'),B=G.Bonds;
const {build,run}=require(root+'/tests/star-sim.cjs');
const seeds=Number(process.argv[3]||120);
assert.ok(Number.isSafeInteger(seeds)&&seeds>0);
const monday=20003,profiles=['基础','混搭','高配'];
const skills={0:'无戒指神通',1:'两仪',3:'南明',4:'回溯',5:'星轨'};
const pct=x=>Math.round(x*10000)/100;
function prepare(tier,size,seed){
  const s=build(8,size,tier,seed);
  assert.ok(s.equip.every(g=>G.divine(g)&&g.mods.length===5));
  // All reference characters have the same previous bounty history. Actual
  // star rings can therefore be obtained from the live claiming function.
  s.clock=(monday-1)*B.day;B.tick(s,0);assert.ok(B.pickHunt(s,0));
  Object.assign(s.bonds.hunts,{days:14,wins:127,times:Array(7).fill(10),peaks:Array(7).fill(1e8)});
  return s;
}
function obtain(s,type,seed){
  const original=s.equip[3];
  if(G.partyArts(s).divinity.types[3]===type)return;
  // Roll a fresh ring once. Prices, stat floors, rolls, forge failures and
  // pity come from the game. Only a test wallet and recipe inputs are funded.
  const x=s.paths,loot=rng(1791+seed*563+type*71),upgrade=rng(951+seed*73);
  s.stones=1e7;x.iron=1e6;x.runes=100;
  if(type===1)G.keep(s,G.makeRelic(s,G.zones.findLastIndex(z=>z.lv<=s.lv),3,loot));
  else if(type===5)assert.match(G.claimStarRelic(s,loot),/已入神藏/);
  else{
    const id=G.X.bossGear.findIndex(g=>g.slot===3&&g.type===type);
    const {need,cores,zone}=G.X.bossGear[id];
    s.bonds.ores[id]=need;x.cores[zone]=cores;
    assert.match(G.X.act(s,'huntForge',id,loot),/^铸成/);
    assert.equal(s.bonds.ores[id]+x.cores[zone],0);
  }
  const ring=s.vault.at(-1);
  assert.equal(G.equip(s,ring.id),'');
  while(ring.forge<original.forge)assert.match(G.forgeItem(s,ring.id,upgrade),/^$|^强化失败/);
  if(original.mark){
    x.depths[ring.zone]=Math.max(x.depths[ring.zone],original.mark);
    for(let i=0;i<original.mark;i++)assert.match(G.X.gearAction(s,ring,'inscribe'),/^已铭刻/);
  }
  if(original.attune!=null)assert.match(G.X.gearAction(s,ring,'attune',original.attune),/^已淬炼/);
  s.stones=0;x.iron=0;x.runes=0;
  assert.equal(G.partyArts(s).divinity.types[3],type);
  assert.equal(ring.mods.length,5);
}
function trial(s,type,actual,row,size){
  // Only the control arm switches the combat skill on a disposable battle
  // snapshot. No gear object or snapshot stat is normalized in either arm.
  function select(m){
    if(!actual)m.magic.divinity.types[3]=type;
    assert.equal(m.magic.divinity.types[3],type);
  }
  if(size===2){
    const book=G.partyArts(s),p=book.stats;
    select({magic:book});
    row.atk+=p.atk;
    // Hold missing HP fixed to compare the potential healing on injured turns.
    for(let turn=1;turn<=20;turn++){
      const u={hp:Math.round(p.hp*.65),max:p.hp,atk:p.atk};
      const hit=G.raidCast(book,u,1e10,1e10,false,{turn});
      if(turn<=2)row.short+=hit.damage;
      row.long+=hit.damage;row.heal+=hit.heal/u.max;
    }
  }
  assert.ok(B.begin(G,s,0,6,0,true));
  const world=s.bonds.raid;select(world);
  while(B.turn(G,s)){}
  assert.ok(world.status);row.world[size]+=+(world.status===1);
  s.bonds.raid=null;
  for(let day=monday;day<monday+14;day++){
    const m=run(s,day,true,select);
    row.win[size]+=+(m.status===1);
    row.box[size]+=+(m.hp*2<=m.max);
    row.damage+=m.teamDamage/m.max;
    row.turns[size]+=m.turn;
    row.life[size]+=m.team[0].hp/m.team[0].max;
  }
}
function compare(){
  const records=[];
  for(const [tier,profile] of profiles.entries()){
    const rows=[];
    for(const actual of [false,true])for(const type of [0,1,3,4,5]){
      if(actual&&!type)continue;
      rows.push({actual,type,atk:0,short:0,long:0,heal:0,win:{2:0,5:0},world:{2:0,5:0},
        box:{2:0,5:0},damage:0,turns:{2:0,5:0},life:{2:0,5:0}});
    }
    for(const size of [2,5])for(let seed=1;seed<=seeds;seed++){
      const base=prepare(tier,size,seed);
      for(const row of rows){
        const s=structuredClone(base);
        if(row.actual)obtain(s,row.type,seed);
        trial(s,row.type,row.actual,row,size);
      }
    }
    for(const r of rows){
      const ref=rows.find(v=>v.actual===r.actual);
      records.push({
        其余三件:profile,对照:r.actual?'实装':'同面板',戒指:skills[r.type],平均攻击:Math.round(r.atk/seeds),
        前两击变化:pct(r.short/ref.short-1),二十击变化:pct(r.long/ref.long-1),治疗变化:pct((r.heal-ref.heal)/seeds),
        双人胜率:pct(r.win[2]/(14*seeds)),五人胜率:pct(r.win[5]/(14*seeds)),
        双人半血:pct(r.box[2]/(14*seeds)),五人半血:pct(r.box[5]/(14*seeds)),
        双人均轮:+(r.turns[2]/(14*seeds)).toFixed(2),五人均轮:+(r.turns[5]/(14*seeds)).toFixed(2),
        双人余血:pct(r.life[2]/(14*seeds)),五人余血:pct(r.life[5]/(14*seeds)),本体伤害:pct(r.damage/(28*seeds)),
        天龙双人:pct(r.world[2]/seeds),天龙五人:pct(r.world[5]/seeds)
      });
    }
  }
  return {seeds,hunts:records.length*seeds*28,world:records.length*seeds*2,records};
}
const out=compare();
if(process.argv.includes('--json'))console.log(JSON.stringify(out));
else{
  console.log('全身神装 · 渡劫 · 七宿 '+out.hunts+' 场，混沌天龙 '+out.world+' 场。');
  console.log('同面板变化相对关闭戒指神通，实装变化相对本地乾坤戒。治疗按最大气血计，每档每戒每队七宿 '+seeds*14+' 场。');
  console.table(out.records);
}
