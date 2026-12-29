// SILNIK LASU: rozmieszczenie. Każde oczko stałej siatki kierunków (motion/grid.js) jest czystą funkcją planety i ziarna:
// ten sam las niezależnie od drogi bohatera, kolejności budowy i liczby klatek (test/wild/las-nemea.cjs, test/wild/las-zielona.cjs).
// Warstwy: olbrzymy > środkowe > młode, kłody, głazy (kafel TREE) oraz podszyt (kafel FLOOR). Odstępy: kandydat zostaje, gdy w promieniu
// nie ma silniejszego (los z oczka), więc sąsiednie kafle zgadzają się bez wymiany danych.
// Gatunki, gęstości, pola i strefy zakazane daje opis biomu: motion/biome-nemea.js, motion/biome-zielona.js.
import * as T from 'three';
import {random,tau} from './grove.js';
import {NEMEA} from './biome-nemea.js';
export * from './biome-nemea.js'; // KINDS, K, FIELD, groundPath... NEMEI: używają ich grunt (frontier.js) i testy
const V=(...a)=>new T.Vector3(...a);
export const TREE=64,FLOOR=32;
export function forestPlan(b,ground,bio=NEMEA,lm=null){
 const R=b.R,tide=b.sea===undefined?-Infinity:R*(1+b.sea);
 const pola=bio.pola(b),Z=bio.miejsca(b,ground,tide,lm),{local,anchors}=Z,{glade,wet}=pola;
 const h32=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1103515245);h^=h>>>16;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/4294967296};
 const FC=[];for(let ax=0;ax<3;ax++)for(const sign of [1,-1])FC.push({ax,sign,i:(ax+1)%3,j:(ax+2)%3,id:ax*2+(sign<0?1:0)});
 const own=(f,d)=>{const a=Math.abs(d.getComponent(f.ax));return a>=Math.abs(d.getComponent(f.i))&&a>=Math.abs(d.getComponent(f.j))&&d.getComponent(f.ax)*f.sign>0};
 const dir=(f,u,v,o=V())=>o.setComponent(f.ax,f.sign).setComponent(f.i,u).setComponent(f.j,v).normalize();
 // kandydat warstwy L w drobnym oczku (x,y) ściany f; null = odpada. Pamięć podręczna, bo sąsiedzi pytają o to samo
 const L=bio.warstwy;
 const memo=L.map(()=>new Map());
 function cand(l,f,x,y){const q=L[l],m=memo[l],key=((f.id*65536+x+32768)*131072)+y+65536;let o=m.get(key);if(o!==undefined)return o;
  if(m.size>40000)m.clear();const N=Math.round(R/q.step),s=b.seed+q.salt+f.id*7;o=null;
  const d=dir(f,(x+.12+.76*h32(x,y,s))/N,(y+.12+.76*h32(x,y,s+1))/N);
  if(own(f,d)){const g=glade(d),w=wet(d),p=h32(x,y,s+2);
   if(bio.zostaje(l,g,w,p,d,b)){const s1=local(d);if(!s1||Z.ok(s1,d,q.c))o={d,p:h32(x,y,s+3),g,w,s:h32(x,y,s+4),t:h32(x,y,s+5),y:h32(x,y,s+6),site:s1}}}
  m.set(key,o);return o}
 function wins(l,f,x,y,o){const q=L[l],n=2;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){if(!i&&!j)continue;const e=cand(l,f,x+i,y+j);if(e&&e.p>o.p&&e.d.distanceTo(o.d)*R<q.r)return false}
  if(o.site)for(const a of anchors(o.site))if(a.d.distanceTo(o.d)*R<bio.odReki(l))return false;return true}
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
   if(P.some(q=>near0(f,q,bio.klodaOd[0])))continue;if(!P.some(q=>near0(f,q,bio.klodaOd[1],1)))return yaw;alt??=yaw}return alt??o.y*tau}
 function slope(f,d,r,step=5){const a=V().copy(d);a.setComponent(f.i,a.getComponent(f.i)+step/R).normalize();const c=V().copy(d);c.setComponent(f.j,c.getComponent(f.j)+step/R).normalize();return Math.hypot(ground(b,a)-r,ground(b,c)-r)/step}
 // zalany las: grunt pod wodą (ground() kończy się na poziomie morza); bg(d) > 0 = bagno
 const bag=bio.bagno&&b.bagno?b.bagno:null,bg=d=>bag&&bag.waga(d)>bio.bagno.prog,wPod=(d,r)=>r>tide+.01?r:tide+Math.min(0,bag.dno(d));
 const pit=d=>b.pits?.some(q=>d.distanceTo(q.n)*R<q.r*1.05);
 // kafel drzew: lista liczb [rodzaj, x,y,z (od środka planety), skala, obrót, pochylenie, ...]
 const W=8;
 function put(out,k,d,r,s,yaw,tilt=0,extra=0){out.push(k,d.x*r,d.y*r,d.z*r,s,yaw,tilt,extra)}
 // out.ids: stały numer egzemplarza (ściana/warstwa/oczko siatki), nie zależy od kafli sąsiednich, kraterów ani kolejności budowy
 function trees(f,cx,cy){const out=[],ids=out.ids=[],N=R/TREE,u0=cx/N,v0=cy/N;
  for(let l=0;l<5;l++){const n=Math.round(R/L[l].step),x0=Math.ceil(u0*n-1e-9),x1=Math.ceil((cx+1)/N*n-1e-9),y0=Math.ceil(v0*n-1e-9),y1=Math.ceil((cy+1)/N*n-1e-9);
   for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++){const o=cand(l,f,x,y);if(!o||!(o.win??=wins(l,f,x,y,o))||pit(o.d))continue;
    const mk=bg(o.d);if(l&&near0(f,o.d,(mk?bio.bagno:bio).odOlbrzyma[l])||mk&&l===2&&near0(f,o.d,bio.bagno.odSrodkowego,1))continue;
    const od=l&&l!==3&&(!mk||l===1)?aside(f,o,(mk?bio.bagno:bio).odsun[l],L[l].c):o.d;let r=ground(b,od);if(mk)r=wPod(od,r);else if(r<tide+bio.nadWoda[l])continue;const sl=slope(f,od,r);if(sl>bio.spadek[l])continue;let yaw=o.y*tau;
    if(l===3){const {k,len,s,glebiej}=bio.kloda(o,b);yaw=turn(f,o,len*s);const e=V().addScaledVector(eastOf(o.d),Math.cos(yaw)).addScaledVector(southOf(o.d),-Math.sin(yaw)),a=ground(b,p.copy(o.d).addScaledVector(e,len*s/R).normalize()),c=ground(b,d2.copy(o.d).addScaledVector(e,-len*s/R).normalize());if(o.site&&(!freeAt(p,2)||!freeAt(d2,2)))continue;put(out,k,o.d,Math.min(r,(a+c)/2)-glebiej,s,yaw,0,Math.atan2(a-c,2*len*s));ids.push(f.id+'/'+l+'/'+x+'/'+y)}
    else{const w=bio.gatunek(l,o,r,sl,r-tide,b);if(w){put(out,w[0],od,w[1],w[2],yaw,w[3]);ids.push(f.id+'/'+l+'/'+x+'/'+y)}}}}
  // ustawione ręcznie: rama lądowiska i Matka na NEMEI, pradawne dęby na ZIELONEJ
  const mid=dir(f,(cx+.5)/N,(cy+.5)/N);let nr=0;for(const a of Z.reczne(mid)){nr++;if(!inTile(f,a.d,N,cx,cy))continue;const r=ground(b,a.d);if(r>tide+3&&!pit(a.d)){const w=bio.reka(a,r);put(out,w[0],a.d,w[1],w[2],w[3]);ids.push(f.id+'/r/'+cx+'/'+cy+'/'+nr)}}
  // głazy i krzewy przypisane do miejsca (reszta ozdób: kafel podszytu)
  if(Z.ozdoby){nr=0;for(const o of Z.ozdoby(mid)){nr++;if(o.k<bio.runo&&inTile(f,o.d,N,cx,cy)&&!pit(o.d)){put(out,o.k,o.d,o.r,o.s,o.yaw,o.tilt||0,o.extra||0);ids.push(f.id+'/o/'+cx+'/'+cy+'/'+nr)}}}
  return out}
 const inTile=(f,d,N,cx,cy)=>{if(!own(f,d))return false;const q=Math.abs(d.getComponent(f.ax));return Math.floor(d.getComponent(f.i)/q*N)===cx&&Math.floor(d.getComponent(f.j)/q*N)===cy};
 const _e=V(),_s=V();const eastOf=d=>_e.set(0,1,0).cross(d).normalize(),southOf=d=>{eastOf(d);return _s.copy(_e).cross(d)};
 const freeAt=(d,c)=>{const s=local(d);return !s||Z.ok(s,d,c)};
 // rodzaje leżące na gruncie (zaspy): oś w górę po normalnej stoku, a nie po pionie planety, więc brzeg nie wystaje na zboczu; [pochylenie, przechył do kątów YXZ, spadek]; powyżej bio.naStok.spadek śnieg się zsuwa i rośnie tam bio.naStok.zamiast
 const lezy=(k,d,yaw)=>{if(!bio.naStok?.k.includes(k))return null;const w=3,e=eastOf(d).clone(),s=southOf(d).clone(),g=v=>(ground(b,p.copy(d).addScaledVector(v,w/R).normalize())-ground(b,p.copy(d).addScaledVector(v,-w/R).normalize()))/(2*w);
  const x=-g(e),z=-g(s),l=Math.hypot(x,1,z),c=Math.cos(yaw),q=Math.sin(yaw);return [Math.atan2((x*q+z*c)/l,1/l),-Math.asin((x*c-z*q)/l),Math.hypot(x,z)]};
 // kafel podszytu: wysokość gruntu z siatki 9x9 (dwuliniowo), rośliny wg wilgotności, cienia i odległości od ścieżki
 function floor(f,cx,cy){const out=[],N=R/FLOOR,G=8,h=new Float64Array((G+1)*(G+1));
  for(let i=0;i<=G;i++)for(let j=0;j<=G;j++)h[i*(G+1)+j]=ground(b,dir(f,(cx+i/G)/N,(cy+j/G)/N,p));
  const mid=dir(f,(cx+.5)/N,(cy+.5)/N),bagT=bag&&mid.dot(bag.n)>bag.cos-.0002,near=!!local(mid),rough=b.pits?.some(q=>mid.distanceTo(q.n)*R<q.r*1.2+FLOOR),rnd=random((h32(cx,cy,b.seed+f.id*13)*4294967296)>>>0);
  const H=(u,v,d)=>{if(rough)return ground(b,d);u*=G;v*=G;const i=Math.min(G-1,u|0),j=Math.min(G-1,v|0),a=u-i,c=v-j,o=i*(G+1)+j;return (h[o]*(1-c)+h[o+1]*c)*(1-a)+(h[o+G+1]*(1-c)+h[o+G+2]*c)*a};
  const n=bio.gestosc;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=(i+rnd())/n,v=(j+rnd())/n,q=rnd(),t=rnd(),s=rnd(),y=rnd()*tau,d=dir(f,(cx+u)/N,(cy+v)/N,d2);if(!own(f,d))continue;
   let r=H(u,v,d);const mk=bagT&&bg(d);if(mk)r=wPod(d,r);if(!mk&&r<tide+bio.nadWodaRuno||pit(d))continue;
   const c=bio.podszyt(d,q,t,s,glade(d),wet(d),R,b,r-tide);if(!c)continue;if(near){const q1=local(d);if(q1){if(!Z.ok(q1,d,c.cls))continue;if(!Z.runo(d,c,q1))continue}}
   if(c.naWodzie)r=tide+.05;
   const na=lezy(c.k,d,y);if(na&&na[2]>bio.naStok.spadek)put(out,bio.naStok.zamiast,d,r-.05,c.sc,y,(t-.5)*.16);else if(na)put(out,c.k,d,r-c.off,c.sc,y,na[0],na[1]);else put(out,c.k,d,r-c.off,c.sc,y,c.plasko?0:(t-.5)*.16)}
  // rośliny wokół olbrzymów i drzew ustawionych ręcznie
  const wo=bio.wokol,krok=bio.warstwy[0].step,n0=Math.round(R/krok),a0=Math.ceil(cx/N*n0),a1=Math.ceil((cx+1)/N*n0),b0=Math.ceil(cy/N*n0),b1=Math.ceil((cy+1)/N*n0);
  const ring=(d,k,sc,salt)=>{const rr=random((h32(salt,k,b.seed)*4294967296)>>>0),e=eastOf(d).clone(),so=southOf(d).clone(),m=wo.ile(sc);for(let q=0;q<m;q++){const a=q*2.399963+rr()*.7,far=wo.daleko(sc,wo.los(sc)?rr():0),x=V().copy(d).addScaledVector(e,Math.cos(a)*far/R).addScaledVector(so,Math.sin(a)*far/R).normalize(),r=ground(b,x);if(r<tide+1||!freeAt(x,5))continue;const [kind,off,s1,yaw]=wo.roslina(q,sc,a,rr),na=lezy(kind,x,yaw);if(na&&na[2]>bio.naStok.spadek)continue;put(out,kind,x,r-off,s1,yaw,na?na[0]:0,na?na[1]:0)}};
  for(let x=a0;x<a1;x++)for(let y=b0;y<b1;y++){const o=cand(0,f,x,y);if(o&&(o.win??=wins(0,f,x,y,o))&&!pit(o.d))ring(o.d,0,wo.skala(o),x*8191+y)}
  if(near)for(const a of Z.reczne(mid))if(inTile(f,a.d,N,cx,cy))ring(a.d,a.k,a.sc,Math.round(a.x*31+a.z));
  // rośliny przypisane do miejsca (ruiny, brzeg strumienia): kierunek, wysokość i obrót policzone w opisie biomu
  if(Z.ozdoby)for(const o of Z.ozdoby(mid))if(o.k>=bio.runo&&inTile(f,o.d,N,cx,cy)&&!pit(o.d))put(out,o.k,o.d,o.r,o.s,o.yaw,o.tilt||0,o.extra||0);
  return out}
 return {bio,trees,floor,W,faces:FC,dir,free:Z.free,local:d=>{const s=local(d);return s?{x:Z.lc?.x,z:Z.lc?.z,s}:null},at:Z.at,sites:Z.sites,miejsca:Z,glade,wet,clear(){for(const m of memo)m.clear()}}
}
