'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {G,key,role,ui}=require('./game-ui.cjs');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const start=s=>ui({[key]:JSON.stringify(s)});
const go=(p,a,id,root='#sheet')=>p.click(root+' [data-a="'+a+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
const find=(p,selector)=>p.document.querySelector(selector);

function help(p,topic,rule){
  const before=p.state(),sheet=find(p,'#sheet'),markup=sheet.innerHTML;
  const button=find(p,'#sheet .panelHelp');
  assert.ok(button,topic);
  assert.equal(button.dataset.id,topic);
  p.click('#sheet .panelHelp');
  assert.equal(find(p,'#popup').dataset.page,'guide');
  const current=find(p,'#popup details[open]');
  assert.equal(current.dataset.topic,topic);
  assert.match(current.textContent,rule);
  assert.doesNotMatch(find(p,'#popup').textContent,/NaN|undefined|\[object Object\]/);
  p.click('#popup .cross');
  assert.equal(sheet.innerHTML,markup);
  assert.deepEqual(p.state(),before);
}

test('青云剑宗独立立绘覆盖择师、师承详情、宗门事务，主角沿用原头像',()=>{
  const css=readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(css,/\.master\.m0\s*\{[^}]*master-qingyun\.webp[^}]*background-size:\s*cover/);
  assert.match(css,/\.sprite\.s0\s*\{[^}]*wanderer\.webp/);
  const pic=readFileSync(path.join(root,'art/master-qingyun.webp'));
  assert.equal(pic.subarray(8,12).toString(),'WEBP');
  assert.ok(!pic.equals(readFileSync(path.join(root,'art/wanderer.webp'))));
  const p=start(role());
  p.click('#nav-sect');
  assert.equal(p.document.querySelectorAll('.school .master').length,5);
  assert.ok(find(p,'.school .master.m0'));
  go(p,'school',0);
  assert.ok(find(p,'#popup .schoolIntro .master.m0'));
  go(p,'join',0,'#popup');
  p.click('#nav-journey');go(p,'sect');go(p,'x-go',7);
  assert.ok(find(p,'#sheet .master.m0.elderFace'));
  assert.match(find(p,'#sheet').textContent,/每组 5 枚同种丹药，换取 10 贡献/);
  assert.doesNotMatch(find(p,'#sheet').textContent,/精英材料掉率/);
  help(p,'school',/首领给 2 至 11 贡献/);
});

test('玩法目录分六类，28 个主题均可单独查阅，返回时保留分类',()=>{
  const p=start(role(8));
  p.click('#app [data-a=settings]');go(p,'guide',undefined,'#popup');
  const all=()=>Array.from(p.document.querySelectorAll('#popup .guideTabs button'));
  assert.deepEqual(all().map(b=>b.textContent),['修行','养成','装备','历练','组队','仙缘']);
  const topics=new Set();
  for(const button of all()){
    go(p,'guideIndex',button.dataset.id,'#popup');
    assert.equal(all().filter(b=>b.getAttribute('aria-pressed')==='true').length,1);
    assert.equal(find(p,'#popup details'),null);
    for(const link of p.document.querySelectorAll('#popup .guideList button')){
      go(p,'guide',link.dataset.id,'#popup');
      const item=find(p,'#popup details[open]');
      assert.equal(item.dataset.topic,link.dataset.id);
      assert.equal(p.document.querySelectorAll('#popup details[data-topic]').length,1);
      assert.equal(p.document.querySelectorAll('#popup details[open]').length,1);
      assert.ok(item.querySelector('summary').textContent);
      assert.ok(item.querySelectorAll('p').length>=2);
      assert.doesNotMatch(item.textContent,/NaN|undefined|\[object Object\]/);
      if(item.dataset.topic==='zones')assert.doesNotMatch(item.textContent,/配装试算|试算配装|每档十轮|模拟秘境/);
      if(['party','boss','hunt','wall'].includes(item.dataset.topic))assert.equal(button.textContent,'组队');
      if(item.dataset.topic==='duo'){
        assert.equal(button.textContent,'历练');assert.match(item.textContent,/邀请随行.*自动远征.*战报/s);
      }
      if(item.dataset.topic==='study')assert.match(item.textContent,/前两格相克.*法术额外直伤 \+10%.*灼烧不计/);
      if(item.dataset.topic==='party')assert.match(item.textContent,/护卫主角或护卫危者.*基础伤害按 90%.*防御的 70%/);
      if(item.dataset.topic==='relic')assert.match(item.textContent,/两仪.*直伤 \+8%.*星轨.*直伤 \+20%.*回复最大气血的 2%/s);
      topics.add(item.dataset.topic);
      go(p,'guideIndex',item.dataset.topic,'#popup');
      assert.equal(find(p,'#popup .guideTabs [aria-pressed=true]').textContent,button.textContent);
    }
  }
  assert.ok(topics.has('wild'));
  assert.ok(topics.has('wall'));
  assert.ok(topics.has('duo'));
  assert.ok(topics.has('atlas'));assert.ok(topics.has('stone'));assert.equal(topics.size,28);
});

