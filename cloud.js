/* 云岫问仙 · 正式版云端存档。游客无须连接 Firebase。 */
(function(root){
'use strict';
const every=5*60*1000, retry=60*1000;
const sdk=()=>import(new URL('cloud-firebase.js?v=20.184',document.baseURI).href);
const errors={
  'auth/popup-closed-by-user':'已取消 Google 登录，本机进度不变。',
  'auth/cancelled-popup-request':'已取消 Google 登录。',
  'auth/popup-blocked':'登录窗口被拦截，请在系统浏览器中打开游戏并允许弹窗。',
  'auth/unauthorized-domain':'此网址尚未开通 Google 登录。可继续在本机修行，换设备前请在设置中导出存档。',
  'auth/operation-not-allowed':'此项目尚未开启 Google 登录。',
  'auth/web-storage-unsupported':'浏览器未允许保存登录状态，请检查隐私设置。',
  'auth/network-request-failed':'暂时无法连接 Google。请检查网络，或继续本机游玩。',
  'save/size':'存档超过云端单份大小限制，请先导出本机存档。',
  'save/local':'本机存储不可用，已取消读档。请先导出备份。',
  'save/incompatible':'这份存档无法读取。请更新游戏或检查存档版本，本机进度未变。',
  'save/account':'登录账号已变化，请重新查看云端存档。',
  'save/busy':'当前正在结算或已在其他页面打开，请稍后再试。',
  'permission-denied':'该账号没有存档读写权限，请检查 Firestore 存档规则。本机进度不变。',
  'resource-exhausted':'云端额度暂已用完，本机存档继续生效。',
  'not-found':'无法找到云端存档库，请检查默认数据库设置。',
  'unauthenticated':'登录已过期，请退出后重新登录。'
};
function fail(code){throw Object.assign(new Error(code),{code})}
function create({G,read,key,popup,visible,btn,safe,notify,ready,apply,load=sdk,storage}){
  const tag=key+'.cloud.v1',backup=key+'.beforeCloud';
  let socialObserver,authKnown=false,inFlight;
  let user=null,client,loading=false,busy=false,epoch=0,cloud,notice='',warning=false;
  let mode='main',slot=0,linked,conflict=false,milestone=false,next=Date.now()+every;
  function local(){return storage||root.localStorage}
  function get(k){try{return local().getItem(k)}catch{return null}}
  try{linked=JSON.parse(get(tag))}catch{linked=null}
  function link(data){
    linked=data;
    try{if(data)local().setItem(tag,JSON.stringify(data));else local().removeItem(tag)}
    catch{linked=null;return false}
    return true;
  }
  function paired(){return !!(user && linked && linked.uid===user.uid && linked.created===read().created && read().sex && linked.rev>0)}
  function automatic(){return paired() && linked.auto && !conflict}
  function status(){
    if(conflict)return '两端进度不同';
    if(automatic())return warning?'等待同步':'自动同步中';
    return user?'已登录':'Google 登录';
  }
  function setNotice(value='',warn=false){notice=value;warning=warn}
  function report(e){
    const code=String(e?.code||'').replace(/^firestore\//,'');
    setNotice(errors[code]||'云端连接未完成，进度留在本机。请检查网络后重试。',true);
  }
  function stamp(t){return new Date(t).toLocaleString('zh-CN',{hour12:false})}
  function parse(raw){
    try{const s=G.restore(raw);return s.sex?s:null}catch{return null}
  }
  function card(name,s,extra=''){
    return '<div class="yunSlot"><small>'+name+extra+'</small>'+(s?.sex?
      '<b>'+safe(s.name)+' · '+safe(G.rank(s.lv))+'</b><span>灵石 '+Math.floor(s.stones).toLocaleString('zh-CN')+' · 道侣 '+G.Bonds.visiblePartners(s).length+' 位</span><time>'+safe(stamp(s.clock))+'</time>':
      '<b>暂无角色</b>')+'</div>';
  }
  function selected(){
    const raw=mode==='undo'?get(backup):slot?cloud?.history[slot-1]:cloud?.payload;
    return raw?parse(raw):null;
  }
  const button=(a,label,primary=false,id='',off=false)=>btn('cloud-'+a,label,'btn'+(primary?' primary':''),id,busy||off);
  function render(){
    if(!visible())return;
    const s=read(),remote=cloud?parse(cloud.payload):null;
    let head='云端存档',body='';
    if(mode==='upload'||mode==='download'||mode==='undo'){
      const up=mode==='upload',undo=mode==='undo';
      head=up?'确认上传':undo?'恢复本机备份':'确认读档';
      const target=up?remote:selected();
      body='<div class="yunSlots">'+card('本机',s)+card(undo?'换档前':slot?'历史存档':'云端',target)+'</div>'+
        '<p class="hint">'+(up?
        (cloud?'将用本机进度替换云端，上一份云存档会转入历史。':'将此角色保存到当前 Google 账号。')+'上传后开启本机自动同步。':
        (s.sex?'读档前会另存当前角色。':'')+(slot||undo?'仅恢复到本机，并暂停自动同步。':'读档后开启本机自动同步。'))+'</p>'+
        '<div class="actions">'+button('back','取消')+button('confirm',up?'确认上传':'确认读取',true,'',!up&&!target)+'</div>';
    }else if(mode==='history'){
      head='历史存档';
      body='<p class="hint">保留最近 5 份旧进度。读取历史不会改写云端。</p>'+
        cloud.history.map((raw,i)=>{
          const past=parse(raw);
          return '<div class="rule"><div><b>'+safe(past?past.name+' · '+G.rank(past.lv):'无法读取')+'</b><br><small>'+safe(past?stamp(past.clock):'版本不兼容')+'</small></div>'+button('past','读取',false,i+1,!past)+'</div>';
        }).join('')+'<div class="actions">'+button('back','返回')+'</div>';
    }else if(!user){
      body='<div class="yunLogin"><strong>换个设备，接着修行</strong><p>用同一 Google 账号保存和读取角色。登录后先核对进度，由你选择上传或读取。</p>'+
        (loading?'<p role="status">正在准备登录…</p>':client?
        '<button type="button" class="yunGoogle" data-a="cloud-login" aria-label="使用 Google 账号登录" '+(busy?'disabled':'')+'><img src="art/google-signin.png" alt="使用 Google 账号登录" width="180" height="40"></button>':button('refresh','重试连接'))+
        '</div><p class="hint">好友与云存档共用 Google 登录。只登录好友不会开启自动同步。仅在确认同步后，才会将角色存档保存到本游戏的 Firebase 数据库。无需访问你的网盘。</p>';
    }else{
      const account='<div class="yunAccount"><span>'+safe(user.name)+'</span>'+button('logout','退出登录')+'</div>';
      body=account+'<div class="yunSlots">'+card('本机',s)+
        (cloud===undefined?'<div class="yunSlot"><small>云端</small><b>'+(busy?'正在读取…':'未读取')+'</b></div>':
        cloud&&!remote?'<div class="yunSlot"><small>云端</small><b>版本不兼容</b></div>':card('云端',remote,cloud?' · 第 '+cloud.revision+' 版':''))+'</div>';
      if(conflict)body+='<p class="yunWarn">云端已有其他进度，自动上传已暂停。请核对后选择保留哪一份。</p>';
      if(cloud!==undefined){
        body+='<div class="actions">'+button('upload','上传本机',!remote,'',!s.sex||!!cloud&&!remote)+button('download','读取云端',!!remote,'',!remote)+'</div>';
        if(paired()&&!conflict)body+='<div class="rule"><span>自动同步 · 每 5 分钟</span>'+button('toggle',automatic()?'暂停':'开启')+'</div>';
        if(!s.sex&&!remote)body+='<p class="hint">云端还没有存档。先创建角色，再到设置中上传。</p>';
      }
      body+='<div class="actions">'+button('refresh','刷新进度')+(cloud?.history.length?button('history','历史存档'):'')+'</div>';
      body+='<p class="hint">退出账号后本机仍保留角色。换设备前可手动上传，确认成功再离开。</p>';
    }
    if(mode==='main'&&get(backup))body+='<div class="actions">'+button('undo','恢复换档前的本机备份')+'</div>';
    body+='<p role="status" aria-live="polite" class="'+(warning?'yunWarn':'hint')+'">'+safe(busy?'正在连接，请稍候…':notice)+'</p>';
    popup(head,body,'cloud');
  }
  function active(token){return token===epoch}
  async function task(fn){
    if(busy)return;
    busy=true;setNotice();render();
    const token=epoch;
    let done;
    inFlight=new Promise(resolve=>{done=resolve});
    try{return await fn(token)}
    catch(e){
      if(active(token)){
        report(e);next=Date.now()+retry;
        if(e?.code==='save/conflict'){
          conflict=true;cloud=undefined;mode='main';
          try{await fetchHead(token)}catch(err){if(active(token))report(err)}
          if(active(token)&&!visible())notify('云端有新进度，自动同步已暂停');
        }
      }
    }finally{done();if(active(token)){busy=false;render()}}
  }
  async function fetchHead(token){
    const result=await client.read(user.uid);
    if(!active(token))return;
    cloud=result;
    conflict=paired()&&linked.rev!==(result?.revision??0);
    if(result&&!parse(result.payload))setNotice(errors['save/incompatible'],true);
  }
  function refresh(){
    mode='main';slot=0;cloud=undefined;
    if(user)return task(fetchHead);
    if(!client)return init();
    render();
  }
  function changed(account){
    epoch++;busy=false;loading=false;user=account;cloud=undefined;conflict=false;slot=0;mode='main';setNotice();
    if(linked&&linked.uid!==account?.uid)link(null);
    authKnown=true;
    if(user&&(visible()||automatic()))refresh();
    else render();
    socialObserver?.(account);
  }
  async function init(){
    if(client||loading)return;
    loading=true;setNotice();render();
    try{
      const sdkClient=await load();
      if(await sdkClient.authorized?.()===false)fail('auth/unauthorized-domain');
      client=sdkClient;client.watch(changed);
    }
    catch(e){client=null;loading=false;report(e);render();socialObserver?.(null,notice)}
  }
  function bind(rev,auto=true){
    next=Date.now()+every;
    return link({uid:user.uid,rev,created:read().created,auto});
  }
  async function put(token,base,manual){
    if(!user||!ready()||!read().sex)fail('save/busy');
    const payload=G.packSave(JSON.stringify(read())),uid=user.uid,created=read().created;
    if(!parse(payload))fail('save/incompatible');
    const result=await client.write(uid,base,payload);
    if(!active(token)||user?.uid!==uid||read().created!==created||!ready())return;
    cloud=result;conflict=false;
    if(!bind(result.revision))setNotice('上传成功，浏览器未保存同步设置。',true);
    else setNotice('已上传至云端 · 第 '+result.revision+' 版');
    if(manual&&!visible())notify('云端存档已更新');
    return true;
  }
  // Explicit friend sign-in only. Never associate a new account or adopt the
  // remote revision as the base for a write. Share any concurrent checkpoint.
  async function saveOnLogin(uid,owner){
    const eligible=()=>user?.uid===uid&&read()===owner&&paired()&&linked.auto===true;
    if(!eligible())return '';
    const token=epoch,rev=linked.rev;
    if(busy)await inFlight;
    if(!active(token)||!eligible())return '';
    if(conflict)return '云端有其他进度，自动同步已暂停';
    if(linked.rev!==rev)return '游戏进度已同步';
    if(busy||!ready()||visible()||root.navigator?.onLine===false){
      milestone=true;
      return '云存档等待同步';
    }
    milestone=false;
    const saved=await task(t=>put(t,rev,false));
    if(!active(token))return '';
    return saved?'游戏进度已同步':conflict?'云端有其他进度，自动同步已暂停':'云档同步未完成，本机进度保留';
  }
  async function receive(token,undo){
    if(!undo){
      const old=cloud?.revision;
      await fetchHead(token);
      if(!active(token))return;
      if(!cloud||old!==cloud.revision){conflict=true;slot=0;return}
    }
    const copy=undo?parse(get(backup)):selected();
    if(!copy)fail('save/incompatible');
    if(!ready())fail('save/busy');
    const before=read(),historical=slot!==0||undo;
    try{
      if(before.sex)local().setItem(backup,G.packSave(JSON.stringify(before)));
      local().removeItem(tag);
      local().setItem(key,G.packSave(JSON.stringify(copy)));
    }catch{fail('save/local')}
    linked=null;milestone=false;slot=0;conflict=false;
    apply(copy);
    if(!historical)bind(cloud.revision);
  }
  function handle(action,id){
    if(action==='open'){
      popup('云端存档','','cloud');
      if(!busy)refresh();
      render();return;
    }
    if(!visible()||busy)return;
    if(action==='login'&&client&&!user)return task(()=>client.login());
    if(action==='logout'&&user)return task(()=>client.logout());
    if(action==='refresh')return refresh();
    if(action==='undo'){mode='undo';slot=0}
    if(action==='back'){mode='main';slot=0}
    if(action==='confirm'){
      const op=mode;
      mode='main';
      if(op==='upload'&&user&&cloud!==undefined)return task(token=>put(token,cloud?.revision??0,true));
      if(op==='undo'||(op==='download'&&cloud))return task(token=>receive(token,op==='undo'));
    }
    if(user&&cloud!==undefined){
      if(action==='toggle'&&paired()&&!conflict)bind(linked.rev,!linked.auto);
      if(action==='upload'&&read().sex&&(!cloud||parse(cloud.payload))){mode='upload';slot=0}
      if(action==='download'&&cloud){mode='download';slot=0}
      if(action==='history'&&cloud?.history.length)mode='history';
      if(action==='past'&&cloud?.history[id-1]){slot=id;mode='download'}
    }
    render();
  }
  function unlink(){
    epoch++;busy=false;milestone=false;conflict=false;mode='main';slot=0;
    link(null);
  }
  let prev;
  function saved(){
    const s=read();
    if(!s.sex)return;
    const mark=G.realm(s.lv)+'/'+G.divineCount(s)+'/'+(s.bonds?.partners?.map(p=>p.id).join(',')||'');
    if(prev!==undefined&&mark!==prev&&automatic())milestone=true;
    prev=mark;
    if(!automatic()||busy||visible()||!ready()||root.navigator?.onLine===false)return;
    if(!milestone&&Date.now()<next)return;
    milestone=false;next=Date.now()+every;
    const base=linked.rev;
    task(token=>put(token,base,false));
  }
  if(linked?.auto&&linked.created===read().created&&read().sex)init();
  // Social can request a checkpoint only on an existing automatic binding.
  const social={
    connect(fn){
      socialObserver=fn;
      if(authKnown)fn(user);
      else if(!loading)init();
    },
    login:()=>client.login(),logout:()=>client.logout(),
    store:uid=>client.social(uid),
    saveOnLogin,sync:()=>automatic()
  };
  return {handle,saved,status,unlink,social,get busy(){return busy||loading}};
}
root.YunCloud={create};
})(window);
