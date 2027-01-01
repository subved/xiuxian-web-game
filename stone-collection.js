/* 石中山河。游戏、存档恢复和离线结算共用下方记录规则。 */
(function(root){
'use strict';
const uint=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const seen=c=>Array.isArray(c?.views)?c.views.filter(Boolean).length:0;
const tally=n=>n.toString(2).split('1').length-1;
const crafts=[
  ['原石装裱',30000,'留住开窗前的石皮与纹路，装入金丝木框'],
  ['灵玉雕琢',50000,'取异象的颜色，雕成一枝玉莲'],
  ['异象留影',100000,'重看每幅异象历来最高回报的一次开石'],
  ['洞府奇石',200000,'陈列悬浮的晶簇，四周流光环绕'],
  ['山河玉璧',500000,'将异象刻入整幅山水，陈列于洞府云海']
];
const titles=[
  ['初识璞玉','第一次完成鉴石',c=>c.inspected],
  ['慧眼识珠','鉴定后辨明并买下厚底或星胎 10 次',c=>c.known===10],
  ['听声辨玉','通过叩石推断出另一块原石的结构',c=>c.inferred],
  ['洞若观火','用一次鉴定推断出整桌结构',c=>c.solved],
  ['寻脉宗师','完成全部六种矿脉布局',c=>c.layouts===63],
  ['观尽山河','收集九幅石中异象',c=>seen(c)===9]
].map(([name,goal,has])=>[name,goal,s=>!!s.paths?.quarry?.collection&&!!has(s.paths.quarry.collection)]);
const blank=()=>({inspected:false,solved:false,inferred:false,known:0,layouts:0,
  views:Array(9).fill(null),owned:0,display:-1,picture:-1});
// A new ledger may share its previous collection during a checkpoint. Replace
// the changed branch instead of modifying the object used by the rollback.
function onInspect(h,t){
  const c=h.collection||blank();
  h.collection={...c,inspected:true,solved:c.solved||!!t.solved,inferred:c.inferred||t.tool===0&&!!t.inferred};
}
function onFinish(h,p,r){
  const c=h.collection||blank(),i=p.kind*3+p.row,views=c.views.slice();
  if(!views[i]||r>views[i].rate)views[i]={mode:p.mode,rate:r,skin:p.skin??0,slot:p.slot??0,role:p.role??1,legacy:p.v!==2};
  const known=p.checked>=0&&p.known&&(p.role===0||p.role===2);
  h.collection={...c,views,layouts:c.layouts|(uint(p.layout,5)?1<<p.layout:0),
    known:Math.min(10,c.known+(known?1:0))};
}
function valid(h,rate){
  const c=h.collection;
  if(c===undefined)return true;
  const count=h.count-(h.pending?1:0);
  if(!c||!uint(c.known,Math.min(10,count))||!uint(c.layouts,63)||tally(c.layouts)>count||
    ![c.inspected,c.inferred,c.solved].every(v=>typeof v==='boolean')||
    (!c.inspected&&(c.known||c.solved||c.inferred))||
    !Array.isArray(c.views)||c.views.length!==9||seen(c)>count||
    !uint(c.owned,31)||(c.owned&&!seen(c)))return false;
  if(c.display===-1?c.picture!==-1:!uint(c.display,4)||c.display===2||!(c.owned&(1<<c.display))||
    !uint(c.picture,8)||!c.views[c.picture])return false;
  return c.views.every((v,i)=>{
    if(v===null)return true;
    if(!v||!uint(v.mode,2)||!uint(v.rate,3000)||v.rate>h.best||!uint(v.skin,63)||
      !uint(v.slot,3)||!uint(v.role,2)||typeof v.legacy!=='boolean')return false;
    const p={kind:Math.floor(i/3),row:i%3};
    if(!v.legacy){p.v=2;p.refund=false}
    // A keepsake only remembers the outcome shown to the player. Never retain
    // an unsold core's hidden result after a sale.
    return [false,true].some(hit=>rate({...p,hit},v.mode)===v.rate)||
      (!v.legacy&&v.mode===2&&p.kind===2&&p.row<2&&v.rate===100);
  });
}
function arrange(s,craft,picture,buy,save){
  const h=s.paths?.quarry,c=h?.collection;
  if(!uint(craft,4)||!uint(picture,8)||!c?.views[picture])return '请先收录这幅异象';
  const owned=!!(c.owned&(1<<craft)),cost=buy?crafts[craft][1]:0;
  if(buy&&owned)return '此项已永久解锁';
  if(!buy&&(!owned||craft===2))return '尚不能陈列此物';
  if(s.stones<cost)return '灵石不足';
  const off=c.display===craft&&c.picture===picture;
  const next={...c,owned:c.owned|(1<<craft)};
  if(craft!==2){next.display=off?-1:craft;next.picture=off?-1:picture}
  const balance=s.stones;
  s.stones-=cost;h.collection=next;
  let ok=false;
  try{ok=!save||save()}finally{if(!ok){s.stones=balance;h.collection=c}}
  return ok?'':'保存失败，未扣费或更换陈列';
}
// Voices follow the roster IDs. Only the public puzzle and the final, displayed
// payout may change a line. There is no RNG or access to an uncut core here.
const voices=[
  ['先把能排除的划掉。','刀光过后，看清报价再动手。','好一抹清辉。','碎屑还锋利，当心手。'],
  ['我替你记下这局的规矩。','拿得住剑，也要放得下剑。','当以此景入诗。','收刀吧，留个清静。'],
  ['慢些看，像辨两味相似的草药。','先算好要留给丹炉的本钱。','真像药园里刚落的朝露。','来喝盏清茶。'],
  ['别急，细看纹路里的转折。','这刀就像开炉，成色还未定。','丹炉里的余火也映成了这个颜色！','没伤到手就好。'],
  ['给每块石头留个记号。','要收手，现在正好。','漂亮，值得把这一幕画下来。','一阵尘而已，走吧。'],
  ['矿脉相连，认准一块，旁的也好辨。','报了多少？咱们算清楚。','记得把好玉放稳。','石头沉，小心脚。'],
  ['我把灯移开些，免得晃眼。','先听心里那句话。','比清池映月还好看。','月色还在，出去走走。'],
  ['一处变化，常有另一处和它呼应。','再往下还能不能收回本金？','仿佛春潮破岸。','尘落水清，且听风。'],
  ['最亮的纹路也未必藏星。','再动刀之前，看一次最坏的结果。','这颜色，和我的赤焰倒很配。','火灭了，别去碰余烬。'],
  ['我习惯先找例外。','价牌写得清楚，再核一遍。','把这个瞬间记下吧。','合上账本，走。'],
  ['狐灯可照不透石心，还是得看线索。','这抹光，倒像渡口第一盏灯。','狐灯也照不出这样的颜色！','把石粉抖掉，去听书吧。'],
  ['把浮光放在一边。','一念之间，取舍在你。','此刻澄澈，可以入画。','石屑随风，不必挂怀。'],
  ['掌柜的规矩，得听仔细。','价签在这儿，石心谁也没见过。','好玉！账本上得给它单留一行。','账我替你记下了，好生收着。'],
  ['隔着石皮，能看清的也有用。','闲梦可长，刀落不回。','像梦里那场流星雨。','云开了，去看山吧。'],
  ['把每条线索分开看。','要取芯，先把报价看明白。','清光胜雪。','拂去石粉就好。'],
  ['棋盘上，一子也能照见全局。','选好退路，再想落子。','这一手，该记在谱上。','棋到此处，且收局。'],
  ['河滩上也常见这样好看的石头。','行舟到岔口，回头也是一条路。','好亮！隔着半条江都看得见。','船走过险滩，总要靠岸歇一歇。'],
  ['可知之事，先一一列出来。','石有定数，取舍由你。','天光竟藏在方寸间。','尘归尘，莫追旧数。'],
  ['水底的珠光，也常被鳞片遮住。','你见的是石皮下的第一层。','这道光，倒有几分龙宫气象。','回去吧，江上风正好。'],
  ['我倒想先看看不显眼的那块。','咱们先留够修剑的钱。','嘿！我的剑上都映出光来了。','山下的热面还等着呢。'],
  ['我陪你一块儿辨。','我在这儿陪你，慢慢选。','这道光映在你眼里，真好看。','袖口沾了灰，我给你拂去。']
];
function guest({G,person,s,p,last,r,table}){
  const D=root.YunAtlasData,people=s.bonds?.people;
  if(!people)return '';
  const met=id=>people[id]&&!people[id].arrival;
  const here=D?.travel.characters.filter(ch=>{
    if(!met(ch.id))return false;
    const loc=D.atTime(ch,s.clock);return loc.here==='m'&&!loc.going;
  }).sort((a,b)=>people[b.id].points-people[a.id].points||a.id-b.id)[0];
  const id=here?.id??[G.Atlas?.follow?.(s),G.Bonds.activePartner(s)?.id].find(met);
  if(!voices[id])return '';
  const portrait=person?.(id)?.portrait,spouse=G.Bonds.activePartner(s,id);
  const n=G.Bonds.roster[id].name;
  let phase=last?r>100?2:r<100?3:1:p?1:0;
  let word=voices[id][phase];
  if(!phase&&table){
    const advice=[
      '先找两条线索都指向的石头。','先决定想找厚底还是星胎，再挑一边鉴定。',
      '两头的石头各只有一个邻居。','素皮也要按矿脉的规矩看。',
      '先看哪两块出自同一块母岩。','看不清的地方，可以从旁边的石头倒推。'
    ];
    word+=table.checked>=0?(table.solved?'整桌脉相都清楚了，石心还得开窗才知道。':'看看余下几块，还有哪种可能。'):advice[table.layout];
  }else if(last&&r===100)word='本金收回来了，逛逛别处吧。';
  else if(spouse&&p&&!last)word='咱们还要修整洞府，记得留些灵石。';
  return '<div class="stoneGuest">'+(portrait?'<img alt="" src="'+portrait+'">':'')+'<div><b>'+n+(spouse?' · 道侣':'')+(here?'':' · 传音')+'</b>　'+word+'</div></div>';
}
// Each window has its own hand-composed sky, mountain silhouette and foreground.
// No assets, external IDs or untrusted strings are loaded from a save.
const visions=[
  ['蕉雨','一叶新绿，雨过竹林。','#294e56','#80be97','#e0f9b9',82,40],
  ['月渡','扁舟载月，缓缓过江。','#143a55','#5fabb2','#d8ffff',143,31],
  ['千峰叠翠','翡翠深处，孤峰生云。','#164443','#47a283','#faf6bd',118,36],
  ['落照','斜阳西下，山石尽染。','#713339','#e37b56','#ffe0a8',56,42],
  ['明灯','水映灯火，遥见归帆。','#3d5250','#99b875','#fff1c9',105,34],
  ['紫气东来','紫霞出岫，照彻重山。','#4c2a64','#d37c90','#ffe7a5',153,41],
  ['夜雪','群山沉静，一天飞雪。','#283348','#758394','#d9e6fc',135,24],
  ['星河入海','群星落水，明灭随波。','#151836','#5859a5','#cddfff',70,27],
  ['天地初开','天门一线，云海分明。','#33204c','#9762ca','#ffec9a',100,40]
];
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function landscape(i,key){
  const [,,night,dusk,light,x,y]=visions[i],g='jx'+key;
  const path=(d,fill,alpha=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+alpha+'"/>';
  const sparkle=times(i===6?63:18,n=>'<circle cx="'+((37*n+i*9)%195+2)+'" cy="'+((n*17+n*n*3+i)%65)+'" r="'+(.44+n%4*.23)+'" fill="'+light+'" opacity=".8"/>');
  const hills=times(3,z=>{
    let d='M0 105';
    for(let j=0;j<=40;j++){
      const t=j*.16+z*2+i*.64;
      const h=60+z*11-Math.abs(Math.sin(t)*Math.cos(t*1.7)+.32*Math.sin(4*t))*(i===2?35:23)+3*Math.sin(t*14);
      d+='L'+j*5+' '+Math.round(h);
    }
    return path(d+'V105Z',night,.45+z*.23);
  });
  const sky=[
    '<path d="M13 0Q46 7 69 48M40 14L62 11" fill="none" stroke="#183846" stroke-width="2"/>'+path('M18 3Q48 4 60 29Q37 17 18 3M36 14Q25 33 32 47Q44 25 36 14M52 12Q77 2 89 13Q68 18 52 12M48 23Q36 40 48 60Q53 44 48 23','#184347'),
    path('M55 84Q74 89 94 84L85 91H63ZM75 82V56Q57 67 61 78Z','#122b3f'),
    path('M0 61Q34 55 74 62T145 65L88 70H12Z',light,.35),
    path('M105 20L115 23L125 18L115 26ZM135 13L142 16L149 13L142 19Z',night),
    times(7,j=>'<rect x="'+(10+26*j)+'" y="'+(72+(j%3)*4)+'" rx="1" width="4" height="6" fill="#ffe3a2"/>'),
    path('M0 12Q84 46 190 32Q131 55 0 26Z',light,.23),
    '',
    '<path d="M-10 53Q120 15 217 6M0 60Q116 18 200 12" fill="none" stroke="'+light+'" stroke-opacity=".24" stroke-width="3"/>',
    path('M94 0H106L100 92Z',light,.82)+'<circle cx="100" cy="40" r="29" fill="none" stroke="'+light+'"/>'
  ][i];
  return '<svg viewBox="0 0 200 106" aria-hidden="true"><defs><linearGradient id="'+g+'" x2="0" y2="1"><stop stop-color="'+night+'"/><stop offset=".62" stop-color="'+dusk+'"/><stop offset="1" stop-color="'+night+'"/></linearGradient></defs>'+
    '<rect width="200" height="106" fill="url(#'+g+')"/><circle cx="'+x+'" cy="'+y+'" r="'+(i===3?20:13)+'" fill="'+light+'"/>'+
    hills+'<rect y="78" width="200" height="28" fill="'+dusk+'" opacity=".35"/>'+
    times(9,j=>'<path d="M'+(x-(10+j%4*4))+' '+(80+j*2.5)+'h'+(16+(j*19)%27)+'" stroke="'+light+'" opacity=".47"/>')+
    sky+'<g class="jxStars">'+sparkle+'</g></svg>';
}
function decor(c,craft,picture,key){
  const [,,shade,dusk,light]=visions[picture],gem=c.views[picture],s=gem.skin;
  const hue='style="--stoneShadow:'+shade+';--stoneBody:'+dusk+';--stoneGlow:'+light+'"';
  if(craft===4)return '<div class="jxScroll" '+hue+'>'+landscape(picture,key)+'</div>';
  const rock='<path d="M27 69 17 48 33 22 60 14 85 33 79 65 61 79Z" fill="'+shade+'" stroke="#d8c787"/><path d="M17 48 33 22 60 14 52 35 48 57Z" fill="'+dusk+'"/><path d="M48 57 52 35 60 14 85 33 79 65Z" fill="'+light+'" opacity=".48"/>'+
    (s&1?'<g fill="#d5f7a1"><circle cx="33" cy="41" r="5"/><circle cx="40" cy="34" r="4"/><circle cx="42" cy="42" r="3"/></g>':'')+
    (s&2?'<path d="M31 70L44 48 66 44 72 23" stroke="#ffd895" stroke-width="3" fill="none"/>':'')+
    times(3,j=>s&[4,8,32][j]?'<path d="M'+(31+j*9)+' 28l9 15-5 6 16 18" stroke="'+shade+'" stroke-opacity=".74" fill="none"/>':'')+
    (s&16?'<circle cx="57" cy="45" r="14" fill="'+light+'" opacity=".32"/>':'');
  const lotus=times(7,j=>'<path transform="rotate('+(j*25-75)+' 50 72)" d="M50 72Q24 49 50 11Q76 49 50 72" stroke="'+light+'" stroke-width="1.3" fill="'+dusk+'" fill-opacity=".66"/>');
  const crystals=times(3,j=>'<g transform="rotate('+(j*35-35)+' 50 74)"><path d="M50 79 38 57 40 29 50 '+(j===1?2:16)+' 60 29 62 57Z" fill="'+dusk+'" stroke="'+light+'"/><path d="M50 79 50 33 40 29 50 '+(j===1?2:16)+' 60 29 50 33 60 29 62 57Z" fill="'+light+'" opacity=".7"/></g>');
  return '<div class="jxPiece jxPiece'+craft+'" '+hue+'><svg viewBox="0 0 100 100" aria-hidden="true"><ellipse fill="#1c3638" cx="50" cy="89" rx="39" ry="7"/><ellipse fill="#594339" stroke="#edcb86" stroke-width="2" cx="50" cy="84" rx="37" ry="7"/><g class="jxFloat">'+(craft===0?rock:craft===1?lotus:crystals)+'</g></svg></div>';
}
function home(s){
  const c=s.paths?.quarry?.collection;
  let box=document.getElementById('stoneHall');
  if(!c||c.display<0){box?.remove();return}
  if(!box){
    box=document.createElement('div');box.id='stoneHall';box.setAttribute('aria-hidden','true');
    document.getElementById('home').appendChild(box);
  }
  const k=c.display+'-'+c.picture+'-'+c.views[c.picture].skin;
  if(box.dataset.exhibit===k)return;
  box.dataset.exhibit=k;box.dataset.craft=c.display;
  box.innerHTML=decor(c,c.display,c.picture,'home');
}
// The UI remains dormant until a player opens the album. Replays use only
// stored, public outcomes and cannot reach purchase or settlement actions.
function create({read,G,btn,n,popup,save,notify,fxPrefs,visual}){
  const Q=G.X.quarry;
  const button=(k,text,i=0,cl='btn smallbtn',disabled=false)=>btn('jade-'+k,text,cl,i,disabled);
  const grade=i=>Q.types[Math.floor(i/3)].grades[i%3].title;
  const host=()=>document.getElementById('popup');
  let owner,picture=-1,order,raf;
  function stop(){
    if(raf!=null)cancelAnimationFrame(raf);
    raf=null;order=null;
  }
  function show(){
    const s=read(),c=s.paths.quarry?.collection||blank(),cnt=seen(c);
    const grid=visions.map(([name],i)=>{
      const active=!!c.views[i];
      return '<button class="jxFrame" data-a="jade-Focus" data-id="'+i+'" aria-pressed="'+(picture===i)+'" '+(active?'':'disabled')+'>'+
        (active?landscape(i,'grid'+i):'<i aria-hidden="true">未见</i>')+'<b>'+(active?name:grade(i))+'</b></button>';
    }).join('');
    const v=c.views[picture],totalFees=crafts.reduce((a,cost,i)=>a+((c.owned>>i&1)?cost[1]:0),0);
    const actions=v?crafts.map(([name,cost,text],i)=>{
      const own=c.owned&(1<<i),placed=c.picture===picture&&c.display===i;
      return '<div class="jxRow"><div><b>'+name+'</b><small>'+text+'</small></div>'+
        button(own?(i===2?'Play':'Show'):'Ask',own?(i===2?'回放':placed?'收起':'陈列'):cost/10000+' 万灵石',i,'btn smallbtn'+(own&&!placed?' primary':''))+'</div>';
    }).join(''):'';
    const award=button('Titles','鉴石称号 '+titles.filter(t=>t[2](s)).length+'/6 ›',0,'link');
    popup('珍石雅藏','<div class="jxIntro"><b>石中山河　'+cnt+' / 9</b>'+award+'</div>'+
      '<div class="jxGrid">'+grid+'</div>'+
      (v?'<div class="jxCaption"><b>'+visions[picture][0]+' · '+grade(picture)+'</b><small>'+visions[picture][1]+'</small></div>'+
        '<div class="jxIntro"><b>工匠坊</b><small>持有 '+n(s.stones)+' 灵石</small></div>'+
        '<small class="jxNote">每项只付费一次，九幅通用。洞府可摆放一件，随时更换。仅供赏玩。</small>'+actions+
        '<p class="jxNote">工费合计 '+n(totalFees)+' 灵石'+(c.display>=0?'　陈列中 · '+visions[c.picture][0]+' · '+crafts[c.display][0]:'')+'</p>':
        '<p class="jxCaption">每种原石有三种开窗异象。第一次结算后自动收录，出售或切空也会留图。</p>'),
      'jadeAlbum');
  }
  function awards(){
    const s=read(),c=s.paths.quarry?.collection||blank();
    const rows=titles.map(([name,goal,has],i)=>{
      const progress=['',c.known+'/10','','',tally(c.layouts)+'/6',seen(c)+'/9'][i];
      const idx=G.X.names.findIndex(t=>t[0]===name),worn=s.collection?.title===idx;
      return '<div class="jxRow"><div><b>'+name+'</b><small>'+goal+(progress?' · '+progress:'')+'</small></div>'+
        button('Title',worn?'摘下':has(s)?'佩戴':'未获',i,'btn smallbtn'+(has(s)?' primary':''),!has(s))+'</div>';
    }).join('');
    const missing=Q.layouts.filter((_,i)=>!(c.layouts&(1<<i)));
    popup('鉴石称号',rows+'<p class="jxNote">'+(missing.length?'尚未完成 · '+missing.join('、'):'六种矿脉均已走过')+'</p>'+
      '<div class="actions">'+button('Back','返回雅藏')+'</div>','jadeTitles');
  }
  function ask(i){
    const s=read(),c=s.paths.quarry?.collection;
    if(!c?.views[picture]||!uint(i,4)||(c.owned&(1<<i)))return;
    const [name,cost,text]=crafts[i],enough=s.stones>=cost;
    const preview=i===2?landscape(picture,'replay'):decor(c,i,picture,'preview');
    popup(name,'<div class="jxPreview">'+preview+'</div><p class="jxCaption"><b>'+visions[picture][0]+'</b>'+text+'。</p>'+
      '<p>需付 '+n(cost)+' 灵石，'+(enough?'余 '+n(s.stones-cost):'尚缺 '+n(cost-s.stones))+' 灵石。</p>'+
      '<p class="jxNote">永久解锁，九幅通用。'+(i===2?'仅回看已结算的记录。':'制成后自动陈列，可免费更换。')+'</p>'+
      '<div class="actions">'+button('Back','取消')+
      button('Buy',enough?'确认制作':'灵石不足',i,'btn primary',!enough)+'</div>','jadeOrder');
    order={craft:i,picture};
  }
  function play(){
    const s=read(),c=s.paths.quarry?.collection;
    if(!(c?.owned&4)||!c.views[picture])return;
    const a=root.YunStoneArt,v=c.views[picture],p={...v,kind:Math.floor(picture/3),row:picture%3};
    popup('异象留影','<div class="jxPlayback"><canvas width="720" height="390" aria-label="'+grade(picture)+'开石回放"></canvas></div>'+
      '<div class="jxCaption"><b>'+grade(picture)+' · '+Q.modes[v.mode]+' · '+v.rate/100+' 倍</b><small>仅回看已结算的异象，不消耗或发放灵石。</small></div>'+
      '<div class="actions">'+button('Back','返回雅藏')+button('Play','重播',2,'btn primary')+'</div>','jadeReplay');
    const canvas=host().querySelector('canvas'),ctx=canvas.getContext?.('2d');
    if(!a||!ctx){canvas.parentElement.innerHTML=landscape(picture,'still');return}
    const first=a.scene(p,'open'),final=a.scene(p,v.mode?'cut':'sell',v.rate),opts=fxPrefs();
    if(opts.reduced||typeof requestAnimationFrame!=='function'){a.frame(ctx,final,final.duration,opts);return}
    let began=performance.now(),draw=-Infinity,stage=first,cue=0;
    function tick(now){
      if(!canvas.isConnected||!host().open||read()!==owner)return;
      let ms=now-began;
      if(stage===first&&ms>=first.duration){stage=final;ms-=first.duration;began+=first.duration;cue=0}
      if(document.hidden||ms>=stage.duration){
        a.frame(ctx,final,final.duration,opts);raf=null;return;
      }
      while(stage.cues[cue]?.[0]<=ms){
        const [time,tag,vol]=stage.cues[cue++];
        if(ms-time<180)visual('stoneCue',vol,tag);
      }
      if(now-draw>=1000/(opts.eco?18:opts.fps||30)-1){a.frame(ctx,stage,ms,opts);draw=now}
      raf=requestAnimationFrame(tick);
    }
    tick(began);
  }
  function handle(key,i){
    const s=read(),c=s.paths.quarry?.collection;
    if(key==='Open'){
      owner=s;picture=c&&c.display>=0?c.picture:c?.views.findIndex(Boolean)??-1;
      return show();
    }
    if(s!==owner||!host().open)return;
    const page=host().dataset.page;
    if(key==='Back'&&['jadeTitles','jadeOrder','jadeReplay'].includes(page))return show();
    if(key==='Play'&&['jadeReplay','jadeAlbum'].includes(page))return play();
    if(key==='Title'&&page==='jadeTitles'&&uint(i,5)){
      const idx=G.X.names.findIndex(t=>t[0]===titles[i][0]);
      const err=G.X.dress(s,'title',idx);
      return err?notify(err):awards();
    }
    if(key==='Buy'&&page==='jadeOrder'&&order&&i===order.craft&&picture===order.picture){
      order=null;
      const err=arrange(s,i,picture,true,save);
      show();return notify(err||crafts[i][0]+'已解锁');
    }
    if(page!=='jadeAlbum')return;
    if(key==='Titles')return awards();
    if(key==='Focus'&&uint(i,8)&&c?.views[i]){picture=i;return show()}
    if(key==='Ask')return ask(i);
    if(key==='Show'){
      const err=arrange(s,i,picture,false,save);
      if(err)return notify(err);
      show();notify(s.paths.quarry.collection.display<0?'已收起':'已陈列在洞府');
    }
  }
  return {stop,handle};
}
const api={onInspect,onFinish,valid,arrange,titles,crafts,guest,home,create};
root.YunStoneCollection=api;
})(typeof window!=='undefined'?window:typeof module!=='undefined'&&module.exports?module.exports:globalThis);
