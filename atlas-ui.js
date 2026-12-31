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
dom.innerHTML=`<main>
<header><nav id="tabs"></nav><button id="ask" data-do="ask" aria-haspopup="dialog">问路</button></header>
<div class="courierBar"><button id="courier" data-do="notice" aria-haspopup="dialog"></button><button id="bulletin" data-do="bulletin"></button></div>
<button id="meeting" data-do="dispatch" hidden></button>
<div class="layout">
<div class="clip">
<div id="traveltools"><button data-live="list" id="seek"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>寻人 · 21 位</button><span id="liveCount"></span><div id="space"></div><span id="timewrap"><span id="mode">北京时间</span><span id="clock"></span></span><button id="switchPeople" data-live="off">隐藏头像</button></div>
<div id="realmBelt" hidden></div>
<div class="frame"><div id="view" tabindex="0" aria-label="可拖动的云岫地图"><div id="canvas"><img alt="白鹭江穿过西陉、北原和沿江城镇，在东部汇入瀚潮东海" draggable="false" id="terrain"><svg id="art" viewBox="0 0 1536 1024"></svg><svg id="folk" viewBox="0 0 1536 1024" aria-label="仙缘人物"></svg></div></div></div>
<section id="tracker" hidden aria-label="正在追踪的仙缘"><img id="portrait" alt=""><div><b id="fname"></b><small id="intro"></small></div><div id="liveplace"><span id="where"></span><span id="activity"></span></div><div id="triptime"><span id="remaining"></span><small><span id="dest"></span><span id="onward"></span></small></div><div id="trackActions"><button data-live="locate" id="locate"></button><button data-live="location" id="visitSite"></button></div><button id="dismiss" data-live="dismiss" aria-label="结束查看">×</button><div id="interact"></div><div id="near"></div></section>
<div id="spot" hidden></div><div class="bar"><div class="buttons" id="views"></div><div class="buttons"><button data-do="zoom" data-v="-1" aria-label="缩小">−</button><b id="scale"></b><button data-do="zoom" data-v="1" aria-label="放大">＋</button></div></div>
<div id="legend"></div><div id="jump" aria-label="十境定位"></div><details id="directory"><summary>按地名查找</summary><div id="list"></div></details></div>
<div id="side"><aside id="info" aria-live="polite"></aside></div>
</div>
<dialog id="convoy" aria-labelledby="orderTitle">
<div class="line orderTop"><h2 id="orderTitle">七关风云</h2><button id="oldNews" data-do="oldNews">七关旧闻</button><button data-do="quitOrder" aria-label="关闭七关风云">×</button></div>
<article id="orderBody"></article>
</dialog>
<dialog id="ways" aria-label="山河问路"><article>
<div class="line"><h2>山河问路</h2><button data-do="cancelWays" autofocus>返回地图</button></div>
<p>选地点看路线，再点玩法按钮进入。问路不消耗次数。</p>
<input type="search" autocomplete="off" id="query" placeholder="搜玩法、地名、灵宠或隐首" aria-label="查找玩法或地点">
<div id="paths"></div>
</article></dialog>
<dialog id="finder"  aria-label="仙缘行踪"><article>
<div class="line"><h2>仙缘行踪 · 二十一人</h2><button data-live="quit" autofocus>返回地图</button></div><p>点选道友，查看行程并互动。每 12 小时换一站，停留 11 小时、赶路 1 小时，途中也可互动。</p>
<input type="search" autocomplete="off" id="term" placeholder="搜姓名、宗门、地点" aria-label="查找仙缘">
<div id="people"></div><p id="empty" hidden>没有找到对应的仙缘，试试姓名中的一个字。</p>
</article></dialog>
</main>`;
const $=id=>dom.getElementById(id),view=$('view'),canvas=$('canvas');
$('terrain').src=base+'art/atlas-rivers-v1.webp';
const style=document.createElement('link');
style.rel='stylesheet';style.href=skin;
const main=dom.querySelector('main');
main.hidden=true;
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
function pathIn(q,hot=false){
 const t=S[q.via],d='M'+t.x+' '+t.y+' '+q.approach+' '+q.x+' '+q.y;
 return path(d,'#fff3d3',hot?9:5.5,'opacity=".92"')+path(d,hot?'#ad301c':'#674062',hot?4.5:3.5,'stroke-dasharray="4 8"');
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
function trail(e,focus=false,influence=null){
 let water=e.type!=='land',nav=e.type==='sea',c=influence|| (focus?'#b5361b':water?'#20576b':'#81512b');
 let d=e.d;
 let p=path(d,water?'#e3f5dc':'#ffeabb',focus?10:7,'opacity="'+(focus?.98:.84)+'"')+path(d,c,focus?5:3.4,nav?'stroke-dasharray="11 10"':water?'stroke-dasharray="5 7"':'');
 if(influence)p=path(d,c,18,'opacity=".32"')+p;
 if(e.type==='land')p+=path(d,dark,9,'pathLength="100" stroke-dasharray=".01 33.323"')+path(d,'#ffefbf',5.7,'pathLength="100" stroke-dasharray=".01 33.323"');
 return p
}
function shown(k){
 if(k===0)return all;
 if(k===1)return all.filter(q=>q.type==='zone'||['v','p','m','w','wall','t'].includes(q.id));
 return all.filter(q=>q.type==='sect'||q.type==='gate'||['p','w','m','b','a','t','v','q'].includes(q.id))
}
function baseMap(k=0){
 let s=k===1?'':geography();
 if(k!==2)s+=zones.map(q=>pathIn(q)).join('');
 if(k===2)s+='<rect width="1536" height="1024" fill="#f7edcb" opacity=".18"/>';
 return s+'<g opacity="'+(k===1?.52:1)+'">'+E.map(e=>k===2&&[e.a,e.b].some(id=>!shown(2).includes(S[id]))?'':trail(e)).join('')+'</g>';
}
const anchors=[[768,512],[318,337],[636,429],[549,761],[1270,399]];
const buttons=['全图','西陉','沿江','南岭','东海'];
let tab=0,selected='v',start='v',zoom=1,section=0,narrow=false;
const nav=['山河行旅','秘境寻踪','宗门势力'];
const btn=(t,a,id='',cl='',att='')=>'<button data-do="'+a+'" data-v="'+id+'" class="'+cl+'" '+att+'>'+t+'</button>';
const row=(a,b='')=>'<div class="hr line"><h3>'+a+'</h3>'+b+'</div>';
const blurb=t=>'<div class="hint">'+t+'</div>';
const tokens=(arr,fn='focus',extra='')=>'<div class="group '+extra+'">'+arr.map(v=>btn(N(v),fn,v,selected===v?'hot':'')).join('')+'</div>';
const pretty=arr=>'<div class="route">'+arr.map(N).join('<i>›</i>')+'</div>';
const pi=k=>'s'+k;
function route(a,b){
 const score={[a]:0},stack=[a],prev={};
 while(stack.length){
  stack.sort((a,b)=>score[a]-score[b]);
  const u=stack.shift();if(u===b)break;
  for(const e of E){
    if(e.a!==u&&e.b!==u)continue;
    const v=e.a===u?e.b:e.a;
    const weight=Math.hypot(S[u].x-S[v].x,S[u].y-S[v].y)*(e.type==='river'?.82:1);
    if(score[u]+weight<(score[v]??Infinity)){prev[v]=[u,e];score[v]=score[u]+weight;stack.push(v)}
  }
 }
 const steps=[b],lines=[];let v=b;
 while(v!==a){const [u,e]=prev[v];steps.unshift(u);lines.unshift(e);v=u}
 return {steps,lines}
}
function routeTo(q){const r=route(start,q.via||q.id);if(q.via)r.steps.push(q.id);return r}
function pin(q){

 const pick=q.id===selected&&tracking<0,color='#a33820';
 const ring=pick?'<ellipse cx="'+q.x+'" cy="'+(q.y-2)+'" rx="53" ry="27" fill="#ffdd81" fill-opacity=".6" stroke="#fff4d9" stroke-width="8"/><ellipse cx="'+q.x+'" cy="'+(q.y-2)+'" rx="53" ry="27" fill="none" stroke="'+color+'" stroke-width="4"/>':'';
 const tag=tab===1&&q.type==='zone'?outlook.zones[q.num-1].tag:pick&&q.id===start&&!enabled?'起点':'';
 let flag=tag?group(q.x+40,Math.max(17,q.y-45),'<rect x="-24" y="-14" width="49" height="29" rx="5" fill="#9c3926" stroke="#fff0bd" stroke-width="1.5"/>'+words(0,7,tag,'#fff0cf',18)):'';
 return '<g role="button" tabindex="0" aria-label="'+q.name+'" aria-pressed="'+pick+'" data-pin="'+q.id+'"><rect fill="transparent" x="'+(q.x-45)+'" y="'+(q.y-40)+'" width="90" height="84"/>'+ring+label(q)+orderPin(q)+flag+'</g>'
}
const connections=s=>all.filter(g=>g.sides?.includes(s.school));

const friends=D.travel.characters,atTime=D.atTime,icons=friends.map(p=>person(p.id).portrait);
// Every destination uses the native panel or confirmation dialog. Indexing and
// looking up destinations have no game action and never spend an attempt.
let outlook,stamp='',ready=false;
const action=(a,id,title,cl='')=>'<button class="'+cl+'" data-a="'+a+'" data-id="'+id+'">'+title+'</button>';
const siteAction=e=>action(e.action,e.id,e.name+' ›','hot');
const entriesAt=id=>outlook.entries.filter(e=>e.place===id);
function updateOutlook(){
 const next=D.outings(G,read());
 next.orders=D.dispatches(G,read(),next.zones);
 const key=JSON.stringify(next);
 if(key===stamp)return false;
 outlook=next;stamp=key;return true;
}
function sync(){
 if(dead||!ready)return;
 if(updateOutlook()){
  if(tracking<0)draw();else orderRibbon();
  if(orderBox.open&&!dispatchView.sim&&['order','news'].includes(dispatchView.stage))renderOrder(false);
  if($('ways').open)indexWays();
 }
 syncPerson();
}
function indexWays(){
 const input=$('query').value.trim().replace(/七曜/g,'七宿').replace(/boss/ig,'首领').replace('七宿首领','七宿'),tips=$('paths');
 const groups=new Map(),add=(group,id,title,detail,tag='')=>{
  const site=S[id];
  if(input&&![site.name,title,detail,group,tag,site.site,types[site.type]].some(v=>v.includes(input)))return;
  if(!groups.has(group))groups.set(group,[]);
  const html='<span><b>'+title+'</b><small>'+detail+'</small></span><span class="target">'+
    (tag?'<em>'+tag+'</em>':'')+site.name+'  ›</span>';
  groups.get(group).push(btn(html,'way',id));
 };
 for(const e of outlook.entries)add(e.group==='本门'?'仙门':e.group,e.place,e.name,e.hint);
 for(const z of outlook.zones){
  const note=z.cleared?'地方志 '+z.pct+'% · '+z.hint:z.lock||'可首通';
  const pets=z.pets.length?' · '+z.pets.join('、'):'';
  add('十境',z.place,z.sky+' · 隐首 '+z.boss,note+pets+(z.event?' · '+z.event:''),z.tag);
 }
 if(input)for(const q of all){
  if(q.type!=='zone'&&!entriesAt(q.id).length)add('沿途',q.id,q.site,q.act);
 }
 const found=outlook.zones.filter(z=>z.reward||z.letter||z.active||z.fast||z.cleared&&z.event||z.tag==='未通');
 const priority=z=>z.reward?0:z.letter?1:z.active?2:z.tag==='未通'?3:z.fast?4:5;
 const quick=found.sort((a,b)=>priority(a)-priority(b)).slice(0,4);
 const top=!input&&quick.length?'<div class="news">'+quick.map(z=>btn('<strong>'+N(z.place)+'</strong><small>'+
   (z.reward?'首胜待领':z.letter?'妖兽来信':z.active?'正在历练':z.fast?'寻踪双倍':z.tag==='未通'?'可首通':z.event)+'</small>','way',z.place)).join('')+'</div>':'';
 const orderMatch=!input||['七关风云','委托','派车','商路','宗门经营'].some(x=>x.includes(input));
 const special=orderMatch?btn('<b>七关风云</b>　'+$('courier').querySelector('span').textContent+' ›','notice','','askDispatch'):
   D.tales.map((t,k)=>[C.gates[k],t.title,...t.ways.map(x=>x[0]),...C.sides[k].map(i=>C.links[i])]
    .some(term=>term.includes(input))?btn('<b>'+C.gates[k]+'</b>　'+t.title+' ›','dispatch',k,'askDispatch'):'').join('');
 const realmMatch=!input||['五宗经营','宗门经营','宗门职位','势力范围','三关鼎盛','留守','调货','联保','地方公议','永久建筑',...C.facilities,...C.marks].some(x=>x.includes(input));
 tips.innerHTML=special+(realmMatch?manage():'')+top+[...groups].map(([title,items])=>'<h3>'+title+'</h3><div class="pathGrid">'+items.join('')+'</div>').join('')||
   '<p>没有找到，试试「炼器坊」「苍鬃狼王」或「隐首」。</p>';
}
function direct(q,small){
 const entries=entriesAt(q.id);
 if(q.type==='zone'){
  const i=q.num-1,z=outlook.zones[i];
  const enter=action('zone',i,small?'查看秘境':'查看秘境 · '+q.name,'hot');
  const journal=action('y-atlas-journal',i,z.reward?'首胜待领':'地方志');
  const weather=z.sky+(z.event?' · '+z.event:'')+' · '+(z.cleared?'寻踪 '+z.pct+'%':z.lock||'可首通');
  const goal=z.reward?'双人首胜奖励待领取':z.claimed?'双人首胜已领':z.ready?'可正式挑战':z.rare?'可以试招':'集齐四只稀有后开放';
  const details=small?'':'<div class="trailFacts"><div>隐首 · '+z.boss+'　'+goal+'</div>'+
    '<div>稀有 '+z.rare+'/4'+(z.pets.length?'　可结契 · '+z.pets.join('、'):'')+'</div></div>';
  return '<div class="linked"><strong>'+weather+'</strong><small>'+z.hint+'</small>'+details+
    '<div class="links">'+enter+journal+'</div></div>'+entries.map(e=>activity(e)).join('');
 }
 return townOrder(q)+entries.map(e=>activity(e)).join('');
}
function activity(e){
 return '<div class="activity"><small>'+e.hint+'</small>'+siteAction(e)+'</div>';
}
function snapshot(){
 if(!ready)return restore;
 const width=canvas.offsetWidth,height=canvas.offsetHeight;
 const x=(view.scrollLeft+view.clientWidth/2)*1536/width;
 const y=height<=view.clientHeight?512:(view.scrollTop+view.clientHeight/2)*1024/height;
 return {selected,start,tab,tracking,following,enabled,zoom,section,x,y,order:orderBox.open?dispatchView.gate:null};
}

let previousActions='';
function syncPerson(){
 if(dead||tracking<0)return;
 const p=person(tracking);
 const link=a=>action('y-atlas-'+a.key,tracking,a.label);
 const wish=p.known?G.Training.wishes[tracking]:null;
 const locate=wish?btn('心愿地 · '+N('z'+wish.zone)+(p.journeys.some(a=>a.key==='story')?'':' · 有奇遇'),'way','z'+wish.zone):'';
 const story=D.tales.findIndex((t,k)=>[t.i,t.j,D.witness[k][0]].includes(tracking));
 const clue=p.known&&story>=0?btn(C.gates[story]+' · '+D.tales[story].title,'dispatch',story):'';
 const more=p.unlock!==null?btn('定位'+N('z'+p.unlock),'way','z'+p.unlock):p.journeys.map(link).join('')+locate+clue;
 const html='<span>'+p.status+(p.known?' · 好感 '+p.points:'')+'</span>'+
   p.actions.map(link).join('')+(more?'<div class="companion">'+more+'</div>':'');
 if(html!==previousActions){
  $('interact').innerHTML=html;
  previousActions=html;
 }
}
// 七关风云 · A draft is local to this visit. Only the final confirmation
// reaches game.js. Simulation and earlier letters never dispatch game actions.
const C=G.Caravan,orderBox=$('convoy'),orders=$('orderBody');
const ordered=(s,k)=>s.caravan?.recent.find(x=>x.gate===k);
const gatesFor=id=>C.sides.map((a,k)=>a.includes(id)?k:-1).filter(k=>k>=0);
const schoolName=i=>G.schools[i].name;
const owners=o=>[...new Set(C.pair(o))];
const groupName=o=>owners(o).map(schoolName).join('、')+(C.school(o)===5?'共管':'主理');
const manage=()=>action('x-go',11,'五宗经营');
const level=['旧址','一级','二级','三级'];
const flagAt=(v,k)=>v.flags.find(o=>o.gate===k);
const post=v=>v.rank===5&&v.tiers[v.home]===3?v.policies[v.home].post:-1;
const flagLabel=o=>!o?'暂无关旗':groupName(o)+(o.held?' · 留守':o.signed>=0?' · '+schoolName(o.signed)+'联保':'');
const report=(v,i)=>C.facilities[i]+' · '+level[v.tiers[i]]+' · '+v.counts[i]+'/3 关'+(v.peaks[i]?' · 三关鼎盛':v.markets[i]?' · 开市':'');
const markLabel=(v,k)=>C.marks[k]+' · '+(v.style[k]<0?'待修':routeOf({gate:k,route:v.style[k]})[0]+(v.style[k]>=6?'（旧约）':''));
const duration=o=>o.minutes??90;
const via=o=>o.borrow>=0?o.borrow:o.gate;
const shortcutGoal=o=>(o.borrow>=0?'借道'+C.gates[o.borrow]+'，':'')+D.tales[via(o)].goal;

const sumCargo=o=>C.manifest(C.cargo(o));
const bitCount=n=>n.toString(2).split('1').length-1;
const routeOf=D.way;
const suggest=()=>outlook.orders.gate;
const gateId=k=>'g'+k;

let dispatchView;
function orderRibbon(){
 const s=read(),a=s.caravan?.active,last=C.recent(s),{news,allowed,gate,minutes,meet}=outlook.orders;
 const summary=!s.clears[0]?'首通青竹林开启':a?C.gates[a.gate]+' · '+minutes+'/'+duration(a)+' 分':allowed?
    C.gates[gate]+' · 可派车':C.gates[last.gate]+' · 已送达';
 $('courier').innerHTML='<strong>七关风云</strong><span>'+summary+'</span><b>›</b>';
 $('bulletin').innerHTML='<small>地方消息</small><span>'+news.title+' ›</span>';
 $('bulletin').title=news.text;
 const v=outlook.orders.view,i=v.home,belt=$('realmBelt');
 belt.hidden=tab!==2;
 if(tab===2)belt.innerHTML='<span>'+(i<0?'散修 · 可助五宗营造':report(v,i))+'</span>'+manage();
 const here=meet.indexOf('here');
 $('meeting').hidden=here<0;
 if(here>=0){
  $('meeting').textContent=C.gates[here]+' · '+friends[D.tales[here].i].name+'与'+friends[D.tales[here].j].name+'正在此地 ›';
  $('meeting').dataset.v=here;
 }
}
// A small keepsake at the gate and a lasting seal on the connected mountain.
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
 return group(q.x-43,q.y-38,'<title>'+markLabel(v,k)+'</title><g stroke="#593626" stroke-width="3" stroke-linejoin="round"><circle r="24" fill="#fff3cf"/>'+keepsakes[k]+'</g>'+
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
function orderPin(q){
 if(tab!==2)return '';
 const s=read(),v=outlook.orders.view,h=C.hubs.indexOf(q.id);
 if(q.type==='sect'){
  const i=q.school,t=v.tiers[i];
  return (t?pav(q.x-45,q.y-18,.9,q.color,t):'')+
   (v.peaks[i]?festival(q):'')+(v.stars&(1<<i)?seal(q,'鼎','#8c351e',53,-55):'');
 }
 if(h>=0)return v.markets[h]?seal(q,'开市','#25623c'):'';
 if(q.id==='q')return s.caravan?.links&32?seal(q,'议事亭','#714e71'):'';
 if(q.type!=='gate')return '';
 const k=Number(q.id.slice(1)),o=flagAt(v,k),travel=s.caravan?.active?.gate===k;
 let mark=carving(q,v,k);
 if(post(v)===k)mark+=seal(q,'舵',S[pi(v.home)].color,-71,1);
 if(o){
  const [a,b]=C.pair(o);
  const banner='<title>'+flagLabel(o)+'</title><path d="M0 25V-24" stroke="#563826" stroke-width="4"/><path d="M0 -26H68L60 -8L68 10H0Z" fill="'+S[pi(a)].color+'" stroke="#ffe8a6" stroke-width="2"/>'+
    (a!==b?'<path d="M33 -25H66L59 -8L66 9H33Z" fill="'+S[pi(b)].color+'"/>':'')+
    words(31,-1,a===b?schoolName(a).slice(0,2):schoolName(a)[0]+'·'+schoolName(b)[0],'#fff5d6',19);
  mark+=group(q.x+18,q.y-38,banner);
  if(o.held||o.signed>=0)mark+=seal(q,o.held?'哨':'印',o.held?'#95481c':S[pi(o.signed)].color,66,-9);
 }
 if(travel||k===suggest()&&C.available(s))mark+=seal(q,travel?'在途':'荐','#97311e',o?0:41,o?-71:-46);
 return mark;
}
function townOrder(q){
 const s=read(),v=outlook.orders.view,i=q.type==='sect'?q.school:C.hubs.indexOf(q.id);
 if(i>=0){
  const routes=gatesFor(i),open=v.markets[i];
  const details=q.type==='sect'?C.facilities[i]+' · '+level[v.tiers[i]]+' · 营造 '+v.points[i]+'/8 格':
    schoolName(i)+' · '+(open?'开市，可调换一车本货':'休市，需二级山门与两处有效关');
  const note=v.peaks[i]?'三关鼎盛 · '+revels[i]:v.stars&(1<<i)?'留有鼎盛纪念':N(C.hubs[i])+(open?'已开市':'休市');
  const aim=routes.find(k=>!flagAt(v,k)||C.school(flagAt(v,k))!==i);
  return '<div class="linked"><strong>'+details+'</strong><small>'+v.counts[i]+'/3 关 · '+note+
    (!open&&aim!=null?' · 可赴'+C.gates[aim]+'主理':'')+'</small><div class="links">'+
    routes.map(k=>{const o=flagAt(v,k);return btn(C.gates[k]+(o&&C.school(o)===i?o.held?' 哨':' ✓':o?.signed===i?' 印':''),'dispatch',k)}).join('')+manage()+'</div></div>';
 }
 if(q.id==='q')return '<div class="activity"><strong>议事亭 · '+(s.caravan?.links&32?'已建成':'连续共管两处不同关口可修建')+'</strong>'+manage()+'</div>';
 if(q.type!=='gate')return '';
 const k=Number(q.id.slice(1)),o=flagAt(v,k);
 const state=s.caravan?.active?.gate===k?'两车在途':flagLabel(o);
 return '<div class="activity"><div><strong>'+D.tales[k].title+' · '+state+'</strong><small>'+markLabel(v,k)+(post(v)===k?' · 本门外舵':'')+'</small></div>'+btn('七关风云 ›','dispatch',k,'hot')+'</div>';
}
function travelPair(k){
 const s=read(),t=D.tales[k],how=D.encounter(s,k);
 const names=[t.i,t.j].map(i=>s.bonds?.people[i]?'<span>'+img(i)+friends[i].name+'</span>':'<span class="unknown">未结识</span>').join('');
 const status={anonymous:'驿卒代为转交',here:'二人正在此地',letter:'驿站留信 · 72 小时内',relay:'异地传书'}[how];
 const exchange=how==='anonymous'?'':D.conversations[k].map((line,n)=>'<div>'+friends[n?t.j:t.i].name+'　「'+line+'」</div>').join('');
 const extra=how==='here'?'两人隔着车辕向你招手。':how==='letter'?'驿卒拿出两人亲笔留下的信。':how==='relay'?'前一封信的折痕里，夹着另一封回信。':'';
 return '<div class="pair">'+names+'<small>'+status+'</small></div><p>'+extra+
   (how==='anonymous'?anonymous(t.intro,k):t.intro)+'</p>'+(exchange?'<div class="voices">'+exchange+'</div>':'');
}
function anonymous(text,k){
 const t=D.tales[k];
 for(const p of friends)if(!read().bonds?.people[p.id])
   text=text.replaceAll(p.name,p.id===t?.i?'一位来客':p.id===t?.j?'同行之人':'驿站的客人');
 return text;
}
function letterFor(o){
 const s=read(),k=o.gate,[personId,text]=D.witness[k],known=!!s.bonds?.people[personId];
 const joint=C.school(o)===5?'两宗联署 · ':'';
 const name=known?friends[personId].name:'驿卒';
 const after=anonymous(routeOf(o)[2],k);
 return '<p>'+joint+after+'</p><p class="witness">'+name+'捎信　'+(known?text:D.witness[k][3])+'</p>';
}
function archive(){
 const s=read(),c=s.caravan||{recent:[],ends:0,links:0};
 const legacy=bitCount(c.ends>>>24);
 let body='<h3>地方志 · 七关旧闻</h3><p>已记 '+bitCount(c.ends&0xffffff)+' / 24 种结局'+(legacy?'，另存旧约 '+legacy+' 则':'')+'，收到 '+bitCount(c.links)+' / 6 封连线回信。重读不会重复发货。</p>';
 if(c.stars)body+='<div class="thread">盛会旧卷 · '+revels.filter((name,i)=>c.stars&(1<<i)).join('、')+'<div class="links">'+manage()+'</div></div>';
 if(!c.ends)body+='<div class="empty">办成第一份委托后，驿站会替你收好来信。</div>';
 const lines=C.links.map((name,i)=>{
  const known=c.links&(1<<i);
  const paths=i===5?'两次共管不同关口。':G.schools[i].name+'连续主理其中两处　'+gatesFor(i).map(k=>C.gates[k]).join('、')+'。';
  return '<details><summary>'+(known?'已收信':'未连通')+' · '+name+'</summary><small>'+paths+'</small>'+
    (known?'<p>'+anonymous(D.letters[i],-1)+'</p>':'')+'</details>';
 }).join('');
 body+=lines;
 for(const [k,t] of D.tales.entries()){
  const rows=(k===6?t.ways.concat(D.oldWays.slice(1)):t.ways).flatMap(([name],route)=>{
    const o={gate:k,route};
    if(!(c.ends&(1<<C.index(o))))return [];
    const way=routeOf(o);
    return ['<details><summary>'+(route>=6?'旧约 · ':'')+name+' · '+groupName(o)+'</summary>'+letterFor(o)+
      '<div class="thread">'+way[4]+'</div>'+btn('追查 · '+C.gates[way[3]],'dispatch',way[3])+'</details>'];
  });
  if(rows.length)body+='<div class="line"><h3>'+C.gates[k]+' · '+t.title+'</h3>'+btn('重访','dispatch',k)+'</div>'+rows.join('');
 }
 return body;
}
function shortcuts(gate){
 const s=read();
 const zone=i=>action('zone',i,'查看'+N('z'+i));
 return [zone(1),action('wild',0,'查看传书'),action('pills',0,'前往丹房'),action('x-forgeTab',0,'前往炼器坊'),
  action('y-page',10,'前往长城'),zone(s.run&&G.isDungeon(s.run)?s.run.z:0),zone(0)][gate];
}
function outcome(o,prior){
 const k=C.link(prior,o),way=routeOf(o);
 return '<div class="dispatchPaper"><strong>'+groupName(o)+' · '+way[0]+'</strong>'+letterFor(o)+
   (k>=0?'<h3>商路来信 · '+C.links[k]+'</h3><p>'+anonymous(D.letters[k],o.gate)+'</p>':'')+
   '<small>下一站 · '+C.gates[way[3]]+'　'+way[4]+'</small></div>';
}
function gateChoices(gate){
 return '<div class="gateStrip">'+C.gates.map((name,i)=>btn(name,'pickGate',i,gate===i?'chosen':'','aria-pressed="'+(gate===i)+'"')).join('')+'</div>';
}
function orderOptions(){
 const x=dispatchView;
 return {swap:x?.swap??-1,borrow:x?.borrow??-1,guard:x?.guard??-1};
}
function field(key,title,items,first,value){
 if(!items.length)return '';
 return '<label>'+title+'<select data-field="'+key+'">'+[{id:-1,label:first},...items].map(({id,label})=>
  '<option value="'+id+'"'+(id===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
}
function orderFields(p){
 const swap=field('swap','调货',p.swaps,'原货送达',p.order.swap);
 const borrow=field('borrow','借道',p.borrows.map(id=>({id,label:C.gates[id]+' · '+D.tales[id].goal})),'沿原路交付',p.order.borrow);
 const post=p.before.flags.find(o=>o.held);
 const guard=post&&p.reassign>=0?field('guard','留守',[{id:p.reassign,label:'改派至'+C.gates[p.reassign]}],'继续驻守'+C.gates[post.gate],dispatchView.guard):'';
 if(!swap&&!borrow&&!guard)return '';
 return '<details class="arrange" data-section="options"><summary>'+[swap?'调货':'',borrow?'借道':'',guard?'改派守队':''].filter(Boolean).join('、')+
   ' · '+(p.order.swap>=0||p.order.borrow>=0||dispatchView.guard>=0?'已调整':'按原单')+'</summary>'+swap+borrow+guard+'<small>最多换一车。调货不改营造与关旗，借道仅替换快捷条件。</small></details>';
}
function changes(p){
 const {before:b,after:v,order:o}=p;
 const lines=[];
 for(const prev of b.flags){
  const now=flagAt(v,prev.gate);
  if(!now)lines.push(C.gates[prev.gate]+'撤旗 · '+flagLabel(prev));
  else if(now.held&&!prev.held)lines.push(C.gates[prev.gate]+'转为留守');
  else if(now.gate===o.gate)lines.push(C.gates[o.gate]+'旧旗撤下 · '+flagLabel(prev));
 }
 lines.push(C.gates[o.gate]+'立旗 · '+flagLabel(flagAt(v,o.gate)));
 if(C.link(b.flags[0],o)===5&&!((dispatchView.state||read()).caravan?.links&32))lines.push('栖云峰建成议事亭');
 if(b.style[o.gate]!==v.style[o.gate])lines.push((b.style[o.gate]<0?'建成':'改设')+markLabel(v,o.gate));
 for(const [i,count] of v.counts.entries()){
   if(v.points[i]===b.points[i]&&count===b.counts[i]&&!owners(o).includes(i))continue;
   const progress=C.facilities[i]+' '+(b.points[i]===v.points[i]?'':b.points[i]+' → ')+v.points[i]+' 格'+(v.tiers[i]!==b.tiers[i]?' · 升至'+level[v.tiers[i]]:
     v.points[i]>=4&&v.tiers[i]===1?' · 尚缺另一关':'');
   lines.push(progress+'　'+(b.counts[i]===count?'':b.counts[i]+' → ')+count+'/3 关');
   if(b.markets[i]!==v.markets[i])lines.push(N(C.hubs[i])+(v.markets[i]?'开市，下单可调货':'休市'));
   if(b.peaks[i]!==v.peaks[i])lines.push(schoolName(i)+(v.peaks[i]?'三关鼎盛 · '+revels[i]:'盛会散场，纪念常存'));
 }
 if(v.count%4===0)lines.push('地方公议 · 可赴五宗经营阅卷');
 return '<div class="fallout"><strong>送达后的变化</strong>'+lines.map(msg=>'<div>'+msg+'</div>').join('')+'</div>';
}
function orderPage(){
 const x=dispatchView,{gate,route,sim,stage}=x;
 const s=sim?x.state:read(),a=s.caravan?.active,last=C.recent(s);
 const o={gate,route},t=D.tales[gate],way=routeOf(o),prior=x.intro?null:last;
 const next=prior&&routeOf(prior),same=a?.gate===gate,done=ordered(s,gate);
 if(stage==='old')return archive();
 if(stage==='news'){
   const n=outlook.orders.news;
   return '<small>地方消息 · 北京时间 '+n.next+' 换报</small><h2>'+n.title+'</h2><p>'+n.text+'</p>'+
    '<div class="line">'+btn('定位'+N(n.place),'way',n.place,'hot')+btn('查看七关','dispatch',suggest())+'</div>';
 }
 if(stage==='confirm'){
  const code=x.week*32+C.index(o),p=C.preview(s,gate,route,orderOptions());
  return '<small>本周委托 · 送出后不可改选</small><h2>'+C.gates[gate]+' · '+way[0]+'</h2>'+
   '<p>'+way[1]+'</p><div class="dispatchPaper"><strong>'+groupName(o)+'</strong><p>预计送达　'+C.manifest(p.goods)+'</p></div>'+
   changes(p)+'<p>无需自备物资。每周全图限一单，周一零点开放下一单。挂机 '+duration(p.order)+' 分钟或'+shortcutGoal(p.order)+'即可自动交付。</p>'+
   '<div class="orderActions">'+btn('返回改选','revise')+action('atlasOrder',code,'确认派车','hot')+'</div>';
 }
 const simulated='<div class="simulation">推演中 · 不存档、不发货 '+btn('退出推演','endSim')+'</div>';
 let body=(sim?simulated:'')+gateChoices(gate);
 const v=C.view(s);
 body+='<div class="line"><h2>'+t.title+'</h2>'+(sim?'':btn('定位'+C.gates[gate],'way',gateId(gate),'placeLink'))+'</div>'+
   '<div class="presentFlag"><small>'+flagLabel(flagAt(v,gate))+'　'+markLabel(v,gate)+'</small></div>';
 if(same&&!sim){
   const mins=Math.floor(a.ms/C.minute),limit=duration(a);
   return body+'<p>'+groupName(a)+' · '+routeOf(a)[0]+'</p><div class="dispatchPaper"><strong>两车在途　'+mins+' / '+limit+' 分钟</strong>'+
    '<progress value="'+mins+'" max="'+limit+'"></progress><p>'+(mins<30?'满 30 分钟收到沿途线索。':'沿途线索　'+D.witness[gate][3])+'</p>'+
    '<small>送达后自动入账　'+sumCargo(a)+'</small></div><p>正常挂机即可送达。快捷条件 · '+shortcutGoal(a)+'。</p>'+
    '<div class="orderActions">'+shortcuts(via(a))+btn('推演下周','simulate')+'</div>';
 }
 if(!sim&&done){
  body+='<small>最近交付 · '+(done.fast?'顺路办成':'挂机送达')+'</small>'+outcome(done,done===last?s.caravan.recent[1]:null);
  if(!C.available(s)){
   const school=v.home;
   if(school>=0)body+='<div class="thread">'+report(v,school)+(v.peaks[school]?' · '+revels[school]:'')+'</div>';
   return body+'<div class="orderActions">'+btn('重读初遇','introOrder',gate)+btn('推演下周','simulate')+manage()+'</div>';
  }
 }
 if(!sim&&gate===suggest()&&route===outlook.orders.route)body+='<div class="thread">本周推荐　'+outlook.orders.reason+'</div>';
 else if(next&&next[3]===gate)body+='<div class="thread">上回线索　'+next[4]+'</div>';
 const choices=t.ways.map(([name],r)=>{
    const row={gate,route:r},title=C.school(row)===5?owners(row).map(i=>schoolName(i).slice(0,2)).join('·')+'共管':schoolName(C.school(row));
    return btn('<b>'+name+'</b><small>'+title+'</small>','option',r,r===route?'chosen':'','aria-pressed="'+(r===route)+'"');
 }).join('');
 const p=C.preview(s,gate,route,orderOptions());
 body+='<div class="orderOptions">'+choices+'</div><div class="shipment"><strong>'+way[1]+'</strong><p>'+C.manifest(p.goods)+'</p></div>'+
  orderFields(p);
 const effect=changes(p);
 const hint=!s.clears[0]?'首通青竹林后可派车。':a?'有一支车队在途，送达后再查看。':
   !C.available(s)?'本周已办成，周一零点再来。':'每周一单 · 挂机 '+duration(p.order)+' 分钟，或'+shortcutGoal(p.order)+'。';
 if(!sim)body+='<small>'+hint+'</small><div class="orderActions">'+btn('试推演','tryOrder')+
   (C.available(s)?btn('派出两车','review',0,'hot'):a?btn('查看在途','dispatch',a.gate,'hot'):
    !s.clears[0]?action('zone',0,'查看青竹林','hot'):btn('查看已办','dispatch',last.gate,'hot'))+'</div>'+
   '<details data-section="changes"><summary>查看营造、关旗与开市变化</summary>'+effect+manage()+'</details>';
 body+='<details data-section="tale"><summary>关口故事与传书</summary>'+travelPair(gate)+'</details>';
 if(sim)return body+effect+outcome(o,prior)+'<div class="orderActions">'+btn('推演下一周 · '+C.gates[way[3]],'simulate',0,'hot')+'</div>';
 const link=C.link(last,o);
 if(link>=0)body+='<div class="thread">办成可收商路来信 · '+C.links[link]+'</div>';
 return body;
}

function renderOrder(reset=true){
 const v=dispatchView;
 const sc=orders.scrollTop,expanded=reset?[]:[...orders.querySelectorAll('details[open]')].map(d=>d.dataset.section);
 $('orderTitle').textContent=v.sim?'七关推演':'七关风云';
 $('oldNews').hidden=v.sim||v.stage==='confirm'||v.stage==='news';
 $('oldNews').textContent=v.stage==='old'?'返回委托':'七关旧闻';
 orders.innerHTML=orderPage()+(v.stage==='order'&&!v.sim?'<details data-section="rules"><summary>委托与商路规则</summary><p>北京时间周一零点开放一单。路上过周仍可办完，未接的名额不累积。挂机按实际修炼时间计算，离线上限 24 小时，战斗倍速不加快运送。</p><p>最近两次由同一宗主理不同关口可打通商路，两次共管不同关口可建议事亭。最近两单同关仅取新旗。山门二级起，两处有效关可开市，执事留守一处再连三关即鼎盛。长老联保至多计一关，需有本门主理。地标与旧闻永久保留。</p><p>道友同地时可当面听闻，离开后留信 72 小时。错过可用异地传书补读，未结识时由驿卒代转。地图委托不改变原有战斗规则和次数。</p>'+manage()+'</details>':'');
 for(const el of orders.querySelectorAll('details[data-section]'))el.open=expanded.includes(el.dataset.section);
 orders.scrollTop=reset?0:sc;
}
orders.addEventListener('change',e=>{
 const field=e.target.dataset.field;
 if(!['swap','borrow','guard'].includes(field))return;
 dispatchView[field]=Number(e.target.value);
 renderOrder(false);
 orders.querySelector('[data-field="'+field+'"]')?.focus({preventScroll:true});
});
function defaultRoute(k){
 return k===6?3:2;
}
function showOrder(k,stage='order'){
 if($('ways').open)$('ways').close();
 const s=read(),row=s.caravan?.active?.gate===k?s.caravan.active:!C.available(s)&&ordered(s,k);
 const own=C.sides[k].indexOf(s.sect);
 const r=row?row.route:k===suggest()?outlook.orders.route:own>=0?own:defaultRoute(k);
 dispatchView={gate:k,route:D.tales[k].ways[r]?r:defaultRoute(k),stage,week:C.week(s)};
 renderOrder();if(!orderBox.open)orderBox.showModal();
}
function openOrder(k){
 run('way',gateId(k));showOrder(k);
}
function onOrder(a,v){
 const x=dispatchView;
 switch(a){
 case 'dispatch':openOrder(+v);return;
 case 'bulletin':showOrder(suggest(),'news');return;
 case 'quitOrder':orderBox.close();return;
 case 'oldNews':x.stage=x.stage==='old'?'order':'old';break;
 case 'pickGate':
   if(!x.sim){run('focus',gateId(+v));showOrder(+v);return}
   x.gate=+v;x.route=defaultRoute(+v);x.swap=x.borrow=x.guard=-1;break;
 case 'option':x.route=+v;x.swap=x.borrow=x.guard=-1;renderOrder(false);return;
 case 'revise':x.stage='order';break;
 case 'review':x.stage='confirm';x.week=C.week(read());break;
 case 'introOrder':
 case 'tryOrder':
 case 'simulate':{
   const state=x.sim?C.simulate(x.state,x.gate,x.route,orderOptions()):C.arrived(read());
   const next=a==='simulate'?routeOf(C.recent(state))[3]:x.gate;
   dispatchView={...x,original:x.original||x,sim:true,state,gate:next,intro:a==='introOrder'};
   if(a==='simulate'){
     const nextHome=C.sides[next].indexOf(state.sect);
     Object.assign(dispatchView,{route:nextHome<0?defaultRoute(next):nextHome,borrow:-1,swap:-1,guard:-1});
   }
   break;
 }
 case 'endSim':dispatchView=x.original;break;
 default:return;
 }
 renderOrder();
}
function confirmed(ok){
 const v=dispatchView;
 if(!v||!orderBox.open)return;
 if(ok){v.stage='order';draw();renderOrder()}
 else {showOrder(suggest());orders.insertAdjacentHTML('afterbegin','<p>委托状态已变，请重新查看。</p>')}
}

const NS='http://www.w3.org/2000/svg';
const paths=new Map(),badgeNodes=new Map(),lastPositions=new Map();
let enabled=true,tracking=-1,following=false,liveTimer=0,states=[],marks=[],signature='',placeSignature='',rowKey='',lastSecond=-1;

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
function journeyText(st){
 if(!st.going)return st.action;
 const water=['sea','river'].includes(roadFor(st).type);
 return (water?'乘舟前往':'正在前往')+N(st.to)+'，准备'+st.next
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
const boxes=shown(0).map(q=>{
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
 $('folk').innerHTML=defs+'<g id="trackedPath"/><g id="threads"/><g id="tokens"/>';
 for(let i=0;i<friends.length;i++){
  const lead=document.createElementNS(NS,'g'),face=document.createElementNS(NS,'g');
  lead.innerHTML='<path stroke="#fff0c8" stroke-width="5.4"/><path stroke="#673528" stroke-width="2.5"/><circle r="5" fill="#9a422c" stroke="#fff9ca" stroke-width="2"/>';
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
 if(follow&&following&&zoom>1&&!$('finder').open&&!drag){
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
function agenda(st){
 const person=st.p,places=person.itinerary;
 const seq=Array.from({length:4},(_,j)=>places[(st.i+j)%places.length]);
 const title=st.going?'途中':'停留';
 return '<div class="line"><div><div class="sub">'+person.sect+'　·　'+person.title+'</div><h2>'+person.name+'</h2></div><div class="agendaHead">'+img(st.id)+'</div></div>'+
  '<div class="meta">心愿　'+person.goal+'</div>'+blurb('传记《'+person.book+'》')+
  row('行程','<small>'+title+' · 每 12 小时一站</small>')+
  seq.map((o,i)=>'<button data-do="focus" data-v="'+o.place+'" class="step"><span>'+(i===0?(st.going?'已离开':'此刻'):i===1?(st.going?'前往':'下一站'):'随后')+'</span><span><b>'+N(o.place)+'</b><small>'+o.action+'</small></span><i>›</i></button>').join('')+
  '<button data-live="list" class="wide">寻找其他道友</button>';
}
function displayTracker(force=false){
 const st=states[tracking];
 $('tracker').hidden=!st||tab!==0||!enabled;
 if(!st||tab!==0||!enabled)return;
 const peers=st.going?[]:residentIds(st.here).filter(k=>k!==tracking);
 const key=[st.id,st.i,st.going,peers.join(',')].join(':');
 if(key!==rowKey||force){
  rowKey=key;
  $('info').innerHTML=agenda(st);
  $('info').classList.add('agenda');
  syncPerson();
  $('portrait').src=icons[st.id];$('fname').textContent=st.p.name;
  $('intro').textContent=st.p.sect+' · '+st.p.title;
  $('where').textContent=direction(st);
  $('activity').textContent=journeyText(st);
  $('dest').textContent=st.going?'目的地 · '+N(st.to):'下一站 · '+N(st.to);
  $('onward').textContent='';
  $('near').innerHTML=peers.length?'同在此处　'+visitorButtons(peers):'';
  $('near').hidden=!peers.length;
  $('visitSite').textContent='查看'+N(st.going?st.to:st.here);
 }
 $('remaining').textContent=formatLeft(st.remain)+' 后'+(st.going?'抵达':'出发');
 $('locate').textContent=following?'跟随中':'定位跟随';
 $('locate').setAttribute('aria-pressed',String(following));
}
function showVisitors(force=false){
 const ids=residentIds(selected),key=selected+'_'+ids.join('-');
 const box=$('locals');
 if(!box)return;
 box.hidden=tab!==0||!enabled;
 if(key===placeSignature&&!force)return;
 placeSignature=key;
 box.innerHTML='<span>此处仙缘</span>'+(ids.length?visitorButtons(ids):'<small>暂无停留</small>');
}
function tick(force=false){
 const ms=Date.now(),visible=enabled&&tab===0;
 $('folk').style.display=visible?'block':'none';
 $('traveltools').hidden=tab!==0;
 $('tracker').hidden=!visible||tracking<0;
 if(!visible&&!$('finder').open){if($('locals'))$('locals').hidden=true;return}
 states=friends.map(p=>atTime(p,ms));
 const stamp=states.map(s=>2*s.i+Number(s.going)).join(',');
 const updated=stamp!==signature||force;signature=stamp;
 if(updated){
  $('liveCount').textContent=states.filter(s=>s.going).length+' 人在途';
  buildBadges();filterList();showVisitors(force)
 }
 if(visible)layoutBadges();
 const sec=Math.floor(ms/1000);
 if(sec!==lastSecond||updated){
   lastSecond=sec;displayTracker(force);if(!updated&&$('finder').open)filterList();
   $('clock').textContent=new Date(ms+28800000).toISOString().slice(11,19)
 }
}
function wake(force=true){
 clearTimeout(liveTimer);
 if(dead||document.hidden)return;
 tick(force);
 if((enabled&&tab===0)||$('finder').open)liveTimer=setTimeout(()=>wake(false),Math.max(100,1000-Date.now()%1000));
}
function aimPerson(){
 const m=marks.find(o=>o.id===tracking);
 if(!m)return;
 section=-1;move(m.pos.x,m.pos.y,Math.max(zoom,1050/view.clientWidth));
}
function unselectPerson(){tracking=-1;following=false;rowKey=''}
function onPeopleChange(a,v){
 if(a==='select'){
   if($('finder').open)$('finder').close();
   enabled=true;tracking=+v;following=true;
   $('directory').open=false;
   if(tab!==0){tab=0;selected=start}
   draw();aimPerson();
   container.scrollTop=0;
 }else if(a==='list'){
   $('term').value='';$('finder').showModal();wake();$('people').scrollTop=0;
 }else if(a==='quit'){$('finder').close()}
 else if(a==='off'){
   enabled=!enabled;
   if(!enabled)unselectPerson();
   draw()
 }else if(a==='dismiss'){unselectPerson();draw()}
 else if(a==='locate'){following=!following;if(following)aimPerson();displayTracker()}
 else if(a==='location'){
  const st=states[tracking];run('focus',st.going?st.to:st.here)
 }
 $('switchPeople').textContent=enabled?'隐藏头像':'显示头像';
 $('liveCount').hidden=!enabled;$('timewrap').hidden=!enabled
}
function pauseFollow(){if(following){following=false;displayTracker()}}
function linkUp(){
 initBadges();populateList();
 $('query').addEventListener('input',()=>{indexWays();$('paths').scrollTop=0});
 $('ways').addEventListener('click',e=>{if(e.target===$('ways'))$('ways').close()});
 $('term').addEventListener('input',filterList);
 $('finder').addEventListener('close',()=>wake());
 $('finder').addEventListener('click',e=>{if(e.target===$('finder'))$('finder').close()});
 listen(document,'visibilitychange',()=>wake());
 listen(window,'pageshow',()=>wake());
 listen(window,'pagehide',()=>clearTimeout(liveTimer));
 view.addEventListener('wheel',pauseFollow,{passive:true});
 view.addEventListener('touchmove',pauseFollow,{passive:true});
 view.addEventListener('pointermove',()=>{if(drag&&ignore)pauseFollow()});
 dom.addEventListener('click',e=>{
  const t=e.target.closest('[data-person],[data-live]');if(!t||ignore&&t.closest('#folk'))return;
  if(t.dataset.person!==undefined)onPeopleChange('select',t.dataset.person);else onPeopleChange(t.dataset.live)
 });
 $('folk').addEventListener('keydown',e=>{const t=e.target.closest('[data-person]');if(t&&[' ','Enter'].includes(e.key)){e.preventDefault();onPeopleChange('select',t.dataset.person)}});
}
function draw(){
 updateOutlook();orderRibbon();
 const q=S[selected];let ink=baseMap(tab);
 const flow=new Map();
 if(tab!==2&&tracking<0){
  const r=routeTo(q);for(const e of r.lines)flow.set(e,null);
  if(q.type==='zone')ink+=pathIn(q,true);else if(q.via){const v=S[q.via];ink+=path('M'+v.x+' '+v.y+' L'+q.x+' '+q.y,'#ba3c21',4,'stroke-dasharray="6 8"')}
 }else if(tab===2){
  const v=outlook.orders.view;
  for(const o of [...v.flags].reverse())for(const i of owners(o))
    for(const e of route(pi(i),gateId(o.gate)).lines)flow.set(e,S[pi(i)].color);
  v.markets.forEach((open,i)=>{
   if(open)for(const e of route(pi(i),C.hubs[i]).lines)flow.set(e,S[pi(i)].color);
  });
  if(post(v)>=0){
   const a=S[pi(v.home)],b=S[gateId(post(v))];
   ink+=path('M'+a.x+' '+a.y+' Q'+a.x+' '+b.y+' '+b.x+' '+b.y,a.color,5,'stroke-dasharray="10 8"');
  }
  const known=q.type==='gate'&&flagAt(v,+q.id.slice(1));
  const aims=q.type==='gate'?(known?owners(known):q.sides).map(a=>[pi(a),q.id]):q.type==='sect'?connections(q).map(g=>[q.id,g.id]):[];
  for(const [a,b] of aims)for(const e of route(a,b).lines)flow.set(e,S[a].color)
 }
 for(const [e,c] of flow)ink+=trail(e,true,c);
 let display=shown(tab).slice();
 if(tab===1)for(const step of routeTo(q).steps.slice(0,-1)){
   const p=S[step];if(!display.some(o=>Math.abs(o.x-p.x)<139&&Math.abs(o.y-p.y)<86))display.push(p);
 }
 $('art').innerHTML=ink+display.sort((l,r)=>Number(l===q)-Number(r===q)).map(pin).join('');
 $('legend').textContent=['点头像看行程并互动，箭头表示在途，数字角标表示同处人数。紫牌标注十境。','角标提示首通机会、妖兽来信、异象、双倍寻踪和隐首奖励。点秘境查看天候与地方志。','彩线通山门，双色旗示共管，印记示联保，铜哨示留守。虚线通外舵。点城镇查看开市条件。'][tab];
 if(tab===0&&!enabled)$('legend').textContent='紫牌标注十境，数字为解锁顺序。点选地点可查看路线。';
 $('tabs').innerHTML=nav.map((s,i)=>btn(s,'tab',i,'','aria-pressed="'+(tab===i)+'"')).join('');
 $('spot').hidden=tracking>=0;
 if(tracking<0){
  $('info').classList.remove('agenda');
  $('info').innerHTML=describe(q);
  $('spot').innerHTML='<div class="line"><b>'+q.name+'</b>'+btn('地点详情 ›','detail')+'</div>'+direct(q,true);
 }
 $('jump').hidden=tab!==0; $('jump').innerHTML=tab===0?zones.map(o=>btn('<i>'+String(o.num).padStart(2,'0')+'</i>'+o.name,'focus',o.id,'','aria-pressed="'+(o===q&&tracking<0)+'"')).join(''):'';
 $('directory').querySelector('summary').textContent='地名索引　·　'+shown(tab).length+' 处';
 const sets=tab===0?[['十处秘境',['zone']],['城镇与港口',['city','town','hamlet','port']],['山门',['sect']],['桥驿与隘口',['gate']],['山野与远海',['wall','ruin','peak','isle','eye']]]:tab===1?[['十境',['zone']],['组队战场',['wall']],['沿途城镇',['city','town','hamlet','port']]]:[['山门',['sect']],['驻守地点',['gate']],['盟地',['peak']],['沿途',['city','town','hamlet','port']]];
 $('list').innerHTML=sets.map(([name,k])=>row(name)+tokens(shown(tab).filter(s=>k.includes(s.type)).map(s=>s.id))).join('');
 renderBar();wake()
}
function describe(q){
 const isGate=q.type==='gate',f=q.type==='sect',z=q.type==='zone',title=types[q.type]+'　·　'+q.site;
 let s='<div class="line"><div><div class="sub">'+title+'</div><h2>'+q.name+'</h2></div><b class="mark">'+(q.element||types[q.type].slice(-1))+'</b></div>';
 s+='<div class="locationLinks">'+direct(q,false)+'</div><p>'+q.txt+'</p><div class="meta">'+q.act+'</div>';
 if(tab===0)s+='<div id="locals"></div>';
 if(f){
  const ids=friends.filter(p=>p.sect===q.name).map(p=>p.id);
  s+=row('探访门人')+'<div class="disciples">'+visitorButtons(ids)+'</div>'+row('关联要道')+tokens(connections(q).map(g=>g.id));
 }
 if(isGate)s+=row('相邻宗门')+tokens(q.sides.map(pi));
 if(tab===2)return s;
 if(z){
  s+=blurb('由'+N(q.via)+'经'+q.site+'入境'+(q.meet?.length?'　·　初遇'+q.meet.join('、'):''));
  if(q.meet?.length)s+='<div class="disciples">'+visitorButtons(friends.filter(p=>q.meet.includes(p.name)).map(p=>p.id))+'</div>';
 }
 const r=routeTo(q);
 if(q.id===start){
  s+=row('从这里出发','<small>一键看走法</small>')+tokens(E.filter(e=>[e.a,e.b].includes(start)).map(e=>e.a===start?e.b:e.a),'visit');
  if(tab===0)s+=row('远行推荐')+tokens(['s0','s3','h','a','wall'].filter(id=>id!==start),'visit')
 }else{
  s+=row('由'+N(start)+'出发',start!=='v'?btn('回栖云村','home','','soft'):'')+pretty(r.steps);
  if(!z)s+=btn('以'+q.name+'为起点','start',q.id,'wide hot');
 }
 if(tab===0&&q.type==='zone'){s+=row('附近地点')+tokens([q.via])+row('历练顺序')+tokens(zones.filter(t=>Math.abs(q.num-t.num)===1).map(t=>t.id))}
 else if(tab===1){
  s+=row('十境行迹')+tokens(all.filter(a=>a.type==='zone').map(a=>a.id))+row('组队战场')+tokens(['wall']);
 }else if(isGate||f){s+=btn(isGate?'查看关联宗门':'查看势力范围','politics',q.id,'wide')}
 if(tab===0&&all.some(t=>t.via===q.id)){
  s+=row('附近秘境与战场')+tokens(all.filter(t=>t.via===q.id).map(t=>t.id),'focus')
 }
 return s
}
function renderBar(){
 $('views').innerHTML=buttons.map((t,i)=>btn(t,'area',i,'','aria-pressed="'+(i===section)+'"')).join('');
 $('scale').textContent=Math.round(100*zoom)+'%';
}
function move(x,y,z=zoom){
 zoom=Math.max(1,Math.min(5,z));
 const w=view.clientWidth*zoom,h=w*2/3;
 canvas.style.width=w+'px';canvas.style.top=Math.max(0,(view.clientHeight-h)/2)+'px';
 view.scrollTo({left:x*w/1536-view.clientWidth/2,top:y*h/1024-view.clientHeight/2,behavior:'instant'});
 renderBar()
}
function setArea(i){section=i;const [x,y]=anchors[i];move(x,y,i===0?1:Math.max(1.68,980/view.clientWidth))}
function focusSite(){
 const q=S[selected];
 if(zoom===1&&narrow&&q.id==='v'&&tab===0){section=-1;move(500,653,Math.min(2.2,842/view.clientWidth))}else if(zoom>1||narrow){section=-1;move(q.x,q.y,Math.max(zoom,925/view.clientWidth))}
}
function run(a,v){
 if(a==='notice'){
  const s=read(),last=C.recent(s);
  return openOrder(!C.available(s)&&!s.caravan?.active&&last?last.gate:suggest());
 }
 if(a==='dispatch'||a==='bulletin'||orderBox.open&&a!=='way'&&a!=='focus')return onOrder(a,v);
 if(a==='ask'){
  updateOutlook();$('query').value='';indexWays();
  $('ways').showModal();$('paths').scrollTop=0;
  return;
 }
 if(a==='cancelWays')return $('ways').close();
 if(a==='way'){
  if($('ways').open)$('ways').close();
  if(orderBox.open)orderBox.close();
  tab=S[v].type==='zone'?1:['sect','gate'].includes(S[v].type)?2:0;
  a='focus';section=-1;
  zoom=Math.max(1,980/view.clientWidth);
 }
 if(a==='detail'){
  $('info').scrollIntoView({block:'start'});
  return;
 }
 if(a==='area'){pauseFollow();setArea(+v);return}
 if(a==='zoom'){const mid=[(view.scrollLeft+view.clientWidth/2)/canvas.offsetWidth*1536,canvas.offsetHeight<view.clientHeight?512:(view.scrollTop+view.clientHeight/2)/canvas.offsetHeight*1024];section=-1;move(...mid,zoom*(+v>0?1.45:1/1.45));if(zoom===1){section=0;renderBar()}return}
 unselectPerson();
 if(a==='tab'){if(narrow)zoom=1;tab=+v;if(tab===2||S[selected].type!=='zone')selected=[start,'z0',pi(Math.max(0,read().sect))][tab]}
 if(a==='pin'||a==='focus'||a==='track'||a==='politics'||a==='visit'){
  if(a==='visit')tab=0;
  if(a==='track')tab=1;
  if(a==='politics')tab=2;
  selected=v
 }
 if(a==='start'){start=v;selected=v;tab=0}
 if(a==='home'){start='v'}
 $('directory').open=false;draw();if(a!=='pin')focusSite();if(a==='pin'&&narrow&&S[selected].type==='zone'&&zoom===1)focusSite();if(a==='pin'&&zoom>1){const r=$('art').querySelector('[data-pin="'+selected+'"]').getBoundingClientRect(),v0=view.getBoundingClientRect();if(r.x<v0.x||r.y<v0.y||r.right>v0.right||r.bottom>v0.bottom)focusSite()}
 if(a!=='pin')container.scrollTop=0
}
let drag=null,ignore=false;
view.addEventListener('pointerdown',e=>{ignore=false;if(e.pointerType==='mouse')drag=[e.clientX,e.clientY,view.scrollLeft,view.scrollTop]});
listen(window,'pointermove',e=>{if(!drag)return;const [x,y,l,t]=drag;if(Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>5){ignore=true;view.scrollTo(l-e.clientX+x,t-e.clientY+y)}});
listen(window,'pointerup',()=>drag=null);
dom.addEventListener('click',e=>{const t=e.target.closest('[data-do],[data-pin]');if(!t)return;if(ignore&&t.hasAttribute('data-pin'))return;run(t.dataset.do||'pin',t.dataset.v||t.dataset.pin)});
dom.addEventListener('keydown',e=>{const t=e.target.closest('[data-pin]');if(t&&[' ','Enter'].includes(e.key)){e.preventDefault();run('pin',t.dataset.pin);$('art').querySelector('[data-pin="'+selected+'"]').focus({preventScroll:true})}});

listen(window,'pointercancel',()=>drag=null);
let oldWidth=0;
function size(){
 if(dead||!view.clientWidth||(oldWidth===view.clientWidth&&narrow===(innerWidth<=900)))return;
 oldWidth=view.clientWidth;
 narrow=innerWidth<=900;
 if(narrow)$('spot').before($('tracker'));
 else $('side').prepend($('tracker'));
 if(tracking>=0&&following)aimPerson();
 else if(narrow){section=-1;zoom=1;focusSite()}
 else setArea(0)
}
style.onload=()=>{
 if(dead)return;
 main.hidden=false;
 ready=true;
 if(restore){
  ({selected,start,tab,enabled}=restore);
 }
 linkUp();draw();size();
 if(restore){
  const r=restore;
  if(r.tracking>=0)onPeopleChange('select',r.tracking);
  following=r.following;section=r.section;
  if(!following)move(r.x,r.y,r.zoom);
  else {zoom=r.zoom;aimPerson()}
  displayTracker();
  if(Number.isInteger(r.order))showOrder(r.order);
 }else if(focus===-2)run('notice');
 else if(focus<=-10&&focus>=-16)openOrder(-10-focus);
 else if(focus>=0&&friends[focus])onPeopleChange('select',focus);
 listen(window,'resize',size);
};
style.onerror=()=>{
 if(dead)return;
 const retry=document.createElement('button');
 retry.dataset.a='atlasRetry';
 retry.textContent='山河图加载失败，点击重试';
 dom.replaceChildren(retry);
};
dom.prepend(style);
return {sync,snapshot,confirmed,orderOptions,finding:()=>orderBox.open||$('finder')?.open||$('ways')?.open,destroy(){
 dead=true;
 if(orderBox.open)orderBox.close();
 clearTimeout(liveTimer);
 if($('ways')?.open)$('ways').close();
 if($('finder')?.open)$('finder').close();
 for(const remove of dispose)remove();
}};
}
root.YunWorldMap={mount};
})(window);
