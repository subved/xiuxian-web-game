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
  for(const female of [false,true])await validate(art.heroSheet(female,false,true),128,4,0,32);
  assert.equal(G.beasts.length,112);
  for(let id=0;id<G.beasts.length;id++){
    const {name,start,side,cols}=art.dotEnemy(id);
    const elite=G.zones.some(z=>G.elite(z.i,z.mobs.indexOf(id)));
    const stride=side===160?160:96;
    assert.equal(side,G.zones.some(z=>z.boss===id)?160:elite?96:80);
    await validate(name,side,cols,start,3,stride);
    for(let pose=0;pose<3;pose++){
      const ctx={save(){},restore(){},drawImage(img,x,y,w,h){
        assert.equal(img.name,name);assert.equal(w,side);assert.equal(h,side);
        assert.equal(Math.floor(x/stride)+Math.floor(y/stride)*cols,start+pose);assert.equal(ctx.imageSmoothingEnabled,false);
      }};
      assert.equal(art.paintMonster(ctx,156,id,pose,false,true),true);
    }
  }
  for(const a of G.Bonds.roster)await validate('dot/c'+Math.floor(a.id/3),96,6,(a.id%3)*6,6);
  // The new wolf uses the three validated poses from the first dungeon.
  assert.equal(G.Bonds.bosses[8][0],'碧眼妖狼王');
  assert.equal(art.dotEnemy(35).name,'dot/l35');
  for(let i=0;i<8;i++)await validate('dot/b'+i,192,3,0,i===2?6:i===6?9:3);
  await validate('dot/pets',64,9,0,G.X.pets.length*3);
  assert.equal(keys.size,586);
  assert.equal(cache.size,38);
  assert.deepEqual([...cache.keys()].map(n=>n.slice(4)+'.webp').sort(),fs.readdirSync(path.join(base,'art/dot')).sort());
});

const names=['男修','女修',...G.Bonds.roster.map(a=>a.name)];
async function standing(slot){
  const {name,row,cols,rows,side}=art.dotActor(slot);
  const id=slot-2;
  assert.equal(name,id<0?'dot/h'+slot:'dot/c'+Math.floor(id/3));
  assert.equal(row,id<0?0:id%3);
  assert.equal(side,id<0?128:96);
  const file=path.join(base,'art',name+'.webp');
  const src=sharp(file).ensureAlpha();
  const info=await src.metadata();
  assert.equal(info.width,side*cols);assert.equal(info.height,side*rows);
  return {side,pixels:await src.extract({left:0,top:row*side,width:side,height:side}).raw().toBuffer()};
}
test('仙府 23 张人物小图与对应战斗站姿的 RGBA 逐像素一致，主角和同伴均无缩放',async()=>{
  const folder=process.env.GAME_DIST&&JSON.parse(fs.readFileSync(path.join(base,'release.json'),'utf8')).garden;
  const signatures=new Set();
  for(const [slot,label] of names.entries()){
    const {side,pixels}=await standing(slot);
    signatures.add(createHash('sha256').update(pixels).digest('hex'));
    if(!folder)continue; // Unbuilt pages read the battle sheets directly.
    const file=path.join(base,'art/bonds',folder,slot+'.webp');
    const {info,data}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,side,label);assert.equal(info.height,side,label);
    assert.ok(pixels.equals(data),label);
  }
  assert.equal(signatures.size,names.length);
});

test('仙府 42 种双人组合脚底对齐，人物与手持物相向时留有空隙',async()=>{
  // The same percentage margins apply to tile and sheet fallback. Use the
  // full horizontal ink bounds, which also protect against subpixel rounding.
  const edges=[];
  for(const [slot,label] of names.entries()){
    const {side,pixels}=await standing(slot);
    let bottom=0,right=0;
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      if(!pixels[4*(y*side+x)+3])continue;
      right=Math.max(right,x+1);bottom=y+1;
    }
    assert.ok(bottom>0&&bottom<side&&right<side,label);
    edges.push({feet:(slot<2?2.5:3.2292)+40*(1-bottom/side),right:40*right/side});
  }
  for(const lead of [0,1])for(let k=2;k<names.length;k++){
    const label=names[lead]+' 与 '+names[k];
    assert.ok(Math.abs(edges[lead].feet-edges[k].feet)<.001,label+' 落脚位置');
    // Each cell is 40% wide and adjacent cells share two -4% margins.
    const gap=40+32-edges[lead].right-edges[k].right;
    assert.ok(gap>1,label+' 间距不足');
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
  assert.equal(art.spritePx(124,2,128),256);
  assert.equal(art.spritePx(100,1,128),100);
});


test('点阵命中姿势覆盖三倍速的刷新间隙，收招不重复挥剑',()=>{
  const {dotFrame}=motion;
  for(const fps of [15,30,60])for(const skill of [false,true]){
    const expected=skill?26:7;
    assert.equal(dotFrame(0,.26,0,skill,false,false,false,true,fps),expected);
    for(let offset=0;offset<1000/fps;offset+=2){
      let seen=false;
      const duration=motion.duration(3);
      for(let ms=offset;ms<duration;ms+=1000/fps){
        const p=ms/duration;
        const frame=motion.heroFrame(p,true,false,false,fps<=30,fps<=15);
        if(dotFrame(frame,p,0,skill,false,false,false,true,fps)===expected)seen=true;
      }
      assert.ok(seen,'未显示命中姿势 '+fps+' Hz / '+offset+' ms');
    }
  }
  for(const frame of [9,10])assert.equal(dotFrame(frame,.89,0,false,false,false,false),11);
  assert.equal(dotFrame(0,1,0,false,true,false,true),31);
});

test('点阵护盾挡下攻击时不闪白，击败后先受击再淡出',()=>{
  const at=(p,flags)=>motion.action({arena:{},settings:{dots:true,fps:60},mob:3,w:344,now:p*1000,time:0},
    {r:55,x:90,y:80},{r:55,x:253,y:80},{at:0,duration:1000,mob:3,...flags});
  assert.equal(at(.28,{absorbed:true}).flash,0);
  assert.equal(at(.28,{absorbed:true}).enemyFrame,0);
  assert.ok(at(.28,{}).flash>0);
  assert.equal(at(1,{loss:true}).frame,31);
  assert.equal(at(1,{loss:true,mob:7}).frame,16);
  assert.equal(at(.60,{defeated:true}).vanished,0);
  assert.equal(at(.60,{defeated:true}).enemyFrame,2);
  for(const reflected of [false,true]){
    let prev=0;
    for(let i=0;i<=100;i++){
      const opacity=at(i/100,{defeated:true,reflected}).vanished;
      assert.ok(opacity>=prev&&opacity<=1);
      prev=opacity;
    }
    assert.equal(prev,1);
  }
});
