// Count published bytes, independent of filesystem blocks and server cache policy.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
const root=resolve('dist');
const files=readdirSync(root,{recursive:true}).filter(f=>statSync(resolve(root,f)).isFile());
const page=readFileSync(resolve(root,'index.html'),'utf8');
const {folder}=JSON.parse(readFileSync(resolve(root,'release.json'),'utf8'));
function report(label,names,transfer=false){
  const resources=[...new Set(names)];
  let bytes=0,encoded=0;
  for(const file of resources){
    const data=readFileSync(resolve(root,file));
    bytes+=data.length;
    if(transfer)encoded+=/\.(js|css|html)$/.test(file)?gzipSync(data).length:data.length;
  }
  console.log(label,(bytes/1e6).toFixed(3)+' MB',bytes+' B',
    transfer?resources.length+' 个资源，估计传输 '+(encoded/1000).toFixed(1)+' KB':'');
}
report('全部发布文件',files);
report('  图片图集',files.filter(f=>f.startsWith('art/')));
report('  原画主角及秘境妖兽',files.filter(f=>/^art\/(duel|legends|sword-)/.test(f)));
report('  全部点阵图集',files.filter(f=>f.startsWith('art/dot/')));

// Male, portrait, new save. One URL per asset, scripts and styles gzip-compressed.
// Applies to the standard edition, excluding the favicon and optional panels.
const shell=['index.html'];
for(const [,src] of page.matchAll(/(?:src|href)="([^"?]+\.(?:js|css|webp))/g))shell.push(src);
const small=name=>'art/'+folder+'/'+name+'.webp';
const assets=shell.filter(f=>!/^pack\/(?:client|timbres|sound)-/.test(f));
function add(label,...files){
  assets.push(...files);report(label,assets,true);
}
console.log('竖屏新角色累计资源估算（含预取的资源从使用阶段开始计）');
add('  选角所需（预览）',small('avatar'),small('fate'));
add('  选角原图与界面就绪','art/wanderer.webp',...shell);
add('  进入洞府',...shell,small('icons'),small('route-0'),'art/mobile.webp','art/bonds/nav.webp');
const common=['art/mountain-lords.webp',small('scene-0')];
const classic=[...assets,...common,'art/sword-jade.webp','art/entry-0.webp','art/legends8.webp',
  'pixi/engine.js','art/duel8.webp','art/legends0.webp','art/duel0.webp'];
add('  山海六境',...common,'art/dot/h0.webp','art/dot/m0.webp');
add('  青竹林首战（点阵）','pixi/engine.js');
report('  第一场战斗（原画，含下一组预取）',classic,true);
const {garden,books}=JSON.parse(readFileSync(resolve(root,'release.json'),'utf8'));
report('仙府男修与沈清霜', [0,2].map(i=>'art/bonds/'+garden+'/'+i+'.webp'),true);
report('沈清霜传记与好友分支',[books.tales+'/0.js'],true);
