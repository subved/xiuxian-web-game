import {createHash} from 'node:crypto';
import {readFile,readdir,mkdir,writeFile,rm} from 'node:fs/promises';
import {dirname,join} from 'node:path';

// Only the production Pages project can supply the content-pinned assets.
// Neither a player nor a URL parameter can supply a mirror.
export const cloudflareOrigin = 'https://yunxiu-wenxian-assets.pages.dev';
export const mirrorRoot = 'build/pages-assets';

export function trustedOrigin(value) {
  if (!value) return '';
  if (value !== 'https://yunxiu-wenxian-assets.pages.dev')
    throw Error('只允许已核验的云岫问仙 Pages 正式域名');
  return value;
}

const headers = `/*
  Access-Control-Allow-Origin: *
  Cross-Origin-Resource-Policy: cross-origin
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex
/pack/*
  Cache-Control: public, max-age=31536000, immutable
/art/*
  Cache-Control: public, max-age=3600
/line.json
  Cache-Control: no-store
`;

// Pin the exact decoded bytes in the Firebase service worker. The mirror
// publishes no HTML, account code, service worker, SDK or save data.
export async function inventory(version, output = '') {
  if (output) {
    await rm(output,{recursive:true,force:true});
    await mkdir(output,{recursive:true});
  }
  const files = {};
  for (const folder of ['art','pack']) {
    const names=await readdir('dist/'+folder,{recursive:true,withFileTypes:true});
    const paths=names.filter(item=>item.isFile()).map(item=>
      join(item.parentPath,item.name).replaceAll('\\','/').slice('dist'.length)).sort();
    for (const path of paths) {
      if (!/^\/art\/gate\/(?:dry|sfx)[01]{2}\.mp3$/.test(path) && !['/art/pet-wash.mp3','/art/wall-battle.mp3'].includes(path) && !/^\/(?:art\/[\w./-]+\.(?:webp|png)|pack\/[\w/-]+\.(?:js|css))$/.test(path))
        throw Error('资源类型未批准 '+path);
      const data=await readFile('dist'+path);
      if (data.length>25*1024*1024) throw Error('单个文件过大 '+path);
      files[path]='sha256-'+createHash('sha256').update(data).digest('base64');
      if (output) {
        await mkdir(dirname(output+path),{recursive:true});
        await writeFile(output+path,data);
      }
    }
  }
  const build=createHash('sha256').update(JSON.stringify(files)).digest('hex');
  if (output) {
    await writeFile(output+'/_headers',headers);
    await writeFile(output+'/line.json',JSON.stringify({version,build}));
    console.log('Pages 静态资源',Object.keys(files).length,'个，版本',version,'指纹',build);
  }
  return {build,files};
}
