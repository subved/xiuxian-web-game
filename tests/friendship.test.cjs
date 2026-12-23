'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {G,role,ui,key}=require('./game-ui.cjs'),B=G.Bonds;
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const w={};vm.runInNewContext(readFileSync(path.join(base,'chronicles.js'),'utf8'),{window:w});
const save=s=>({[key]:JSON.stringify(s)}),sheet=p=>p.document.getElementById('sheet'),pop=p=>p.document.getElementById('popup');
const close=p=>p.click('#popup .cross');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const change=p=>{p.click('#app [data-a=settings]');p.click('#popup [data-a=romanceTarget][data-id='+(p.state().romanceTarget==='any'?'opposite':'any')+']');close(p)};
const same=r=>r.female?'female':'male';
const noFlirt=/同榻|私语|恋人|交换信物|赠白玉簪|倾心|约会|情投意合|寄意|灯下遗笺|挚爱|结缘|共炼|寄相思|回应心意|表白|立誓|今夜不走|贴到你胸前|依着你的心跳|勾住你的指头|今日约在这里|你胸前|牵着你|我只领你走|两人共躲的雨|你的位置|替她把松脱的鞋带|你的手掌|你还没走|两人共伞|发梢才好看|舍不得走快|你手心写|一对草环|红着耳根|你来牵我的手|你也来挤挤|我还没想好怎么留你|你舍得等么|你肩上|你掌心余下|今夜有人接|我想你了|红透|脸一红|你会不会再来|在渡口候你|等你的影子|你日常去竹林赴约|两道指痕|情意|♡/;
const offButtons=['bambooAsk','bambooYes','proposal','vow','partner','whispers','whisper','whisperReply','household','separate','confirmSeparate','sideGift','makeSide'];
function checkFriend(el){
  assert.doesNotMatch(el.textContent,noFlirt);
  for(const button of el.querySelectorAll('button[data-a]')){
    const action=button.dataset.a.slice(2),id=Number(button.dataset.id);
    assert.ok(!offButtons.includes(action),action);
    if(action==='tab')assert.notEqual(id,3);
    if(action==='daily')assert.ok(![8,9,10].includes(id));
    if(action==='ask')assert.notEqual(id,5);
    if(action==='side'||action==='sideMore')assert.notEqual(id,1);
    if(action==='secret')assert.notEqual(id,0);
  }
  assert.ok(![...el.querySelectorAll('.yCG')].some(e=>e.style.backgroundPosition==='100% 0'));
}
function oldPartner(r){
  const s=role(80);G.chooseRole(s,same(r));s.xp=0;s.romanceTarget='any';
  const scene=B.meetingFor(r.id);if(scene)s.clears[scene.zone]=1;
  assert.ok(B.meet(s,r.id));const p=s.bonds.people[r.id];
  Object.assign(p,{points:1000,chapter:8,choices:32,ending:5,side:7,hidden:3,travels:4,likes:4095});
  for(const step of r.id===20?[2]:[0,1,2])assert.ok(B.vow(s,r.id,step));
  B.remember(s,3+r.id);p.mood=2;p.where=6;s.romanceTarget='opposite';
  return s;
}
function visit(s,i,load){
  const p=ui(save(s),undefined,0,null,load);
  p.click('#nav-bonds');p.click('profile',i);return p;
}
test('礼物最高偏好只随当前对象切换标签，品茶解锁后两处预览与实际好感增量相同',()=>{
  for(const [sex,on,label] of [['female',false,'最喜欢'],['female',true,'挚爱'],['male',false,'挚爱']]){
    for(const pts of [20,965]){
      const s=role();G.chooseRole(s,sex);s.romanceTarget=on?'any':'opposite';B.meet(s,0);
      const contact=s.bonds.people[0],r=B.roster[0];contact.points=pts;
      const p=visit(s,0);p.click('daily',1);
      assert.ok(!pop(p).textContent.includes(label));close(p);
      p.click('daily',3);close(p);p.click('tab',2);
      const current=p.state().bonds.people[0],delta=B.change(current,30);
      assert.equal(delta,pts===20?30:4);
      assert.ok(sheet(p).textContent.includes('残缺剑谱 · '+label+' +'+delta));
      p.click('tab',0);p.click('daily',1);
      const row=[...pop(p).querySelectorAll('.yRow')].find(el=>el.textContent.includes('残缺剑谱'));
      assert.ok(row.textContent.includes(label+' +'+delta));
      p.click('give',r.fav);assert.equal(p.state().bonds.people[0].points,current.points+delta);
    }
  }
});
test('好友卷册覆盖全名录，屏蔽婚后话题、婚书、共炼、约会、传音及其后续',()=>{
  assert.deepEqual(Object.keys(w.YunFriendTales).sort(),B.roster.map(r=>r.name).sort());
  for(const r of B.roster){
    const a=w.YunFriendTales[r.name],b=w.YunTales[r.name];
    assert.equal(a.lines.length,8);assert.equal(a.turn.length,2);assert.equal(a.extra.length,2);
    assert.equal(a.notes.length,1);assert.equal(a.talk.length,5);assert.equal(a.gift.length,4);
    for(const k of [5,6,7])assert.equal(a.day[k],undefined);
    const content=Object.values(a).flat(2).filter(Boolean);
    for(const t of content){
      assert.doesNotMatch(t,noFlirt);assert.equal(t.split('「').length,t.split('」').length,t);
    }
    for(const text of [b.day[5],b.day[6],b.day[7],...b.notes.slice(1),...b.talk[5]])assert.ok(!content.includes(text));
    assert.ok(b.lines.length===8&&b.day.length===9&&b.talk.length===6&&b.notes.length===3);
    for(const x of a.extra)assert.ok(x.length===6&&x.every(Boolean));
    for(const action of [2,3,4,5,6,11])assert.ok(a.day[({2:0,3:1,4:2,5:3,6:4,11:8})[action]]);
  }
});
test('21 名旧道侣切回好友，逐章读完 168 章、两条分歧、42 则卷外篇及全部回应，回顾不改存档',()=>{
  for(const r of B.roster){
    const {id:i,name}=r,v=w.YunFriendTales[name];
    const s=oldPartner(r),p=visit(s,i),dialog=pop(p);
    checkFriend(sheet(p));assert.ok(!sheet(p).querySelector('.yBar.pink'));
    p.click('tab',1);checkFriend(sheet(p));
    const state=p.state();p.click('read',0);
    for(let k=0;k<8;k++){
      if(k)p.click('#popup [data-a=y-read][data-id="'+k+'"]');
      assert.ok(dialog.textContent.includes(v.lines[k].replaceAll('|','')),name+' '+k);
      if(k===6)assert.ok(dialog.textContent.includes(v.turn[1]));
      checkFriend(dialog);
    }
    close(p);
    s.bonds.people[i].choices=0;
    const other=visit(s,i);other.click('tab',1);other.click('read',6);
    assert.ok(pop(other).textContent.includes(v.turn[0]));checkFriend(pop(other));
    for(const k of [0,1]){
      p.click('extra',k);checkFriend(dialog);
      for(const j of [0,1]){
        p.click('answer',k*2+j);checkFriend(dialog);
        assert.ok(dialog.textContent.includes(v.extra[k][3+2*j]));
        if(!j)p.click('#popup [data-a=y-extra]');
      }
      close(p);
    }
    p.click('archive',i);checkFriend(dialog);close(p);
    for(const k of [0,2]){p.click('side',k);checkFriend(dialog);close(p)}
    p.click('friendGift',1);checkFriend(dialog);close(p);
    p.click('friendPast',0);checkFriend(dialog);close(p);
    p.click('secret',1);checkFriend(dialog);close(p);
    assert.deepEqual(p.state(),state);
  }
});
test('好友普通交谈、追问、日常、赠礼、补游及来信不会借用亲密对白，重开开关恢复原关系',()=>{
  for(const r of B.roster){
    const i=r.id,s=oldPartner(r),b=s.bonds,book=w.YunFriendTales[r.name];
    if(!b.gifts[r.fav])assert.ok(B.craft(s,r.fav));
    for(let k=0;k<10;k++)B.letter(b,i,k,s.clock-1,r.like);
    const p=visit(s,i);
    p.click('page',1);checkFriend(sheet(p));
    assert.ok(sheet(p).textContent.includes(B.ordinaryLetter(s,i)));
    assert.ok(!sheet(p).textContent.includes(r.lines[3]));
    p.click('profile',i);p.click('daily',0);checkFriend(pop(p));
    for(let q=0;q<5;q++){
      p.click('ask',q);checkFriend(pop(p));
      assert.ok(pop(p).textContent.includes(book.talk[q][1]));
    }
    close(p);
    for(const [action,k] of [[2,0],[3,1],[4,2],[5,3],[6,4],[11,8]]){
      p.click('daily',action);checkFriend(pop(p));
      if(action===5)p.click('travel',55);
      checkFriend(pop(p));assert.ok(pop(p).textContent.includes(book.day[k]));close(p);
    }
    p.click('daily',1);checkFriend(pop(p));p.click('give',r.fav);
    checkFriend(pop(p));assert.ok(pop(p).textContent.includes(book.gift[0]));close(p);
    assert.equal(p.state().bonds.memories[3+i],1);
    toggleAndCheck(p,i);
    const c=b.people[i];c.side=3;c.travels=0;c.acts=32;
    for(let j=0;j<6;j++){
      const copy=structuredClone(s),line=B.continueSide(copy,i,2,j);
      assert.ok(line);assert.doesNotMatch(line,noFlirt);
      c.acts=0;assert.ok(B.act(structuredClone(s),i,5,j).includes(line));c.acts=32;
    }
  }
  function toggleAndCheck(p,i){
    const before=p.state().bonds;
    change(p);assert.ok(sheet(p).querySelector('[data-a=y-whispers]'));
    p.click('whispers',i);assert.match(pop(p).textContent,/枕边私语/);close(p);
    change(p);checkFriend(sheet(p));assert.deepEqual(p.state().bonds,before);
  }
});
test('秘境初遇的六段正文与全部回应成套切换，原剧情和好友剧情可反复切换',()=>{
  for(const {id:i} of B.firstMeetings.slice(1)){
    const r=B.roster[i],p=visit(oldPartner(r),i),before=p.state();
    for(const [step,on] of [false,true,false].entries()){
      if(step)change(p);
      const text=(on?w.YunMeetings:w.YunFriendMeetings)[r.name];
      assert.equal(p.state().romanceTarget,on?'any':'opposite');
      for(const j of [0,1]){
        p.click('intro',i);assert.ok(pop(p).textContent.includes(text.story.replaceAll('|','')));
        if(!on)checkFriend(pop(p));
        p.click('introReply',i*2+j);assert.ok(pop(p).textContent.includes(text.replies[j][1].replaceAll('|','')));
        if(!on)checkFriend(pop(p));close(p);
      }
    }
    assert.deepEqual(p.state(),before);
  }
});
test('好友卷册加载失败时，许青筠的来信和回复没有亲昵兜底，重试后正确选中好友版',async()=>{
  const r=B.roster[20],s=oldPartner(r);let online=false;
  const p=visit(s,r.id,()=>online);await flush();
  p.click('page',1);checkFriend(sheet(p));
  assert.doesNotMatch(sheet(p).textContent,/只领你走/);
  p.click('profile',r.id);p.click('daily',1);p.click('give',r.fav);checkFriend(pop(p));close(p);
  online=true;p.click('retryBooks');await flush();
  p.click('tab',1);p.click('read',0);
  assert.ok(pop(p).textContent.includes(w.YunFriendTales[r.name].lines[0].replaceAll('|','')));
});
test('三位同伴的战后短笺与两种回复均有独立好友文本，不改变选择和续写状态',()=>{
  for(const [k,i] of B.featured.entries())for(const reply of [0,1]){
    const s=oldPartner(B.roster[i]);B.remember(s,k);
    const p=visit(s,i);p.click('letter',k);checkFriend(pop(p));
    const intro=pop(p).textContent;
    p.click('reply',2*k+reply);checkFriend(pop(p));close(p);
    p.click('daily',5);p.click('travel',50);checkFriend(pop(p));close(p);
    assert.equal(p.state().bonds.memories[k],4+reply);
    assert.equal(p.state().bonds.memories[B.featured.length+i],1);
    const before=p.state().bonds;
    p.click('letter',k);checkFriend(pop(p));const done=pop(p).textContent;close(p);
    change(p);p.click('letter',k);assert.notEqual(pop(p).textContent,done);close(p);
    change(p);p.click('letter',k);assert.equal(pop(p).textContent,done);assert.notEqual(done,intro);
    assert.deepEqual(p.state().bonds,before);
  }
});
test('旧档同队加成照常生效，合击名、自动合击、旧战报与恋爱对象设置同步',()=>{
  const s=oldPartner(B.roster[0]);assert.ok(B.join(s,0));
  assert.ok(B.begin(G,s,0,6,0,true));const m=s.bonds.raid;
  assert.equal(m.pair,-2);m.charge=3;
  const original=structuredClone(s);original.romanceTarget='any';
  for(const state of [s,original])assert.ok(B.turn(G,state));
  const old=original.bonds.raid;
  assert.ok(old.logs.some(msg=>msg.includes('同心共命')));
  assert.ok(m.logs.some(msg=>msg.includes('同袍协力')));
  assert.deepEqual({...m,logs:[]},{...old,logs:[]});
  original.romanceTarget='opposite';
  const p=ui(save(original));p.click('#nav-zones');p.click('page',3);
  assert.match(sheet(p).textContent,/同袍协力/);p.click('page',7);
  for(const shown of [false,true,false]){
    if((p.state().romanceTarget==='any')!==shown)change(p);
    for(const selector of ['.yLog','#yComboLabel']){
      const label=sheet(p).querySelector(selector).textContent;
      assert.equal(label.includes('同袍协力'),!shown);
      assert.equal(label.includes('同心共命'),shown);
    }
  }
  assert.deepEqual(p.state().bonds.raid,old);
});
test('同一角色在不同好感阶段、四种心境和八种行踪下，档案及首次来信按当前关系取词',()=>{
  for(const r of B.roster){
    const i=r.id,s=oldPartner(r),c=s.bonds.people[i];
    for(const [points,chapter] of [[20,0],[110,3],[200,3],[500,5],[700,6],[800,7],[1000,8]]){
      Object.assign(c,{points,chapter});
      const description=B.relationText(s,i);
      assert.ok(description&&!r.lines.slice(1).includes(description));
      assert.doesNotMatch(description,noFlirt);
      assert.doesNotMatch(B.relationTitle(s,i),noFlirt);
      for(let k=0;k<6;k++){c.talks=k;assert.doesNotMatch(B.talk(s,i),noFlirt)}
    }
    for(let where=0;where<8;where++){
      c.where=where;c.mood=where%4;
      const p=visit(s,i);
      assert.doesNotMatch(sheet(p).querySelector('.yBio').textContent,/牵挂|在渡口候你|倾心|情投意合|道侣/);
    }
  }
});
test('同一角色四种赠礼回应均取好友版，礼物仍能正常交付',()=>{
  for(const r of B.roster){
    const i=r.id,s=oldPartner(r);
    const others=B.gifts.findIndex((_,k)=>![r.fav,r.like,r.hate].includes(k));
    for(const [n,g] of [r.fav,r.like,r.hate,others].entries()){
      if(!s.bonds.gifts[g])assert.ok(B.craft(s,g));
      const p=visit(s,i);p.click('daily',1);p.click('give',g);
      assert.ok(pop(p).textContent.includes(w.YunFriendTales[r.name].gift[n]));
      assert.equal(p.state().bonds.gifts[g],s.bonds.gifts[g]-1);checkFriend(pop(p));
    }
  }
});

