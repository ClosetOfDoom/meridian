import * as T from 'three';
/* Ramię kamery z kolizją objętościową (F.camRig). Kolejność w klatce: kadr z game.js -> grunt -> solve() -> grunt.
   Przeszkody: trójkąty budynków osady (paczki po 32 z kulą otaczającą), walce ścian b.col (r>=6), bryły sanktuarium (probe z sanctuary.js).
   free(dir,L) = ile miejsca ma ramię w danym kierunku: promień środkowy i cztery do rogów płaszczyzny bliskiej, więc róg obrazu nie wchodzi w ścianę.
   1. Wyprzedzenie: ten sam pomiar dla obrotu i ruchu za 0,08–0,3 s; ramię skraca się wcześniej, zamiast skakać przy ścianie.
   2. Gdy za plecami nie ma miejsca, kamera objeżdża przeszkodę: górą (lift), bokiem (yaw) albo jednym i drugim; najmniejsze odchylenie wygrywa.
   3. Po wygładzeniu pozycja jest sprawdzana jeszcze raz: gdy droga pośrednia przecina ścianę, odchylenie od razu dochodzi do miejsca wolnego.
   4. Pnie (r<6): obiektyw odsuwa się w bok od osi pnia. Odległość od bohatera nigdy poniżej KEEP (ciało, głowa, peleryna). */