test('仙缘分类可查相识与传记，山河图说明覆盖实际行程与互动条件',()=>{
  const p=start(role(0)),before=p.state();
  const {travel}=require(path.join(root,'atlas-data.js'));
  p.click('#app [data-a=settings]');go(p,'guide',undefined,'#popup');
  go(p,'guideIndex','bonds','#popup');
  go(p,'guide','bonds','#popup');
  assert.equal(find(p,'#popup details[open]').dataset.topic,'bonds');
  go(p,'guideIndex','bonds','#popup');
  go(p,'guideIndex','idle','#popup');
  assert.equal(find(p,'#popup .guideTabs [aria-pressed=true]').textContent,'修行');
  go(p,'guide','passes','#popup');
  assert.match(find(p,'#popup details[open]').textContent,/回雁驿.*24 种.*三关鼎盛/s);
  go(p,'guide','atlas','#popup');
  const atlas=find(p,'#popup details[data-topic=atlas]');
  assert.equal(atlas.querySelector('summary').textContent,'山河图与仙缘行踪');
  assert.match(atlas.textContent,/仙缘录.*万象.*地点.*搜索.*图层.*点头像.*寻人.*行踪/);
  assert.doesNotMatch(atlas.textContent,/问路|试推演|路线规划|地方消息/);
  assert.ok(atlas.textContent.includes(travel.characters.length+' 位道友'));
  assert.ok(atlas.textContent.includes('每 '+travel.periodSeconds/3600+' 小时走一站'));
  assert.ok(atlas.textContent.includes('停留 '+travel.restSeconds/3600+' 小时'));
  assert.ok(atlas.textContent.includes('赶路 '+(travel.periodSeconds-travel.restSeconds)/3600+' 小时'));
  assert.match(atlas.textContent,/错峰.*离线.*不写入存档/);
  assert.match(atlas.textContent,/交谈、赠礼.*赶路时.*境界.*首通.*传记.*仙缘录/);
  assert.match(atlas.textContent,/共用日常次数.*消耗礼物.*换站不会重置.*没有额外奖励/);
  p.click('#popup .cross');assert.deepEqual(p.state(),before);
});

const giftRows=p=>Array.from(p.document.querySelectorAll('#popup .guideGifts tbody tr'),
  row=>Array.from(row.querySelectorAll('th,td'),cell=>cell.textContent));

test('玩法介绍可查全部 21 位道友的最喜欢礼物和制作材料，未结识也可查，不更改存档',()=>{
  const B=G.Bonds,p=start(role(0)),before=p.state();
  p.click('#app [data-a=settings]');go(p,'guide',undefined,'#popup');
  go(p,'guideIndex','bonds','#popup');
  go(p,'guide','gifts','#popup');
  const entry=find(p,'#popup .guideChapters details');
  assert.equal(entry.dataset.topic,'gifts');
  assert.equal(entry.querySelector('summary').textContent,'最喜欢的礼物');
  assert.match(entry.textContent,/第一条隐事.*第五章.*三条支线/);
  const rows=giftRows(p);
  assert.equal(rows.length,21);
  for(const {name,id,fav} of B.roster){
    assert.equal(B.giftValue(id,fav),Math.max(...B.gifts.map((_,k)=>B.giftValue(id,k))));
    assert.deepEqual(rows[id],[name,B.gifts[fav],B.costName[B.giftKeys[fav]]+' ×'+B.giftCost[fav],'未结识']);
  }
  p.click('#popup .cross');assert.deepEqual(p.state(),before);
});

test('仙缘玩法表使用隐事的实际送礼记录，品茶和赠送悟道茶不能代替给许青筠送溪山图',()=>{
  const B=G.Bonds,i=B.bambooId,{fav,like}=B.roster[i];
  for(const on of [false,true]){
    const s=role(8);s.clears[0]=1;s.romanceTarget=on?'any':'opposite';
    assert.ok(B.meet(s,i));assert.ok(B.act(s,i,3));
    assert.ok(B.bit(s.bonds.people[i].likes,fav));
    if(on)assert.ok(B.give(s,i,like));
    const p=start(s);p.click('#nav-bonds');p.click('profile',i);
    const check=status=>{
      const before=p.state();
      p.click('#sheet .panelHelp');
      go(p,'guide','gifts','#popup');
      assert.deepEqual(giftRows(p)[i],['许青筠','溪山图','灵石 ×50',status]);
      p.click('#popup .cross');assert.deepEqual(p.state(),before);
    };
    check('未送过');
    if(!on){
      p.click('daily',1);p.click('give',fav);p.click('#popup .cross');
      check('已送过');
    }
  }
});

test('点击玩法自动定位对应页签，保留库存、配方、收成倒计时及失败警告',()=>{
  const s=role(25);s.clears[0]=1;s.paths.build[3]=2;s.paths.cores[0]=13;
  const p=start(s);
  for(const [nav,topic,hint] of [
    ['zones','zones',/战败后保留/],['sect','school',/逆天改命.*炼气 1、筑基 300、金丹 800、元婴 1,500、化神 3,000、炼虚 6,000、合体 10,000、大乘 15,000、渡劫 20,000/],['spells','study',/两个主动位.*筑基解锁第三格/],['bag','bag',/300 个装备格/]
  ]){
    p.click('#nav-'+nav);
    help(p,topic,hint);
  }
  go(p,'filter',4);help(p,'relic',/前六境精魄/);
  p.click('#nav-journey');go(p,'x-go',1);go(p,'x-go',6);
  assert.equal(find(p,'#nav-journey').getAttribute('aria-current'),'true');
  help(p,'study',/主修心法.*免费运转.*五门各自.*八重/s);
  p.click('#nav-zones');go(p,'x-go',8);help(p,'tower',/每周一/);
  for(const [i,topic,rule] of [[1,'farm',/灵田与灵矿/],[2,'pets',/4%/],[3,'treasure',/十条任务/]]){
    p.click('#nav-journey');go(p,'x-go',i);
    help(p,topic,rule);
  }
  p.click('#nav-journey');go(p,'x-forgeTab',0);
  assert.match(find(p,'#sheet').textContent,/失败会损耗材料/);
  help(p,'forge',/洗练只替换/);
  go(p,'x-forgeTab',1);
  assert.match(find(p,'#sheet').textContent,/精魄总计 13 枚/);
  help(p,'relic',/每件需玄铁 600 至 4,800 份/);
  p.click('#nav-journey');go(p,'pills');
  go(p,'pillTab',1);
  assert.match(find(p,'#sheet').textContent,/开炉失败会损耗材料/);
  assert.doesNotMatch(find(p,'#sheet').textContent,/分别持续/);
  help(p,'alchemy',/10、20、30 分钟/);
  go(p,'pillTab',2);go(p,'x-autoBrew',1);
  assert.ok(find(p,'#harvestClock'));
  help(p,'alchemy',/先收灵草，再炼丹/);
});

