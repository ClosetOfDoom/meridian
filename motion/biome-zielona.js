// LAS ZIELONEJ: pradawny las strefy umiarkowanej. Opis biomu dla silnika lasu (forest-plan.js rozmieszczenie, forest.js rysowanie i kolizje).
// Cztery wyraźnie różne miejsca z dwóch pól szumu i odległości od wody:
//   STARODRZEW  (wiek 1): olbrzymy co ok. 45 j., przejrzyste wnętrze, dywany dzwonków i zawilców, ściółka, kłody z wykrotami, pniaki
//   GĘSTWINA    (wiek 0): brzozy, klony i jarzęby co ok. 11 j., leszczyna, orlica, zwarty podszyt
//   POLANA      (pole clearing z verdure.js, to samo co kroki, dźwięk i grunt): łąka, kwiaty łanami, samotne dęby, na skraju głóg i jarzębina
//   BRZEG WODY  (do 14 j. nad poziomem morza i wzdłuż strumienia): prześwit, brzozy, paprocie, wysoka trawa
import * as T from 'three';
import {random,tau} from './grove.js';
import {channel} from './green.js';
import {noise,clearing,landmarks,FALL} from './verdure.js';
const V=(...a)=>new T.Vector3(...a),S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export const KINDS=['dab0','buk0','lipa0','brzoza0','klon0','jarzab0','mlode0','mlode1','mlode2','kloda0','kloda1','glaz0','glaz1','pniak0','paproc0','paproc1','trawa0','trawa1','kwiat0','kwiat1','kwiat2','kwiat3','sciolka0','grzyby0','bluszcz0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
// wiek lasu: 0 gęstwina .. 1 starodrzew. Ten sam wzór w GLSL gruntu (WIEK, wstrzykiwany przez groundSkin w verdure.js)
const WI=190,W0=.40,W1=.54;
export const wiek=(b,d)=>S(noise(d.x*b.R/WI+b.seed*1.3,d.y*b.R/WI+4,d.z*b.R/WI),W0,W1);
export const WIEK=b=>`smoothstep(${W0},${W1},vdN(P/${WI}.+vec3(${(b.seed*1.3).toFixed(3)},4.,0.)))`;
const kwiaty=(d,R)=>noise(d.x*R/41+9,d.y*R/41,d.z*R/41+2),gatunki=(d,R)=>noise(d.x*R/150+2,d.y*R/150+7,d.z*R/150);
const SLABY={polnoc:'.34',gora:'.30',nasada:'.40'}; // brzoza: biała kora, mech tylko u nasady i w plamach
const opis=(k,i)=>({lv:i<K.mlode0?'big':i<K.paproc0?'small':i<=K.paproc1||i===K.bluszcz0?'floor':'tiny',
 typ:i<K.paproc0||i===K.sciolka0||i===K.grzyby0||i===K.bluszcz0?'drzewo':i===K.trawa0||i===K.trawa1?'runo':'ziele',
 mech:i===K.brzoza0?SLABY:i<K.paproc0&&!(i>=K.mlode0&&i<=K.mlode2), // porost: drewno i kamień, nie grzyby ani krzewy
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz1?'stoneLas':i===K.pniak0?'stumpLas':i<=K.paproc1?'fernLas':i<=K.trawa1?'grassLas':i<=K.kwiat3?'flowerLas':i===K.sciolka0?'litterLas':i===K.grzyby0?'shroomLas':'ivyLas'});
/* ——— miejsca: strumień z wodospadem, ruiny kręgu, pradawne dęby (landmarks w verdure.js) ——— */
const OBCE=[]; // odkrywalne miejsce (motion/miejsca.js); stoją z dala od strumieni, ruin i pradawnych dębów
const {cross}=channel(); // przebieg koryta: środek i półszerokość
function miejsca(b,ground,tide,wspolne){
 const R=b.R,lm=wspolne||landmarks(b,ground),memo=new Map(),q=V(),KR=220;
 // punkty orientacyjne w zasięgu wpływu: jedna lista na oczko ok. 220 j., więc wynik nie zależy od drogi bohatera
 function spots(d){let ax=0;for(let i=1;i<3;i++)if(Math.abs(d.getComponent(i))>Math.abs(d.getComponent(ax)))ax=i;
  const a=Math.abs(d.getComponent(ax)),i=(ax+1)%3,j=(ax+2)%3,N=R/KR,x=Math.floor(d.getComponent(i)/a*N),y=Math.floor(d.getComponent(j)/a*N),key=((ax*2+(d.getComponent(ax)<0?1:0))*4096+x+2048)*4096+y+2048;
  let l=memo.get(key);if(l===undefined){q.setComponent(ax,Math.sign(d.getComponent(ax))).setComponent(i,(x+.5)/N).setComponent(j,(y+.5)/N).normalize();l=lm.near(q,460);l=l.length?l:null;if(memo.size>4000)memo.clear();memo.set(key,l)}
  return l}
 const taka=c=>c.reczne??=c.kind==='giant'?[{d:c.n.clone(),k:K.dab0,sc:1.42+.16*(c.scale-3.1),x:c.yaw*50,z:c.scale*30}]:[];
 const ok=(l,d,c)=>{
  if(b.meadow&&d.distanceTo(b.meadow.n)*R<b.meadow.r)return c>3;
  if(l===OBCE)return !globalThis.F.miejsca.blocked(b,d,c>3?-6:c<2?14:0);
  if(lm.blocked(l,d,c>3))return false;
  if(c<2)for(const e of l)if(e.kind==='fall'){q.copy(d).applyMatrix4(e.rot??=new T.Matrix4().extractRotation(e.frame).invert()).multiplyScalar(R);if(q.z>-172&&q.z<168&&Math.abs(q.x-FALL[0])<(c?33:42))return false} // korony nad strumieniem, pnie dalej od brzegu
  return true};
 // rośliny należące do miejsca: bluszcz na kolumnach, paprocie i mech u podstaw, brzegi strumienia
 function ozdobyMiejsca(c){
  if(c.ozdoby)return c.ozdoby;const o=c.ozdoby=[],h=c.h??=lm.heightIn(c.frame),rnd=random(Math.imul(c.key.length+7,92821)^[...c.key].reduce((a,x)=>Math.imul(a,31)+x.charCodeAt(0)|0,b.seed)),east=V(),south=V();rnd();
  // układ miejsca -> kierunek, promień i obrót w układzie rośliny (jak w silniku: x wschód, z południe)
  const put=(k,x,z,s,yaw,dy=0,tilt=0,ys)=>{const d=V(x,R,z).transformDirection(c.frame);east.set(0,1,0).cross(d).normalize();south.copy(east).cross(d);const f=V(Math.sin(yaw),0,Math.cos(yaw)).transformDirection(c.frame);o.push({d,k,r:ground(b,d)+(ys===undefined?dy:ys-h(x,z)),s,yaw:Math.atan2(f.dot(east),f.dot(south)),tilt})};
  if(c.kind==='ruin'){
   for(let i=0;i<8;i++){const a=i*tau/8,x=22*Math.sin(a),z=22*Math.cos(a),full=[1,1,.45,.8,1,1,.3,.62][i];
    for(let j=0;j<(full>.7?3:2);j++){const g=a+j*2.1+rnd()*.8,s=(.72+.34*rnd())*(full<.5?.62:1);put(K.bluszcz0,x+1.52*Math.sin(g),z+1.52*Math.cos(g),s,g,.3)}
    for(let j=0;j<5;j++){const g=rnd()*tau,r=2.2+rnd()*2.4;put(j%4===3?K.grzyby0:j%2?K.paproc0:K.paproc1,x+r*Math.sin(g),z+r*Math.cos(g),.55+rnd()*.55,rnd()*tau,-.1)}}
   for(let i=0;i<4;i++){const g=i*1.57+.4;put(K.bluszcz0,1.42*Math.sin(g),1.42*Math.cos(g),.8+.3*rnd(),g,1.6)}
   for(let i=0;i<34;i++){const g=rnd()*tau,r=6+rnd()*13;put([K.trawa0,K.kwiat1,K.trawa0,K.paproc0,K.kwiat0][i%5],r*Math.sin(g),r*Math.cos(g),.6+rnd()*.5,rnd()*tau,-.1)}
   for(let i=0;i<7;i++){const g=rnd()*tau,r=27+rnd()*10;put(i%2?K.glaz1:K.mlode0,r*Math.sin(g),r*Math.cos(g),.6+rnd()*.5,rnd()*tau,-.5)}
  }else if(c.kind==='fall'){
   for(let z=-104;z<130;z+=2.2){const [mid,wd]=cross((z+107)/240);
    for(const s of [-1,1]){const x=mid+s*(wd+.9+rnd()**1.6*8),t=rnd();if(Math.abs(z-20)<9&&rnd()<.7)continue; // bród zostaje odsłonięty
     put(t<.34?K.paproc0:t<.52?K.trawa1:t<.70?K.trawa0:t<.80?K.kwiat3:t<.90?K.paproc1:K.kwiat1,x,z,.7+rnd()*.7,rnd()*tau,-.12)}}
   for(let i=0;i<26;i++){const g=rnd()*tau,r=22+rnd()*13;put(i%3?K.paproc0:K.paproc1,FALL[0]+r*Math.sin(g),FALL[1]+14+r*.55*Math.cos(g),.9+rnd()*.7,rnd()*tau,-.15)}
   // urwisko (tools/assets/las urwisko): brzozy i krzewy na wierzchu, bluszcz i paprocie na ścianach, głazy i leszczyna u stóp
   {const Y0=h(...FALL),X=FALL[0],Z=FALL[1];
    for(const [x,z,k,s,y] of [[-13,-5,K.brzoza0,.40,37.2],[11.5,-10,K.brzoza0,.34,37.2],[15,1,K.jarzab0,.52,36.6],[-22,-7,K.jarzab0,.46,30.6],[-10,5,K.mlode0,.85,36.8],[9.5,6,K.mlode1,.95,36.8],[-15,-13,K.mlode2,.9,36.8],[22,-6,K.mlode0,.9,30.4],[-26,-3,K.mlode1,.8,30.4]])put(k,X+x,Z+z,s,rnd()*tau,0,0,Y0+y);
    for(let i=0;i<34;i++){const g=rnd()*tau,r=8+rnd()*11;put([K.paproc0,K.trawa0,K.paproc0,K.trawa1,K.kwiat3][i%5],X+r*Math.sin(g),Z-4+r*.8*Math.cos(g),.7+rnd()*.6,rnd()*tau,0,0,Y0+36.9)}
    for(let i=0;i<30;i++){const s0=i%2?1:-1,g=s0*(.42+1.35*rnd()),side=Math.abs(g)>1.05,rr=side?29.2-3.2*Math.abs(Math.abs(g)-1.55):23.4,y=2+rnd()*(side?20:27),q=rr-.07*y;put(K.bluszcz0,X+q*Math.sin(g),Z+q*Math.cos(g)-(side?2.5:0),.7+rnd()*.6,g,0,0,Y0+y)}
    for(let i=0;i<9;i++){const g=(i%2?1:-1)*(.62+i*.13);put(i%3===2?K.mlode0:K.glaz0,X+(29+rnd()*4)*Math.sin(g),Z+(27+rnd()*4)*Math.cos(g),i%3===2?.8:.5+rnd()*.45,rnd()*tau,-.8)}}
  }else for(let i=0;i<30;i++){const g=i*2.4+rnd(),r=(9+rnd()*13);put([K.paproc0,K.kwiat0,K.paproc0,K.grzyby0,K.kwiat1][i%5],r*Math.sin(g),r*Math.cos(g),.8+rnd()*.7,rnd()*tau,-.12)}
  return o}
 return {lm,local:d=>globalThis.F?.miejsca?.blocked(b,d,70)?OBCE:spots(d),ok,anchors:l=>l.flatMap(taka),reczne:d=>(spots(d)||[]).flatMap(taka),runo:()=>true,ozdoby:d=>(spots(d)||[]).flatMap(ozdobyMiejsca),sites:[]}
}
export const ZIELONA={id:'zielona',grupa:'lasZielonej',horyzont:0x9cc3c0,kinds:KINDS,K,opis:KINDS.map(opis),
 mech:{polnoc:'.62',gora:'.46',nasada:'.42'},
 dziura:['4.8','4.3','.84,.96','1.,1.07'], // krzewy są tu przechodnie: liście, w które wszedł bohater, rozpływają się także tuż przy nim, a kłoda pod nogami zostaje
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.paproc0,trawa:K.trawa0,ciche:[K.sciolka0],pasmoRuna:k=>k>=K.trawa0&&k<=K.grzyby0,
 zasieg:(i,I)=>i<K.paproc0?I.zasieg+2:Math.max(4.2,I.H*1.1),cap:{big:[28,70,260],small:[60,120,300],floor:[420,1400],tiny:[520,1700]},cien:i=>i<3?50:150,
 // kolizje: pień < 6 (fala miecza i kamera przechodzą obok), pradawny dąb (skala ≥ 1,3) jest ścianą ≥ 6
 pien:(k,I,s)=>s>1.3?Math.max(6.05,I.r*s):Math.min(5.9,I.r*s*1.04),cokol:[6.4,4.7,5.5],
 klodaZ:(k,u,I)=>.35*I.r*Math.sin((u+.5)*3.2+(k===K.kloda0?81:82)),kamien:(k,I,s)=>k===K.pniak0?[I.cokol*s,I.H*s]:[I.r*s*.92,I.H*s*.86],
 gaj:{k:6,skala:.64},
 pola:b=>({glade:d=>clearing(b,d),wet:d=>1-wiek(b,d)}),miejsca, // drugie pole silnika (w) = młodość lasu
 //        olbrzymy, średnie, młode i krzewy, kłody, głazy i pniaki
 warstwy:[{step:30,r:40,c:0,salt:11},{step:10,r:11.5,c:1,salt:23},{step:9,r:7,c:2,salt:37},{step:46,r:34,c:3,salt:53},{step:24,r:13,c:3,salt:71}],
 zostaje(l,g,w,p){const st=1-w,skraj=S(g,.12,.45)*(1-S(g,.6,.95));
  return l===0?(g>.82?p<.10:g<.42&&p<.10+.88*S(st,.35,.75)):l===1?p<(.93-.80*st)*(1-S(g,.30,.72))+.20*skraj:l===2?p<.10+.40*w*(1-g)+.42*skraj:l===3?p<(.22+.50*st)*(1-S(g,.4,.8)):p<.20+.26*st+.08*g},
 odReki:l=>l===0?62:l===1?26:12,odOlbrzyma:[0,17,10,14,10],odsun:[0,19,13,0,14],nadWoda:[9,3,2,3,1.6],spadek:[.50,1.0,1.15,.26,1.0],klodaOd:[13,6],
 gatunek(l,o,r,sl,h,b){const R=b.R;
  if(l===0){const z=gatunki(o.d,R)+(o.t-.5)*.16,k=o.g>.6?K.dab0:z<.44?K.buk0:z<.58?K.dab0:K.lipa0;return [k,r-.7-sl*3.4,(o.g>.6?.92:.82)+.30*o.s,(o.t-.5)*.05]}
  if(l===1){const z=gatunki(o.d,R*1.9),k=h<16||o.g>.35?(o.t<.62?K.brzoza0:K.jarzab0):z+(o.t-.5)*.35<.5?K.klon0:o.t<.80?K.brzoza0:K.jarzab0;return [k,r-.35-sl,.74+.42*o.s,(o.t-.5)*.10]}
  if(l===2)return o.g>.88&&o.t<.7?null:[o.g>.28?(o.t<.55?K.mlode1:o.t<.8?K.mlode0:K.mlode2):o.t<.60?K.mlode0:K.mlode2,r-.2-sl*.4,.72+.6*o.s,(o.t-.5)*.12];
  return o.t<.34?[K.glaz0,r-.55-sl,.42+.72*o.s*o.s,(o.t-.17)*.7]:o.t<.70||o.g>.5?[K.glaz1,r-.4-sl,.55+.8*o.s*o.s,(o.t-.5)*.3]:[K.pniak0,r-.15-sl*1.4,.62+.5*o.s,(o.t-.85)*.2]},
 kloda(o){const k=o.w<.5?(o.t<.7?0:1):(o.t<.25?0:1);return {k:K.kloda0+k,len:k?9.5:17,s:.84+.30*o.s,glebiej:k?.2:.45}},
 reka:(a,r)=>[a.k,r-1.6,a.sc,(a.x*7.3+a.z)%tau],
 gestosc:12,nadWodaRuno:1.3,
 podszyt(d,q,t,s,g,w,R,b,h){
  const cl=noise(d.x*R/17+3,d.y*R/17,d.z*R/17),lush=S(cl,.34,.62),fl=kwiaty(d,R),st=1-w;let k=-1,sc=1,off=.1,cls=5;
  if(h<9&&g<.9&&q<.62){k=q<.24*(.5+lush)?K.paproc0:t<.55?K.trawa1:K.trawa0;sc=.75+.65*s;return {k,sc,off,cls,t}} // brzeg wody
  if(g>.42+.16*(t-.5)){ // polana: łąka, kwiaty łanami
   if(q<.10+.40*S(fl,.52,.64)){k=fl>.60||t<.5?(noise(d.x*R/27,d.y*R/27+3,d.z*R/27)>.5?K.kwiat2:K.kwiat3):K.trawa1;sc=.78+.5*s}
   else if(q<.90){k=t<.10+.42*S(cl,.46,.62)?K.trawa1:K.trawa0;sc=.70+.65*s}
   else return null}
  else{
   const dywan=st*S(fl,.53,.60),bialy=st*(1-S(fl,.33,.40));
   if(q<.60*dywan){k=K.kwiat0;sc=.75+.5*s}                                            // dywan dzwonków w starodrzewie
   else if(q<.22*bialy*(.35+.65*lush)){k=K.kwiat1;sc=.50+.35*s}                                       // zawilce
   else if(q<.10+(.14+.38*w)*lush){k=w>.5?(t<.55?K.paproc1:K.paproc0):t<.8?K.paproc0:K.paproc1;sc=.58+.62*s*(.6+.5*lush);cls=4} // paprocie, w gęstwinie orlica
   else if(q<.42+.10*w){k=K.trawa0;sc=.55+.5*s}
   else if(q<.62+.12*st){k=K.sciolka0;sc=.75+.8*s;off=.02}
   else if(q>.985-.010*st){k=K.grzyby0;sc=.6+1.1*s*s;off=.05}
   else return null}
  return {k,sc,off,cls,t,plasko:k===K.sciolka0}},
 wokol:{skala:o=>.82+.30*o.s,ile:sc=>sc>1.3?13:9,daleko:(sc,l)=>(6.4+l*5.5)*sc,los:()=>true,
  roslina(q,sc,a,rr){const kind=[K.paproc0,K.grzyby0,K.kwiat1,K.paproc0,K.sciolka0][q%5];return [kind,kind===K.sciolka0?.02:.1,.6+rr()*.6,rr()*tau]}}};
