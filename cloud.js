/* 云岫问仙 · Google 登录同时管理云存档和玩家好友。 */
(function(root){
'use strict';
const minutes=15,every=minutes*60*1000,retry=60*1000;
const sdk=()=>import(new URL('cloud-firebase.js?v=20.185',document.baseURI).href);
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
function create({G,read,key,popup,visible,btn,safe,notify,ready,canSave,paint,apply,load=sdk,storage}){
  const tag=key+'.cloud.v1',backup=key+'.beforeCloud';
  let socialObserver,role=null,needsStart=false,authorized=true;
  const connected=()=>root.navigator?.onLine!==false;
  const usable=()=>!!user&&connected();
  const canStart=()=>usable()&&ready()&&canSave()&&read().sex;
  let user=null,client,loading=false,busy=false,epoch=0,cloud,notice='',warning=false;
  let mode='main',slot=0,linked,conflict=false,lastProgress,retryAt=0,next=Date.now()+every;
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
  function automatic(){return usable()&&paired()&&!conflict}
  function status(){
    if(loading)return '检查登录中';
    if(!user)return '离线 · Google 登录';
    if(!connected())return '已断网 · 本机保存';
    if(conflict)return '在线 · 核对存档';
    return warning?'在线 · 等待同步':'在线 · 云端存档';
  }
  function paintStatus(){
    paint(loading?'检查中':!user?'离线':connected()?'在线':'断网',status(),conflict||warning);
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
    paintStatus();
    if(!visible())return;
    const s=read(),remote=cloud?parse(cloud.payload):null;
    let head='云端存档',body='';
    if(mode==='upload'||mode==='download'||mode==='undo'){
      const up=mode==='upload',undo=mode==='undo';
      head=up?'确认上传':undo?'恢复本机备份':'确认读档';
      const target=up?remote:selected();
      body='<div class="yunSlots">'+card('本机',s)+card(undo?'换档前':slot?'历史存档':'云端',target)+'</div>'+
        '<p class="hint">'+(up?
        (cloud?'将用本机进度替换云端，上一份云存档会转入历史。':'将此角色保存到当前 Google 账号。')+'上传后将自动保存进度。':
        (s.sex?'读档前会另存当前角色。':'')+(slot||undo?'仅恢复到本机，待核对后再写入云端。':'读档后将自动保存进度。'))+'</p>'+
        '<div class="actions">'+button('back','取消')+button('confirm',up?'确认上传':'确认读取',true,'',!up&&!target)+'</div>';
    }else if(mode==='history'){
      head='历史存档';
      body='<p class="hint">保留最近 5 份旧进度。读取历史不会改写云端。</p>'+
        cloud.history.map((raw,i)=>{
          const past=parse(raw);
          return '<div class="rule"><div><b>'+safe(past?past.name+' · '+G.rank(past.lv):'无法读取')+'</b><br><small>'+safe(past?stamp(past.clock):'版本不兼容')+'</small></div>'+button('past','读取',false,i+1,!past)+'</div>';
        }).join('')+'<div class="actions">'+button('back','返回')+'</div>';
    }else if(!user){
      head='离线 · Google 登录';
      body='<div class="yunLogin"><strong>登录后，换个设备也能继续修行</strong><p>登录即进入在线模式，自动保存云存档并登录玩家好友。退出后只在本机保存。</p>'+
        (loading?'<p role="status">正在检查登录状态…</p>':!connected()?'请先连接网络。':client&&authorized?
        '<button type="button" class="yunGoogle" data-a="cloud-login" aria-label="使用 Google 账号登录" '+(busy?'disabled':'')+'><img src="art/google-signin.png" alt="使用 Google 账号登录" width="180" height="40"></button>':button('refresh','重试连接'))+
        '</div><p class="hint">每个 Google 账号共用一份云存档和一个好友码。登录时更新角色名帖，可在「我的名帖」关闭搜索与申请。存档保存在本游戏的 Firebase 数据库，无需访问网盘。</p>';
    }else{
      head=connected()?'在线 · 云端存档':'网络暂不可用';
      const account='<div class="yunAccount"><span>'+safe(user.name)+'</span>'+button('logout','退出登录')+'</div>';
      body=account+'<div class="yunSlots">'+card('本机',s)+
        (cloud===undefined?'<div class="yunSlot"><small>云端</small><b>'+(busy?'正在读取…':'未读取')+'</b></div>':
        cloud&&!remote?'<div class="yunSlot"><small>云端</small><b>版本不兼容</b></div>':card('云端',remote,cloud?' · 第 '+cloud.revision+' 版':''))+'</div>';
      if(conflict)body+='<p class="yunWarn">账号或两端进度不同，请核对后选择上传本机或读取云端。核对前不会自动覆盖。</p>';
      if(connected()&&cloud!==undefined){
        const saveButton=automatic()?button('now','立即保存',true,'',!canStart()):
          button('upload','上传本机',!remote,'',!s.sex||!!cloud&&!remote);
        body+='<div class="actions">'+saveButton+button('download','读取云端',!!remote&&!automatic(),'',!remote)+'</div>';
        if(!s.sex&&!remote)body+='<p class="hint">创建角色后将自动保存。</p>';
      }
      if(connected())body+='<div class="actions">'+button('refresh','刷新进度')+(cloud?.history.length?button('history','历史存档'):'')+'</div>';
      body+='<p class="hint">'+(connected()?'登录时保存，此后每 '+minutes+' 分钟自动保存。突破大境界、获得神装或道侣关系变化时立即保存。登录时只更新有变化的名帖。':'暂时只保存到本机，网络恢复后自动重试。')+'</p>';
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
    try{return await fn(token)}
    catch(e){
      if(active(token)){
        report(e);
        if(e?.code==='save/conflict'){
          conflict=true;cloud=undefined;mode='main';
          try{await fetchHead(token)}catch(err){if(active(token))report(err)}
          if(active(token)&&!visible())notify('云档进度不同，请在设置中核对');
        }
      }
    }finally{
      if(active(token)){
        busy=false;render();
        // A milestone may have occurred while a login save or refresh was in flight.
        if(!warning&&automatic()&&advanced())saved();
      }
    }
  }
  async function fetchHead(token){
    const result=await client.read(user.uid);
    if(!active(token))return;
    cloud=result;
    conflict=!!read().sex&&(paired()?linked.rev!==(result?.revision??0):!!(linked||result));
    if(result&&!parse(result.payload)){conflict=true;setNotice(errors['save/incompatible'],true)}
  }
  function refresh(){
    mode='main';slot=0;cloud=undefined;
    if(usable())return task(fetchHead);
    if(!client)return init();
    if(!user&&!loading&&client.authorized)return task(async token=>{
      const allowed=await client.authorized();
      if(!active(token))return;
      authorized=allowed!==false;
      if(!authorized)fail('auth/unauthorized-domain');
    });
    render();
  }
  function friends(){
    if(!usable()||!read().sex||!client.social)return;
    role=read();
    socialObserver?.(user);
  }
  // Only a known revision or an empty slot may be written without a choice.
  // A switched account, import or historical restore needs explicit review.
  async function startRole(){
    if(!canStart()||busy)return;
    const token=epoch,owner=read();
    needsStart=false;
    if((linked&&!paired())||conflict){
      conflict=true;
      await task(fetchHead);
    }else{
      const base=paired()?linked.rev:0;
      await task(t=>put(t,base,false));
    }
    if(!active(token)||owner!==read())return;
    if(!conflict&&!automatic())needsStart=true;
    if(!role)friends();
  }
  function changed(account){
    epoch++;busy=false;loading=false;user=account;cloud=undefined;conflict=false;slot=0;mode='main';setNotice();
    role=null;lastProgress=undefined;needsStart=usable();retryAt=next=0;
    socialObserver?.(null,connected()?'':'网络暂不可用，恢复后将自动连接。',usable());
    render();
    if(!usable()){
      if(!user&&visible())refresh();
      return;
    }
    if(canStart())return startRole();
    if(read().sex&&!canSave()){
      setNotice(errors['save/local'],true);
      socialObserver?.(null,'本机无法保存角色，请先检查浏览器存储。');
      render();
    }
    if(visible())return task(fetchHead);
  }
  async function init(){
    if(client||loading)return;
    loading=true;setNotice();render();
    try{
      client=await load();
      client.watch(changed);
    }catch(e){client=null;loading=false;report(e);render();socialObserver?.(null,notice)}
  }
  function bind(rev){
    retryAt=0;next=Date.now()+every;
    return link({uid:user.uid,rev,created:read().created,auto:true});
  }
  async function put(token,base,manual){
    try{return await upload(token,base,manual)}
    catch(e){
      if(active(token))retryAt=next=Date.now()+retry;
      throw e;
    }
  }
  async function upload(token,base,manual){
    if(!canStart())fail('save/busy');
    const state=read(),mark=progress(state);
    const payload=G.packSave(JSON.stringify(state)),uid=user.uid,created=state.created;
    if(!parse(payload))fail('save/incompatible');
    const result=await client.write(uid,base,payload);
    if(!active(token)||user?.uid!==uid||read().created!==created||!canSave())return;
    const resolved=conflict;
    cloud=result;conflict=false;needsStart=false;lastProgress=mark;
    if(!bind(result.revision))setNotice('上传成功，浏览器未保存同步设置。',true);
    else setNotice('已上传至云端 · 第 '+result.revision+' 版');
    if(manual&&(resolved||role!==read()))friends();
    if(manual&&!visible())notify('云端存档已更新');
    return true;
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
    linked=null;needsStart=false;slot=0;conflict=historical;
    lastProgress=progress(copy);
    apply(copy);
    if(!historical)bind(cloud.revision);
    else protect();
    friends();
  }
  function handle(action,id){
    if(action==='open'){
      popup('云端存档','','cloud');
      if(!busy)refresh();
      render();return;
    }
    if(!visible()||busy)return;
    if(action==='login'&&client&&!user&&connected()&&authorized)return task(()=>client.login());
    if(action==='logout'&&user)return task(()=>client.logout());
    if(action==='refresh')return refresh();
    if(action==='now'&&mode==='main'&&automatic()&&cloud?.revision===linked.rev){
      return task(token=>put(token,linked.rev,true));
    }
    if(action==='undo'){mode='undo';slot=0}
    if(action==='back'){mode='main';slot=0}
    if(action==='confirm'){
      const op=mode;
      mode='main';
      if(op==='upload'&&usable()&&cloud!==undefined)return task(token=>put(token,cloud?.revision??0,true));
      if(op==='undo'||(op==='download'&&usable()&&cloud))return task(token=>receive(token,op==='undo'));
    }
    if(usable()&&cloud!==undefined){
      if(action==='upload'&&read().sex&&(!cloud||parse(cloud.payload))){mode='upload';slot=0}
      if(action==='download'&&cloud){mode='download';slot=0}
      if(action==='history'&&cloud?.history.length)mode='history';
      if(action==='past'&&cloud?.history[id-1]){slot=id;mode='download'}
    }
    render();
  }
  function protect(){
    link({review:true});
    conflict=!!user&&!!read().sex;
  }
  function unlink(){
    epoch++;busy=false;mode='main';slot=0;lastProgress=undefined;
    role=null;needsStart=usable();retryAt=next=0;
    protect();
    socialObserver?.(null,'',usable());
    render();
  }
  // Compare with the snapshot actually sent, including the very first save.
  function progress(s){
    return {gate:(s.gate?.failures||0)*2+(s.gate?.stock||0),realm:G.realm(s.lv),relics:G.divineCount(s),partners:s.bonds?.partners?.map(p=>p.id).join(',')||''};
  }
  function advanced(){
    if(!lastProgress)return false;
    const now=progress(read());
    return now.gate!==lastProgress.gate||now.realm>lastProgress.realm||now.relics>lastProgress.relics||now.partners!==lastProgress.partners;
  }
  function saved(){
    const s=read();
    if(!s.sex||!usable())return;
    if(needsStart){
      if(Date.now()>=next&&(!visible()||mode==='main'))startRole();
      return;
    }
    if(!automatic()||busy||!canStart()||(visible()&&mode!=='main'))return;
    const now=Date.now();
    if(now<retryAt||(now<next&&!advanced()))return;
    const base=linked.rev;
    task(token=>put(token,base,false));
  }
  function network(){
    if(!client){if(connected())init();return}
    if(!loading)changed(user);
  }
  root.addEventListener('offline',network);
  root.addEventListener('online',network);
  const social={
    watch(fn){socialObserver=fn},
    retry(){if(!client)return init();if(usable())friends();else if(connected())changed(null)},
    login:()=>client.login(),logout:()=>client.logout(),
    canPublish:()=>usable()&&!conflict&&canSave(),
    store:uid=>client.social(uid),status,review:()=>handle('open')
  };
  return {start:init,handle,saved,status,unlink,social,get busy(){return busy||loading}};
}
root.YunCloud={create};
})(window);
