// Hand-drawn UI sigils for slots 4–9. Rebuild from game root with
// node scripts/relic-emblems.mjs. No network requests or runtime SVG parsing.
import sharp from 'sharp';
const ellipse=(x,y,rx,ry,fill,stroke='none',width=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const ring=(r,fill,stroke='none',width=1)=>ellipse(50,50,r,r,fill,stroke,width);
const radial=(n,pattern)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+360*i/n+' 50 50)">'+pattern+'</g>').join('');
const metal='url(#metal)',jade='url(#jade)',sky='url(#sky)',fire='url(#fire)',dark='#59371e',gold='#ffd988',black='#122e36';
const rim=r=>ring(r,'none',dark,3)+ring(r,'none',metal,2);
const star=(x,y,size)=>'<path transform="translate('+x+' '+y+') scale('+size+')" d="M0-1 Q.1-.1 .7 0 Q.1.1 0 1 Q-.1.1-.7 0 Q-.1-.1 0-1" fill="#fffbd8"/>';
const tassel=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-2 5q0 8-4 15l10 3Q2 12 2 5Z" fill="#b43122" stroke="#733424"/><path d="M0 6-4 19M0 6-1 21M1 6 2 21" stroke="#ffb552" stroke-width=".65"/>${ellipse(0,2,3,4,metal,dark)}${ellipse(0,-2,2.4,2.4,jade,dark,.8)}</g>`;
const compass=`
  ${ring(38,metal,dark,1.5)}${ring(34,black,dark)}
  ${radial(36,'<path d="M50 13v5" stroke="#f1ca7b" stroke-width="1.4"/>')}
  ${ring(30,sky,gold)}${ring(23,'none','#a4eee8',.5)}
  ${radial(8,'<path d="M50 15 54 23 50 20 46 23Z" fill="url(#metal)" stroke="#a36835"/>')}
  <path d="M25 40 36 43 42 35 55 38 61 49 70 52 75 48M32 65 43 62 45 53M62 66 69 60" fill="none" stroke="#80d7cb" stroke-width="1.2"/>
  ${[[25,40],[36,43],[42,35],[55,38],[61,49],[70,52],[75,48],[32,65],[43,62],[45,53],[62,66],[69,60]].map(([x,y])=>ellipse(x,y,1.5,1.5,'#fff6b1')).join('')}
  <g transform="rotate(29 50 50)"><path d="M50 14 57 50 50 86 43 50Z" fill="url(#metal)" stroke="#ffc25e"/><path d="M50 14v36h7ZM50 86V50h-7Z" fill="#b84922"/></g>
  ${ring(8,metal,dark)}${ring(5,jade,dark)}${ring(2,'#bffffb')}${star(48,47,7)}${star(72,31,4)}${star(20,45,5)}`;
const caseBox=`
 <path d="M14 34 50 17 86 31V69L51 86 14 72Z" fill="url(#wood)" stroke="#34251b" stroke-width="2"/>
 <path d="M14 34 50 17 86 31 51 48Z" fill="url(#jade)" stroke="#f8cb73" stroke-width="2"/>
 <path d="M14 47 51 61 86 44V70L51 86 14 73Z" fill="#143b36" stroke="url(#metal)" stroke-width="3"/>
 <path d="M16 38 51 51 85 35M16 45 51 58 85 42M19 51v20l28 10V63ZM81 50v19L55 80V62Z" fill="none" stroke="#d7a553" stroke-width="1.2"/>
 <g transform="translate(0 9) skewY(-2)"><path d="M23 26 49 14 78 25 51 37Z" fill="#1f4745" stroke="#fad780"/>${ellipse(50,25,13,6,metal,dark)}${ellipse(50,25,8,4,jade,dark)}</g>
 <path d="M13 34 20 37V50L13 47ZM86 31 79 34V48L86 45ZM44 46 51 49 58 45V64L51 70 44 65Z" fill="url(#metal)" stroke="#8f5a2b"/>
 ${ellipse(51,58,5,6,'#6d4021','#ffdc79')}${ellipse(51,58,3,4,jade)}${star(49,56,5)}
 <path d="M24 67 31 60 40 71 33 76ZM60 68 68 57 75 60 68 71Z" stroke="#eabe62" fill="#bf873a" stroke-width="1.4"/>${tassel(72,61)}`;
