// A single source of the cache key for every gameplay entry, including file://.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const read=f=>readFile(f,'utf8');
export const version=JSON.parse(await read('package.json')).version.replace(/\.0$/,'');
export const shared=['paths','road','dungeon','bonds','world'];
const files=[...shared,'combat-fx','runtime','settlement.worker','guide','game','presentation','alliance','journey','friends','chronicles','whispers','hearts','chambers','cloud'].map(n=>n+'.js').concat('friends.css','style.css','journey.css');
async function refresh(file){
  const src=await read(file);
  const out=src.replace(/([\w.-]+\.(?:js|css))\?v=v[\d.]+/g,(match,resource)=>files.includes(resource)?resource+'?v=v'+version:match)
    .replace(/V\d+\.\d+(?= · 青竹林|<\/title>|')/g,'V'+version);
  if(out!==src)await writeFile(file,out);
}
for(const file of ['index.html','src/replay.ts','src/settlement.worker.ts','lab/main.ts','scripts/trial.mjs','game.js'])await refresh(file);
export async function manifest({packs,folder}){
  const page=await read('dist/index.html'),other=await read('dist/pixi/index.html');
  const worker=await read('dist/settlement.worker.js'),runtime=await read('dist/runtime.js');
  const packed=new Set(Object.values(packs).flat());
  const scripts=files.filter(f=>!packed.has(f)).map(f=>f+'?v=v'+version).concat(Object.keys(packs));
  for(const url of scripts){
    await read('dist/'+url.split('?')[0]);
    if(url.startsWith('settlement.'))assert.ok(runtime.includes(url),url);
    else assert.ok(page.includes(url)&&other.includes(url),url);
  }
  const model=Object.keys(packs).find(k=>k.startsWith('pack/model-'));
  assert.ok(worker.includes(model));
  assert.deepEqual(packs[model],shared.map(s=>s+'.js'));
  await writeFile('dist/release.json',JSON.stringify({version,scripts,shared,packs,folder},null,2));
}