test('仙缘与组队分别按相处、结缘、队伍和首领显示规则，确认挑战仍提示扣次',()=>{
  const s=role(35);G.chooseRole(s,'male');G.Bonds.meet(s,0);
  const friend=s.bonds.people[0];friend.points=350;friend.chapter=3;s.bonds.party=[0];
  const p=start(s);p.click('#nav-bonds');
  help(p,'bonds',/不限相识天数/);
  p.click('profile',0);p.click('tab',3);help(p,'partner',/无须筑基或白玉簪/);
  for(const [i,topic,rule] of [[1,'bonds',/每四小时/],[2,'partner',/同心共命/],[3,'party',/按自身境界出战.*下一场战斗生效.*一至四位/s],[4,'boss',/限 30 轮.*第 5 轮起每隔 4 轮.*第 29 轮/s]]){
    if(i>=3)p.click('#nav-party');
    p.click('page',i);help(p,topic,rule);
  }
  assert.doesNotMatch(find(p,'#sheet').textContent,/天威|每削减 25%/);
  assert.match(find(p,'.yWorldQuota').textContent,/今日剩余\s*3\s*\/\s*3 次.*八位共享/s);
  p.click('worldList');p.click('pickWorld',0);
  p.click('prep',0);assert.match(find(p,'#popup').textContent,/开战即扣次/);
  p.click('#popup .cross');assert.equal(p.state().bonds.worldDay,-1);
});

test('世界首领指引与八种杀招共用锁定规则，抗封、余招和系数均有说明',()=>{
  const s=role(80),p=start(s);
  p.click('#worldHome');p.click('#sheet .panelHelp');
  const guide=find(p,'#popup details[open]');
  assert.equal(guide.dataset.topic,'boss');
  assert.match(guide.textContent,/单体取 30%.*双人各取 20%.*全队各取 10%/);
  assert.match(guide.textContent,/蓄势抗封.*伤害减半.*同轮第二名队员.*余招/);
  assert.match(guide.textContent,/第 6、11、15、20、24、28 轮.*只免除本次专属技能，不增加伤害.*原攻击之外.*20%、25%、30%.*15%、20%、25%.*合击与封招.*无法取消.*追加损血只计专属技能/s);
  assert.doesNotMatch(guide.textContent,/首领承伤 \+20%/);
  assert.match(guide.textContent,/固定轮次.*顺延的半血绝招.*血量绝招与余招/s);
  assert.doesNotMatch(guide.textContent,/35%、40%、45%|遇血量绝招则跳过|立即追加一次专属绝招/);
  const rows=guide.querySelectorAll('.guideBoss tbody tr');
  assert.equal(rows.length,G.Bonds.worldIds.length);
  for(const [i,id] of G.Bonds.worldIds.entries()){
    const spec=G.Bonds.signature(id);
    assert.ok(rows[i].textContent.includes(G.Bonds.bosses[id][0]));
    assert.ok(rows[i].textContent.includes(spec.name));
    assert.equal(rows[i].querySelector('td').textContent,spec.hint);
  }
});

test('仙途指引按所在境界列出神装库存与铸后兑换，直达配方且只读',()=>{
  const s=role(12),b=G.Bonds.bonds(s);
  s.paths.cores[2]=160;s.paths.iron=600;b.ores[0]=32;
  for(const made of [false,true]){
    if(made)assert.match(G.X.act(s,'huntForge',0),/铸成啸月狼牙剑/);
    const p=start(s),before=p.state();
    p.click('#task');go(p,'taskTab',2,'#popup');
    const entry=find(p,'#taskLessons [data-a="x-bossRecipe"][data-id="0"]').closest('details');
    assert.doesNotMatch(entry.textContent,/undefined|NaN|null|\[object Object\]/);
    assert.match(entry.textContent,made?/已铸成啸月狼牙剑.*8 份.*碧瞳狼牙.*24 份洗髓砂/:/碧瞳狼牙 32\/24.*赤霄精魄 160\/160.*玄铁 600\/600/);
    go(p,'x-bossRecipe',0,'#popup');
    const recipe=find(p,'#sheet [data-hunt="0"]');
    assert.match(recipe.textContent,made?/已铸成.*碧瞳狼牙 ×8.*24 份洗髓砂/s:/铸造啸月狼牙剑/);
    assert.doesNotMatch(recipe.textContent,/undefined|NaN|null|\[object Object\]/);
    p.click('#sheet .panelHelp');
    const guide=find(p,'#popup details[open]');
    assert.equal(guide.querySelectorAll('.guideRelics tbody tr').length,17);
    assert.match(guide.textContent,/每次击杀只判定一次.*每件各占 1\/8.*太初剑或逐风剑.*九霄袍或玄霜袍.*长生佩或听泉佩.*乾坤戒或惊鸿戒/s);
    for(const r of G.baseRelics)assert.ok(guide.querySelector('.guideRelics').textContent.includes(r.name+r.skill+r.effect));
    assert.match(guide.textContent,/8 份同种锻材换成 24 份洗髓砂.*乾坤戒两仪.*烛阴流光戒回溯/s);
    assert.doesNotMatch(guide.textContent,/纳灵|上古神装|吞星灵戒|四选一|undefined|NaN/);
    assert.deepEqual(p.state(),before);
  }
});