const candle=`
 ${ellipse(50,80,19,7,metal,dark,1.4)}
 <path d="M33 79Q48 73 44 60H56Q52 73 67 79Q50 88 33 79Z" fill="url(#metal)" stroke="#764321"/>
 ${ellipse(50,70,9,4,jade,dark)}${ellipse(50,64,13,5,metal,dark)}
 <path d="M21 49Q50 83 79 49Z" stroke="#6a4623" stroke-width="2" fill="url(#jade)"/>
 ${ellipse(50,49,30,8,metal,dark)}${ellipse(50,49,25,6,'#823823','#f8d069')}
 <path d="M50 54C24 51 35 28 40 24Q35 40 43 39Q39 24 55 7C51 25 72 26 60 40Q69 39 65 27C80 50 58 53 50 54Z" fill="url(#fire)" stroke="#ad4319"/>
 <path d="M50 52C32 45 51 40 50 22Q69 40 50 52" fill="#ffe568"/><path d="M50 51C44 49 51 40 52 33Q60 46 50 51" fill="#fffbdc"/>
 <path d="M50 65Q32 66 19 40Q34 47 50 65Q66 47 81 40Q69 66 50 65Z" fill="url(#metal)" stroke="#815322"/>${ellipse(50,59,6,6,metal,dark)}${ellipse(50,59,4,4,'#b52d16')}${star(49,57,4)}${star(44,42,8)}`;
const coin=`<g transform="rotate(-16 50 50) translate(2 0)">
 ${ring(31,'#8a5421',dark,2)}${ring(29,metal,'#ffe18b')}${ring(24,'#d69c4b','#784621',1.4)}
 ${radial(4,'<path d="M37 35 37 29 51 29 51 34 45 34M55 29 60 29 63 35" fill="none" stroke="#73411b" stroke-width="3"/><path d="M37 34V28H51V33H45M55 28H60L63 34" fill="none" stroke="#ffdf84" stroke-width="2"/>')}
 <path d="M36 36H64V64H36Z" fill="url(#metal)" stroke="#76451c" stroke-width="1.8"/><path d="M42 42H58V58H42Z" fill="#fff9e6" stroke="#6a3f22" stroke-width="2"/>
 ${star(35,23,8)}</g>`;
const coins=`<path d="M28 43Q40 8 61 11T81 33Q61 58 50 28T70 14" stroke="#98351d" stroke-width="3" fill="none"/>
 <g transform="translate(-7 4) scale(.79)">${coin}</g><g transform="translate(13 13) scale(.9)">${coin}</g>
 <path d="M62 55Q57 70 75 61" stroke="#be3320" stroke-width="4" fill="none"/>${tassel(72,64)}${star(75,45,6)}`;
const mirror=`<g transform="rotate(24 50 50)">
 <path d="M46 51 44 87Q50 94 56 87L54 51Z" fill="url(#jade)" stroke="#654820" stroke-width="2"/>
 ${ellipse(50,85,7,3,metal,dark)}${ellipse(50,70,8,4,metal,dark)}
 <g transform="translate(0 -10)">${ring(31,jade,dark,2)}${rim(29)}
 ${radial(8,'<path d="M48 23 45 19 50 14 55 19 52 23" fill="url(#metal)" stroke="#794c2d"/>')}
 ${ring(24,sky,gold,2)}
 <path d="M32 54Q50 35 68 54 50 67 32 54" fill="#a4e7ea" stroke="#fff9ba"/>${ellipse(50,52,7,9,jade,black)}${ellipse(50,52,2,7,black)}
 <path d="M28 44Q34 26 52 28L30 59Z" fill="#dbfffa9c"/><path d="M36 66 64 32 67 36Z" fill="#fff9eb6c"/>${star(38,39,8)}${star(50,49,4)}</g></g>`;
