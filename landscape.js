/* Layered ink landscapes and character motion. There are no game ticks here. */
(function(root){
'use strict';
const tau=2*Math.PI,{cos,sin}=Math;
const palettes=[
 ['#184848','#d5e7be','#a9faca'],['#123454','#abdffe','#82ddff'],
 ['#692631','#ff9f42','#ff733f'],['#141435','#7f7cbe','#a2ecdf'],
 ['#375a77','#ffe3a1','#ffe19d'],['#222957','#a9afe6','#ddd4ff'],
 ['#152f30','#a5bb73','#a3ed86'],['#071b46','#716bb6','#9be2ff'],
 ['#594373','#ffbabb','#ffd0df'],['#130e2d','#765da6','#d8b8ff']
];
function halo(g,x,y,r,col,power=.65){
  g.save();g.globalAlpha*=power;
  const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#fff9da');grad.addColorStop(.19,col);grad.addColorStop(1,col+'00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function stroke(g,color,w=1){g.strokeStyle=color;g.lineWidth=w;g.stroke()}
function line(g,x,y,X,Y,col,w=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(g,col,w);
}
function circle(g,x,y,r,col,w=1,fill=false){
  g.beginPath();g.arc(x,y,r,0,tau);
  if(fill){g.fillStyle=col;g.fill()}else stroke(g,col,w);
}
function leaf(g,x,y,r,a,col){
  g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-r,0);
  g.quadraticCurveTo(0,-r*.6,r,0);g.quadraticCurveTo(0,r*.48,-r,0);g.fillStyle=col;g.fill();g.restore();
}
function cloud(g,x,y,w,h,col,alpha){
  g.save();g.translate(x,y);g.scale(1,h/w);halo(g,0,0,w,col,alpha);g.restore();
}
function seal(g,x,y,r,t,col,flat=.39,level=1){
  g.save();g.translate(x,y);g.scale(1,flat);g.rotate(t*.24);
  circle(g,0,0,r,col+'aa',1.6);circle(g,0,0,r*.95,'#ffedb9ae',.86);circle(g,0,0,r*.75,col+'8d',1.2);
  for(let i=0;i<48;i++){
    const a=tau*i/48,u=cos(a),v=sin(a);
    line(g,r*u*.95,r*v*.95,r*u*(i%3?.923:.876),r*v*(i%3?.923:.876),col+'d9',1.4);
    if(!(i%6)){
      line(g,r*u*.75,r*v*.75,cos(a+tau*.375)*r*.75,sin(a+tau*.375)*r*.75,col+'75',1.4);
      halo(g,r*u,r*v,r*.102,col,.79);
    }
  }
  if(level>1){
    g.rotate(-t*.47);
    for(let i=0;i<8;i++){
      g.rotate(tau/8);
      for(let j=0;j<3;j++){
        const y=r*(.79+j*.04),k=(i>>j)&1?.002:.015;
        for(const f of [-1,1])line(g,r*f*k,y,r*f*.064,y,'#ffe4ad',1.9);
      }
    }
  }
  g.restore();
}
function bolt(g,x,y,height,w,col,phase){
  g.beginPath();g.moveTo(x,y);
  for(let i=1;i<=11;i++){
    const dx=w*sin(phase+i*28)*(.6+sin(i*.6)*.4),a=x+dx,b=y+i*height/11;
    g.lineTo(a,b);
    if(i===4||i===7){g.lineTo(a+w*.9,b+height*.06);g.lineTo(a+w*.7,b+height*.13);g.moveTo(a,b)}
  }
  stroke(g,col+'55',6);stroke(g,'#f5f5ff',1.4);
}
function temple(g,x,y,s,col){
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;g.fillRect(-6,-38,12,38);
  for(let i=0;i<4;i++){
    const w=18-2*i,b=-8-i*10;
    g.beginPath();g.moveTo(-w,b-1);g.quadraticCurveTo(-w*.5,b+2,0,b-9);
    g.quadraticCurveTo(w*.5,b+2,w,b-1);g.quadraticCurveTo(0,b+7,-w,b-1);g.fill();
    line(g,-3,b+5,3,b+5,'#ffe6a9',1.7);
  }
  line(g,0,-53,0,0,col);g.restore();
}
// Native and GPU use the same original cels and one combat clock.
const artBase=typeof document!=='undefined'&&document.documentElement?.dataset.edition==='pixi'?'../art/':'art/';
const packs=typeof document!=='undefined'&&document.documentElement?.dataset.sheets;
const garden=typeof document!=='undefined'&&document.documentElement?.dataset.garden;
const spiritDir=garden?'bonds/'+garden+'/':'';
const spiritTile=name=>!!spiritDir&&name.startsWith(spiritDir);
const books=new Map();
const {action,beat,strike,familiarFrame,partySpeed}=root.YunMotion||require('./motion.js').YunMotion;
const heroSheet=(female,portraits=false,dots=false)=>dots?'dot/h'+Number(female):portraits?'wanderer':female?'sword-peach':'sword-jade';
const faces=['spirits','ancients','wilds','beyond','thicket','celestials','tempest'];
// Four enemies per row. The largest repeating route spans eight rows.
// Hold that route between laps, then drop both sheets on eviction.
const monsterDeck=mob=>mob>>2;
const maxDecks=8;
// Portrait slots follow the two map covers, independently of encounter order.
const lords=[35,39,43,47,5,13,19,23,2,31];
// Packed in encounter order. Each enemy has an idle, attack and hit cel.
const dotOrder=[
  32,33,34,1,64,65,66,67,68,0,35,36,
  3,37,69,38,70,71,72,4,73,39,40,6,
  41,74,75,42,76,7,77,8,78,43,44,45,
  9,79,80,81,10,82,46,83,47,48,49,50,
  84,52,85,54,86,12,87,51,88,5,24,61,
  25,89,90,59,91,92,60,93,13,16,17,18,
  94,53,95,96,97,11,98,19,56,20,21,99,
  57,100,101,22,102,58,103,23,55,104,105,106,
  26,107,14,108,2,28,29,30,63,62,109,27,
  110,111,15,31
];
const dotEnemies=[];
// One 96 px stride. Regular sprites have 8 px of padding on every side.
const dotSizes=Object.freeze({hero:128,regular:80,elite:96,lord:160,pet:64});
const dotElites=new Set([34,67,37,70,4,41,76,8,9,81,46,50,85,51,25,90,60,18,95,10,11,21,100,22,58,55,105,26,14,30,62,27,111,15]);
dotOrder.forEach((id,i)=>{
  const lord=lords.includes(id);
  dotEnemies[id]={name:lord?'dot/l'+id:'dot/m'+Math.floor(i/12),side:lord?dotSizes.lord:dotElites.has(id)?dotSizes.elite:dotSizes.regular,cols:lord?3:6,start:lord?0:i%12*3};
});
function dotEnemy(id){return dotEnemies[id]}
// Slots 0 and 1 are the leads. Each companion owns one row of six poses.
// Both the garden and the party renderer take the first pose as standing idle.
function dotActor(slot){
  if(slot<2)return {name:heroSheet(slot===1,false,true),side:dotSizes.hero,cols:4,rows:8,row:0};
  const id=slot-2;
  return {name:'dot/c'+Math.floor(id/3),side:96,cols:6,rows:3,row:id%3};
}
// Prefer whole device pixels per texel. On narrow screens an exact multiple
// can clip the sprite, so keep the bounded footprint and snap both edges.
function spritePx(span,dpr,cell=0){
  const px=Math.round(span*dpr),near=cell&&Math.round(px/cell)*cell;
  return near&&Math.abs(near-px)<=px*.075?near:px;
}
// Both renderers use the same foot lines. A tall raised sword needs a
// little extra clearance, while the wider boss sprites can fill the lane.
function dotSpans(a,b,boss,w,dpr,mob,elite){
  const hero=spritePx(a.r*2.39,dpr,dotSizes.hero);
  const foe=spritePx(b.r*(boss?2.68:elite?2.29:2.04),dpr,dotEnemy(mob).side);
  return {hero,foe:Math.min(foe,Math.floor((w-b.x-2)*2*dpr))};
}
function faceSheet(mob){
  const n=lords.indexOf(mob);
  return n<0?faces[mob>>4]:n<6?'mountain-lords':'ancient-lords';
}
// Only the small arena gets the extra density. Keep full-screen scenery at
// its original budget, and cap both GPU and 2D surfaces on large tablets.
function battleDpr(w,h,o,device=root.devicePixelRatio||1){
  const cap=o.eco?1:([1.5,2.25,3][o.quality]??o.dpr??1);
  return Math.min(device,cap,2048/w,1536/h,Math.sqrt(1500000/(w*h)));
}
let lastVisit=-1,entry=null,entryMob=-1,sheetVersion=0;
const decks=[],entries=[];
// Matches tests/gpu/pack-entry.cjs. Slots 0 and 1 are the two leads.
// Include opponents from advancement trials held outside their usual zone.
function entryRoster(G,zone){
  const trials=G.gates.filter(g=>g?.trial?.z===zone).map(g=>g.trial.id);
  return [...new Set([...G.zones[zone].mobs,...trials])];
}
function install(name,image){books.set(name,image);sheetVersion++}
// Cache source sheets separately from scene textures. Tokens prevent a slow
// decode from reinstalling art evicted during a scene switch.
const pending=new Map(),requestedAt=new WeakMap(),guests=[],failures=new Map();
function evict(name){pending.delete(name);books.delete(name);failures.delete(name)}
// Re-evaluate on each scene change. Unknown network APIs keep the normal path.
function constrained(){
  const nav=root.navigator,c=nav?.connection;
  return nav?.onLine===false||!!(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType)||
    c.downlink>0&&c.downlink<1.5||c.rtt>=400));
}
function canPrefetch(){
  return !constrained()&&!(typeof document!=='undefined'&&document.hidden);
}
function sheetUrl(name){
  if(spiritTile(name)||/^bonds\/(?:v[\d.]+\/)?i\d+$/.test(name))return artBase+name+'.webp';
  const version=name.startsWith('dot/')?'v20.38':name.startsWith('entry-')?'v19.4':name.startsWith('bonds/')?'v17.0':/^(legends|duel)/.test(name)?'v14.5':name.startsWith('sword-')?'v14.4':'v14.3';
  return artBase+name+'.webp?v='+version;
}
function requestSheet(name,priority='auto'){
  if(books.has(name)||!root.Image){
    const img=pending.get(name);
    if(img&&priority!=='low'){
      if(Date.now()-requestedAt.get(img)>15000)img.onerror();
      else if(img.fetchPriority==='low')img.fetchPriority=priority;
    }
    return;
  }
  const failure=failures.get(name);
  if(failure&&Date.now()<failure.at)return;
  const img=new root.Image();
  img.decoding='async';
  img.fetchPriority=priority;
  books.set(name,null);pending.set(name,img);requestedAt.set(img,Date.now());
  img.onload=()=>{
    if(pending.get(name)!==img)return;
    pending.delete(name);failures.delete(name);install(name,img);
  };
  // Retry only when a visible scene asks again. No timers survive eviction.
  img.onerror=()=>{
    if(pending.get(name)!==img)return;
    pending.delete(name);books.delete(name);sheetVersion++;
    const step=Math.min(3,(failure?.step??-1)+1);
    failures.set(name,{step,at:Date.now()+[1000,3000,8000,30000][step]});
  };
  img.src=sheetUrl(name);
}
function sheet(name){
  if(name.startsWith('bonds/')||/^dot\/[bc]/.test(name)){
    const i=guests.indexOf(name);
    if(i!==-1)guests.splice(i,1);
    guests.push(name);
    if(guests.length>8)evict(guests.shift());
  }
  requestSheet(name);return books.get(name);
}
function usage(){
  let bytes=0;
  for(const image of books.values())if(image)bytes+=image.naturalWidth*image.naturalHeight*4;
  return {sheets:books.size,guests:guests.length,pending:pending.size,bytes};
}
function entryFor(zone){
  if(!root.Yun?.zones?.[zone])return null;
  let item=entries[entries.length-1];
  if(item?.zone!==zone){
    const i=entries.findIndex(e=>e.zone===zone);
    item=i<0?{zone,name:'entry-'+zone,mobs:entryRoster(root.Yun,zone)}:entries.splice(i,1)[0];
    entries.push(item);
    if(entries.length>2)evict(entries.shift().name);
  }
  requestSheet(item.name,'high');
  return item;
}
function deckFor(id,actions,priority='auto'){
  const faces=typeof id==='string';
  requestSheet(faces?id:'legends'+id,priority);
  if(!faces&&actions)requestSheet('duel'+id,priority);
  // Keep the current group most recent and the lookahead immediately behind it.
  const ahead=priority==='low';
  if(decks[decks.length-(ahead?2:1)]===id)return;
  const at=decks.indexOf(id);
  if(at!==-1)decks.splice(at,1);
  if(ahead)decks.splice(decks.length-1,0,id);
  else decks.push(id);
  if(decks.length>maxDecks){
    const old=decks.shift();
    if(typeof old==='string')evict(old);
    else{evict('legends'+old);evict('duel'+old)}
  }
}
// The foreground, party and preview all use the same cache. A cropped
// scene counts as ready only for its own zone. Fall back to the source atlas
// if an asset is missing, or for loose files without a generated manifest.
const landscapes=[];
let currentScene='realmscapes';
function sceneKey(zone){
  return packs&&Number.isInteger(zone)&&zone>=0&&zone<10?packs+'/scene-'+zone:'realmscapes';
}
function backdrop(zone){
  const key=sceneKey(zone);
  if(key!=='realmscapes'&&!books.get('realmscapes')){
    if(landscapes[landscapes.length-1]!==key){
      const pos=landscapes.indexOf(key);
      if(pos>=0)landscapes.splice(pos,1);
      landscapes.push(key);
      if(landscapes.length>3)evict(landscapes.shift());
    }
    if(!failures.has(key))requestSheet(key,'high');
    if(!failures.has(key))return books.get(key);
  }
  return sheet('realmscapes');
}
function warm(female,portraits,zone,mob,dots=false){
  if(!canPrefetch())return;
  lastVisit=performance.now();
  if(!portraits&&!dots&&zone!=null)entryFor(zone);
  if(packs&&zone!=null)backdrop(zone);
  requestSheet(heroSheet(female,portraits,dots),zone==null?'low':'auto');
  if(mob!=null)deckFor(dots?dotEnemy(mob).name:portraits?faceSheet(mob):monsterDeck(mob),false);
}
function prepare(f,run){
  const {mob,female,reduced,zone,arena}=f,{portraits}=f.settings;
  let dotFallback=false;
  if(f.settings.dots&&dotEnemy(mob)){
    const hero=heroSheet(female,false,true),id=dotEnemy(mob).name;
    requestSheet(hero);deckFor(id,false);
    if(!failures.has(id)&&!failures.has(hero)){
      entry=null;entryMob=mob;
      if(arena.hasAttribute&&arena.hasAttribute('data-hero-ready')!==!!books.get(hero))
        arena.toggleAttribute('data-hero-ready',!!books.get(hero));
      if(books.get(id)&&run?.z===zone&&!run.trial&&!run.tower&&!run.vow&&canPrefetch()){
        const next=dotEnemy(root.Yun?.zones?.[zone]?.mobs[run.w+1]);
        if(next&&next.name!==id)deckFor(next.name,false,'low');
      }
      currentScene=sceneKey(zone);backdrop(zone);return;
    }
    // Network/decoder failure: display the original set during retry backoff.
    dotFallback=true;
    f.settings={...f.settings,dots:false};
  }
  entry=portraits?null:entryFor(zone);
  entryMob=mob;
  const hero=heroSheet(female,portraits);
  // Under congestion, let the small poses arrive first. During a dot retry
  // they can cover both actors without pulling a second full set of textures.
  const compact=entry&&constrained()&&!failures.has(entry.name)&&entry.mobs.includes(mob);
  const wait=compact&&(!standby()||dotFallback);
  if(!wait)requestSheet(hero);
  const shown=!!revision(hero);
  if(arena.hasAttribute&&arena.hasAttribute('data-hero-ready')!==shown)
    arena.toggleAttribute('data-hero-ready',shown);
  if(!wait&&mob>=0&&mob<112){
    const id=portraits?faceSheet(mob):monsterDeck(mob);
    deckFor(id,!reduced&&(!compact||!!books.get('legends'+id)));
    // Scout just the next different group, once the current idle is available.
    if(!portraits&&run?.z===zone&&!run.trial&&!run.tower&&!run.vow&&
      canPrefetch()&&books.get('legends'+id)){
      const route=root.Yun?.zones?.[zone]?.mobs;
      for(let i=run.w+1;i<route?.length;i++){
        const next=monsterDeck(route[i]);
        if(next!==id){deckFor(next,!reduced,'low');break}
      }
    }
  }
  currentScene=sceneKey(zone);
  backdrop(zone);
}
function standby(){return entry&&books.get(entry.name)}
// Reuse the HUD's familiar slots so a low-power redraw and WebGL both
// show identical pets. The original icon stays until the atlas is decoded.
const companionSlots=new WeakMap();
function familiars(f){
  const host=f.arena,dots=!!f.settings.dots;
  if(!host.toggleAttribute)return;
  if(host.hasAttribute('data-dot')!==dots)host.toggleAttribute('data-dot',dots);
  if(host.id!=='liveArena')return;
  let slots=companionSlots.get(host);
  if(!slots){
    slots=Array.from(host.querySelectorAll('.battlePet'),el=>({el,enemy:el.id==='foeAlly'}));
    companionSlots.set(host,slots);
  }
  for(const item of slots){
    const {el,enemy}=item;
    if(!dots||el.hidden){el.classList.remove('dotReady');continue}
    const id=Number(enemy?el.dataset.helper:el.dataset.pet);
    const pose=familiarFrame(f,enemy);
    const wild=!enemy&&el.dataset.wild!==undefined;
    const cell=enemy?dotEnemy(id):wild?dotEnemy(Number(el.dataset.wild)):{name:'dot/pets',cols:9,start:3*id};
    if(!cell)continue;
    if(enemy||wild)deckFor(cell.name,false,'low');else requestSheet(cell.name);
    const img=books.get(cell.name);
    if(!img){el.classList.remove('dotReady');continue}
    if(!item.canvas){
      item.canvas=document.createElement('canvas');
      item.canvas.className='dotFamiliar';item.canvas.width=item.canvas.height=dotSizes.pet;
      item.canvas.setAttribute('aria-hidden','true');
    }
    if(item.canvas.parentNode!==el)el.append(item.canvas);
    if(!el.classList.contains('dotReady'))el.classList.add('dotReady');
    if(item.id===id&&item.pose===pose)continue;
    item.id=id;item.pose=pose;
    const g=item.canvas.getContext('2d');
    g.clearRect(0,0,dotSizes.pet,dotSizes.pet);g.save();
    if(!enemy){g.translate(dotSizes.pet,0);g.scale(-1,1)}
    paintCell(g,img,dotSizes.pet,cell.cols,cell.start+pose,true,cell.side);g.restore();
  }
}
// The Pixi texture cache must invalidate a small cel as soon as the full
// sheet arrives. ready() below still means that the requested poses exist.
function revision(name){
  if(name==='realmscapes'&&books.get(currentScene))return 1;
  if(books.get(name))return 1;
  if(standby()&&(name.startsWith('sword-')||
    name==='legends'+monsterDeck(entryMob)&&entry.mobs.includes(entryMob)))return 2;
  return 0;
}
function ready(mob,female,reduced=false,portraits=false,dots=false){
  if(dots)return !!(books.get(heroSheet(female,false,true))&&revision('realmscapes')&&books.get(dotEnemy(mob)?.name));
  const deck=monsterDeck(mob);
  return !!(books.get(heroSheet(female,portraits))&&revision('realmscapes')&&
    (portraits?books.get(faceSheet(mob)):books.get('legends'+deck)&&(reduced||books.get('duel'+deck))));
}
function away(now){
  if(lastVisit<0||now-lastVisit<60000)return;
  // Keep only the two compact entry sheets. Full action sets are disposable.
  for(const name of books.keys())if(!name.startsWith('entry-')&&!spiritTile(name))evict(name);
  failures.clear();decks.length=guests.length=landscapes.length=0;entry=null;lastVisit=-1;
}
function background(g,w,h,z){
  const img=books.get(sceneKey(z))||books.get('realmscapes');
  if(!img)return false;
  const atlas=img===books.get('realmscapes');
  const cw=img.naturalWidth/(atlas?2:1),ch=img.naturalHeight/(atlas?5:1);
  // Align the illustrated platform with the feet while allowing wide screens
  // to crop some of the sky. The last few pixels of each cell are gutters.
  const dw=Math.max(w,h*1.78),dh=Math.max(h*.87,w*.41);
  const y=Math.min(0,h*.68-dh*.76);
  g.fillStyle='#0b1820';g.fillRect(0,0,w,h);
  g.drawImage(img,atlas?cw*(z%2)+3:3,atlas?Math.floor(z/2)*ch+4:4,cw-6,ch-8,(w-dw)/2,y,dw,dh+1);
  const fade=g.createLinearGradient(0,0,0,h);
  fade.addColorStop(0,'#07162342');fade.addColorStop(.3,'#0e263a42');
  fade.addColorStop(.63,'#08203555');fade.addColorStop(.81,'#071720d4');fade.addColorStop(.87,'#091922');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
  return true;
}
// Cels are foot-aligned in square slots, with a transparent gutter to
// keep adjacent brush strokes out of the filter footprint at mobile sizes.
function paintCell(g,img,size,columns,slot,dots=false,crop){
  const stride=img.naturalWidth/columns,side=crop||stride,inset=(stride-side)/2;
  g.save();g.imageSmoothingEnabled=!dots;if(!dots)g.imageSmoothingQuality='high';
  g.drawImage(img,(slot%columns)*stride+inset,Math.floor(slot/columns)*stride+inset,side,side,0,0,size,size);
  g.restore();
}
function medallion(g,img,size,columns,slot,trim){
  const r=size/2;
  g.save();
  g.beginPath();g.arc(r,r,r*.965,0,tau);g.clip();
  g.fillStyle='#162e32';g.fillRect(0,0,size,size);
  paintCell(g,img,size,columns,slot);
  for(const [radius,width,color] of [[.94,.056,'#10272b'],[.95,.024,trim],[.897,.012,'#ffedbdcf']]){
    g.beginPath();g.arc(r,r,r*radius,0,tau);
    g.strokeStyle=color;g.lineWidth=r*width;g.stroke();
  }
  g.restore();
}
function paintHero(g,size,female,index,portraits=false,dots=false){
  const img=books.get(heroSheet(female,portraits,dots));
  if(dots){if(img)paintCell(g,img,size,4,index,true);return}
  if(!img){
    if(!portraits&&standby())paintCell(g,standby(),size,5,+female);
    return;
  }
  if(portraits)medallion(g,img,size,2,+female,'#a5f0db');
  else paintCell(g,img,size,4,index);
}
// Idle blade tips in units of the character anchor radius, shared by both renderers.
const bladeTips=[{x:.77,y:-.888},{x:.794,y:-.927}];
function bladeTip(female){return bladeTips[+female]}
function monsterCellSize(mob,frame){
  const deck=monsterDeck(mob),action=frame&&books.get('duel'+deck),idle=books.get('legends'+deck);
  if(!idle)return (standby()?.naturalWidth||0)/5;
  return action?action.naturalWidth/8:idle.naturalWidth/4;
}
function paintMonster(g,size,mob,frame=0,portraits=false,dots=false){
  if(mob<0||mob>=112||frame<0||frame>2)return false;
  if(dots){
    const cell=dotEnemy(mob),img=books.get(cell.name);if(!img)return false;
    paintCell(g,img,size,cell.cols,cell.start+frame,true,cell.side);return true;
  }
  if(portraits){
    const img=books.get(faceSheet(mob)),n=lords.indexOf(mob);
    if(!img)return false;
    medallion(g,img,size,n<0?4:n<6?3:2,n<0?mob%16:n%6,'#f6ce87');
    return true;
  }
  // Each row of four idle figures maps to four attack/recoil pairs.
  const deck=monsterDeck(mob),slot=mob%4,idle=books.get('legends'+deck);
  if(!idle){
    const preview=standby(),cell=preview?entry.mobs.indexOf(mob):-1;
    if(cell<0)return false;
    paintCell(g,preview,size,5,cell+2);
    return true;
  }
  const action=frame&&books.get('duel'+deck);
  paintCell(g,action||idle,size,action?8:4,action?slot*2+frame-1:slot);
  return true;
}
function anchor(host,selector,w,h,side){
  const rect=host.getBoundingClientRect();
  const a=host.querySelector(selector)?.getBoundingClientRect();
  if(!a?.width||!rect.width||!rect.height)return {x:w*side,y:h*.407,r:h*.274};
  return {x:(a.left+a.width/2-rect.left)*w/rect.width,
          y:(a.top+a.height/2-rect.top)*h/rect.height,r:a.width*.5*w/rect.width};
}
// The follower is a spectator, separate from combat actors and pet effects.
// One idle cel per arena, shared by Canvas and Pixi, even on auto-repeat.
const followers=new WeakMap();
function follower(f,a){
  const {arena,settings:o,density:dpr=1}=f;
  if(arena.id!=='liveArena'||arena.dataset.follower===undefined)return null;
  const id=Number(arena.dataset.follower);
  if(!Number.isInteger(id)||id<0||id>=21)return null;
  const portrait=!!o.portraits,dots=!!o.dots&&!portrait;
  const mode=portrait?'face':dots?'dot':'body';
  let sprite=followers.get(arena);
  if(!sprite||sprite.id!==id||sprite.mode!==mode){
    const cell=dots?dotActor(id+2):null;
    const name=portrait?arena.dataset.face:cell?.name||'bonds/a'+id;
    if(!name)return null;
    const img=sheet(name);
    if(!img){
      if(failures.has(name)&&!portrait)return follower({...f,settings:{...o,portraits:true,dots:false}},a);
      return null;
    }
    const cols=portrait?1:cell?.cols||6;
    const side=cell?.side||img.naturalWidth/cols;
    const image=document.createElement('canvas');
    image.width=image.height=side;
    const g=image.getContext('2d');
    if(!g)return null;
    if(portrait)medallion(g,img,side,1,0,'#abdac8');
    else paintCell(g,img,side,cols,(cell?.row||0)*cols,dots);
    sprite={id,mode,image,dots};followers.set(arena,sprite);
  }
  const r=a.r,px=spritePx(r*(portrait?1.16:dots?1.72:1.88),dpr,dots?96:0);
  const span=px/dpr,foot=a.y+r*.77;
  const lift=portrait||o.eco||f.reduced?0:Math.sin(f.time*2.5+id)*r*.021;
  const x=Math.max(span*(portrait?.53:.43),a.x-r*1.39);
  return {image:sprite.image,dots,x,y:portrait?a.y-r*.13:foot-span*.435+lift,px,foot:portrait?0:foot};
}
function nativeBattle(g,f,a,b,clock){
  const {cue,frame,dx,dy,dash,fall,vanished,flash,ex,ey,enemyFrame,air,brace,reflected}=action(f,a,b);
  const t=f.reduced||f.settings.eco?0:clock;
  const {arena,mob,female}=f;
  const r=a.r,boss=arena.classList.contains('boss');
  const {portraits,dots}=f.settings,dpr=f.density;
  const size=r*(portraits?2:2.64),h=b.r*(portraits?2:boss?2.32:2.04);
  const elite=dots&&arena.classList.contains('elite');
  const cells=dots?dotSpans(a,b,boss,f.w,dpr,mob,elite):null;
  const heroSpan=cells?cells.hero/dpr:size,enemySpan=cells?cells.foe/dpr:h;
  const right=portraits?ey:ey+b.r*1.1-(dots ? .45 : .48)*enemySpan;
  function place(x,y,span){
    const px=Math.round(span*dpr);
    g.translate(Math.round(x*dpr-px/2)/dpr,Math.round(y*dpr-px/2)/dpr);
    return px/dpr;
  }
  const charge=arena.classList.contains('danger');
  g.save();
  const shadow=(x,y,s)=>{
    g.save();g.translate(x,y);g.scale(1,.17);
    const grad=g.createRadialGradient(0,0,s*.12,0,0,s);
    grad.addColorStop(0,'#07131cba');grad.addColorStop(1,'#06172400');
    g.fillStyle=grad;g.fillRect(-s,-s,2*s,2*s);g.restore();
  };
  const x=a.x+dx,y=a.y+dy+(dots?(size-heroSpan)*.425:0);
  const friend=follower(f,a);
  if(friend){
    if(friend.foot)shadow(friend.x,friend.foot,r*.85);
    g.save();
    const side=place(friend.x,friend.y,friend.px/dpr);
    g.imageSmoothingEnabled=!friend.dots;
    g.drawImage(friend.image,0,0,side,side);g.restore();
  }
  shadow(x,a.y+r*1.12,r*1.24);g.globalAlpha=1-vanished;shadow(ex,b.y+b.r*1.1,b.r*(1.19-.35*air));g.globalAlpha=1;
  seal(g,x,a.y+r*1.08,r*(.98+.035*sin(t*2)),t,female?'#ffcdde':'#a8ffdf',.155);
  if(charge||brace>.1)seal(g,ex,b.y+b.r*1.04,b.r*(.76+.24*brace),t,'#ff8258',.19);
  else if(elite&&!vanished)seal(g,ex,b.y+b.r*1.04,b.r*.95,-t,'#ffd477',.20);
  if(brace>0&&!f.settings.eco)halo(g,ex,right,h*.76,'#ffb05b',brace*.39);
  if(cue&&dash&&f.settings.quality&&!f.settings.eco){
    g.save();g.globalAlpha=.25*dash;g.translate(a.x+dx*.41-heroSpan*.5,y-heroSpan*.5);
    paintHero(g,heroSpan,female,frame>=16?frame:frame<8?Math.max(4,frame-1):7,portraits,dots);g.restore();
  }
  g.save();
  g.globalAlpha=1-vanished;
  const painted=paintMonster(g,place(ex,right-vanished*b.r*.52,enemySpan),mob,enemyFrame,portraits,dots);
  if(painted!==arena.hasAttribute('data-portrait'))arena.toggleAttribute('data-portrait',painted);
  g.restore();
  g.save();
  if(cue?.loss)g.globalAlpha=1-fall*.8;
  paintHero(g,place(x,y,heroSpan),female,frame,portraits,dots);g.restore();
  if(flash)halo(g,ex,right,b.r*1.4,cue?.critical?'#ffcc64':'#a9eeff',flash*.73);
  if(reflected)halo(g,ex,right,b.r,'#74daff',.36*(1-fall));
  if(!dots&&!portraits&&!cue&&t&&revision(heroSheet(female))){
    const tip=bladeTip(female);
    halo(g,x+r*tip.x,y+r*tip.y,r*(.115+.065*sin(t*4)),'#fff2c9',.86);
  }
  g.restore();
}

