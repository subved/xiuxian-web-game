// Production-only delivery. Keep the source sheets, loose scripts and file:// entry intact.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import sharp from 'sharp';

const read=file=>readFile('dist/'+file,'utf8');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16);
const raw=name=>sharp('art/'+name+'.webp');

// Repack only the cells actually displayed on the route. Keep the source
// order in lockstep with the map, including the last (boss) portrait.
async function sheets(){
  const {zones}=createRequire(import.meta.url)('../world.js');
  const faces=['spirits','ancients','wilds','beyond','thicket','celestials','tempest'];
  const cell=120,columns=4;
  const files=new Map();
  async function add(name,image,quality=87){
    files.set(name+'.webp',await image.webp({quality,effort:5}).toBuffer());
  }
  await add('icons',raw('icons').resize(448,448),80);
  await add('avatar',raw('wanderer').resize(320,160),81);
  await add('fate',raw('fate').resize(312,312),80);

  const {width,height}=await raw('realmscapes').metadata();
  const w=width/2,h=height/5;
  for(const {i,mobs} of zones){
    assert.ok(mobs.length<=columns**2);
    const cells=await Promise.all(mobs.map(async (mob,k)=>{
      const img=raw(faces[mob>>4]),meta=await img.metadata(),side=meta.width/4;
      assert.equal(meta.width,meta.height);
      const input=await img.extract({left:mob%4*side,top:Math.floor(mob%16/4)*side,width:side,height:side})
        .resize(cell,cell).png().toBuffer();
      return {input,left:k%columns*cell,top:Math.floor(k/columns)*cell};
    }));
    const size=cell*columns;
    await add('route-'+i,sharp({create:{width:size,height:size,channels:4,background:'#0000'}}).composite(cells));
    // Retain the gutters used by both renderers. The source height is not divisible by five.
    const top=Math.round(Math.floor(i/2)*h);
    await add('scene-'+i,raw('realmscapes').extract({left:i%2*w,top,width:w,height:Math.round((Math.floor(i/2)+1)*h)-top}),91);
  }
  const hash=createHash('sha256');
  for(const [file,bytes] of files)hash.update(file).update(bytes);
  const folder='small/'+hash.digest('hex').slice(0,16);
  await mkdir('dist/art/'+folder,{recursive:true});
  await Promise.all([...files].map(([file,bytes])=>writeFile('dist/art/'+folder+'/'+file,bytes)));
  const rules=zones.map(({i})=>`.beast[data-route="${i}"]{background-image:url(../art/${folder}/route-${i}.webp)}`).join('');
  return {folder,rules};
}

