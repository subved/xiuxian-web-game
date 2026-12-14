'use strict';
// A controlled 180ms clock and real HTML nodes. Counts mutations, not GPU frame rates.
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
function scene(folder=root,novice=true){
  const G=require(path.join(folder,'world.js'));
  const load=name=>fs.readFileSync(path.join(folder,name),'utf8');
  const {document,Event}=parseHTML(load('index.html'));
  const half=()=>.5,s=G.fresh(0,half);
  G.chooseRole(s,'female','初夏');s.auto=novice;s.lv=novice?0:26;s.road.time=G.Road.at[s.lv];
  G.start(s,0);s.run.enemy=1;
  let now=0,raw=JSON.stringify(s),tick,full=0,scans=0,stats=0;
  const window={addEventListener(){},Yun:{...G,bestSet(...a){scans++;return G.bestSet(...a)},stats(...a){stats++;return G.stats(...a)}}};
  for(const el of document.querySelectorAll('dialog')){
    el.showModal=()=>{el.open=true};el.close=()=>{el.open=false};
  }
  const sheet=document.getElementById('sheet');
  const proto=Object.getPrototypeOf(Object.getPrototypeOf(sheet));
  let element=proto;
  while(!Object.getOwnPropertyDescriptor(element,'innerHTML'))element=Object.getPrototypeOf(element);
  const inner=Object.getOwnPropertyDescriptor(element,'innerHTML');
  Object.defineProperty(sheet,'innerHTML',{get:()=>inner.get.call(sheet),set(v){full++;inner.set.call(sheet,v)}});
  const store='yunxiu.save.v3';
  const context=vm.createContext({window,document,
    localStorage:{getItem(k){return k===store?raw:null},setItem(k,v){if(k===store)raw=v}},
    Math:Object.assign(Object.create(Math),{random:half}),Date:class extends Date{static now(){return now}},
    setTimeout(){},clearTimeout(){},setInterval(fn){tick=fn},performance:{now:()=>now}
  });
  for(const file of ['journey.js','game.js'])vm.runInContext(load(file),context);
  const get=q=>document.querySelector(q);
  const click=q=>get(q).dispatchEvent(new Event('click',{bubbles:true}));
  click('#nav-zones');scans=stats=full=0;
  return {document,click,get,read:()=>JSON.parse(raw),
    advance(n){for(let i=0;i<n;i++){now+=180;tick()}},
    stats:()=>({ms:now,full,scans,stats})};
}
if(require.main===module){
  for(const folder of [...process.argv.slice(2).map(v=>path.resolve(v)),root]){
    const battle=scene(folder);
    battle.advance(333);console.log(path.basename(folder),battle.stats());
  }
}
module.exports={scene};
