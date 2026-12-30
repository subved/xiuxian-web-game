'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {describe,home}=require('../duo-stories.js');
const {travel:{characters},sites}=require('../atlas-data.js');
const {wishes}=require('../duo-training.js'),{book}=require('../duo-atlas.js');

// 与行卷载入时相同，只给编号。预览与重温不得修改事件或依赖当前时间。
function read(kind,id,z,variant,win=true,guest=-1){
  const event=Object.freeze({kind,id,z,guest,variant,win});
  const entry=describe(event),{title,text}=entry;
  assert.deepEqual(entry,{title,text});
  assert.ok(title.length>0&&title.length<=8,title);
  assert.ok(text.length>0&&text.length<=50,text);
  assert.ok((title+text).includes(characters[id].name),text);
  assert.doesNotMatch(title+text,/undefined|null|[<>]|秘宝|密函|拓印/);
  if(kind!=='couple')assert.doesNotMatch(title+text,/道侣|相思|心上人|夫妻|夫君|娘子|牵住你的手/);
  return entry;
}

test('21 位道友的三幕支线对应各自神兵愿望，63 幕均可从编号单独重温',()=>{
  const titles=new Set(),scripts=new Set(),zones=new Set();
  assert.equal(characters.length,21);
  for(const {id} of characters){
    const z=home(id);
    assert.equal(z,wishes[id].zone);
    zones.add(z);
    for(let act=0;act<3;act++){
      const {title,text}=read('story',id,z,act);
      titles.add(title);scripts.add(text);
      assert.deepEqual(describe({kind:'story',id,z,variant:act}),{title,text});
    }
  }
  assert.equal(zones.size,10);
  assert.equal(titles.size,63);
  assert.equal(scripts.size,63);
});

test('青铃、断剑与守灶炭尾豺都留下了可回看的后续',()=>{
  for(const [id,z,moments] of [
    [20,0,[/药童.*衔绳灰竹鼠/,/挪了一尺/,/迷路就摇两声/]],
    [0,4,[/断剑.*剑痕/,/不退左脚/,/木剑/]],
    [8,2,[/守灶炭尾豺/,/黑爪印/,/敲了两下炉门/]]
  ]){
    assert.equal(home(id),z);
    moments.forEach((moment,i)=>assert.match(read('story',id,z,i).text,moment));
  }
});

test('十境追踪逐一对应地方志 40 种稀有妖兽，隐首、远征区分胜负',()=>{
  const tracks=new Set();
  book.forEach(({rare,boss},z)=>{
    for(let k=0;k<4;k++){
      const {title,text}=read('hunt',20,z,k);
      assert.ok(title.includes(rare[k]));
      tracks.add(text);
    }
    for(let variant=0;variant<3;variant++){
      const victory=read('boss',20,z,variant),loss=read('boss',20,z,variant,false);
      assert.ok(victory.title.includes(boss)&&loss.title.includes(boss));
      assert.notDeepEqual(victory,loss);
      assert.doesNotMatch(loss.title+loss.text,/退去|击败|首胜/);
      for(const win of [true,false]){
        const trip=read('voyage',20,z,variant,win);
        assert.ok(trip.text.includes(sites['z'+z].name));
        assert.equal(trip.text.includes('折返'),!win);
      }
    }
  });
  assert.equal(tracks.size,40);
});

test('偶遇、道侣、援手与神兵台词随角色和片段轮换，重温不修改原文',()=>{
  const hellos=new Set(),partners=new Set();
  for(const {id} of characters){
    const z=home(id);
    for(let k=0;k<3;k++){
      const hello=read('meet',id,z,k),before={...hello};
      hellos.add(hello.text);partners.add(read('couple',id,z,k).text);
      hello.text='';
      assert.deepEqual(read('meet',id,z,k),before);
      assert.ok(read('weapon',id,z,k).title.includes(wishes[id].name));
      assert.notDeepEqual(read('rescue',id,z,k),read('rescue',id,z,k,false));
    }
  }
  assert.equal(hellos.size,63);
  assert.equal(partners.size,63);
  assert.match(read('meet',0,0,0).text,/第三根竹子/);
});

test('三人邀约不遗漏任意一方，失利时不播放双人合招',()=>{
  for(const {id} of characters)for(const guest of characters){
    if(id===guest.id)continue;
    for(let k=0;k<3;k++){
      const win=read('trio',id,0,k,true,guest.id),loss=read('trio',id,0,k,false,guest.id);
      assert.ok(win.text.includes(guest.name)&&loss.text.includes(guest.name));
      assert.match(loss.title,/退/);
    }
  }
  assert.match(read('trio',6,2,0,true,8).text,/冰灯/);
  assert.deepEqual(read('trio',8,2,0,true,6),read('trio',6,2,0,true,8));
});
