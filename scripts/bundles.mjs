import { build } from 'vite';
import { resolve } from 'node:path';

export const target = ['es2019'];
export const entries = ['runtime', 'settlement.worker', 'battle', 'dungeon', 'bonds'];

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
  return '/* Generated from src/'+name+'.ts by npm run build. */\n'+bundle.output[0].code;
}
