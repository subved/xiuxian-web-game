import {build} from 'vite';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {target} from './bundles.mjs';

export async function trialPage(page){
  const bar=await readFile('src/pixi/bar.html','utf8');
  const html=page.replace('<html lang="zh-CN"', '<html lang="zh-CN" data-edition="pixi"')
    .replace(/<title>.*? (V[\d.]+)<\/title>/,'<title>云岫问仙 · PixiJS 试玩版 $1</title>\n<meta name="robots" content="noindex">')
    .replace(/(<(?:script|link) [^>]*?(?:src|href)=")([^"#]+)/g,'$1../$2')
    .replace(/<script defer src="[.][.]\/(?:game[.]js|pack\/launch-)/,match=>
      '<link rel="stylesheet" href="trial.css?v=v14.3">\n'+
      '<script defer src="engine.js?v=v20.38"></script>\n'+
      match)
    .replace('<main id="app">',bar+'<main id="app">');
  if(!html.includes('data-edition="pixi"')||!html.includes('engine.js?')||!html.includes('id="trialBar"'))
    throw Error('Trial page missing edition, controls or renderer');
  return html;
}
export async function trialBundle(name){
  if(name!=='engine'&&name!=='live')throw Error('Invalid entry point');
  const [bundle]=await build({configFile:false,publicDir:false,logLevel:'error',
    define:{'process.env.NODE_ENV':'"production"'},
    build:{write:false,target,minify:'esbuild',
      lib:{entry:resolve('src/pixi',name+'.ts'),name:'TrialBuild',formats:['iife']},
      rollupOptions:{output:{inlineDynamicImports:true}}}});
  return bundle.output[0].code;
}
// Keep the local trial and benchmark available to Vite without shipping them.
export async function publishEngine(page){
  const notice='/*!\n'+await readFile('lab/NOTICE.txt','utf8')+'\n*/\n';
  const bundle=async name=>notice+(await trialBundle(name)).replace(/[ \t]+$/gm,'');
  await mkdir('pixi',{recursive:true});
  await writeFile('pixi/engine.js',await bundle('engine'));
  const code=await bundle('live');
  const engine='pack/engine-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.js';
  await writeFile('dist/'+engine,code);
  page=page.replace('<html lang="zh-CN"',`<html lang="zh-CN" data-engine="${engine}"`);
  return {page,engine};
}
