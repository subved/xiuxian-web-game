'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,start,role,key,ui}=require('./game-ui.cjs');
test('万象仅有一个丹房和一个炼器坊，基础炼丹、服丹和顶部快捷入口均可使用',()=>{
  const s=role(),{click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  assert.equal(document.querySelectorAll('#nav .navItem').length,8);
  assert.equal(get('#nav-pills'),null);
  click('#nav-journey');click('#sheet [data-a="pills"]');
  assert.equal(get('#sheet h2').textContent,'丹房');
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  click('#sheet [data-a="craft"][data-id="2"]');
  assert.equal(state().pills[2],s.pills[2]+1);
  click('#sheet [data-a="use"][data-id="2"]');
  assert.equal(state().pills[2],s.pills[2]);
  assert.ok(state().buffs[2]>s.clock);
  click('#sheet [data-a="journey"]');
  assert.equal(get('#sheet h2').textContent,'万象');
  const names=[...document.querySelectorAll('#sheet .jGrid .jTile .jInfo strong')].map(el=>el.textContent);
  assert.deepEqual(names,['洞府经营','丹房','灵宠','法宝','炼器坊','通天塔']);
  assert.equal(document.querySelectorAll('#sheet .content button').length,14);
  assert.equal(document.querySelectorAll('#sheet .hubTop [data-a=player-open]').length,1);
  assert.equal(document.querySelectorAll('#sheet .marketEntry + .stoneDoor + [data-a=atlas]').length,1);
  assert.ok(get('#sheet .jGrid + [data-a=wild]'));
  assert.equal(get('#sheet .jBanner'),null);
  click('#sheet [data-a="x-forgeTab"]');
  assert.equal(get('#sheet h2').textContent,'炼器坊');
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  assert.equal(get('#sheet [data-a="x-brew"]'),null);
  click('#nav-home');click('#app header [data-a="pills"]');
  assert.ok(get('#sheet .alchemy'));
});
test('炉火初燃仍可从仙途指引前往丹房、炼丹并领取任务奖励',()=>{
  const s=role(5);
  s.quest=G.missions.findIndex(m=>m[2]==='pills');
  assert.ok(s.quest>=0);
  const {click,document,state}=ui({[key]:JSON.stringify(s)});
  const get=q=>document.querySelector(q);
  click('#task');
  assert.match(get('#popup').textContent,/炉火初燃/);
  assert.equal(get('#popup [data-a="go"]').textContent,'前往丹房');
  click('#popup [data-a="go"]');
  assert.equal(get('#sheet h2').textContent,'丹房');
  assert.equal(get('#nav-journey').getAttribute('aria-current'),'true');
  click('#sheet [data-a="craft"][data-id="2"]');
  const stones=state().stones;
  click('#nav-home');click('#task');click('#popup [data-a="claim"]');
  assert.equal(state().quest,s.quest+1);
  assert.equal(state().stones,stones+G.missions[s.quest][4]);
});
function open(s){
  const storage={[key]:JSON.stringify(s)},game=ui(storage);
  const get=q=>game.document.querySelector(q);
  const use=(action,id,where='#sheet')=>game.click(where+' [data-a="'+action+'"]'+(id==null?'':'[data-id="'+id+'"]'));
  const text=()=>get('#sheet').textContent;
  const tab=()=>get('#sheet .craftTabs [aria-pressed=true]').textContent;
  return {...game,storage,get,use,text,tab};
}
test('丹房沿用旧档的灵丹库存、药效和品质优先顺序，灵丹不计入破境的基础丹消耗',()=>{
  const s=role();s.paths.build[3]=10;s.paths.medicine[0]=2;s.paths.medicine[2]=1;
  s.buffs[2]=s.clock+600000;s.paths.effects[2]=s.clock+120000;
  const {get,use,text,tab,state,storage,step}=open(s);
  use('pills',null,'#app header');
  assert.equal(get('#pills').textContent,String(s.pills.reduce((n,v)=>n+v,0)+3));
  assert.equal(tab(),'基础丹药');
  use('pillTab',1);step();
  assert.equal(tab(),'进阶灵丹');
  assert.match(text(),/下品 2 · 上品 0 · 极品 1/);
  assert.match(text(),/成功率 100%/);
  assert.doesNotMatch(text(),/定向炼器|装备洗练|神装铸造/);
  use('x-drink',2);
  assert.equal(state().paths.medicine[2],0);assert.equal(state().paths.medicine[0],2);
  assert.equal(state().paths.effects[0]-state().clock,1800000);
  use('x-brew',1);use('x-brew',2);
  const fresh=state();
  assert.equal(fresh.paths.herbs,s.paths.herbs-28);assert.equal(fresh.paths.iron,s.paths.iron-20);
  assert.equal(fresh.paths.fruit,s.paths.fruit-30);assert.equal(fresh.stones,s.stones);
  assert.equal(fresh.crafted,2);assert.deepEqual(fresh.pills,s.pills);
  for(const i of [1,2])assert.equal(fresh.paths.medicine.slice(i*3,i*3+3).reduce((n,v)=>n+v,0),1);
  use('pillTab',3);step();
  assert.equal(tab(),'药效管理');assert.equal(get('#sheet').querySelectorAll('.pillEffect').length,8);
  assert.match(get('#effect-info-2').textContent,/等待凝元丹/);
  assert.match(get('#effect-info-3').textContent,/生效中/);
  assert.match(get('#effect-info-5').textContent,/生效中/);
  use('use',0);assert.match(get('#effect-info-0').textContent,/调息/);
  assert.equal(get('#sheet [data-a="use"][data-id="0"]').textContent,'续服');
  use('use',1);assert.match(get('#effect-info-1').textContent,/生效中/);
  const reopened=ui(storage).state();
  assert.deepEqual(reopened.paths.medicine,fresh.paths.medicine);
  assert.equal(reopened.paths.effects[0],fresh.paths.effects[0]);
  assert.equal(reopened.paths.effects[2],0);
  assert.equal(reopened.paths.pausedPills[5],fresh.paths.effects[2]-reopened.clock);
  assert.equal(reopened.buffs[1]-reopened.clock,600000);
});
test('灵丹可先获得再建炉，未建炉时不能开炉，生效倒计时与调息结束都实时刷新',()=>{
  const s=role(0);s.paths.medicine[0]=1;s.buffs[0]=start+1000;s.buffs[2]=start+5000;
  const {get,use,step,tab,state}=open(s);
  use('pills',null,'#app header');use('pillTab',1);
  assert.ok(get('#sheet [data-a="x-brew"]').disabled);
  use('x-drink',0);
  assert.equal(state().paths.effects[0],start+600000);
  use('pillTab',3);step(1500);
  assert.equal(get('#effect-info-0').textContent,'可服用');
  assert.ok(!get('#sheet [data-a="use"][data-id="0"]').disabled);
  step(598500);
  assert.equal(get('#effect-info-3').textContent,'未生效');
  assert.match(get('#effect-info-2').textContent,/生效中 · 5秒/);
  assert.equal(tab(),'药效管理');
});
test('洞府只建造和升级丹炉，丹房切换自动丹方、停炉和读档续炼都按原收成结算',()=>{
  const s=role();s.paths.herbs=6;s.paths.minutes=4;s.paths.rest=59000;
  const {get,use,text,step,tab,state,storage}=open(s);
  use('pills',null,'#app header');use('pillTab',2);
  assert.ok(get('#sheet [data-a="x-autoBrew"]').disabled);
  use('x-go',1);use('x-build',3);use('pillTab',2);
  assert.equal(tab(),'自动炼丹');
  use('x-autoBrew',3);assert.match(text(),/下次预计 1 枚/);
  step();use('x-autoBrew',1);
  assert.equal(state().paths.herbs,3);assert.equal(state().pills[2],s.pills[2]+1);
  assert.equal(state().crafted,1);
  const after=ui(storage,undefined,300000);
  assert.equal(after.state().paths.herbs,0);assert.equal(after.state().pills[0],s.pills[0]+1);
  assert.equal(after.state().crafted,2);
  after.click('#popup [data-a="close"]');after.click('#app header [data-a="pills"]');
  after.click('#sheet [data-a="pillTab"][data-id="2"]');
  assert.match(after.document.getElementById('sheet').textContent,/等待灵草/);
  after.click('#sheet [data-a="x-autoBrew"][data-id="0"]');assert.equal(after.state().paths.autoPill,-1);
});
test('炼器坊定向炼器、套装来源、神装图鉴和铸造共用一处入口，资源只扣一次',()=>{
  const s=role(72),x=s.paths;x.build[3]=10;s.clears.fill(1);x.cores[1]=2;x.cores[6]=240;x.iron=3100;G.Bonds.bonds(s).ores[4]=48;
  const {click,get,tab,use,text,state}=open(s);
  click('#nav-journey');use('x-forgeTab',0);assert.equal(tab(),'定向炼器');
  assert.match(text(),/珍品至仙品 · 仅仙品自动锁定/);
  use('x-forgeTab',3);use('x-setForge',1);use('x-slot',3);
  assert.match(text(),/霜华戒/);assert.doesNotMatch(text(),/NaN|undefined/);
  use('x-smith',7);
  assert.equal(state().bag.length,1);assert.equal(state().bag[0].slot,3);
  assert.equal(state().bag[0].locked,state().bag[0].q===4);
  assert.equal(state().bag[0].zone,1);assert.equal(state().paths.cores[1],0);
  assert.equal(state().paths.iron,x.iron-6);assert.equal(state().stones,s.stones-160);
  assert.ok(get('#sheet [data-a="x-smith"]').disabled);
  click('#nav-bag');use('filter',4);use('relicGuide');use('x-go',4,'#popup');
  assert.equal(tab(),'神装铸造');assert.equal(get('#sheet .huntRecipe').dataset.hunt,'4');use('x-huntForge',4);
  assert.equal(state().vault[0].hunt,4);assert.equal(state().paths.cores[6],0);
  assert.ok(state().vault[0].locked);
  assert.equal(state().paths.iron,x.iron-3006);
  assert.equal(get('#sheet [data-a="x-huntForge"]'),null);
  assert.equal(get('#sheet .huntRecipe').dataset.hunt,'4');
  use('vault');assert.match(text(),/神藏 · 1 件/);
});
test('行囊详情直达选中装备，灵纹属性、洗练和套装加成均可使用',()=>{
  const s=role(36),x=s.paths;s.clears[1]=1;x.sand=100;x.runes=8;x.depths[0]=1;s.clears[0]=1;
  s.equip=s.equip.map((_,i)=>G.makeGear(s,0,i,2,()=>.5));
  const item=s.equip[1];item.mark=1;
  const {click,use,tab,get,text,state}=open(s);
  click('#nav-bag');use('detail',item.id);use('forgeTraits',item.id,'#popup');
  use('pickTrait',0,'#popup');use('applyTrait',item.id,'#popup');assert.equal(state().equip[1].attune,0);assert.equal(state().paths.iron,x.iron-10);
  assert.match(get('#popup .forgeTrait').textContent,/锋锐 · 攻击 \+2%/);
  use('x-tune',item.id,'#popup');
  assert.equal(tab(),'装备洗练');assert.match(text(),/青竹袍/);
  assert.equal(get('#sheet [data-a=x-inscribe],#sheet [data-a=x-attune]'),null);
  use('x-askWash');use('x-wash',0,'#popup');assert.equal(state().paths.sand,97);
  assert.equal(state().equip[1].attune,0);assert.equal(state().paths.runes,8);
  use('x-forgeTab',3);assert.equal(tab(),'套装一览');
  assert.equal(get('#sheet .setList').querySelectorAll('section').length,10);
  assert.match(text(),/竹影套装 .*已穿戴 4\/4/);
  assert.equal(get('#sheet .setActive').querySelectorAll('.jade').length,2);
});
test('行囊顶部与炼器坊常驻洗练，跟随筛选部位，切换、锁词条和取消均不扣砂',()=>{
  const s=role(36);
  s.paths.sand=20;
  s.equip[0]=G.makeGear(s,0,0,2,()=>.5);
  s.equip[1]=G.makeGear(s,0,1,2,()=>.5);
  const {click,get,use,state,tab}=open(s);
  click('#nav-bag');use('filter',1);
  const entry=get('#sheet .gearStats .washEntry');
  assert.ok(entry&&!entry.closest('details'));
  assert.match(entry.textContent,/装备洗练/);
  click('#sheet .gearStats .washEntry');
  assert.equal(tab(),'装备洗练');
  assert.ok(!get('#sheet .craftTabs [aria-pressed=true]').closest('details'));
  assert.match(get('#sheet .washTarget').textContent,/青竹袍.*已穿戴/);
  use('x-tune',s.equip[0].id);
  assert.match(get('#sheet .washTarget').textContent,/青竹剑.*已穿戴/);
  use('x-pin',0);
  assert.match(get('#sheet .washAction').textContent,/刷新 1 条.*9 洗髓砂/s);
  use('x-askWash');
  assert.match(get('#popup').textContent,/青竹剑.*消耗 9 份洗髓砂/);
  click('#popup .actions [data-a="close"]');
  assert.equal(state().paths.sand,20);
  assert.deepEqual(state().equip[0].mods,s.equip[0].mods);
  use('x-askWash');use('x-wash',0,'#popup');
  assert.equal(state().paths.sand,11);
  assert.deepEqual(state().equip[0].mods[0],s.equip[0].mods[0]);
  assert.deepEqual(state().equip[1].mods,s.equip[1].mods);
});
test('装备详情的洗练入口不依赖折叠，未穿戴装备和神藏神装不会误选同部位穿戴品',()=>{
  const s=role(36);
  s.paths.sand=100;
  s.equip[0]=G.makeGear(s,0,0,2,()=>.5);
  const spare=G.makeGear(s,1,0,2,()=>.5),relic=G.makeRelic(s,2,0,()=>.5);
  G.keep(s,spare);G.keep(s,relic);
  const {click,use,get,state}=open(s);
  for(const [gear,source] of [[spare,'行囊'],[relic,'神藏']]){
    click('#nav-bag');
    if(gear===relic)use('filter',4);
    use('detail',gear.id);
    const entry=get('#popup .washPreview [data-a="x-tune"]');
    assert.ok(entry&&!entry.closest('details'));
    assert.equal(+entry.dataset.id,gear.id);
    assert.ok(get('#popup .washPreview').textContent.includes('需 '+G.X.washCost(gear)+' 洗髓砂'));
    click('#popup .washEntry');
    assert.ok(get('#sheet .washTarget h4').textContent.includes(G.itemName(gear)));
    assert.ok(get('#sheet .washTarget small').textContent.includes(source));
    use('x-pin',0);
    assert.deepEqual(G.gearById(state(),gear.id).pins,[0]);
    assert.equal(state().equip[0].pins,undefined);
    assert.equal(state().paths.sand,100);
  }
});
test('行囊没有穿戴装备时优先选中可见装备，空行囊引导前往秘境',()=>{
  for(const have of [false,true]){
    const s=role();
    if(have)G.keep(s,G.makeGear(s,0,1,2,()=>.5));
    const {click,get}=open(s);
    click('#nav-bag');click('#sheet .gearStats .washEntry');
    if(have)assert.match(get('#sheet .washTarget').textContent,/青竹袍.*行囊/);
    else assert.ok(get('#sheet [data-a="zones"]')&&!get('#sheet [data-a="x-askWash"]'));
  }
});
test('百日问道的灵纹与神装任务分别直达行囊和铸造',()=>{
  const {click,use,tab,get}=open(role(72));
  click('#home [data-a="road"]');use('x-go',4,'#popup');assert.equal(tab(),'神装铸造');
  click('#nav-home');click('#home [data-a="road"]');use('roadPage',3,'#popup');
  use('requirement','bag','#popup');assert.equal(get('#nav-bag').getAttribute('aria-current'),'true');
});
test('药效管理在零库存和满级时不提示可服用，战斗药仍可用',()=>{
  const s=role(80);s.paths.medicine[0]=1;s.paths.medicine[3]=1;
  const {use,get,step,state}=open(s);
  use('pills',null,'#app header');use('pillTab',3);step();
  assert.equal(get('#effect-info-0').textContent,'修为已足');
  assert.ok(get('#sheet [data-a="x-drink"][data-id="0"]').disabled);
  use('x-drink',3);assert.equal(state().paths.effects[1]-state().clock,600000);
  const empty=role();empty.pills[0]=0;
  const next=open(empty);next.use('pills',null,'#app header');next.use('pillTab',3);
  assert.equal(next.get('#effect-info-0').textContent,'暂无库存');
});
test('未穿戴装备的修士可从洗练页前往秘境或在行囊选装备',()=>{
  for(const equipped of [false,true]){
    const s=role();
    if(equipped)G.keep(s,G.makeGear(s,0,1,2,()=>.5));
    const {click,use,document}=open(s);
    click('#nav-journey');use('x-forgeTab',0);use('x-forgeTab',2);
    assert.equal(document.querySelectorAll('#sheet [data-a="bag"],#sheet [data-a="zones"]').length,1);
    use(equipped?'bag':'zones');
    assert.equal(document.querySelector('#nav [aria-current="true"] span').textContent,equipped?'行囊':'历练');
    if(!equipped)assert.equal(document.querySelector('#nav-zones').getAttribute('aria-current'),'true');
  }
});
test('连炼十炉逐炉判定，库存、任务与十次单炼一致，缺料时不抽取也不扣款',()=>{
  const X=G.X;
  for(const id of [0,1,2]){
    const s=role(40);s.paths.build[3]=1;s.paths.artOwned[1]=true;X.act(s,'bind',1);
    const t=structuredClone(s);const stream=()=>{let i=0;return ()=>[.99,.12,.6,.2,.09,.3,.22][i++%7]};
    const random=stream();for(let i=0;i<10;i++)X.act(t,'brew',id,random);
    assert.match(X.act(s,'brewTen',id,stream()),/炼成/);assert.deepEqual(s,t);assert.ok(s.crafted>0&&s.crafted<10);
    for(const k of ['herbs','iron','fruit']){
      const need=X.brewQuote(s,id,10)[k];if(!need)continue;
      const v=structuredClone(s);v.paths[k]=need-1;const old=structuredClone(v);
      assert.match(X.act(v,'brewTen',id,()=>assert.fail('缺料仍在判定')),/不足/);assert.deepEqual(v,old);
    }
  }
});
test('御灵丹列明灵果用量，连炼需要确认，取消不扣费，库存不足无法再点',()=>{
  const s=role(18);s.paths.build[3]=10;
  const {use,click,text,get,state}=open(s);use('pills',null,'#app header');use('pillTab',1);
  assert.match(text(),/每炉需灵草 16 · 玄铁 12 · 灵果 30/);
  use('x-askBrew',2);assert.match(get('#popup').textContent,/灵果 ×300/);
  click('#popup .cross');assert.equal(state().paths.fruit,500);
  use('x-askBrew',2);use('x-brewTen',2,'#popup');
  const a=state().paths;assert.deepEqual([a.herbs,a.iron,a.fruit],[340,380,200]);
  assert.equal(state().stones,s.stones);assert.equal(state().crafted,10);
  assert.ok(get('#sheet [data-a=x-askBrew][data-id="2"]').disabled);
});

test('洞府与自动炼丹面板预告下一产量档，满级不再提示升级',()=>{
  for(const [level,next,yieldMax] of [[0,1,1],[2,4,2],[5,7,3],[9,10,4],[10,null,null]]){
    const s=role();s.paths.build[3]=level;
    const p=open(s);p.use('pills',null,'#app header');p.use('pillTab',2);
    const expected=next+' 级每次最多 '+yieldMax+' 枚';
    if(next)assert.ok(p.text().includes(expected));else assert.match(p.text(),/已达最高档/);
    p.use('x-go',1);
    if(next)assert.ok(p.text().includes(expected));else assert.doesNotMatch(p.text(),/级每次最多/);
  }
});
