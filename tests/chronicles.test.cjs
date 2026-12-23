'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
const env={window:{}};
vm.runInNewContext(read('chronicles.js'),env);
const tales=env.window.YunTales;
function visit(i,chapter=8,choice=0,married=false){
  const s=role(72);s.romanceTarget='any';
  const scene=B.meetingFor(i);if(scene)s.clears[scene.zone]=1;
  B.meet(s,i);
  const p=s.bonds.people[i];
  Object.assign(p,{chapter,points:850,age:360,travels:3,side:7,choices:choice<<5,ending:chapter===8?1:0});
  if(married)for(const step of i===B.bambooId?[2]:[0,1,2])assert.ok(B.vow(s,i,step));
  const data={[key]:JSON.stringify(s)},t=ui(data),dialog=t.document.getElementById('popup');
  t.click('#nav-bonds');t.click('profile',i);
  return {...t,data,dialog,text:()=>dialog.textContent,has:q=>!!dialog.querySelector(q)};
}
test('21 本传记的扩写、两路回响、双选卷外篇与互动全部独立，正文不写入结算脚本',()=>{
  const page=read('index.html');
  assert.ok(page.includes('chronicles.js?')&&page.indexOf('chronicles.js?')<page.indexOf(process.env.GAME_DIST?'pack/client-':'friends.js?'));
  assert.ok(!read('settlement.worker.js').includes('chronicles'));
  const seen=new Set();
  assert.equal(Object.keys(tales).length,B.roster.length);
  for(const {name} of B.roster){
    const t=tales[name];assert.ok(t,name);
    for(const [k,n] of Object.entries({lines:8,turn:2,extra:2,talk:6,gift:4,day:9,notes:3}))assert.equal(t[k].length,n,name+' '+k);
    assert.ok(t.lines.every(line=>line.length>43),name);
    assert.ok(t.extra.every(a=>a.length===6&&a[1].length>=48&&a[3].length>=40&&a[5].length>=40),name);
    for(const item of Object.values(t).flat(2)){
      assert.equal(typeof item,'string');assert.ok(item.trim()&&!/[<>]/.test(item));
      assert.equal(item.split('「').length,item.split('」').length,item);
      assert.ok(!seen.has(item),item);seen.add(item);
    }
  }
});
test('逐章回看保留原文，按旧档第六章分支读回响和结尾，卷外篇四种回应均可重看且不改存档',()=>{
  for(const {id:i,name} of B.roster){
    const t=tales[name],v=B.stories[i];
    for(const branch of [0,1]){
      const {text,state,click,has,data}=visit(i,8,branch);click('tab',1);
      const before=state();click('read',0);
      for(let k=0;k<8;k++){
        if(k)click('#popup [data-a="y-read"][data-id="'+k+'"]');
        const str=text();
        assert.ok(str.includes(v[k].split('·').slice(1).join('·')),name+k);
        assert.ok(str.includes(t.lines[k].replaceAll('|','')),name+k);
        assert.ok(!has('[data-a="y-chapter"]'));
        if(k===5)assert.ok(str.includes(v[8+branch]));
        if(k===6){assert.ok(str.includes(t.turn[branch]));assert.ok(!str.includes(t.turn[1-branch]))}
        if(k===7)assert.ok(str.includes(v[10+branch]));
      }
      click('#popup [data-a="y-extra"]');assert.ok(text().includes(t.extra[1][0]));click('#popup .cross');
      for(let k=0;k<2;k++){
        const part=t.extra[k];click('extra',k);assert.ok(text().includes(part[1]));
        for(const branch of [0,1]){
          click('answer',k*2+branch);
          assert.ok(text().includes(part[3+2*branch]));
          assert.ok(!text().includes(part[5-2*branch]));
          click('#popup [data-a="y-extra"]');
        }
        click('#popup .cross');
      }
      assert.deepEqual(state(),before);assert.deepEqual(G.restore(data[key]).bonds,before.bonds);
    }
  }
});
test('新角色按原条件解锁，初识书信可翻阅，首次选第六章继续正确推进',()=>{
  for(const [sex,on,book] of [['female',false,env.window.YunFriendTales],['male',false,tales],['female',true,tales]]){
    const s=role();G.chooseRole(s,sex);s.romanceTarget=on?'any':'opposite';
    const {click,document,state}=ui({[key]:JSON.stringify(s)}),pop=document.getElementById('popup');
    click('#nav-bonds');click('profile',0);click('meet',0);
    assert.ok(pop.textContent.includes(book.沈清霜.lines[0].split('|')[0]));
    click('chapter',0);assert.equal(state().bonds.people[0].chapter,1);
    click('page',1);assert.ok(document.getElementById('sheet').textContent.includes(book.沈清霜.notes[0]));
  }
  for(const c of [0,2,3,5,7,8]){
    const t=visit(0,c);
    t.click('tab',1);
    for(const k of [0,1]){
      const b=t.document.querySelector('#sheet [data-a="y-extra"][data-id="'+k+'"]');
      assert.equal(!!b.disabled,c<(k?8:3));
    }
    t.click('tab',0);t.click('daily',0);
    assert.equal(t.dialog.querySelectorAll('[data-a="y-ask"]').length,2+(c>=3)+(c>=5)+(c>=8));
    assert.ok(!t.text().includes(tales.沈清霜.talk[5][0]));
  }
  for(const branch of [0,1]){
    const t=visit(0,5);t.click('tab',1);t.click('read',5);t.click('chapter',branch?15:5);
    assert.equal(t.state().bonds.people[0].chapter,6);
    t.click('read',6);assert.ok(t.text().includes(tales.沈清霜.turn[branch]));
  }
});
test('闲聊追问与日常相处按人物展示，追问不再计次、扣道具或加好感',()=>{
  for(const {id,name} of B.roster){
    const t=tales[name],{state,click,text}=visit(id,8,0,true);
    click('daily',0);const before=state();
    assert.equal(before.bonds.people[id].talks,1);
    for(let k=0;k<t.talk.length;k++){
      click('ask',k);assert.ok(text().includes(t.talk[k][1]),name+k);
    }
    click('close');click('daily',0);assert.ok(text().includes(t.talk[0][1]));
    assert.deepEqual(state(),before);click('close');
    for(const [n,k] of [2,3,4,5,6,8,9,10,11].entries()){
      click('daily',k);if(k===5||k===8)click('travel',k*10+1);
      assert.ok(text().includes(t.day[n]),name+' '+k);click('close');
    }
    const p=state().bonds.people[id];assert.equal(p.travels,before.bonds.people[id].travels+2);
    assert.equal(state().bonds.partners[0].petals,1);
  }
});
test('四类礼物、信物、仙府共忆均按道友取词，奖励保持原值',()=>{
  for(const r of B.roster){
    const t=tales[r.name];
    for(const [k,g] of [r.fav,r.like,r.hate,B.gifts.findIndex((_,j)=>![r.fav,r.like,r.hate].includes(j))].entries()){
      const {state,click,text}=visit(r.id),p=state().bonds.people[r.id];
      click('daily',1);click('give',g);assert.ok(text().includes(t.gift[k]));
      assert.equal(state().bonds.people[r.id].points,p.points+B.change(p,B.giftValue(r.id,g)));
    }
    const {click,text,state}=visit(r.id);click('tab',3);
    if(r.id===B.bambooId){
      click('bambooAsk',r.id);assert.ok(text().includes(t.notes[1]));click('bambooYes',r.id);
    }else{
      click('vow',0);click('close');click('vow',1);
      assert.ok(text().includes(t.notes[1]));click('close');click('proposal',r.id);click('vow',2);
    }
    click('close');
    const old=state();old.clock+=8*B.day;
    const q=ui({[key]:JSON.stringify(old)});q.click('#nav-bonds');q.click('page',2);q.click('household',5);
    assert.ok(q.document.getElementById('popup').textContent.includes(t.notes[2]));
    assert.equal(q.state().bonds.partners[0].petals,2);
  }
});
