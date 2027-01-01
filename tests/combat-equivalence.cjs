'use strict';
// Reproduce with node tests/combat-equivalence.cjs /path/to/a/checkout
const {createHash}=require('node:crypto'),path=require('node:path');
const assert=require('node:assert/strict');
// This baseline predates multi-partner saves. These characters never marry.
// Project only the empty household into the V17 field order so the historical
// checksum still covers the complete fight, rewards, progression and lineups.
function legacySnapshot(s){
  const b=s.bonds;
  if(!b||b.version===1)return s;
  assert.equal(b.version,2);
  assert.equal(b.partner,-1);
  assert.deepEqual(b.partners,[]);
  const old={};
  for(const [key,value] of Object.entries(b)){
    // This fixture opens one official fight. The historical day alone encodes that attempt.
    if(key==='worldUsed'){assert.ok(b.worldDay>=0);assert.equal(value,1);continue}
    // The guide now also records the completion of that same fight.
    if(key==='worldLesson'){assert.equal(value,true);assert.equal(b.raid.kind,0);assert.ok(b.raid.status);continue}
    // Pre-75 encounters pay the historical rewards and only backfill the
    // new first-clear ore. Validate that delta before hashing the old fields.
    if(key==='ores'){
      assert.deepEqual(value,[0,...Array.from({length:7},(_,i)=>b.victories&(1<<i)?8:0)]);
      continue;
    }
    if(key==='memories')continue; // Post-battle letters are stored separately from loot.
    if(key==='partners')Object.assign(old,{wedding:0,dual:false,home:0,pledge:0});
    else old[key]=key==='version'?1:value;
    if(key==='gear')old.decor=0;
    if(key==='visited')old.petals=0;
  }
  return {...s,bonds:old};
}
// V20.65 saved the original 160% base critical damage and had no
// version markers. Rebuild only the fixture input, never the replay output.
function originalFighter(f){
  if([117,121,128].includes(f?.balance)){
    assert.equal(f.kit.balance,f.balance);
    delete f.balance;delete f.kit.balance;
    f.stats.critDmg+=10;
  }
  return f;
}
// Auto-repeat equips a new fighter at every restart. Keep all 180 seconds
// on the historical rules, including runs started inside G.advance().
function originalRun(run){
  let fighter=originalFighter(run.fighter);
  Object.defineProperty(run,'fighter',{
    get(){return fighter},
    set(next){fighter=originalFighter(next)}
  });
}
function compare(folder,legacy=false){
  const G=require(path.resolve(folder,'world.js')),B=G.Bonds,hash=createHash('sha256');
  // The replay starts on the old cultivation schedule. Override this test
  // dependency only for the duration of the replay, never its resulting XP.
  const currentRate=G.Road?.baseRate;
  if(G.Road?.baseMinute)G.Road.baseRate=lv=>(2+lv*.22)*(1+Math.floor(lv/9)*.42)*.25*(1+.035*Math.max(0,Math.min(10,lv-8)));
  try{return replay(G,B,hash,legacy)}finally{if(G.Road?.baseMinute)G.Road.baseRate=currentRate}
}
function replay(G,B,hash,legacy){
  let duels=0,rounds=0;
  // Replay the original forest scene and omit only newer UI preferences
  // and route summaries. The victory text and the full fight stay hashed.
  const absorb=x=>{
    const {tracks,romanceTarget,sameSexRomance,recycleRules,questVersion,wild,...original}=x;
    // No equipment is enhanced in this trace. Only normalize the schema tag
    // after proving that the complete inventory is still unenhanced.
    if(original.forgeVersion===2||original.forgeVersion===3){
      assert.ok([...original.equip,...original.bag,...original.vault].every(g=>!g||g.forge===0));
      original.forgeVersion=1;
    }
    // The three-minute trace only starts an encounter clock. Assert that
    // no encounter or bonus has fired before comparing the historical state.
    if(original.duo){
      assert.deepEqual(Object.keys(original.duo),['travel']);
      const t=original.duo.travel;
      assert.equal(t.seq,0);assert.equal(t.credit,0);assert.equal(t.paid,0);
      assert.deepEqual(t.events,[]);assert.deepEqual(t.stories,[]);
      assert.ok(t.left[0]>=12*60000);
      delete original.duo;
    }
    // The replay never opens the bag. Check both protections before
    // comparing the save with versions that predate manual filters.
    if(recycleRules!==undefined)assert.deepEqual(recycleRules,{includeMarked:false,includeForged:false});
    // This historical fixture runs for three minutes, before the first
    // apprenticeship. Validate its new clock and remove only its tutorial line.
    if(wild){
      assert.deepEqual(wild,{time:180000,dry:0,seen:0,active:null,book:[],visits:0});
      const hint='竹根下，一只灰竹鼠捡了半截枯枝，悄悄学你比划。';
      original.logs=x.logs.filter(line=>line.text!==hint);
    }
    // No quest is claimed during the historical replay. Keep the cursor in the hash.
    if(questVersion!==undefined){assert.equal(questVersion,2);assert.equal(original.quest,0)}
    // The solo first-clear can introduce friends before a raid. No world
    // reward belongs in this snapshot yet.
    if(original.bonds?.ores){
      const {ores,...bonds}=original.bonds;
      assert.deepEqual(ores,Array(8).fill(0));original.bonds=bonds;
    }
    if(original.paths){
      assert.equal(original.paths.omen,-1);
      const {omen,...paths}=original.paths;
      // This replay only visits normal Qingzhulin. V20.65 serialized two
      // zero balances which V20.189 removed. Project them on copies only.
      if(!Object.hasOwn(paths,'runes')){
        assert.ok(paths.depths.every(n=>n===0));
        paths.runes=0;
        for(const key of ['run','result']){
          const encounter=original[key];
          if(!encounter?.reward)continue;
          assert.equal(encounter.tier,0);
          assert.ok(!Object.hasOwn(encounter.reward,'runes'));
          original[key]={...encounter,reward:{...encounter.reward,runes:0}};
        }
      }
      original.paths=paths;
    }
    const p=original.paths;
    // No elixirs are used in this replay. Require all new slots to be empty
    // before comparing the legacy inventory and the rest of the original save.
    if(p?.medicine?.length===15){
      assert.deepEqual(p.medicine.slice(9),[0,0,0,0,0,0]);
      assert.deepEqual(p.effects.slice(3),[0,0]);
      original.paths={...p,medicine:p.medicine.slice(0,9),effects:p.effects.slice(0,3)};
    }
    // Also run this fixture against V20.83. Only the two retired stocks
    // are excluded so the original rolls, drops and combat remain comparable.
    if(p?.seals){
      const {seals,gems,...live}=original.paths;
      assert.deepEqual(seals,[p.cores[0],0,0,0,0,0,0,0,0]);
      assert.equal(gems.length,3);
      original.paths=live;
    }
    // These heroes never own a treasure and never enable recycling. Remove
    // only the new inactive slots, first-clear protection and discovery notices.
    if(original.paths?.relicBook){
      const {relicBook,furnace,...paths}=original.paths;
      assert.ok(!furnace.mode&&!furnace.rounds&&!furnace.held.length);
      for(const k of ['artOwned','spirits','deeds']){
        assert.ok(!paths[k].some(Boolean));
        paths[k]=paths[k].slice(0,5);
      }
      original.paths=paths;
      original.logs=original.logs.filter(l=>!/^记下「.+」的招式，已收入回收炉。$/.test(l.text));
    }
    hash.update(JSON.stringify(original,(k,v)=>k==='firstClear'&&v===true?undefined:v));
  };
  for(let i=0;i<70;i++){
    let seed=i+21;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
    const s=G.fresh(1700000000000,rng);G.chooseRole(s,'female','行舟');
    if('romanceTarget' in s)s.romanceTarget='any';
    else if('sameSexRomance' in s)s.sameSexRomance=true;
    s.lv=18+9*(i%7);s.stones=5000000;G.join(s,i%5);
    for(const a of G.schoolArts[i%5])G.learn(s,a.id);
    G.start(s,0);originalRun(s.run);G.setSpeed(s,i%2?1:3);
    // Before V20.113 a pending choice suppressed the first-clear event roll.
    // Recreate that condition only on historical builds so the same seed
    // still exercises identical combat and loot on both sides of the replay.
    if(G.X.omens)s.paths.omen=0;
    G.advance(s,s.clock+180000,rng,{offline:i%3===0});
    assert.equal(s.paths.omen,G.X.omens?0:-1);
    if(G.X.omens)s.paths.omen=-1;
    absorb(s);
    for(const mode of [0,1,2,3]){
      let a=structuredClone(s);
      for(let k=0;k<=i%4;k++){
        const j=(i*7+k)%20;
        // Recreate the historical team without changing the V17 route ledger.
        const original=a.lv,scene=B.meetingFor?.(j),wins=scene&&a.clears[scene.zone];
        if(scene)a.clears[scene.zone]=1;
        a.lv=80;B.meet(a,j);a.lv=original;
        if(scene)a.clears[scene.zone]=wins;
        Object.assign(a.bonds.people[j],{lv:a.lv,points:275,chapter:3,skill:(k+i)%10+1});
        B.join(a,j);B.plan(a,j,(k+i)%7);
      }
      for(let k=0;k<B.links.length;k++)B.joint(a,k);
      if(B.huntInfo&&(mode===1||mode===2))require('./legacy-party.cjs')(G,a,mode);
      else assert.ok(B.begin(G,a,mode,mode===0?i%7:mode===3?a.bonds.party[0]:7));
      // Recreate the original allies as they were frozen at join time.
      if([121,128].includes(a.bonds.raid.magic?.balance))for(const member of a.bonds.raid.team.slice(1)){
        const p=a.bonds.people[member.id],r=B.roster[member.id],k=1.099**p.lv;
        const scale=.85+r.apt/500+p.points/4000+p.gear*.035+p.skill*.045;
        member.hp=member.max=Math.round((r.role===1?340:210)*k*scale);
        member.atk=Math.round((26+2.5*p.lv)*k*scale);
        member.def=Math.round(7*k*scale);
      }
      originalFighter(a.bonds.raid.magic);
      duels++;
      // V20.65 predates the independent companion cooldowns and boss triggers.
      // Rebuild that starting save before taking the first actual action.
      delete a.bonds.raid.bossState;
      for(const member of a.bonds.raid.team)delete member.arts;
      // Keep the original V20.65 encounter in the historical replay, including
      // its cap and statistics. Current world encounters are tested separately.
      if(mode===0&&[70,74,75].includes(a.bonds.raid.rules)){
        const m=a.bonds.raid;
        delete m.oath;delete m.legend; // V20.65 has no per-boss mechanic counters.
        m.rules=65;m.cap=15;m.hp=m.max=B.v65WorldHP(m.target);m.power=B.v65WorldPower(m.target);
        a=G.restore(JSON.stringify(a));
      }
      if(legacy&&a.bonds.raid.rules===65){
        // Resume an old-format party, including the original cooldown layout,
        // crit baked into the hero's attack, and saved pre-rebalance target.
        const m=a.bonds.raid,{active,sect,factors,cd,stats}=m.magic;
        m.magic={active,sect,factors,cd};m.auto=false;
        m.team[0].atk=Math.round(stats.atk*(1+stats.crit/240));
        m.rules=56;
        if(mode===0){
          m.max=m.hp=B.previousWorldHP(m.target);
          if(i%2){
            m.rules=64;m.power=B.v64WorldPower(m.target);
            Object.assign(m.moves,{style:-1,potency:0});
          }else{
            m.power=B.previousWorldPower(m.target);delete m.moves;
          }
        }
        a=G.restore(JSON.stringify(a));assert.ok(a.bonds.raid.magic.kit);
      }
      while(B.turn(G,a)){rounds++;absorb(a.bonds.raid)}
      absorb(legacySnapshot(a));
    }
  }
  return {duels,rounds,checksum:hash.digest('hex')};
}
if(require.main===module)console.log(compare(process.argv[2]||'.'));
module.exports={compare};
