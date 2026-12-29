// LAS NEMEI: opis biomu dla silnika lasu (motion/forest-plan.js rozmieszczenie, motion/forest.js rysowanie i kolizje): gatunki, pola polan i wilgoci,
// odstępy, strefy zakazane osad, zasady doboru gatunków. Same dane i czyste funkcje; ten sam wynik dla tej samej planety i ziarna.
import * as T from 'three';
import {random,tau} from './grove.js';
import {noise} from './verdure.js';
const V=(...a)=>new T.Vector3(...a),S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export const KINDS=['olbrzym0','olbrzym1','olbrzym2','srodkowe0','srodkowe1','srodkowe2','bagienne0','bagienne1','mlode0','mlode1','mlode2','mlode3','kikut0','kloda0','kloda1','glaz0','glaz1','paproc0','paproc1','taro0','taro1','trzcina0','lilia0','runo0','sciolka0','grzyby0','korzen0'];
export const K=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
// pola: 0 = zwarty las, 1 = środek polany; wilgotność 0..1. Te same wzory w GLSL gruntu (FIELD)
const GB=250,GS=92,WE=150;
export const glade=(b,d)=>{const R=b.R,s=b.seed*.37;return 1-S(.70*noise(d.x*R/GB+s,d.y*R/GB,d.z*R/GB)+.30*noise(d.x*R/GS,d.y*R/GS+s,d.z*R/GS),.27,.36)};
export const wet=(b,d)=>S(noise(d.x*b.R/WE,d.y*b.R/WE+b.seed*.11,d.z*b.R/WE+7),.30,.68);
export const FIELD=b=>`
float lasGlade(vec3 p){return 1.-smoothstep(.27,.36,.70*vn(p/${GB}.+vec3(${(b.seed*.37).toFixed(3)},0.,0.))+.30*vn(p/${GS}.+vec3(0.,${(b.seed*.37).toFixed(3)},0.)));}
float lasWet(vec3 p){return smoothstep(.30,.68,vn(p/${WE}.+vec3(0.,${(b.seed*.11).toFixed(3)},7.)));}`;
// ścieżka w głąb lasu (układ osady: x wschód, z południe): od końca traktu przez polanę „Matki” do gęstwiny
export const TRAIL=[[0,205],[2,240],[15,288],[-9,345],[24,408],[18,446]],MATKA=[27,482],GLADE=[17,462,33];
// GLSL gruntu: x = odległość od ścieżki (j.), y = 0 na placu, trakcie i polanie osady, 1 w lesie. Układ osady jak w local() niżej
const v3=v=>`vec3(${v.x.toFixed(7)},${v.y.toFixed(7)},${v.z.toFixed(7)})`;
export const groundPath=b=>`
#define LASR ${b.R.toFixed(1)}
vec2 lasOdc(vec2 p,vec2 a,vec2 c){vec2 e=c-a;return p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.);}
vec2 lasSciezka(vec3 d){vec3 ax=vec3(0.),ea=ax;
${b.sites.map(s=>` if(dot(d,${v3(s.axis)})>.99988){ax=${v3(s.axis)};ea=${v3(s.east)};}`).join('\n')}
 if(ax==vec3(0.))return vec2(99.,1.);
 float c=dot(d,ax);vec2 p=vec2(dot(d,ea),dot(d,cross(ea,ax)))*(LASR*1.013/c);
 float m=99.;${TRAIL.slice(1).map((q,i)=>`m=min(m,length(lasOdc(p,vec2(${TRAIL[i].map(k=>k.toFixed(1))}),vec2(${q.map(k=>k.toFixed(1))}))));`).join('')}
 float o=smoothstep(92.,150.,length(p))*smoothstep(16.,34.,length(lasOdc(p,vec2(0.,0.),vec2(0.,214.))))*smoothstep(18.,34.,length(p-vec2(${GLADE[0].toFixed(1)},${GLADE[1].toFixed(1)})));
 return vec2(m,o);}`;
