import {readFile, readdir, writeFile} from 'node:fs/promises';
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
