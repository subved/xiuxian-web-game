// Isolated listening room. No game state or persistent preferences are read.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {create,scenes,cues}=window.YunSound,bus=create(),ids=Object.keys(scenes);
let selected='home',playing=false,started=false;
const settings={ambient:0,battle:0,ui:0,ding:68,music:47,sleep:false};
const state={sex:'female',quiet:false};
const sync=()=>bus.sync({state,view:'home',settings:{...settings,music:playing?settings.music:0},preview:selected});
function draw(){
  const song=scenes[selected];
  $('current').textContent=song.name+' · '+song.title;
  $('state').textContent=bus.info().miss?'当前设备无法播放':playing?(settings.music?'正在播放':'配乐已静音'):'点按播放';
  $('play').setAttribute('aria-label',playing?'停止背景音乐':'播放背景音乐');
  $('play').classList.toggle('on',playing);
  for(const button of $('tracks').children)button.setAttribute('aria-pressed',String(button.dataset.id===selected));
}
function enable(){started=true;bus.interact(false);sync();draw()}
$('play').onclick=()=>{playing=!playing;enable()};
for(const [label,voice,pic] of cues){
  const el=document.createElement('button');
  el.innerHTML='<i aria-hidden="true"></i>'+label;
  el.style.setProperty('--x',pic%4*100/3+'%');
  el.style.setProperty('--y',Math.floor(pic/4)*100/3+'%');
  el.onclick=()=>{
    enable();
    if(!settings.ding){$('state').textContent='提示音已静音';return}
    if(!bus.hit(voice,'ding',.77))return;
    el.classList.remove('ring');
    requestAnimationFrame(()=>el.classList.add('ring'));
  };
  $('chimes').append(el);
}
for(const id of ids){
  const song=scenes[id],el=document.createElement('button');
  el.innerHTML='<b>'+song.name+'</b><small>'+song.title+'</small>';
  el.dataset.id=id;el.onclick=()=>{selected=id;playing=true;enable()};
  $('tracks').append(el);
}
for(const id of ['music','ding']){
  $(id).oninput=e=>{
    settings[id]=Number(e.target.value);
    e.target.nextElementSibling.textContent=settings[id]+'%';
    if(started)sync();draw();
  };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)bus.pause();else if(started)sync()});
window.addEventListener('pagehide',()=>bus.pause());
window.addEventListener('pageshow',e=>{if(e.persisted&&started)sync()});
draw();
})();
