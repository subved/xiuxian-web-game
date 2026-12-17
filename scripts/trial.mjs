import {build} from 'vite';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,cp} from 'node:fs/promises';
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
  if(name!=='engine')throw Error('Invalid entry point');
  const [bundle]=await build({configFile:false,publicDir:false,logLevel:'error',
    define:{'process.env.NODE_ENV':'"production"'},
    build:{write:false,target,minify:'esbuild',
      lib:{entry:resolve('src/pixi',name+'.ts'),name:'TrialBuild',formats:['iife']},
      rollupOptions:{output:{inlineDynamicImports:true}}}});
  return bundle.output[0].code;
}
export async function publishTrial(page){
  await mkdir('dist/pixi',{recursive:true});
  // Keep the downloaded, unbuilt game usable with PixiJS and without a CDN.
  const code='/*!\n'+await readFile('lab/NOTICE.txt','utf8')+'\n*/\n'+(await trialBundle('engine')).replace(/[ \t]+$/gm,'');
  await mkdir('pixi',{recursive:true});
  await writeFile('pixi/engine.js',code);
  await writeFile('dist/pixi/engine.js',code);
  const engine='pack/engine-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.js';
  await writeFile('dist/'+engine,code);
  page=page.replace('<html lang="zh-CN"',`<html lang="zh-CN" data-engine="${engine}"`);
  const trial=(await trialPage(page)).replace('src="engine.js?v=v20.38"',`src="../${engine}"`);
  await writeFile('dist/pixi/index.html',trial);
  await cp('src/pixi/trial.css','dist/pixi/trial.css');
  await cp('lab/NOTICE.txt','dist/pixi/NOTICE.txt');
  return {page,engine};
}