// rama i głębia widoku z lądowiska (0,105) na osadę: [x, z, odmiana, skala]
const ANCHORS=[[58,58,0,1.02],[-86,66,1,1.06],[62,158,2,.96],[34,-182,2,1.0],[-24,-214,0,1.12],[84,-150,1,1.05],[-96,-176,2,.94],[-100,168,0,.98]];
//            olbrzym środkowe młode kłoda/głaz podszyt drobne
const M={rx:[50,45,33,33,17.5,15],ring:[112,106,100,100,64,64],home:[16,11,7,8,3,2],river:[31,26,20,22,15.6,15],lower:[25,19,13,15,4.5,3.5],token:[16,10,8,8,5,3],trail:[11,7.5,5.5,6,3.1,2.4],glade:[0,0,-3,-4,-14,-20],land:[37,28,22,24,11,9]};
export function trailDist(x,z){let m=1e9;for(let i=1;i<TRAIL.length;i++){const [a,c]=TRAIL[i-1],[e,f]=TRAIL[i],dx=e-a,dz=f-c,t=Math.min(1,Math.max(0,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)));m=Math.min(m,Math.hypot(x-a-dx*t,z-c-dz*t))}return m}
// osady: wolne miejsca, rama lądowiska i „Matka” (drzewa ustawione ręcznie)
function miejsca(b){
 const R=b.R,Q=R*1.013;
 const sites=b.sites.map(s=>{const south=s.east.clone().cross(s.axis),rand=random(s.seed),homes=[];
  for(let j=0;j<10;j++){const a=1.02+j*.462+rand()*.07,r=68+rand()*25,z=Math.cos(a)*r,px=Math.sin(a)*r,x=px<-24?-88-(j%2)*18:px,sc=.75+rand()*.52;homes.push([x,z,11.86*sc])}
  return {s,axis:s.axis,e:s.east,S:south,homes,anchors:null}});
 const lc={x:0,z:0,s:null},OBCE={miejsce:true},obce=()=>globalThis.F?.miejsca;
 // osada albo odkrywalne miejsce (motion/miejsca.js), przy którym leży kierunek d; null = dzicz bez ograniczeń
 const local=d=>{lc.s=null;for(const s of sites){const c=d.dot(s.axis);if(c>.9998){lc.s=s;lc.x=Q*d.dot(s.e)/c;lc.z=Q*d.dot(s.S)/c;return s}}return obce()?.blocked(b,d,70)?OBCE:null};
 // wolne miejsce dla klasy c (0..5) w punkcie x,z osady; > 0 = można
 function free(s,x,z,c){const h=Math.hypot(x,z);
  if(Math.abs(x)<M.rx[c]&&z>-6&&z<(c<2?220:212))return false;
  if(c>1&&x>24&&x<45&&z>86&&z<134||Math.abs(Math.abs(x)-23.6)<9&&z>36&&z<80)return false; // ogród i stragany
  if(h<M.ring[c]||Math.abs(h-39)<8)return false;
  if(Math.hypot(Math.abs(x)-44,z+118)<[24,17,13,13,8.5,7.5][c]||Math.abs(Math.abs(x)-19)<[14,10,8,8,4,2.6][c]&&z>158&&z<196)return false; // strażówki przy wieży i brama z zejściami
  if(Math.hypot(x,z+121)<[42,30,22,22,15,13][c]||z<-100&&z>-166&&Math.abs(x+49)<[52,47,43,43,38,37][c])return false;
  if(Math.abs(x+49)<M.river[c]&&z>-158&&z<276||Math.abs(x+66)<M.lower[c]&&z>108&&z<307)return false;
  if(z>200&&z<470&&trailDist(x,z)<M.trail[c]||Math.hypot(x-GLADE[0],z-GLADE[1])<GLADE[2]+M.glade[c]||Math.hypot(x-MATKA[0],z-MATKA[1])<[60,26,17,17,12,10][c])return false;
  if(Math.hypot(x+66,z-238)<M.land[c])return false;
  for(const [u,v] of [[-117,48],[76,133],[39,-136]])if(Math.hypot(x-u,z-v)<M.token[c])return false;
  for(const [u,v,r] of s.homes)if(Math.hypot(x-u,z-v)<r+M.home[c])return false;
  return true}
 const at=(s,x,z)=>V().addScaledVector(s.e,x).addScaledVector(s.axis,Q).addScaledVector(s.S,z).normalize();
 function anchors(s){if(!s.s)return [];if(s.anchors)return s.anchors;s.anchors=[];
  for(const [x,z,k,sc] of ANCHORS)for(const [u,v] of [[0,0],[10,6],[-8,12],[14,-10],[-14,-8],[0,20],[20,14],[-20,16]]){const X=x+u,Z=z+v;if(!free(s,X,Z,1)||Math.abs(X)<50&&Z>-20||s.homes.some(h=>Math.hypot(X-h[0],Z-h[1])<h[2]+13))continue;s.anchors.push({d:at(s,X,Z),k,sc,x:X,z:Z});break}
  s.anchors.push({d:at(s,...MATKA),k:2,sc:1.30,x:MATKA[0],z:MATKA[1]});return s.anchors}
 // ok(s,d,c): wolne dla klasy c w ostatnim punkcie z local(); reczne(d): drzewa ustawione ręcznie, które mogą stać w kaflu o środku d
 return {lc,local,free,anchors,sites,ok:(s,d,c)=>s===OBCE?!(c>3?obce().runo(b,d,-6):obce().blocked(b,d,c<2?14:0)):free(s,lc.x,lc.z,c),reczne:d=>sites.filter(s=>d.dot(s.axis)>=.9997).flatMap(anchors),at:(i,x,z)=>at(sites[i],x,z),
  // podszyt przy osadzie: rzadszy na placu, niższy przy ścieżce
  runo(d,c){const {lc}=this;if(!lc.s)return true;const hy=Math.hypot(lc.x,lc.z);if(hy<112&&c.t>.30+.5*S(hy,80,112))return false;if(lc.z>200&&lc.z<470){const td=trailDist(lc.x,lc.z);if(td<6.5&&c.k!==K.sciolka0){c.sc*=.62}}return true}}
}
// podszyt zalanego lasu wg wysokości nad wodą h: trzcina łanami na płyciznach, lilie i rzęsa na głębszej, spokojnej wodzie, na wyspach paprocie, taro i grzyby
function bagienny(d,q,t,s,R,h){
 const tr=noise(d.x*R/21+9,d.y*R/21,d.z*R/21+2),li=noise(d.x*R/30+4,d.y*R/30+8,d.z*R/30);let k=-1,sc=1,off=.1,cls=4;
 if(h<.35){if(h>-1.25&&tr>.60){if(q<.26){k=K.trzcina0;sc=.72+.55*s;off=.2}}
  else if(h<-.55&&li>.47&&q<.085){k=K.lilia0;sc=.70+.60*s;off=0;return {k,sc,off,cls,t,plasko:true,naWodzie:true}}
  else if(h>-.9&&q>.955){k=K.taro0;sc=.75+.4*s}}
 else if(q<.30){k=tr>.62?K.trzcina0:t<.35?K.taro0:t<.6?K.taro1:t<.85?K.paproc0:K.paproc1;sc=.60+.6*s}
 else if(q<.72){k=K.runo0;sc=.55+.5*s;cls=5}
 else if(q>.965){k=K.grzyby0;sc=.7+1.1*s*s;off=.05}
 return k<0?null:{k,sc,off,cls,t}}
