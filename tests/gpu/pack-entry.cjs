'use strict';
// Run with the GPU test dependencies installed after changing a route or
// an idle atlas. Reuse the game's own crop rules for the two heroes and foes.
const fs=require('node:fs/promises'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const G=require('../../world.js'),art=require('../../landscape.js').YunScenery;
const dir=path.resolve(__dirname,'../../art');
async function pack(){
  const side=96,cols=5;
  for(const name of ['sword-jade','sword-peach',...Array.from({length:Math.ceil(G.beasts.length/4)},(_,n)=>'legends'+n)]){
    art.install(name,await loadImage(path.join(dir,name+'.webp')));
  }
  for(const zone of G.zones){
    const ids=art.entryRoster(G,zone.i);
    const canvas=createCanvas(side*cols,side*Math.ceil((2+ids.length)/cols));
    const ctx=canvas.getContext('2d');
    for(let i=0;i<ids.length+2;i++){
      ctx.save();ctx.translate(i%cols*side,Math.floor(i/cols)*side);
      if(i<2)art.paintHero(ctx,side,!!i,0);
      else if(!art.paintMonster(ctx,side,ids[i-2],0))throw Error('Missing idle pose '+ids[i-2]);
      ctx.restore();
    }
    await fs.writeFile(path.join(dir,'entry-'+zone.i+'.webp'),canvas.toBuffer('image/webp',70));
  }
}
pack().catch(error=>{console.error(error);process.exitCode=1});