const paper=`<g transform="rotate(-16 48 51)">
 <path d="M48 5 72 8V71L57 80 47 66Z" fill="#be5328" stroke="#91321c" stroke-width="1.7"/><path d="M53 12 68 13V63H54Z" fill="none" stroke="#fdd177"/>
 <path d="M60 18V42L55 29M56 23H65L60 26M55 35 65 32 61 42" fill="none" stroke="#ffd06d" stroke-width="1.6"/>
 <path d="M41 36C21 26 37 7 48 12Q63 13 60 29L54 36 76 43 72 55 57 51 65 80 53 87 44 64 34 84 21 78 34 50 16 53 13 40Z" fill="url(#paper)" stroke="#86582e" stroke-width="1.7"/>
 <path d="M26 78 45 60 57 81 44 57 55 45 44 50 32 46 41 59Z" fill="#d6ad76"/>
 <path d="M18 39 47 47 73 42 48 49 44 65 42 48Z" fill="#b53926"/>
 ${ellipse(41,24,2,2,dark)}${ellipse(53,24,2,2,dark)}${ellipse(37,28,3,1.7,'#e49260')}${ellipse(56,28,3,1.7,'#e49260')}
 <path d="M44 29Q48 32 51 29" stroke="#973324" stroke-width="1.6" fill="none"/><path d="M41 49 49 38 53 51 46 56Z" fill="#c64423" stroke="#7f291d"/>${star(47,46,5)}</g>`;
const gradient=(id,colors)=>`<linearGradient id="${id}" x1="0" x2=".62" y1="0" y2="1">${colors.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')}</linearGradient>`;
const svg=`<svg width="1152" height="768" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg"><defs>
${gradient('metal','835022 ffe597 b36e29 ffeaa7 d49344 613314')}${gradient('jade','17353f 4b8d85 93deca 226456 1a3240')}
${gradient('sky','19243b 376478 457489 98dce0')}${gradient('wood','3a281d 90623a 43291c')}${gradient('fire','ffb01a db3a11 e96712 ffb520')}${gradient('paper','fffce6 f7dfb6 eac99a fdf4dc')}
</defs><g stroke-linejoin="round" stroke-linecap="round">${[compass,caseBox,candle,coins,mirror,paper].map((item,i)=>`<g transform="translate(${i%3*100} ${Math.floor(i/3)*100})">
  ${ellipse(50,89,24,2.5,'#6a514822')}${ellipse(50,89,14,2,'#6d514722')}
  <path d="M12 61Q-1 52 19 44T19 34M83 33Q100 34 86 43T84 57M10 64Q6 56 24 57" fill="none" stroke="#6b939240" stroke-width="1.8"/>${item}</g>`).join('')}</g></svg>`;
await sharp(Buffer.from(svg)).resize(576,384).webp({quality:94,effort:6}).toFile('art/relic-emblems-v1.webp');

// A separate sheet keeps spirit costumes off the network until a preview
// or the first successful transfiguration. Each spirit has an individual
// silhouette, crown, garment, mandala and star seal.
const spirits=[
  ['245076','87cee8','fff4bd', 'M50 4 54 22 46 22ZM38 13 47 22 40 24ZM62 13 53 22 60 24Z',0],
  ['276763','9edac3','ffea99', 'M49 22Q38 27 35 10Q44 12 47 17L50 6 54 17Q61 10 65 11Q61 26 49 22',1],
  ['674317','dc8935','ffdc6c','M36 23 33 8 44 16 50 4 56 16 67 8 64 23Z',2],
  ['32285d','9e8dd0','eee2fb','M36 24Q38 9 28 8Q42 3 45 18L50 7 55 18Q59 4 72 8Q61 11 64 24Z',3],
  ['243d73','62cddf','ffe484','M35 22 50 1 65 22 58 19 50 10 42 19Z',4],
  ['694329','be774b','94f6e3','M39 23 37 13 43 9 50 16 57 9 63 13 61 23Z',5],
  ['892622','f77b34','ffeb97','M36 22Q41 14 35 8L46 15Q45 9 51 2Q47 11 55 15L66 7 62 22Z',6],
  ['652c12','e5a12e','fff4b0','M31 19 22 8 38 11 42 17 50 8 58 17 62 11 78 8 69 19Z',7],
  ['423378','b8ace9','80ffff','M36 24Q27 19 34 4Q34 21 51 16Q65 17 66 4Q74 19 64 24Z',8],
  ['9e3930','f5ac7b','ffedd3','M35 24 38 5 62 5 65 24Z',9]
];
// Each incarnation carries the actual relic. Reuse the six new drawings,
// then add the first four silhouettes in the same miniature scale.
const sparkSword=`<g transform="rotate(24 50 50)"><path d="M46 6 55 22V66H39V22Z" fill="#c8f0fc" stroke="#253662" stroke-width="3"/>
   <path d="M46 6V65H54V25" fill="#5ab9eb"/><path d="M44 90V67H25L20 58 46 61 72 54 66 65 51 67V90Z" fill="${metal}" stroke="#6a451b" stroke-width="2"/>
   ${ellipse(47,65,7,7,'#67c7ff','#163b5b',2)}${star(44,60,10)}</g>`;