const opis=k=>{const i=K[k],tree=i<K.kloda0;return {
 // poziomy szczegółu: big (siatki + impostor), small, floor, tiny; typ materiału; nazwa zgodna z filtrami testów i dźwięku
 lv:i<K.mlode0?'big':i<K.paproc0?'small':i===K.runo0||i===K.sciolka0||i===K.grzyby0?'tiny':'floor',typ:i<K.paproc0||i===K.lilia0?'drzewo':i===K.runo0?'runo':i>=K.sciolka0?'drzewo':'ziele',
 nazwa:i===0?'treeMeshy':i===3?'treeMeshyB':tree?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz1?'stoneLas':i<=K.paproc1?'fernLas':i<=K.taro1?'bushLas':i===K.trzcina0?'bushLas':i===K.lilia0?'litterLas':i===K.runo0?'grassLas':i===K.sciolka0?'litterLas':i===K.grzyby0?'shroomLas':'logRoot'}};
export const NEMEA={id:'nemea',grupa:'lasNemei',nocny:true,
 // partie dawnego planu (habitat.js, nemea.js): [bryła z atlasu, typ, wysokość, zanik od..do]
 podmiany:{grass0:['trawa0_l0','runo',2.5,100,132],grass1:['trawa1_l0','runo',2.2,100,132],grass2:['trawa0_l0','runo',2.5,100,132],grass3:['trawa2_l0','runo',2,100,132],
  fern0:['taro0_l0','ziele',4,150,190],fern1:['paproc1_l0','ziele',2.4,150,190],fern2:['taro1_l0','ziele',4,150,190],fern3:['paproc0_l0','ziele',2.4,150,190],
  stone0:['glaz0_l0','drzewo',5,400,441],stone1:['glaz1_l0','drzewo',3,400,441],stone2:['glaz0_l0','drzewo',5,400,441],stone3:['glaz1_l0','drzewo',3,400,441],
  bloom:['kwietnik0_l0','ziele',1.8,420,520],reed:['trzcina0_l0','ziele',5.6,420,520]},kinds:KINDS,K,opis:KINDS.map(opis),
 mlode:K.mlode0,klody:K.kloda0,glazy:K.glaz0,runo:K.paproc0,trawa:K.runo0,ciche:[K.sciolka0,K.korzen0,K.lilia0],pasmoRuna:k=>k>=K.runo0&&k<K.korzen0,
 zasieg:i=>i<K.glaz0?0:i<=K.glaz1?5:4.2,cap:{big:[24,64,220],small:[48,90,220],floor:[420,1400],tiny:[420,1100]},cien:i=>i<3?60:180,
 // kolizje. Najgrubszy olbrzym jest ścianą (r ≥ 6): zatrzymuje falę miecza i kamerę; pozostałe pnie r < 6. cokol: promień nasady z przyporami na wysokości bohatera
 pien:(k,I,s)=>k===2?Math.max(6.05,I.r*s*1.12):Math.min(5.9,I.r*s),cokol:Object.assign([8.8,7.4,9],{[K.bagienne0]:7.2,[K.bagienne1]:3.35}),klodaZ:(k,u)=>1.1*Math.sin((u+.5)*2.6+(k===K.kloda0?2:9)),kamien:(k,I,s)=>[I.H*s*.5,I.H*s*.62],
 gaj:{k:6,skala:.62},
 pola:b=>({glade:d=>glade(b,d),wet:d=>wet(b,d)}),miejsca,
 //        olbrzymy, środkowe, młode, kłody, głazy
 warstwy:[{step:22,r:30,c:0,salt:11},{step:10,r:13,c:1,salt:23},{step:9,r:8.5,c:2,salt:37},{step:58,r:40,c:3,salt:53},{step:24,r:14,c:3,salt:71}],
 // ZALANY LAS (motion/bagno.js): waga > .4 = bagno; tam drzewa stoją w wodzie na korzeniach podporowych, a odstępy liczą się od ich cokołów (przejście ≥ 5 j.)
 bagno:{prog:.4,odsun:[0,18.4,0,0,0],odOlbrzyma:[0,15,14,0,0],odSrodkowego:10.5},
 zostaje:(l,g,w,p,d,b)=>b?.bagno?.waga(d)>.4?(l===0?p<.86:l===1?p<.50:l===2?p<.30:false):l===0?g<.45&&p<.95:l===1?p<.94*(1-S(g,.2,.75)):l===2?p<.16+.50*S(g,.05,.5)*(1-S(g,.75,1))+.24*w:l===3?p<.42*(1-g):p<.20+.35*(1-w),
 odReki:l=>l===0?38:l===1?13:9,odOlbrzyma:[0,11.5,10,17,11],odsun:[0,15.5,14.8,0,15.5],nadWoda:[5,3.2,2,2.4,1.6],spadek:[.42,.62,.7,.24,.8],klodaOd:[15.5,7.5],
 // gatunek: [rodzaj, wysokość osadzenia, skala, pochylenie]
 gatunek(l,o,r,sl,h,b){
  if(b?.bagno?.waga(o.d)>.4){const k=l===0?K.bagienne0:l===1?K.bagienne1:h<.7?K.kikut0:o.t<.45?K.mlode1:o.t<.75?K.kikut0:K.mlode0;return [k,l<2?r-.2:r-.4,l===0?.84+.30*o.s:l===1?.80+.42*o.s:.72+.5*o.s,(o.t-.5)*(l===2?.22:.07)]}
  if(l===0)return [o.t<.40?0:o.t<.76?1:2,r-.9-sl*3,.86+.28*o.s,(o.t-.5)*.05];
  if(l===1)return [3+(o.w>.6?(o.t<.55?0:2):(o.t<.6?1:o.t<.8?0:2)),r-.35-sl,.78+.44*o.s,(o.t-.5)*.09];
  if(l===2)return o.g>.8&&o.t<.5?null:[o.w>.55?(o.t<.42?K.mlode1:o.t<.68?K.mlode2:K.mlode0):(o.t<.36?K.mlode0:o.t<.72?K.mlode3:K.mlode1),r-.2-sl*.4,.72+.55*o.s,(o.t-.5)*.12];
  return [o.t<.45?K.glaz0:K.glaz1,r-.5-sl,.55+.75*o.s*o.s,(o.t-.5)*.3]},
 kloda(o){const k=o.t<.55?0:1;return {k:K.kloda0+k,len:k?13.5:23,s:.86+.24*o.s,glebiej:.35}},
 reka:(a,r)=>[a.k,r-1.4,a.sc,(a.x*7.3+a.z)%tau],
 gestosc:10,nadWodaRuno:1.2,
 // podszyt: rośliny wg wilgotności, cienia i kęp. Kępy: gatunek z pola o promieniu ok. 10 j., nie z losu na sztukę, więc rośliny stoją łanami
 podszyt(d,q,t,s,g,w,R,b,h){
  if(b?.bagno?.waga(d)>.4)return bagienny(d,q,t,s,R,h);
  const cl=noise(d.x*R/17+3,d.y*R/17,d.z*R/17),lush=S(cl,.34,.62);let k=-1,sc=1,off=.12,cls=4;
  if(q<(.20+.46*lush)*(1-.55*g)*(.65+.45*w)){const z=noise(d.x*R/26+11,d.y*R/26+5,d.z*R/26);k=w>.45&&z>.54?(z>.66?K.taro1:K.taro0):z<.36?K.paproc1:t<.82?K.paproc0:K.paproc1;sc=(k>=K.taro0?.62:.60)+.70*s*(.6+.5*lush)}
  else if(q<.60-.12*g){k=K.runo0;sc=.52+.55*s;cls=5}
  else if(q<.76-.16*g){k=K.sciolka0;sc=.75+.8*s;off=.02;cls=5}
  else if(q>.988-.012*w&&g<.6){k=K.grzyby0;sc=.6+.9*s*s;off=.05}
  return k<0?null:{k,sc,off,cls,t,plasko:k===K.sciolka0}},
 // korzenie i grzyby wokół olbrzymów, krąg grzybów przy Matce
 wokol:{skala:o=>.86+.28*o.s,ile:sc=>sc>1.2?15:7,daleko:(sc,l)=>(sc>1.2?13.5:9.5+l*5)*sc,los:sc=>!(sc>1.2),
  roslina(q,sc,a,rr){const kind=q%3===0?K.korzen0:q%3===1?K.paproc0:K.grzyby0;return [kind,kind===K.korzen0?.18:.1,kind===K.grzyby0?.55+rr()*(sc>1.2?1.5:.8):.75+rr()*.6,kind===K.korzen0?-a:rr()*tau]}}};