function landscape(g,w,h,z){
  if(background(g,w,h,z))return;
  const [sky,light,col]=palettes[z];
  const wash=g.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,sky);wash.addColorStop(.49,light);wash.addColorStop(.93,sky);
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  const moonX=w*(z===1||z===8?.57:.44),moonY=h*.255;
  halo(g,moonX,moonY,h*.39,light,.53);
  circle(g,moonX,moonY,h*(z===1||z===7?.147:.088),z===2?'#ffb26c':'#fff7d5cc',0,true);
  if(z===7||z===5||z===9){
    for(let j=0;j<110;j++)circle(g,w*(.5+.5*sin(j*54)),h*(.24+.24*cos(j*14)),j%3*.4+.25,'#efffffca',0,true);
  }
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=220;i++){
      const x=i*w/220,t=i*.11+j*14;
      const y=h*(.34+j*.122+sin(t)*.066+sin(t*.55)*.081+.025*sin(t*7)-.105*Math.cos(x/w*tau));
      g.lineTo(x,y);
    }
    g.lineTo(w,h);g.closePath();g.fillStyle=sky+['53','89','b9','eb'][j];g.fill();
    if(j===1&&(z===8||z===4))for(let k=0;k<4;k++)temple(g,w*(.17+k*.24),h*(.48+.1*cos(k*8)),h/225*(k%2?.8:1.35),sky);
    cloud(g,.55*w,h*(.36+j*.12),w*.52,h*.09,'#f9f8ef',.2);
  }
  if(z===0||z===6||z===8)for(let j=0;j<10;j++){
    const x=w*(j<5?j*.043:1-(j-5)*.043),u=(j%3-1)*18;
    line(g,x,h*.76,x+u,-12,sky+'b5',1.5+(j%4));
    for(let k=0;k<12;k++)leaf(g,x+u*(1-k*.063)+sin(k*j)*15,k*h*.048,7+j*.58,k*2.36,z===8?'#ffc5d8b0':sky+'af');
  }
  if(z===1||z===9)for(let j=0;j<=16;j++){
    const x=w*j/16,r=h*(.04+.14*Math.abs(sin(j*2.5)));
    g.beginPath();g.moveTo(x-17,0);g.lineTo(x+3,r);g.lineTo(x+14,0);g.fillStyle=sky+'cb';g.fill();
    line(g,x+3,r,x+12,0,col+'55');
  }
  if(z===2)for(let j=0;j<6;j++){
    const x=w*(.1+.15*j);g.beginPath();g.moveTo(x,h*.76);g.lineTo(x+9,h*.66);g.lineTo(x-8,h*.61);g.lineTo(x+8,h*.5);stroke(g,'#ffbe59ab',1.6);
  }
  const base=g.createLinearGradient(0,h*.46,0,h);base.addColorStop(0,'#08162100');base.addColorStop(1,'#071921');g.fillStyle=base;g.fillRect(0,0,w,h);
}
function weatherAt(choice,now){
  return choice==='auto'?['clear','mist','clear','rain','clear','snow'][Math.floor(now/900000)%6]:choice;
}
function zoneMotion(g,w,h,z,t,count){
  const col=palettes[z][2];
  for(let j=0;j<4;j++)cloud(g,w*((j*.327+t*.025)%1),h*(.46+.092*j),w*.36,h*.066,col,.18);
  for(let i=0;i<count;i++){
    const x=(i*.615+t*(i%3+1)*.014)%1*w,y=((i*.387+t*(i%5+2)*.04)%1)*h*.84;
    if(z===0||z===8)leaf(g,x,y,3+i%4,t+i,z===8?'#fff3ea':'#a7df8f');
    else if(z===1){circle(g,x,y,1+i%2,'#ebfcffb5',0,true);if(i%7===1)line(g,x,y,x,y-8,'#badeffa9')}
    else if(z===2||z===3||z===6){
      if(z===2)line(g,x,h*.77-y,x+2,h*.82-y,'#ffcd72',1.3);
      else if(i%4===0)halo(g,x,h*.76-y*.52,6+5*sin(i+t*3),col,.7);
    }else if(z===7||z===5){
      if(i%10===0)line(g,x,y,x+54,y-18,'#fffcfdb3',1);
      else circle(g,x,y,1,'#e2faffb5',0,true);
    }else if(z===9)line(g,x,y,x-4,y+18,'#bda5ff66');
    else halo(g,x,y,3+2*sin(i+t*2),col,.63);
  }
  if(z===6||z===7||z===1){
    g.save();g.scale(1,.23);
    for(let i=0;i<6;i++)circle(g,w*((i*.13+.16)%1),h*(2.6+.095*i),8+(t*14+i*5)%29,col+'55');
    g.restore();
  }
  if((z===9||z===5)&&t%3.6<.5){
    g.save();g.globalAlpha=.75*sin(t%3.6*pi2);bolt(g,w*.49,0,h*.58,26,col,Math.floor(t/3.6)*5);g.restore();
  }
}
const pi2=tau;

