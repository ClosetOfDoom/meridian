// OSADA NA PALACH (NEMEA): rozstawienie brył z tools/assets/domy/nemea_osada.py na układzie osady Przystani Korzeni.
// Położenia chat, wieży, latarni, straganów i nasion z zadania są bez zmian (habitat.js, nemea.js); nowe są pomosty, mosty linowe, brama strażnicza,
// strażówki, totemy, łodzie i suszarnie. Wszystko, co stoi nieruchomo, trafia do jednej siatki 'roof9' (kamera widzi jej prosty obrys), a świecące oczy do 'blask'.
// Na pomostach można stanąć: b.podest(d,r,stopy) podnosi grunt dla kogoś, kto jest nad deskami (wywołuje go stand() w free.js, więc rośliny i mieszkańcy tego nie widzą); most przez rzekę jest gruntem dla każdego.
// ?osady=0 albo brak plików = dawny wystrój z nemea.js.
import * as T from 'three';
import {random,tau} from './grove.js';
import {osady,obrys} from './osady.js';
import {pitOffset} from './terra.js';
const V=(...a)=>new T.Vector3(...a),E=new T.Euler(),Q=new T.Quaternion(),P=V(),S=V(),plaskie=new Map();
export const gotowa=()=>!!osady[1]?.geo.brama;
// geometria części w zwykłych tablicach (raz na sesję): pozycja, normalna, uv, barwa 0..255
function czesc(k){let c=plaskie.get(k);if(c)return c;const g=osady[1].geo[k],{position:p,normal:n,uv,color}=g.attributes,N=p.count;c={N,p:p.array,n:new Float32Array(N*3),u:new Float32Array(N*2),c:new Uint8Array(N*4),i:g.index.array};
 for(let i=0;i<N;i++){c.n[i*3]=n.getX(i);c.n[i*3+1]=n.getY(i);c.n[i*3+2]=n.getZ(i);c.u[i*2]=uv.getX(i);c.u[i*2+1]=uv.getY(i);c.c[i*4]=color.getX(i)*255+.5;c.c[i*4+1]=color.getY(i)*255+.5;c.c[i*4+2]=color.getZ(i)*255+.5;c.c[i*4+3]=255}
 plaskie.set(k,c);return c}
// lista [część, Matrix4] w jedną geometrię z indeksem; same=true: tylko pozycje (obrys dla kamery)
function scal(lista,same){let nv=0,ni=0;for(const [k] of lista){const c=czesc(k);nv+=c.N;ni+=c.i.length}
 const pos=new Float32Array(nv*3),idx=new Uint32Array(ni),nor=same?null:new Int8Array(nv*4),uv=same?null:new Float32Array(nv*2),col=same?null:new Uint8Array(nv*4);let v=0,w=0;
 for(const [k,m] of lista){const c=czesc(k),e=m.elements,L=c.N*3,s=127/Math.hypot(e[0],e[1],e[2]);
  for(let i=0,o=v*3;i<L;i+=3,o+=3){const x=c.p[i],y=c.p[i+1],z=c.p[i+2];pos[o]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[o+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[o+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
  if(!same){for(let i=0,o=v*4;i<L;i+=3,o+=4){const x=c.n[i],y=c.n[i+1],z=c.n[i+2];nor[o]=Math.max(-127,Math.min(127,(e[0]*x+e[4]*y+e[8]*z)*s));nor[o+1]=Math.max(-127,Math.min(127,(e[1]*x+e[5]*y+e[9]*z)*s));nor[o+2]=Math.max(-127,Math.min(127,(e[2]*x+e[6]*y+e[10]*z)*s))}uv.set(c.u,v*2);col.set(c.c,v*4)}
  for(let i=0;i<c.i.length;i++)idx[w++]=c.i[i]+v;v+=c.N}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));if(!same){g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,4,true))}
 g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();return g}
