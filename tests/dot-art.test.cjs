'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const {createHash}=require('node:crypto');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const art=require(path.join(base,'landscape.js')).YunScenery;
const motion=require(path.join(base,'motion.js')).YunMotion;
const G=require(path.join(base,'world.js'));

test('点阵图集逐格检查透明边缘、主体、唯一姿势、角色编号和首领阶段',async()=>{
  const cache=new Map(),keys=new Set(),signatures=new Set();
  async function validate(name,size,cols,start,count,stride=size){
    if(!cache.has(name)){
      const file=path.join(base,'art',name+'.webp');
      const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      cache.set(name,{data,...info});art.install(name,{name,naturalWidth:info.width,naturalHeight:info.height});
    }
    const {data,width,height}=cache.get(name);assert.equal(width,stride*cols);
    for(let k=start;k<start+count;k++){
      const label=name+' #'+k,x=k%cols*stride+(stride-size)/2,y=Math.floor(k/cols)*stride+(stride-size)/2;
      assert.ok(y+size<=height,label);
      const digest=createHash('sha256');let count=0;
      for(let j=0;j<size;j++){
        const a=((j+y)*width+x)*4,row=data.subarray(a,a+size*4);
        digest.update(row);
        for(let i=0;i<size;i++){
          if(!row[4*i+3])continue;
          assert.ok(i&&i<size-1&&j&&j<size-1,label+' 触边');
          count++;
        }
      }
      assert.ok(count>size*size*.075&&count<size*size*.86,label+' 面积 '+count);
      const hash=digest.digest('hex');
      assert.ok(!keys.has(label)&&!signatures.has(hash),label+' 重复');
      signatures.add(hash);keys.add(label);
    }
  }
  for(const female of [false,true])await validate(art.heroSheet(female,false,true),80,4,0,32);
  assert.equal(G.beasts.length,112);
  for(let id=0;id<G.beasts.length;id++){
    const {name,start,side,cols}=art.dotEnemy(id);
    const elite=G.zones.some(z=>G.elite(z.i,z.mobs.indexOf(id)));
    const stride=side===128?128:80;
    assert.equal(side,G.zones.some(z=>z.boss===id)?128:elite?80:64);
    await validate(name,side,cols,start,3,stride);
    for(let pose=0;pose<3;pose++){
      const ctx={save(){},restore(){},drawImage(img,x,y,w,h){
        assert.equal(img.name,name);assert.equal(w,side);assert.equal(h,side);
        assert.equal(Math.floor(x/stride)+Math.floor(y/stride)*cols,start+pose);assert.equal(ctx.imageSmoothingEnabled,false);
      }};
      assert.equal(art.paintMonster(ctx,156,id,pose,false,true),true);
    }
  }
  for(const a of G.Bonds.roster)await validate('dot/c'+Math.floor(a.id/3),80,6,(a.id%3)*6,6);
  for(let i=0;i<G.Bonds.bosses.length;i++)await validate('dot/b'+i,160,3,0,i===2?6:i===6?9:3);
  await validate('dot/pets',48,9,0,G.X.pets.length*3);
  assert.equal(keys.size,586);
  assert.equal(cache.size,38);
  assert.deepEqual([...cache.keys()].map(n=>n.slice(4)+'.webp').sort(),fs.readdirSync(path.join(base,'art/dot')).sort());
  await validate('bonds/garden',360,4,0,2+G.Bonds.roster.length);
});

test('仙府每张侧脸的眼睛保留明暗细节，避免退回低分辨率放大图',async()=>{
  // Eye centres within each 360 px cell, in the same order as the garden.
  const eyes=[
    [232,71],[232,83],[236,82],[222,66],[227,80],[228,71],[232,76],[224,57],
    [231,82],[223,72],[230,82],[215,74],[238,84],[228,83],[228,88],[232,80],
    [225,74],[216,64],[234,68],[218,63],[232,64],[211,72],[221,82]
  ];
  const {data,info}=await sharp(path.join(base,'art/bonds/garden.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(eyes.length,2+G.Bonds.roster.length);
  for(const [k,[x,y]] of eyes.entries()){
    const label=k<2?['男修','女修'][k]:G.Bonds.roster[k-2].name;
    let dark=0,light=0,changes=0;
    for(let dy=-3;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const a=((Math.floor(k/4)*360+y+dy)*info.width+k%4*360+x+dx)*4;
      assert.equal(data[a+3],255,label+' 眼部透明');
      const value=.3*data[a]+.6*data[a+1]+.1*data[a+2];
      if(value<110)dark++;
      if(value>190)light++;
      if(data.readUInt32LE(a)!==data.readUInt32LE(a+4))changes++;
    }
    // A 3× nearest-neighbour copy can only change at 3 boundaries per row.
    assert.ok(dark>=10&&light>=3&&changes>24,label+' 眼部细节丢失');
  }
});

test('点阵出招、受击、濒危和救援共用原回合时钟，省电静帧不抖动',()=>{
  const {dotFrame}=motion;
  assert.equal(motion.duration(3),303);
  const idle=new Set();
  for(let i=0;i<24;i++)idle.add(dotFrame(0,1,i/10,false,false,false,false));
  assert.deepEqual([...idle],[16,17,18,19]);
  assert.equal(dotFrame(0,1,4,false,false,false,true),0);
  for(const fps of [15,30,60])for(const speed of [1,3]){
    const at=100,duration=motion.duration(speed);
    const f={arena:{},settings:{dots:true,fps},time:1,mob:33,w:344};
    const poses=new Set(),hits=new Set();
    for(let ms=0;ms<duration;ms+=1000/fps){
      const r=motion.action({...f,now:at+ms},{r:55,x:90,y:80},{r:55,x:253,y:80},
        {at,duration,skill:true,incoming:true,fast:speed===3});
      poses.add(r.frame);hits.add(r.enemyFrame);
      assert.ok(r.frame>=0&&r.frame<32);
    }
    assert.ok([...poses].some(k=>k>=20&&k<28));assert.ok(hits.has(1)&&hits.has(2));
  }
  assert.equal(dotFrame(0,.99,1,false,true,false,false),31);
  assert.equal(dotFrame(0,.76,1,false,false,true,false),31);
  assert.equal(dotFrame(0,.99,1,false,false,true,false),0);
  assert.equal(art.spritePx(154,2,80),320);
  assert.equal(art.spritePx(120,1,80),120);
});
