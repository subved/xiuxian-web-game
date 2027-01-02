// Check the actual public files, including the SDK, battle engine and speed test.
import {readFile, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {cloudflareOrigin,inventory,trustedOrigin} from './mirror.mjs';
import {samplePath} from '../src/lines/common.mjs';

const site='yunxiu-wenxian';
const mode=process.argv[2] || 'local';
assert.ok(['live','local'].includes(mode));
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const hosting=(await json('firebase.json')).hosting;
assert.equal(hosting.site,site);
assert.equal(hosting.public,'dist');
assert.equal((await json('.firebaserc')).projects.default,site);
const dir=hosting.public;
const files=[];
async function visit(folder){
  for(const item of await readdir(join(dir,folder),{withFileTypes:true})){
    const name=folder+item.name;
    assert.ok(!item.isSymbolicLink()&&!item.name.startsWith('.'),'意外文件 '+name);
    assert.ok(!/firebase-adminsdk|service.account|gha-creds-|firebase\.json|firestore\.rules|\.pem$|\.key$|\.map$|node_modules/i.test(name),'构建中含非发布文件 '+name);
    if(item.isDirectory())await visit(name+'/');
    else files.push(name);
  }
}
await visit('');
assert.deepEqual(files.filter(f=>/\.html?$/i.test(f)).sort(),['index.html','speed.html']);
assert.ok(!files.some(f=>/^(pixi\/|lab\/|listen\.)/i.test(f)),'发布包含开发专用文件');
const expected=['index.html','release.json','dungeon.js','world.js','treasures.js','temper.js','stone-collection.js','stone-collection.css','stonehouse.js','stone-art.js','furnace.js','wild.js','wild-combat.js','wild-ui.js','wild.css','wall-ui.js','wall.css','rites.js','paths.js','road.js','journey.js','alchemy.js','presentation.js','timbres.js','training-sfx.js','soundscape.js','elements.js','combat-fx.js','bonds.js','friends.js','social.js','alliance.js','style.css','journey.css','friends.css','chronicles.js','whispers.js','hearts.js','chambers.js','game.js','vault.js','cloud.js','cloud-firebase.js','settlement.worker.js','guide.js','art/master-qingyun.webp','art/google-signin.png','art/bonds/a20.webp','art/bonds/c20.webp','art/bonds/i20.webp','art/bonds/p20.webp','speed.html'];
const release=await json('dist/release.json');
expected.push('gate-ui.js','gate-ui.css','gate-ritual.js','gate-ritual.css');
for(const prefix of ['dry','sfx'])for(const pair of ['00','01','10','11'])expected.push('art/gate/'+prefix+pair+'.mp3');
expected.push('app.webmanifest','icons/lotus-180.png','icons/lotus-192.png','icons/lotus-512.png','icons/lotus-maskable.png');
assert.ok(!files.includes('art/bonds/garden.webp'),'不再发布旧版仙府图集');
expected.push('atlas-data.js','atlas-ui.js','atlas.css','art/atlas-rivers-v1.webp','duo.js','duo-stories.js','duo-events.js','caravan.js','duo-ui.js','duo-training.js','duo-atlas.js','duo.css','duo-atlas.css','line-worker.js','art/pet-wash.mp3','art/wall-battle.mp3','art/wall-bloodmoon.webp','art/relic-emblems-v1.webp','art/relic-spirits-v1.webp','art/author-alipay.webp');
const dots=files.filter(name=>/^art\/dot\/.+\.webp$/.test(name));
assert.equal(dots.length,38,'精致点阵图集不完整');
expected.push(...dots);
expected.push(...Array.from({length:8},(_,i)=>`art/bonds/star${i}.webp`));
for(const file of [...Object.keys(release.packs),release.engine,release.replay]){
  const bytes=await readFile(join(dir,file));
  assert.ok(file.includes(createHash('sha256').update(bytes).digest('hex').slice(0,16)),file+' 缓存路径与内容不一致');
  expected.push(file);
}
const firstImages=['fate','avatar','icons'];
const characters=Array.from({length:21},(_,i)=>i);
for(const [key,folder] of Object.entries(release.books)){
  const hash=createHash('sha256');
  for(const i of key==='tales'?[...characters,'mail']:characters){
    const name=i+'.js',file=folder+'/'+name;
    hash.update(name).update(await readFile(join(dir,file)));
    expected.push(file);
  }
  assert.ok(folder.endsWith(hash.digest('hex').slice(0,16)),key+' 卷册指纹不一致');
}
const portraits=createHash('sha256');
for(const i of [...characters,21,22]){
  const file='art/bonds/'+release.garden+'/'+i+'.webp';
  portraits.update(await readFile(join(dir,file)));
  expected.push(file);
}
assert.ok(release.garden.endsWith(portraits.digest('hex').slice(0,16)),'仙府图集指纹不一致');
for(let i=0;i<10;i++)firstImages.push('route-'+i,'scene-'+i);
for(const file of firstImages)expected.push('art/'+release.folder+'/'+file+'.webp');
for(const [edition,ids] of Object.entries({'v20.9':[1,9,17],'v20.11':[6,8,18],'v20.87':[0,2,4,5,10,11,12,13,14,16],'v20.118':[3,7,15],'v20.120':[19]})){
  for(const id of ids)expected.push(`art/bonds/${edition}/p${id}.webp`,`art/bonds/${edition}/i${id}.webp`);
}
const page=await readFile(join(dir,'index.html'),'utf8');
assert.ok(page.includes('云岫问仙')&&page.includes('id="app"'));
assert.ok(page.includes('id="linePicker"')&&page.includes('id="lineOpen"')&&page.includes('id="linePanel"'));
if (trustedOrigin(cloudflareOrigin)) {
  const worker=await readFile(join(dir,'line-worker.js'),'utf8');
  const {files:pins,build}=await inventory(release.version);
  assert.ok(!page.includes('.workers.dev')&&!worker.includes('.workers.dev'),'退役线路仍出现在正式版');
  assert.ok(page.includes('id="lineAuto"') && page.includes('Cloudflare Pages'),'缺少自动选线或 Pages');
  assert.ok(page.includes(cloudflareOrigin)&&worker.includes(cloudflareOrigin),'Pages地址不一致');
  assert.ok(page.includes(build)&&page.includes(pins[samplePath]),'Pages资源清单或测速图片指纹不一致');
  for(const [name,digest] of Object.entries(pins)) {
    assert.ok(worker.includes(JSON.stringify(name)+':'+JSON.stringify(digest)),'Pages资源校验值不一致 '+name);
  }
}
assert.ok(!/data-lab="on"|data-edition="pixi"|id="trialBar"/.test(page));
const renderer=await readFile(join(dir,release.engine),'utf8');
assert.ok(renderer.includes('YunPixiFactory')&&!renderer.includes('YunLabPainter'),'正式渲染引擎错误');
for(const [,asset] of page.matchAll(/(?:src|href)="([^"?#]+)/g)){
  if(!asset.includes(':'))assert.ok(files.includes(asset),'首页缺失 '+asset);
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const hashes=new Map();
for(const name of expected) {
  const bytes=await readFile(join(dir,name));
  assert.ok(bytes.length>0,name);
  hashes.set(name,hash(bytes));
}
console.log('发布文件检查通过',files.length,'个文件',page.match(/<title>(.*?)<\/title>/)?.[1]);
if(mode==='live'){
  const base='https://'+site+'.web.app/';
  for(let attempt=0;;attempt++){
    try{
      const queue=[...hashes];
      for(let i=0;i<queue.length;i+=12)await Promise.all(queue.slice(i,i+12).map(async ([name,digest])=>{
        const path=name.replace(/(^|\/)index\.html$/,'$1');
        const url=new URL(path,base);
        url.searchParams.set('verify',digest.slice(0,12));
        const res=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
        if(!res.ok)throw Error(name+' HTTP '+res.status);
        if(hash(Buffer.from(await res.arrayBuffer()))!==digest)throw Error(name+' 线上版本与本次构建不一致');
      }));
      console.log('Firebase Hosting 已验证',base,hashes.size,'个关键文件一致');
      break;
    }catch(e){
      if(attempt>=4)throw e;
      console.warn(e.message,'稍后再次核对');
      await pause(4000*(attempt+1));
    }
  }
}
