// A single source of the cache key for every gameplay entry, including file://.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const read=f=>readFile(f,'utf8');
export const version=JSON.parse(await read('package.json')).version.replace(/\.0$/,'');
export const shared=['treasures','temper','stone-collection','paths','road','dungeon','bonds','wild-combat','wild','furnace','duo-training','duo-atlas','duo','duo-stories','duo-events','caravan','world'];
const files=[...shared,'elements','combat-fx','motion','landscape','gate-ritual','gate-ui','rites','battle','runtime','settlement.worker','guide','wall-ui','wild-ui','game','training-sfx','soundscape','presentation','alliance','stone-art','stonehouse','journey','alchemy','duo-ui','social','friends','chronicles','whispers','hearts','chambers','vault','cloud'].map(n=>n+'.js').concat('friends.css','duo.css','duo-atlas.css','wall.css','style.css','gate-ui.css','gate-ritual.css','senses.css','journey.css','stone-collection.css','wild.css');
async function refresh(file){
  const src=await read(file);
  const out=src.replace(/([\w.-]+\.(?:js|css))\?v=v[\d.]+/g,(match,resource)=>(files.includes(resource)||['atlas-data.js','atlas-ui.js','atlas.css'].includes(resource))?resource+'?v=v'+version:match)
    .replace(/data-version="[\d.]+"/g,'data-version="'+version+'"')
    .replace(/V\d+\.\d+(?= · 青竹林|<\/title>|')/g,'V'+version);
  if(out!==src)await writeFile(file,out);
}
for(const file of ['index.html','listen.html','src/settlement.worker.ts','lab/main.ts','game.js'])await refresh(file);
export async function manifest({packs,folder,books,garden,engine,replay}){
  const page=await read('dist/index.html');
  const worker=await read('dist/settlement.worker.js');
  const packed=new Set(Object.values(packs).flat());
  const scripts=files.filter(f=>!packed.has(f)).map(f=>f==='settlement.worker.js'?replay:f+'?v=v'+version)
    .concat(Object.keys(packs),engine);
  for(const url of scripts){
    await read('dist/'+url.split('?')[0]);
    assert.ok(page.includes(url),url);
  }
  const model=Object.keys(packs).find(k=>k.startsWith('pack/model-'));
  assert.ok(worker.includes(model));
  assert.deepEqual(packs[model],shared.map(s=>s+'.js'));
  await writeFile('dist/release.json',JSON.stringify({version,scripts,shared,packs,folder,books,garden,engine,replay},null,2));
}
