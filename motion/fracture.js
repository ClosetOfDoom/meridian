// PĘKANIE: geometria. Dzieli siatkę rekwizytu (4000 trójkątów) na zamknięte bryły, które w całości pasują do siebie jak przed uderzeniem.
// Raz na rodzaj, wynik wspólny dla wszystkich egzemplarzy. Wyłącznie funkcje geometrii: ten sam plik wejściowy = te same odłamki.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function read(geo,weld=true){
 const P=geo.attributes.position,I=geo.index,n=I?I.count:P.count,at=i=>I?I.getX(i):i,id=new Int32Array(P.count),seen=new Map();
 if(weld)for(let i=0;i<P.count;i++){const k=((Math.round(P.getX(i)*4096)+65536)*131072+Math.round(P.getY(i)*4096)+65536)*131072+Math.round(P.getZ(i)*4096)+65536;let v=seen.get(k);if(v===undefined)seen.set(k,v=i);id[i]=v}
 return {P,N:geo.attributes.normal,U:geo.attributes.uv,tris:n/3,at,id}}
// ziarna: najdalszy punkt od już wybranych (bez losowania)
export function spread(geo,k,sy=1){const P=geo.attributes.position,out=[V(P.getX(0),P.getY(0)*sy,P.getZ(0))],d=new Float32Array(P.count).fill(1e9),v=V();
 while(out.length<k){const l=out[out.length-1];let b=0;for(let i=0;i<P.count;i++){v.set(P.getX(i),P.getY(i)*sy,P.getZ(i));d[i]=Math.min(d[i],v.distanceToSquared(l));if(d[i]>d[b])b=i}out.push(V(P.getX(b),P.getY(b)*sy,P.getZ(b)))}
 for(const s of out)s.y/=sy;return out}
