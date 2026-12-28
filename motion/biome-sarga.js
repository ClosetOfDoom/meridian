// SARGA, świat popiołu, obsydianu i miedzi: opis biomu dla silnika lasu (forest-plan.js, forest.js). Pięć krajobrazów z pól szumu i wysokości:
//   POGORZELISKO   (reszta) żarniki o zwęglonych pniach i szkarłatnych koronach, miedziaki, krzewinki popielnika, tlące się kłody
//   POLA LAWY      (lawa) czarna skorupa z żarem w szczelinach, kominy fumarol, purchawki; bez drzew
//   RÓWNINA POPIOŁU(glade) szary popiół, szkarłatne trawy, wstęgowce, rzadkie kandelabry
//   SZKLIWO        (szkliwo) iglice i ostrza z obsydianu, kandelabry
//   OCHROWE NIECKI (wet) najniższe miejsca suchego świata: trzciny i czary zbierające rosę; woda jest tuż pod gruntem, więc tu kopano studnie
// Stożki żużlowe, granie szkła i jęzory lawy to osobne bryły: motion/masywy.js.
import * as T from 'three';
import {tau} from './grove.js';
import {noise} from './verdure.js';
import {przyOsadach} from './biome-osady.js';
const S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),V=(...a)=>new T.Vector3(...a);
export const KINDS=['zarnik0','iglica0','komin0','miedziak0','czara0','kandelabr0','mlode0','mlode1','mlode2','kloda0','kloda1','glaz0','glaz1','glaz2','krzew0','wstega0','ostrza0','purchawa0','trawa0','ostnica0','trzcina0','kwiat0','zwir0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
const p3=(d,k,a=0,c=0,e=0)=>noise(d.x*k+a,d.y*k+c,d.z*k+e);
const OSADA=1100; // przy osadach nie ma lawy
const przyOsadzie=(b,d)=>{let m=-1;for(const s of b.sites)m=Math.max(m,d.dot(s.axis));return S(m,Math.cos(OSADA*1.7/b.R),Math.cos(OSADA/b.R))};
// las pyta o te same pola kilka razy z rzędu dla jednego punktu: ostatni wynik zostaje, a zero kończy rachunek (wartości bez zmian)
const pole=f=>{let B=null,x=0,y=0,z=0,v=0;return (b,d)=>{if(b===B&&d.x===x&&d.y===y&&d.z===z)return v;v=f(b,d);B=b;x=d.x;y=d.y;z=d.z;return v}};
const razy=(v,f,b,d)=>v===0?0:v*(1-f(b,d));
export const lawa=pole((b,d)=>razy(S(.74*p3(d,b.R/520,3,b.seed*.29,7)+.26*p3(d,b.R/140,1,4,b.seed*.31),.572,.612),przyOsadzie,b,d));
export const popiol=pole((b,d)=>razy(S(p3(d,b.R/470,6,2,b.seed*.17),.55,.63),lawa,b,d));
export const szkliwo=pole((b,d)=>razy(razy(S(p3(d,b.R/330,b.seed*.23,9,5),.57,.63),lawa,b,d),popiol,b,d));
const wysoko=(b,d)=>{const F=globalThis.F;return F?.heightAt?F.heightAt(b,d)-b.R*(1+(b.sea||0)):99};
// SARGA nie ma otwartej wody: najniższy grunt leży ok. 390 j. nad poziomem morza z dawnego opisu planety
export const niecka=(b,d)=>{const l=1-lawa(b,d);return l===0?0:(1-S(wysoko(b,d)+90*(p3(d,b.R/150,2,2,2)-.5),505,560))*l}; // bez pamięci: grunt zmienia się po kraterze
// barwa gruntu w shaderze planety (frontier.js) z tych samych pól, także z daleka; zar: świecenie szczelin w polach lawy
export const gruntSargi=b=>{const q=v=>v.toFixed(3),s=b.seed,c=x=>Math.cos(x/b.R).toFixed(9);return `
const vec3 sgO[6]=vec3[6](${b.sites.map(t=>`vec3(${t.axis.toArray().map(x=>x.toFixed(7)).join(',')})`).join(',')});
vec3 sarga(vec3 c,vec3 D,vec3 n,float r,float vd,out vec3 zar){vec3 p=D*${b.R.toFixed(1)};float h=r-${(b.R*(1+(b.sea||0))).toFixed(1)},dal=smoothstep(900.,5200.,vd),orb=smoothstep(4500.,16000.,vd),os=-1.;
 for(int i=0;i<6;i++)os=max(os,dot(D,sgO[i]));
 float la=smoothstep(.572,.612,.74*vn(p/520.+vec3(3.,${q(s*.29)},7.))+.26*vn(p/140.+vec3(1.,4.,${q(s*.31)})))*(1.-smoothstep(${c(OSADA*1.7)},${c(OSADA)},os));
 float po=smoothstep(.55,.63,vn(p/470.+vec3(6.,2.,${q(s*.17)})))*(1.-la),sz=smoothstep(.57,.63,vn(p/330.+vec3(${q(s*.23)},9.,5.)))*(1.-la)*(1.-po);
 po*=1.-.62*orb;sz*=1.-.5*orb; // z orbity drobne łaty zlewają się w wielkie krainy: jasne popieliska i ciemne pola lawy
 float a=vn(p/23.+3.),e=mix(vn(p*.31+a),.5,dal),l=vn(p/61.+vec3(9.,0.,2.)),st=1.-smoothstep(.86,.955,dot(n,D)+.05*(e-.5));
 vec3 pog=mix(vec3(.072,.040,.036),vec3(.205,.092,.066),.55*l+.30*a+.15*e),pop=mix(vec3(.155,.138,.134),vec3(.300,.268,.250),.45*a+.55*l),szk=mix(vec3(.034,.030,.038),vec3(.105,.088,.094),.5*a+.5*e),
  law=mix(vec3(.014,.012,.014),vec3(.070,.058,.056),.5*a+.5*e),och=mix(vec3(.190,.100,.060),vec3(.345,.225,.145),.35*a+.35*l+.3*e);
 vec3 o=mix(pog,pop,.92*po);o=mix(o,szk,.9*sz);o=mix(o,law,la);o=mix(o,och,(1.-smoothstep(505.,560.,h+90.*(vn(p/150.+2.)-.5)))*(1.-la));o=mix(o,och*vec3(1.05,1.12,.80),.55*smoothstep(.70,.82,vn(p/88.+vec3(4.,7.,1.)))*(1.-la)*(1.-sz));
 float y=h+16.*(a-.5),w1=vn(vec3(y/13.,3.1,0.)),w2=vn(vec3(y/4.7,1.7,5.));vec3 sk=mix(vec3(.048,.034,.036),vec3(.215,.088,.058),smoothstep(.30,.72,w1));sk=mix(sk,vec3(.27,.235,.215),.6*smoothstep(.62,.80,w2)*(1.-.6*dal));o=mix(o,sk*(.8+.4*e),.90*st);
 if(orb>0.){float K=vn(p/3100.+5.)*.65+vn(p/1150.+2.)*.35;o=mix(o,mix(vec3(.050,.036,.036),vec3(.250,.205,.185),smoothstep(.34,.68,K)),.50*orb);}
 zar=vec3(0.);if(la>.01){float k=vn(p/19.+l*2.),m=smoothstep(.40,.62,vn(p/83.+5.)),sr=mix(.030,.075,dal),z=(1.-smoothstep(0.,sr,abs(k-.5)))*m;zar=la*(1.-st)*mix(z*(.55+.45*e),.20*m,dal)*vec3(1.25,.24,.025);}
 return o;}`};
// połysk szkła: ściany obsydianu odbijają słońce i niebo; znacznikiem jest świecenie .02 w wierzchołkach (tools/assets/las/sarga_rosliny.py)
const POLYSK=`if(vLg>.012&&vLg<.03){vec3 E=normalize(-vLe*mat3(viewMatrix)),R=reflect(-E,n);float f=.05+.95*pow(1.-clamp(dot(n,E),0.,1.),5.),s=max(0.,dot(R,lasSun)),g=smoothstep(-.25,.55,dot(R,lasUp));
 outgoingLight+=diffuse*((.16+.55*f)*mix(vec3(.10,.065,.055),vec3(.62,.52,.50),g)+smoothstep(-.05,.15,dot(lasSun,lasUp))*(.55*pow(s,18.)+2.2*pow(s,260.))*vec3(1.,.80,.60));}`;
const opis=(k,i)=>({lv:i<K.mlode0?'big':i<K.krzew0?'small':i<=K.purchawa0?'floor':'tiny',typ:i<K.krzew0||i===K.wstega0||i===K.ostrza0||i===K.purchawa0||i===K.zwir0?'drzewo':i===K.trawa0?'runo':'ziele',mech:false,
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':i===K.iglica0||i===K.komin0?'stoneLas':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz2||i===K.ostrza0?'stoneLas':i<=K.purchawa0?'bushLas':i===K.trawa0||i===K.ostnica0||i===K.trzcina0?'grassLas':i===K.kwiat0?'flowerLas':'litterLas'});
// Pierwsza Studnia: czary i trzciny na koronie wału i przy bramie (układ miejsca: +z = brama)
function ogrody(b){const F=globalThis.F,done=new Map(),d0=V();
 function lista(m){let o=done.get(m);if(o)return o;done.set(m,o=[]);const put=(k,x,z,y,s,yaw)=>{const d=V().copy(m.n).multiplyScalar(b.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize();o.push({k,d,r:F.miejsca.base(m)+(y===null?m.g||0:y)-.15,s,yaw,tilt:0,extra:0})};
  for(const [x,z,s] of [[-19,71,.92],[17,70,.80],[-31,66,.66],[30,68,.72],[-15,82,.6],[17,86,.7]])put(K.czara0,x,z,null,s,x+z);
  for(let i=0;i<40;i++){const s=i%2?1:-1,z=60+36*((i*.618)%1),x=s*(9.5+13*((i*.7548)%1));put([K.trzcina0,K.krzew0,K.kwiat0,K.ostnica0][i%4],x,z,null,.7+.6*((i*.37)%1),i*2.4)}
  return o}
 return mid=>{const out=[];for(const m of F.miejsca?.of(b)||[])if(m.geo==='studnia0'&&d0.copy(mid).distanceTo(m.n)*b.R<m.r+70)out.push(...lista(m));return out}}
export const SARGA={id:'sarga',grupa:'lasSargi',horyzont:0xa98679,kinds:KINDS,K,opis:KINDS.map(opis),bezTrawy:true,skaly:/^(gla|igl|kom|ost)/,polysk:POLYSK,
 poswiata:'(diffuseColor.rgb*vec3(5.2,4.2,3.2))', // świeci to, co w atlasie jasne: szczeliny lawy, przełomy kłód, pory purchawek
 dziura:['4.8','4.3','.84,.96','1.,1.07'],
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.krzew0,trawa:K.trawa0,krzewy:[K.krzew0],ciche:[K.zwir0,K.ostrza0,K.purchawa0],pasmoRuna:k=>k>=K.trawa0,
 zasieg:(i,I)=>i<K.krzew0?I.zasieg+2:Math.max(4.2,I.zasieg*1.2),cap:{big:[24,60,220],small:[50,110,280],floor:[260,900],tiny:[420,1400]},cien:i=>i<3?50:130,
 pien:(k,I,s)=>Math.min(5.95,I.r*s*1.02),kolo:{[K.miedziak0]:s=>Math.min(1.3,Math.max(.92,1.3-4*(s-.66))),[K.kandelabr0]:s=>Math.min(2.65,Math.max(1,2.5-5.5*(s-.78)))}, // małe okazy mają konary na wysokości bohatera, duże tylko pień
 cokol:[4.6,7.4,6.6],
 klodaZ:()=>0,kamien:(k,I,s)=>[I.r*s*.94,I.H*s*.88],
 gaj:{k:6,skala:.62},
 pola:b=>({glade:d=>Math.max(popiol(b,d),lawa(b,d)),wet:d=>niecka(b,d)}),
 miejsca:b=>({...przyOsadach(b,{sucho:true,rama:[[62,60,0,.72],[-92,70,2,.86],[64,160,0,.80],[-104,170,2,1.0],[86,-150,0,.92],[-98,-178,2,.90]]}),ozdoby:ogrody(b)}),
 warstwy:[{step:33,r:33,c:0,salt:11},{step:16,r:16,c:1,salt:23},{step:12,r:9,c:2,salt:37},{step:60,r:42,c:3,salt:53},{step:22,r:13,c:3,salt:71}],
 zostaje(l,g,w,p,d,b){const la=lawa(b,d),k=szkliwo(b,d);
  if(la>.4)return l===0?p<.16:l===4?p<.42:l===3&&p<.10;
  if(w>.4)return l===1?p<.42:l===2?p<.40:l===3?p<.30:l===4&&p<.12;
  if(g>.4)return l===1?p<.10:l===2?p<.10:l===4?p<.13:l===3&&p<.06;
  return l===0?p<.58+.30*k:l===1?p<.46-.20*k:l===2?p<.34-.14*k:l===3?p<.42*(1-k):p<.17+.45*k},
 odReki:()=>12,odOlbrzyma:[0,13,10,14,10],odsun:[0,15,12.5,0,13],nadWoda:[8,2.5,1.6,3,1.2],spadek:[.50,.85,1.0,.26,1.1],klodaOd:[11,6],
 gatunek(l,o,r,sl,h,b){const la=lawa(b,o.d),k=szkliwo(b,o.d);
  if(l===0)return la>.4?[K.komin0,r-.8-sl*4,.42+.66*o.s*o.s,(o.t-.5)*.06]:k>.5?[K.iglica0,r-.8-sl*4,.40+.60*o.s*o.s+.04*o.s,(o.t-.5)*.10]:[K.zarnik0,r-.6-sl*2.6,.70+.42*o.s,(o.t-.5)*.05];
  // miedziak od .71: niżej jego konary wisiałyby na wysokości głowy, poza kołem kolizji
  if(l===1)return [o.w>.4?(o.t<.52?K.czara0:K.kandelabr0):k>.45||o.g>.4?K.kandelabr0:o.t<.70?K.miedziak0:K.kandelabr0,r-.3-sl,Math.max(o.w<=.4&&k<=.45&&o.g<=.4&&o.t<.70?.71:0,(o.w>.4?.52:.66)+.52*o.s),(o.t-.5)*.06];
  if(l===2)return [o.w>.4?(o.t<.6?K.mlode2:K.mlode1):k>.45||o.g>.4?K.mlode0:o.t<.62?K.mlode1:K.mlode0,r-.15-sl*.4,.66+.55*o.s,(o.t-.5)*.10];
  return [k>.45?K.glaz0:la>.4?(o.t<.6?K.glaz1:K.glaz2):o.t<.30?K.glaz0:o.t<.70?K.glaz1:K.glaz2,r-.45-sl,.40+.95*o.s*o.s,(o.t-.5)*.24]},
 kloda(o){const k=o.t<.5?0:1;return {k:K.kloda0+k,len:k?5:8.5,s:.80+.35*o.s,glebiej:k?.2:.32}},
 reka:(a,r)=>[a.k,r-1,a.sc,0],
 gestosc:9,nadWodaRuno:.8,
 podszyt(d,q,t,s,g,w,R,b){
  const cl=noise(d.x*R/21+3,d.y*R/21,d.z*R/21),lan=noise(d.x*R/58+9,d.y*R/58,d.z*R/58+2),la=lawa(b,d);let k=-1,sc=1,off=.08,cls=5;
  if(la>.35){if(q<.055)k=K.purchawa0,sc=.7+1.0*s,cls=4;else if(q<.12)k=K.zwir0,sc=.7+.6*s,off=.02;else if(q>.985)k=K.ostrza0,sc=.5+.8*s*s,cls=4;return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}}
  if(w>.35){if(q<.36*S(cl,.34,.52)+.06)k=K.trzcina0,sc=.7+.5*s;else if(q<.46)k=t<.5?K.ostnica0:K.trawa0,sc=.7+.5*s;else if(q<.52)k=K.kwiat0,sc=.8+.5*s;else if(q>.90)k=K.krzew0,sc=.7+.6*s,cls=4;return k<0?null:{k,sc,off,cls,t}}
  if(g>.42){if(q<.36*S(cl,.46,.62)+.03)k=t<.7?K.ostnica0:K.trawa0,sc=.65+.6*s;else if(q>.984)k=K.wstega0,sc=.6+.7*s,cls=4;else if(q>.965)k=K.purchawa0,sc=.6+.7*s,cls=4;else if(q>.90)k=K.zwir0,sc=.7+.6*s,off=.02;return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}}
  const sk=szkliwo(b,d);
  if(lan>.66&&sk<.5&&q<.30*S(cl,.36,.54)){k=K.kwiat0;sc=.75+.55*s}
  else if(q<.07)k=K.zwir0,sc=.7+.6*s,off=.02;
  else if(q<.10+.34*S(cl,.44,.62)*(1-.6*sk))k=t<.55?K.ostnica0:K.trawa0,sc=.6+.6*s;
  else if(q>.992-.05*sk)k=K.ostrza0,sc=.45+.9*s*s,off=.2,cls=4;
  else if(q>.985-.05*sk)k=K.wstega0,sc=.6+.6*s,cls=4;
  else if(q>.972-.05*sk)k=K.purchawa0,sc=.55+.6*s,cls=4;
  else if(q>.94-.17*S(lan,.40,.56)*(1-sk))k=K.krzew0,sc=.65+.65*s,cls=4;
  return k<0?null:{k,sc,off,cls,t,plasko:k===K.zwir0}},
 wokol:{skala:o=>.70+.36*o.s,ile:()=>6,daleko:(sc,l)=>(5.0+l*6)*sc,los:()=>true,
  roslina(q,sc,a,rr){const kind=[K.zwir0,K.ostnica0,K.krzew0,K.trawa0,K.zwir0][q%5];return [kind,.05,.65+rr()*.6,rr()*tau]}}};
