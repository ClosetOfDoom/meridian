// PUSTYNIA PIASKOWEJ: opis biomu dla silnika lasu (forest-plan.js, forest.js). Cztery krajobrazy z trzech pól szumu:
//   SKALISKO     (skalisko) iglice i grzyby z warstwowego piaskowca, głazy, drzewa kolczanowe
//   RÓWNINA      (reszta) drzewa butelkowe, kaktusy olbrzymie, opuncje, ocotillo, agawy, plamy kwiatów po deszczu
//   SUCHE KORYTO (wet) palmy, szałwia i wysokie trawy wzdłuż krętej wstęgi dawnej rzeki
//   ERG          (glade) morze piasku: niskie wydmy-sierpy, rzadkie kępy trawy wydmowej
// Góry stołowe, kaniony szczelinowe i wielkie wydmy to osobne bryły: motion/masywy.js. Dolinę Kanionu Słońca i miejsca las omija.
import * as T from 'three';
import {tau} from './grove.js';
import {noise} from './verdure.js';
import {omijaj} from './biome-lodowa.js';
const S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),V=(...a)=>new T.Vector3(...a);
export const KINDS=['butla0','iglica0','grzyb0','kolczan0','kaktus0','palma0','mlode0','mlode1','mlode2','kloda0','kloda1','glaz0','glaz1','glaz2','szalwia0','agawa0','beczka0','wydmuch0','trawa0','drin0','kwiat0','zwir0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
const p3=(d,k,a=0,c=0,e=0)=>noise(d.x*k+a,d.y*k+c,d.z*k+e);
export const erg=(b,d)=>S(p3(d,b.R/620,4,b.seed*.23,1),.56,.63);
export const koryto=(b,d)=>(1-S(Math.abs(p3(d,b.R/560,2,9,b.seed*.41)-.5),.022,.040))*(1-erg(b,d));
export const skalisko=(b,d)=>S(p3(d,b.R/330,8,3,b.seed*.19),.53,.60)*(1-erg(b,d));
// barwa gruntu (motion/skins.js) z tych samych pól; warstwy skały wychodzą na stromych stokach, także z daleka
export const gruntPiasku=b=>{const q=v=>v.toFixed(3),s=b.seed;return `
   {float dal=1.-smoothstep(2200.,8000.,vd),ry=.030*(big-.5)+.012*(m1-.5),eg=smoothstep(.56,.63,ry+pvn(D*R/620.+vec3(4.,${q(s*.23)},1.))),ko=(1.-smoothstep(.018,.046,abs(ry+pvn(D*R/560.+vec3(2.,9.,${q(s*.41)}))-.5)))*(1.-eg),sk=smoothstep(.52,.61,ry+pvn(D*R/330.+vec3(8.,3.,${q(s*.19)})))*(1.-eg);
   vec3 piach=mix(vec3(.40,.215,.100),vec3(.56,.335,.165),.6*m1+.4*big),bruk=mix(vec3(.215,.088,.046),vec3(.375,.180,.092),m1),muly=mix(vec3(.36,.225,.130),vec3(.50,.36,.225),m1);
   float st=smoothstep(.030,.085,slope+.03*(m1-.5));col=mix(col,bruk,(.18+.52*dal)*sk*(1.-st));col=mix(col,piach,(.30+.58*dal)*eg*(1.-st));col=mix(col,muly,.80*dal*ko*(1.-st));
   float y=hgt+14.*(big-.5)+2.*(m1-.5),w1=pvn(vec3(y/17.,1.7,0.)),w2=pvn(vec3(y/6.1,5.1,2.));vec3 law=mix(vec3(.185,.062,.034),vec3(.43,.205,.098),smoothstep(.28,.70,w1));law=mix(law,vec3(.56,.375,.215),.75*smoothstep(.62,.80,w2));law*=.80+.34*m1;
   col=mix(col,law,(.45+.41*dal)*st);}`};
const opis=(k,i)=>({lv:i<K.mlode0?'big':i<K.szalwia0?'small':i<=K.wydmuch0?'floor':'tiny',typ:i<K.szalwia0||i===K.agawa0||i===K.beczka0||i===K.wydmuch0||i===K.zwir0?'drzewo':i===K.trawa0?'runo':'ziele',mech:false,
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':i===K.iglica0||i===K.grzyb0?'stoneLas':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz2||i===K.wydmuch0?'stoneLas':i<=K.beczka0?'bushLas':i===K.trawa0||i===K.drin0?'grassLas':i===K.kwiat0?'flowerLas':'litterLas'});
// oaza: palmy wzdłuż brzegu i na wyjściu z kotła, pod nimi trawy i kwiaty (układ miejsca: +z = wyjście, staw [0,-12], r 17,5)
const PALMY=[[-20.5,6,1.05],[-14,14,.9],[-23,14,1.18],[17,11,1.1],[22.5,3,.86],[15,20.5,.8],[-13.5,27,1.0],[25,17,1.2],[-29,24,.95],[17,29,1.05],[-15,35,.85],[21,39,1.12],[31,31,.9],[-27,40,1.1],[26,50,.8],[-21,54,.95]];
function oazy(b){const F=globalThis.F,done=new Map(),d0=V();
 function lista(m){let o=done.get(m);if(o)return o;done.set(m,o=[]);const [tx,,tz,tr]=m.dane.tafla,put=(k,x,z,s,yaw,g)=>{const d=V().copy(m.n).multiplyScalar(b.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize();o.push({k,d,r:F.miejsca.base(m)+(m.g||0)-g,s,yaw,tilt:0,extra:0})};
  PALMY.forEach(([x,z,s],i)=>put(K.palma0,x,z,s,i*2.1,.3));
  for(let i=0;i<150;i++){const a=i*2.399963,q=i/150,f=Math.abs(((a+Math.PI)%tau+tau)%tau-Math.PI);if(i<96){if(f>2.0)continue;const r=tr+.6+7*q*q*2.2;put(i%9===4?K.kwiat0:i%3===1?K.szalwia0:i%3?K.trawa0:K.drin0,tx+Math.sin(a)*r,tz+Math.cos(a)*r,.75+.5*((i*.37)%1),a,.06)}
   else{const r=19+46*((i*.618)%1),e=(((i*.7548)%1)-.5)*1.5;put([K.szalwia0,K.trawa0,K.kwiat0,K.drin0][i%4],Math.sin(e)*r,Math.cos(e)*r,.7+.6*((i*.37)%1),a,.06)}}
  return o}
 return mid=>{const out=[];for(const m of F.miejsca?.of(b)||[])if(m.dane?.tafla&&d0.copy(mid).distanceTo(m.n)*b.R<m.r+70)out.push(...lista(m));return out}}
export const PIASKOWA={id:'piaskowa',grupa:'pustyniaPiaskowej',horyzont:0xd9a27e,kinds:KINDS,K,opis:KINDS.map(opis),bezTrawy:true,poswiata:'vec3(.95,.55,.16)',skaly:/^(gla|igl|grz)/,
 dziura:['4.8','4.3','.84,.96','1.,1.07'],
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.szalwia0,trawa:K.trawa0,krzewy:[K.szalwia0],ciche:[K.wydmuch0,K.zwir0,K.beczka0],pasmoRuna:k=>k>=K.trawa0,
 zasieg:(i,I)=>i<K.szalwia0?I.zasieg+2:Math.max(4.2,I.zasieg*1.2),cap:{big:[24,60,220],small:[50,110,280],floor:[260,900],tiny:[420,1400]},cien:i=>i<3?50:130,
 pien:(k,I,s)=>Math.min(5.95,I.r*s*1.02),cokol:[5.4,8.4,5.2],
 klodaZ:()=>0,kamien:(k,I,s)=>[I.r*s*.94,I.H*s*.88],
 gaj:{k:6,skala:.62},
 pola:b=>({glade:d=>erg(b,d),wet:d=>koryto(b,d)}),miejsca:b=>({...omijaj(b),ozdoby:oazy(b)}),
 warstwy:[{step:36,r:36,c:0,salt:11},{step:18,r:18,c:1,salt:23},{step:12,r:9,c:2,salt:37},{step:64,r:44,c:3,salt:53},{step:21,r:13,c:3,salt:71}],
 zostaje(l,g,w,p,d,b){const k=skalisko(b,d);
  if(g>.4)return l===1?p<.012:l===4&&p<.05;
  if(w>.4)return l===1?p<.80:l===2?p<.26:l===3?p<.45:l===4&&p<.12;
  return l===0?p<.12+.62*k:l===1?p<.30+.06*k:l===2?p<.30-.10*k:l===3?p<.13:p<.15+.50*k},
 odReki:()=>12,odOlbrzyma:[0,15,11,15,11],odsun:[0,16,13,0,14],nadWoda:[8,4,2,3,1.2],spadek:[.42,.85,1.0,.26,1.1],klodaOd:[12,6],
 gatunek(l,o,r,sl,h,b){const k=skalisko(b,o.d);
  if(l===0)return k>.5?[o.t<.66?K.iglica0:K.grzyb0,r-1.0-sl*4,o.t<.66?.42+.54*o.s*o.s+.07*o.s:.62+.60*o.s,(o.t-.3)*.04]:o.t<.86?[K.butla0,r-.6-sl*3,.66+.40*o.s,(o.t-.5)*.05]:[K.grzyb0,r-.8-sl*3,.55+.5*o.s,0];
  if(l===1)return [o.w>.4?K.palma0:k>.5||sl>.35?K.kolczan0:o.t<.64?K.kaktus0:K.kolczan0,r-.3-sl,.68+.55*o.s,(o.t-.5)*.06];
  if(l===2)return [o.w>.4?(o.t<.5?K.mlode0:K.mlode1):o.t<.38?K.mlode0:o.t<.68?K.mlode1:K.mlode2,r-.15-sl*.4,.66+.55*o.s,(o.t-.5)*.10];
  return [o.t<.42?K.glaz0:o.t<.76?K.glaz1:K.glaz2,r-.45-sl,.40+1.0*o.s*o.s,(o.t-.5)*.24]},
 kloda(o){const k=o.t<.5?0:1;return {k:K.kloda0+k,len:k?5.5:9.5,s:.80+.35*o.s,glebiej:k?.25:.40}},
 reka:(a,r)=>[a.k,r-1,a.sc,0],
 gestosc:9,nadWodaRuno:1.0,
 podszyt(d,q,t,s,g,w,R,b){
  const cl=noise(d.x*R/21+3,d.y*R/21,d.z*R/21),lan=noise(d.x*R/58+9,d.y*R/58,d.z*R/58+2);let k=-1,sc=1,off=.08,cls=5;
  if(g>.42){if(q<.085)return {k:K.wydmuch0,sc:.7+1.1*s*s,off:.10,cls:4,t:.5};if(q<.085+.26*S(cl,.58,.72))k=t<.6?K.drin0:K.trawa0,sc=.7+.5*s;return k<0?null:{k,sc,off,cls,t}}
  if(w>.35){if(q<.26)k=K.szalwia0,sc=.7+.6*s,cls=4;else if(q<.50)k=t<.55?K.drin0:K.trawa0,sc=.75+.5*s;else if(q<.58)k=K.kwiat0,sc=.8+.5*s;else if(q>.88)k=K.zwir0,sc=.7+.5*s,off=.02;return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}}
  const sk=skalisko(b,d);
  if(lan>.64&&sk<.5&&q<.34*S(cl,.36,.54)){k=K.kwiat0;sc=.75+.55*s}
  else if(q<.06+.10*sk)k=K.zwir0,sc=.7+.6*s,off=.02;
  else if(q<.10+.20*S(cl,.50,.66))k=t<.7?K.trawa0:K.drin0,sc=.6+.6*s;
  else if(q>.989)k=K.wydmuch0,sc=.45+.5*s,cls=4;
  else if(q>.965)k=K.beczka0,sc=.7+.8*s,cls=4;
  else if(q>.940)k=K.agawa0,sc=.75+.65*s,cls=4;
  else if(q>.940-.13*S(lan,.44,.58)*(1-sk))k=K.szalwia0,sc=.6+.6*s,cls=4;
  return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}},
 wokol:{skala:o=>.66+.40*o.s,ile:()=>6,daleko:(sc,l)=>(6.4+l*6)*sc,los:()=>true,
  roslina(q,sc,a,rr){const kind=[K.zwir0,K.trawa0,K.zwir0,K.agawa0,K.trawa0][q%5];return [kind,.04,.65+rr()*.6,rr()*tau]}}};
