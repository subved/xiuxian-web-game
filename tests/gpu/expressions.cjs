'use strict';
// Validate the shipped WebPs after decoding, including alpha and unused space.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const path=require('node:path');
const root=path.resolve(__dirname,'../../dist');
const B=require(path.join(root,'world.js')).Bonds;

async function check(){
  const g=createCanvas(540,540).getContext('2d');
  const unique=new Set();
  for(const {id,name} of B.roster){
    const atlas=await loadImage(path.join(root,'art/bonds/p'+id+'.webp'));
    assert.deepEqual([atlas.width,atlas.height],[540,540],name);
    g.clearRect(0,0,540,540);
    g.drawImage(atlas,0,0);
    const body=g.getImageData(0,0,360,540).data;
    const transparent=body.reduce((n,a,i)=>n+Number(i%4===3&&!a),0);
    assert.ok(transparent>20000&&transparent<145000,name+' must be an isolated portrait');
    for(let k=0;k<3;k++){
      const data=g.getImageData(360,k*180,180,180).data;
      let eyes=0,lips=0;
      for(let y=0;y<180;y++)for(let x=0;x<180;x++){
        const a=data[(y*180+x)*4+3];
        if(!a)continue;
        const inEyes=y>=10&&y<85&&x>7&&x<173;
        const inLips=y>=97&&y<176&&x>40&&x<140;
        assert.ok(inEyes||inLips,name+' unexpected pixels at '+x+','+y);
        if(a>150){if(inEyes)eyes++;else lips++}
      }
      assert.ok(eyes>2300&&lips>950,name+' missing expression '+(k+1));
      unique.add(createHash('sha256').update(data).digest('hex'));
    }
  }
  assert.equal(unique.size,B.roster.length*(B.moods.length-1));
  console.log(B.roster.length+' transparent portraits, '+unique.size+' distinct localized expression layers');
}
check().catch(e=>{console.error(e);process.exitCode=1});
