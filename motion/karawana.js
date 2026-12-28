/* WĘDRÓWKA STADA na PIASKOWEJ: długi rząd idzie stałą trasą między STUDNIĄ NIEBA a otwartą równiną. Przewodnik na czele, młode w środku.
   Trasa powstaje raz z ziarna planety (kierunki od jej środka, więc nie zależy od strefy ani drogi bohatera). Miejsce rzędu na trasie jest
   czystą funkcją zegara: dopóki bohater jest daleko, istnieje tylko ta liczba. Ciała (ten sam gatunek i silnik co stada) dochodzą do listy
   strefy, gdy rząd jest bliżej niż BLISKO, i znikają za DALEKO. Nic nie trafia do zapisu gry (b.karawana żyje tyle, co sesja).
   Obieg: picie w oazie -> marsz z postojem w drodze -> wypas na równinie -> powrót tą samą trasą. Spłoszenie, noc i burza wstrzymują zegar. */
import * as T from 'three';
import {erg,koryto} from './biome-piaskowa.js';
export const SKLAD=['lead','adult','adult','adult','young','adult','young','young','adult','adult','adult'],ODSTEP=8.5,KROK=4,V=4.3,BLISKO=340,DALEKO=400;
const N=SKLAD.length,OGON=(N-1)*ODSTEP,PICIE=70,WYPAS=65,POSTOJ=24,DROGA=470;
const los=(s,k)=>{const v=Math.sin(s*127.1+k*311.7+9.2)*43758.5453;return v-Math.floor(v)};
/* trasa w układzie oazy (+z = wyjście z kotła): kolejne kroki po 4 j., skręt wybiera najłagodniejszy i wolny kierunek. ground(d) promień gruntu, zajete(d) przeszkoda,
   gesto(d) 0..1 zarośla: stado woli otwarty piasek, gdzie widać drapieżnika (i gdzie widać stado) */