export const KEEP={side:7.4,top:10.2};  // najmniejsze ramię od piersi: z boku i z góry (głowa jest 5 j. nad piersią)
const PACK=32,LEAD=[.04,.09,.16,.25,.4],RATE=95;
const LIFTS=[0,.25,.5,.75,1],YAWS=[0,.45,-.45,.85,-.85,1.3,-1.3,1.75,-1.75];
const BLD=/^(house|villa\d|roof\d|tower|cliff)$/;
export function cameraRig(G,F){
 const {H}=G,V=()=>new T.Vector3(),n=V(),P=V(),d0=V(),d=V(),e=V(),u=V(),w=V(),o=V(),pv=V(),pn=V(),pp=V(),vel=V(),hd=V(),hp=V(),best=V(),m4=new T.Matrix4(),q=new T.Quaternion(),c=V();
 const st={arm:1,lift:0,yaw:0,vl:0,vy:0,tl:0,ty:0,wl:0,wy:0,via:false,free:0,rays:0,tris:0,on:false,om:0,hold:0,good:false,gd:new T.Vector3(),gl:0};let tri=null,sph=null,packs=0,sig='',sigT=0,near=[],b=null,ready=false,root0=null;
 /* ——— trójkąty budynków ——— */
 function rebuild(root,key){sig=key;const src=[];let N=0;
  if(root)root.traverse(m=>{if(!m.isMesh||!BLD.test(m.name)||m.isInstancedMesh&&!m.count)return;const g=m.geometry.userData.obrys||m.geometry,k=(g.index?g.index.count:g.attributes.position.count)/3,c=m.isInstancedMesh?m.count:1;src.push([m,g,k,c]);N+=k*c});
  st.tris=N;packs=0;let P32=0;for(const [,,k,c] of src)P32+=Math.ceil(k/PACK)*c;tri=new Float64Array(N*9);sph=new Float64Array(P32*6);let t=0;
  for(const [m,g,k,cnt] of src){m.updateWorldMatrix(true,false);const pos=g.attributes.position,I=g.index;
   for(let i=0;i<cnt;i++){if(m.isInstancedMesh){m.getMatrixAt(i,m4);m4.premultiply(m.matrixWorld)}else m4.copy(m.matrixWorld);
    for(let j=0;j<k;j+=PACK){const s=t,to=Math.min(k,j+PACK);let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30;
     for(let f=j*3;f<to*3;f++){c.fromBufferAttribute(pos,I?I.getX(f):f).applyMatrix4(m4);tri[t++]=c.x;tri[t++]=c.y;tri[t++]=c.z;x0=Math.min(x0,c.x);x1=Math.max(x1,c.x);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y);z0=Math.min(z0,c.z);z1=Math.max(z1,c.z)}
     const p=packs++*6;sph[p]=(x0+x1)/2;sph[p+1]=(y0+y1)/2;sph[p+2]=(z0+z1)/2;sph[p+3]=Math.hypot(x1-x0,y1-y0,z1-z0)/2+.01;sph[p+4]=s;sph[p+5]=t}}}}
 function meshes(dt){const root=F.life?.zone?.root;sigT-=dt;if(root===root0&&sigT>0)return;root0=root;sigT=.5;let k='';if(root?.visible)root.traverse(m=>{if(m.isMesh&&BLD.test(m.name))k+=m.id+':'+(m.isInstancedMesh?m.count+'.'+m.instanceMatrix.version:1)+','});if(k!==sig)rebuild(k?root:null,k)}
 // paczki w zasięgu ramienia: raz na klatkę
 // to samo z walcami: przy ścianie jest kilkadziesiąt pomiarów na klatkę, a b.col na planecie fabularnej liczy tysiące pni, więc zostają tylko ściany w zasięgu
 const wall5=[];
 function gather(R){near.length=0;wall5.length=0;const C=b.col||wall5;for(let k=0;k<C.length;k+=5){if(C[k+3]<6)continue;const q=2*R+C[k+3]+C[k+4]+8,x=C[k]-P.x,y=C[k+1]-P.y,z=C[k+2]-P.z;if(x*x+y*y+z*z<q*q)wall5.push(C[k],C[k+1],C[k+2],C[k+3],C[k+4])}
  for(let i=0;i<packs;i++){const p=i*6,x=sph[p]-P.x,y=sph[p+1]-P.y,z=sph[p+2]-P.z,r=sph[p+3]+R;if(x*x+y*y+z*z<r*r)near.push(p)}}
 // pierwszy trójkąt na odcinku o+dir*[0,L], z obu stron
 function ray(ox,oy,oz,dx,dy,dz,L){st.rays++;let hit=L;
  for(let i=0;i<near.length;i++){const p=near[i],cx=sph[p]-ox,cy=sph[p+1]-oy,cz=sph[p+2]-oz,r=sph[p+3],t=cx*dx+cy*dy+cz*dz;if(t<-r||t>hit+r)continue;if(cx*cx+cy*cy+cz*cz-t*t>r*r)continue;
   for(let k=sph[p+4],E=sph[p+5];k<E;k+=9){const ax=tri[k],ay=tri[k+1],az=tri[k+2],ux=tri[k+3]-ax,uy=tri[k+4]-ay,uz=tri[k+5]-az,vx=tri[k+6]-ax,vy=tri[k+7]-ay,vz=tri[k+8]-az;
    const hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx,det=ux*hx+uy*hy+uz*hz;if(det>-1e-9&&det<1e-9)continue;const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,a=f*(sx*hx+sy*hy+sz*hz);if(a<0||a>1)continue;
    const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,v=f*(dx*qx+dy*qy+dz*qz);if(v<0||a+v>1)continue;const s=f*(vx*qx+vy*qy+vz*qz);if(s>1e-4&&s<hit)hit=s}}
  return hit}
 // walce ścian budynków (te same, które zatrzymują bohatera), poszerzone o m
 function walls(col,o,dir,L,m){let hit=L;for(let k=0;k<col.length;k+=5){const r0=col[k+3];if(r0<6)continue;const h=col[k+4]+m,x=o.x-col[k],y=o.y-col[k+1],z=o.z-col[k+2],on=x*n.x+y*n.y+z*n.z,rx=x-n.x*on,ry=y-n.y*on,rz=z-n.z*on,l0=Math.hypot(rx,ry,rz);
   if(l0>L+r0+m||on>L+h||on<-L-4)continue;const r=Math.min(r0+m,Math.max(r0*.6,l0-.05)),dn=dir.x*n.x+dir.y*n.y+dir.z*n.z,ex=dir.x-n.x*dn,ey=dir.y-n.y*dn,ez=dir.z-n.z*dn,A=ex*ex+ey*ey+ez*ez,B=rx*ex+ry*ey+rz*ez,C=l0*l0-r*r;
   if(A>1e-9){const D=B*B-A*C;if(D>0){const s=(-B-Math.sqrt(D))/A,g=on+dn*s;if(s>=0&&s<hit&&g>-3&&g<h)hit=s}}
   if(on>h&&dn<0){const s=(h-on)/dn,a=rx+ex*s,b=ry+ey*s,c=rz+ez*s;if(s<hit&&a*a+b*b+c*c<r*r)hit=s}}
  return hit}
 // długość wolnego ramienia z punktu o; full: także rogi obrazu
 function free(o,dir,L,full=true){
  let hit=walls(wall5,o,dir,L,1.7);hit=F.sanct?.probe?.(o,dir,hit)??hit;if(b.dolina)hit=F.vales.probe(o,dir,hit);
  if(near.length){hit=Math.min(hit,ray(o.x,o.y,o.z,dir.x,dir.y,dir.z,hit+1.8)-1.8);
   if(full&&hit>2){u.crossVectors(dir,n);if(u.lengthSq()<1e-4)u.set(1,0,0).cross(dir);u.normalize();w.crossVectors(u,dir);
    for(let i=0;i<4;i++){const sx=i&1?1.6:-1.6,sy=i&2?1.15:-1.15,E=hit+.6;let x=dir.x*E+u.x*sx+w.x*sy,y=dir.y*E+u.y*sx+w.y*sy,z=dir.z*E+u.z*sx+w.z*sy;const l=Math.hypot(x,y,z),t=ray(o.x,o.y,o.z,x/l,y/l,z/l,l);if(t<l)hit=Math.min(hit,Math.max(.1,t/l*E-1))}}}
  return Math.max(.1,hit)}
 // kierunek z odchyleniem: obrót wokół pionu o yaw, potem uniesienie ku zenitowi
 function bend(base,lift,yaw,out){out.copy(base);if(yaw)out.applyAxisAngle(n,yaw);if(lift>0){const a=Math.acos(T.MathUtils.clamp(out.dot(n),-1,1));if(a>.06){u.crossVectors(out,n).normalize();out.applyAxisAngle(u,Math.min(a-.05,lift*1.35))}}return out}
 const least=dir=>{const k=Math.max(0,dir.dot(n));return st.gk*(KEEP.side+(KEEP.top-KEEP.side)*k*k)};
 const spring=(x,v,to,w,dt)=>{const a=x-to,e=Math.exp(-w*dt),c=v+w*a;return [to+(a+c*dt)*e,(v-w*c*dt)*e]};
 // zmiana celu objazdu tylko wtedy, gdy droga do niego jest wolna; inaczej kamera zostaje, dopóki obecne miejsce wystarcza
 // gdy na wprost stoi ściana (zmiana strony za plecami bohatera), a nad głową jest wolno, kamera przechodzi górą zamiast przeskakiwać
 const pass=(l,y,L,min)=>{bend(d0,l,y,o);return free(P,o,L,false)>=Math.max(min,least(o))};
 function turn(l,y,L){st.wl=l;st.wy=y;if(l===st.tl&&y===st.ty&&!st.via)return;
  if(st.lift>.02||Math.abs(st.yaw)>.02){const now=Math.min(st.arm*L,16*st.gk)*.8;let way=true;for(const s of [.25,.5,.75])if(!pass(st.lift+(l-st.lift)*s,st.yaw+(y-st.yaw)*s,L,now)){way=false;break}
   if(!way){
    if(st.via||pass(.5,st.yaw,L,0)&&pass(1,st.yaw,L,0)&&pass(.5,y,L,0)){if(!st.via){st.via=true;st.ty=st.yaw}st.tl=1;if(st.lift>.62)st.ty=y;return}
    if(pass(st.tl,st.ty,L,now*.8))return}}
  st.via=false;st.tl=l;st.ty=y}
 function idle(){st.arm=1;st.lift=st.yaw=st.vl=st.vy=st.tl=st.ty=st.wl=st.wy=0;st.via=false;st.on=st.good=false;st.hold=0}
 function solve(cam,body,dt,{talk=false,aim=0}={}){
  b=body;dt=Math.min(.1,dt||0);st.rays=0;n.subVectors(H.pos,b.ctr).normalize();const gk=st.gk=G.heroRoot.scale.x/(G.hscale||1);
  // ruch i obrót bohatera: do wyprzedzenia
  if(dt>0){hd.subVectors(H.pos,cam.position).projectOnPlane(n).normalize();if(ready&&hp.distanceToSquared(H.pos)<400){vel.subVectors(H.pos,hp).divideScalar(dt);if(vel.length()>140)vel.setLength(140);st.om=T.MathUtils.clamp(Math.atan2(u.crossVectors(pp,hd).dot(n),pp.dot(hd))/dt,-6,6)}else{vel.setScalar(0);st.om=0;left.setScalar(0);off.setScalar(0);if(ready)idle()}pp.copy(hd);hp.copy(H.pos);ready=true}
  meshes(dt);P.copy(H.pos).addScaledVector(n,3*gk);d0.subVectors(cam.position,P);const L=d0.length();if(L<1e-3)return;d0.divideScalar(L);
  gather(L+vel.length()*.3+4);
  if(!near.length&&!b.col?.length&&!F.sanct?.probe?.(P,d0,0,true)&&!(b.dolina&&F.vales.probe(P,d0,0,true))&&!st.on){return trunks(cam,gk,dt)}
  const want=Math.min(L,12*gk);let f0=free(P,d0,L),worst=f0;
  // najgorszy pomiar z wyprzedzeniem dla kierunku bez odchylenia
  const ahead=(lift,yaw)=>{let m=Infinity;for(const t of LEAD){pv.copy(P).addScaledVector(vel,t);d.copy(d0).applyAxisAngle(n,T.MathUtils.clamp(st.om*t,-1,1));bend(d,lift,yaw,d);m=Math.min(m,free(pv,d,L,false))}return m};
  const moving=vel.lengthSq()>4||Math.abs(st.om)>.05;if(moving)worst=Math.min(f0,ahead(0,0));
  if(worst<want||st.on&&(st.tl||st.ty||st.wl||st.wy)){
   let bc=Infinity,bl=0,by=0,bf=-1,fl=0,fy=0;
   for(const l of LIFTS)for(const y of YAWS){if(y&&(talk||aim>.3))continue;if(l>.9&&y)continue;
    const cost=l*1.15+Math.abs(y)*1.05+l*Math.abs(y)*.4+.45*(Math.abs(l-st.wl)+Math.abs(y-st.wy)*.8)+(y&&st.wy&&y*st.wy<0?.5:0);if(cost>=bc)continue;
    bend(d0,l,y,best);let f=free(P,best,L,false);const need=Math.max(want,least(best)+.6);if(moving&&f>=need&&(l||y))f=Math.min(f,ahead(l,y)+1);else if(!l&&!y)f=worst;
    if(f>=Math.min(need,L*.98)){const full=cost+.55*(1-Math.min(1,f/L));if(full<bc){bc=full;bl=l;by=y}}else{const r=f/least(best)-cost*.12;if(r>bf){bf=r;fl=l;fy=y}}}
   if(bc===Infinity){bl=fl;by=fy}st.on=true;turn(bl,by,L)}
  else turn(0,0,L);
  const back=!st.tl&&!st.ty,k=back?3.2:9;[st.lift,st.vl]=spring(st.lift,st.vl,st.tl,k,dt);[st.yaw,st.vy]=spring(st.yaw,st.vy,st.ty,k,dt);
  if(back&&Math.abs(st.lift)<.002&&Math.abs(st.yaw)<.002&&worst>=L-.01&&st.arm>.999){idle();return trunks(cam,gk,dt)}
  bend(d0,st.lift,st.yaw,d.copy(d0));let dir=e.copy(d),f=free(P,dir,L);
  // droga pośrednia za ciasna: dojdź od razu do miejsca z minimalnym odstępem (najbliższe wzdłuż drogi do celu, potem cała siatka)
  if(f<least(dir)){let ok=false;
   for(let i=1;i<=6&&!ok;i++){const s=i/6,l=st.lift+(st.tl-st.lift)*s,y=st.yaw+(st.ty-st.yaw)*s;bend(d0,l,y,best);const g=free(P,best,L);if(g>=least(best)){st.lift=l;st.yaw=y;st.vl=st.vy=0;dir.copy(best);f=g;ok=true}}
   if(!ok){let bq=f/least(dir),bl=st.lift,by=st.yaw;for(const l of LIFTS)for(const y of YAWS){if(talk&&y)continue;bend(d0,l,y,best);const g=free(P,best,L),r=Math.min(1,g/least(best))-.04*(Math.abs(l-st.lift)+Math.abs(y-st.yaw));if(r>bq){bq=r;bl=l;by=y;f=g;dir.copy(best)}}
    if(bl!==st.lift||by!==st.yaw){st.lift=st.tl=st.wl=bl;st.yaw=st.ty=st.wy=by;st.vl=st.vy=0;st.via=false}}}
  st.free=f;
  // skracanie z wyprzedzeniem: ramię zdąży się złożyć, zanim ściana tam będzie
  let cap=f;if(dt>0&&(moving||Math.abs(st.lift-st.tl)+Math.abs(st.yaw-st.ty)>.02)){for(const t of LEAD){const l=spring(st.lift,st.vl,st.tl,k,t)[0],y=spring(st.yaw,st.vy,st.ty,k,t)[0];pv.copy(P).addScaledVector(vel,t);o.copy(d0).applyAxisAngle(n,T.MathUtils.clamp(st.om*t,-1,1));bend(o,l,y,o);cap=Math.min(cap,free(pv,o,L,true)+RATE*t)}cap=Math.max(cap,Math.min(f,least(dir)))}
  const to=Math.min(1,cap/L);st.arm=to<st.arm?Math.min(f/L,Math.max(to,st.arm-RATE*dt/L)):st.arm+(to-st.arm)*(1-Math.exp(-3*dt));
  // nigdzie nie ma miejsca (pierś tuż pod okapem): przez chwilę obowiązuje ostatnie dobre ujęcie, potem najmniejsza odległość od ciała
  let dist=L*st.arm;const min=Math.min(L,least(dir));if(f<min*.97){st.hold+=dt;if(st.hold<.25&&st.good){dir.copy(st.gd);dist=Math.max(st.gl,least(dir))}else dist=min;st.arm=Math.min(1,dist/L)}
  else{if(dist<min){dist=st.gl>0?Math.min(min,Math.max(dist,st.gl+120*dt)):min;st.arm=dist/L}st.hold=0;st.good=true;st.gd.copy(dir);st.gl=dist}
  const dev=Math.min(1,Math.hypot(st.lift*1.6,st.yaw*1.2));if(st.arm<.999||dev>.001){cam.position.copy(P).addScaledVector(dir,dist);
   if(dev>.001){m4.lookAt(cam.position,P,n);q.setFromRotationMatrix(m4);cam.quaternion.slerp(q,dev)}}
  trunks(cam,gk,dt);
  // ostatni pomiar na gotowym kadrze: róg obrazu nadal w ścianie -> ramię krócej
  for(let i=0;i<6&&st.arm*L>least(dir)&&tight(cam);i++){cam.position.addScaledVector(dir,-.9);st.arm=Math.max(.05,st.arm-.9/L)}
  // przy najkrótszym ramieniu: niewielkie przesunięcie po łuku w miejsce, gdzie cały kadr jest wolny
  if(st.arm*L<=least(dir)+.9&&tight(cam)){const D=Math.max(least(dir),st.arm*L);pv.copy(cam.position);pq.copy(cam.quaternion);let ok=false;
   for(const s of NUDGE){bend(dir,s[0],s[1],best);if(free(P,best,D,false)<D-.01)continue;cam.position.copy(P).addScaledVector(best,D);m4.lookAt(cam.position,P,n);cam.quaternion.setFromRotationMatrix(m4);if(!tight(cam)){ok=true;break}}
   if(!ok){cam.position.copy(pv);cam.quaternion.copy(pq)}}}
 const pq=new T.Quaternion(),NUDGE=[[0,.12],[0,-.12],[.12,0],[0,.25],[0,-.25],[.25,0],[.2,.25],[.2,-.25],[0,.45],[0,-.45]];
 const TAN=Math.tan(33*Math.PI/180);
 function tight(cam){const h=Math.max(TAN,Math.tan(cam.fov*Math.PI/360))*1.08,p=cam.position;for(let i=0;i<4;i++){o.set((i&1?1:-1)*h*(cam.aspect||1.78),(i&2?1:-1)*h,-1).applyQuaternion(cam.quaternion);const l=o.length();o.divideScalar(l);if(ray(p.x,p.y,p.z,o.x,o.y,o.z,l)<l)return true}return false}
 // pień przy obiektywie: odsunięcie w bok od osi, ciągłe w miarę zbliżania; ustępuje, gdy brakłoby miejsca na bohatera
 // mijanie osi pnia: obiektyw obiega pień po obwodzie najwyżej TURN rad/s, zamiast przeskoczyć na drugą stronę w jednej klatce
 // puszczony pień: reszta odsunięcia gaśnie w ułamku sekundy (LET), bo zdjęta od razu dawała skok o kilkanaście jednostek
 const pt=V(),now=V(),td=V(),off=V(),left=V(),TURN=13,LET=12;const tp=V();let tk=-1,ts=0,tc=null;
 // lista kół układa się od nowa w biegu (habitat.js): ten sam pień dostaje inny numer, więc szukamy go po miejscu
 function same(col){if(col===tc)return;tc=col;if(tk<0)return;tk=-1;for(let k=0;k<col.length;k+=5)if(col[k+3]<6&&Math.hypot(col[k]-tp.x,col[k+1]-tp.y,col[k+2]-tp.z)<.6){tk=k;return}left.add(off)}
 function trunks(cam,gk,dt=0){if(b.col)same(b.col);const was=tk;trunk(cam,dt);
  if(tk!==was&&was>=0)left.add(off);if(tk<0)off.setScalar(0);else off.copy(now);
  if(left.lengthSq()<.0025){left.setScalar(0);return}
  if(!dt||left.lengthSq()>900){left.setScalar(0);return}
  left.multiplyScalar(Math.exp(-LET*dt));for(let i=0;i<4;i++){cam.position.add(left);if(!tight(cam))break;cam.position.sub(left);left.multiplyScalar(i<3?.6:0)}}
 function trunk(cam,dt){const col=b.col;st.push=0;if(!col){tk=-1;return}let held=false;const at=pt.copy(cam.position);for(let k=0;k<col.length;k+=5){const r=col[k+3],wall=r>=6,x=cam.position.x-col[k],y=cam.position.y-col[k+1],z=cam.position.z-col[k+2],R=r+(wall?.15:1.75);if(x*x+y*y+z*z>(R+col[k+4])**2)continue;
   const h=x*n.x+y*n.y+z*n.z;if(h<-2||h>col[k+4])continue;const ax=x-n.x*h,ay=y-n.y*h,az=z-n.z*h,l=Math.hypot(ax,ay,az);if(wall?l>=R||R-l>1.2:l>=(k===tk?R+7:R))continue; // ściana: tylko domknięcie resztkowego zagłębienia po objeździe
   if(l>1e-3)o.set(ax/l,ay/l,az/l);else o.crossVectors(cam.position.clone().sub(P),n).normalize();
   if(wall){cam.position.addScaledVector(o,R-l);st.push+=R-l;continue}
   if(k===tk&&dt>0){td.addScaledVector(n,-td.dot(n)).normalize();const a=Math.acos(T.MathUtils.clamp(td.dot(o),-1,1)),m=TURN*dt;if(a>m){u.crossVectors(td,o);const s=u.dot(n);if(!ts||a<2.4)ts=s<0?-1:1;/* blisko osi strona obiegu zostaje */td.applyAxisAngle(n,ts*m)}else{ts=0;td.copy(o);if(l>=R)continue}}
   else{td.copy(o);ts=0}
   if(!held){held=true;tk=k;tp.set(col[k],col[k+1],col[k+2])}
   const Q=Math.max(R,l);cam.position.addScaledVector(o,-l).addScaledVector(td,Q);st.push+=Math.hypot(ax-td.x*Q,ay-td.y*Q,az-td.z*Q)}
  if(held)now.subVectors(cam.position,at);else tk=-1}
 return {solve,idle,st,free:(p,dir,L,body)=>{b=body;P.copy(p);n.subVectors(p,b.ctr).normalize();gather(L+4);return free(p,dir,L)}}}
