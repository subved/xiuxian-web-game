import {build,transformWithEsbuild} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {target} from './bundles.mjs';
import {workerPath,samplePath} from '../src/lines/common.mjs';

export async function compileLine(name,mirror) {
  const [bundle] = await build({
    configFile:false,publicDir:false,logLevel:'error',
    define:{
      __CF_ORIGIN__:JSON.stringify(mirror?.origin||''),
      __CF_BUILD__:JSON.stringify(mirror?.build||''),
      __CF_SAMPLE__:JSON.stringify(mirror?.files[samplePath]||''),
      __CF_FILES__:JSON.stringify(name==='worker'&&mirror?mirror.files:{})
    },
    esbuild:{charset:'utf8'},
    build:{write:false,target,minify:'esbuild',
      lib:{entry:resolve('src/lines/'+name+'.mjs'),name:'YunLineBuild',formats:['iife']}}
  });
  return bundle.output[0].code;
}

export async function installLines(page,mirror) {
  // Inline the picker so that it works even if a main bundle cannot load.
  const [script,worker,markup,css] = await Promise.all([
    compileLine('panel',mirror),compileLine('worker',mirror),readFile('src/lines/panel.html','utf8'),
    readFile('src/lines/panel.css','utf8').then(s=>transformWithEsbuild(s,'panel.css',{loader:'css',minify:true}))
  ]);
  await writeFile('dist'+workerPath,worker);
  return page.replace('</head>',()=>'<style>'+css.code+'</style>\n</head>')
    .replace('重新载入</button>','重新载入</button>\n  <button type="button" id="lineOpen" hidden>切换线路</button>')
    .replace('<script>window.YunArrival.mount()</script>', tag=>tag+'\n'+markup+'<script id="linePicker">'+script+'</script>');
}