const kettle=`<path d="M33 68V95H19V56Q0 54 8 22L21 24V40H80L78 22H91Q96 55 81 59V95H68V67Z" fill="${metal}" stroke="#673924" stroke-width="4"/>
    ${ellipse(50,53,35,31,jade,dark,3)}${ellipse(50,32,38,11,metal,dark,3)}${ellipse(50,19,9,11,metal,dark,2)}
    <path d="M25 62 50 47 75 62 50 72Z" fill="${metal}"/>`;
const pagoda=`<path d="M50 4 73 84H27Z" fill="#7e3719" stroke="#882008" stroke-width="4"/>
    ${[1,2,3,4].map(k=>'<path transform="translate(50 '+(k*18)+') scale('+(.5+.12*k)+')" d="M-43 3Q-6 3 0-15Q6 3 43 3L35 10H-35Z" fill="url(#metal)" stroke="#683017" stroke-width="3"/>').join('')}`;
const banner=`<path d="M20 93V5H25V93Z" fill="${metal}" stroke="#452315" stroke-width="3"/>
    <path d="M23 7 82 13 90 70 75 58 52 66 23 56Z" fill="url(#robe3)" stroke="${gold}" stroke-width="4"/>
    <path d="M30 41Q70 22 57 35T78 39" fill="none" stroke="#fffcb2" stroke-width="6"/>`;
const props=[sparkSword,kettle,pagoda,banner,compass,caseBox,candle,coins,mirror,paper];
function portrait(i){
  const hair=['#263854','#192631','#71452c','#bcb5ed','#44435e','#6b4034','#773720','#27313d','#ceeafa','#623b42'][i];
  const sideLocks=i===0||i===3||i===4||i===8;
  const buns=i===1||i===9;
  const brows=i===2||i===6?'M38 33 46 36M54 36 62 33':'M39 34 45 34M55 34 61 34';
  const mouth=['M48 43H52','M47 43Q50 46 53 43','M47 45 50 44 53 45','M47 43Q50 45 53 42','M49 43H51',
    'M47 43Q50 47 53 43Z','M47 42Q50 48 53 42Z','M46 43Q50 47 54 43','M47 44Q50 46 53 44','M48 43Q50 47 52 43Z'][i];
  const eyes=[43,57].map((cx,j)=>[1,7,8].includes(i)||j&&i===5?
    '<path d="M'+(cx-3)+' 39q3 -4 6 0" fill="none" stroke="#381b1a" stroke-width="1.7"/>':
    ellipse(cx,38,2.4,i===2?2:3.1,'#201826')+ellipse(cx-.4,36.7,.9,.9,'white')).join('');
  return `<g transform="rotate(${[-5,7,0,-5,0,-9,6,-4,-8,9][i]} 50 33)">
    ${buns?ellipse(34,23,9,9,hair,gold)+ellipse(66,23,9,9,hair,gold):''}
    ${ellipse(50,33,15,16,'url(#face)','#4c2d23',1.2)}
    <path d="${buns?'M34 37Q26 14 47 16Q73 14 66 37L59 29H41Z':sideLocks?'M29 56Q25 15 49 14Q74 16 69 59L62 34Q54 28 54 23Q48 33 37 32Z':'M34 42Q21 15 47 16Q75 12 67 42L60 30Q50 36 47 23Q42 32 36 32Z'}" fill="${hair}" stroke="#221830" stroke-width=".9"/>
    <path d="${brows}" stroke="#2b1821" stroke-width="1.5"/>
    ${eyes}${buns?ellipse(38,41,2.5,1.4,'#ed9e7c')+ellipse(62,41,2.5,1.4,'#ed9e7c'):''}
    <path d="${mouth}" fill="none" stroke="#a54e39" stroke-width="1.35"/>
    ${i===2?'<path d="M36 42 49 47 64 42 61 52 50 56 40 52Z" fill="#753e21"/>':''}
    ${i===5?ellipse(43,38,5,5,'none','#946734',1.8):''}
    ${i===9?'<path d="M47 17 54 18 53 34 46 33Z" fill="#ffee8b" stroke="#a42a1b"/><path d="M50 22V31L48 25H52" fill="none" stroke="#b44821"/>':''}
    </g>`;
}