test('支持作者仅主动打开时加载本人收款码，显示免费和自愿说明，重试、返回与关闭不改存档',()=>{
  const p=start(role()),before=p.state(),popup=find(p,'#popup');
  const src='art/author-alipay.webp';
  assert.ok(!find(p,'[src*="author-alipay"],[href*="author-alipay"]'));
  go(p,'settings',undefined,'#app');
  assert.ok(!find(p,'[src*="author-alipay"],[href*="author-alipay"]'));
  assert.match(find(p,'#popup [data-a=supportAuthor]').textContent,/支持作者.*自愿捐助.*无游戏内奖励/);
  go(p,'supportAuthor',undefined,'#popup');
  assert.equal(popup.dataset.page,'supportAuthor');
  assert.match(popup.textContent,/自愿捐助，支持我本人.*免费的游戏作品。捐助不会在游戏里带来任何东西。/s);
  const image=find(p,'#popup img');
  assert.equal(image.getAttribute('src'),src);
  assert.ok(readFileSync(path.join(root,src)).length>0);
  assert.equal(find(p,'#popup a[download]').getAttribute('href'),src);
  image.dispatchEvent(new p.document.defaultView.Event('error'));
  assert.match(popup.textContent,/加载失败.*重新加载/s);
  assert.ok(!find(p,'#popup a[download]'));
  go(p,'supportAuthor',undefined,'#popup');
  assert.equal(find(p,'#popup img').getAttribute('src'),src);
  go(p,'settings',undefined,'#popup');
  assert.equal(popup.dataset.page,'settings');
  go(p,'supportAuthor',undefined,'#popup');
  p.click('#popup .cross');
  assert.equal(popup.open,false);
  assert.deepEqual(p.state(),before);
});