function wstaw(o,g){g.userData.merged=true;g.userData.osada=1;o.geometry.dispose();o.geometry=g;o.setMatrixAt(0,new T.Matrix4());o.count=1;o.instanceMatrix.needsUpdate=true}
const mat=(x,y,z,s=1,yaw=0,rx=0,rz=0)=>new T.Matrix4().compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,yaw,rz,'YXZ')),typeof s==='number'?S.setScalar(s):s);
/* ctx jak w nemea.js furnish; droga: nemea.js układa wydeptaną ziemię, kwiaty i kominy, tu cała reszta */
export function osadaNaPalach({b,add,solid,height:H,fall,homes,seed,mesh}){
 const rnd=random(seed+9127),bryly=[],blask=[],kam=[],deski=[],put=(k,m)=>{bryly.push([k,m]);if(osady[1].geo['blask_'+k])blask.push(['blask_'+k,m]);if(osady[1].geo['k_'+k])kam.push(['k_'+k,m])};
 const klad=(k,x,z,s=1,yaw=0,dy=0)=>put(k,mat(x,H(x,z)+dy,z,s,yaw));
 // pomost do chodzenia: odcinek (x0,z0)-(x1,z1) o połowie szerokości w i wysokości y(t); niski = grunt także dla kogoś, kto wchodzi z boku
 const deska=(x0,z0,x1,z1,w,y,niski=false)=>deski.push({x0,z0,dx:x1-x0,dz:z1-z0,l2:(x1-x0)**2+(z1-z0)**2||1e-9,w,y,niski});
 // most linowy z modułów między dwoma punktami, ze zwisem
 function linowy(a,c,zwis){const L=Math.hypot(c[0]-a[0],c[2]-a[2]),n=Math.max(2,Math.round(L/2.4)),yaw=Math.atan2(c[0]-a[0],c[2]-a[2]),y=t=>a[1]+(c[1]-a[1])*t-zwis*4*t*(1-t);
  for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,t=(t0+t1)/2,d=y(t1)-y(t0),l=L/n;bryly.push(['lina',mat(a[0]+(c[0]-a[0])*t,(y(t0)+y(t1))/2,a[2]+(c[2]-a[2])*t,S.set(1,1,Math.hypot(d,l)/2.4),yaw,-Math.atan2(d,l))])}
  deska(a[0],a[2],c[0],c[2],1.6,y)}
 // 1. paliki wzdłuż traktu i pierścienia placu, dalej kładka w dżunglę aż za bramę
 for(const s of [-1,1])for(let i=0;i<22;i++){const z=142-i*4.74,x=s*(12.75+rnd()*.35);if(z<44||Math.abs(z-17)%30<1.6)continue;klad('palik',x,z,.85+rnd()*.35,rnd()*tau)}
 for(const R of [35.4,43.8]){const n=Math.round(tau*R/5.6);for(let i=0;i<n;i++){const a=(i+rnd()*.2)/n*tau,x=Math.sin(a)*R,z=Math.cos(a)*R;if(x<-30||Math.abs(x)<14&&z>0)continue;klad('palik',x,z,.75+rnd()*.3,rnd()*tau)}}
 for(let z=147;z<236;z+=4.74){const f=(z-147)/89;for(const x of f<.55?[-4.8,0,4.8]:[-2.4,2.4])if(f<.55||rnd()<.96-.5*f)add('paver',x+(f>.55?rnd()-.5:0),H(x,z)-.05,z,1,(rnd()-.5)*.5*f)}
 // 2. brama strażnicza: dwie wieże na palach i most nad traktem, zejścia po stronie osady
 {const z=186,y=(H(-19,z)+H(19,z))/2;put('brama',mat(0,y,z));for(const s of [-1,1]){const X=s*19;for(let i=0;i<6;i++){const a=tau*(i+.5)/6;solid(X+5.4*Math.sin(a),y,z+5.4*Math.cos(a),.55,10.5)}solid(X,y,z+6.6,2,11);
   const dol=H(X,z-24.6)-y;deska(X,z,X,z,6.6,()=>y+11);deska(X,z-6,X,z-24.6,2.1,t=>y+dol*t*t+10.95*(1-t))}deska(-13,z,13,z,1.8,t=>y+11-.12-1.15*(1-((t-.5)*26/12.6)**2));
  for(const s of [-1,1])for(const x of [-7,7])add('lantern',x,y+8.6,z+s*1.9,.9)}
 // 3. Studnia Korzeni
 {const y=H(0,0);put('well',mat(0,y-.1,0));solid(0,y,0,4.7,12);for(const s of [-1,1])add('lantern',s*2.3,y+5.2,s*1.1,.8)}
 // 4. targ: stragany frontem do traktu, obok dobytek
 for(const s of [-1,1])for(const z of [46,70]){const x=s*23.6,y=H(x,z);put('stall',mat(x,y,z,1,-s*Math.PI/2));solid(x,y,z-1.7,2.2,6);solid(x,y,z+1.7,2.2,6);for(const q of [-3.3,3.3])add('lantern',x-s*3.8,y+4.5,z+q,.75);klad('clutter',x+s*1.5,z+7.2,.9,rnd()*tau);solid(x+s*1.5,y,z+7.2,2.2,2)}
 // 5. ogród w plecionym płocie (x 27–41, z 92–128)
 const seg=(x,z,yaw)=>{klad('fence',x,z,1,yaw);solid(x,H(x,z),z,2.6,3)};
 for(let z=95;z<128;z+=6){if(Math.abs(z-110)>2)seg(27,z,Math.PI/2);seg(41,z,-Math.PI/2)}for(let x=30;x<41;x+=6.9){seg(x,92,0);seg(x,128,Math.PI)}
 klad('clutter1',23.5,96,.9,.4);solid(23.5,H(23.5,96),96,2.2,2);
 // 6. obejścia chat i mosty linowe między tarasami sąsiadów (przejście między chatą 2 i 3 zostaje wolne: tędy idzie ewakuacja)
 homes.forEach((h,j)=>{const t=h.a+Math.PI,c=Math.cos(t),s=Math.sin(t),lx=j%2?-10.5:10.5,lz=13.4,x=h.x+h.sc*(lx*c+lz*s),z=h.z+h.sc*(lz*c-lx*s);klad(j%2?'clutter':'clutter1',x,z,h.sc*.95,t+(rnd()-.5));solid(x,H(x,z),z,2.2*h.sc,2);
  const q=homes[j+1];if(!q||j===2||Math.sign(h.x+50)!==Math.sign(q.x+50))return;const d=Math.hypot(q.x-h.x,q.z-h.z),r0=12.2*h.sc,r1=12.2*q.sc;if(d-r0-r1<3||d-r0-r1>42)return;const ux=(q.x-h.x)/d,uz=(q.z-h.z)/d;
  linowy([h.x+ux*r0,H(h.x,h.z)-.35+7*h.sc,h.z+uz*r0],[q.x-ux*r1,H(q.x,q.z)-.35+7*q.sc,q.z-uz*r1],.25+.02*(d-r0-r1))});
 // 7. strażówki po bokach wieży, połączone z jej pierwszą galerią
 const ty=H(0,-121);
 for(const s of [-1,1]){const x=s*44,z=-118,y=H(x,z),dx=-x,dz=-121-z,d=Math.hypot(dx,dz),ux=dx/d,uz=dz/d,yaw=Math.atan2(-uz,ux);put('straz',mat(x,y,z,1,yaw));for(let i=0;i<6;i++){const a=tau*(i+.5)/6+yaw;solid(x+7*Math.sin(a),y,z+7*Math.cos(a),.8,17)}
  deska(x,z,x,z,6.8,()=>y+20);linowy([x+ux*6.6,y+19.9,z+uz*6.6],[-ux*12.8,ty+24,-121-uz*12.8],1.6);add('lantern',x+ux*5.6,y+26,z+uz*5.6,1.1)}
 // 8. totemy: wejście na trakt i podejście do wieży
 for(const [x,z,s] of [[-16.8,139,1],[16.8,139,1],[-15.5,-100,1.12],[15.5,-100,1.12]]){klad('totem',x,z,s,z>0?(x>0?-.35:.35):(x>0?-.25:.25));solid(x,H(x,z),z,1.7*s,14)}
 // 9. rzeka: most, łodzie i suszarnie
 if(fall){const zf=35,[mid]=fall.cross((zf+107)/240),y=(H(mid-13,zf)+H(mid+13,zf))/2;put('most',mat(mid,y,zf));
  deska(mid-13,zf,mid+13,zf,2.9,t=>{const u=Math.abs(t-.5)*2;return y+2.35*(1-u**2.2)+.12},true);
  for(const [z,yaw,dy] of [[92,.16,-.1],[62,-.12,-.1]]){const [m,w]=fall.cross((z+107)/240),x=m+w+3.2;klad('lodz',x,z,1,yaw,dy);for(const q of [-4,0,4])solid(x+q*Math.sin(yaw),H(x,z),z+q*Math.cos(yaw),1.3,2)}
  klad('suszarnia',-28,76,1,.7);solid(-28,H(-28,76),76,2.2,5);klad('clutter1',-26,84,1,2.2);solid(-26,H(-26,84),84,2.2,2)}
 // 10. girlandy między latarniami: lina i trzy tykwy na przęsło
 for(const s of [-1,1])for(let k=0;k<3;k++){const x=s*14,z0=17+k*30,y0=H(x,z0)+9.9,y1=H(x,z0+30)+9.9,y=t=>y0+(y1-y0)*t-2.6*4*t*(1-t);
  for(let i=0;i<10;i++){const a=i/10,c=a+.1,d=y(c)-y(a);bryly.push(['sznurek',mat(x,y(a),z0+30*a,S.set(1,1,Math.hypot(3,d)),0,-Math.atan2(d,3))])}
  for(const t of [.2,.5,.8])add('lantern',x,y(t)-1.35,z0+30*t,.78)}
 const o=mesh('roof9'),g=scal(bryly);g.userData.obrys=scal(kam,true);wstaw(o,g);obrys(o);wstaw(mesh('blask'),scal(blask));
 /* wysokość desek w kierunku d albo r (grunt), gdy pod bohaterem nie ma pomostu */
 const osX=V(),osY=V(),osZ=V(),fr=mesh('roof9').parent;osX.set(1,0,0).applyQuaternion(fr.quaternion);osY.set(0,1,0).applyQuaternion(fr.quaternion);osZ.set(0,0,1).applyQuaternion(fr.quaternion);const R0=fr.position.distanceTo(b.ctr),ost=V();
 // y pomostu nad układem osady w punkcie (x,z) albo null; stopy = wysokość bohatera w tym samym układzie (zapas: ile może być pod deskami), null = tylko niskie
 function nad(x,z,stopy,zapas){let best=null;for(const q of deski){const ax=x-q.x0,az=z-q.z0,t=Math.min(1,Math.max(0,(ax*q.dx+az*q.dz)/q.l2));if((ax-q.dx*t)**2+(az-q.dz*t)**2>q.w*q.w)continue;const y=q.y(t);if((q.niski||stopy!==null&&stopy>y-zapas)&&(best===null||y>best))best=y}return best}
 const osiada=(d,y)=>{for(const p of b.pits||[])y+=pitOffset(p,d,b.R);return y};
 b.podest=(d,r,poz,zapas)=>{const c=d.dot(osY);if(c<.995)return r;const k=(R0+8)/c,x=d.dot(osX)*k,z=d.dot(osZ)*k;if(Math.abs(x)>70||z>194||z<-130)return r;ost.copy(poz).sub(b.ctr);const w=ost.length(),y=nad(x,z,w*c-R0,zapas);return y===null?r:Math.max(r,osiada(d,(R0+y)/c))};
 return {most:(x,z)=>nad(x,z,null)}
}