export async function packEntry(page,shared){
  const {folder,rules}=await sheets();
  await mkdir('dist/pack',{recursive:true});
  const packs={};
  async function emit(label,extension,source,parts){
    const file='pack/'+label+'-'+digest(source)+'.'+extension;
    await writeFile('dist/'+file,source);
    packs[file]=parts;
    return file;
  }
  const styles=[...page.matchAll(/<link rel="stylesheet" href="([\w.-]+\.css)\?[^"]+">/g)].map(m=>m[1]);
  let css=(await Promise.all(styles.map(read))).join('\n').replaceAll('url(art/','url(../art/');
  // Small UI slots use dedicated delivery sizes. Large portraits and equipment
  // previews still use the source art. No cropped image is written back to art/.
  const url=name=>'url(../art/'+folder+'/'+name+'.webp)';
  css=css.replace('url(../art/icons.webp?v=v14.3)',url('icons'));
  css+='\nhtml:not([data-new]) #person .sprite.s0{background-image:'+url('avatar')+'}'+
    'html[data-new] .roleChoice .sprite.s0{background-image:url(../art/wanderer.webp?v=v14.3),'+url('avatar')+'}'+
    '#birthRoll .sigil{background-image:'+url('fate')+'}'+
    '.beast[data-route]{background-position:var(--mx) var(--my)}'+rules;
  // Inline sub-kilobyte previews in the skin. CSS composites the matching
  // full-size background above its preview as soon as the download finishes.
  for(const name of ['mobile','mobile-f','peaks','peaks-f']){
    const tiny=await raw(name).resize({width:48}).blur(1).webp({quality:53}).toBuffer();
    const preview='url(data:image/webp;base64,'+tiny.toString('base64')+')';
    const url='url(../art/'+name+'.webp?v=v14.3)';
    const pattern='#vista{background-image:'+url;
    assert.ok(css.includes(pattern));
    css=css.replace(pattern,'#vista{--preview:'+preview+';background-image:'+url+',var(--preview)');
  }
  css+='body[data-hero=pending] #vista{background-image:var(--preview)}';
  const skin=await emit('style','css',css,styles);
  const entries=[...page.matchAll(/<script defer src="([\w.-]+\.js)\?[^"]+"><\/script>/g)].map(m=>m[1]);
  // Keep the sample worker standalone. Resolve the opt-in SDK from the document.
  const separate=new Set(['orchestra.js','timbres.js','training-sfx.js','soundscape.js','vault.js','cloud.js']);
  const core=shared.map(name=>name+'.js');
  const client=entries.filter(f=>!core.includes(f)&&!separate.has(f)&&f!=='game.js');
  assert.deepEqual(entries.filter(f=>core.includes(f)),core);
  assert.equal(entries.at(-1),'game.js');
  const bundle=async (name,files)=>emit(name,'js',(await Promise.all(files.map(read))).join('\n;\n'),files);
  const model=await bundle('model',core),ui=await bundle('client',client);
  const launch=await bundle('launch',['vault.js','cloud.js','game.js']);
  // Load the landscape, itineraries and social controls only on first use.
  const atlas=await bundle('atlas',['atlas-data.js','atlas-ui.js']);
  const atlasSkin=await emit('atlas','css',await read('atlas.css'),['atlas.css']);
  page=page.replace(/<meta name="atlas" content="[^"]+">/,'<meta name="atlas" content="'+atlas+' '+atlasSkin+'">');
  const timbres=await bundle('timbres',['timbres.js']);
  const sound=await bundle('sound',['orchestra.js','training-sfx.js','soundscape.js']);
  const worker=await read('settlement.worker.js');
  const imports=worker.match(/\.importScripts\(([^)]*)\)/);
  assert.deepEqual(JSON.parse('['+imports[1]+']').map(u=>u.split('?')[0]),core);
  await writeFile('dist/settlement.worker.js',worker.replace(imports[0],'.importScripts("'+model+'")'));
  const job=worker.replace(imports[0],'.importScripts("../'+model+'")');
  const replay='pack/replay-'+digest(job)+'.js';
  await writeFile('dist/'+replay,job);
  page=page.replace(/data-worker="[^"]+"/,`data-worker="${replay}"`)
    .replace('<html lang="zh-CN"',`<html lang="zh-CN" data-sheets="${folder}"`)
    .replace(/<link rel="stylesheet" href="([\w.-]+\.css)\?[^"]+">\n/g,(_,file)=>
      file===styles[0]?`<link rel="preload" as="style" fetchpriority="high" href="${skin}">\n`:'')
    .replace(/<script defer src="([\w.-]+\.js)\?[^"]+"><\/script>\n/g,(tag,file)=>{
      if(file===core[0])return `<script defer src="${model}" fetchpriority="high"></script>\n`+
        `<script defer src="${launch}" fetchpriority="high" data-launch></script>\n`;
      if(file==='game.js')return `<script defer src="${timbres}" fetchpriority="low"></script>\n`+
        `<script defer src="${sound}" fetchpriority="low"></script>\n`+
        `<script defer src="${ui}" fetchpriority="low"></script>\n`;
      return '';
    });
  // The small startup view can paint before the game sheet is ready. The
  // stylesheet precedes the app and deferred scripts still wait for it.
  page=page.replace('<main id="app">',`<link rel="stylesheet" href="${skin}" data-skin>\n<main id="app">`);
  return {page,packs,folder,replay};
}