test('洞府设置展示与发布版本一致的摘要，更新按版本倒序排列，阅读和返回保留恋爱对象及存档',()=>{
  const s=role(18);s.romanceTarget='same';
  const p=start(s),before=p.state();
  const version=require('../package.json').version.replace(/\.0$/,'');
  assert.equal(p.document.documentElement.dataset.version,version);
  go(p,'settings',undefined,'#app');
  assert.equal(find(p,'#popup .avHead small').textContent,'V'+version);
  const entry=find(p,'#popup [data-a=releaseNotes]');
  assert.ok(entry.textContent.includes('版本更新'));
  go(p,'releaseNotes',undefined,'#popup');
  const current=find(p,'#popup .releaseNow');
  assert.equal(current.querySelector('span').textContent,'V'+version);
  assert.ok(entry.textContent.includes(current.querySelector('h4').textContent));
  const records=[current,...p.document.querySelectorAll('#popup .releaseHistory details')];
  const versions=records.map(note=>note.querySelector('span').textContent);
  assert.equal(new Set(versions).size,versions.length);
  assert.deepEqual(versions,[...versions].sort((a,b)=>b.localeCompare(a,'en',{numeric:true})));
  assert.match(current.textContent,/大境界突破与破境丹.*失败损失.*10%.*七重.*20 个百分点.*都消耗一枚.*演出/s);
  assert.match(records[versions.indexOf('V20.195')].textContent,/快捷安装.*选角页和洞府设置.*安装到桌面.*导出存档/s);
  assert.match(records[versions.indexOf('V20.194')].textContent,/灵纹焰尾.*三股焰尾.*星芒.*四栏同步.*背包和神藏.*静态描边/s);
  assert.match(records[versions.indexOf('V20.193')].textContent,/装备栏同步流光.*已穿戴.*同步起步.*背包和神藏.*静态描边/s);
  assert.match(records[versions.indexOf('V20.192')].textContent,/赌石坊入口配色.*与「坊市」相同的浅色背景/s);
  const previous=records[versions.indexOf('V20.191')];
  assert.match(previous.textContent,/灵纹流光.*顺时针.*静态描边/s);
  const forgeNotes=records[versions.indexOf('V20.190')].textContent;
  assert.match(forgeNotes,/装备强化与保护等级.*\+30/s);
  for(const term of ['+12','+21','道纹','保底'])assert.ok(forgeNotes.includes(term));
  assert.match(records[versions.indexOf('V20.189')].textContent,/装备强化简化.*只消耗灵石和玄铁.*自动升纹.*新掉落与打造的装备初始没有灵纹/s);
  assert.match(records[versions.indexOf('V20.188')].textContent,/好友移至万象.*好友.*玩家好友无法组队.*分享布阵/s);
  assert.match(records[versions.indexOf('V20.187')].textContent,/八件基础神装.*逐风剑.*玄霜袍.*听泉佩.*惊鸿戒.*总掉率不变.*1\/8/s);
  assert.match(records[versions.indexOf('V20.186')].textContent,/15 分钟.*登录时自动保存.*突破大境界.*获得神装.*立即保存.*有变化才更新/s);
  assert.match(records[versions.indexOf('V20.185')].textContent,/Google 登录与在线模式.*自动保存云存档.*更新名帖.*核对.*离线游玩/s);
  assert.match(records[versions.indexOf('V20.184')].textContent,/登录更新名帖.*刷新列表.*云存档自动同步.*不会覆盖云端/s);
  assert.match(records[versions.indexOf('V20.183')].textContent,/坊市取消每日兑换限额.*每 10 份.*今天已兑满.*继续出售/s);
  assert.match(records[versions.indexOf('V20.182')].textContent,/玩家好友.*好友码.*只登录好友不会开启云存档自动同步.*免费试阵.*阵码/s);
  assert.match(records[versions.indexOf('V20.181')].textContent,/万象直达赌石坊.*与坊市并列.*继续开石.*临川城/s);
  assert.match(records[versions.indexOf('V20.180')].textContent,/赌石坊.*一个倍率按钮.*250 倍后回到 1 倍.*本次花费/s);
  assert.match(records[versions.indexOf('V20.179')].textContent,/赌石坊.*每倍统一为 100 灵石.*1、2、5、10、50、100、250 倍.*取消单次.*按原价结算/s);
  assert.match(records[versions.indexOf('V20.178')].textContent,/神装玉佩.*长生佩.*青帝回春佩.*九幽蚀心佩.*10%.*长生佩.*2%/s);
  assert.match(records[versions.indexOf('V20.177')].textContent,/赌石坊.*净赚灵石.*紫羽.*金莲.*结算规则不变/s);
  assert.match(records[versions.indexOf('V20.176')].textContent,/神装随境界成长.*境界和重数.*七曜星辰戒.*强化独立计算.*保底进度/s);
  assert.match(records[versions.indexOf('V20.175')].textContent,/赌石坊.*大、中、小、微.*开石规则不变/s);
  assert.match(records[versions.indexOf('V20.174')].textContent,/神装与高阶强化.*长生佩.*2%.*142%.*190%.*20%.*10 次/s);
  assert.match(records[versions.indexOf('V20.173')].textContent,/赌石坊.*临川城.*封本取芯.*不限次数.*30 倍/s);
  assert.match(records[versions.indexOf('V20.172')].textContent,/强化数值微调.*142%.*150%.*保底进度/s);
  assert.match(records[versions.indexOf('V20.171')].textContent,/强化光效与灵纹调整.*不再额外增加装备主属性.*光晕.*彩色边框/s);
  assert.match(records[versions.indexOf('V20.170')].textContent,/强化演出与属性淬炼.*失败 10 次.*消耗玄铁.*清空免费/s);
  assert.match(records[versions.indexOf('V20.169')].textContent,/强化升纹.*在装备详情强化.*可选择.*不再受境界限制.*互换/s);
  assert.match(records[versions.indexOf('V20.168')].textContent,/装备洗练入口调整.*行囊顶部.*洗练词条.*确认后才消耗洗髓砂/s);
  assert.match(records[versions.indexOf('V20.167')].textContent,/万象与仙缘展示调整.*直接显示.*好感从高到低/s);
  assert.match(records[versions.indexOf('V20.166')].textContent,/玩法分层与精简.*青竹林.*更多玩法.*两策战题/s);
  assert.match(records[versions.indexOf('V20.163')].textContent,/洞府布局调整.*灵石和丹药.*仙途指引.*山河图和世界首领/s);
  assert.match(records[versions.indexOf('V20.162')].textContent,/山河图与宗门经营精简.*寻人、搜索、图层.*五宗经营.*三关鼎盛.*在途/s);
  assert.match(records[versions.indexOf('V20.159')].textContent,/洞府直达山河图.*‹ 洞府/s);
  assert.match(records[versions.indexOf('V20.158')].textContent,/玩法说明归入手册.*玩法.*目录/s);
  assert.match(records[versions.indexOf('V20.157')].textContent,/多人战斗快放.*3 倍改为 2 倍.*历练秘境.*3 倍/s);
  assert.match(records[versions.indexOf('V20.156')].textContent,/界面精简.*底栏默认五项.*仙缘、宗门、功法.*万象.*青竹林/s);
  assert.match(records[versions.indexOf('V20.155')].textContent,/五宗开府.*回雁驿.*24 种.*三关鼎盛/s);
  assert.match(records[versions.indexOf('V20.154')].textContent,/历练难度调整.*十站远征.*日常秘境.*首领异变.*旧战报/s);
  assert.match(records[versions.indexOf('V20.153')].textContent,/历练奇逢.*21 位.*特殊战斗.*远征跟随秘境难度.*预约.*离线/s);
  assert.match(records[versions.indexOf('V20.152')].textContent,/七关风云.*首通青竹林.*90 分钟.*试推演.*21 种结局.*6 封来信/s);
  assert.match(records[versions.indexOf('V20.151')].textContent,/随行道友现身.*普通秘境.*姓名/s);
  assert.match(records[versions.indexOf('V20.150')].textContent,/仙途同行.*十境同游融入历练.*离线.*21 位道友.*神兵/s);
  assert.match(records[versions.indexOf('V20.149')].textContent,/山河问路.*问路.*世界首领.*剑气长城.*地方志.*心愿地.*加入队伍.*邀约同游.*解锁条件、次数和奖励/s);
  assert.match(records[versions.indexOf('V20.148')].textContent,/山河图.*仙缘录.*万象.*寻人.*21 位道友.*12 小时.*错峰.*途中.*结识、交谈或赠礼.*日常次数/s);
  assert.match(records[versions.indexOf('V20.147')].textContent,/十境同游.*移除秘宝、密函和拓印.*机缘.*神兵.*地方志.*首胜奖励.*旧行卷/s);
  assert.match(records[versions.indexOf('V20.146')].textContent,/十境同游.*一键搭配.*选好秘境.*自动.*求稳.*强攻.*自定.*旧方案/s);
  assert.match(records[versions.indexOf('V20.145')].textContent,/十境同游.*多人战斗.*合击.*特效.*战斗音乐.*逐招回放.*跨站气血/s);
  assert.match(records[versions.indexOf('V20.144')].textContent,/十境同游.*选好秘境.*调整方案.*一键安排.*一键巡查.*逐站详情/s);
  assert.match(records[versions.indexOf('V20.143')].textContent,/存档混淆与校验.*本机存档.*导出文件.*云存档.*无需密码.*旧版明文存档.*自动转换.*暂停自动保存/s);
  assert.match(records[versions.indexOf('V20.142')].textContent,/十境同游.*远征选图.*最远秘境.*试跑.*自由选图/s);
  assert.match(records[versions.indexOf('V20.141')].textContent,/十境同游.*远征.*十站.*回看战报.*独立历练.*神兵/s);
  assert.match(records[versions.indexOf('V20.140')].textContent,/剑气长城 · 多人战斗.*世界首领.*七宿悬赏.*12 轮.*夺营.*剑阵.*血月轰城.*首斩奖励.*每周补差.*不会重复结算/s);
  assert.match(records[versions.indexOf('V20.139')].textContent,/统一多人首领战斗.*世界首领.*七宿悬赏.*出手顺序.*自动战斗.*续战.*战报.*奖励规则保持不变/s);
  assert.match(records[versions.indexOf('V20.138')].textContent,/七宿悬赏.*稳定战斗画面.*半血绝招.*七曜天陨.*固定高度.*队伍站位.*续战.*旋转屏幕/s);
  assert.match(records[versions.indexOf('V20.137')].textContent,/免费游玩与捐助说明.*洞府设置.*支持作者.*支付宝收款码.*免费的游戏作品.*捐助不会在游戏里带来任何东西/s);
  assert.match(records[versions.indexOf('V20.136')].textContent,/稳定战斗画面.*破招预告.*专属技能.*固定区域.*实战与试阵.*旋转设备/s);
  assert.match(records[versions.indexOf('V20.135')].textContent,/破招与专属技能.*第 6、11、15、20、24、28 轮.*破招成功不增伤.*八位首领.*专属技能.*旧局/s);
  assert.match(records[versions.indexOf('V20.134')].textContent,/破招调整.*只免除本次追加重击.*取消下一轮的 20% 增伤.*七宿悬赏.*25% 增伤/s);
  assert.match(records[versions.indexOf('V20.133')].textContent,/破招反攻.*第 6、15、24 轮.*20%、25%、30%.*追加损血.*首领承伤 \+20%.*锁定杀招.*旧局/s);
  assert.match(records[versions.indexOf('V20.132')].textContent,/见招破招.*八位世界首领.*第 6、15、24 轮.*重击.*试阵对比.*战局复盘/s);
  assert.match(records[versions.indexOf('V20.131')].textContent,/神装试锋.*五人队伍.*四件基础神装.*强化等级.*轰城.*按关固定/s);
  assert.match(records[versions.indexOf('V20.130')].textContent,/七关试剑.*玉门关.*斩仙关.*天地剑幕.*剑气长河.*个人战绩.*问天.*1000/s);
  assert.match(records[versions.indexOf('V20.129')].textContent,/剑气长城.*世界首领.*全屏战斗.*万剑归宗.*血月轰城.*收起.*跳过演出.*重看战局/s);
  assert.match(records[versions.indexOf('V20.128')].textContent,/26 项数值调整.*火莲劫.*45%.*逆鳞.*20%.*七曜星辰戒.*20%.*150%.*下一场生效/s);
  assert.match(records[versions.indexOf('V20.127')].textContent,/剑气长城.*取消普通难度.*血月围城.*战斗动画.*九组音效.*同袍.*赤月剑魁/s);
  assert.match(records[versions.indexOf('V20.126')].textContent,/炼狱十境.*破印抵雷.*绝技动画.*下一轮炼狱/s);
  assert.match(records[versions.indexOf('V20.125')].textContent,/剑气长城.*血月围城.*夺营即返.*连破两营.*赤月剑魁/s);
  assert.match(records[versions.indexOf('V20.124')].textContent,/组队与剑气长城.*夺鼓.*300 灵果.*长城守剑人/s);
  assert.match(records[versions.indexOf('V20.123')].textContent,/仙途指引图标调整.*缩小.*任务文字大小不变/s);
  assert.match(records[versions.indexOf('V20.122')].textContent,/五行合参动画.*十五种五行组合.*十种跨宗连招.*实战演示.*静态法印/s);
  assert.match(records[versions.indexOf('V20.121')].textContent,/九境成长与升级预览.*100%.*神装.*道友装备.*4 个百分点.*基础暴伤仍为 150%/s);
  assert.match(records[versions.indexOf('V20.120')].textContent,/林凡新绘.*立绘与头像.*灵稻.*赏立绘/s);
  assert.match(records[versions.indexOf('V20.119')].textContent,/灵宠洗练.*同种灵卵.*精魄.*保留原宠再洗.*变异.*聚灵动画.*短曲/s);
  assert.match(records[versions.indexOf('V20.118')].textContent,/江蓠、谢听澜、墨无涯和林凡.*立绘与头像.*赏立绘/s);
  assert.match(records[versions.indexOf('V20.117')].textContent,/基础暴击伤害从 160% 调至 150%.*世界首领.*55%.*七宿.*55%.*青竹林仍为 8%/s);
  assert.match(records[versions.indexOf('V20.116')].textContent,/历练界面精简.*空位邀请.*查看战况.*半血宝匣.*守关者详情/s);
  assert.match(records[versions.indexOf('V20.115')].textContent,/坊市恢复独立入口.*放虎归山.*坊市 · 出售余料.*今日剩余/s);
  assert.match(records[versions.indexOf('V20.114')].textContent,/通天塔与宗门事务回归万象.*地图底部.*五宗列表/s);
  assert.match(records[versions.indexOf('V20.113')].textContent,/万象精简.*放虎归山保留独立入口.*通天塔.*移除山中奇遇/s);
  assert.match(records[versions.indexOf('V20.112')].textContent,/精简秘境路线.*移除各档难度的配装试算.*首通奖励不变/s);
  assert.match(records[versions.indexOf('V20.111')].textContent,/首领介绍默认收起.*点击「首领介绍与技能」.*招式预警照常显示/s);
  assert.match(records[versions.indexOf('V20.110')].textContent,/主修心法并入功法.*免费运转.*五门重数各自保留.*不会切换主修/s);
  assert.match(records[versions.indexOf('V20.109')].textContent,/秘境界面精简.*近期战绩.*精魄预估.*实际所得/s);
  assert.match(records[versions.indexOf('V20.108')].textContent,/秘境掉落调整.*噩梦和炼狱.*基础神装.*常规装备.*首通保底不变/s);
  assert.match(records[versions.indexOf('V20.107')].textContent,/灵根连续重测.*再测一次.*天阶候选.*换用候选/s);
  assert.match(records[versions.indexOf('V20.106')].textContent,/养成动画与音效.*保底印.*洗练.*满值.*逆天改命.*十炉炼丹/s);
  assert.match(records[versions.indexOf('V20.105')].textContent,/战斗中即时提醒.*直接提醒.*历练和自动连战.*不会自动刷新.*F5.*浏览器菜单/s);
  assert.match(records[versions.indexOf('V20.104')].textContent,/新版本提醒.*小圆点.*结算后.*不会因版本更新自动刷新.*F5.*浏览器菜单/s);
  assert.match(records[versions.indexOf('V20.103')].textContent,/行囊分解设置.*分解多余.*灵纹装备和强化装备.*默认都保留.*自动回收移除强化开关/s);
  assert.match(records[versions.indexOf('V20.102')].textContent,/道友破境与回收筛选.*大境界.*主角.*破境动画.*自动回收.*灵纹装备.*强化装备.*预览确认/s);
  assert.match(records[versions.indexOf('V20.101')].textContent,/仙盟修行与突破.*取消协战补正.*自身境界.*瓶颈.*负伤.*清心丹.*勋章.*突破动画/s);
  assert.match(records[versions.indexOf('V20.100')].textContent,/行囊扩容.*300 格.*灵纹装备.*仙盟.*自身境界.*协战补正/s);
  assert.match(records[versions.indexOf('V20.99')].textContent,/半血绝招.*取消速攻破阵和遁走.*50%.*立即施放.*无视身法顺序.*直接击杀.*精彩观战/s);
  assert.match(records[versions.indexOf('V20.98')].textContent,/速攻破阵.*两整轮.*遁走.*精彩观战.*按首领布阵.*保留手动偏好/s);
  assert.match(records[versions.indexOf('V20.97')].textContent,/八位世界首领.*七宿悬赏.*精彩观战.*暂时关闭原快进/s);
  assert.match(records[versions.indexOf('V20.96')].textContent,/七宿悬赏.*30 轮.*七曜天陨.*追击/s);
  assert.match(records[versions.indexOf('V20.95')].textContent,/七宿悬赏.*七曜星辰戒/s);
  assert.match(records[versions.indexOf('V20.94')].textContent,/身法.*轮流行动.*快进/s);
  for(let v=96;v>=55;v--)assert.ok(versions.includes('V20.'+v));
  assert.ok(records.every(note=>note.querySelector('li')?.textContent));
  assert.match(records[versions.indexOf('V20.93')].textContent,/女修.*元婴.*点阵/s);
  assert.match(records[versions.indexOf('V20.92')].textContent,/天机盘.*精魄用量不变.*自动回收/s);
  assert.match(records[versions.indexOf('V20.90')].textContent,/异性、同性或任意/);
  assert.match(records[versions.indexOf('V20.87')].textContent,/重绘/);
  assert.match(records[versions.indexOf('V20.82')].textContent,/恢复到 V20.80/);
  const from=find(p,'#releaseFrom');
  const visible=()=>records.filter(r=>!r.hidden).map(r=>r.querySelector('span').textContent);
  function compare(value){
    const option=from.querySelector(`option[value="${value}"]`);
    assert.ok(option);
    option.selected=true;
    from.dispatchEvent(new p.document.defaultView.Event('change',{bubbles:true}));
  }
  assert.deepEqual(visible(),versions);
  for(const v of ['20.86',versions[1].slice(1),'20.9','19.0']){
    compare(v);
    const expected=versions.slice(0,versions.indexOf('V'+v));
    assert.deepEqual(visible(),expected);
    assert.equal(p.document.querySelectorAll('.releaseHistory details[open]').length,expected.length-1);
  }
  compare('');
  assert.deepEqual(visible(),versions);
  assert.equal(p.document.querySelectorAll('.releaseHistory details[open]').length,0);
  go(p,'settings',undefined,'#popup');
  assert.equal(find(p,'#popup [data-a=romanceTarget][aria-pressed=true]').dataset.id,'same');
  assert.deepEqual(p.state(),before);
});

