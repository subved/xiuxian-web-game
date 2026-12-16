'use strict';
// Runtime portraits use only the base image. Keep testing the archived
// layers independently so future artwork can be reviewed without shipping overlays.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const path=require('node:path');
const root=path.resolve(__dirname,'../../dist');
process.env.GAME_DIST=root;
const {G:{Bonds:B},ui,role,key}=require('../game-ui.cjs');

// Left eye, right eye and mouth centres on each 640 × 960 painting.
// Poses and head angles differ. The allowable regions follow the tilt of the eyes.
const faceOrigins=[
    [73,204],[309,64],[248,184],[243,113],[313,233],
    [202,104],[213,169],[107,240],[217,114],[163,132],
    [191,203],[275,176],[236,194],[245,116],[167,201],
    [229,250],[178,77],[270,119],[308,118],[152,129],[160,164]
  ];
const features=[
  [199,325,268,314,250,400],[432,186,506,173,496,255],[356,317,460,282,444,401],[363,214,444,242,383,312],
  [428,357,518,339,484,436],[327,209,396,229,351,283],[335,301,411,268,411,356],[229,364,305,347,302,435],
  [340,221,414,238,377,281],[291,257,355,237,348,313],[299,341,403,296,401,413],[392,299,478,284,449,388],
  [350,328,443,291,431,396],[362,243,447,220,444,312],[290,317,364,316,342,388],[340,368,437,363,394,459],
  [304,200,372,185,361,244],[393,228,467,241,405,305],[433,232,504,235,486,293],[276,255,347,233,336,311],[280,275,371,272,331,354]
];
const digest=data=>createHash('sha256').update(data).digest('hex');
// Decode the exact files referenced by the live gallery and roster, including
// both batches of standalone artwork. The old atlas is still tested below.
function imagePath(node){
  const url=node.style.backgroundImage;
  const asset=url.match(/art\/bonds\/(?:v[\d.]+\/)?[ip]\d+\.webp/);
  assert.ok(asset,url);
  return path.join(root,asset[0]);
}
async function check(){
  const {document,click}=ui({[key]:JSON.stringify(role(1))});
  click('#nav-bonds');
  const g=createCanvas(960,960).getContext('2d');
  const unique=new Set(),paintings=new Set(),icons=new Set();
  const people=await loadImage(path.join(root,'art/bonds/people.webp'));
  assert.deepEqual([people.width,people.height],[680,544]);
  g.drawImage(people,0,0);
  const cell=createCanvas(136,136).getContext('2d');
  for(const {id} of B.roster){
    const thumb=document.querySelector(`.yPerson[data-id="${id}"] .yThumb`);
    const original=digest(g.getImageData(id%5*136,Math.floor(id/5)*136,136,136).data);
    if(!thumb.style.backgroundImage){icons.add(original);continue}
    const icon=await loadImage(imagePath(thumb));
    assert.deepEqual([icon.width,icon.height],[136,136]);
    cell.clearRect(0,0,136,136);cell.drawImage(icon,0,0);
    const active=digest(cell.getImageData(0,0,136,136).data);
    assert.notEqual(active,original);
    icons.add(active);
  }
  assert.equal(icons.size,B.roster.length);
  click('gallery');
  for(const {id,name} of B.roster){
    const atlas=await loadImage(path.join(root,'art/bonds/p'+id+'.webp'));
    assert.deepEqual([atlas.width,atlas.height],[960,960],name);
    g.clearRect(0,0,960,960);
    g.drawImage(atlas,0,0);
    const body=g.getImageData(0,0,640,960).data;
    const face=document.querySelector('.yGallery .yFace');
    if(face.classList.contains('single')){
      const img=await loadImage(imagePath(face));
      assert.deepEqual([img.width,img.height],[1024,1536],name);
      const ctx=createCanvas(640,960).getContext('2d');
      ctx.drawImage(img,0,0,640,960);
      const pixels=ctx.getImageData(0,0,640,960).data;
      const clear=pixels.reduce((n,a,i)=>n+Number(i%4===3&&!a),0);
      assert.ok(clear>640*960*.1&&clear<640*960*.55,name+' needs transparent margins');
      assert.notEqual(digest(pixels),digest(body),name);
      paintings.add(digest(pixels));
    }else paintings.add(digest(body));
    const transparent=body.reduce((n,a,i)=>n+Number(i%4===3&&!a),0);
    assert.ok(transparent>640*960*.1&&transparent<640*960*.75,name+' must be an isolated portrait');
    const [lx,ly,rx,ry,mx,my]=features[id],d=Math.hypot(rx-lx,ry-ly);
    const c=(rx-lx)/d,s=(ry-ly)/d;
    assert.equal(face.getAttribute('aria-label'),name+' · 立绘');
    assert.equal(face.dataset.mood,'0');
    assert.ok(face.style.backgroundImage.includes('p'+id+'.webp'));
    assert.ok(!document.querySelector('[data-a="y-mood"]'));
    const [ox,oy]=faceOrigins[id];
    for(let k=1;k<B.moods.length;k++){
      const data=g.getImageData(640,(k-1)*320,320,320).data;
      let left=0,right=0,lips=0;
      for(let y=0;y<320;y++)for(let x=0;x<320;x++){
        const a=data[(y*320+x)*4+3];
        if(!a)continue;
        const px=x+ox,py=y+oy;
        assert.equal(body[4*(py*640+px)+3],255,name+' changed the portrait silhouette');
        const across=((px-lx)*c+(py-ly)*s)/d,down=((py-ly)*c-(px-lx)*s)/d;
        const inEyes=across>-.6&&across<1.6&&down>-.73&&down<.36;
        const inLips=Math.abs((px-mx)*c+(py-my)*s)<d*.73&&Math.abs((py-my)*c-(px-mx)*s)<d*.50;
        assert.ok(inEyes||inLips,name+' unexpected pixels at '+px+','+py);
        if(a>150){if(inLips)lips++;else if(across<.5)left++;else right++}
      }
      assert.ok(left>850&&right>850&&lips>850,name+' missing expression '+k);
      unique.add(digest(data));
    }
    click('browse',1);
  }
  assert.equal(paintings.size,B.roster.length);
  assert.equal(unique.size,B.roster.length*(B.moods.length-1));
  console.log(paintings.size+' transparent portraits, '+icons.size+' icons, '+unique.size+' archived layers (disabled)');
}
check().catch(e=>{console.error(e);process.exitCode=1});