const DIRS=(()=>{const o=[];for(let i=0;i<26;i++){const y=1-2*(i+.5)/26,r=Math.sqrt(1-y*y),a=i*2.39996;o.push(V(Math.cos(a)*r,y,Math.sin(a)*r))}return o})();
// skrajne wierzchołki w 26 kierunkach: otoczka do zderzeń
// praca na porcje: wersje *Steps oddają sterowanie co kilkaset trójkątów (motion/breakage.js liczy je w wolnych chwilach klatki), wersje zwykłe liczą naraz
export const finish=g=>{let r;do r=g.next();while(!r.done);return r.value};
function hull(pts){const out=[],used=new Set();for(const d of DIRS){let b=-1,m=-1e9;for(let i=0;i<pts.length;i+=3){const q=pts[i]*d.x+pts[i+1]*d.y+pts[i+2]*d.z;if(q>m){m=q;b=i}}if(!used.has(b)){used.add(b);out.push(pts[b],pts[b+1],pts[b+2])}}return new Float32Array(out)}
/* seeds → [{geo, c (środek w układzie rodzica), hull, r}]; ściany przełomu biegną od krawędzi do wnętrza bryły (core) */
export const shatter=(geo,seeds,core)=>finish(shatterSteps(geo,seeds,core));
export function* shatterSteps(geo,seeds,core){
 const {P,N,U,tris,at,id}=read(geo),cells=seeds.map(()=>[]),c=V(),v=V();
 yield;for(let t=0;t<tris;t++){if(!(t&511))yield;c.set(0,0,0);for(let j=0;j<3;j++)c.add(v.fromBufferAttribute(P,at(t*3+j)));c.divideScalar(3);let b=0,m=1e9;for(let s=0;s<seeds.length;s++){const d=c.distanceToSquared(seeds[s]);if(d<m){m=d;b=s}}cells[b].push(t)}
 const out=[],e1=V(),e2=V(),n=V(),A=V(),B=V(),C=V(),X=Object.keys(geo.attributes).filter(k=>!/^(position|normal|uv|color)$/.test(k)),take=(x,k,i)=>{const q=geo.attributes[k];for(let c=0;c<q.itemSize;c++)x[k].push(q.getComponent(i,c))}; // X: dodatkowe atrybuty (las: laW, laL, laC)
 for(let s=0;s<seeds.length;s++){const L=cells[s];if(L.length<12)continue;yield;
  const p=[],no=[],uv=[],col=[],edge=new Map(),mid=V(),x=Object.fromEntries(X.map(k=>[k,[]]));let cnt=0;
  for(const t of L)for(let j=0;j<3;j++){const a=at(t*3+j),b=at(t*3+(j+1)%3);p.push(P.getX(a),P.getY(a),P.getZ(a));no.push(N.getX(a),N.getY(a),N.getZ(a));uv.push(U.getX(a),U.getY(a));col.push(1,1,1);for(const k of X)take(x,k,a);mid.add(v.fromBufferAttribute(P,a));cnt++;
   const ia=id[a],ib=id[b];if(ia===ib)continue;const k=ia<ib?ia*4194304+ib:ib*4194304+ia;edge.has(k)?edge.set(k,null):edge.set(k,[a,b])}
  mid.divideScalar(cnt);core(mid,C);
  let u0=0,v0=0,m=0;for(const e of edge.values())if(e){u0+=U.getX(e[0]);v0+=U.getY(e[0]);m++}if(m){u0/=m;v0/=m}
  for(const e of edge.values()){if(!e)continue;const [a,b]=e;A.fromBufferAttribute(P,b);B.fromBufferAttribute(P,a);n.crossVectors(e1.subVectors(B,A),e2.subVectors(C,A)).normalize();if(!(n.lengthSq()>.5))continue;
   p.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z);for(let j=0;j<3;j++)no.push(n.x,n.y,n.z);
   // przełom: świeży, bez mchu – barwa z krawędzi, przygaszona ku środkowi
   uv.push(U.getX(b),U.getY(b),U.getX(a),U.getY(a),U.getX(a)*.7+u0*.3,U.getY(a)*.7+v0*.3);col.push(.62,.6,.58,.62,.6,.58,.36,.34,.33);for(const k of X){take(x,k,b);take(x,k,a);take(x,k,a)}}
  yield;let r=0;for(let i=0;i<p.length;i+=3){p[i]-=mid.x;p[i+1]-=mid.y;p[i+2]-=mid.z;r=Math.max(r,Math.hypot(p[i],p[i+1],p[i+2]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));for(const k of X)g.setAttribute(k,new T.Float32BufferAttribute(x[k],geo.attributes[k].itemSize));g.computeBoundingSphere();
  out.push({geo:g,c:mid.clone(),hull:hull(p),r})}
 return out}
