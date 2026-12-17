import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import sharp from 'sharp';

// Only the public copies are re-encoded. Keep all original RGBA samples,
// including one-pixel eye highlights and the transparent frame gutters.
const rgba=bytes=>sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
export async function packSprites(){
  const names=(await readdir('dist/art/dot')).filter(n=>n.endsWith('.webp')).map(n=>'dot/'+n);
  names.push('bonds/garden.webp');
  let before=0,after=0;
  const sizes=new Map();
  for(const name of names){
    const file='dist/art/'+name;
    const src=await readFile(file);
    const next=await sharp(src).webp({lossless:true,effort:5}).toBuffer();
    let bytes=src.length;
    if(next.length<src.length){
      const a=await rgba(src),b=await rgba(next);
      if(a.info.width===b.info.width&&a.info.height===b.info.height&&a.data.equals(b.data)){
        await writeFile(file,next);
        bytes=next.length;
      }
    }
    sizes.set(name,bytes);
    before+=src.length;after+=bytes;
  }
  const first=hero=>sizes.get('dot/'+hero+'.webp')+sizes.get('dot/m0.webp');
  console.log('点阵无损打包',names.length,'张',before,'→',after,'字节，仙府',sizes.get('bonds/garden.webp'),
    '字节，青竹林首战点阵（男修 / 女修）',first('h0'),'/',first('h1'),'字节');
}

// Extract from decoded RGBA, never resample. A build fails if one channel changes.
export async function packGarden(){
  const {Bonds:{roster}}=createRequire(import.meta.url)('../world.js');
  const source=await readFile('art/bonds/garden.webp');
  const {info,data}=await rgba(source);
  const side=192,count=roster.length+2;
  assert.equal(info.width,4*side);
  assert.equal(info.height,Math.ceil(count/4)*side);
  const hash=createHash('sha256'),tiles=[];
  for(let slot=0;slot<count;slot++){
    const x=slot%4*side,y=Math.floor(slot/4)*side;
    const pixels=Buffer.alloc(side*side*4);
    for(let i=0;i<side;i++){
      const start=((y+i)*info.width+x)*4;
      data.copy(pixels,i*side*4,start,start+side*4);
    }
    const tile=await sharp(pixels,{raw:{width:side,height:side,channels:4}})
      .webp({lossless:true,effort:5}).toBuffer();
    const decoded=await rgba(tile);
    assert.ok(decoded.info.width===side&&decoded.info.height===side&&pixels.equals(decoded.data),
      '仙府人物像素不一致 '+slot);
    hash.update(tile);tiles.push(tile);
  }
  const garden='garden/'+hash.digest('hex').slice(0,16);
  await mkdir('dist/art/bonds/'+garden,{recursive:true});
  await Promise.all(tiles.map((data,i)=>writeFile('dist/art/bonds/'+garden+'/'+i+'.webp',data)));
  const pairs=tiles.slice(0,2).flatMap(lead=>tiles.slice(2).map(p=>lead.length+p.length));
  console.log('仙府人物逐像素比对通过',count,'张，双人',Math.min(...pairs),'~',Math.max(...pairs),'字节');
  return garden;
}
