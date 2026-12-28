// LAS VELINA, świata mgieł i bazaltu: opis biomu dla silnika lasu (forest-plan.js, forest.js). Pięć krajobrazów z trzech pól szumu i wysokości:
//   LAS SKRZYPÓW   (gaj > .56) pnie jak kolumny do 66 j. z okółkami igieł, pod nimi paprocie drzewiaste i młode skrzypy
//   SMOCZY GAJ     (gaj < .56) parasole smoczych drzew i cyprysy położone wiatrem, wszystkie w tę samą stronę
//   WRZOSOWISKO    (glade) fiolet i róż po horyzont, z niego grupy bazaltowych słupów
//   TORFOWISKO     (wet) wełnianka, torfowce, świecące nocą latarnice; bez drzew
//   CZARNY BRZEG   (do 13 j. nad wodą) żwir bazaltowy, kłody wybielone solą, trawa wydmowa
import * as T from 'three';
import {tau} from './grove.js';
import {noise} from './verdure.js';
import {przyOsadach} from './biome-osady.js';
const S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export const KINDS=['skrzyp0','smok0','cyprys0','skrzyp1','cyprys1','paproc0','mlode0','mlode1','mlode2','kloda0','kloda1','glaz0','glaz1','glaz2','wrzos0','wrzos1','slupek0','torf0','trawa0','welnianka0','kwiat0','zwir0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
const p3=(d,k,a=0,c=0,e=0)=>noise(d.x*k+a,d.y*k+c,d.z*k+e);
export const wrzosowisko=(b,d)=>S(.72*p3(d,b.R/430,b.seed*.31)+.28*p3(d,b.R/120,0,b.seed*.31),.47,.55);
export const torf=(b,d)=>S(p3(d,b.R/360,5,b.seed*.17,3),.63,.69);
export const gaj=(b,d)=>p3(d,b.R/260,11,2,b.seed*.13);
// barwa gruntu w shaderze planety (frontier.js), z tych samych pól: mech, fiolet wrzosowisk, rdza torfowisk, czarny bazalt na stokach i u brzegu; także z daleka
export const gruntVelina=b=>{const q=v=>v.toFixed(3),s=b.seed;return `
vec3 velin(vec3 c,vec3 D,vec3 n,float r){vec3 p=D*${b.R.toFixed(1)};float h=r-${(b.R*(1+(b.sea||0))).toFixed(1)};
 float w=smoothstep(.47,.55,.72*vn(p/430.+vec3(${q(s*.31)},0.,0.))+.28*vn(p/120.+vec3(0.,${q(s*.31)},0.))),t=smoothstep(.63,.69,vn(p/360.+vec3(5.,${q(s*.17)},3.)));
 float a=vn(p/23.+3.),e=vn(p*.31+a),l=vn(p/52.+vec3(9.,0.,2.)),st=1.-smoothstep(.86,.955,dot(n,D)+.05*(e-.5));
 vec3 mech=mix(vec3(.060,.082,.030),vec3(.185,.205,.070),.55*a+.45*e),wrz=mix(mix(mech*.8,vec3(.085,.058,.056),.62),mix(vec3(.205,.110,.150),vec3(.150,.090,.200),smoothstep(.40,.60,l)),.18+.55*e*a+.20*a),
  tor=mix(vec3(.115,.058,.026),vec3(.265,.200,.070),.35*a+.65*e),baz=mix(vec3(.040,.044,.052),vec3(.125,.130,.138),.4*a+.6*e);
 vec3 o=mix(mix(mech,wrz,w),tor,t);o=mix(o,baz*.85,1.-smoothstep(5.,14.,h+5.*(a-.5)));o=mix(o,baz,.92*st);o=mix(o,mix(baz,vec3(.27,.28,.26),.35),smoothstep(620.,980.,h+160.*(a-.5)));
 return mix(o,c*.55,.12);}`};
const opis=(k,i)=>({lv:i<K.mlode0?'big':i<K.wrzos0?'small':i<=K.torf0?'floor':'tiny',typ:i<K.wrzos0||i===K.slupek0||i===K.zwir0?'drzewo':i===K.trawa0?'runo':'ziele',mech:i<K.wrzos0&&i!==K.mlode0&&i!==K.mlode2||i===K.slupek0,
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz2||i===K.slupek0?'stoneLas':i===K.wrzos0||i===K.wrzos1?'bushLas':i===K.trawa0?'grassLas':i===K.welnianka0||i===K.kwiat0?'flowerLas':'litterLas'});
export const VELIN={id:'velin',grupa:'lasVelina',horyzont:0x94b9d6,kinds:KINDS,K,opis:KINDS.map(opis),bezTrawy:true,
 mech:{polnoc:'.50',gora:'.40',nasada:'.42'},mechMiejsc:{polnoc:'.16',gora:'.26',nasada:'.34'},poswiata:'vec3(.10,.55,.80)',
 dziura:['4.8','4.3','.84,.96','1.,1.07'],
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.wrzos0,trawa:K.trawa0,ciche:[K.zwir0,K.slupek0],pasmoRuna:k=>k>=K.trawa0,
 zasieg:(i,I)=>i<K.wrzos0?I.zasieg+2:Math.max(4.2,I.zasieg*1.2),cap:{big:[30,76,280],small:[60,130,320],floor:[620,2100],tiny:[520,1700]},cien:i=>i<3?50:150,
 pien:(k,I,s)=>Math.min(5.9,I.r*s*1.04),kolo:{[K.cyprys1]:1.35},cokol:[3.2,5.6,4.6],
 klodaZ:(k,u,I)=>.35*I.r*Math.sin((u+.5)*3.2+(k===K.kloda0?81:82)),kamien:(k,I,s)=>[I.r*s*.92,I.H*s*.86],
 gaj:{k:6,skala:.66},
 pola:b=>({glade:d=>Math.max(wrzosowisko(b,d),torf(b,d)),wet:d=>torf(b,d)}),
 miejsca:b=>przyOsadach(b,{rama:[[62,60,1,.86],[-92,70,2,.98],[64,160,0,.90],[-104,170,2,1.04],[86,-150,0,1.0],[-98,-178,1,.92]]}),
 warstwy:[{step:25,r:25,c:0,salt:11},{step:12,r:12.5,c:1,salt:23},{step:10,r:8,c:2,salt:37},{step:52,r:36,c:3,salt:53},{step:23,r:14,c:3,salt:71}],
 zostaje(l,g,w,p,d,b){const z=gaj(b,d),skraj=S(g,.10,.45)*(1-S(g,.65,.98)),skrzypy=S(z,.52,.60);
  if(w>.4)return l===2?p<.10:l===4?p<.05:l===3&&p<.10;
  return l===0?g<.45&&p<.46+.40*skrzypy:l===1?p<(.42+.28*skrzypy)*(1-S(g,.35,.75))+.20*skraj+.03*g:l===2?p<.16+.34*skraj+.10*g:l===3?p<.34:p<.13+.20*g},
 odReki:()=>14,odOlbrzyma:[0,12,9,13,9],odsun:[0,14.5,12.5,0,12.5],nadWoda:[6,3.5,1.8,1.0,.6],spadek:[.55,.9,1.1,.28,1.1],klodaOd:[11,6],
 gatunek(l,o,r,sl,h,b){const z=gaj(b,o.d)+(o.t-.5)*.10;
  if(l===0){if(h<16)return [K.cyprys0,r-.7-sl*2.2,.70+.30*o.s,0];return z>.56?[K.skrzyp0,r-.5-sl*1.6,.70+.42*o.s,(o.t-.5)*.05]:[o.t<.58?K.smok0:K.cyprys0,r-.8-sl*2.4,.74+.36*o.s,(o.t-.5)*.04]}
  if(l===1)return [z>.54?(o.t<.60?K.skrzyp1:K.paproc0):h<30||o.g>.3?K.cyprys1:o.t<.45?K.paproc0:K.cyprys1,r-.35-sl,.70+.55*o.s,(o.t-.5)*.06];
  if(l===2){if(h<12&&o.t<.6)return null;return [o.w>.4?K.mlode1:z>.55?(o.t<.60?K.mlode1:K.mlode2):o.t<.62?K.mlode0:K.mlode2,r-.2-sl*.4,.66+.6*o.s,(o.t-.5)*.10]}
  return [o.g>.4?(o.t<.80?K.glaz0:K.glaz1):o.t<.45?K.glaz0:o.t<.96?K.glaz1:K.glaz2,r-.55-sl,.55+.85*o.s*o.s,(o.t-.4)*.16]},
 kloda(o){const k=o.t<.5?0:1;return {k:K.kloda0+k,len:k?7.5:13,s:.80+.30*o.s,glebiej:k?.2:.35}},
 reka:(a,r)=>[a.k,r-1.2,a.sc,(a.x*7.3+a.z)%tau*(a.k===0?1:0)],
 gestosc:10,nadWodaRuno:.35,
 podszyt(d,q,t,s,g,w,R,b,h){
  const cl=noise(d.x*R/18+3,d.y*R/18,d.z*R/18),lan=noise(d.x*R/52+9,d.y*R/52,d.z*R/52+2);let k=-1,sc=1,off=.08,cls=5;
  if(h<9){if(q<.30)k=K.zwir0,sc=.7+.7*s,off=.02;else if(q<.30+.34*S(cl,.46,.62))k=K.trawa0,sc=.8+.6*s;return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}}
  if(w>.4){if(q<.34)k=K.torf0,sc=.8+.8*s,cls=4;else if(q<.34+.42*S(cl,.42,.60))k=K.welnianka0,sc=.7+.5*s;else if(q>.955)k=K.kwiat0,sc=.8+.5*s;else if(q>.80)k=K.trawa0,sc=.7+.5*s;return k<0?null:{k,sc,off,cls,t}}
  if(g>.40){const kwit=S(cl,.26,.44);
   if(q<.78*kwit){k=lan>.50?K.wrzos0:K.wrzos1;if(t>.86)k=k===K.wrzos0?K.wrzos1:K.wrzos0;sc=.80+.75*s;off=.12;cls=4}
   else if(q>.968){k=K.slupek0;sc=.5+1.1*s*s;off=.3;cls=4}
   else if(q>.80)k=K.trawa0,sc=.65+.6*s;
   return k<0?null:{k,sc,off,cls,t}}
  if(q<.34*S(cl,.40,.62)){k=lan>.55?K.wrzos1:K.torf0;sc=.7+.6*s;cls=4}
  else if(q<.62)k=t<.55?K.torf0:K.trawa0,sc=.65+.6*s;
  else if(q>.985)k=K.kwiat0,sc=.75+.5*s;
  else if(q>.955)k=K.slupek0,sc=.4+.7*s*s,off=.25,cls=4;
  return k<0?null:{k,sc,off,cls,t}},
 wokol:{skala:o=>.74+.34*o.s,ile:()=>8,daleko:(sc,l)=>(4.4+l*6)*sc,los:()=>true,
  roslina(q,sc,a,rr){const kind=[K.torf0,K.trawa0,K.torf0,K.kwiat0,K.trawa0,K.torf0][q%6];return [kind,.06,.65+rr()*.6,rr()*tau]}}};
