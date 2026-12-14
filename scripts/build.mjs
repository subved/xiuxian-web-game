import { publishTrial } from './trial.mjs';
import { build, transformWithEsbuild } from 'vite';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { compile, entries, target } from './bundles.mjs';

await rm('dist',{recursive:true,force:true});
await mkdir('dist');
for (const name of entries) {
  const code=await compile(name);
  await writeFile(name+'.js',code);
  await writeFile('dist/'+name+'.js',code);
}
const page=await readFile('index.html','utf8');
for(const [,file] of page.matchAll(/<script defer src="([\w.-]+\.js)/g)){
  if(entries.includes(file.slice(0,-3)))continue;
  const {code}=await transformWithEsbuild(await readFile(file,'utf8'),file,
    {target,loader:'js',minify:true,legalComments:'inline'});
  await writeFile('dist/'+file,code);
}
for(const file of ['listen.html','listen.css','listen.js','lotus.svg','style.css','journey.css','senses.css','art']){
  await cp(file,'dist/'+file,{recursive:true});
}
const lab=existsSync('lab/index.html');
if(lab){
  // Isolate the optional GPU comparison and all of its dependencies.
  await build({root:'lab',base:'./',configFile:false,
    build:{target,outDir:resolve('dist/lab'),emptyOutDir:true}});
  await cp('lab/NOTICE.txt','dist/lab/NOTICE.txt');
}
await writeFile('dist/index.html',lab?page.replace('data-lab="off"','data-lab="on"'):page);
await publishTrial(page);
