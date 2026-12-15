// Count bytes in the published files, independent of filesystem block size,
// cache headers, and transport compression. Run after `npm run build`.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve('dist');
const files=readdirSync(root,{recursive:true}).filter(f=>statSync(resolve(root,f)).isFile());
const page=readFileSync(resolve(root,'index.html'),'utf8');
function report(label,names){
  const bytes=[...new Set(names)].reduce((n,f)=>n+statSync(resolve(root,f)).size,0);
  console.log(label,(bytes/1e6).toFixed(3)+' MB',bytes+' B');
}
report('全部发布文件',files);
report('  图片图集',files.filter(f=>f.startsWith('art/')));
report('  战斗动作',files.filter(f=>/^art\/(duel|legends|sword-)/.test(f)));

// These cumulative sets represent a portrait phone and a new male role.
// Count every requested file once, excluding the browser tab icon.
const assets=['index.html'];
for(const [,src] of page.matchAll(/(?:src|href)="([^"?]+\.(?:js|css|webp))/g))assets.push(src);
const add=(label,...art)=>{
  assets.push(...art.map(name=>'art/'+name+'.webp'));
  report(label,assets);
};
console.log('竖屏新角色累计资源估算');
add('  选择角色','wanderer','mobile','icons','fate','bonds/nav');
add('  进入洞府','wilds');
add('  山海六境','mountain-lords','sword-jade');
add('  青竹林路线','spirits','thicket','entry-0','legends8');
assets.push('pixi/engine.js');
add('  第一场战斗（含下一组预取）','realmscapes','duel8','legends0','duel0');
