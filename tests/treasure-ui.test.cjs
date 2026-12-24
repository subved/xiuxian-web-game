'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const {X,Furnace:F}=G;
const selector=(k,id)=>'[data-a="x-'+k+'"]'+(id==null?'':'[data-id="'+id+'"]');
function setup(id=4){
  const s=role(80),a=s.paths;
  a.artOwned.fill(true);a.artifact=id;a.artLv=10;
  a.essence=66000;a.wisdom=5000;
  return s;
}
function open(s,bag=false){
  const p=ui({[key]:JSON.stringify(s)}),get=id=>p.document.getElementById(id);
  const use=(k,id)=>p.click(selector(k,id));
  p.click(bag?'#nav-bag':'#nav-journey');
  if(!bag)use('go',3);
  return {...p,use,sheet:get('sheet'),pop:get('popup'),get,close:()=>p.click('#popup [data-a=close]')};
}
test('九境十宝 · 原式和夺法预览、寻宝入口、千机匣器影与共炼',()=>{
  const start=role(0);
  start.clears[0]=3;start.equip[0]={...G.makeGear(start,0,0,1,()=>.52),forge:1};
  const a=open(start);
  assert.equal(a.sheet.querySelectorAll('.artTab').length,10);
  assert.match(a.sheet.querySelector('.artForms').textContent,/筑基一重可升阶/);
  assert.match(a.sheet.querySelector('.formLine p').textContent,/11% → 13% → 15%/);
  assert.match(a.sheet.textContent,/领取并出战/);
  a.use('claimTreasure',0);
  assert.equal(a.state().paths.artifact,0);
  a.use('bookTab',1);assert.match(a.sheet.textContent,/十宝共炼/);
  const p=open(setup(5));
  assert.equal(p.sheet.querySelectorAll('.artTab .relicNew').length,6);
  for(const id of X.order){
    p.use('previewArt',id);
    assert.match(p.sheet.querySelector('.artStage').textContent,new RegExp(X.treasures[id][0]));
    assert.doesNotMatch(p.sheet.textContent,/NaN|undefined|山河图/);
    for(const [title] of X.forms[id])assert.ok(p.sheet.querySelector('.artForms').textContent.includes(title));
  }
  p.use('previewArt',5);p.use('shadow',2);p.use('shadow',6);
  assert.deepEqual(p.state().paths.relicBook.shadows,[2,2]);
  assert.match(p.sheet.querySelector('.artStage').textContent,/佩回血/);
  p.use('bookTab',1);p.use('findArt',4);assert.match(p.sheet.textContent,/普攻回合减伤 14%/);
});
test('问心可重试，只有明确确认后才扣认主、化形费用，关闭和延迟点击都不重复扣',()=>{
  const s=setup(),p=open(s);
  p.use('askHeart',4);p.use('inquire',8);assert.match(p.pop.textContent,/试演未过/);
  assert.equal(p.state().paths.relicBook.passed[4],false);
  p.use('askHeart',4);p.use('inquire',9);assert.match(p.pop.textContent,/问心通过/);
  assert.equal(p.state().paths.essence,s.paths.essence);
  p.use('askAwaken',4);assert.match(p.pop.textContent,/40 器韵和 24 心得/);
  p.close();p.use('relicOK');
  assert.equal(p.state().paths.spirits[4],false);
  p.use('askAwaken',4);p.use('relicOK');p.use('relicOK');
  const after=p.state().paths;
  assert.equal(after.spirits[4],true);assert.equal(after.essence,s.paths.essence-40);
  assert.equal(after.wisdom,s.paths.wisdom-24);
  p.use('showShape',4);assert.match(p.pop.textContent,/10,000 器韵/);p.close();
  assert.equal(p.state().paths.relicBook.skins[4],false);
  p.use('showShape',4);p.use('relicOK');p.use('relicOK');
  assert.equal(p.state().paths.essence,after.essence-10000);
  assert.ok(p.sheet.querySelector('.artHalo .relic4.shaped'));
  const t=G.restore(JSON.stringify(p.state()));assert.equal(t.paths.relicBook.skins[4],true);
  assert.equal(G.start(t,0),'');assert.equal(t.run.fighter.kit.skin,true);
});
test('行囊可开启、暂停自动回收，规则生效时不追溯，已有装备分开预览',()=>{
  const s=setup(),a=s.paths;
  a.essence=0;
  for(let i=0;i<18;i++)s.bag.push(G.makeGear(s,0,i%4,i%2,()=>.48));
  for(const g of s.bag)g.mark=1;
  const p=open(s,true);
  assert.match(p.sheet.textContent,/自动回收.*已暂停/);
  p.use('furnace');p.use('configure');
  assert.match(p.pop.textContent,/灵纹装备回收.*暂停时只保存设置.*行囊「分解多余」/s);
  p.use('ruleMode',2);p.use('ruleBit',2);
  p.get('ruleAmount').value='-8';p.use('relicOK');
  assert.ok(p.pop.open);assert.equal(p.state().paths.furnace.mode,0);
  p.use('ruleNext');assert.equal(Number(p.get('ruleAmount').value),X.nextEssence(a));
  p.get('ruleAmount').value='3';p.use('relicOK');
  const t=p.state(),f=t.paths.furnace;
  assert.deepEqual([f.mode,f.mask,f.target],[2,7,3]);assert.equal(t.bag.length,s.bag.length);
  const before=F.preview(t);
  p.use('previewBag');assert.ok(before.sold>0&&before.fed>0);
  assert.ok(p.pop.textContent.includes('含灵纹 '+before.ids.length+' 件'));
  assert.match(p.pop.textContent,/吞噬.*查看明细/s);
  p.close();p.use('relicOK');assert.equal(p.state().bag.length,s.bag.length);
  p.use('previewBag');p.use('relicOK');
  assert.equal(p.state().bag.length,s.bag.length-before.ids.length);
  assert.equal(p.state().paths.essence,before.essence);
  p.use('configure');p.use('ruleMode',0);p.use('relicOK');
  const paused=p.state().paths.furnace;
  assert.deepEqual([paused.mode,paused.mask,paused.target],[0,7,3]);
  p.use('teachAsk');p.use('relicOK');assert.ok(p.state().paths.furnace.trained);
  p.click('[data-a=bag]');assert.match(p.sheet.textContent,/乾坤行囊/);
});
test('普通回收的研究机会可自选一式与补习另一式，战帖明确同意后生效',()=>{
  const s=setup(),f=s.paths.furnace;
  f.seen.fill(true);f.credits=f.rounds=2;
  const p=open(s);
  p.use('sourceOf',7);p.use('studyAsk',15);
  assert.match(p.pop.textContent,/1,500 器韵、24 心得/);
  p.use('relicOK');assert.equal(p.state().paths.furnace.credits,1);
  p.use('studyAsk',14);assert.match(p.pop.textContent,/不再扣除/);p.use('relicOK');
  p.use('form',13);assert.equal(p.state().paths.relicBook.forms[4],1);
  assert.equal(p.state().paths.essence,s.paths.essence-1500);
  p.use('source',9);p.use('warAsk',19);
  assert.match(p.pop.textContent,/150%.*75%/);p.close();
  assert.equal(p.state().paths.furnace.war,-1);
  p.use('warAsk',19);p.use('relicOK');p.use('bookTab',3);
  assert.equal(p.state().paths.furnace.war,19);
  assert.match(p.sheet.textContent,/本炉迎战.*烛九阴/);
});
test('夺法来源可前往秘境、世界首领，不直接开战或扣次',()=>{
  const p=open(setup(0));
  p.use('sourceOf',0);p.click('[data-a=zone][data-id="0"]');
  assert.match(p.pop.textContent,/青竹林/);assert.ok(!p.state().run);
  p.close();p.use('source',6);p.click('[data-a=y-pickWorld][data-id="1"]');
  assert.equal(p.sheet.querySelector('.yWorld').dataset.boss,'1');
  assert.match(p.sheet.textContent,/深海魔蛟/);assert.equal(G.Bonds.worldRemaining(p.state()),3);
});
test('行囊取回受保护暂存，战帖战报仅显示纯文本',()=>{
  const s=setup(),f=s.paths.furnace;
  const gear=G.makeGear(s,0,0,4,()=>.42);
  f.held.push(gear);
  f.last={name:F.list[0].name,turns:3,win:true,stones:120,log:['<img id="untrusted">收炉']};
  const p=open(s,true);
  p.use('takeHeld');
  assert.equal(p.state().paths.furnace.held.length,0);assert.equal(p.state().bag[0].id,gear.id);
  p.use('furnace');p.use('warLog');assert.equal(p.pop.querySelector('#untrusted'),null);
  assert.match(p.pop.textContent,/收炉/);
});