/* drzewo: oś pnia z promieniem co 1/24 wysokości oraz kępy korony (osobne listy trójkątów na wspólnych wierzchołkach) */
export const dissect=(geo,k=5)=>finish(dissectSteps(geo,k));
export function* dissectSteps(geo,k=5){
 const {P,tris,at}=read(geo,false),B=24,ax=[],v=V();let px=0,pz=0,m=0;
 for(let i=0;i<P.count;i++)if(P.getY(i)<.09){px+=P.getX(i);pz+=P.getZ(i);m++}px/=m||1;pz/=m||1;
 let R=.16;for(let b=0;b<=B;b++){let sx=0,sz=0,q=0,rr=0;const y=b/B;yield;for(let pass=0;pass<2;pass++){sx=sz=q=rr=0;for(let i=0;i<P.count;i++){if(Math.abs(P.getY(i)-y)>.7/B)continue;const x=P.getX(i)-px,z=P.getZ(i)-pz,d=Math.hypot(x,z);if(d>R)continue;sx+=x;sz+=z;rr+=d;q++}if(q>5){px+=sx/q*.8;pz+=sz/q*.8}}
  const r=q>5?Math.max(.012,rr/q):(ax[b-1]?.r??.05)*.92;ax.push({x:px,z:pz,r});R=Math.max(.06,Math.min(.16,r*2.1))}
 const axis=(y,o={})=>{const f=Math.max(0,Math.min(B-1e-3,y*B)),i=Math.floor(f),t=f-i,a=ax[i],b=ax[i+1];o.x=a.x+(b.x-a.x)*t;o.z=a.z+(b.z-a.z)*t;o.r=a.r+(b.r-a.r)*t;return o};
 const trunk=[],crown=[],cen=[],o={},LC=geo.attributes.laC; // las: liście są oznaczone w siatce, nie trzeba ich zgadywać z odległości od pnia
 for(let t=0;t<tris;t++){if(!(t&511))yield;const a=at(t*3),b=at(t*3+1),c=at(t*3+2),x=(P.getX(a)+P.getX(b)+P.getX(c))/3,y=(P.getY(a)+P.getY(b)+P.getY(c))/3,z=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;axis(y,o);
  if(LC?LC.getW(a)>.5:y>.3&&Math.hypot(x-o.x,z-o.z)>Math.max(.1,o.r*1.9)){crown.push(a,b,c);cen.push(x,y,z)}else trunk.push(a,b,c)}
 // k-średnich od najdalszych punktów
 let S=[[cen[0],cen[1],cen[2]]];while(S.length<k&&cen.length){yield;let b=0,bd=-1;for(let i=0;i<cen.length;i+=3){let d=1e9;for(const s of S)d=Math.min(d,(s[0]-cen[i])**2+(s[1]-cen[i+1])**2+(s[2]-cen[i+2])**2);if(d>bd){bd=d;b=i}}S.push([cen[b],cen[b+1],cen[b+2]])}
 const own=new Uint8Array(cen.length/3);for(let it=0;it<6;it++){yield;const A=S.map(()=>[0,0,0,0]);for(let i=0;i<cen.length;i+=3){let b=0,m=1e9;S.forEach((s,j)=>{const d=(s[0]-cen[i])**2+(s[1]-cen[i+1])**2+(s[2]-cen[i+2])**2;if(d<m){m=d;b=j}});own[i/3]=b;const a=A[b];a[0]+=cen[i];a[1]+=cen[i+1];a[2]+=cen[i+2];a[3]++}S=A.map((a,j)=>a[3]?[a[0]/a[3],a[1]/a[3],a[2]/a[3]]:S[j])}
 const sub=idx=>{const g=new T.BufferGeometry();for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);g.setIndex(idx);const pts=[];for(const i of idx)pts.push(P.getX(i),P.getY(i),P.getZ(i));g.boundingBox=new T.Box3().setFromArray(pts);g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());return {geo:g,hull:hull(pts),c:g.boundingSphere.center.clone(),r:g.boundingSphere.radius}};
 const parts=[];for(let j=0;j<S.length;j++){yield;const idx=[];for(let i=0;i<own.length;i++)if(own[i]===j)idx.push(crown[i*3],crown[i*3+1],crown[i*3+2]);if(idx.length>60)parts.push(sub(idx))}yield;
 return {trunk:sub(trunk),crowns:parts,axis}}
// poszarpanie przełomu wokół pnia; ten sam wzór w shaderze (JAG) i w czopie
export const jag=a=>Math.sin(a*5+1)*.5+Math.sin(a*11+2.3)*.3+Math.sin(a*23)*.2;
export const JAG='(sin(ba*5.+1.)*.5+sin(ba*11.+2.3)*.3+sin(ba*23.)*.2)';
/* obrys pnia na wysokości y: promień od osi co 1/N obrotu, z przecięcia trójkątów siatki płaszczyzną */
export function section(geo,y,ax,N=40){
 const P=geo.attributes.position,I=geo.index,n=I.count,R=new Float32Array(N),q=[];
 const put=(x,z)=>{const dx=x-ax.x,dz=z-ax.z,r=Math.hypot(dx,dz);if(r>ax.r*3)return;q.push([Math.atan2(dz,dx),r])};
 for(let t=0;t<n;t+=3){const v=[I.getX(t),I.getX(t+1),I.getX(t+2)],c=[];for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3],ya=P.getY(a)-y,yb=P.getY(b)-y;if(ya*yb<0){const k=ya/(ya-yb);c.push(P.getX(a)+(P.getX(b)-P.getX(a))*k,P.getZ(a)+(P.getZ(b)-P.getZ(a))*k)}}
  if(c.length===4)for(let k=0;k<=4;k++)put(c[0]+(c[2]-c[0])*k/4,c[1]+(c[3]-c[1])*k/4)}
 if(q.length<12)return R.fill(ax.r);
 for(const [a,r] of q){const i=((Math.round(a/(Math.PI*2)*N)%N)+N)%N;if(r>R[i])R[i]=r}
 const med=[...R].filter(x=>x>0).sort((a,b)=>a-b);const m=med[med.length>>1];
 for(let i=0;i<N;i++)if(!R[i]){let a=1,b=1;while(!R[(i-a+N)%N]&&a<N)a++;while(!R[(i+b)%N]&&b<N)b++;R[i]=(R[(i-a+N)%N]*b+R[(i+b)%N]*a)/(a+b)}
 for(let i=0;i<N;i++)R[i]=Math.min(R[i],m*1.14); // korzenie i boczne konary wystają poza przekrój
 for(let p=0;p<3;p++){const Q=R.slice();for(let i=0;i<N;i++)R[i]=(Q[(i+N-1)%N]+2*Q[i]+Q[(i+1)%N])/4}return R}
