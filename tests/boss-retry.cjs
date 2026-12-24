'use strict';
// A second, in-game daily attempt for a two-person party, after a first box without a kill.
// Backups are assigned in advance; no rollbacks and no repeated box rewards.
const assert=require('node:assert/strict');
const {G}=require('./progression.cjs'),B=G.Bonds;
const {build,run}=require('./star-sim.cjs'),{choose}=require('./star-vault.cjs');
const {arrange}=require('./boss-lineups.cjs');
const backups=[[0,1],[7,4],[4,5],[6,8],[1,0],[2,5],[3,8]];
function simulate(n=120,offset=0){
 const stats={n,offset,roles:8*n,firstWins:0,retries:0,saved:0,ready:0,boxes:0,weekly:0,extraStones:0,
   reserves:backups.map(pair=>pair.map(i=>B.roster[i].name)),detail:backups.map(()=>({retries:0,saved:0}))};
 for(let realm=1;realm<=8;realm++)for(let seed=offset+1;seed<=offset+n;seed++){
  let s=choose(build(realm,2,2,seed),seed,12,2);
  const [usual]=s.bonds.party;
  for(let day=20003;day<20017;day++){
   const a=run(s,day,true),i=a.target;
   stats.firstWins+=+(a.status===1);
   stats.boxes+=+a.huntPrize.box;stats.weekly+=+a.huntPrize.weekly;
   if(a.status!==2||!a.huntPrize.box)continue;
   const other=backups[i].find(k=>k!==usual);
   assert.ok(a.huntPrize.box);
   const h=B.huntInfo(s);
   s=arrange(s,[other],2);
   const b=run(s,day,true),after=B.huntInfo(s);
   assert.equal(b.target,i);assert.equal(h.days,after.days);assert.equal(h.weekDays,after.weekDays);
   assert.ok(!b.huntPrize.box&&!b.huntPrize.weekly);
   const gain=B.huntLoot(after.realm,after.best,0),prev=B.huntLoot(h.realm,h.best,0);
   for(const key of ['medals','shards','iron','stones'])assert.equal(b.huntPrize[key],gain[key]-prev[key]);
   stats.extraStones+=b.huntPrize.stones;
   stats.retries++;stats.detail[i].retries++;
   if(b.status===1){stats.saved++;stats.detail[i].saved++}
   s=arrange(s,[usual],2);
  }
  stats.ready+=+G.starReady(s);
 }
 return stats;
}
if(require.main===module)console.log(JSON.stringify(simulate(...process.argv.slice(2).map(Number))));