test('自动回收仅设置灵纹，强化装备由行囊处理，取消、保存和预览不会改动手动分解规则',()=>{
  const s=setup();
  s.equip=G.slots.map((_,i)=>G.makeGear(s,9,i,4,()=>.5));
  const spare=props=>Object.assign(G.makeGear(s,0,0,1,()=>.5),props);
  const mark=spare({mark:2}),both=spare({mark:1,forge:4}),forged=spare({forge:3,forgeFails:1});
  s.bag.push(mark,both,forged);
  s.recycleRules={includeMarked:false,includeForged:true};
  const p=open(s,true),rule=()=>p.pop.querySelector(selector('ruleFlag',0)).getAttribute('aria-pressed');
  p.use('furnace');p.use('configure');
  assert.equal(rule(),'true');assert.equal(p.pop.querySelector(selector('ruleFlag',1)),null);
  p.use('ruleMode',1);p.use('ruleFlag',0);p.close();
  p.use('configure');assert.equal(rule(),'true');
  p.use('ruleMode',1);p.use('ruleFlag',0);p.use('relicOK');
  assert.match(p.sheet.textContent,/保留灵纹装备 · 保留强化装备/);
  assert.deepEqual(p.state().bag,s.bag);
  p.use('configure');assert.equal(rule(),'false');p.close();
  p.use('previewBag');assert.match(p.pop.textContent,/暂无符合规则/);p.close();
  p.use('configure');p.use('ruleFlag',0);p.use('relicOK');
  p.use('previewBag');assert.match(p.pop.textContent,/拟处理 1 件.*含灵纹 1 件/s);
  p.use('relicOK');assert.deepEqual(p.state().bag,[both,forged]);
  assert.deepEqual(p.state().recycleRules,s.recycleRules);
});

