import {manifest,shared} from './release.mjs';
import {installLines} from './lines.mjs';
import {packBooks} from './books.mjs';
import {packSprites,packGarden} from './sprites.mjs';
import {packEntry} from './entry.mjs';
import { publishTrial } from './trial.mjs';
import { build, transformWithEsbuild } from 'vite';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { compile, entries, target } from './bundles.mjs';

await rm('dist',{recursive:true,force:true});
await mkdir('dist');

// Keep readable classic scripts for file://. Only minify the published copies.
// Output UTF-8 so Chinese text stays three bytes per character, not six.
async function publishText(file){
  const css=file.endsWith('.css');
  const {code}=await transformWithEsbuild(await readFile(file,'utf8'),file,{
    target:css?['chrome80','safari13']:target,loader:css?'css':'js',
    charset:'utf8',minify:true,legalComments:'inline'
  });
  await writeFile('dist/'+file,code);
}
for(const name of entries)await writeFile(name+'.js',await compile(name));
const page=await readFile('index.html','utf8');
const scripts=new Set([...entries.map(name=>name+'.js'),'listen.js']);
for(const [,file] of page.matchAll(/<meta name="(?:tales|whispers|hearts|chambers)" content="([\w.-]+\.js)/g))scripts.add(file);
for(const [,file] of page.matchAll(/<script defer src="([\w.-]+\.js)/g))scripts.add(file);
for(const file of [...scripts,'listen.css','style.css','journey.css','senses.css','friends.css'])await publishText(file);
for(const file of ['listen.html','speed.html','lotus.svg','art']){
  await cp(file,'dist/'+file,{recursive:true});
}
// Keep the historical garden painting in source only. Live fallback uses battle frames.
await rm('dist/art/bonds/garden.webp',{force:true});
await packSprites();
const lab=existsSync('lab/index.html');
if(lab){
  await build({root:'lab',base:'./',configFile:false,
    build:{target,outDir:resolve('dist/lab'),emptyOutDir:true}});
  await cp('lab/NOTICE.txt','dist/lab/NOTICE.txt');
}
const garden=await packGarden();
const volumes=await packBooks(page);
const entry=await packEntry(volumes.page,shared);
entry.books=volumes.books;
entry.garden=garden;
entry.page=entry.page.replace('<html lang="zh-CN"',`<html lang="zh-CN" data-garden="${garden}"`);
Object.assign(entry,await publishTrial(entry.page));
if(lab){
  const bench=await readFile('dist/lab/index.html','utf8');
  await writeFile('dist/lab/index.html',bench.replace('<html ',`<html data-engine="${entry.engine}" `));
}
entry.page=await installLines(entry.page);
await writeFile('dist/index.html',lab?entry.page.replace('data-lab="off"','data-lab="on"'):entry.page);

// Serve the Firebase SDK from the same origin, only after opting in.
const cloud=await build({
  configFile:false,publicDir:false,logLevel:'error',
  define:{'process.env.NODE_ENV':'"production"'},
  build:{target:['es2020'],write:false,minify:'esbuild',
    rollupOptions:{input:resolve('src/cloud/firebase.ts'),preserveEntrySignatures:'strict',
      output:{format:'es',inlineDynamicImports:true}}}
});
await writeFile('cloud-firebase.js','/*! Firebase JS SDK, Google LLC. See FIREBASE-NOTICE.txt */\n'+cloud.output[0].code);
await cp('FIREBASE-NOTICE.txt','dist/FIREBASE-NOTICE.txt');
await cp('cloud-firebase.js','dist/cloud-firebase.js');
await manifest(entry);