// Use precisely the idle cel shared by combat and the estate. The packed
// estate tile is only a few KB and has the same immutable URL in both views.
function spiritImage(female,slot=female?1:0){
  const tile=spiritDir&&spiritDir+slot,atlas=dotActor(slot).name;
  if(tile&&books.get(tile))return books.get(tile);
  if(!tile||books.get(atlas)||failures.has(tile))return sheet(atlas);
  requestSheet(tile);
  return books.get(tile);
}
function adept(g,x,y,size,t,female,projection=false,slot=female?1:0){
  const image=spiritImage(female,slot);
  const tone=female?'#ffbbda':'#89f9e6';
  halo(g,x,y,size*.62,tone,image ? .28+.035*sin(t*2) : .48);
  if(!image)return;
  const span=Math.round(size),{side:cell,row,name}=dotActor(slot);
  // Estate tiles are already cropped. Battle atlases pack three different
  // companions, so their idle pose must come from that companion's row.
  const sy=books.get(name)===image?row*cell:0;
  g.save();
  g.globalAlpha*=projection ? .66 : .96;
  g.imageSmoothingEnabled=false;
  g.drawImage(image,0,sy,cell,cell,Math.round(x-span/2),Math.round(y-span/2),span,span);
  g.restore();
}
function homeSpirit(g,w,h,crown,r,realm,t,female){
  // Keep the feet clear of the bun. Where a short screen leaves no space
  // between the title and the bun, float over the open right shoulder.
  const limit=w<=640&&h>w?190:w>780?Math.min(96,h*.13):54;
  const bottom=crown-r*.16,available=bottom-limit;
  const desired=Math.min(r*(realm>=6 ? .78 : .55),144);
  const side=available<Math.min(desired*.76,56);
  const size=side?Math.min(desired,r*.5,h*.19):Math.min(desired,available);
  const x=w/2+(side?r*.65:0);
  const y=(side?Math.max(limit+size/2,crown):bottom-size/2)+Math.min(4,size*.05)*sin(t);
  const tint=realm>=6?'#ffe298':female?'#ffbce2':'#94ffec';
  const feet=y+size*.423;
  cloud(g,x,feet,size*.42,size*.095,tint,.83);
  g.save();g.translate(x,feet);g.scale(1,.19);
  circle(g,0,0,size*.31,tint+'da',1.5);
  circle(g,0,0,size*.24,'#fff8d5bd',1);
  g.restore();
  g.save();g.globalAlpha=.91;
  adept(g,x,y,size,t,female);g.restore();
}
function homeFrame(g,w,h,vh,s,t,o,weather,info,still){
  const portrait=w/h<=.8,scale=Math.max(w/(portrait?941:1672),vh/(portrait?1672:941));
  const center=w*.5,offset=(vh-(portrait?1672:941)*scale)*(portrait?.49:w/h>=1.9?.64:.66);
  const floor=offset+scale*(portrait?890:570),crown=offset+scale*(portrait?638:250);
  const r=Math.min(w*.335,scale*(portrait?282:322)),y=(floor+crown)*.5,realm=Math.floor(s.lv/9);
  const female=s.sex==='female',color=realm>=6?'#ffe298':female?'#ffd5ec':'#8fffe6';
  if(still){
    if(realm>=3)homeSpirit(g,w,h,crown,r,realm,0,female);
    return;
  }
  const pulse=.5+.5*sin(t*2.3),tap=Math.max(0,1-(performance.now()-info.tap)/1000);
  const hour=new Date().getHours(),dusk=hour<6||hour>=19;
  const wash=g.createLinearGradient(0,0,0,vh*.74);
  wash.addColorStop(0,dusk?'#0f1d56a8':hour<9?'#ffd49139':hour>=16?'#f4965a60':'#8edaff27');
  wash.addColorStop(1,dusk?'#10345e29':'#ffe69f00');
  g.fillStyle=wash;g.fillRect(0,0,w,vh*.74);
  if(dusk)for(let i=0;i<43;i++)circle(g,(sin(i*77)+1)*w/2,(cos(i*18)+1)*vh*.14,1+.55*sin(i+t),'#fff2d5a8',0,true);
  // Fog advects across the two distant valleys at different speeds.
  for(let i=0;i<(o.quality?9:4);i++){
    const x=((i*.376+t*(i%2?.014:.026))%1.44-.22)*w;
    const cover=.18+.82*Math.min(1,Math.abs(x-center)/r);
    cloud(g,x,crown+(i%4)*r*.21,w*(.28+i%3*.09),h*.063,'#ecf6fc',cover*(weather==='mist'?.36:.146));
  }
  // The sky wash and moving mist sit in front of the whole painting.
  // Lift them locally off the light robe, keeping the distant valleys hazy.
  if(female){
    g.save();g.globalCompositeOperation='destination-out';
    cloud(g,center,y+(floor-crown)*.22,scale*(portrait?274:316),scale*(portrait?245:286),'#ffffff',.86);
    g.restore();
  }
  g.save();g.translate(center,y);
  const size=(floor-crown)/282;g.scale(size,size);
  // Separate strand curves start from the topknot. The ribbon tip lags
  // behind its knot in the breeze.
  for(let i=0;i<6;i++){
    const u=t*2+i*.38;
    g.beginPath();g.moveTo(-8,-96+i*2);g.bezierCurveTo(-22,-4,-120,-104+sin(u)*22,-172-i*7,10+cos(u*.9)*22);
    stroke(g,female?'#4b2947a6':'#141d29b5',i%3*.55+.65);
  }
  g.beginPath();g.moveTo(-45,8);
  g.bezierCurveTo(-169,87+sin(t*2)*13,-228,-42,-318,31+cos(t*2)*15);
  g.bezierCurveTo(-201,-25,-181,108+sin(t*2-.5)*17,-45,8);
  g.fillStyle=female?'#ffd8eb9c':'#ffffeda6';g.fill();
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(24*side,-69-breathWave(t));g.quadraticCurveTo(57*side,-48,69*side,27-breathWave(t));
    stroke(g,color+'68',1.6);
  }
  g.restore();
  const baseX=center,baseY=Math.min(floor,h*.633);
  g.save();g.globalAlpha=.54+.13*pulse+tap*.25;
  seal(g,baseX,baseY,r*(.9+.03*pulse+.12*tap),t,color,.249,realm+1);g.restore();
  halo(g,center,y,r*.31,color,female ? .035+.04*pulse+.16*tap : .15+.17*pulse+.45*tap);
  if(realm>=2){
    g.save();g.globalAlpha=.42+.13*pulse;
    seal(g,center,crown+r*.15,r*(.2+realm*.028),-t*.69,color,1,realm);
    if(realm>=6)for(let j=0;j<10;j++)leaf(g,center+r*.54*cos(tau*j/10),crown+r*.45*sin(tau*j/10),r*.067,t+tau*j/10,'#fff4b0');
    g.restore();
    if(realm>=3)homeSpirit(g,w,h,crown,r,realm,t,female);
  }
  for(let i=0;i<info.count;i++){
    const p=(i*.763+t*(.13+i%4*.03)+tap*.5)%1,a=i*7.1+t*.63;
    const dx=r*(1-p)*cos(a)*1.39,dy=r*(1-p)*sin(a)*.68;
    halo(g,center+dx,y+dy,r*(.018+.012*sin(i))*(1+tap),color,Math.sin(pi2*.5*p)*.88);
    if(i%4===0)line(g,center+dx,y+dy,center+dx*1.084,y+dy*1.07,color+'69');
  }
  if(tap)circle(g,center,y,r*(1-tap),color+'9b',1+tap*2);
  const rain=weather==='rain',snow=weather==='snow';
  for(let i=0;i<info.count*(rain?2:1);i++){
    const x=(w*(i*.716+t*.02)+sin(i+t)*18+w)%w;
    const yy=((i*.1811+t*(rain?.66:snow?.053:.044)*(1+(i%4)*.18))%1)*h;
    if(rain)line(g,x,yy,x-5,yy+21,'#e4f9ff76',1);
    else if(snow)circle(g,x,yy,1+i%3*.65,'#fffbfed0',0,true);
    else if(!(i%4))leaf(g,x,yy,3+i%5,i+t*1.2,i%8?'#cf6f38c9':'#9a4021bc');
  }
  const pet=document.getElementById('spiritPet'),art=document.getElementById('spiritArt');
  const inset=Math.max(0,(w-1620)*.5);
  if(pet&&!pet.hidden)pet.style.transform='translate(-50%,-50%) translate('+(center-inset+r*(.93+sin(t*.82)*.11))+'px,'+(baseY-r*.25+6*cos(t*2))+'px)';
  if(art&&!art.hidden)art.style.transform='translate(-50%,-50%) translate('+(center-inset-r*(.88+.13*sin(t*.68)))+'px,'+(y-10*sin(t*1.52))+'px) rotate('+sin(t)*7+'deg)';
}
function breathWave(t){return 1.7*sin(t*2.3)}