test('招式按本阶和下一阶展示实效，十阶认主示例折叠，固定招式单独注明',()=>{
  const s=setup(0),a=s.paths;
  a.artLv=9;a.spirits[0]=true;a.relicBook.passed[0]=true;
  const p=open(s),forms=()=>p.sheet.querySelectorAll('.formLine p').map(el=>el.textContent);
  assert.match(p.sheet.querySelector('.artForms .artHeading').textContent,/9 阶 → 10 阶 · 已认主/);
  assert.ok(!p.sheet.querySelector('.artForms details').hasAttribute('open'));
  assert.match(forms()[0],/112% → 120%/);
  assert.match(forms()[1],/201% → 216%.*77% → 84%/);
  assert.match(forms()[2],/402% → 432%/);
  p.use('previewArt',9);
  assert.match(forms()[2],/固定效果.*20%/);assert.doesNotMatch(forms()[2],/→/);
  assert.equal(p.state().paths.artLv,9);
});

test('灵宠协战预估以半点显示，本级和下级都按真实倍率计算，预览不改存档',()=>{
  const s=role(80),a=s.paths;
  a.eggs[0]=1;X.act(s,'hatch',0,()=>.5);
  Object.assign(a.pets[0],{power:80,growth:110,evo:true,lv:20});
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');p.click(selector('go',2));
  assert.match(p.document.querySelector('.petTrain').textContent,/约 66\.5% → 下级 约 68%/);
  assert.equal(p.state().paths.pets[0].lv,20);
  assert.ok(Math.abs(X.combatKit(p.state()).pet-.6656)<1e-10);
});

test('化神预览标明万魂幡追击跳档和重复佩影的下次生效阶位',()=>{
  const s=setup(3),a=s.paths;
  s.lv=36;a.artLv=4;a.deeds[3]=10;
  const p=open(s);
  assert.match(p.sheet.querySelector('.artStage').textContent,/零魂 60%，当前 61%。20 魂不变，30 魂升至 62%/);
  assert.equal(p.state().paths.deeds[3],10);
  a.artLv=2;a.artifact=5;a.spirits[5]=a.relicBook.passed[5]=true;
  a.relicBook.shadows=[2,2];
  const q=open(s);
  assert.match(q.sheet.querySelector('.formLine p').textContent,/3\.5%（4 阶 4%）.*2\.5%（4 阶 3%）/);
  assert.deepEqual(q.state().paths.relicBook.shadows,[2,2]);
  assert.equal(q.state().paths.artLv,2);
});

test('灵宠培养一次显示实际连升及剩余经验，未出战也可预览，抵达上限即停',()=>{
  const s=role(0),x=s.paths;
  x.eggs[0]=1;X.act(s,'hatch',0,()=>.5);X.act(s,'deploy',0);
  const p=ui({[key]:JSON.stringify(s)}),train=()=>p.document.querySelector('.petTrain').textContent;
  p.click('#nav-journey');p.click(selector('go',2));
  assert.equal(p.state().paths.companion,-1);
  assert.match(train(),/培养一次 → 3 级 · 经验 25 \/ 75，协战/);
  assert.equal(p.state().paths.pets[0].lv,1);
  for(const [lv,xp] of [[3,25],[4,50],[5,50]]){
    assert.ok(train().includes('培养一次 → '+lv+' 级 · 经验 '+xp+' / '+lv*25));
    p.click(selector('feed',0));
    const pet=p.state().paths.pets[0];
    assert.deepEqual([pet.lv,pet.xp],[lv,xp]);
  }
  assert.ok(p.document.querySelector(selector('feed',0)).disabled);
  assert.doesNotMatch(train(),/培养一次/);
});
