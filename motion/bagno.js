// BAGNO: zalany las NEMEI. Płytka niecka na poziomie morza: wyspy, płycizny do brodzenia i ciemniejsze koryta, wszędzie płycej niż granica pływania (3,2 j.).
// Kształt jest czystą funkcją kierunku i zastępuje wysokość terenu w kole wokół `d` (elevation, terra.js ground i siatka gruntu liczą to samo),
// dzięki temu woda, brodzenie, mgła, odbicia i dźwięk działają tam tak samo jak na każdym brzegu. Miejsce: najbliższa pierwszej osadzie równina tuż nad morzem.
import * as T from 'three';
import {noise} from './verdure.js';
const S=T.MathUtils.smoothstep,V=(...a)=>new T.Vector3(...a);
export const BAGNA={NEMEA:{d:[.18934,-.02835,.9815],r:440,brzeg:200}};
export function bagno(b){
 const B=BAGNA[b.n];if(!B)return null;
 const R=b.R,n=V(...B.d).normalize(),L=R*(1+b.sea),zas=B.r*1.16+B.brzeg,cos=1-(zas/R)**2/2,s=b.seed*.13;
 // 1 w niecce, 0 poza nią; obrys pofalowany szumem
 const waga=d=>{if(d.dot(n)<cos)return 0;const q=d.distanceTo(n)*R,x=d.x*R,y=d.y*R,z=d.z*R,w=q+(noise(x/150+s,y/150,z/150)-.5)*190+(noise(x/52,y/52+s,z/52)-.5)*34;return 1-S(w,B.r-40,B.r+B.brzeg-110)};
 // wysokość dna nad poziomem wody (j.): wyspy do +2,6, płycizna ok. -1,2, koryta do -2,6
 const dno=d=>{const x=d.x*R,y=d.y*R,z=d.z*R,a=noise(x/47+s,y/47,z/47),c=noise(x/18,y/18+s,z/18+3),k=Math.abs(noise(x/92,y/92,z/92+s)-.5);
  return -1.45+4.0*S(a,.60,.84)+1.0*(c-.5)-1.0*(1-S(k,.018,.062))*(1-S(a,.58,.68))};
 // barwa gruntu (liniowa): na wyspach ciemna zieleń mchu, przy wodzie i pod nią torf i muł
 const c=[0,0,0],barwa=(d,r)=>{const h=r-L,k=S(h,.15,1.5),t=.8+.4*noise(d.x*R/9,d.y*R/9,d.z*R/9);c[0]=(.075+.030*k)*t;c[1]=(.066+.092*k)*t;c[2]=(.034+.010*k)*t;return c};
 return {n,L,R,r:B.r,zas,cos,waga,dno,barwa,
  // promień gruntu r (od środka planety) po przekształceniu
  wys(d,r){const w=waga(d);return w<=0?r:r+(L+dno(d)-r)*w}}
}
