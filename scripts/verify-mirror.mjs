import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {inventory,trustedOrigin,cloudflareOrigin} from './mirror.mjs';
import {sites} from '../src/lines/common.mjs';

const origin=trustedOrigin(process.argv[2] || cloudflareOrigin);
assert.ok(origin,'需要 Pages 的正式地址');
const {version}=JSON.parse(await readFile('dist/release.json','utf8'));
const {build,files}=await inventory(version);
async function get(path) {
  const res=await fetch(origin+path,{redirect:'error',headers:{Origin:sites[0]},signal:AbortSignal.timeout(20000)});
  assert.equal(res.status,200,path);
  assert.equal(res.headers.get('access-control-allow-origin'),'*',path);
  const mime={mp3:['audio/mpeg'],js:['application/javascript','text/javascript'],css:['text/css'],png:['image/png'],webp:['image/webp'],json:['application/json']};
  assert.ok(mime[path.split('.').at(-1)].includes(res.headers.get('content-type')?.split(';')[0]),path);
  return res;
}
assert.deepEqual(await (await get('/line.json')).json(),{version,build},'资源版本或指纹不一致');
const queue=Object.entries(files);
for(let i=0;i<queue.length;i+=8)await Promise.all(queue.slice(i,i+8).map(async ([name,expected])=>{
  const res=await get(name);
  assert.equal('sha256-'+createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('base64'),expected,name);
}));
console.log('已验证 Pages 静态资源',origin,version,queue.length);
