// LAS LODOWEJ: tajga na skraju lodowców. Opis biomu dla silnika lasu (forest-plan.js, forest.js). Cztery krajobrazy z dwóch pól szumu i wysokości:
//   BÓR      ośnieżone świerki do 95 j. w kępach, limby, pod nimi igliwie, borówka, powalone pnie
//   ŚNIEŻNE POLE  (glade) otwarta biel z zaspami, kępami turzyc, kwiatami szronu; na skraju modrzewie w szronie i kosodrzewina
//   LODOWIEC (wet) goły lód: seraki, bryły, odłamki; bez drzew
//   BRZEG    (do 14 j. nad wodą) czerwone wierzby polarne, trawy
// Dolinę lodowca (motion/valleys.js) i miejsca (motion/miejsca.js) las omija.
import * as T from 'three';
import {tau} from './grove.js';
import {noise,clearing} from './verdure.js';
const S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export const KINDS=['swierk0','limba0','swierk1','modrzew0','swierk2','suchar0','mlode0','mlode1','mlode2','kloda0','kloda1','glaz0','glaz1','glaz2','borowka0','lodek0','zaspa0','trawa0','szron0','kwiat0','kwiat1','porost0','galazki0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
export const lodowiec=(b,d)=>S(noise(d.x*b.R/620+7,d.y*b.R/620+b.seed*.7,d.z*b.R/620),.60,.66);
const opis=(k,i)=>({lv:i<K.mlode0?'big':i<K.borowka0?'small':i<=K.zaspa0?'floor':'tiny',typ:i<K.borowka0||i===K.lodek0||i===K.zaspa0||i>=K.porost0?'drzewo':i===K.trawa0?'runo':'ziele',mech:i<=K.lodek0&&i!==K.borowka0&&i!==K.mlode2,
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz2||i===K.lodek0?'stoneLas':i===K.borowka0?'bushLas':i===K.trawa0?'grassLas':i===K.kwiat0||i===K.kwiat1||i===K.szron0?'flowerLas':'litterLas'});
// wspólne dla światów bez osad i bez ręcznych drzew: las omija dolinę i miejsca
export function omijaj(b,zapas=0){const F=globalThis.F,dol=b.dolina,W={d:1},M={m:1};
 return {lm:null,local:d=>{const m=F.miejsca?.blocked(b,d,70);return m||(dol&&d.dot(dol.n)>dol.near?W:null)},
  ok:(s,d,c)=>!(F.miejsca?.blocked(b,d,c>3?-6:c<2?14:zapas))&&!(dol&&F.vales.taken(b,d,c>3)),anchors:()=>[],reczne:()=>[],runo:()=>true,sites:[]}}
export const LODOWA={id:'lodowa',grupa:'lasLodowej',horyzont:0xa9c6e2,kinds:KINDS,K,opis:KINDS.map(opis),bezTrawy:true,zorza:true,
 mech:{snieg:true,polnoc:'.30',gora:'1.',nasada:'.55'},poswiata:'vec3(.06,.36,.62)',
 dziura:['4.8','4.3','.84,.96','1.,1.07'],
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.borowka0,trawa:K.trawa0,krzewy:[K.borowka0],naStok:{k:[K.zaspa0],spadek:.42,zamiast:K.szron0},ciche:[K.zaspa0,K.lodek0,K.porost0,K.galazki0],pasmoRuna:k=>k>=K.trawa0,
 zasieg:(i,I)=>i<K.borowka0?I.zasieg+2:Math.max(4.2,I.zasieg*1.2),cap:{big:[28,70,260],small:[60,120,300],floor:[420,1400],tiny:[520,1700]},cien:i=>i<3?50:150,
 pien:(k,I,s)=>Math.min(5.9,I.r*s*1.04),cokol:[4.0,5.2,3.5],
 klodaZ:(k,u,I)=>.35*I.r*Math.sin((u+.5)*3.2+(k===K.kloda0?81:82)),kamien:(k,I,s)=>[I.r*s*.92,I.H*s*.86],
 gaj:{k:6,skala:.70},
 pola:b=>({glade:d=>Math.max(clearing(b,d),lodowiec(b,d)),wet:d=>lodowiec(b,d)}),miejsca:b=>omijaj(b),
 warstwy:[{step:27,r:27,c:0,salt:11},{step:11,r:11.5,c:1,salt:23},{step:10,r:8,c:2,salt:37},{step:50,r:34,c:3,salt:53},{step:25,r:15,c:3,salt:71}],
 zostaje(l,g,w,p){const skraj=S(g,.10,.45)*(1-S(g,.65,.98));
  if(w>.4)return l===4?p<.62:l===2&&p<.04;
  return l===0?g<.45&&p<.82:l===1?p<.62*(1-S(g,.35,.75))+.22*skraj:l===2?p<.13+.30*skraj:l===3?p<.34*(1-g):p<.12+.08*g},
 odReki:()=>12,odOlbrzyma:[0,12,9,13,9],odsun:[0,14,12,0,12],nadWoda:[8,4,2,3,1.2],spadek:[.55,1.0,1.1,.26,1.0],klodaOd:[11,6],
 gatunek(l,o,r,sl,h,b){const R=b.R;
  if(l===0){const z=noise(o.d.x*R/170+2,o.d.y*R/170+7,o.d.z*R/170)+(o.t-.5)*.30;return [z>.60||h>330&&o.t<.5?K.limba0:z>.44?K.swierk0:K.swierk1,r-.5-sl*2.2,.74+.34*o.s,(o.t-.5)*.05]}
  if(l===1)return [o.g>.30?(o.t<.72?K.modrzew0:K.swierk2):o.t<.70?K.swierk2:o.t<.88?K.modrzew0:K.suchar0,r-.3-sl,.66+.60*o.s,(o.t-.5)*.10];
  if(l===2)return [h<14?(o.t<.7?K.mlode2:K.mlode0):o.g>.25?(o.t<.62?K.mlode0:o.t<.85?K.mlode1:K.mlode2):o.t<.62?K.mlode1:K.mlode0,r-.2-sl*.4,.70+.6*o.s,(o.t-.5)*.10];
  return o.w>.4?(o.t<.52?[K.glaz2,r-.9-sl*1.5,.55+1.25*o.s*o.s,(o.t-.26)*.3]:[K.glaz1,r-.6-sl,.5+.9*o.s*o.s,(o.t-.7)*.6]):[o.t<.80?K.glaz0:K.glaz1,r-.55-sl,.42+.85*o.s*o.s,(o.t-.4)*.4]},
 kloda(o){const k=o.t<.55?0:1;return {k:K.kloda0+k,len:k?8.5:15,s:.84+.30*o.s,glebiej:k?.25:.45}},
 reka:(a,r)=>[a.k,r-1,a.sc,0],
 gestosc:10,nadWodaRuno:1.0,
 podszyt(d,q,t,s,g,w,R,b,h){
  const cl=noise(d.x*R/19+3,d.y*R/19,d.z*R/19),lan=noise(d.x*R/46+9,d.y*R/46,d.z*R/46+2);let k=-1,sc=1,off=.1,cls=5;
  if(w>.45){if(q<.05+.16*S(cl,.52,.70)){k=K.lodek0;sc=.6+1.1*s*s;off=.15;cls=4}else if(q<.17)return {k:K.zaspa0,sc:.5+.7*s,off:.12,cls:4,t:.5};else return null;return {k,sc,off,cls,t}}
  if(q<.075+.05*g){k=K.zaspa0;sc=.55+.95*s;off=.10;cls=4;return {k,sc,off,cls,t:.5}}
  if(h<11){if(q<.55){k=t<.8?K.trawa0:K.szron0;sc=.7+.6*s}}
  else if(g>.42){if(q<.12+.42*S(cl,.50,.66))k=K.trawa0,sc=.6+.6*s;else if(q>1-.30*S(lan,.56,.68))k=t<.6?K.kwiat0:K.kwiat1,sc=.75+.5*s;else if(q>.62&&q<.62+.22*(1-S(cl,.18,.34)))k=K.szron0,sc=.55+.7*s}
  else{if(q<.10+.36*S(cl,.48,.64)){k=t<.72?K.borowka0:K.trawa0;sc=.65+.6*s;cls=4}else if(q<.62){k=t<.62?K.galazki0:K.porost0;sc=.6+.6*s;off=.02}else if(q>.93){k=K.szron0;sc=.5+.6*s}}
  return k<0?null:{k,sc,off,cls,t,plasko:k===K.galazki0||k===K.porost0}},
 wokol:{skala:o=>.74+.34*o.s,ile:()=>7,daleko:(sc,l)=>(4.6+l*6)*sc,los:()=>true,
  roslina(q,sc,a,rr){const kind=[K.galazki0,K.borowka0,K.zaspa0,K.galazki0,K.porost0][q%5];return [kind,kind===K.zaspa0?.1:.03,.6+rr()*.6,rr()*tau]}}};