const costumes=spirits.map(([c,d,h,hat,i])=>{
  const first='#'+c,light='#'+h;
  const body='url(#robe'+i+')',heavy=i===2||i===5||i===7;
  const wings=`<path d="${heavy?'M39 41 10 32 16 46 31 74 44 71Z':'M40 43Q17 37 9 22Q7 56 38 67Q21 64 10 56Q13 78 42 77Z'}" fill="${body}" stroke="${light}" stroke-width="1.3"/>
    <path d="M37 47Q21 43 16 36Q23 52 38 61M39 71 16 54" stroke="${light}" fill="none" stroke-width="1.1"/>
    <path d="M39 42Q31 46 19 76L27 80Q35 66 44 63" stroke="#46302b" fill="${body}"/>
    <path d="M19 73 30 77 28 82 17 78Z" stroke="#81552e" fill="${metal}"/>`;
  return `<g transform="translate(${i%5*100} ${Math.floor(i/5)*100})">
    ${ring(43,first,'#936927',1.3)}${ring(39,'none',light,.8)}
    ${radial(i%3+6,'<path d="M38 20 50 4 62 20 50 17Z" fill="'+light+'" opacity=".75"/>')}
    ${ring(32,'#'+d,light,1)}
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M33 41Q26 15 46 15Q71 11 68 39L77 68H24Z" fill="#191f2b" stroke="#101c29"/>
      ${wings}<g transform="translate(100) scale(-1 1)">${wings}</g>
      <path d="M40 43 60 43 65 54 58 62 74 86Q50 97 26 86L41 62 35 54Z" fill="${body}" stroke="#322739" stroke-width="1.4"/>
      <path d="M40 43 50 55 60 43 55 63 61 89Q50 93 39 89L45 63Z" fill="${light}"/>
      <path d="M38 48 55 61 43 87 48 65 35 53M61 47 41 63 39 58 58 44" fill="${first}" stroke="${light}" stroke-width=".9"/>
      <path d="M38 61Q50 65 62 61V67Q50 70 38 67Z" fill="url(#metal)" stroke="#63411e"/>
      ${ellipse(50,65,5,5,light,first)}${ellipse(50,65,3,3,body)}
      ${portrait(i)}
      <path d="${hat}" fill="url(#metal)" stroke="#64421d" stroke-width="1.1"/>
      <path d="M36 21Q50 16 64 21L62 25 50 23 38 25Z" fill="${body}" stroke="${light}"/>
      ${ellipse(50,22,4,5,first,light)}${star(50,22,4)}
      ${star(18,46,6)}${star(72,70,6)}${star(33,70,3)}
      <g transform="${i%2?'translate(100) scale(-1 1)':''}">
        <path d="M65 49Q83 66 81 77 69 81 61 66Z" fill="${body}" stroke="${light}" stroke-width="1.3"/>
        ${ellipse(74,70,5,5,'url(#face)',dark)}
        <g transform="translate(49 29) scale(.53)">${props[i]}</g>
      </g>
    </g></g>`;
});
const avatars=`<svg width="1600" height="640" viewBox="0 0 500 200" xmlns="http://www.w3.org/2000/svg"><defs>
  ${gradient('jade','17353f 4b8d85 93deca 226456 1a3240')}${gradient('sky','19243b 376478 457489 98dce0')}${gradient('wood','3a281d 90623a 43291c')}${gradient('fire','ffb01a db3a11 e96712 ffb520')}${gradient('paper','fffce6 f7dfb6 eac99a fdf4dc')}
  ${gradient('metal','936026 fff3b1 e8a239 845021')}${gradient('face','f0be92 ffe7c2 f8c297')}
  ${spirits.map(([c,d,h,,i])=>gradient('robe'+i,[h,d,c,d,c].join(' '))).join('')}
</defs>${costumes.join('')}</svg>`;
await sharp(Buffer.from(avatars)).resize(800,320).webp({quality:88,effort:5}).toFile('art/relic-spirits-v1.webp');
