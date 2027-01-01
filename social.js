/* 真人好友与阵笺。战斗只在本机副本执行，传输内容没有属性、奖励或云档。 */
(function(root){
'use strict';
const clone=s=>JSON.parse(JSON.stringify(s));
const clock=t=>t?.toMillis?.()||0;
const time=t=>clock(t)?new Date(clock(t)).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})+' '+
  new Date(clock(t)).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):'刚刚';
const full=c=>c.slice(0,4)+' · '+c.slice(4);
const info=s=>({name:s.name,sex:s.sex,lv:s.lv,sect:s.sect,open:true});
const replies={thanks:'多谢道友指点',won:'此阵已破，改日再会',again:'还差一招，再试一阵'};
function decode(B,raw){
  if(typeof raw!=='string'||raw.length>40)return;
  const value=raw.trim().toUpperCase();
  if(!/^(?:Q1-[0-9]|Y1-[0-9](?:-\d\d[.]\d){1,4})$/.test(value))return;
  const [kind,boss,...seats]=value.split('-'),members=seats.map(v=>v.split('.').map(Number));
  if(!B.worldIds.includes(+boss)||members.some(([i,k])=>!B.roster[i]||!B.strategies[k])||
     new Set(members.map(([i])=>i)).size!==members.length)return;
  return {value,boss:+boss,seek:kind==='Q1',members};
}
function encode(B,s,id,report){
  if(!B.worldIds.includes(id))return '';
  const m=s.bonds?.raid;
  if(report&&(!m?.status||m.kind!==0||m.formation!==undefined||m.target!==id))return '';
  const plans=report?m.team.slice(1).map(u=>[u.id,u.plan]):
    (s.bonds?.party||[]).map((i,j)=>[i,B.bossPlans(s,0,id)[j]]);
  const raw='Y1-'+id+plans.map(([i,k])=>'-'+String(i).padStart(2,'0')+'.'+k).join('');
  return decode(B,raw)?.value||'';
}
function locked(s,i){
  const p=s.bonds?.people[i];
  return !p?'尚未结识':p.chapter<3?'未读完第三章':p.points<200?'好感不足 200':'';
}
function signature(s){
  const b=s.bonds;
  return JSON.stringify([s.created,s.lv,s.sect,s.sex,s.name,b?.party,b?.strategy,b?.autoPlans,s.active,
    s.equip,b?.party.map(i=>b.people[i]),b?.raid?.status,b?.raid?.target,b?.wall?.report?.seen]);
}
function probe(G,state,post){
  const B=G.Bonds,base=clone(state),p=decode(B,post);
  if(!p||p.seek)throw Error('阵码格式不正确或版本不兼容');
  if(base.bonds?.raid&&!base.bonds.raid.status)throw Error('请先完成进行中的组队战斗');
  if(base.bonds?.wall?.report&&!base.bonds.wall.report.seen)throw Error('请先查看守城战报');
  if(base.lv<B.bossLevel(p.boss))throw Error('需达到'+G.rank(B.bossLevel(p.boss))+'才能试阵');
  const b=B.bonds(base);
  b.raid=null;
  function run(s){
    if(!B.begin(G,s,0,p.boss,0,true))throw Error('当前无法试阵，请重新检查队伍');
    while(B.turn(G,s)){}
    return s.bonds.raid;
  }
  const original=b.party.length?run(clone(base)):null;
  b.party=[];B.setBossPlan(base,0,false);
  for(const [id,k] of p.members){
    if(locked(base,id)||!B.join(base,id)||!B.plan(base,id,k))throw Error('来笺中有道友无法出战');
  }
  return {p,original,trial:run(base),owner:state,report:state.bonds?.raid,stamp:signature(state)};
}
function adopt(G,state,preview,save){
  if(!preview||state!==preview.owner||state.bonds?.raid!==preview.report||signature(state)!==preview.stamp||
    preview.p.members.some(([id])=>locked(state,id)))return false;
  const B=G.Bonds,b=B.bonds(state),old=b.party,strategies=b.strategy,auto=B.usesBossPlan(state,0);
  b.party=preview.p.members.map(([id])=>id);b.strategy=strategies.slice();
  B.setBossPlan(state,0,false);
  for(const [id,k] of preview.p.members)B.plan(state,id,k);
  if(save())return true;
  b.party=old;b.strategy=strategies;B.setBossPlan(state,0,auto);return false;
}
function create({G,read,auth,popup,close,btn,safe,notify,save,visible,wallPending,refresh}){
  const B=G.Bonds;
  let screen='home',status='idle',uid='',account='',store,self,rows=[],stamp=0,token=0,working=false;
  let resume;
  const canPublish=()=>auth.canPublish();
  let tab=0,page=0,focus='',found,query='',blocked=[],post='',incoming='',preview,source='',note='',boss=8;
  const my=()=>self?.code,side=r=>r.members[0]===my()?r.left:r.right;
  const theirs=r=>r.members[0]===my()?r.right:r.left;
  const peer=r=>r.members[0]===my()?r.members[1]:r.members[0];
  const pending=r=>r.stage==='ask';
  const requests=()=>rows.filter(r=>pending(r)&&r.members[1]===my());
  const active=()=>rows.filter(r=>!pending(r));
  const expired=r=>pending(r)&&Date.now()-clock(r.created)>=7*86400000;
  const current=()=>rows.find(r=>peer(r)===focus);
  const action=(a,label,id=0,main=false,off=false)=>btn('player-'+a,label,'btn'+(main?' primary':''),id,off||working);
  const bar=(...labels)=>'<div class="plBar">'+labels.join('')+'</div>';
  const hint=t=>'<p class="plHint">'+t+'</p>';
  const returnBtn=()=>action('home','返回好友');
  const codeLine=(code,label)=>'<div class="plCode"><code>'+safe(code)+'</code>'+action('copy',label)+'</div>';
  const title=id=>B.bosses[id]?.[0]||'世界首领';
  const input=id=>document.getElementById(id)?.value?.trim()||'';
  function card(c,detail='',right=''){
    return '<div class="plWho"><i class="plFace '+(c.sex==='female'?'woman':'')+'"></i><div><b>'+safe(c.name)+
      '</b><small>'+safe(G.rank(c.lv))+' · '+safe(G.schools[c.sect]?.name||'散修')+'</small>'+
      (detail?'<small>'+detail+'</small>':'')+'</div>'+right+'</div>';
  }
  function planText(value){
    const p=decode(B,value);
    if(!p)return hint('阵笺不兼容，请对方重新分享。');
    return '<div class="plPaper"><b>'+title(p.boss)+' · '+(p.seek?'求阵':'阵笺')+'</b>'+
      (p.seek?hint('想请道友指点此战的布阵。'):p.members.map(([id,k])=>'<div><span>'+B.roster[id].name+'</span><span>'+B.strategies[k]+'</span></div>').join(''))+'</div>';
  }
  function landing(){
    if(!auth)return hint('离线游玩中。请打开正式版并使用 Google 登录好友。');
    if(status==='idle'||status==='load'||working)return hint('正在检查登录状态…');
    if(status==='error')return bar(action('retry','重试',0,true),uid?action('logout','退出登录'):'');
    if(!uid)return '<div class="plScene"><b>离线 · 玩家好友</b><p>登录后可互访洞府、奉茶传阵。玩家好友无法组队。</p></div>'+
      hint('Google 登录后自动保存云存档，生成好友码并更新名帖。持码可查道号、形象、境界和宗门，可在「我的名帖」关闭搜索与申请。')+
      bar(action('login','使用 Google 登录',0,true));
    return hint('在线 · 请先核对本机和云端角色，再更新名帖。')+bar(action('cloud','核对存档',0,true),action('logout','退出登录'));
  }
  function rowText(r){
    const other=theirs(r),out=r.members[0]===my();
    if(pending(r))return expired(r)?'申请已过期':out?'已发出申请':'请求结为好友';
    const p=decode(B,other.post);
    return (other.tea>side(r).back?'有茶待回 · ':'')+(p?title(p.boss)+(p.seek?'求阵':'阵笺')+' · ':'')+
      time(other.at);
  }
  function friends(pick){
    const group=(pick||!tab?active():rows.filter(pending));
    const count=Math.max(1,Math.ceil(group.length/10));page=Math.min(page,count-1);
    let body=pick?'':('<div class="plScene"><b>'+safe(self.card.name)+' · '+active().length+' / 20</b><div>好友码　'+full(my())+'</div></div>'+
      bar(action('copyId','复制好友码'),action('find','加好友',0,true),action('settings','我的名帖'))+
      '<div class="plTabs">'+action('tab','好友',0,!tab)+action('tab','申请 '+requests().length,1,!!tab)+action('reload','刷新')+'</div>');
    body+=group.slice(page*10,page*10+10).map(r=>{
      const i=rows.indexOf(r),c=theirs(r)?.card||r.target;
      return card(c,rowText(r),action(pick?'pick':'visit',pick?'选择':pending(r)?'处理':'拜访',i));
    }).join('')||hint(pick?'暂无好友，可先复制阵码。':tab?'暂时没有申请。':'把好友码分享给朋友，或输入对方的好友码。');
    if(count>1)body+=bar(action('prev','上一页',0,false,!page),'<span>'+(page+1)+' / '+count+'</span>',action('next','下一页',0,false,page===count-1));
    if(!pick)body+=hint('刷新可查看最新名帖和来信。玩家好友可传阵，不能加入出战阵容。');
    return body;
  }
  function detail(r){
    if(!r)return hint('这条关系已变更。')+bar(returnBtn());
    const me=side(r),other=theirs(r),out=r.members[0]===my(),p=decode(B,other?.post);
    if(pending(r))return card(other?.card||r.target,full(peer(r)))+hint(rowText(r)+' · 7 天有效')+
      bar(!out&&!expired(r)?action('accept','同意',0,true):'',action('drop',out?'撤回':'忽略'),action('ban','拉黑'),returnBtn());
    const seal=other.back||me.back,unanswered=other.tea>me.back;
    return '<div class="plScene"><b>'+safe(other.card.name)+'的洞府</b><div>'+full(peer(r))+(seal?'　·　双鱼印':'')+'</div></div>'+
      card(other.card,'上次来往 '+time(other.at))+
      (other.reply?hint('传书 · '+replies[other.reply]):'')+
      hint(unanswered?'一盏清茶静候回礼。':seal?'一来一往，双鱼为记。':me.tea?'清茶已奉，静候佳音。':'奉茶回礼后，双方可得双鱼印。')+
      bar(action(unanswered?'backTea':'tea',unanswered?'回茶':'奉茶',0,true),action('thanks','致谢'),action('send','传阵',p?.seek?p.boss:boss),action('seek','求阵',boss))+
      (p?planText(p.value)+bar(p.seek?action('send','回赠布阵',p.boss,true):action('preview','试用此阵',0,true),action('won','已破阵'),action('again','再试一阵')):hint('对方尚未寄来阵笺。'))+
      (me.post?'<details><summary>我最近寄出的阵笺</summary>'+planText(me.post)+'</details>':'')+
      bar(returnBtn(),action('drop','删除好友'),action('ban','拉黑'));
  }
  function config(){
    const c=self.card,local=info(read());
    return card(c,'好友码 '+full(my()))+hint('已登录 '+safe(account)+'。退出会同时退出本设备的 Google 云档账号，保留本机进度。')+
      hint(auth.status())+
      '<h4>当前角色</h4>'+card(local)+hint('登录时自动更新名帖，也可以现在更新。好友刷新列表后可见。')+
      bar(canPublish()?action('publish','确认更新名帖',0,true):action('cloud','核对存档',0,true),action('privacy',c.open?'关闭搜索与申请':'允许搜索与申请'))+
      bar(action('blocks','黑名单'),action('logout','退出登录'),returnBtn());
  }
  function draft(){
    const p=decode(B,post);
    const recipient=current();
    return '<label>世界首领<select id="plBoss">'+B.worldIds.map(i=>'<option value="'+i+'" '+(i===boss?'selected':'')+'>'+title(i)+'</option>').join('')+'</select></label>'+
      bar(action('army','用当前阵容'),action('ask','改为求阵'))+
      (p?planText(post)+hint('只包含首领、道友和战术，不含战力与奖励。')+codeLine(post,'复制阵码'):'请先在组队中安排至少一名道友。')+
      (p&&self?(recipient&&!pending(recipient)?bar(action('deliver','寄给'+safe(theirs(recipient).card.name),0,true),action('choose','另选好友')):
        bar(action('choose','选择好友',0,true))):'')+bar(returnBtn());
  }
  function review(){
    const p=decode(B,incoming);
    if(!p)return hint('阵码无法识别。')+bar(returnBtn());
    if(p.seek)return planText(incoming)+bar(action('send','回应求阵',p.boss,true),returnBtn());
    const s=read(),available=B.roster.filter(r=>!locked(s,r.id));
    return '<h4>'+title(p.boss)+' · 试阵名单</h4>'+p.members.map(([id,k],i)=>{
      const reason=locked(s,id);
      return '<div class="plSeat"><select id="plSeat'+i+'" aria-label="第'+(i+1)+'位道友">'+
        (reason?'<option value="'+id+'" selected>'+B.roster[id].name+' · '+reason+'</option>':'')+
        available.map(r=>'<option value="'+r.id+'" '+(r.id===id?'selected':'')+'>'+r.name+'</option>').join('')+
        '<option value="-1">空位</option></select><span>'+B.strategies[k]+'</span></div>';
    }).join('')+hint('缺人可手动替换或留空。按你的功法与装备试打，不扣次数、无奖励。')+
      bar(action('test','开始对比',0,true),returnBtn());
  }
  function report(){
    const {original:a,trial:b,p}=preview;
    const lines=[['战果',m=>m.status===1?'取胜':m.team.every(u=>!u.hp)?'全队倒下':'未击败'],
      ['轮数',m=>m.turn],['本体伤害',m=>B.damageTotal(m).toLocaleString('zh-CN')],
      ['倒下人数',m=>m.team.filter(u=>u.hp<=0).length],['血线打断',m=>m.moves.broken]];
    return '<h4>'+title(p.boss)+' · 免费试阵</h4><table><tr><th>对照</th><th>原阵</th><th>新阵</th></tr>'+
      lines.map(([k,fn])=>'<tr><th>'+k+'</th><td>'+(a?fn(a):'未组队')+'</td><td>'+fn(b)+'</td></tr>').join('')+
      '</table>'+planText(p.value)+hint('采用后切换为个人战术，替换队员及站位。个人战术对其他使用偏好的战斗也生效，下场起使用。')+
      bar(action('use','确认采用',0,true),action('review','换人重试'),returnBtn());
  }
  function render(){
    if(!visible())return;
    let title='玩家好友',body='';
    const tools=bar(action('import','导入阵码'),action('send','分享布阵',boss),action('seek','求阵',boss));
    switch(screen){
      case 'home':body=self?(canPublish()?'':hint('在线 · 请先核对存档再更新名帖。')+bar(action('cloud','核对存档')))+friends(false)+tools:landing();break;
      case 'find':title='添加好友';body='<label>好友码<input id="plCode" maxlength="14" autocomplete="off" placeholder="输入 8 位好友码" value="'+safe(query)+'"></label>'+
        bar(action('search','查找',0,true),returnBtn())+(found?card(found,full(query),action('invite','发送申请',0,true)):'');break;
      case 'detail':title=pending(current()||{})?'好友申请':'拜访洞府';body=detail(current());break;
      case 'settings':title='我的名帖';body=config();break;
      case 'blocks':title='黑名单';body=(blocked.map((v,i)=>bar('<b>'+full(v)+'</b>',action('unblock','解除屏蔽',i))).join('')||hint('尚未屏蔽任何人。'))+bar(action('settings','返回名帖'));break;
      case 'confirm':title=source==='ban'?'确认拉黑':'确认删除';
        body=hint((source==='ban'?'拉黑后不可互相查找或申请。':'删除后需重新申请。')+'双方往来的阵笺、双鱼印会同时移除。')+bar(action('remove','确认',0,true),action('detail','取消'));break;
      case 'draft':title='飞鹤传阵';body=draft();break;
      case 'pick':title='选择收件人';body=friends(true)+bar(action('draft','返回阵笺'));break;
      case 'import':title='导入阵码';body='<label>好友阵码<input id="plRaw" maxlength="40" autocomplete="off" placeholder="Y1-0-01.1-07.1"></label>'+
        hint('粘贴好友发来的阵码，即可在本机试阵。')+bar(action('parse','预览',0,true),returnBtn());break;
      case 'review':title='来笺试阵';body=review();break;
      case 'trial':title='试阵对比';body=report();break;
      case 'copy':title='长按复制';body='<input readonly aria-label="复制内容" value="'+safe(source)+'">'+bar(returnBtn());break;
    }
    popup(title,'<section class="plBox">'+(working?hint('正在处理…'):note?'<div class="plStatus" role="status">'+safe(note)+'</div>':'')+body+'</section>','players');
  }
  function show(key,msg=''){screen=key;note=msg;render()}
  function error(e){
    if(e?.code==='permission-denied')return '操作未完成，请检查申请频率、好友名额或关系变化后刷新。';
    if(e?.code==='resource-exhausted')return '今日云端额度暂时用完，请稍后再试。';
    if(e?.code?.startsWith('auth/'))return '登录未完成，请允许登录弹窗或重试。';
    if(e?.code==='social/stale')return '关系已变化，请刷新好友列表后重试。';
    return '连接未完成，请刷新后核对。';
  }
  async function run(job){
    if(working)return;
    const t=token;
    working=true;note='';render();
    try{
      const finish=await job();
      if(t===token)finish?.();
    }catch(e){
      if(t!==token)return;
      if(!self&&uid)status='error';
      note=error(e);
    }finally{if(t===token){working=false;render()}}
  }
  async function publishRole(api,profile,list,local){
    const c={...info(local),open:profile.card.open};
    const writes=await api.syncCard(profile.code,profile.card,list,c);
    if(!writes)return '';
    profile.card=c;
    for(const r of list){
      if(!pending(r))(r.members[0]===profile.code?r.left:r.right).card=c;
    }
    return '名帖已更新';
  }
  function reload(force=false,login=false){
    if(!uid||!store)return;
    if(force&&self&&Date.now()-stamp<30000)return notify('刚刚已刷新，30 秒后可再试。');
    const api=store,t=token,owner=read();
    return run(async()=>{
      let profile=await api.self();
      if(t!==token||read()!==owner)return;
      const messages=[];
      let created=false;
      if(!profile&&canPublish()){
        try{
          profile=await api.register(info(owner));
          created=true;
          messages.push('好友码已生成，可在「我的名帖」关闭搜索与申请。');
        }catch(e){
          // A second device may have created this account's only code.
          if(t!==token||e?.code!=='permission-denied')throw e;
          profile=await api.self();
          if(!profile)throw e;
        }
      }
      if(t!==token)return;
      const list=profile&&!created?await api.list(profile.code):[];
      if(t!==token)return;
      if(force)messages.push('好友列表已更新');
      if(profile&&!created&&login&&canPublish()&&read()===owner){
        try{messages.push(await publishRole(api,profile,list,owner))}
        catch{messages.push('名帖同步未完成，请刷新列表后在「我的名帖」重试')}
      }
      if(t!==token)return;
      // Let server time decide whether it is safe to free both slots.
      const removed=new Set();
      for(const row of list.filter(expired)){
        if(t!==token)return;
        try{await api.expire(row);removed.add(row)}
        catch(e){if(!['permission-denied','social/stale'].includes(e?.code))throw e}
      }
      return ()=>{
        self=profile;rows=list.filter(r=>!removed.has(r));
        rows.sort((a,b)=>Math.max(clock(b.left.at),clock(b.right?.at))-Math.max(clock(a.left.at),clock(a.right?.at)));
        stamp=Date.now();status='ready';afterLogin(messages.filter(Boolean).join(' · '));
      };
    });
  }
  function reset(){
    token++;uid=account=focus=query=post=incoming=source=note='';status='idle';
    tab=page=stamp=0;working=false;rows=[];blocked=[];self=store=found=preview=null;
  }
  function afterLogin(msg){
    if(self&&resume&&resume.owner===read()&&visible()){
      ({boss,post}=resume);resume=null;return show('draft',msg);
    }
    show('home',msg);
  }
  function session(user,problem,loading){
    if(uid&&uid!==user?.uid||!visible())resume=null;
    reset();screen='home';
    if(problem){status='error';note=problem}
    else if(!user)status=loading?'load':'ready';
    else{
      uid=user.uid;account=user.name;status='load';store=auth.store(uid);
      return reload(false,true);
    }
    render();
  }
  function home(){
    page=0;focus='';found=preview=null;
    show('home',screen==='home'?note:'');
    if(uid&&stamp&&Date.now()-stamp>=600000)reload();
  }
  function change(job,msg,selected=false){
    const api=store,code=my(),t=token;
    return run(async()=>{
      await job();
      if(t!==token)return;
      let list;
      try{list=await api.list(code)}catch{return ()=>{
        stamp=0;rows=[];focus='';show('home',msg+'。请刷新列表。');
      }}
      return ()=>{
        rows=list.sort((a,b)=>Math.max(clock(b.left.at),clock(b.right?.at))-Math.max(clock(a.left.at),clock(a.right?.at)));
        stamp=Date.now();page=0;tab=0;show(selected&&current()?'detail':'home',msg);
      };
    });
  }
  function send(kind,v=''){
    const r=current();if(!r||pending(r))return home();
    const me=side(r);
    if(me.seq&&Date.now()-clock(me.at)<30000)return notify('每位好友间隔 30 秒可再发一次。');
    return run(async()=>{
      const row=await store.note(r,my(),self.card,kind,v);
      return ()=>{
        rows=[row,...rows.filter(other=>other!==r)];
        show('detail',kind==='tea'?'已奉茶':kind==='back'?'已回茶，双鱼印已点亮':'已寄出');
      };
    });
  }
  function copy(text){
    const t=token,fallback=()=>{if(t===token&&visible()){source=text;show('copy')}};
    if(root.navigator?.clipboard?.writeText)return root.navigator.clipboard.writeText(text).then(()=>notify('已复制'),fallback);
    fallback();
  }
  function handle(k,i,target){
    const s=read();
    if(!s.sex)return;
    if(k==='open'||!visible()&&['report','send','seek'].includes(k)){
      if(!B.worldIds.includes(i))return;
      resume=null;boss=i;focus='';page=tab=0;preview=found=null;
      popup('玩家好友','','players');
      if(!self&&k!=='open')resume={boss,owner:s,post:k==='seek'?'Q1-'+boss:encode(B,s,boss,k==='report')};
      if(k==='open'||!self)return home();
    }
    if(!visible()||working||!auth)return;
    if(k==='retry')return auth.retry();
    if(k==='login'&&!uid&&status==='ready')return run(async()=>{await auth.login()});
    if(k==='logout'&&uid)return run(async()=>{await auth.logout()});
    if(k==='cloud')return auth.review();
    if(!uid||!self||k==='publish'&&!canPublish())return;
    const r=current();
    switch(k){
      case 'home':return home();
      case 'tab':tab=i;page=0;return show('home');
      case 'prev':page=Math.max(0,page-1);return render();
      case 'next':page++;return render();
      case 'reload':return reload(true);
      case 'copyId':return copy(my());
      case 'find':query='';found=null;return show('find');
      case 'search':{
        query=input('plCode').toUpperCase().replace(/[ ·-]/g,'');found=null;
        if(!/^[A-HJ-NP-Z2-9]{8}$/.test(query)||query===my())return show('find','请输入其他玩家的 8 位好友码。');
        const existing=rows.find(q=>peer(q)===query);
        if(existing){focus=query;return show('detail','已有好友或申请记录。')}
        return run(async()=>{
          const data=await store.find(query).catch(e=>{if(e?.code==='permission-denied')return null;throw e});
          return ()=>{found=data;show('find',found?'':'暂不可添加，请核对好友码或稍后重试。')};
        });
      }
      case 'invite':if(found)return change(()=>store.invite(my(),query,self.card,found),'申请已寄出，7 天内有效。');break;
      case 'visit':case 'pick':
        if(!rows[i])return;
        focus=peer(rows[i]);return show(k==='pick'?'draft':'detail');
      case 'accept':if(r&&pending(r)&&!expired(r))return change(()=>store.accept(r,self.card),'已结为好友',true);break;
      case 'drop':if(r&&pending(r))return change(()=>store.remove(r),'已处理申请');
      // Both actions require a second tap before clearing correspondence.
      case 'ban':source=k;return show('confirm');
      case 'detail':return show('detail');
      case 'remove':if(r)return change(()=>store.remove(r,source==='ban'?my():undefined),'已解除关系');break;
      case 'settings':return show('settings');
      case 'privacy':return run(async()=>{
        const open=!self.card.open;
        await store.privacy(my(),open);
        return ()=>{self.card={...self.card,open};show('settings','设置已保存')};
      });
      case 'publish':return run(async()=>{
        const msg=await publishRole(store,self,rows,s);
        return ()=>show('settings',msg||'名帖已是最新');
      });
      case 'blocks':return run(async()=>{const list=await store.blocked(my());return ()=>{blocked=list;show('blocks')}});
      case 'unblock':return run(async()=>{await store.unblock(my(),blocked[i]);return ()=>{blocked.splice(i,1);show('blocks','已解除屏蔽')}});
      case 'thanks':case 'won':case 'again':return send('reply',k);
      case 'tea':case 'backTea':return send(k==='tea'?'tea':'back');
      case 'send':case 'seek':case 'report':case 'army':case 'ask':
        boss=k==='army'||k==='ask'?Number(input('plBoss')):i;
        if(!B.worldIds.includes(boss))return;
        post=k==='seek'||k==='ask'?'Q1-'+boss:encode(B,s,boss,k==='report');
        return show('draft',k==='report'?'取本场开战时的站位与战术。':'');
      case 'draft':return show('draft');
      case 'choose':page=0;return show('pick');
      case 'deliver':if(decode(B,post))return send('post',post);break;
      case 'copy':return copy(post);
      case 'import':return show('import');
      case 'preview':case 'parse':{
        const parsed=decode(B,k==='parse'?input('plRaw'):r&&theirs(r)?.post);
        if(!parsed)return notify('阵码格式错误、席位重复或版本不兼容。');
        incoming=parsed.value;boss=parsed.boss;return show('review');
      }
      case 'review':return show('review');
      case 'test':{
        const p=decode(B,incoming);if(!p||p.seek)return;
        const seats=p.members.map(([id,plan],j)=>{
          const value=input('plSeat'+j);
          return [value===''?id:Number(value),plan];
        }).filter(([id])=>id>=0);
        if(!seats.length||new Set(seats.map(([id])=>id)).size<seats.length)return notify('请选择 1 至 4 位不同道友。');
        const newPost='Y1-'+p.boss+seats.map(([id,plan])=>'-'+String(id).padStart(2,'0')+'.'+plan).join('');
        try{preview=probe(G,s,newPost);incoming=newPost;show('trial')}catch(e){notify(e.message)}
        break;
      }
      case 'use':
        if(wallPending()||!adopt(G,s,preview,save))return notify('阵容已变化或存档失败，请重新试阵。');
        preview=null;close();refresh();return notify('已采用新阵，下场生效。');
    }
  }
  document.addEventListener('change',e=>{
    if(!visible()||screen!=='draft'||working||e.target.id!=='plBoss')return;
    handle(post.startsWith('Q1-')?'ask':'army',0);
  });
  auth?.watch(session);
  return {handle};
}
root.YunSocial={create,decode,encode,probe,adopt};
})(window);
