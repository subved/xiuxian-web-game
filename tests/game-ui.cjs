'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js'));
const start=Date.UTC(2024,3,3,15,59,59);
function role(lv=18){
  const s=G.fresh(start,()=>.4);G.chooseRole(s,'female','云初');s.auto=false;s.lv=lv;
  s.paths.wisdom=s.paths.herbs=s.paths.iron=s.paths.fruit=500;
  s.stones=10000;s.pills[2]=60;return s;
}
const key='yunxiu.save.v3';
function ui(storage,canWrite=()=>true,awayMs=0,cloudClient,fetchStory,timers={},install){
  const read=f=>readFileSync(path.join(base,f),'utf8');
  const {document,Event}=parseHTML(read('index.html'));
  for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.open=true;d.close=()=>d.open=false}
  let now=start,loop;
  try{now=G.readSave(storage[key])?.clock??start}catch{/* malformed primary for recovery tests */}
  now+=awayMs;
  const {dotActor,dotEnemy,sheetUrl}=require(path.join(base,'landscape.js')).YunScenery;
  const listeners={};
  const window={Yun:G,YunScenery:{dotActor,dotEnemy,sheetUrl},navigator:{onLine:true},
    addEventListener(type,fn){(listeners[type]??=[]).push(fn)}};
  if(install)window.YunInstall=install;
  window.localStorage={getItem:k=>storage[k]??null,setItem(k,v){if(!canWrite(k))throw Error('quota');storage[k]=v},removeItem(k){delete storage[k]}};
  const ctx=vm.createContext({window,document,performance:{now:()=>now},setInterval:f=>loop=f,setTimeout(){},clearTimeout(){},...timers,
    localStorage:window.localStorage,
    Date:class extends Date{static now(){return now}}});
  if(cloudClient){
    vm.runInContext(read('cloud.js'),ctx);
    const make=window.YunCloud.create;
    window.YunCloud.create=options=>make({...options,load:async()=>cloudClient});
  }
  const books=['chronicles.js','whispers.js','hearts.js','chambers.js'];
  if(fetchStory){
    const add=document.head.appendChild.bind(document.head);
    document.head.appendChild=element=>{
      add(element);
      if(element.tagName==='SCRIPT')queueMicrotask(()=>{
        const file=element.src.split('?')[0];
        const key=file.match(/^pack\/(tales|whispers|hearts|chambers)-[a-f0-9]{16}\/(?:\d+|mail)\.js$/)?.[1];
        const volume=key?key==='tales'?'chronicles.js':key+'.js':file;
        assert.ok(books.includes(volume),file);
        if(!fetchStory(volume,file))return element.onerror();
        vm.runInContext(read(file),ctx);element.onload();
      });
      return element;
    };
  }
  for(const name of ['motion.js','elements.js','stone-collection.js','stone-art.js','stonehouse.js','journey.js','gate-ui.js','alchemy.js',...(fetchStory?[]:books),'wall-ui.js','duo-ui.js','social.js','friends.js','guide.js','wild-ui.js','game.js'])vm.runInContext(read(name),ctx);
  return {document,network(online){
    window.navigator.onLine=online;
    for(const fn of listeners[online?'online':'offline']||[])fn({});
  },state:()=>G.readSave(storage[key]),step(ms=1500){now+=ms;loop()},
    click(name,id=0){
      const q=name.startsWith('#')||name.startsWith('[')?name:'[data-a="y-'+name+'"][data-id="'+id+'"]';
      const target=document.querySelector('#popup '+q)&&document.getElementById('popup').open?
        document.querySelector('#popup '+q):document.querySelector(q);
      assert.ok(target&&!target.disabled,q);
      target.dispatchEvent(new Event('click',{bubbles:true}));
    }};
}
// Test helpers only. A real fight always advances through automatic rounds.
function completeRaid(s){
  if(!s.bonds.raid||s.bonds.raid.status)return false;
  while(G.Bonds.turn(G,s)){}
  return !!s.bonds.raid.status;
}
function expireRaid(s){
  const m=s.bonds.raid;
  if(!m||m.status)return false;
  // Payout-only fixture skips all earlier hazards, like a pre-132 fight.
  if(m.kind===0&&m.legend)delete m.legend.omens;
  // No outgoing damage while testing a specific payout boundary.
  m.turn=m.cap-1;m.charge=m.burn=m.poison=0;
  for(const u of m.team)u.frozen=1;
  return G.Bonds.turn(G,s);
}
function watchRaid(p){
  for(let i=0;i<p.state().bonds.raid.cap&&!p.state().bonds.raid.status;i++)p.step(2600);
  assert.ok(p.state().bonds.raid.status);
}
module.exports={G,start,role,key,ui,completeRaid,expireRaid,watchRaid};