test('五宗与坊市直接打开对应玩法，经营页面不预告来信答案',()=>{
  const s=role(36);s.clears[0]=1;G.join(s,2);s.paths.rank[2]=5;
  const p=start(s);
  p.click('#nav-journey');go(p,'x-go',10);
  assert.doesNotMatch(find(p,'#sheet').textContent,/请留足|玄铁用于强化/);
  help(p,'market',/10 份一组.*每天兑换灵石不限量.*玄铁用于强化/s);
  p.click('#nav-journey');go(p,'sect');go(p,'x-go',7);
  assert.doesNotMatch(find(p,'#sheet').textContent,/连续主理|失踪匠人|每日 5 次/);
  help(p,'school',/预留下次晋升.*每日 5 次/);
  go(p,'x-go',11);
  const court=find(p,'.court').textContent;
  help(p,'court',/派遣商队.*内门弟子.*60 分钟.*执事.*自动留守.*三关鼎盛/s);
  assert.equal(find(p,'.court').textContent,court);
  assert.doesNotMatch(court,/调货|借道|试推演|待议|公议|掌事|分舵|题匾|联保/);
});

test('随行、独立历练、地方志分别直达玩法，玩法切换不改进度',()=>{
  const s=role(18);s.clears[0]=1;G.Bonds.meet(s,0);
  const p=start(s);
  p.click('#nav-zones');p.click('duo',0);
  help(p,'duo',/途中奇遇.*每 15～30 分钟.*何时出手/s);
  p.click('duo-tab',1);help(p,'training',/每 4 小时.*替班.*神兵.*绘卷/s);
  p.click('duo-tab',2);help(p,'gazette',/守候.*隐首.*灵宠巡查.*护送/s);
});