// Distance along the rounded frame, with the outward normal for the flame ribbons.
function runeTrack(w,h){
  const r=7.5,x=w-2*r,y=h-2*r,bend=tau*r/4,half=x+y+2*bend;
  function point(d){
    d=(d+2*half)%(2*half);
    const mirror=d>=half;
    if(mirror)d-=half;
    let px,py,nx,ny;
    if(d<x){
      px=r+d;py=0;nx=0;ny=-1;
    }else if(d<x+bend){
      const a=(d-x)/r;
      nx=sin(a);ny=-cos(a);px=w-r+r*nx;py=r+r*ny;
    }else if(d<x+bend+y){
      px=w;py=r+d-x-bend;nx=1;ny=0;
    }else{
      const a=(d-x-bend-y)/r;
      nx=cos(a);ny=sin(a);px=w-r+r*nx;py=h-r+r*ny;
    }
    return mirror?{x:w-px,y:h-py,nx:-nx,ny:-ny}:{x:px,y:py,nx,ny};
  }
  return {point,length:2*half,corners:[x+bend/2,half-bend/2,half+x+bend/2,2*half-bend/2]};
}
function runeFlare(g,p,size,ink,spark){
  const {x,y}=p;
  const light=g.createRadialGradient(x,y,0,x,y,size);
  light.addColorStop(0,'#fff');light.addColorStop(.17,spark);
  light.addColorStop(.33,ink);light.addColorStop(1,ink+'00');
  g.fillStyle=light;g.fillRect(x-size,y-size,2*size,2*size);
  g.beginPath();
  for(let i=0;i<8;i++){
    const a=i*tau/8,r=size*(i%2 ? .135 : i%4 ? .82 : 1);
    g.lineTo(x+cos(a)*r,y+sin(a)*r);
  }
  g.fillStyle='#fffefa';g.fill();
}
// One clock for every slot, including after a redraw or a change of equipment.
function paintRune(g,w,h,now,ink,spark,detail=false){
  const {length,point,corners}=runeTrack(w,h);
  const phase=now/(detail?2800:3600)%1,head=phase*length;
  const wave=phase*tau,scale=detail ? .73 : 1;
  g.save();
  // Inlaid edge. The inner hairline keeps the coloured fire distinct on pale cards.
  g.beginPath();
  for(let i=0;i<4;i++){
    const a=(i-1)*tau/4;
    g.arc(i===0||i===1?w-7.5:7.5,i===1||i===2?h-7.5:7.5,7.5,a,a+tau/4);
  }
  g.closePath();
  g.globalAlpha=.09;stroke(g,ink,7);
  g.globalAlpha=.17;stroke(g,ink,4);
  g.globalAlpha=.8;stroke(g,'#281f31',2.35);
  g.globalAlpha=1;stroke(g,ink,1.7);
  g.globalAlpha=.54;stroke(g,spark,.6);g.globalAlpha=1;
  // Little gold clasps light up in sequence as the core turns each corner.
  for(const d of corners){
    const p=point(d),age=(head-d+length)%length/length;
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(p.ny,p.nx));g.scale(scale,scale);
    g.beginPath();g.moveTo(-2.1,0);g.lineTo(0,-4.2);g.lineTo(2.1,0);g.lineTo(0,4.2);g.closePath();
    g.fillStyle='#543622';g.fill();stroke(g,'#ffda8f',.7);
    circle(g,0,0,1.1,spark,0,true);g.restore();
    if(age<.12){
      g.globalAlpha=1-age/.12;
      runeFlare(g,p,(5.5+age*20)*scale,ink,spark);g.globalAlpha=1;
    }
  }
  // Sample each normal once. All bands taper along the path, even across the seam.
  const tail=Math.min(length*.335,150),steps=Math.ceil(tail/1.9);
  const points=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps,p=point(head-u*tail);
    const sway=sin(19*u-wave*5)+.42*sin(31*u-wave*8);
    p.width=scale*(1-u*.44)*(1+.14*sway);
    p.drift=scale*sin(Math.PI*u)*sway;
    points.push(p);
  }
  function ribbon(end,radius,lift,ripple,color,alpha){
    const count=Math.round(steps*end);
    g.beginPath();
    for(const side of [1,-1]){
      for(let i=0;i<=count;i++){
        const j=side>0?i:count-i,p=points[j],u=j/count;
        const k=sin(Math.PI*u)*scale;
        const offset=k*lift+p.drift*(1-u)*ripple+side*radius*p.width*(1-u);
        g.lineTo(p.x+p.nx*offset,p.y+p.ny*offset);
      }
    }
    g.globalAlpha=alpha;g.fillStyle=color;g.fill();
  }
  ribbon(1,6.6,0,.65,ink,.23);
  ribbon(1,4,0,1,ink,.91);
  function flame(end,radius,lift,ripple){
    ribbon(end,radius,lift,ripple,ink,.88);
    ribbon(end,radius*.46,lift,ripple,spark,.96);
  }
  flame(.84+.08*sin(wave*4),2.4,3.3,2.05);
  flame(.65+.07*cos(wave*5),2.15,-3.8,-1.46);
  flame(.43+.09*sin(wave*6),2,4.7,-1.1);
  ribbon(.85,2.84,0,.83,spark,1);
  ribbon(.68,1.52,0,.66,'#fff',1);
  // Embers peel away from the wake. No random per-slot jitter or particle timers.
  for(let i=0;i<12;i++){
    const age=(i*.381+phase*4)%1,p=point(head-tail*(.055+.83*age));
    const spread=(i%2?1:-1)*scale*(2+age*(2.5+i%3)+sin(9*age+i));
    const x=p.x+p.nx*spread,y=p.y+p.ny*spread;
    g.globalAlpha=sin(Math.PI*age);
    const r=scale*(1.2-.6*age);
    if(i%4===0)runeFlare(g,{x,y},2.85*r,ink,spark);
    else{
      line(g,x,y,x+p.ny*r*2.1,y-p.nx*r*2.1,ink,r);
      circle(g,x,y,r*.82,ink,0,true);
    }
  }
  g.globalAlpha=1;
  runeFlare(g,points[0],scale*(8+.9*sin(wave*8)),ink,spark);
  g.restore();
}

