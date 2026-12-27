// LAS NEMEI: rozmieszczenie. Każde oczko stałej siatki kierunków (motion/grid.js) jest czystą funkcją planety i ziarna:
// ten sam las niezależnie od drogi bohatera, kolejności budowy i liczby klatek (test/wild/las-nemea.cjs).
// Warstwy: olbrzymy > środkowe > młode, kłody, głazy (kafel TREE) oraz podszyt (kafel FLOOR). Odstępy: kandydat zostaje, gdy w promieniu
// nie ma silniejszego (los z oczka), więc sąsiednie kafle zgadzają się bez wymiany danych.
import * as T from 'three';
import {random,tau} from './grove.js';
import {noise} from './verdure.js';
const V=(...a)=>new T.Vector3(...a),S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export const TREE=64,FLOOR=32;
export const KINDS=['olbrzym0','olbrzym1','olbrzym2','srodkowe0','srodkowe1','srodkowe2','mlode0','mlode1','mlode2','mlode3','kloda0','kloda1','glaz0','glaz1','paproc0','paproc1','taro0','taro1','runo0','sciolka0','grzyby0','korzen0'];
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
export function forestPlan(b,ground){
 const R=b.R,Q=R*1.013,tide=b.sea===undefined?-Infinity:R*(1+b.sea);
 const sites=b.sites.map(s=>{const south=s.east.clone().cross(s.axis),rand=random(s.seed),homes=[];
  for(let j=0;j<10;j++){const a=1.02+j*.462+rand()*.07,r=68+rand()*25,z=Math.cos(a)*r,px=Math.sin(a)*r,x=px<-24?-88-(j%2)*18:px,sc=.75+rand()*.52;homes.push([x,z,11.86*sc])}
  return {s,axis:s.axis,e:s.east,S:south,homes,anchors:null}});
 const lc={x:0,z:0,s:null};
 const local=d=>{lc.s=null;for(const s of sites){const c=d.dot(s.axis);if(c>.9998){lc.s=s;lc.x=Q*d.dot(s.e)/c;lc.z=Q*d.dot(s.S)/c;break}}return lc.s};
 // wolne miejsce dla klasy c (0..5) w punkcie x,z osady; > 0 = można
 function free(s,x,z,c){const h=Math.hypot(x,z);
  if(Math.abs(x)<M.rx[c]&&z>-6&&z<(c<2?220:212))return false;
  if(c>1&&x>24&&x<45&&z>86&&z<134||Math.abs(Math.abs(x)-23.6)<9&&z>36&&z<80)return false; // ogród i stragany
  if(h<M.ring[c]||Math.abs(h-39)<8)return false;
  if(Math.hypot(x,z+121)<[42,30,22,22,15,13][c]||z<-100&&z>-166&&Math.abs(x+49)<[52,47,43,43,38,37][c])return false;
  if(Math.abs(x+49)<M.river[c]&&z>-158&&z<276||Math.abs(x+66)<M.lower[c]&&z>108&&z<307)return false;
  if(z>200&&z<470&&trailDist(x,z)<M.trail[c]||Math.hypot(x-GLADE[0],z-GLADE[1])<GLADE[2]+M.glade[c]||Math.hypot(x-MATKA[0],z-MATKA[1])<[60,26,17,17,12,10][c])return false;
  if(Math.hypot(x+66,z-238)<M.land[c])return false;
  for(const [u,v] of [[-117,48],[76,133],[39,-136]])if(Math.hypot(x-u,z-v)<M.token[c])return false;
  for(const [u,v,r] of s.homes)if(Math.hypot(x-u,z-v)<r+M.home[c])return false;
  return true}
 const at=(s,x,z)=>V().addScaledVector(s.e,x).addScaledVector(s.axis,Q).addScaledVector(s.S,z).normalize();
 function anchors(s){if(s.anchors)return s.anchors;s.anchors=[];
  for(const [x,z,k,sc] of ANCHORS)for(const [u,v] of [[0,0],[10,6],[-8,12],[14,-10],[-14,-8],[0,20],[20,14],[-20,16]]){const X=x+u,Z=z+v;if(!free(s,X,Z,1)||Math.abs(X)<50&&Z>-20||s.homes.some(h=>Math.hypot(X-h[0],Z-h[1])<h[2]+13))continue;s.anchors.push({d:at(s,X,Z),k,sc,x:X,z:Z});break}
  s.anchors.push({d:at(s,...MATKA),k:2,sc:1.30,x:MATKA[0],z:MATKA[1]});return s.anchors}
 const h32=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1103515245);h^=h>>>16;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/4294967296};
 const FC=[];for(let ax=0;ax<3;ax++)for(const sign of [1,-1])FC.push({ax,sign,i:(ax+1)%3,j:(ax+2)%3,id:ax*2+(sign<0?1:0)});
 const own=(f,d)=>{const a=Math.abs(d.getComponent(f.ax));return a>=Math.abs(d.getComponent(f.i))&&a>=Math.abs(d.getComponent(f.j))&&d.getComponent(f.ax)*f.sign>0};
 const dir=(f,u,v,o=V())=>o.setComponent(f.ax,f.sign).setComponent(f.i,u).setComponent(f.j,v).normalize();
 // kandydat warstwy L w drobnym oczku (x,y) ściany f; null = odpada. Pamięć podręczna, bo sąsiedzi pytają o to samo
 const L=[{step:22,r:30,c:0,salt:11},{step:10,r:13,c:1,salt:23},{step:9,r:8.5,c:2,salt:37},{step:58,r:40,c:3,salt:53},{step:24,r:14,c:3,salt:71}];
 const memo=L.map(()=>new Map());
 function cand(l,f,x,y){const q=L[l],m=memo[l],key=((f.id*65536+x+32768)*131072)+y+65536;let o=m.get(key);if(o!==undefined)return o;
  if(m.size>40000)m.clear();const N=Math.round(R/q.step),s=b.seed+q.salt+f.id*7;o=null;
  const d=dir(f,(x+.12+.76*h32(x,y,s))/N,(y+.12+.76*h32(x,y,s+1))/N);
  if(own(f,d)){const g=glade(b,d),w=wet(b,d),p=h32(x,y,s+2);
   const keep=l===0?g<.45&&p<.95:l===1?p<.94*(1-S(g,.2,.75)):l===2?p<.16+.50*S(g,.05,.5)*(1-S(g,.75,1))+.24*w:l===3?p<.42*(1-g):p<.20+.35*(1-w);
   if(keep){const s1=local(d);if(!s1||free(s1,lc.x,lc.z,q.c))o={d,p:h32(x,y,s+3),g,w,s:h32(x,y,s+4),t:h32(x,y,s+5),y:h32(x,y,s+6),site:s1}}}
  m.set(key,o);return o}
 function wins(l,f,x,y,o){const q=L[l],n=2;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){if(!i&&!j)continue;const e=cand(l,f,x+i,y+j);if(e&&e.p>o.p&&e.d.distanceTo(o.d)*R<q.r)return false}
  if(o.site)for(const a of anchors(o.site))if(a.d.distanceTo(o.d)*R<(l===0?38:l===1?13:9))return false;return true}
 // olbrzym (l=0) albo drzewo środkowe (l=1) bliżej niż r (dla niższych warstw)
 function near0(f,d,r,l=0){const N=Math.round(R/L[l].step),u=d.getComponent(f.i)/Math.abs(d.getComponent(f.ax))*N,v=d.getComponent(f.j)/Math.abs(d.getComponent(f.ax))*N,x=Math.floor(u),y=Math.floor(v);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const e=cand(l,f,x+i,y+j);if(e&&e.d.distanceTo(d)*R<r&&(e.win??=wins(l,f,x+i,y+j,e)))return e}return null}
 const p=V(),d2=V();
 // Roślina za blisko nasady olbrzyma odsuwa się od niego na odległość need (między nasadą a pniem mieści się wtedy bohater, bez kieszeni, w której staje).
 // Nic nie znika: gdy nowe miejsce jest zajęte (droga, dom), zostaje stare.
 function aside(f,o,need,c){let e=near0(f,o.d,need)?.d;if(!e&&o.site)for(const a of anchors(o.site))if(a.d.distanceTo(o.d)*R<need*(a.sc>1.2?1.15:1)){e=a.d;if(a.sc>1.2)need*=1.15;break}
  if(!e)return o.d;const v=V().subVectors(o.d,e);if(v.lengthSq()*R*R<1)return o.d;const x=v.setLength(need/R).add(e).normalize();return !own(f,x)||near0(f,x,need*.97)||!freeAt(x,c)?o.d:x}
 // kłoda: pierwszy z dwunastu obrotów, przy którym nie opiera się o nasadę olbrzyma ani o pień (inaczej: tylko olbrzymy, na końcu obrót wylosowany)
 const LOGS=[-1,-.6,-.2,.2,.6,1];
 function turn(f,o,len){let alt=null;for(let t=0;t<12;t++){const yaw=(o.y*tau+t*Math.PI/12)%tau,e=V().addScaledVector(eastOf(o.d),Math.cos(yaw)).addScaledVector(southOf(o.d),-Math.sin(yaw)),P=LOGS.map(q=>V().copy(o.d).addScaledVector(e,len*q/R).normalize());
   if(P.some(q=>near0(f,q,15.5)))continue;if(!P.some(q=>near0(f,q,7.5,1)))return yaw;alt??=yaw}return alt??o.y*tau}
 function slope(f,d,r,step=5){const a=V().copy(d);a.setComponent(f.i,a.getComponent(f.i)+step/R).normalize();const c=V().copy(d);c.setComponent(f.j,c.getComponent(f.j)+step/R).normalize();return Math.hypot(ground(b,a)-r,ground(b,c)-r)/step}
 const pit=d=>b.pits?.some(q=>d.distanceTo(q.n)*R<q.r*1.05);
 // kafel drzew: lista liczb [rodzaj, x,y,z (od środka planety), skala, obrót, pochylenie, ...]
 const W=8;
 function put(out,k,d,r,s,yaw,tilt=0,extra=0){out.push(k,d.x*r,d.y*r,d.z*r,s,yaw,tilt,extra)}
 function trees(f,cx,cy){const out=[],N=R/TREE,u0=cx/N,v0=cy/N;
  for(let l=0;l<5;l++){const n=Math.round(R/L[l].step),x0=Math.ceil(u0*n-1e-9),x1=Math.ceil((cx+1)/N*n-1e-9),y0=Math.ceil(v0*n-1e-9),y1=Math.ceil((cy+1)/N*n-1e-9);
   for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++){const o=cand(l,f,x,y);if(!o||!(o.win??=wins(l,f,x,y,o))||pit(o.d))continue;
    if(l&&near0(f,o.d,l===1?11.5:l===2?10:l===3?17:11))continue;
    const od=l&&l!==3?aside(f,o,[0,15.5,14.8,0,15.5][l],L[l].c):o.d,r=ground(b,od);if(r<tide+[5,3.2,2,2.4,1.6][l])continue;const sl=slope(f,od,r);if(sl>[.42,.62,.7,.24,.8][l])continue;let yaw=o.y*tau;
    if(l===0)put(out,o.t<.40?0:o.t<.76?1:2,o.d,r-.9-sl*3,.86+.28*o.s,yaw,(o.t-.5)*.05);
    else if(l===1)put(out,3+(o.w>.6?(o.t<.55?0:2):(o.t<.6?1:o.t<.8?0:2)),od,r-.35-sl,.78+.44*o.s,yaw,(o.t-.5)*.09);
    else if(l===2){if(o.g>.8&&o.t<.5)continue;put(out,o.w>.55?(o.t<.42?K.mlode1:o.t<.68?K.mlode2:K.mlode0):(o.t<.36?K.mlode0:o.t<.72?K.mlode3:K.mlode1),od,r-.2-sl*.4,.72+.55*o.s,yaw,(o.t-.5)*.12)}
    else if(l===3){const k=o.t<.55?0:1,len=k?13.5:23,s=.86+.24*o.s;yaw=turn(f,o,len*s);const e=V().addScaledVector(eastOf(o.d),Math.cos(yaw)).addScaledVector(southOf(o.d),-Math.sin(yaw)),a=ground(b,p.copy(o.d).addScaledVector(e,len*s/R).normalize()),c=ground(b,d2.copy(o.d).addScaledVector(e,-len*s/R).normalize());if(o.site&&(!freeAt(p,2)||!freeAt(d2,2)))continue;put(out,K.kloda0+k,o.d,Math.min(r,(a+c)/2)-.35,s,yaw,0,Math.atan2(a-c,2*len*s))}
    else put(out,o.t<.45?K.glaz0:K.glaz1,od,r-.5-sl,.55+.75*o.s*o.s,yaw,(o.t-.5)*.3)}}
  // ustawione ręcznie: rama lądowiska, Matka
  for(const s of sites){const c=dir(f,(cx+.5)/N,(cy+.5)/N,p);if(c.dot(s.axis)<.9997)continue;for(const a of anchors(s)){if(!own(f,a.d))continue;const q=Math.abs(a.d.getComponent(f.ax)),u=a.d.getComponent(f.i)/q,v=a.d.getComponent(f.j)/q;if(u<u0||u>=(cx+1)/N||v<v0||v>=(cy+1)/N)continue;const r=ground(b,a.d);if(r>tide+3&&!pit(a.d))put(out,a.k,a.d,r-1.4,a.sc,(a.x*7.3+a.z)%tau)}}
  return out}
 const _e=V(),_s=V();const eastOf=d=>_e.set(0,1,0).cross(d).normalize(),southOf=d=>{eastOf(d);return _s.copy(_e).cross(d)};
 const freeAt=(d,c)=>{const s=local(d);return !s||free(s,lc.x,lc.z,c)};
 // kafel podszytu: wysokość gruntu z siatki 9x9 (dwuliniowo), rośliny wg wilgotności, cienia i odległości od ścieżki
 function floor(f,cx,cy){const out=[],N=R/FLOOR,G=8,h=new Float64Array((G+1)*(G+1));
  for(let i=0;i<=G;i++)for(let j=0;j<=G;j++)h[i*(G+1)+j]=ground(b,dir(f,(cx+i/G)/N,(cy+j/G)/N,p));
  const mid=dir(f,(cx+.5)/N,(cy+.5)/N),near=!!local(mid),rough=b.pits?.some(q=>mid.distanceTo(q.n)*R<q.r*1.2+FLOOR),rnd=random((h32(cx,cy,b.seed+f.id*13)*4294967296)>>>0);
  const H=(u,v,d)=>{if(rough)return ground(b,d);u*=G;v*=G;const i=Math.min(G-1,u|0),j=Math.min(G-1,v|0),a=u-i,c=v-j,o=i*(G+1)+j;return (h[o]*(1-c)+h[o+1]*c)*(1-a)+(h[o+G+1]*(1-c)+h[o+G+2]*c)*a};
  const n=10;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=(i+rnd())/n,v=(j+rnd())/n,q=rnd(),t=rnd(),s=rnd(),y=rnd()*tau,d=dir(f,(cx+u)/N,(cy+v)/N,d2);if(!own(f,d))continue;
   const r=H(u,v,d);if(r<tide+1.2||pit(d))continue;let k=-1,sc=1,off=.12,cls=4;const g=glade(b,d),w=wet(b,d),cl=noise(d.x*R/17+3,d.y*R/17,d.z*R/17);
   // kępy: gatunek z pola o promieniu ok. 10 j., nie z losu na sztukę, więc rośliny stoją łanami
   const lush=S(cl,.34,.62);
   if(q<(.20+.46*lush)*(1-.55*g)*(.65+.45*w)){const z=noise(d.x*R/26+11,d.y*R/26+5,d.z*R/26);k=w>.45&&z>.54?(z>.66?K.taro1:K.taro0):z<.36?K.paproc1:t<.82?K.paproc0:K.paproc1;sc=(k>=K.taro0?.62:.60)+.70*s*(.6+.5*lush)}
   else if(q<.60-.12*g){k=K.runo0;sc=.52+.55*s;cls=5}
   else if(q<.76-.16*g){k=K.sciolka0;sc=.75+.8*s;off=.02;cls=5}
   else if(q>.988-.012*w&&g<.6){k=K.grzyby0;sc=.6+.9*s*s;off=.05}
   if(k<0)continue;let b1=1;if(near){const q1=local(d);if(q1){if(!free(q1,lc.x,lc.z,cls))continue;const hy=Math.hypot(lc.x,lc.z);if(hy<112&&t>.30+.5*S(hy,80,112))continue;if(lc.z>200&&lc.z<470){const td=trailDist(lc.x,lc.z);if(td<6.5&&k!==K.sciolka0){sc*=.62}}}}
   put(out,k,d,r-off,sc,y,k===K.sciolka0?0:(t-.5)*.16)}
  // korzenie i grzyby wokół olbrzymów, krąg grzybów przy Matce
  const n0=Math.round(R/22),a0=Math.ceil(cx/N*n0),a1=Math.ceil((cx+1)/N*n0),b0=Math.ceil(cy/N*n0),b1=Math.ceil((cy+1)/N*n0);
  const ring=(d,k,sc,salt)=>{const rr=random((h32(salt,k,b.seed)*4294967296)>>>0),e=eastOf(d).clone(),so=southOf(d).clone(),m=sc>1.2?15:7;for(let q=0;q<m;q++){const a=q*2.399963+rr()*.7,far=(sc>1.2?13.5:9.5+rr()*5)*sc,x=V().copy(d).addScaledVector(e,Math.cos(a)*far/R).addScaledVector(so,Math.sin(a)*far/R).normalize(),r=ground(b,x);if(r<tide+1||!freeAt(x,5))continue;const kind=q%3===0?K.korzen0:q%3===1?K.paproc0:K.grzyby0;put(out,kind,x,r-(kind===K.korzen0?.18:.1),kind===K.grzyby0?.55+rr()*(sc>1.2?1.5:.8):.75+rr()*.6,kind===K.korzen0?-a:rr()*tau)}};
  for(let x=a0;x<a1;x++)for(let y=b0;y<b1;y++){const o=cand(0,f,x,y);if(o&&(o.win??=wins(0,f,x,y,o))&&!pit(o.d))ring(o.d,0,.86+.28*o.s,x*8191+y)}
  if(near)for(const s of sites)for(const a of anchors(s)){if(!own(f,a.d))continue;const q=Math.abs(a.d.getComponent(f.ax)),u=a.d.getComponent(f.i)/q*N,v=a.d.getComponent(f.j)/q*N;if(Math.floor(u)===cx&&Math.floor(v)===cy)ring(a.d,a.k,a.sc,Math.round(a.x*31+a.z))}
  return out}
 return {trees,floor,W,faces:FC,dir,free,local:d=>{const s=local(d);return s?{x:lc.x,z:lc.z,s}:null},at:(i,x,z)=>at(sites[i],x,z),sites,glade:d=>glade(b,d),wet:d=>wet(b,d),clear(){for(const m of memo)m.clear()}}
}