/* czop: przekrój pnia; s=+1 patrzy w górę (pniak), -1 w dół (kłoda); j = wysokość drzazg; R = obrys z section(). uv: środek (.5,.5), kora na okręgu .48 */
export function stub(R,j,s){const g=new T.BufferGeometry(),p=[],uv=[],N=R.length,rings=[0,.25,.5,.75,.93,1,1.02],M=rings.length-1;
 const pt=(k,i)=>{i%=N;const a=i/N*Math.PI*2,q=rings[k],r=R[i]*q,y=k===M?-s*Math.max(.01,j*1.3)+j*jag(a):j*jag(a)*q*q+(k&&k<M-1?j*.6*s*Math.sin(i*12.9898+k*78.2):0);return [Math.cos(a)*r,y,Math.sin(a)*r,.5+Math.cos(a)*.48*Math.min(1,q),.5+Math.sin(a)*.48*Math.min(1,q)]};
 for(let k=0;k<M;k++)for(let i=0;i<N;i++){const q=[[k,i],[k+1,i],[k+1,i+1],[k,i],[k+1,i+1],[k,i+1]];if(s>0)q.reverse();if(k===0)q.splice(s>0?0:3,3);for(const [a,b] of q){const v=pt(a,b);p.push(v[0],v[1],v[2]);uv.push(v[3],v[4])}}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g}
/* słoje: gęstsze ku korze, pęknięcia promieniste, ciemny rdzeń i pas kory */
export function rings(){const c=document.createElement('canvas'),n=c.width=c.height=256,x=c.getContext('2d'),im=x.createImageData(n,n),h=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)/n-.5,v=(j+.5)/n-.5,a=Math.atan2(v,u),wob=1+.05*Math.sin(a*3+.7)+.025*Math.sin(a*7+2),r=Math.hypot(u,v)/.48*wob,ring=.5+.5*Math.sin(Math.pow(r,.8)*150+Math.sin(a*5)*.9+Math.sin(a*2+r*8)*1.2),ray=Math.pow(Math.abs(Math.sin(a*9+Math.sin(r*9)*.35)),60)*(r>.12?1:0)*(.3+.7*h(Math.floor(a*2.9),3)),g=h(i,j);
  const age=.10*Math.sin(r*21+1)+.05*Math.sin(r*47);let R=.80-.10*ring-.07*g-age,G=.60-.11*ring-.07*g-age,B=.39-.09*ring-.05*g-age*.8;const core=Math.max(0,1-r*6);R-=.3*core;G-=.3*core;B-=.2*core;R*=1-.55*ray;G*=1-.6*ray;B*=1-.6*ray;
  if(r>.93){const k=Math.min(1,(r-.93)*22);R=R*(1-k)+.17*k;G=G*(1-k)+.125*k;B=B*(1-k)+.095*k}
  const o=(j*n+i)*4;im.data[o]=R*255;im.data[o+1]=G*255;im.data[o+2]=B*255;im.data[o+3]=255}
 x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
