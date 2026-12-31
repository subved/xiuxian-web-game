/* 山河图 is loaded only when opened. Keep the map and its timers scoped to a single visit. */
(function(root){
'use strict';
function mount(host,{G,read,person,skin,base,focus,restore,lowMotion=false}){
const D=root.YunAtlasData,container=host.closest('#sheet'),dom=host.attachShadow({mode:'open'});
let dead=false;
const dispose=[];
function listen(target,type,fn){
 target.addEventListener(type,fn);
 dispose.push(()=>target.removeEventListener(type,fn));
}
host.replaceChildren();
dom.innerHTML=`<main hidden>
<nav aria-label="地图工具">
<button id="seek" data-live="list" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>寻人</button>
<button id="ask" data-do="ask" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>搜索</button>
<button id="layers" data-do="layers" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5"/></svg>图层</button>
</nav>
<div class="frame">
<div id="view" tabindex="0" aria-label="可拖动的云岫地图">
<div id="canvas">
<img alt="白鹭江穿过西陉、北原和沿江城镇，在东部汇入瀚潮东海" draggable="false" id="terrain">
<svg id="art" viewBox="0 0 1536 1024"></svg>
<svg id="folk" viewBox="0 0 1536 1024" aria-label="仙缘人物"></svg>
</div></div>
<div id="controls">
<button data-do="zoom" data-v="1" aria-label="放大">＋</button>
<button data-do="zoom" data-v="-1" aria-label="缩小">−</button>
<button data-do="home" aria-label="回到当前位置" title="回到当前位置"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m11 8h-3m-8 11v-3M1 12h3"/></svg></button>
</div>
</div>
<aside id="info" hidden aria-label="所选地点或道友">
<button class="close" data-do="dismiss" aria-label="收起详情">×</button>
<section id="spot" hidden>
<h2 id="place"></h2>
<div id="details"></div>
<div id="locals" hidden></div>
</section>
<section id="tracker" hidden>
<div class="identity"><img id="portrait" alt="">
<div><h2><button id="fname" title="查看档案" data-a="y-atlas-profile"></button><small id="bond"></small></h2>
<div id="trip"><span id="where"></span><span id="remaining"></span></div></div></div>
<div id="interact" class="actions"></div>
<div id="near" hidden></div>
</section>
</aside>
<dialog id="ways" aria-label="搜索地点"><article>
<div class="line"><h2>搜索地点</h2><button class="close" data-do="close" aria-label="返回地图">×</button></div>
<input type="search" autocomplete="off" id="query" autofocus placeholder="地名或玩法" aria-label="查找玩法或地点">
<div id="paths"></div>
</article></dialog>
<dialog id="finder" aria-label="仙缘行踪"><article>
<div class="line"><h2>仙缘行踪</h2><button class="close" data-do="close" aria-label="返回地图">×</button></div>
<input type="search" autocomplete="off" id="term" autofocus placeholder="姓名、宗门或地点" aria-label="查找仙缘">
<div id="people"></div><p id="empty" hidden>未找到道友</p>
</article></dialog>
<dialog id="layerBox" aria-label="地图图层"><article>
<div class="line"><h2>图层</h2><button class="close" data-do="close" autofocus aria-label="返回地图">×</button></div>
<div id="options"></div>
</article></dialog>
<dialog id="meeting" aria-labelledby="meetingTitle"><article>
<div class="line"><h2 id="meetingTitle"></h2><button class="close" data-do="close" autofocus aria-label="返回地图">×</button></div>
<div id="letters"></div>
</article></dialog>
</main>`;
const $=id=>dom.getElementById(id),view=$('view'),canvas=$('canvas');
$('terrain').src=base+'art/atlas-rivers-v1.webp';
const style=document.createElement('link');
style.rel='stylesheet';style.href=skin;
const main=dom.querySelector('main');
const S=D.sites,E=D.edges, all=Object.values(S);
const types={sect:'宗门',city:'仙城',town:'市镇',hamlet:'村落',peak:'盟地',ruin:'遗迹',port:'港口',isle:'海岛',eye:'海眼',wall:'守城',gate:'要道',zone:'秘境'};


const N=k=>S[k].name;
function path(d,sc,w,more=''){return '<path d="'+d+'" fill="none" stroke="'+sc+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+more+'/>'}
function group(x,y,c,k=1){return '<g transform="translate('+x+' '+y+') scale('+k+')">'+c+'</g>'}
function words(x,y,str,c,size,w=700,m=''){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="'+c+'" font-weight="'+w+'" '+m+'>'+str+'</text>'}
const dark='#46301f',gold='#f8da92',sheet='#ffefc7';
function pav(x,y,k,col,n=1){
 let s='';
 for(let j=0;j<n;j++){
  const roof='<path d="M-20 -15 Q-10 -15 0 -26 Q10 -15 20 -15 L17 -11 Q0 -7 -17 -11 Z" fill="'+col+'" stroke="#322519" stroke-width="1.4"/><path d="M-21 -17 Q-18 -11 -5 -21 L0 -25 L6 -20 Q18 -12 21 -17 M-19 -13 Q0 -7 19 -13" stroke="#ffd58a" stroke-width="1.4" fill="none"/><path d="M-12 -14L-4 -20M-4 -13L-1 -20M5 -13L2 -19M12 -14L5 -19" stroke="#ffffff" opacity=".4"/>';
  s+=group(0,-j*14,'<rect x="-13" y="-12" width="26" height="14" fill="#f5cc86" stroke="#472a18" stroke-width="2"/><path d="M-10 -11V0 M10 -11V0 M-5 -11V0 M5 -11V0" stroke="#973c1e" stroke-width="2.8"/><rect x="-3" y="-8" width="6" height="8" fill="#392720"/>'+roof,1-j*.1);
 }
 return group(x,y,s,k);
}
function building(q){
 let s='<ellipse cy="8" rx="35" ry="10" fill="#291808" opacity=".32"/>';
 const col=q.color||({peak:'#506052',ruin:'#70635a',port:'#294c5c',city:'#3b5056',wall:'#664b35',hamlet:'#814539',town:'#7f3f29'}[q.type]||'#5c432b');
 const platform='<path d="M-42 5 L-31 -7 L31 -7 L42 5 L25 13 L-25 13 Z" fill="#b79769" stroke="#4c351e" stroke-width="2.8"/><path d="M-40 3H40L28 9H-27Z" fill="#ecd4a4" stroke="#64462b"/>';
 const wall='<path d="M-35 -7V5L-12 10H12L35 5V-7L12 -2H-12Z" fill="#af9065" stroke="#312b20" stroke-width="2"/><path d="M-34 -6L-10 -1H10L34 -6" fill="none" stroke="#f8d89d" stroke-width="3" stroke-dasharray="4 3"/><path d="M-5 10V6A5 5 0 0 1 5 6V10" fill="#301d13"/>';
 const tree=(x,y,k,c='#38573b')=>group(x,y,'<path d="M0 -34L-8 -20L-4 -21L-12 -11L-6 -12L-15 -3L-2 -4V0H2V-4L13 -3L6 -12L10 -11L4 -21L7 -20Z" fill="'+c+'" stroke="#253727" stroke-width="1.1"/>',k);
 if(q.type==='eye')return '<g fill="none" stroke="#244f57" stroke-width="3"><ellipse cy="-3" rx="38" ry="14"/><ellipse cy="-3" rx="27" ry="9"/><ellipse cy="-3" rx="14" ry="4" fill="#214952"/></g>'+path('M-40 -7Q-10 -24 37 -9M-23 6Q-3 19 36 5','#ffefc4',3);
 if(q.type==='isle')return tree(-23,7,.82)+pav(0,2,.85,'#406963',2)+tree(23,5,.58)+path('M-33 8Q-15 3 0 8T33 8','#fff1d0',3);
 if(q.type==='gate')return s+platform+pav(0,-2,1.08,'#803c28')+wall+path('M-29 -5V-30L-17 -25L-29 -21','#522d1d',2.5)+'<path d="M-29 -30L-15 -26L-29 -21Z" fill="#ab3d26"/>';
 if(q.type==='hamlet'||q.type==='town')return s+tree(-27,1,.92)+pav(5,-4,1,col,q.type==='town'?2:1)+pav(-16,6,.76,col)+pav(20,8,.61,col)+tree(30,6,.56);
 if(['peak','ruin'].includes(q.type))return s+tree(-23,2,.78)+tree(19,6,1)+pav(0,2,.98,col,q.type==='peak'?3:2);
 if(q.type==='port')return s+pav(-8,-2,.98,col,2)+pav(-25,5,.72,col)+'<path d="M1 -2Q19 4 40 -3L33 8H11Z" fill="#723720" stroke="#332213" stroke-width="2"/><path d="M19 -2V-36M18 -32Q30 -31 33 -9L18 -6Z" fill="#fff1c4" stroke="#57381c" stroke-width="2"/>'+path('M19 -23L28 -24M19 -16L32 -17','#947242',1.5);
 if(q.type==='city'||q.type==='wall')return s+platform+pav(0,-8,1.2,col,2)+pav(-25,-2,.7,col)+pav(25,-2,.7,col)+wall+pav(0,-2,.54,col);
 if(q.type==='sect'){
 const order={s0:3,s1:2,s2:2,s3:3,s4:2};
 let back=tree(-31,-8,1.04)+tree(29,-6,1.25);
 if(q.id==='s4')back+='<path d="M-31 -8Q-45 -23 -28 -40Q-32 -16 -14 -42L10 -54L13 -25L36 -46L31 -7Z" fill="#e76e32" stroke="#9e4420"/>';
 if(q.id==='s0')back+='<path d="M-36 -10L-28 -60L-23 -51L-23 -10 M23 -12L30 -51L34 -44L33 -14" stroke="#594421" stroke-width="2" fill="#ebf8ef"/>';
 if(q.id==='s3')back+=path('M-42 2Q-22 -7 0 3T42 2M-32 11Q0 23 37 11','#e8f4de',4);
 return s+back+platform+pav(0,-5,1.12,col,order[q.id])+pav(-25,1,.73,col)+pav(25,1,.73,col)+(q.id==='s2'?wall:pav(0,8,.62,col));
 }
 return '';
}
const zones=all.filter(q=>q.type==='zone').sort((a,b)=>a.num-b.num);
function pathIn(q){
 const t=S[q.via],d='M'+t.x+' '+t.y+' '+q.approach+' '+q.x+' '+q.y;
 return path(d,'#fff3d3',5.5,'opacity=".92"')+path(d,'#674062',3.5,'stroke-dasharray="4 8"');
}
function entrance(q){
 const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const filled=(d,c,edge='#382338',stroke=1.7)=>'<path d="'+d+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+stroke+'" stroke-linejoin="round"/>';
 const spark=(x,y,k=1)=>group(x,y,filled('M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z','#fff4c3','#805531',1.1),k);
 const bamboo=(x,y,k)=>group(x,y,path('M0 0L-1 -28M0 -12L9 -19M-1 -17L-9 -24','#183c2d',3.7)+path('M0 0L-1 -28M0 -12L9 -19M-1 -17L-9 -24','#c7e89b',1.2)+filled('M-1 -18Q-10 -32 -17 -27Q-8 -19 -1 -18M-1 -25Q1 -34 12 -36Q8 -28 -1 -25M0 -12Q10 -27 18 -19Q7 -12 0 -12M0 -9Q-14 -18 -15 -11Q-10 -7 0 -9','#62965a','#1b472c',1.5),k);
 const rock=filled('M-30 0L-22 -15L-15 -16L-7 -29L8 -28L23 -15L28 0Z','#44556b')+filled('M-26 -7L-15 -16L-6 -30L9 -28L21 -15L6 -20L5 -13L-6 -19L-13 -12L-15 -15Z','#e3f5f4','#446579',1.1)+filled('M-10 0Q0 -30 10 0','#13243c','#a2d7db',1.5);
 const water=path('M-32 -5Q-24 -9 -16 -5T0 -5T16 -5T32 -5M-25 0Q-16 -4 -6 0T11 0T27 0','#1c4053',5)+path('M-32 -6Q-24 -10 -16 -6T0 -6T16 -6T32 -6M-25 -1Q-16 -5 -6 -1T11 -1T27 -1','#d5eee3',2.4);
 const cloud=filled('M-27 0Q-37 -5 -28 -10Q-25 -12 -20 -11Q-18 -22 -7 -18Q0 -28 8 -16Q17 -20 19 -11Q38 -13 28 -1Z','#eee8ed','#674e73');
 let art='';
 switch(q.num){
 case 1:art=bamboo(-17,0,.83)+bamboo(17,0,.91)+bamboo(0,0,1.19);break;
 case 2:art=circle(13,-23,15,'#364668')+circle(13,-23,13.5,'#fff1ba')+circle(18,-27,11,'#465778')+rock;break;
 case 3:art=filled('M-32 0L-17 -21L-9 -22L-1 -9L6 -13L9 -22L19 -24L33 0Z','#73312a')+filled('M-11 0 Q-20 -11 -12 -24 Q-8 -19 -7 -14 Q-2 -20 -3 -40 Q15 -25 7 -11 Q18 -21 14 -26 Q22 -13 10 0Z','#f16a33','#79291c')+filled('M-6 0Q-9 -6 0 -20Q1 -9 6 -8L6 0Z','#ffe989','#f5ae35');break;
 case 4:art=filled('M-30 0L-25 -15L-11 -20L-6 -37L9 -34L21 -16L26 -14L31 0Z','#272238')+filled('M-15 0Q-12 -24 0 -27Q12 -24 15 0Z','#583964','#d3af8c')+filled('M-10 0Q-8 -20 0 -23Q8 -20 10 0Z','#181427','#957fa9')+circle(-19,-7,3,'#95ede1')+circle(19,-7,3,'#95ede1');break;
 case 5:art=group(0,-5,pav(0,0,.94,'#694b7f',2)+pav(-20,4,.56,'#b98139')+pav(20,4,.56,'#b98139'))+path('M-6 -3H6M-8 0H8','#ffdc9f',2.5);break;
 case 6:art=circle(0,-21,20,'#674476')+circle(0,-21,17,'#ffdb9b')+circle(0,-21,14,'#775693')+spark(0,-27,1.04)+cloud;break;
 case 7:art=bamboo(-16,-3,.66)+bamboo(11,-3,.81)+water;break;
 case 8:art=circle(0,-17,19,'#293854')+path('M-21 -19 L-4 -33 L10 -17 L21 -25','#f5d7a9',2)+spark(-21,-19,.72)+spark(-4,-33,1.08)+spark(10,-17,.86)+spark(21,-25,.62)+water;break;
 case 9:art=circle(-19,-20,12,'#e4a4a7')+circle(20,-17,12,'#f6bcaf')+pav(0,0,.95,'#ad526b',2)+spark(23,-29,.8)+spark(-22,-20,.8);break;
 case 10:art=group(0,-13,cloud)+filled('M-2 -32L-13 -12L-3 -13L-8 3L14 -21L3 -20L9 -32Z','#ffdf79','#563665',2.5)+path('M-27 -12L-22 -12L-26 -4M21 -11L25 -11L21 -3','#583c79',2);break;
 }
 const w=q.name.length*25+51,h=37;
 const plate='<rect x="'+(-w/2)+'" y="3" width="'+w+'" height="'+h+'" rx="6" fill="#332037" opacity=".55"/><rect x="'+(-w/2)+'" y="1" width="'+w+'" height="'+h+'" rx="5" fill="#50345b" stroke="#ffdf9e" stroke-width="2.4"/>'+group(-w/2+19,19,circle(0,0,14.7,'#debc81')+circle(0,0,13.5,'#664170')+words(0,6,String(q.num).padStart(2,'0'),'#fff1bd',17))+words(16,27,q.name,'#fff4de',25);
 return group(q.x,q.y,'<ellipse cy="-1" rx="31" ry="6" fill="#382539" opacity=".36"/>'+art+plate);
}

function label(q){
 if(q.type==='zone')return entrance(q);
 const big=q.type==='sect',city=['city','port','wall'].includes(q.type),gate=q.type==='gate',zone=q.type==='zone',sea=['h','f','i'].includes(q.id);
 const fs=big?27:city?24:gate?21:zone?25:22;let name=q.name;
 const w=fs*name.length+18+(zone?30:0),h=fs+11,y=zone?0:11;
 const bg=big?q.color:city?'#413127':zone?'#294e4c':sea?'#e6edda':gate?'#ffe8ae':'#fff0d0';
 const ink=big||city||zone?'#fff4cf':gate?'#613218':'#412e1b';
 let t='<rect x="'+(-w/2)+'" y="'+(y+2)+'" width="'+w+'" height="'+h+'" rx="5" fill="#2b1e0d" opacity=".4"/><rect x="'+(-w/2)+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+bg+'" stroke="'+(big||city||zone?'#fce2a4':'#76573a')+'" stroke-width="2"/>';
 if(big||city)t+='<rect x="'+(-w/2+3)+'" y="'+(y+3)+'" width="'+(w-6)+'" height="'+(h-6)+'" fill="none" stroke="#ecd392" opacity=".65"/>';
 t+=words(zone?15:0,y+fs+1,name,ink,fs);
 if(zone)t+=words(-w/2+20,y+fs-2,q.num?String(q.num).padStart(2,'0'):'团','#ffce82',19);
 return group(q.x,q.y,(zone?group(0,-13,'<path d="M0 -20L14 -5L0 10L-14 -5Z" fill="'+bg+'" stroke="#f2d598" stroke-width="3"/><circle cy="-5" r="5" fill="#ffdb83"/>'):group(0,0,building(q),big?1.18:gate?.75:city?1.03:.84))+t);
}
function geography(){
 let out='';
 for(const [x,y,st,sz,c,sp] of [[746,36,'大雪山',28,'#303d46',0],[51,580,'赤石原',32,'#6b4328',1],[1465,434,'瀚潮东海',39,'#174952',1],[1158,685,'雁回山',27,'#314732',0],[776,850,'云梦泽',27,'#254d35',1],[540,363,'白鹭江',22,'#1b514b',0]]){
  out+=group(x,y,[...st].map((a,i)=>words(sp?0:i*(sz+10),sp?i*(sz+17):0,a,c,sz,700,'stroke="#f3e6bc" stroke-width="3" paint-order="stroke" opacity=".8"')).join(''));
 }
 return out
}
function trail(e){
 const water=e.type!=='land',d=e.d;
 return path(d,water?'#e3f5dc':'#ffeabb',7,'opacity=".84"')+
   path(d,water?'#20576b':'#81512b',3.4,e.type==='sea'?'stroke-dasharray="11 10"':water?'stroke-dasharray="5 7"':'');
}

const layerNames={people:'仙缘人物',zone:'秘境',sect:'宗门',town:'城镇与山野',gate:'关口',power:'势力旗帜'};
const layers={people:true,zone:true,sect:true,town:true,gate:true,power:false};
const layerOf=q=>['sect','zone','gate'].includes(q.type)?q.type:'town';
let selected='',zoom=1,ready=false;
const btn=(t,a,id='',cl='')=>'<button data-do="'+a+'" data-v="'+id+'" class="'+cl+'">'+t+'</button>';
const action=(a,id,title,cl='')=>'<button class="'+cl+'" data-a="'+a+'" data-id="'+id+'">'+title+'</button>';
const pi=k=>'s'+k;
function pin(q){
 const pick=q.id===selected;
 const ring=pick?'<ellipse cx="'+q.x+'" cy="'+(q.y-2)+'" rx="53" ry="27" fill="#ffdd81" fill-opacity=".6" stroke="#fff4d9" stroke-width="8"/><ellipse cx="'+q.x+'" cy="'+(q.y-2)+'" rx="53" ry="27" fill="none" stroke="#a33820" stroke-width="4"/>':'';
 return '<g role="button" tabindex="0" aria-label="'+q.name+'" aria-pressed="'+pick+'" data-pin="'+q.id+'"><rect fill="transparent" x="'+(q.x-45)+'" y="'+(q.y-40)+'" width="90" height="84"/>'+ring+label(q)+(layers.power?flags(q):'')+'</g>';
}

const friends=D.travel.characters,atTime=D.atTime,icons=friends.map(p=>person(p.id).portrait);
const C=G.Caravan,schoolName=i=>G.schools[i].name;
const flagAt=k=>land.flags.find(o=>o.gate===k);
const flagLabel=o=>[...new Set(C.pair(o))].map(schoolName).join('、');
let land,entries=[],surveys=[],lastMap='';
function updateOutlook(){
 const s=read(),next=D.outings(G,s);
 entries=next.entries;surveys=next.zones;land=C.view(s);
}
function sync(){
 if(dead||!ready)return;
 if(layers.power||selected||$('ways').open){
   updateOutlook();
   if(layers.power)drawMap();
   if(selected)showSite();
   if($('ways').open)indexWays();
 }
 if(tracking>=0)syncPerson();
}
const entriesAt=id=>entries.filter(e=>e.place===id);
function indexWays(){
 const input=$('query').value.trim().replace(/七曜/g,'七宿').replace(/boss/ig,'首领').replace('七宿首领','七宿');
 const paths=all.map(q=>{
  // Only index activities offered by the compact destination card.
  const name=['zone','sect','gate'].includes(q.type)?'':entriesAt(q.id)[0]?.name;
  const detail=name&&name!==q.name?name:types[q.type];
  if(input&&![q.name,q.site,types[q.type],detail].some(t=>t.includes(input)))return '';
  return btn('<b>'+q.name+'</b><small>'+detail+'</small>','way',q.id);
 }).join('')||'<p>未找到地点</p>';
 if($('paths').innerHTML!==paths)$('paths').innerHTML=paths;
}

function showSite(){
 const q=S[selected],s=read(),links=entriesAt(q.id);
 const note=t=>'<div class="note">'+t+'</div>';
 const actions=buttons=>buttons?'<div class="actions">'+buttons+'</div>':'';
 let body='';
 if(q.type==='zone'){
   const i=q.num-1,z=surveys[i];
   const status=z.active?'历练中':z.cleared?'已通关':z.lock||'可首通';
   body=note((z.lock?'':q.rank+' · ')+status+' · '+z.sky)+
    actions(action('zone',i,z.lock?'查看秘境':'前往历练','hot')+
     action('y-atlas-journal',i,z.reward?'首胜待领':'地方志')+
     (z.letter?links.map(e=>action(e.action,e.id,'妖兽来信')).join(''):''));
 }else if(q.type==='sect'){
   const i=q.school,home=land.home===i;
   const scope=s.clears[0]?' · 势力 '+land.counts[i]+'/3':'';
   body=note((home?'本门 · '+G.X.ranks[land.rank]:q.site)+scope)+
    actions(home?action('x-go',7,'进入宗门','hot'):action('school',i,'查看宗门','hot'));
 }else if(q.type==='gate'){
   const k=Number(q.id.slice(1)),o=flagAt(k),how=D.encounter(s,k);
   const meet=how==='anonymous'?'':btn({here:'道友相遇',letter:'驿站留信',relay:'异地传书'}[how],'letter',k);
   body=note(o?flagLabel(o)+'驻守':q.site)+actions(meet+(s.clears[0]?action('x-go',11,'宗门经营','hot'):''));
 }else{
   body=note(links[0]?.hint||q.txt)+actions(links.map(e=>action(e.action,e.id,e.name,'hot')).join(''));
 }
 if($('place').textContent!==q.name)$('place').textContent=q.name;
 if($('details').innerHTML!==body)$('details').innerHTML=body;
}
function showLetter(k){
 const s=read(),how=D.encounter(s,k);
 if(how==='anonymous')return;
 const t=D.tales[k];
 $('meetingTitle').textContent=t.title;
 $('letters').innerHTML='<small>'+C.gates[k]+' · '+{here:'当面相遇',letter:'驿站留信',relay:'异地传书'}[how]+'</small><p>'+t.intro+'</p>'+
   D.conversations[k].map((line,n)=>'<p>'+friends[n?t.j:t.i].name+'　「'+line+'」</p>').join('');
 $('meeting').showModal();
}

function snapshot(){
 if(!ready)return restore;
 const center=midpoint();
 return {selected,tracking,following,layers:{...layers},zoom,...center};
}
function syncPerson(){
 const p=person(tracking);
 const status=p.known?'好感 '+p.points:p.status;
 if($('bond').textContent!==status)$('bond').textContent=status;
 const link=a=>action('y-atlas-'+a.key,tracking,a.label);
 const tasks=p.actions.filter(a=>['talk','gift','meet'].includes(a.key));
 const follow=p.journeys.find(a=>a.key==='follow'||a.key==='unfollow');
 const html=tasks.map(link).join('')+(follow?link(follow):p.unlock!==null?btn('前往'+N('z'+p.unlock),'way','z'+p.unlock):'');
 if($('interact').innerHTML!==html)$('interact').innerHTML=html;
 $('interact').hidden=!html;
}

const keepsakes=['<path d="M-18 14L-12 -15H12L18 14Z" fill="#808e87"/><path d="M-5 5V-8M4 6V-6" stroke="#ede7cf"/>',
  '<path d="M-17 9L-12 1V-6Q0 -22 12 -6V1L17 9Z" fill="#edba51"/><circle cy="13" r="3" fill="#a34a32"/>',
  '<path d="M0 18V-19M-15 -13V9L0 3L15 9V-13L0 -19Z" fill="#f4d684"/><path d="M-9 -7L-4 -9M5 -7L10 -5"/>',
  '<circle r="16" fill="#bd7142"/><path d="M-16 0H16M0 -16V16M-11 -11L11 11M-11 11L11 -11"/><circle r="5" fill="#fdcf77"/>',
  '<path d="M-19 16H19M-13 14V-10L-6 -18H6L13 -10V14Z" fill="#6f7872"/><path d="M0 8V-9" stroke="#f5d991"/>',
  '<path d="M-12 12V-5H12V12M-17 14H17" fill="#fff1c0"/><path d="M-20 -5L0 -17L20 -5Z" fill="#aa4230"/>',
  '<path d="M0 18V-19M-14 -12H11L19 -5L11 2H-14Z" fill="#f0bc6c"/>'
];
function seal(q,text,c,dx=45,dy=-45){
 const w=text.length*10+7;
 return group(q.x+dx,q.y+dy,'<rect x="-'+w+'" y="-18" width="'+2*w+'" height="35" rx="5" fill="'+c+'" stroke="#fff1bc" stroke-width="2"/>'+words(0,6,text,'#fff2cf',19));
}
// Each gate keeps its chosen carving even after the last banner is withdrawn.
function carving(q,v,k){
 const r=v.style[k];if(r<0)return '';
 const o={gate:k,route:r},[a,b]=C.pair(o);
 return group(q.x-43,q.y-38,'<title>'+C.marks[k]+'</title><g stroke="#593626" stroke-width="3" stroke-linejoin="round"><circle r="24" fill="#fff3cf"/>'+keepsakes[k]+'</g>'+
   '<path d="M-25 0A25 25 0 0 1 25 0" stroke="'+S[pi(a)].color+'" fill="none" stroke-width="5"/><path d="M-25 0A25 25 0 0 0 25 0" stroke="'+S[pi(b)].color+'" fill="none" stroke-width="5"/>');
}
const revels=['风铃剑会','百草春宴','百工点名','双灯归航','铜雀传书'];
function festival(q){
 const i=q.school,symbol=[
   '<path d="M0 -16V-8M-8 5Q-5 -19 0 -8Q5 -19 8 5ZM0 5V12" fill="#fed46d"/>',
   '<path d="M0 0C-25 -1 -10 -18 0 -5C14 -16 20 1 3 1C7 18 -14 13 0 0" fill="#ffe5e2"/>',
   '<path d="M0 -12L3 -2L10 0L3 2L0 12L-3 2L-10 0L-3 -2Z" fill="#ffe47a"/>',
   '<path d="M-5 -10H5Q15 0 5 8H-5Q-15 0 -5 -10ZM0 8V15" fill="#fff9bf"/>',
   '<path d="M-13 -10L0 -4L12 -11L5 1L14 5L1 4L-6 12L-5 1Z" fill="#ffac4d"/>'
 ][i];
 return group(q.x,q.y,'<title>三关鼎盛 · '+revels[i]+'</title><g class="'+(lowMotion?'':'festival')+'" stroke="#88532a" stroke-width="2">'+
   [-63,-30,0,30,63].map((x,n)=>group(x,-84+9*Math.abs(n-2),symbol)).join('')+'</g>');
}
function flags(q){
 const v=land;
 if(q.type==='sect'){
  const i=q.school,t=v.tiers[i];
  return (t?pav(q.x-45,q.y-18,.9,q.color,t):'')+
   (v.peaks[i]?festival(q):'')+(v.stars&(1<<i)?seal(q,'鼎','#8c351e',53,-55):'');
 }
 if(q.type!=='gate')return '';
 const k=Number(q.id.slice(1)),o=flagAt(k);
 let mark=carving(q,v,k);
 if(o){
  const [a,b]=C.pair(o);
  const banner='<title>'+flagLabel(o)+'</title><path d="M0 25V-24" stroke="#563826" stroke-width="4"/><path d="M0 -26H68L60 -8L68 10H0Z" fill="'+S[pi(a)].color+'" stroke="#ffe8a6" stroke-width="2"/>'+
    (a!==b?'<path d="M33 -25H66L59 -8L66 9H33Z" fill="'+S[pi(b)].color+'"/>':'')+
    words(31,-1,a===b?schoolName(a).slice(0,2):schoolName(a)[0]+'·'+schoolName(b)[0],'#fff5d6',19);
  mark+=group(q.x+18,q.y-38,banner);
 }
 return mark;
}
const NS='http://www.w3.org/2000/svg';
const paths=new Map(),badgeNodes=new Map(),lastPositions=new Map();
let tracking=-1,following=false,liveTimer=0,states=[],marks=[],signature='',placeSignature='',rowKey='',lastSecond=-1;

const formatLeft=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
function addRoad(a,b,d,type){
 const el=document.createElementNS(NS,'path');el.setAttribute('d',d);
 const m={el,d,type,a,b,len:el.getTotalLength()};
 paths.set(a+'/'+b,m);paths.set(b+'/'+a,m)
}
for(const e of E)addRoad(e.a,e.b,e.d,e.type);
for(const z of zones){const a=S[z.via];addRoad(z.via,z.id,'M'+a.x+' '+a.y+' '+z.approach+' '+z.x+' '+z.y,'zone')}
const roadFor=st=>paths.get(st.here+'/'+st.to);
function exactPos(st){
 if(!st.going)return S[st.here];
 const r=roadFor(st),part=r.a===st.here?st.progress:1-st.progress;
 return r.el.getPointAtLength(r.len*part)
}
function direction(st){
 return st.going?N(st.here)+' → '+N(st.to):N(st.here)
}
function img(id){return '<img alt="" loading="lazy" src="'+icons[id]+'" draggable="false">'}
const residentIds=id=>states.filter(t=>!t.going&&t.here===id).map(t=>t.id);
function visitorButtons(ids){
 return ids.map(i=>'<button data-person="'+i+'">'+img(i)+friends[i].name+'</button>').join('')
}
function idGroups(){
 const sets=new Map();
 for(const s of states){
  const k=s.going?'move'+s.id:s.here;
  if(!sets.has(k))sets.set(k,[]);
  sets.get(k).push(s.id)
 }
 return [...sets].map(([key,ids])=>({key,ids,id:ids.includes(tracking)?tracking:ids[0]}))
   .sort((a,b)=>Number(states[a.id].going)-Number(states[b.id].going)||a.id-b.id)
}
const boxes=all.map(q=>{
 const w=q.type==='zone'?q.name.length*12.5+27:q.type==='sect'?q.name.length*13.5+13:['city','port','wall'].includes(q.type)?q.name.length*12+11:45;
 return {x:q.x,y:q.y,left:q.x-w,right:q.x+w,top:q.y-(q.type==='zone'?10:3),bottom:q.y+48}
});
const scanAngles=Array.from({length:24},(_,i)=>[Math.sin(i*Math.PI/12),-Math.cos(i*Math.PI/12)]);
function safe(x,y,occupied,r){
 if(x<r+3||y<r+5||x>1533-r||y>1019-r)return false;
 for(const b of boxes){
  if(x>b.left-r&&x<b.right+r&&y>b.top-r&&y<b.bottom+r)return false;
  if(Math.abs(b.y-10-y)<r+16&&Math.abs(b.x-x)<r+18)return false;
 }
 for(const a of occupied)if((a.x-x)**2+(a.y-y)**2<(r+a.r+5)**2)return false;
 return true
}
function project(mark,xy,busy){
 const s=states[mark.id],r=mark.ids.length>1?31:26;
 const last=lastPositions.get(mark.key);
 const good=(x,y)=>safe(x,y,busy,r);
 const ok=(x,y)=>({x,y,r});
 if(s.going&&good(xy.x,xy.y))return ok(xy.x,xy.y);
 if(last&&good(last.x,last.y)&&Math.hypot(last.x-xy.x,last.y-xy.y)<(s.going?58:110))return ok(last.x,last.y);
 for(let rad=s.going?8:48;rad<230;rad+=8)for(const [vx,vy] of scanAngles){
  const x=xy.x+rad*vx,y=xy.y+rad*vy;
  if(good(x,y))return ok(x,y)
 }
 return ok(xy.x,xy.y)
}
function initBadges(){
 const defs='<defs><clipPath id="roundFace"><circle r="21"/></clipPath>'+icons.map((src,i)=>'<image id="av'+i+'" href="'+src+'" width="42" height="42" x="-21" y="-21"/>').join('')+'</defs>';
 $('folk').innerHTML=defs+'<g id="trackedPath"></g><g id="threads"></g><g id="tokens"></g>';
 for(let i=0;i<friends.length;i++){
  const lead=document.createElementNS(NS,'g'),face=document.createElementNS(NS,'g');
  lead.innerHTML='<path stroke="#fff0c8" stroke-width="5.4"></path><path stroke="#673528" stroke-width="2.5"></path><circle r="5" fill="#9a422c" stroke="#fff9ca" stroke-width="2"/>';
  face.innerHTML='<title></title><circle class="pulse" r="29" fill="none" stroke="#a8361e" stroke-width="5"/><circle r="24" class="rim" stroke-width="2.8" fill="#ffecaa"/><use href="#av'+i+'" clip-path="url(#roundFace)"/><g class="num"><circle cx="19" cy="-18" r="12" stroke="#ffe6ac" fill="#963d29" stroke-width="2"/><text x="19" y="-12" font-family="sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="#fffbe6"></text></g><g class="traveller"><circle cx="16" cy="17" r="10" fill="#225e55" stroke="#ffdfa2" stroke-width="2"/><path d="M10 17h12m-5 -5 5 5-5 5" stroke="#fff4c9" stroke-width="2.8" fill="none" stroke-linejoin="round"/></g>';
  face.setAttribute('role','button');face.setAttribute('tabindex','0');face.dataset.person=i;
  face.setAttribute('class','face');
  $('threads').append(lead);$('tokens').append(face);
  badgeNodes.set(i,{face,lead,line1:lead.children[0],line2:lead.children[1],dot:lead.children[2]})
 }
}
function buildBadges(){
 marks=idGroups();
 for(const [id,o] of badgeNodes){o.face.style.display='none';o.lead.style.display='none'}
 for(const m of marks){
   const s=states[m.id],b=badgeNodes.get(m.id),el=b.face;
   const alt=m.ids.map(i=>friends[i].name).join('、')+' · '+direction(s);
   el.style.display='';el.setAttribute('aria-label',alt);el.children[0].textContent=alt;
   el.querySelector('.num').style.display=m.ids.length>1?'':'none';el.querySelector('text').textContent=m.ids.length;
   el.querySelector('.traveller').style.display=s.going?'':'none';
   el.querySelector('.pulse').style.display=s.id===tracking?'':'none';
   el.querySelector('.rim').setAttribute('stroke',s.id===tracking?'#fff9ba':s.going?'#17433d':'#613c25');
 }
 if(tracking>=0){
   const s=states[tracking],r=roadFor(s);
   $('trackedPath').innerHTML=path(r.d,'#fff5ca',10)+path(r.d,'#b13821',5,s.going?'':'stroke-dasharray="7 8"');
   $('tokens').appendChild(badgeNodes.get(tracking).face)
 }else $('trackedPath').replaceChildren();
}
function layoutBadges(){
 const occupied=[];
 let follow;
 for(const m of marks){
  const st=states[m.id],xy=exactPos(st),b=badgeNodes.get(m.id),pos=project(m,xy,occupied);
  m.point=xy;m.pos=pos;occupied.push(pos);
  const last=lastPositions.get(m.key);
  if(!st.going&&last?.x===pos.x&&last?.y===pos.y&&b.face.style.display===''&&b.current===m.key&&b.lead.style.display!=='none'){
   if(m.id===tracking)follow=pos;continue
  }
  lastPositions.set(m.key,pos);b.current=m.key;
  b.face.setAttribute('transform','translate('+pos.x.toFixed(2)+' '+pos.y.toFixed(2)+')');
  const dx=pos.x-xy.x,dy=pos.y-xy.y,len=Math.hypot(dx,dy);
  b.lead.style.display=len>24?'':'none';
  if(len>24){
    const p='M'+xy.x+' '+xy.y+'L'+pos.x+' '+pos.y;
    b.line1.setAttribute('d',p);b.line2.setAttribute('d',p);
    b.dot.setAttribute('cx',xy.x);b.dot.setAttribute('cy',xy.y)
  }
  if(m.id===tracking)follow=pos
 }
 if(follow&&following&&zoom>=1&&!$('finder').open&&!drag){
   const x=follow.x*canvas.offsetWidth/1536-view.scrollLeft,y=follow.y*canvas.offsetHeight/1024-view.scrollTop;
   if(x<32||x>view.clientWidth-32||y<32||y>view.clientHeight-32)move(follow.x,follow.y,zoom)
 }
}
function populateList(){
 $('people').innerHTML=friends.map(p=>'<button data-person="'+p.id+'">'+img(p.id)+'<span><b>'+p.name+'</b><small>'+p.sect+' · '+p.title+'</small></span><span class="there"></span></button>').join('');
}
function filterList(){
 if(!$('finder').open)return;
 const term=$('term').value.trim();let n=0;
 for(const s of states){
  const el=$('people').children[s.id],loc=direction(s);
  const show=(!term||[s.p.name,s.p.sect,s.p.title,loc,N(s.to)].some(t=>t.includes(term)));
  el.hidden=!show;if(show)n++;
  const target=el.lastChild,display=loc+'<small>'+(s.going?'在途 · '+Math.max(1,Math.ceil(s.remain/60))+'分钟内抵达':'下一站 · '+N(s.to))+'</small>';
  if(target.innerHTML!==display)target.innerHTML=display;
 }
 $('empty').hidden=n!==0;
}
function displayTracker(force=false){
 const st=states[tracking];
 if(!st)return;
 const peers=st.going?[]:residentIds(st.here).filter(k=>k!==tracking);
 const key=[st.id,st.i,st.going,peers.join(',')].join(':');
 if(key!==rowKey||force){
  rowKey=key;
  $('portrait').src=icons[st.id];
  $('fname').textContent=st.p.name;
  $('fname').dataset.id=st.id;
  $('fname').setAttribute('aria-label','查看'+st.p.name+'档案');
  $('where').textContent=direction(st);
  $('near').innerHTML=peers.length?visitorButtons(peers):'';
  $('near').hidden=!peers.length;
  syncPerson();
 }
 $('remaining').textContent=formatLeft(st.remain)+(st.going?' 抵达':' 出发');
}
function showVisitors(force=false){
 if(!selected)return;
 const ids=residentIds(selected),key=selected+'_'+ids.join('-');
 const box=$('locals');
 box.hidden=!layers.people||!ids.length;
 if(key===placeSignature&&!force)return;
 placeSignature=key;
 box.innerHTML=visitorButtons(ids);
}
function tick(force=false){
 if(!layers.people&&!$('finder').open)return;
 const ms=Date.now();
 states=friends.map(p=>atTime(p,ms));
 const stamp=states.map(s=>2*s.i+Number(s.going)).join(',');
 const updated=stamp!==signature||force;signature=stamp;
 if(updated){
  buildBadges();filterList();showVisitors(force);
 }
 if(layers.people)layoutBadges();
 const sec=Math.floor(ms/1000);
 if(sec!==lastSecond||updated){
   lastSecond=sec;displayTracker(force);if(!updated&&$('finder').open)filterList();
 }
}
function wake(force=true){
 clearTimeout(liveTimer);
 if(dead||document.hidden)return;
 tick(force);
 if(layers.people||$('finder').open)liveTimer=setTimeout(()=>wake(false),Math.max(100,1000-Date.now()%1000));
}
function aimPerson(){
 const m=marks.find(o=>o.id===tracking);
 if(m)focusAt(m.pos);
}
function clearSelection(){
 tracking=-1;following=false;rowKey='';selected='';
}
function pickPerson(id){
 if($('finder').open)$('finder').close();
 clearSelection();layers.people=true;tracking=id;following=true;
 draw();aimPerson();
}

function drawMap(){
 const key=JSON.stringify([layers,selected,layers.power&&[land.flags,land.tiers,land.peaks,land.style,land.stars]]);
 if(lastMap===key)return;
 lastMap=key;
 const sites=all.filter(q=>layers[layerOf(q)]).sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 $('art').innerHTML=geography()+'<g opacity=".58">'+E.map(trail).join('')+
  (layers.zone?zones.map(q=>pathIn(q)).join(''):'')+'</g>'+sites.map(pin).join('');
}
function draw(){
 updateOutlook();drawMap();
 $('folk').style.display=layers.people?'block':'none';
 $('info').hidden=!selected&&tracking<0;
 $('spot').hidden=!selected;
 $('tracker').hidden=tracking<0;
 if(selected)showSite();
 if(!layers.people)$('locals').hidden=true;
 wake();
}
function showLayers(){
 $('options').innerHTML=Object.entries(layerNames).filter(([key])=>key!=='power'||read().clears[0]).map(([key,title])=>
  '<button data-do="toggle" data-v="'+key+'" aria-pressed="'+layers[key]+'">'+title+'</button>').join('');
 $('layerBox').showModal();
}
function toggleLayer(key){
 layers[key]=!layers[key];
 if(key==='power'&&layers.power){layers.gate=true;layers.sect=true}
 if((key==='gate'||key==='sect')&&!layers[key])layers.power=false;
 if((selected&&!layers[layerOf(S[selected])])||(tracking>=0&&!layers.people))clearSelection();
 for(const item of $('options').children)item.setAttribute('aria-pressed',String(layers[item.dataset.v]));
 draw();
}
function linkUp(){
 initBadges();populateList();
 $('query').addEventListener('input',()=>{indexWays();$('paths').scrollTop=0});
 $('term').addEventListener('input',filterList);
 $('finder').addEventListener('close',()=>wake());
 for(const dialog of dom.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 }
 listen(document,'visibilitychange',()=>wake());
 listen(window,'pageshow',()=>wake());
 listen(window,'pagehide',()=>clearTimeout(liveTimer));
 const pauseFollow=()=>{following=false};
 view.addEventListener('wheel',pauseFollow,{passive:true});
 view.addEventListener('touchmove',pauseFollow,{passive:true});
 view.addEventListener('pointermove',()=>{if(drag&&ignore)pauseFollow()});
}
function midpoint(){
 return {x:canvas.offsetWidth<=view.clientWidth?768:(view.scrollLeft+view.clientWidth/2)/canvas.offsetWidth*1536,
  y:canvas.offsetHeight<=view.clientHeight?512:(view.scrollTop+view.clientHeight/2)/canvas.offsetHeight*1024};
}
function move(x,y,z=zoom){
 const full=Math.min(view.clientWidth,view.clientHeight*1.5);
 const fill=Math.max(view.clientWidth,view.clientHeight*1.5);
 const w=Math.max(full,Math.min(5*fill,z*fill)),h=w*2/3;
 zoom=w/fill;
 canvas.style.top=Math.max(0,(view.clientHeight-h)/2)+'px';
 canvas.style.width=w+'px';
 view.scrollTo({left:x*w/1536-view.clientWidth/2,top:y*h/1024-view.clientHeight/2,behavior:'instant'});
 $('controls').querySelector('[data-v="-1"]').disabled=w<=full;
 $('controls').querySelector('[data-v="1"]').disabled=zoom>=5;
}
function focusAt(q){
 move(q.x,q.y,Math.max(zoom,1060/Math.max(view.clientWidth,view.clientHeight*1.5)));
}
function home(){
 const s=read(),q=G.isDungeon(s.run)?S['z'+s.run.z]:S.v;
 clearSelection();draw();
 // Keep both the home village and the first dungeon clear of the zoom controls.
 const portrait=view.clientWidth<view.clientHeight;
 const dx=portrait&&q===S.v?112:0,dy=portrait&&q===S.v?143:0;
 move(q.x+dx,q.y+dy,Math.max(1,980/Math.max(view.clientWidth,view.clientHeight*1.5)));
}
function chooseSite(id){
 clearSelection();
 selected=id;layers[layerOf(S[id])]=true;
 draw();focusAt(S[id]);
}
function run(a,v){
 if(a==='list'){
  $('term').value='';$('finder').showModal();wake();$('people').scrollTop=0;
 }else if(a==='ask'){
  updateOutlook();$('query').value='';indexWays();
  $('ways').showModal();$('paths').scrollTop=0;
 }else if(a==='close')dom.querySelector('dialog[open]')?.close();
 else if(a==='way'||a==='pin'){
  if($('ways').open)$('ways').close();
  chooseSite(v);
 }else if(a==='layers')showLayers();
 else if(a==='toggle')toggleLayer(v);
 else if(a==='letter')showLetter(+v);
 else if(a==='dismiss'){
  const {x,y}=midpoint();
  clearSelection();draw();move(x,y);
 }else if(a==='home')home();
 else if(a==='zoom'){
  const {x,y}=midpoint();move(x,y,zoom*(+v>0?1.45:1/1.45));
 }
}
let drag=null,ignore=false;
view.addEventListener('pointerdown',e=>{ignore=false;if(e.pointerType==='mouse')drag=[e.clientX,e.clientY,view.scrollLeft,view.scrollTop]});
listen(window,'pointermove',e=>{if(!drag)return;const [x,y,l,t]=drag;if(Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>5){ignore=true;view.scrollTo(l-e.clientX+x,t-e.clientY+y)}});
listen(window,'pointerup',()=>drag=null);
dom.addEventListener('click',e=>{
 const t=e.target.closest('[data-do],[data-pin],[data-person],[data-live]');
 if(!t){
  if(!ignore&&e.target.closest('#view')&&!$('info').hidden)run('dismiss');
  return;
 }
 if(ignore&&t.closest('#view'))return;
 if(t.dataset.person!==undefined)pickPerson(+t.dataset.person);
 else run(t.dataset.do||t.dataset.live||'pin',t.dataset.v||t.dataset.pin);
});
dom.addEventListener('keydown',e=>{
 const t=e.target.closest('[data-pin],[data-person]');
 if(!t||!t.closest('#view')||![' ','Enter'].includes(e.key))return;
 e.preventDefault();
 if(t.dataset.person!==undefined)pickPerson(+t.dataset.person);
 else{
  chooseSite(t.dataset.pin);
  $('art').querySelector('[data-pin="'+selected+'"]').focus({preventScroll:true});
 }
});
listen(window,'pointercancel',()=>drag=null);
function size(){
 if(dead)return;
 main.style.height=(container.clientHeight-host.offsetTop)+'px';
}
function resize(){
 const {x,y}=midpoint();
 size();
 if(tracking>=0&&following)aimPerson();
 else if(selected)focusAt(S[selected]);
 else move(x,y);
}
style.onload=()=>{
 if(dead)return;
 main.hidden=false;ready=true;
 size();linkUp();
 if(restore){
  Object.assign(layers,restore.layers);
  ({selected,tracking,following,zoom}=restore);
  draw();
  if(following)aimPerson();else move(restore.x,restore.y);
 }else if(focus>=0&&friends[focus])pickPerson(focus);
 else home();
 listen(window,'resize',resize);
};
style.onerror=()=>{
 if(dead)return;
 const retry=document.createElement('button');
 retry.dataset.a='atlasRetry';
 retry.textContent='山河图加载失败，点击重试';
 dom.replaceChildren(retry);
};
dom.prepend(style);
return {sync,snapshot,finding:()=>!!dom.querySelector('dialog[open]'),destroy(){
 dead=true;
 clearTimeout(liveTimer);
 for(const dialog of dom.querySelectorAll('dialog[open]'))dialog.close();
 for(const remove of dispose)remove();
}};
}
root.YunWorldMap={mount};
})(window);
