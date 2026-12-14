/* 云岫问仙 · 丝竹合奏
 * Melodic source: J. A. van Aalst, Chinese Music, Shanghai, 1884,
 * printed pp. 19, 27–30, 44 (Cornell scan cu31924067290001).
 * Public-domain excerpts. The harmony, phrasing, orchestration and forms
 * below are arrangements for the game. No recorded performances are used.
 */
(function(root){
'use strict';
// The digits give sixteenth-note durations. A and a are an octave apart.
// The last rest in flower and the rests around the ballad pickup leave room
// for the last instrument to decay before the next movement.
const book={
  flower:['鲜花',-5,
    'A4 A2 c2 d2 B1 B1 d2 | c6 d2 A4 c4 | A4 A2 c2 d2 B1 B1 d2 | c6 d2 A4 c4 | A4 c4 c4 d2 B2 | c6 d2 A4 c4 | c4 A4 G2 c1 A1 F4 | F6 G2 F4 _4 | A8 F4 G4 | c6 d2 c4 _4 | G8 A2 G2 F2 D2 | D8 F8 | G4 A2 D2 c6 B2 | d2 c2 A2 G2 c8 _4',
    'C D C Am C D Em C Am D C Am Am F F C Am Dm Em C Dm G Dm F G D G C'],
  ballad:['十二重楼',-7,
    'e4 g4 | d6 B2 A4 B4 | d8 e2 d2 e2 a2 | d2 e2 d2 c2 A2 G2 A2 c2 | d8 g6 g2 | d6 c2 A4 c4 | d4 _2 e2 a4 e2 _2 | d8 a2 e2 a2 e1 d1 | c8 d3 c1 A2 c2 _8',
    'F C Am Em G F Dm C Am G F C Dm Em G F Dm F'],
  north:['妈妈好明白',-5,
    'd3 f1 d2 c2 | A2 A2 c2 _2 | d3 f1 d2 c2 | A6 _2 | A4 f4 | d3 e1 d2 c2 | d4 d2 F2 | G4 G2 F2 | A2 G2 A2 c2 | d2 f2 d2 c2 | A4 A2 c2 | A4 A2 G2 | F2 G2 A2 c2 | A2 G2 F2 G2 | D3 D1 D2 C2 | D4 _4 | F6 A2 | G4 F4 | A2 G2 A2 c2 | A2 G2 F2 G2 | D3 D1 D2 C2 | D4 _4',
    'Am Em F C Am G F Dm C Am Em G F C Am Am F Dm Em G Am Am'],
  welcome:['迎神',0,'A c d e A G e d | c d G e A G e e','Am F C G C Em Am C'],
  offering:['初献',0,'A c d e g c a g | d c g e c d e d | e c a e d d g d | A G c A c d c A',
    'Am F C G Dm Em F G C Am Dm G Am F C Am'],
  ritual:['亚献',0,'g e c d e g e a | e e d d c a g a | g e c d e d c A','C G Em Am C Dm F Am Em G Dm Am'],
  farewell:['彻馔',0,'A c d e a g a e | c a e g c d c a | e g a e e d c a | e g c a e d c A',
    'Am Dm G Am F Em Dm Am C Am G F Em F G Am']
};
const midi={C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74,e:76,f:77,g:79,a:81};
const scores={};
for(const [id,[name,shift,melody,harmony]] of Object.entries(book)){
  let beats=0;
  const notes=melody.split(/\s+/).filter(k=>k!=='|').map(k=>{
    const len=Number(k.slice(1)||4)/4;
    const note=[beats,k[0]==='_'?0:midi[k[0]]+shift,len];
    beats+=len;return note;
  });
  scores[id]={name,notes,beats,chords:harmony.split(' ')};
}
// The bass and inner voices use close inversions for small changes of register.
// The last pitch is an extension reserved for plucked ornaments.
const voicings={
  C:[36,55,60,64,74],Am:[45,52,57,60,67],F:[41,53,57,60,67],
  G:[43,55,59,62,69],Em:[40,52,55,59,69],Dm:[38,53,57,62,69],D:[38,54,57,62,69]
};
// Each entry is a movement of the medley, with a featured soloist. Later
// statements exchange the lead, phrasing, accompaniment and dynamics.
function suite(name,title,bpm,key,drive,form){
  const parts=form.split(' ').map(k=>k.split('/'));
  const duration=parts.reduce((n,[id])=>n+scores[id].beats,0)*60/bpm;
  return {name,title,bpm,key,drive,parts,duration};
}
const scenes={
  arrival:suite('入山','迎神 · 鲜花',68,2,0,'welcome/xiao ballad/zheng flower/yang ritual/qin welcome/zheng'),
  home:suite('洞府','十二重楼 · 鲜花',66,2,0,'ballad/zheng flower/xiao ritual/qin ballad/yang north/xiao flower/zheng ballad/qin'),
  study:suite('宗门','鲜花 · 初献',78,0,1,'flower/qin welcome/xiao ballad/yang offering/zheng flower/xiao ritual/yang north/qin'),
  travel:suite('秘境','北调 · 初献',99,2,2,'north/yang offering/xiao ballad/zheng flower/zheng north/xiao welcome/yang offering/zheng north/zheng ballad/xiao'),
  abyss:suite('幽境','亚献 · 北调',76,-2,1,'ritual/qin north/xiao farewell/zheng ritual/yang ballad/qin north/zheng offering/xiao ritual/qin'),
  boss:suite('首领','十二重楼 · 北调',116,0,3,'ballad/yang north/zheng offering/xiao farewell/yang north/xiao ballad/zheng offering/yang north/zheng'),
  trial:suite('试炼','初献 · 迎神',91,2,2,'offering/xiao welcome/zheng north/yang ritual/xiao ballad/zheng offering/yang welcome/xiao north/zheng'),
  thunder:suite('天劫','彻馔 · 亚献',122,-2,3,'farewell/zheng ritual/yang north/xiao offering/yang farewell/xiao ballad/zheng north/yang ritual/xiao offering/zheng')
};
const rolls=[
  [1,2,3,2,4,3,2,1],[2,1,3,2,1,3,4,3],[1,3,2,4,3,2,1,2],[3,2,1,2,4,2,3,2]
];
function arrange(id,index){
  const {key,drive,parts,bpm}=scenes[id],[theme,solo]=parts[index];
  const {notes,beats,chords}=scores[theme],events=[],sec=60/bpm;
  const strong=drive>1,offset=theme==='welcome'||theme==='ritual'||theme==='offering'||theme==='farewell';
  const play=(at,voice,pitch,len,level,pan=0)=>{
    events.push({at:Math.max(0,at*sec),voice,pitch:pitch?pitch+key:0,len:len*sec,level,pan});
  };
  // Breath at phrase boundaries. The melody is never generated at random.
  for(const [i,[at,n,len]] of notes.entries()){
    if(!n)continue;
    const phrase=Math.floor(at/8),onBeat=at%1===0;
    const answer=phrase%3===1&&at%8>=4;
    const voice=answer?(solo==='xiao'?'zheng':'xiao'):solo;
    const pitch=n-(offset&&(voice==='qin'||id==='abyss'||id==='thunder')?12:0);
    const touch=(onBeat?1:.82)*(1+.065*Math.cos(i*2.1))*(len<.5?.76:1);
    const start=at+(onBeat?0:.012)+.006*Math.sin(i*3.7);
    const breath=at+len>=beats||((at+len)%8===0);
    const tail=voice==='xiao'?len*(breath?.89:1.02):len+.38;
    play(start,voice,pitch,tail,(voice==='xiao'?.305:.54)*touch*(pitch>76?.83:1),answer?.2:-.09);
    // Light grace from the previous melody tone into long plucked notes.
    const prev=notes[i-1]?.[1];
    if(voice==='zheng'&&len>=1&&at>=2&&prev&&prev!==n&&Math.abs(prev-n)<=4&&i%3===0)
      play(start-.086,voice,pitch+prev-n,.09,.128,.11);
    // Sparse octave doubling and answering phrases, leaving the high end free.
    if((len>=1.5||at%8===0)&&pitch>=63){
      play(start+.027,voice==='qin'?'ruan':'qin',pitch-12,len+.8,.21*touch,.24);
    }
    if(len>=1&&at%8>=5&&phrase%2===0){
      play(start+.47,voice==='yang'?'zheng':'yang',pitch+(pitch<=69?12:0),.92,.14,.48);
    }
    if(strong&&len>=1.5&&voice!=='xiao'){
      for(let j=1;j<5;j++)play(start+.12*j,voice,pitch,.52,.20-.019*j,-.22);
    }
  }
  for(let i=0;i<chords.length;i++){
    const at=2*i,bar=i>>1,c=voicings[chords[i]],down=i%2===0;
    const still=(bar+index)%6===4,open=bar===0&&index===0;
    const roll=rolls[(index+Math.floor(bar/2))%rolls.length];
    const energy=still?.7:open?.78:bar%4===3?1.04:1;
    const backing=solo==='qin'?'zheng':'qin';
    play(at,'bass',c[0],1.97,(down?.35:.265)*energy,.02);
    if(strong&&!still)play(at+1.48,'ruan',c[1],.52,.19,-.22);
    // Sustained string voices expand under the solo without copying its rhythm.
    if(!still||down){
      for(const v of [1,3])play(at+.012*v,'silk',c[v],2.36,(v===1?.178:.13)*energy,v===1?-.39:.39);
      if((bar+index)%4===2)play(at+.06,'silk',c[2],2.32,.104,.03);
    }
    for(let j=0;j<4;j++){
      const k=roll[(down?0:4)+j];
      if((still||!strong&&bar%3===1)&&j%2===1)continue;
      if(!strong&&!down&&j===3&&bar%2===1)continue;
      const v=j===3&&strong?'yang':backing;
      play(at+j*.5+(j%2?.018:.007),v,c[k],1.25,(j===0?.219:k===4?.108:.148)*energy,j%2?.32:-.34);
    }
    if(down&&bar%4===0){
      for(let j=0;j<4;j++)play(at+j*.049,'zheng',c[1+j],1.72,.116+.012*j,.51);
    }
    if(drive&&(!still||down)){
      if(down||strong)play(at,'drum',0,0,(down?.29:.17)*energy);
      if(strong){
        play(at+1,'wood',0,0,drive===3?.145:.117,.3);
        if(!still)play(at+1.52,'silkBrush',0,0,.085,-.46);
        if(drive===3&&!down)play(at+(bar%2?1.48:.75),'drum',0,0,.218);
      }else if(!down&&bar%2===0)play(at+1,'wood',0,0,.097,.36);
    }
  }
  return {events:events.sort((a,b)=>a.at-b.at),duration:beats*sec};
}
root.YunOrchestra={scenes,scores,arrange};
})(typeof window==='undefined'?module.exports:window);
