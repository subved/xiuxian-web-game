'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const art=require(path.join(root,'landscape.js')).YunScenery;
const {beasts}=require(path.join(root,'world.js'));

// Read the transparent WebP canvas dimensions without requiring the optional
// GPU test packages. tests/gpu/trial.cjs checks the actual decoded pixels.
function sheet(name){
  const data=fs.readFileSync(path.join(root,'art',name+'.webp'));
  assert.equal(data.toString('ascii',0,4),'RIFF',name);
  assert.equal(data.readUInt32LE(4)+8,data.length,name+' 文件长度错误');
  assert.equal(data.toString('ascii',8,12),'WEBP',name);
  const type=data.toString('ascii',12,16);
  let width,height;
  if(type==='VP8L'){
    assert.equal(data[20],0x2f,name);
    const bits=data.readUInt32LE(21);
    width=(bits&0x3fff)+1;
    height=((bits>>>14)&0x3fff)+1;
  }else{
    assert.equal(type,'VP8X',name+' 需要透明背景');
    assert.ok(data[20]&16,name+' 缺少透明通道');
    width=data.readUIntLE(24,3)+1;
    height=data.readUIntLE(27,3)+1;
  }
  const image={name,naturalWidth:width,naturalHeight:height};
  art.install(name,image);
  return image;
}

// Capture the shared renderer's source and destination rectangles. This also
// exercises the bundled code without parsing or exporting private crop tables.
function checkSheet(name,count,paint){
  const image=sheet(name),boxes=[],size=180;
  for(let i=0;i<count;i++){
    const label=name+' 第 '+(i+1)+' 格';
    const ctx={save(){},restore(){},drawImage(src,x,y,w,h,dx,dy,dw,dh){
      assert.equal(src,image,label+' 加载了错误的图集');
      assert.ok([x,y,w,h].every(Number.isInteger)&&w>0&&h>0,label+' 裁切尺寸无效');
      assert.ok(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight,
        label+' 裁切越界 '+[x,y,w,h]+' / '+image.naturalWidth+'×'+image.naturalHeight);
      assert.ok(dw>0&&dh>0&&dx>=0&&dy>=0&&dx+dw<=size&&dy+dh<=size,label+' 超出渲染纹理');
      const clash=boxes.findIndex(b=>x<b.x+b.w&&x+w>b.x&&y<b.y+b.h&&y+h>b.y);
      assert.equal(clash,-1,label+' 与第 '+(clash+1)+' 格重叠');
      boxes.push({x,y,w,h});
    }};
    paint(ctx,size,i);
    assert.equal(boxes.length,i+1,label+' 必须绘制一次');
  }
}

test('男女修士各 16 格动作裁切互不重叠，完整绘入纹理',()=>{
  for(const female of [false,true]){
    checkSheet(female?'sword-peach':'sword-jade',16,(g,s,i)=>art.paintHero(g,s,female,i));
  }
});
test('每种妖兽的待机、攻击和受击图均从对应图集独立裁切',()=>{
  for(let start=0;start<beasts.length;start+=4){
    const deck=start>>2,count=Math.min(4,beasts.length-start);
    checkSheet('legends'+deck,count,(g,s,i)=>art.paintMonster(g,s,start+i,0));
    checkSheet('duel'+deck,count*2,(g,s,i)=>art.paintMonster(g,s,start+(i>>1),1+i%2));
    assert.deepEqual([0,1,2].map(pose=>art.monsterCellSize(start,pose)),[320,256,256]);
  }
});

test('未加载动作图时沿用同一妖兽的待机姿势',()=>{
  const old=sheet('legends8');
  art.install('duel8',null);
  assert.equal(art.monsterCellSize(35,1),320);
  const boxes=[];
  const ctx={save(){},restore(){},drawImage(img,...box){
    assert.equal(img,old);
    boxes.push(box);
  }};
  for(const pose of [0,1,2])assert.equal(art.paintMonster(ctx,96,35,pose),true);
  assert.deepEqual(boxes[1],boxes[0]);
  assert.deepEqual(boxes[2],boxes[0]);
  assert.equal(art.paintMonster(ctx,96,112),false);
});

test('先收到动作图时不在全身和头像之间来回切换',()=>{
  art.install('legends8',null);
  sheet('duel8');
  for(const pose of [0,1,2])assert.equal(art.paintMonster({},180,35,pose),false);
});