test('功法只先列要点，法宝未获得时先看任务，技能数值可原地展开',()=>{
  const s=role(36);G.join(s,2);
  const p=start(s);
  p.click('#nav-spells');
  assert.match(find(p,'.spellBrief').textContent,/伤害.*冷却/);
  assert.match(find(p,'.skillMore:not([open]) p').textContent,/伤害为攻击的/);
  p.click('#nav-journey');go(p,'x-go',3);
  assert.equal(find(p,'.artForms').closest('details').hasAttribute('open'),false);
  assert.ok(find(p,'.artForms .formLine p').textContent);
  assert.ok(!find(p,'.artStage').closest('details'));
  p.click('#nav-journey');go(p,'x-go',2);
  assert.doesNotMatch(find(p,'#sheet').textContent,/换敌首击追猎/);
  help(p,'pets',/各灵宠专属能力.*换敌首击追猎/s);
});

test('赌石玩法说明只解释概率档位、风险和操作',()=>{
  const p=start(role(45));
  p.click('#nav-journey');p.click('#sheet .stoneDoor');
  p.click('#sheet .panelHelp');
  const topic=find(p,'#popup details[open]');
  assert.equal(topic.dataset.topic,'stone');
  assert.match(topic.textContent,/万象直接进入赌石坊.*临川城.*大、中、小、微.*切空.*不限次数/s);
  assert.doesNotMatch(topic.textContent,/从坊市/);
  assert.doesNotMatch(topic.textContent,/[%％]|返还率|报价表/);
});