export function* wytycz(m,R,seed,ground,zajete,gesto=()=>0){
 const pkt=(x,z)=>new T.Vector3().copy(m.n).multiplyScalar(R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize(),brzeg=(m.dane.tafla?.[2]??-12)+(m.dane.tafla?.[3]??17.5)+3.5;let best=null;
 for(let proba=0;proba<9;proba++){
  const cel=(proba-4)*.36+(los(seed,proba)-.5)*.3,xy=[];let x=m.dane.tafla?.[0]||0,z=brzeg,kurs=0,zle=0,gaszcz=0;xy.push([x,z]);
  while(xy.length*KROK<DROGA){
   const s=xy.length*KROK,chce=s<60?0:cel+.38*Math.sin(s/70+seed+proba);let b=1e9,bk=kurs;
   for(const e of s<60?[0]:[0,.12,-.12,.26,-.26,.45,-.45,.7,-.7]){
    const k=kurs+e,ax=x+Math.sin(k)*KROK,az=z+Math.cos(k)*KROK,far=pkt(x+Math.sin(k)*26,z+Math.cos(k)*26),near=pkt(ax,az),
     c=Math.abs(k-chce)*3+Math.abs(e)*2+Math.abs(ground(far)-ground(near))*.35+(zajete(far)?40:0)+gesto(far)*1.6+gesto(near)+(zajete(near)?200:0);
    if(c<b){b=c;bk=k}}
   kurs=bk;x+=Math.sin(kurs)*KROK;z+=Math.cos(kurs)*KROK;xy.push([x,z]);gaszcz+=gesto(pkt(x,z));if(b>30)zle+=b>150?10:1}
  const ocena=zle*20+gaszcz;if(!best||ocena<best.ocena)best={zle,xy,ocena,gaszcz};yield}
 return {dirs:best.xy.map(([x,z])=>pkt(x,z)),L:(best.xy.length-1)*KROK,zle:best.zle,gaszcz:best.gaszcz/best.xy.length}}
/* gdzie jest rząd: faza i droga czoła od początku marszu. Cykl: picie, tam, wypas, powrót */
export function rozklad(L){const mid=Math.round(L*.52),marsz=(L+OGON)/V+POSTOJ;
 return {cykl:PICIE+WYPAS+2*marsz,mid,o(t){t=((t%this.cykl)+this.cykl)%this.cykl;
  if(t<PICIE)return ['picie',0];t-=PICIE;if(t<marsz)return ['tam',...this.czolo(t)];t-=marsz;if(t<WYPAS)return ['wypas',0];return ['powrot',...this.czolo(t-WYPAS)]},
  czolo(t){const a=mid/V;return t<a?[t*V,false]:t<a+POSTOJ?[mid,true]:[(t-POSTOJ)*V,false]}}}
export function karawana(G,F,{b,ground,inv,kepa,obstacle,wersja}){
 const st=b.karawana??={wstrzymanie:0,zabite:new Set(),trasa:null},q=new T.Vector3(),out=[0,0,0],pt=[0,0,0,1],to=(x,z,v)=>{out[0]=x;out[1]=z;out[2]=v;return out};
 const pack={x:0,z:0,hx:0,hz:0,flee:0,fx:0,fz:0,ft:0,id:7,m:[]},stats={sploszenia:0,odbudowy:0,maxMs:0};
 let lista=null,xs,zs,om,wer=-1,kol=0,faza='picie',s=0,stoi=false,czeka=0,rozbite=false,noc=false,zle=0,hx=1e9,hz=1e9,mapa=null;
 const miejsce=()=>{const m=(F.miejsca?.of(b)||[]).find(m=>m.dane?.tafla);return m&&!(b.absT>0||b.cutT>0)?m:null};
 // dziewięć prób trasy (po ok. 4 ms), jedna na klatkę; naraz=true: od razu do końca
 let praca=null;
 function trasa(naraz=true){const m=miejsce();if(!m)return null;if(!st.trasa){praca??=wytycz(m,b.R,b.seed||1,ground,d=>{const c=F.miejsca.blocked(b,d,12);return c&&c!==m||F.vales?.taken?.(b,d,false)},d=>1-.9*erg(b,d)+.5*koryto(b,d));let k;do{const t0=performance.now();k=praca.next();stats.maxMs=Math.max(stats.maxMs,performance.now()-t0)}while(naraz&&!k.done);if(!k.done)return null;const T0=k.value;T0.r=rozklad(T0.L);T0.m=m;st.trasa=T0;praca=null}return st.trasa}
 const zegar=t=>t+los(b.seed||1,9)*600-st.wstrzymanie;
 // trasa w układzie strefy, liczona po każdej jej przebudowie
 function uklad(){const D=st.trasa.dirs,n=D.length;xs=new Float32Array(n);zs=new Float32Array(n);om=new Float32Array(n);const I=inv();D.forEach((d,i)=>{q.copy(d).transformDirection(I);xs[i]=q.y>.05?q.x/q.y*b.R:1e6;zs[i]=q.y>.05?q.z/q.y*b.R:1e6});
  const c=q.copy(st.trasa.m.n).transformDirection(I);mapa={x:c.x/c.y*b.R,z:c.z/c.y*b.R};
  // punkty przy stawie: łuk brzegu od strony wyjścia
  const m=st.trasa.m,[tx,,tz,tr]=m.dane.tafla,w=(x,z)=>{q.copy(m.n).multiplyScalar(b.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize().transformDirection(I);return [q.x/q.y*b.R,q.z/q.y*b.R]};mapa.staw=w(tx,tz);mapa.picie=SKLAD.map((_,k)=>{const a=((k%2?1:-1)*Math.ceil(k/2))/((N-1)/2)*1.18;return w(tx+Math.sin(a)*(tr+2.2),tz+Math.cos(a)*(tr+2.2))});
  wer=-1}
 // omijanie kęp i kamieni: dla każdego punktu trasy przesunięcie w bok, po kilkanaście punktów na klatkę
 const BOK=[0,3,-3,6,-6,9,-9,12,-12];
 function omin(){const n=xs.length;if(wer!==wersja()){wer=wersja();kol=0}for(let j=0;j<10&&kol<n;kol++){const i=kol;if(Math.hypot(xs[i]-hx,zs[i]-hz)>260)continue;j++;const a=Math.max(0,i-1),c=Math.min(n-1,i+1),dx=xs[c]-xs[a],dz=zs[c]-zs[a],l=Math.hypot(dx,dz)||1,p=i?om[i-1]:0;let best=1e9,v=0;
   for(const e of i<15?BOK.slice(0,3):BOK){const x=xs[i]+dz/l*e,z=zs[i]-dx/l*e,k=(kepa(x,z,2.4)+(obstacle(x,z)>0?3:0))*10+Math.abs(e)*.25+Math.abs(e-p)*.9;if(k<best){best=k;v=e}}om[i]=v}}
 // punkt na trasie w odległości d od oazy, z ominięciem przeszkód i bohatera
 function punkt(d){const n=xs.length,f=Math.max(0,Math.min(n-1.001,d/KROK)),i=f|0,u=f-i,x=xs[i]+(xs[i+1]-xs[i])*u,z=zs[i]+(zs[i+1]-zs[i])*u,dx=xs[i+1]-xs[i],dz=zs[i+1]-zs[i],l=Math.hypot(dx,dz)||1;let e=0,w=0;for(let j=-3;j<=4;j++){const c=i+j;if(c<0||c>=n)continue;const g=4.5-Math.abs(j-u);e+=om[c]*g;w+=g}e/=w;
  pt[0]=x+dz/l*e;pt[1]=z-dx/l*e;pt[2]=dx/l;pt[3]=dz/l;const ax=pt[0]-hx,az=pt[1]-hz,L=Math.hypot(ax,az);if(L<50){const strona=(ax*dz-az*dx)>=0?1:-1,p=Math.sqrt(Math.max(0,2500-L*L*.999))*.9*(1-L/50*.5);pt[0]+=dz/l*strona*p;pt[1]-=dx/l*strona*p}return pt}
 const slot=k=>s-k*ODSTEP;
 // cel zwierzęcia k: miejsce w rzędzie albo swoje miejsce postoju. pt[2..3] = kurs; zwraca true, gdy cel jest w rzędzie
 function cel(o){const k=o.rzad-1,L=st.trasa.L,d=slot(k),marsz=faza==='tam'||faza==='powrot';let przy=faza==='picie'?0:1;
  if(marsz){const wyszlo=d>0,doszlo=d>=L;if(wyszlo&&!doszlo){punkt(faza==='tam'?d:L-d);if(faza==='powrot'){pt[2]*=-1;pt[3]*=-1}const c=Math.sin(o.id*2.4)*.9,x=pt[2];pt[0]+=pt[3]*c;pt[1]-=x*c;return true}
   przy=(faza==='tam')===doszlo?1:0}
  if(!przy){pt[0]=mapa.picie[k][0];pt[1]=mapa.picie[k][1]}else{const n=xs.length-1,a=k*2.4+.7,r=6.4*Math.sqrt(k+.3);pt[0]=xs[n]+Math.sin(a)*r;pt[1]=zs[n]+Math.cos(a)*r;
   if(o.wv!==wer||o.wt===undefined){o.wv=wer;o.wt=0;o.wx=o.wz=0;for(const e of [0,4,7,10]){let ok=false;for(let j=0;j<(e?8:1);j++){const x=pt[0]+Math.sin(j*.785)*e,z=pt[1]+Math.cos(j*.785)*e;if(!kepa(x,z,2.6)&&!(obstacle(x,z)>0)){o.wx=x-pt[0];o.wz=z-pt[1];ok=true;break}}if(ok)break}}pt[0]+=o.wx;pt[1]+=o.wz}
  o.przy=przy;return false}
 function dodaj(people){for(let k=0;k<N;k++)if(!st.zabite.has(k)){const o={id:300+k,rzad:k+1,wiek:SKLAD[k],hostile:false,phase:k*1.31,yaw:0,sc:1,walk:0,hp:3,cool:0,warn:0,pack,x:0,z:0,home:{x:0,z:0}};pack.m.push(o);cel(o);o.x=pt[0];o.z=pt[1];o.yaw=Math.atan2(pt[2],pt[3])||0;people.push(o)}lista=people}
 function zdejmij(people){if(!pack.m.length)return;for(let i=people.length-1;i>=0;i--)if(people[i].rzad)people.splice(i,1);pack.m.length=0;pack.flee=0;rozbite=false;czeka=0;lista=null}
 // po przebudowie strefy: ta sama gromada w nowym układzie współrzędnych
 function przestaw(people){xs=null;if(!pack.m.length)return;const I=inv();for(const o of pack.m){if(o.world){q.copy(o.world).sub(b.ctr).normalize().transformDirection(I);const y=Math.max(.05,q.y);o.x=q.x/y*b.R;o.z=q.z/y*b.R}o.fear=0;o.wt=undefined;if(!people.includes(o))people.push(o)}lista=people}
 function update(dt,t,night,sky,people,local){
  const TR=trasa(false);if(!TR){zdejmij(people);return}
  if(!xs)uklad();hx=local?local.x:1e9;hz=local?local.z:1e9;noc=night;zle=sky?Math.max(0,Math.min(1,(sky.precip-.35)*2.5)):0;if(sky?.kind==='sandstorm'||sky?.sand>.5)zle=1;
  const r=TR.r.o(zegar(t));faza=r[0];s=r[1];stoi=!!r[2];
  punkt(faza==='picie'?0:faza==='wypas'?TR.L:faza==='tam'?Math.min(TR.L,s-OGON/2):TR.L-Math.min(TR.L,s-OGON/2));pack.hx=pt[0];pack.hz=pt[1];const D=local?Math.hypot(pt[0]-hx,pt[1]-hz):1e9;
  if(!pack.m.length){if(D<BLISKO&&st.zabite.size<N)dodaj(people);else return}
  else if(D>DALEKO&&pack.m.every(o=>Math.hypot(o.x-hx,o.z-hz)>DALEKO-60)){zdejmij(people);return}
  omin();
  // środek gromady, strach i rozproszenie
  let n=0,x=0,z=0,daleko=0;for(const o of pack.m){if(o.hp<=0){if(!(o.down>0))st.zabite.add(o.rzad-1);continue}n++;x+=o.x;z+=o.z;cel(o);const e=Math.hypot(pt[0]-o.x,pt[1]-o.z);if(e>daleko)daleko=e}
  if(n){pack.x=x/n;pack.z=z/n}
  if(pack.flee>0){pack.flee-=dt;pack.ft+=dt;if(!rozbite){rozbite=true;stats.sploszenia++}}else pack.ft=0;
  for(const o of people)if(o.hostile&&o.hp>0&&!o.raid&&pack.flee<=0)for(const a of pack.m)if(a.hp>0&&Math.hypot(o.x-a.x,o.z-a.z)<20){pack.flee=2.4;pack.fx=o.x;pack.fz=o.z;break}
  if(rozbite&&pack.flee<=0&&daleko<9){rozbite=false;stats.odbudowy++}
  // zegar stoi: w popłochu, nocą i w burzy, a po rozproszeniu do 40 s, aż wszystkie wrócą na miejsce
  const marsz=faza==='tam'||faza==='powrot',zwloka=daleko>(rozbite?9:26)&&czeka<40;czeka=zwloka?czeka+dt:daleko<9?0:czeka;
  if(pack.flee>0||zle>.5||night&&!marsz||marsz&&zwloka)st.wstrzymanie+=dt}
 const klus=(o,v)=>{const r=o.rig,g=r?.eng?.SP?.run;return Math.min(v,g?g*.75*(o.sc||1)*r.vs:8)};
 function think(o,t,dt){o.pose=null;o.face=null;o.sip=0;const p=pack;
  if(o.fear>0||o.scare>0){if(o.fear>0)o.fear-=dt;if(p.flee<.8){p.flee=Math.max(p.flee,1.8);p.fx=o.fear>0?o.fx:hx;p.fz=o.fear>0?o.fz:hz}}
  if(p.flee>0){if(!(o.fear>0)&&p.ft<(o.id*.618%1)*.4){o.pose='look';return to(o.x,o.z,0)}
   const ex=o.x-p.fx,ez=o.z-p.fz,e=Math.max(1,Math.hypot(ex,ez)),a=Math.sin(o.id*4.1)*.75,c=Math.cos(a),d=Math.sin(a);return to(o.x+(ex*c+ez*d)/e*30,o.z+(ez*c-ex*d)/e*30,25+(o.id*.37%1)*4)}
  const w=cel(o),x=pt[0],z=pt[1],kx=pt[2],kz=pt[3],e=Math.hypot(x-o.x,z-o.z);
  if(w){ // w rzędzie: krok w tempie czoła, spóźniony nadrabia kłusem, ten, kto wyszedł przed swoje miejsce, przystaje
   const przed=(o.x-x)*kx+(o.z-z)*kz;
   if(zle>.5&&e<5){o.pose='rest';return to(o.x,o.z,0)}
   if(stoi&&e<2.2||stoi&&o.stal&&e<5){o.stal=true;o.face=Math.atan2(kx,kz);o.pose=Math.sin(t*.4+o.phase*2.9)>.1?'graze':'look';return to(o.x,o.z,0)}o.stal=false;
   if(przed>1.5&&e<9){o.pose='look';return to(o.x,o.z,0)}
   return to(x+kx*5,z+kz*5,e>30?klus(o,20):klus(o,Math.min(11,V+Math.max(0,e-1.2)*.55)))}
  if(e>(o.go?1:2.6)){o.go=true;return to(x,z,e>40?klus(o,20):e>14?klus(o,8):4.6)}o.go=false;
  if(!o.przy){o.face=Math.atan2(mapa.staw[0]-o.x,mapa.staw[1]-o.z);if(noc||zle>.5){o.pose=(o.id*.618%1)<.6?'rest':'look';return to(o.x,o.z,0)}const pije=(t*.13+o.id*.618)%1>.3;o.sip=pije?1:0;o.pose=pije?'graze':'look';return to(o.x,o.z,0)}
  o.pose=noc||zle>.5?'rest':Math.sin(t*.43+o.phase*2.9)>-.35?'graze':'look';return to(o.x,o.z,0)}
 return {update,think,przestaw,zdejmij,stats,pack,trasa,get faza(){return faza},get s(){return s},get stoi(){return stoi},get rozbite(){return rozbite},cel:o=>{const w=cel(o);return {x:pt[0],z:pt[1],w}},
  // dla testów i kadrów: przesuń zegar do fazy (ułamek jej długości)
  ustaw(t,f,u=.5){const TR=trasa(),m=(TR.L+OGON)/V+POSTOJ,a={picie:[0,PICIE],tam:[PICIE,m],wypas:[PICIE+m,WYPAS],powrot:[PICIE+m+WYPAS,m]}[f];st.wstrzymanie=0;st.wstrzymanie=zegar(t)-(a[0]+a[1]*u);if(!pack.m.length)return;[faza,s,stoi]=TR.r.o(zegar(t));s=s||0;pack.flee=0;rozbite=false;for(const o of pack.m){cel(o);o.x=pt[0];o.z=pt[1];o.yaw=Math.atan2(pt[2],pt[3]);o.go=o.stal=false;o.fear=o.scare=0}}}}
