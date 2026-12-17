// Compile the existing classic volumes into immutable, independent character files.
// A slow response merges only its own keys. Loose copies keep loading whole volumes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export async function packBooks(page){
  const {Bonds:{roster}}=createRequire(import.meta.url)('../world.js');
  const books={};
  for(const [tag,key,file] of page.matchAll(/<meta name="(tales|whispers|hearts|chambers)" content="([\w.-]+\.js)\?[^"]+">/g)){
    const source={};
    runInNewContext(await readFile('dist/'+file,'utf8'),{window:source});
    const chunks=new Map(),check={};
    for(const {name,id} of roster){
      let code='';
      for(const [section,items] of Object.entries(source)){
        if(!Object.hasOwn(items,name))continue;
        assert.match(section,/^Yun\w+$/);
        const target='window.'+section;
        code+='('+target+'||('+target+'={}))['+JSON.stringify(name)+']='+JSON.stringify(items[name])+';\n';
      }
      assert.ok(code,name+' · '+key);
      runInNewContext(code,{window:check});
      chunks.set(id+'.js',code);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(check)),JSON.parse(JSON.stringify(source)));
    // Initial letters can come from many characters. Fetch one small index for mail.
    if(key==='tales'){
      const notes=Object.fromEntries(roster.map(({name})=>[name,
        [source.YunFriendTales[name].notes[0],source.YunTales[name].notes[0]]]));
      chunks.set('mail.js','window.YunFirstLetters='+JSON.stringify(notes)+';\n');
    }
    const hash=createHash('sha256');
    for(const [name,code] of chunks)hash.update(name).update(code);
    const folder='pack/'+key+'-'+hash.digest('hex').slice(0,16);
    await mkdir('dist/'+folder,{recursive:true});
    await Promise.all([...chunks].map(([name,code])=>writeFile('dist/'+folder+'/'+name,code)));
    books[key]=folder;
    page=page.replace(tag,tag.slice(0,-1)+' data-book="'+folder+'">');
  }
  assert.equal(Object.keys(books).length,4);
  return {page,books};
}