test('快捷安装不替换选角和设置弹窗，不写入存档，也不打断道号编辑',()=>{
  let opened=0;
  const install={standalone:()=>false,open(){opened++}};
  const startWithInstall=storage=>ui(storage,undefined,0,null,null,{},install);
  const blank={},p=startWithInstall(blank);
  const name=find(p,'#heroName');
  name.value='云台旧梦';
  const selected=find(p,'#popup [data-a=pickRole][aria-pressed=true]');
  const initial=blank[key];
  p.click('#popup [data-a=installApp]');
  assert.equal(opened,1);
  assert.equal(find(p,'#popup').dataset.page,'roles');
  assert.equal(find(p,'#heroName').value,'云台旧梦');
  assert.equal(find(p,'#popup [data-a=pickRole][aria-pressed=true]'),selected);
  assert.equal(blank[key],initial);
  const data={[key]:JSON.stringify(role())},q=startWithInstall(data);
  q.click('#settingsButton');
  const saved=data[key];
  q.click('#popup [data-a=installApp]');
  assert.equal(opened,2);
  assert.equal(find(q,'#popup').dataset.page,'settings');
  assert.equal(data[key],saved);
  install.standalone=()=>true;
  assert.match(find(startWithInstall({}),'#popup').textContent,/已有角色.*云端存档.*导入/);
});
