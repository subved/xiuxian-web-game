'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');

// Fix only the random rolls. Exercise the real pricing, verification, saving
// and popup actions, capturing requests at the presentation boundary.
function actor({fresh=false,prefs={},writable=()=>true,grades=[3],quiet=false}={}){
  const initial=role();
  initial.quiet=quiet;
  initial.fate={root:0,grade:2,apt:[92,67,47,88,51]};
  const storage=fresh?{}:{[key]:JSON.stringify(initial)},sounds=[];
  let rolls=0;
  function next(){
    const seq=[.66,[.66,.32,.11,.02][grades[rolls++%grades.length]],.25,.55,.13,.51,.99];
    return ()=>seq.shift();
  }
  const model={...G,reroll:s=>G.reroll(s,next()),refineFate:s=>G.refineFate(s,next())};
  const fx={mix(){},warm(){},start(){},advance(){},before(){},click(){},
    fxPrefs:()=>({quality:1,skip:true,...prefs}),cultivate:event=>sounds.push({...event})};
  const window={Yun:model,YunPresentation:{create:()=>fx},addEventListener(){}};
  const p=ui(storage,writable,0,null,null,{window});
  const q=selector=>p.document.querySelector('#popup '+selector);
  const click=name=>p.click('[data-a='+name+']');
  const open=()=>{p.click('#person');click('refine')};
  return {...p,open,q,click,sounds,initial,rolls:()=>rolls};
}
test('免费重测不打断输入，连续重测即时替换五行印，只保留最后一次结果',()=>{
  const p=actor({fresh:true,grades:[0,1,2,3]});
  const input=p.q('#heroName');input.value='雪见';
  for(let i=0;i<4;i++){
    p.click('reroll');
    const card=p.q('#birthRoll .birth');
    assert.equal(card.dataset.fateFx,'free');
    assert.equal(card.style.getPropertyValue('--fateTime'),'200ms');
    assert.equal(+card.dataset.grade,i);
    assert.equal(card.querySelectorAll('.apt b').length,5);
    assert.equal(p.q('#heroName'),input);assert.equal(p.q('.fateDraft'),null);
  }
  assert.equal(p.rolls(),4);
  assert.deepEqual(p.sounds.map(s=>s.cue),['select','ink','dew','gem']);
  p.click('confirmRole');
  assert.equal(p.state().name,'雪见');assert.equal(p.state().fate.grade,3);
  assert.equal(p.state().fateOffer,undefined);
});
test('候选按五行显示增减与持平，重开保留差值和原费用，只有换用时归印',()=>{
  const p=actor();
  p.open();p.click('fateRoll');
  const {fateOffer,stones}=p.state();
  assert.equal(stones,p.initial.stones-G.fateCost(p.initial));
  assert.deepEqual(p.state().fate,p.initial.fate);
  assert.equal(p.q('.fateHeaven').style.getPropertyValue('--fateTime'),'1500ms');
  assert.equal(p.q('.fateWheel').children.length,5);assert.equal(p.q('.fateSeal'),null);
  const delta=()=>[...p.q('.fateDraft').querySelectorAll('.fateDiff')].map(node=>node.textContent);
  const expected=['−37','+6','−17','+49','持平'];
  assert.deepEqual(delta(),expected);assert.match(p.q('.fateHeading').textContent,/尚未生效/);
  assert.deepEqual(p.sounds,[{cue:'wind',second:'gem',delay:.6}]);
  p.click('close');p.open();
  assert.equal(p.q('[data-fate-fx]'),null);assert.equal(p.q('.fateWheel'),null);
  assert.deepEqual(delta(),expected);assert.equal(p.rolls(),1);assert.equal(p.sounds.length,1);
  p.click('fateTake');
  assert.ok(p.q('.avatar .fateSeal'));assert.equal(p.q('.birth').dataset.fateFx,'take');
  assert.equal(p.sounds.at(-1).cue,'seal');assert.equal(p.state().stones,stones);
  assert.deepEqual(p.state().fate,fateOffer);assert.equal(p.state().fateOffer,undefined);
  assert.deepEqual(G.restore(JSON.stringify(p.state())).fate,fateOffer);
});
test('首次四个品阶各自落印，保留原有不退款，仅简化已看过的品阶',()=>{
  const p=actor({grades:[0,1,2,3,3]});
  p.open();
  for(const [ms,cue] of [[300,'ink'],[500,'dew'],[800,'level'],[1500,'gem'],[240,'gem']]){
    p.click('fateRoll');
    assert.equal(p.q('.fateDraft').style.getPropertyValue('--fateTime'),ms+'ms');
    assert.equal(!!p.q('.fateWheel'),ms!==240);
    assert.equal(!!p.q('.fateEarth'),ms===800);
    assert.equal(!!p.q('.fateHeaven'),ms===1500);
    assert.equal(p.sounds.at(-1).second||p.sounds.at(-1).cue,cue);
    p.click('fateKeep');
    assert.deepEqual(p.state().fate,p.initial.fate);assert.equal(p.q('.fateSeal'),null);
    assert.equal(p.q('.birth').dataset.fateFx,'keep');assert.equal(p.sounds.at(-1).cue,'close');
    p.click('refine');
  }
  assert.equal(p.state().stones,p.initial.stones-5*G.fateCost(p.initial));
  assert.equal(p.rolls(),5);
});
test('静音模式不调音效，关闭简化时同品阶可再次播放',()=>{
  const p=actor({quiet:true,prefs:{skip:false}});
  p.open();
  for(let i=0;i<2;i++){
    p.click('fateRoll');assert.ok(p.q('.fateHeaven'));
    p.click('fateKeep');p.click('refine');
  }
  assert.equal(p.sounds.length,0);
});
test('改命写档失败无演出，减少动态效果和省电模式都保留候选差值',()=>{
  for(const prefs of [{reduced:true},{eco:true},{quality:0}]){
    let write=true;
    const p=actor({prefs,writable:()=>write});
    p.open();write=false;p.click('fateRoll');
    assert.match(p.q('#insideNote').textContent,/未扣除灵石/);
    assert.equal(p.q('.fateDraft'),null);assert.equal(p.state().stones,p.initial.stones);
    assert.equal(p.sounds.length,0);
    write=true;p.click('fateRoll');
    assert.equal(p.state().stones,p.initial.stones-G.fateCost(p.initial));
    assert.equal(p.q('.fateWheel'),null);
    assert.equal(p.q('.fateDraft').querySelectorAll('.fateDiff').length,5);
    assert.deepEqual(p.sounds,[{cue:'gem'}]);
    if(prefs.reduced)assert.equal(p.q('[data-fate-fx]'),null);
    p.click('fateTake');
    if(prefs.reduced)assert.equal(p.q('.fateSeal'),null);
    assert.equal(p.state().fate.grade,3);
  }
});