test('21 位同性好友从首读到两路结局，支线、隐事与后日谈沿用同一版内容',()=>{
  const labels={11:'在旧庙重排灯位',13:'记下街坊的晨课',18:'分守两处引潮口'};
  for(const r of B.roster)for(const branch of [0,1]){
    const i=r.id,s=role(80);s.xp=0;G.chooseRole(s,same(r));s.romanceTarget='opposite';
    const scene=B.meetingFor(i);if(scene)s.clears[scene.zone]=1;
    assert.ok(B.meet(s,i));
    Object.assign(s.bonds.people[i],{points:1000,travels:3,talks:2,sent:1<<r.fav});
    const p=visit(s,i),dialog=pop(p),book=w.YunFriendTales[r.name];
    const choice=branch&&labels[i]||B.stories[i][8+branch];
    p.click('tab',1);
    function take(cmd,id){
      p.click(cmd,id);assert.ok(dialog.open,r.name+cmd);checkFriend(dialog);
      const line=dialog.querySelector('.yVoice p,.yHint').textContent;
      close(p);return line;
    }
    const side=['side','friendGift','side'],past=['friendPast','secret'],lines=[];
    for(let chapter=0;chapter<8;chapter++){
      p.click('read',chapter);checkFriend(dialog);
      const body=dialog.textContent;
      assert.ok(body.includes(book.lines[chapter].replaceAll('|','')),r.name+chapter);
      if(chapter===5){
        const buttons=[...dialog.querySelectorAll('[data-a=y-chapter]')];
        assert.equal(buttons.length,2);
        assert.equal(buttons[branch].textContent,choice);
      }
      if(chapter===6){
        assert.ok(body.includes('此前 · '+choice));
        assert.ok(body.includes(book.turn[branch]));
      }
      if(chapter===7)assert.match(body,/收录全卷 · 完结/);
      p.click('chapter',chapter===5?5+10*branch:chapter);
      if(chapter>=1&&chapter<=3)lines.push(take(side[chapter-1],chapter-1));
      if(chapter===4)lines.push(take(past[0],0));
    }
    lines.push(take(past[1],1));
    const before=p.state(),f=before.bonds.people[i];
    assert.deepEqual([f.chapter,f.side,f.hidden,f.ending,f.choices],[8,7,3,5,branch<<5]);
    assert.deepEqual([...side.map(take),...past.map(take)],lines);
    p.click('read',5);checkFriend(dialog);assert.ok(dialog.textContent.includes('你的选择 · '+choice));close(p);
    p.click('archive',i);checkFriend(dialog);assert.ok(dialog.textContent.includes(lines[4]));close(p);
    p.click('extra',1);checkFriend(dialog);p.click('answer',2+branch);checkFriend(dialog);
    assert.ok(dialog.textContent.includes(book.extra[1][3+2*branch]));close(p);
    assert.deepEqual(p.state(),before);
    if(labels[i]&&branch){
      change(p);p.click('read',5);assert.ok(dialog.textContent.includes(B.stories[i][9]));close(p);
      p.click('read',6);assert.ok(dialog.textContent.includes(w.YunTales[r.name].turn[1]));close(p);
      change(p);p.click('read',6);assert.ok(dialog.textContent.includes('此前 · '+choice));close(p);
      assert.deepEqual(p.state(),before);
    }
  }
});
test('好友传记分别核对简介、分歧、旧事和卷外篇，不让主文之外的旧措辞重新出现',async()=>{
  const cases=[
    [6,'side',0,'松针','比耳语更轻'],[7,'extra',1,'悬赏','铺盖'],
    [11,'read',5,'点名','黑暗中她请你喊她一声'],[11,'friendGift',1,'经手人','随身的字帖'],
    [13,'side',2,'两张梦签','轻声唤她'],[13,'read',5,'街坊的晨课','陪她记住'],
    [15,'extra',0,'替街坊赢一锅','雨夜借宿'],[17,'secret',1,'把自己也算上','也救救你'],
    [18,'read',6,'回鼓','宽袖替你'],[19,'extra',1,'看水势','两只缺口碗'],
    [20,'read',0,'旧图','给你敷药']
  ];
  for(const [i,action,id,expected,previous] of cases){
    const s=oldPartner(B.roster[i]);
    for(const unavailable of [false,true]){
      if(unavailable&&(action==='extra'||action==='friendGift'||(action==='read'&&id===6)))continue;
      const p=visit(s,i,unavailable?()=>false:undefined);
      if(unavailable)await flush();
      p.click('tab',1);p.click(action,id);checkFriend(pop(p));
      const t=pop(p).textContent;
      assert.ok(t.includes(expected)&&!t.includes(previous),t);
    }
  }
});
