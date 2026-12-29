import { build } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const target = ['es2019'];
export const entries = ['runtime', 'settlement.worker', 'battle', 'dungeon', 'bonds', 'vault'];

// Classic scripts keep the unbuilt download usable from file:// without module fetches.
export async function compile(name) {
  const [bundle] = await build({
    configFile: false, publicDir: false, logLevel: 'error',
    build: {
      write: false, target, minify: false,
      lib: {entry:resolve('src',name+'.ts'), name:'YunBuild', formats:['iife']},
      rollupOptions: {output:{inlineDynamicImports:true}}
    }
  });
  const licenses=name==='vault'?(await Promise.all(['@noble/hashes','fflate'].map(async pkg=>
    '/*! '+pkg+'\n'+await readFile('node_modules/'+pkg+'/LICENSE','utf8')+'*/\n'))).join(''):'';
  return '/* Generated from src/'+name+'.ts by npm run build. */\n'+licenses+bundle.output[0].code;
}