function start(read,sample=()=>{}){
  const home=document.getElementById('wind'),vista=document.getElementById('vista');
  const background=document.createElement('canvas'),data={tap:-1e5,count:42};
  let last=-1e5,cacheKey='',clock=0,previousTarget=null,lastArena,actor,foe,paintedVersion=-1,lastMob,lastStill;
  const target=(canvas,w,h,dpr)=>{
    const dw=Math.max(1,Math.round(w*dpr)),dh=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh}
    const g=canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return g;
  };
  // The inventory shares the scene loop. Never retain a canvas across gear swaps.
  const runeColors=new WeakMap();
  let lastRune=-Infinity;
  function drawRunes(now,o,detail){
    if(now-lastRune<1000/o.fps-1)return true;
    lastRune=now;
    const area=document.getElementById(detail?'popup':'sheet');
    const frames=area?.getElementsByClassName?.('runeTrail');
    if(!frames?.length)return false;
    const bounds=area.getBoundingClientRect(),dpr=Math.min(root.devicePixelRatio||1,o.dpr);
    let visible=false;
    for(const frame of frames){
      const box=frame.getBoundingClientRect();
      if(!box.width||box.bottom<=bounds.top||box.top>=bounds.bottom)continue;
      const w=frame.clientWidth,h=frame.clientHeight;
      if(w<35||h<35)continue;
      if(!runeColors.has(frame)){
        const css=root.getComputedStyle(frame);
        runeColors.set(frame,[css.getPropertyValue('--aura').trim(),css.getPropertyValue('--spark').trim()]);
      }
      const [ink,spark]=runeColors.get(frame);
      if(!/^#[0-9a-f]{6}$/i.test(ink)||!spark)continue;
      const g=target(frame,w,h,dpr);
      g.clearRect(0,0,w,h);
      g.translate(9.5,9.5);
      paintRune(g,w-19,h-19,now,ink,spark,detail);
      visible=true;
    }
    return visible;
  }
  function loop(now){
    const {state:s,view,settings:o,reduced,paused,modal}=read();
    const room=view==='bonds'?root.YunBattle?.scenes?.current():null;
    const party=modal==='showcase'?null:room;
    const frozen=paused||document.hidden||!!(party&&modal);
    if(room)room.suspend(frozen||!party);
    const stage=modal==='showcase'?document.querySelector('#popup .skyline'):view==='zones'?document.querySelector('#sheet .skyline'):party?.sky;
    const canvas=stage||(view==='home'&&s.sex?home:null);
    if(!stage){
      root.YunBattle?.leave();lastArena=null;away(now);
      if(cacheKey){background.width=background.height=1;cacheKey=''}
    }
    if(!canvas&&home.dataset.painted){home.getContext('2d').clearRect(0,0,home.width,home.height);delete home.dataset.painted}
    if(!canvas||frozen){
      sample(now,0,false);previousTarget=null;
      if(!frozen&&!reduced&&!o.eco&&o.quality>0&&(modal?modal==='item':view==='bag')&&drawRunes(now,o,modal==='item'))
        requestAnimationFrame(loop);
      else setTimeout(()=>requestAnimationFrame(loop),220);
      return;
    }
    if(party?.sleeping&&!party.dirty&&canvas===previousTarget&&party.size===canvas.clientWidth&&party.profile===o&&party.reduced===reduced){
      sample(now,0,false);setTimeout(()=>requestAnimationFrame(loop),90);return;
    }
    const still=(reduced||o.eco)&&!stage;
    const fps=o.fps;
    const dt=now-last;
    // A short world-boss action may fit entirely between two static frames.
    // Wake at its next visible change while keeping other scenes throttled.
    function nextFrame(delay){
      if(!reduced&&!o.eco){requestAnimationFrame(loop);return}
      const pending=(party?.nextFrameAt??Infinity)-now;
      setTimeout(()=>requestAnimationFrame(loop),Math.min(delay,Math.max(0,pending)));
    }
    // Deliver a newly loaded cel on the next frame, including static mode.
    const mob=stage&&!party?stage.parentElement.dataset.mob:undefined;
    const stillRole=still?s.sex+Math.floor(s.lv/9):null;
    const unchanged=paintedVersion===sheetVersion&&(stage?lastMob===mob:lastStill===stillRole);
    const due=(reduced||o.eco)&&party?.nextFrameAt<=now;
    if(canvas===previousTarget&&!party?.dirty&&!due&&(dt<1000/fps-1||unchanged&&(reduced||still)&&dt<900)){
      nextFrame(still?180:o.eco?12:200);
      return;
    }
    if(!reduced)clock+=Math.min(dt,90)/1000;
    previousTarget=canvas;last=now;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w&&h){
      sample(now,fps,!party?.paused&&!reduced&&!o.eco&&o.preset===-1&&(!modal||modal==='showcase'));
      const dpr=stage?battleDpr(w,h,o):Math.min(root.devicePixelRatio||1,o.dpr);
      // One frame clock drives either renderer. UI and simulation never depend on it.
      const frame=stage&&{
        sky:stage,arena:stage.parentElement,w,h,now,time:clock,settings:o,density:dpr,reduced,
        female:s.sex==='female',zone:Number(stage.dataset.zone),mob:Number(stage.parentElement.dataset.mob)
      };
      if(frame){
        lastVisit=now;
        if(party){
          party.size=w;party.profile=o;party.reduced=reduced;
          party.compose(frame);
        }else{
          prepare(frame,modal==='showcase'?null:s.run);
          familiars(frame);
        }
        paintedVersion=sheetVersion;lastMob=mob;
      }
      if(frame&&root.YunBattle?.frame(frame,party?partySpeed(party.fast):s.speed,!!modal||!!party?.paused)){
        nextFrame(o.eco?46:300);
        return;
      }
      const g=target(canvas,w,h,dpr);
      g.clearRect(0,0,w,h);
      data.count=Math.ceil(53*o.particles);
      if(party)party.native(g,frame);
      else if(stage){
        const z=Number(stage.dataset.zone),code=[w,h,z,dpr,revision('realmscapes')].join();
        if(lastArena!==frame.arena||code!==cacheKey){
          lastArena=frame.arena;
          actor=anchor(lastArena,'.unit:not(.enemy) .rim',w,h,.25);
          foe=anchor(lastArena,'.unit.enemy .rim',w,h,.75);
        }
        if(code!==cacheKey){landscape(target(background,w,h,dpr),w,h,z);cacheKey=code}
        g.drawImage(background,0,0,w,h);
        if(!reduced&&!o.eco)zoneMotion(g,w,h,z,clock,data.count);
        nativeBattle(g,frame,actor,foe,clock);
      }else{
        home.dataset.painted='1';
        homeFrame(g,w,h,vista.clientHeight,s,clock,o,weatherAt(o.weather,Date.now()),data,still);
        lastStill=stillRole;paintedVersion=sheetVersion;
      }
    }
    nextFrame(still?180:o.eco?46:300);
  }
  requestAnimationFrame(loop);
  return {inhale(){data.tap=performance.now()}};
}
root.YunScenery={runeTrack,paintRune,start,warm,canPrefetch,backdrop,entryRoster,sheet,failed:name=>failures.has(name),usage,revision,install,ready,battleDpr,heroSheet,faceSheet,bladeTip,paintHero,monsterDeck,dotSizes,dotActor,sheetUrl,dotEnemy,dotSpans,spritePx,monsterCellSize,paintMonster,beat,strike,action,anchor,follower,landscape,weatherAt,seal,halo,bolt,adept,spiritImage,circle,line,leaf,temple};
})(typeof window==='undefined'?module.exports:window);
