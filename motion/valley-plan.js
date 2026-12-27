// DOLINY: kształt i fizyka dwóch pokazowych miejsc – kanionu słońca (PIASKOWA) i doliny lodowca (LODOWA).
// Siatka planety ma oczko 175–270 j., więc nie da się w niej wyrzeźbić ścian. Masyw jest osobną bryłą: przekrój ściany (piarg, warstwy skał
// z półkami, krawędź, płaskowyż, stok zewnętrzny) policzony co DZ j. wzdłuż osi. Ta sama tablica przekrojów daje siatkę do rysowania
// (valley-view.js), wysokość gruntu, kolizję w chodzie, w locie, dla kamery i dla miecza: to, co widać, jest dokładnie tym, co zatrzymuje.
// Położenie znalazło tools/qa/doliny-miejsce.cjs (dno równe na całej długości, bez rekwizytów, słońce skośnie do osi); reszta zależy tylko od ziarna planety.
import * as T from 'three';
import {noise,hashKey} from './verdure.js';
import {random} from './grove.js';
const {smoothstep:S,lerp,clamp}=T.MathUtils,V=(...a)=>new T.Vector3(...a);
export const DZ=4;
export const SITES={
 PIASKOWA:{ice:false,name:'KANION SŁOŃCA',sub:'Wędrówka albo niski lot między ścianami',d:[.8386,-.43225,-.33151],z:[-.25106,.23339,-.93941],L:1500,
  bend:[[66,.00503,.6],[9,.0118,2]],half:94,
  // [poziom, miękka?, szerokość półki nad warstwą]: poziomy są wspólne dla obu ścian, łuków i iglic, więc warstwy trafiają na siebie w poprzek kanionu
  bands:[[24,0,7],[31,1,1],[57,0,12],[65,1,1],[96,0,17],[104,1,1],[131,0,11],[139,1,2],[168,0,9],[176,1,0],[206,0,0]],
  high:[146,58,20],flat:[46,56],slope:1.18},
 LODOWA:{ice:true,name:'DOLINA LODOWCA',sub:'Zamarznięty jęzor między ścianami lodu',d:[.11982,.354,-.92754],z:[-.73335,.66132,.15766],L:1460,
  bend:[[58,.0047,2.4],[10,.0107,.4]],half:98,
  bands:[[30,0,3],[46,0,16],[82,0,3],[101,0,20],[140,0,3],[158,0,13],[204,0,0]],
  high:[138,50,16],flat:[52,60],slope:1.05}
};
const TAL=4,PER=4,FLAT=5,OUT=9;
export function valleyPlan(b,land){
 const D=SITES[b.n];if(!D)return null;
 const R=b.R,n=V(...D.d).normalize(),Z=V(...D.z).projectOnPlane(n).normalize(),X=V().crossVectors(n,Z),sd=b.seed*7.7,ice=D.ice;
 const c=z=>{let s=0;for(const [a,k,p] of D.bend)s+=a*Math.sin(z*k+p);return s},dc=z=>{let s=0;for(const [a,k,p] of D.bend)s+=a*k*Math.cos(z*k+p);return s},cs=z=>{const q=dc(z);return 1/Math.sqrt(1+q*q)};
 const NB=D.bands.length,K=TAL+NB*PER+FLAT+OUT,KR=TAL+NB*PER-1,N=Math.round((D.L+120)/DZ)+1,z0=-(N-1)*DZ/2; // KR: węzeł krawędzi ściany
 const TT=new Float32Array(2*N*K),YY=new Float32Array(2*N*K),TM=new Float32Array(2*N),TR=new Float32Array(2*N),RH=new Float32Array(2*N),B=new Float32Array(N),ends=new Float32Array(2*N);
 const reach=D.L/2+760,near=1-(reach/R)**2/2;
 const n1=(x,s)=>noise(x+s*3.7,s*17.31+sd,sd*.31+.5),n2=(x,y,s)=>noise(x+s*5.1,y+sd,s*9.7+.5);
 // kierunek z położenia w dolinie: x w poprzek ramki, z wzdłuż
 const dir=(x,z,o=V())=>o.copy(n).multiplyScalar(R).addScaledVector(X,x).addScaledVector(Z,z).normalize();
 const pits=b.pits;b.pits=null;
 // poziom odniesienia: wygładzony grunt wzdłuż osi, więc warstwy biegną łagodnie, a nie po trójkątach siatki planety
 const q=V(),raw=[];for(let i=-20;i<N+20;i++){const z=z0+i*DZ;raw.push(land(b,dir(c(z),z,q)))}
 for(let i=0;i<N;i++){let s=0,w=0;for(let j=-20;j<=20;j++){const k=21-Math.abs(j);s+=raw[i+20+j]*k;w+=k}B[i]=s/w}
 const R0=B[(N-1)/2|0];
 /* ——— przekroje ——— */
 for(let s=0;s<2;s++)for(let i=0;i<N;i++){
  const z=z0+i*DZ,o=(s*N+i)*K,sg=s?1:-1,ss=s*31+7;
  // końce: masyw opada czołem do gruntu, każda strona trochę gdzie indziej
  const e=clamp((D.L/2-Math.abs(z)-(s?14:0)-46*n1(z<0?1.3:8.7,ss))/210,0,1),E=e*e*(3-2*e);ends[s*N+i]=E;
  const flare=1-S(e,0,.9),cell=ice?blocks(z,ss):null,joint=ice?null:blocks(z*1.55,ss+40);
  let w=D.half+(n1(z/205,ss)-.5)*46+(n1(z/71,ss+3)-.5)*20+flare*flare*70;
  let H=(D.high[0]+(n1(z/240,ss+9)-.5)*2*D.high[1]+(n1(z/66,ss+12)-.5)*2*D.high[2]);
  if(ice)H+=cell.h*26;
  H=clamp(H,92,199)*Math.pow(E,.72);
  const low=-24*(1-E),yt=(ice?6:8)*(.5+n1(z/38,ss+5)*1.1)*E;let k=0;
  const put=(t,y)=>{TT[o+k]=t;YY[o+k]=y;k++};
  put(w-46,-17+low);put(w-31,-4.5+low);put(w-14,yt*.42-1+low);put(w,yt+low);
  let t=w+.6,ya=yt;
  for(let j=0;j<NB;j++){
   const [lv,soft,set]=D.bands[j],yb=Math.min(lv,H);
   if(yb<=ya+1.5){for(let a=0;a<PER;a++){t+=2.2;put(t,Math.max(ya,yb)+low+.05*(a+1))}ya=Math.max(ya,yb)+.2;continue} // warstwa ponad krawędzią: jej węzły leżą na płaskowyżu
   const f=y=>ice?cell.push(y,j)+(n2(z/23,y/50,ss+j)-.5)*4:(n2(z/54,y/210,ss)-.5)*22*S(y,0,40)+(n2(z/17,y/80,ss+2)-.5)*9+(n2(z/7.5,y/31,ss+4)-.5)*2.6+(soft?0:joint.push(y,j)*.42); // spękania pionowe: twarda warstwa łamie się na płyty
   const h=yb-ya,rec=soft?3.4+2*n1(z/29,ss+j):0,l=(a,b)=>lerp(a,b,.5);
   if(soft){put(t+rec+f(ya),ya+.05+low);put(t+rec*1.15+f(ya+h*.4),ya+h*.4+low);put(t+rec*.75+f(ya+h*.8),ya+h*.8+low);put(t+.2+f(yb),yb+low)}
   else{put(t+(ice?2.6:1.2)+f(ya),ya+.05+low);put(t+(ice?1.8:.4)+f(ya+h*.35),ya+h*.35+low);put(t+(ice?.6:.7)+h*.035+f(ya+h*.75),ya+h*.75+low);put(t+h*.07+(ice?-.8:1.2)+f(yb),yb-(ice?.2:.9)+low)}
   t+=h*(soft?.02:.07)+set*S(n1(z/83+j*3.3,ss+20+j),.3,.72)*(yb<H?1:0);ya=yb
  }
  // krawędź i płaskowyż; stok zewnętrzny schodzi pod grunt, z zapasem na nierówność siatki
  t=Math.max(t,TT[o+KR]+1);const Y0=YY[o+KR],wide=(D.flat[0]+D.flat[1]*n1(z/170,ss+15))*(.35+.65*E);
  for(let a=1;a<=FLAT;a++){const g=a/FLAT;put(t+wide*g,Y0+(1+5*n2(z/44,g*2,ss+6))*Math.sin(Math.PI*Math.min(1,g*.9))+.4)}
  const t1=t+wide,Lo=D.slope*H+70,foot=land(b,dir(c(z)+sg*(t1+Lo)/cs(z),z,q))-B[i];
  for(let a=1;a<=OUT;a++){const g=a/OUT,step=Math.round(g*5)/5,gg=lerp(g,step,(ice?.10:.42)*S(n2(z/57,g*1.4,ss+11),.46,.70)*(1-g)),y=Y0*Math.pow(1-gg,1.12),r=((n2(z/88,g*1.6,ss+8)-.5)*70+(n2(z/27,g*2.2,ss+18)-.5)*24)*Math.sin(Math.PI*g*.92);
   put(t1+Lo*g+r*.6,lerp(y,Math.min(-18,foot-16),g*g*g)+low*g)}
  // poza ścianą (od krawędzi na zewnątrz) przekrój musi być funkcją: żadnych nawisów
  for(let a=KR+1;a<K;a++)if(TT[o+a]<TT[o+a-1]+.05)TT[o+a]=TT[o+a-1]+.05;
  let m=1e9,x=-1e9;for(let a=TAL-1;a<=KR;a++){m=Math.min(m,TT[o+a]);x=Math.max(x,TT[o+a])}TM[s*N+i]=m;TR[s*N+i]=x;RH[s*N+i]=YY[o+KR]
 }
 b.pits=pits;
 // stok za płaskowyżem: podział na bloki i płyty ma sens tylko na ścianie. Im dalej od krawędzi, tym szersza średnia wzdłuż osi,
 // inaczej każdy blok ciągnąłby się w dół stoku prostym żebrem
 {const a=new Float32Array(N+1),h=new Float32Array(N+1);
  for(let s=0;s<2;s++)for(let k=KR+2;k<K;k++){const w=ice?Math.min(12,(k-KR-1)*2):Math.min(4,(k-KR)>>2);if(!w)continue;
   for(let i=0;i<N;i++){const o=(s*N+i)*K+k;a[i+1]=a[i]+TT[o];h[i+1]=h[i]+YY[o]}
   for(let i=0;i<N;i++){const r=Math.min(w,i,N-1-i),o=(s*N+i)*K+k,m=2*r+1;TT[o]=(a[i+r+1]-a[i-r])/m;YY[o]=(h[i+r+1]-h[i-r])/m}}
  for(let o=0;o<2*N*K;o+=K)for(let k=KR+1;k<K;k++)if(TT[o+k]<TT[o+k-1]+.05)TT[o+k]=TT[o+k-1]+.05}
 // seraki: ściana lodu pęka na bloki różnej wysokości, każdy poziom ma własny podział, między blokami szczeliny
 function blocks(z,ss){
  const cut=(w,id)=>{const g=(z+20*(n1(z/90,ss+id)-.5))/w+id*.37,i=Math.floor(g),f=g-i,r=random(hashKey(i+'/'+id+'/'+ss+'/'+b.seed));r();return {a:r(),b:r(),e:Math.min(f,1-f)*w}};
  const top=cut(47,1);return {h:(top.a-.5)*2*S(top.e,0,3),push:(y,j)=>{const p=cut(39+j%3*11,2+j);return (p.a-.5)*13+7.5*(1-S(p.e,.5,5.5))-(j&1?2:0)*S(p.e,3,9)}}
 }
 /* ——— odczyt ——— */
 const row=[0,0,0]; // i, ułamek, strona
 const local=(d,o)=>{const k=R/d.dot(n);return o.set(d.dot(X)*k,0,d.dot(Z)*k)};
 function seat(x,z){const g=clamp((z-z0)/DZ,0,N-1.001),i=g|0;row[0]=i;row[1]=g-i;return (x-c(z))*cs(z)}
 const base=z=>{const g=clamp((z-z0)/DZ,0,N-1.001),i=g|0;return lerp(B[i],B[i+1],g-i)};
 const inZ=z=>z>z0&&z<-z0;
 const pick=(A,s,i,f)=>A[s*N+i]*(1-f)+A[s*N+i+1]*f;
 // wysokość powierzchni masywu nad poziomem odniesienia w odległości a od osi (najniższa warstwa, na której da się stanąć)
 function top(s,i,f,a){
  const o=(s*N+i)*K,g=1-f;let t0=TT[o]*g+TT[o+K]*f;if(a<=t0)return -1e3;let y0=YY[o]*g+YY[o+K]*f;
  let k=1;if(a>pick(TR,s,i,f)){k=KR+1;t0=TT[o+KR]*g+TT[o+KR+K]*f;y0=YY[o+KR]*g+YY[o+KR+K]*f}
  for(;k<K;k++){const t=TT[o+k]*g+TT[o+k+K]*f,y=YY[o+k]*g+YY[o+k+K]*f;if(t>a)return t>t0+1e-4?lerp(y0,y,clamp((a-t0)/(t-t0),0,1)):y0;if(t>t0||y>y0){t0=Math.max(t0,t);y0=y}}
  return -1e3}
 // odległość powierzchni ściany od osi na wysokości y; ponad krawędzią nieskończona
 function wall(s,i,f,y){
  const o=(s*N+i)*K,g=1-f;let t0=TT[o]*g+TT[o+K]*f,y0=YY[o]*g+YY[o+K]*f;if(y<=y0)return t0-(y0-y)*3;
  if(YY[o+KR]*g+YY[o+KR+K]*f<y)return Infinity;
  let a=0,b=KR;while(b-a>1){const k=a+b>>1;if(YY[o+k]*g+YY[o+k+K]*f>=y)b=k;else a=k} // wysokości węzłów rosną: połowienie zamiast przeglądu
  y0=YY[o+a]*g+YY[o+a+K]*f;t0=TT[o+a]*g+TT[o+a+K]*f;const y1=YY[o+b]*g+YY[o+b+K]*f,t1=TT[o+b]*g+TT[o+b+K]*f;return y1>y0+1e-4?lerp(t0,t1,(y-y0)/(y1-y0)):t1}
 // dno: suche koryto z brzegami i nawianym piaskiem; na LODOWEJ wypukły jęzor lodu i zaspy pod ścianami
 const half=z=>(ice?34:21)+(ice?15:9)*(n1(z/92,51)-.5)*2;
 function floorAt(u,z,s,i,f){
  const E=pick(ends,s,i,f),fade=S(E,.02,.30);if(fade<=0)return 0;
  const a=Math.abs(u),m=pick(TM,s,i,f),h=half(z),bank=S(a,h-3,h+7),side=S(a,h+4,m-8),q=n2(u/31,z/43,61),r=n2(u/11,z/15,64);
  const y=ice?.5+3.1*(1-(Math.min(a,h)/h)**2)*(.75+.5*n1(z/60,55))+side*(1.2+4.5*q)+bank*(.5+.7*r):.42+bank*(1.1+.5*r)+side*(.6+4.2*q*q*1.6);
  return y*fade}
 return {b,D,ice,R,R0,n,X,Z,c,dc,cs,dir,local,seat,row,B:base,inZ,N,K,KR,TAL,PER,NB,z0,TT,YY,TM,TR,RH,ends,pick,top,wall,floor:floorAt,half,near,reach,n1,n2,sd}
}
