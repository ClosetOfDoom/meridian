/* ŁAMANIE (F.breakage): drzewo pęka tam, gdzie dostało, i pada w kierunku ciosu; korona odrywa się przy uderzeniu o ziemię; skały, filary,
   kryształy i grzyby rozpadają się na bryły z własnej siatki (motion/fracture.js). Dawniej egzemplarz znikał, a zostawał kłębek cząstek.
   Co zostaje zniszczone, decyduje dalej F.smash (free.js); ten moduł dostaje tylko egzemplarz tuż przed zniknięciem (take). Nagrody bez zmian.
     blisko (RULE.phys)  Rapier: grunt z prawdziwej rzeźby, pień na zawiasie pniaka, bryły zderzają się ze sobą i z bohaterem
     dalej / nadmiar     ten sam ruch z jednego równania (zawias, rzut), bez zderzeń
   Bryła, która stanęła, wychodzi z symulacji (żadnych uśpionych ciał w świecie fizyki); kłody i pniaki zostają, okruchy zapadają się w grunt. */
import * as T from 'three';
import {shatterSteps,spread,dissectSteps,finish,section,stub,rings,JAG} from './fracture.js';
export const RULE={phys:620,far:2600,perFrame:10,bodies:90,rest:120,logs:16,stumps:40,chunkLife:22,live:150,hz:60,site:85};
const {clamp,smoothstep}=T.MathUtils,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),ONE=V(1,1,1);
let R=null,loading=null;
export function breakage(G,F){
 const {scene,H,S,camera}=G,kits=new Map(),sites=[],live=[],stumps=[],st={trees:0,rocks:0,simple:0,skipped:0,landed:0,detached:0,kicked:0,ms:0,msMax:0,buildMax:0};
 const a=V(),b0=V(),c0=V(),d0=V(),q0=new T.Quaternion(),q1=new T.Quaternion(),m0=new T.Matrix4(),W2=V(),o1={};
 let budget=RULE.perFrame,cause={dir:null,energy:.5,how:'blast'},off=false,logs=0;
 const load=()=>loading??=import('./vendor/rapier3d-0.21.0.js').then(async m=>{const Q=m.default;await Q.init();rehearse(Q);R=Q;return true}).catch(e=>{console.warn('[breakage] fizyka uproszczona',e);return false});
 const map=rings(),wood=new T.MeshToonMaterial({map,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.12});
 // próba generalna: pierwszy krok z siatką, otoczką i zawiasem kompiluje kod WASM (60–70 ms), więc odbywa się przy wczytaniu, a nie w chwili ciosu
 function rehearse(Q){const w=new Q.World({x:0,y:-60,z:0}),v=[],ix=[];for(let j=0;j<9;j++)for(let i=0;i<9;i++)v.push(i*10-40,Math.sin(i+j),j*10-40);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const a=j*9+i;ix.push(a,a+9,a+1,a+1,a+9,a+10)}
  w.createCollider(Q.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(ix)));const pts=new Float32Array([-3,-3,-3,3,-3,-3,-3,3,-3,3,3,-3,-3,-3,3,3,-3,3,-3,3,3,3,3,3]),B=[];
  for(let i=0;i<5;i++){const b=w.createRigidBody(Q.RigidBodyDesc.dynamic().setTranslation(i*4-8,4+i*3,0).setCcdEnabled(true));w.createCollider(i%2?Q.ColliderDesc.capsule(3,1):Q.ColliderDesc.convexHull(pts),b);b.setLinvel({x:0,y:-60,z:0},true);B.push(b)}
  const f=w.createRigidBody(Q.RigidBodyDesc.fixed().setTranslation(0,3,0)),j=w.createImpulseJoint(Q.JointData.revolute({x:0,y:0,z:0},{x:0,y:-3,z:0},{x:1,y:0,z:0}),f,B[0],true);
  for(let i=0;i<40;i++){if(i===30)w.removeImpulseJoint(j,true);w.step()}for(const b of B){b.translation();b.linvel()}w.free()}
 // ——— przygotowanie rodzaju: raz, poza chwilą ciosu ———
 function kit(src,n){const key=src.geo.uuid;let k=kits.get(key);if(k)return k;if(job?.src===src){k=finish(job.it);job=null;return k}return finish(kitSteps(src,n))}
 let job=null; // gatunek liczony teraz po kawałku
 function* kitSteps(src,n){const key=src.geo.uuid;let k;const t0=performance.now();
  if(src.solid==='log')k={wood:false,cells:yield* shatterSteps(src.geo,logSeeds(src.geo),(mid,C)=>C.set(mid.x*.92,mid.y*.5,mid.z*.5))};
  else if(n==='tree'||src.solid==='wood')k={wood:true,...yield* dissectSteps(src.geo,src.crowns||5)};
  else{const seeds=n==='pillar'?[.06,.24,.43,.62,.8,.95].map((y,i)=>V((i%2?.05:-.05),y,(i%3-1)*.04)):spread(src.geo,n==='mushroom'?7:n==='crystal'?10:9,n==='crystal'?.6:1);
   const axis=n==='mushroom'?null:0;k={wood:false,cells:yield* shatterSteps(src.geo,seeds,(mid,C)=>axis===0?C.set(mid.x*.35,mid.y*.9+.03,mid.z*.35):C.set(mid.x*.7,mid.y-.05,mid.z*.7))}}
  k.ms=performance.now()-t0;kits.set(key,k);return k}
 // materiał jednego egzemplarza: linia przełomu, strona, poszarpanie
 function broken(mat,u){const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);sh.uniforms.uBrk=u.brk;sh.uniforms.uBrkC=u.c;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBrk;\n#ifndef position\n#define BRKH 1.\n#else\n#define BRKH uWH\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvBrk=position/BRKH;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBrk;uniform vec3 uBrk;uniform vec2 uBrkC;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   {float ba=atan(vBrk.z-uBrkC.y,vBrk.x-uBrkC.x);if((vBrk.y-uBrk.x-uBrk.z*${JAG})*uBrk.y<0.)discard;}`)};
  mat.customProgramCacheKey=()=>key+'-brk';return mat}
 const logSeeds=g=>{g.computeBoundingBox();const B=g.boundingBox,out=[];for(let i=0;i<6;i++)out.push(V(B.min.x+(B.max.x-B.min.x)*(i+.5)/6,(B.min.y+B.max.y)/2,(B.min.z+B.max.z)/2));return out};
 const chunkMat=new Map();
 function matOfChunk(src){let m=chunkMat.get(src);if(!m){m=src.mat();m.vertexColors=true;chunkMat.set(src,m)}return m}
 // ——— miejsce: grunt i świat fizyki w układzie z pionem w osi y ———
 const height=(b,n)=>F.heightAt(b,n);
 function site(b,p){
  for(const s of sites)if(s.b===b&&s.O.distanceTo(p)<RULE.site)return s;
  if(!R)return null;if(sites.length>=3){const i=sites.findIndex(s=>!s.items.size);if(i<0)return null;drop(sites[i]);sites.splice(i,1)}
  const n=p.clone().sub(b.ctr).normalize(),O=b.ctr.clone().addScaledVector(n,height(b,n)),q=new T.Quaternion().setFromUnitVectors(Y,n),N=30,L=RULE.site*2+190,verts=new Float32Array((N+1)*(N+1)*3),idx=new Uint32Array(N*N*6);let k=0;
  const qi=q.clone().invert();
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){a.set((i/N-.5)*L,0,(j/N-.5)*L).applyQuaternion(q).add(O).sub(b.ctr).normalize();const h=height(b,a);a.multiplyScalar(h).add(b.ctr).sub(O).applyQuaternion(qi);verts[k++]=a.x;verts[k++]=a.y;verts[k++]=a.z}
  k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=j*(N+1)+i;idx[k++]=v;idx[k++]=v+N+1;idx[k++]=v+1;idx[k++]=v+1;idx[k++]=v+N+1;idx[k++]=v+N+2}
  const w=new R.World({x:0,y:-(b.g||60),z:0});w.timestep=1/RULE.hz;w.integrationParameters.lengthUnit=8;w.integrationParameters.numSolverIterations=4;
  const ground=w.createCollider(R.ColliderDesc.trimesh(verts,idx).setFriction(.95).setRestitution(.12));
  const hero=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-500,0));w.createCollider(R.ColliderDesc.capsule(3,3).setFriction(.3),hero);
  const s={b,O,q,qi,w,ground,hero,items:new Set(),acc:0,n,idle:0};sites.push(s);return s}
 function drop(s){for(const x of s.items){x.body=null;x.site=null}s.items.clear();s.w.free()}
 const toSite=(s,p,o)=>o.copy(p).sub(s.O).applyQuaternion(s.qi);
 // ——— wejście z F.smash ———
 function from(dir,energy=.5,how='blast'){cause.dir=dir?(cause.d??=V()).copy(dir):null;cause.energy=energy;cause.how=how}
 function clear0(){cause.dir=null;cause.energy=.5;cause.how='blast'}
 function take(b,im,ix,kind,pos,rad){
  if(off||!b.propSrc?.[kind]||b.cutT>0||b.absT>0||b.mesh2)return false;
  im.getMatrixAt(ix,m0);if(b.off){m0.elements[12]+=b.off.x;m0.elements[13]+=b.off.y;m0.elements[14]+=b.off.z}
  const e={b,kind,src:b.propSrc[kind],base:V(),q:new T.Quaternion(),s:V()};m0.decompose(e.base,e.q,e.s);if(e.s.y<1e-3)return false;return snap(e,pos,rad)}
 function snap(e,pos,rad){
  const D=camera.position.distanceTo(e.base);if(D>RULE.far||budget<=0){st.skipped++;return false}budget--;
  const t0=performance.now(),k=kit(e.src,e.kind);e.D=D;e.up=V(0,1,0).applyQuaternion(e.q);
  // kierunek: od ciosu, a przy wybuchu od środka; w poziomie miejsca
  const d=e.d=V();if(cause.dir)d.copy(cause.dir);else d.copy(e.base).sub(pos);d.addScaledVector(e.up,-d.dot(e.up));if(d.lengthSq()<1e-6)d.set(e.up.y,e.up.z,e.up.x).cross(e.up);d.normalize();e.en=cause.energy;e.how=cause.how;
  if(k.wood)tree(e,k,pos);else rock(e,k,pos);
  st.buildMax=Math.max(st.buildMax,performance.now()-t0);return true}
 const busy=()=>live.reduce((n,x)=>n+(x.body?1:0),0);
 function rig(e){return e.D<RULE.phys&&busy()<RULE.bodies?site(e.b,e.base):null}
 /* ——— las (F.forest: motion/forest.js) ——— egzemplarz ma siatkę w jednostkach gry, a ten moduł liczy w wysokościach (h = 1): kopia siatki jest zmniejszona, a shader materiału dostaje z powrotem prawdziwe położenie
    (macro `position`), więc mech, kora i barwa liści zostają bez zmian. Nagrody nie ma: las nie był dotąd niszczalny. */
 const wild=new Map();let grove=null;
 function wildSrc(geo,H,solid){let s=wild.get(geo);if(s)return s;const g=new T.BufferGeometry();for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);g.setIndex(geo.index);
  const P=geo.attributes.position,p=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){p[i*3]=P.getX(i)/H;p[i*3+1]=P.getY(i)/H;p[i*3+2]=P.getZ(i)/H}g.setAttribute('position',new T.BufferAttribute(p,3));
  s={geo:g,solid,low:.035,mat:()=>{const m=F.forest?.fallMaterial(geo);if(!m)return new T.MeshBasicMaterial({color:0x5a4630});const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.uniforms.uWH={value:H};sh.vertexShader='uniform float uWH;\n#define position (position*uWH)\n'+sh.vertexShader.replace('#include <project_vertex>','transformed/=uWH;vMp/=uWH;\n#include <project_vertex>')};m.customProgramCacheKey=()=>key+'-lam';return m}};
  wild.set(geo,s);return s}
 function fell(pos,rad,maxN=6){const L=F.forest;if(!L||off)return 0;const l=L.fell(pos,rad,maxN),b=F.landed||F.near;let n=0;
  for(const t of l){const long=t.L>0,H=t.h/t.s;n++;snap({b,kind:long?'log':t.solid==='rock'?'boulder':'tree',src:wildSrc(t.geo,H,long?'log':t.solid),base:t.base,q:t.q,s:new T.Vector3(t.h,t.h,t.h),wild:true},pos,rad)}return n}
 // nowa strefa: bryły i kępy gatunków lasu liczone po jednym w spokojnych klatkach; po odlocie pamięć wraca
 function woods(){const L=F.forest||null;if(L===grove)return;if(grove||wild.size){for(const s of wild.values()){const k=kits.get(s.geo.uuid);if(k&&!live.some(x=>x.e.src===s)&&!stumps.some(o=>o.userData.src===s)){for(const c of k.cells||[k.trunk,...k.crowns])c.geo.dispose();kits.delete(s.geo.uuid);chunkMat.get(s)?.dispose();chunkMat.delete(s)}}wild.clear()}for(let i=prep.length;i--;)if(prep[i][2])prep.splice(i,1);if(job&&[...wild.values()].length===0)job=null;grove=L;if(L?.rodzaje)for(const r of L.rodzaje())prep.push([wildSrc(r.geo,r.H,r.solid),r.solid==='log'?'log':r.solid==='rock'?'boulder':'tree',1])}
 // ——— drzewo ———
 function tree(e,k,pos){
  st.trees++;const h=e.s.y,clean=e.how==='blade'||e.how==='wave'||e.how==='beam';
  // wysokość przełomu: miejsce trafienia rzutowane na pień
  let y=clamp(b0.copy(pos).sub(e.base).dot(e.up)/h,e.src.low||.1,e.how==='wave'?.32:.2);const ax=k.axis(y,{}),J=clean?.006:.034,u={brk:{value:V(y,1,J)},c:{value:new T.Vector2(ax.x,ax.z)}},u2={brk:{value:V(y,-1,J)},c:u.c};
  const g=new T.Group();g.name='Kloda';const mt=broken(e.src.mat(),u),low=broken(e.src.mat(),u2),r=ax.r,edge=section(k.trunk.geo,y,ax);
  const mesh=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.name='Zlamane';return o};
  g.add(mesh(k.trunk.geo,mt));const crowns=k.crowns.map(c=>{const o=mesh(c.geo,mt);g.add(o);return {o,c,on:c.c.y>y}});for(const c of crowns)c.o.visible=c.on;
  const cut=mesh(stub(edge,J,-1),wood);cut.position.set(ax.x,y,ax.z);g.add(cut);place(g,e.base,e.q,e.s);scene.add(g);
  // pniak zostaje na miejscu
  const root=new T.Group();root.name='Pniak';root.add(mesh(k.trunk.geo,low));const top=mesh(stub(edge,J,1),wood);top.position.set(ax.x,y,ax.z);root.add(top);place(root,e.base,e.q,e.s);scene.add(root);
  root.userData={own:[top.geometry,low],b:e.b,src:e.src};stumps.push(root);if(stumps.length>RULE.stumps)kill(stumps.shift());
  const x={kind:'tree',e,g,own:[cut.geometry,mt],t:0,rest:0,crowns,k,y,ax,body:null,site:null,p:e.base.clone(),q:e.q.clone(),pp:e.base.clone(),pq:e.q.clone(),hit:0,tip:Math.max(.6,...k.crowns.map(c=>c.c.y))*h,w:clamp(.12+e.en*.95,.12,1.15)};
  live.push(x);logs++;
  a.set(ax.x*e.s.x,y*h,ax.z*e.s.z).applyQuaternion(e.q).add(e.base);x.pivot=a.clone();x.pivot0=x.pivot.clone().sub(e.base);
  x.axis=V().crossVectors(e.up,e.d).normalize(); // obrót +θ kładzie pień w kierunku ciosu
  if(clean)F.combat?.heat?.mark(c0.copy(a).addScaledVector(e.up,.12),e.up,r*h*.95,{parent:root,life:9,power:1,mat:3});
  chips(a,e.d,e.up,r*h,clean,e.D);sound('trzask',a,.75,clamp(95/h,.7,1.25));
  const s=rig(e);if(s)treeBody(x,s);else{st.simple++;x.th=0;x.max=restAngle(x)}
  if(e.b===F.landed||e.b===F.near)F.react?.shock?.(e.base,16,.25,e.d,.3)}
 function place(g,p,q,s){g.position.copy(p);g.quaternion.copy(q);g.scale.copy(s);g.updateMatrixWorld(true)}
 function treeBody(x,s){
  const e=x.e,p=toSite(s,e.base,a),q=q0.copy(s.qi).multiply(e.q),B=s.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinearDamping(.04).setAngularDamping(.12).setCcdEnabled(true));
  // pień: odcinki walca wzdłuż osi; korona: otoczki kęp, lekkie
  // kępy na pniu mają masę, ale nie dotykają gruntu: niskie konary dębu i klonu od początku sięgają ziemi i trzymałyby pień jak szczudła
  const h1=e.s.y,o={},P=[];for(let i=0;i<=4;i++){const y=x.y+(.82-x.y)*i/4;x.k.axis(y,o);P.push(V(o.x*e.s.x,y*e.s.y,o.z*e.s.z),o.r*e.s.x)}
  for(let i=0;i<4;i++){const A=P[i*2],C=P[i*2+2],L=A.distanceTo(C);b0.addVectors(A,C).multiplyScalar(.5);q1.setFromUnitVectors(Y,c0.subVectors(C,A).normalize());s.w.createCollider(R.ColliderDesc.capsule(L*.42,Math.max(.6,(P[i*2+1]+P[i*2+3])*.42)).setTranslation(b0.x,b0.y,b0.z).setRotation(q1).setDensity(1).setCollisionGroups(0x4fffd).setFriction(.9).setRestitution(.08),B)}
  for(const c of x.crowns){if(!c.on)continue;const f=new Float32Array(c.c.hull.length);for(let i=0;i<f.length;i+=3){f[i]=c.c.hull[i]*e.s.x;f[i+1]=c.c.hull[i+1]*e.s.y;f[i+2]=c.c.hull[i+2]*e.s.z}const D=R.ColliderDesc.convexHull(f);if(!D){c.col=null;continue}c.col=s.w.createCollider(D.setDensity(.035).setCollisionGroups(0x20000),B);
   a.copy(c.c.c).multiply(e.s).applyQuaternion(e.q).add(e.base);const n=b0.copy(a).sub(e.b.ctr),r=n.length();n.divideScalar(r);c.lim=r-height(e.b,n)<c.c.r*h1?.62:.94}
  const piv=toSite(s,x.pivot,b0),foot=s.w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(piv.x,piv.y,piv.z).setRotation(q));s.w.createCollider(R.ColliderDesc.cylinder(x.y*e.s.y*.45,Math.max(.6,x.ax.r*e.s.x*.9)).setTranslation(0,-x.y*e.s.y*.5,0),foot);
  // zawias na krawędzi pniaka od strony upadku
  const dl=c0.copy(e.d).applyQuaternion(q1.copy(e.q).invert()).multiplyScalar(x.ax.r*e.s.x*.8),al=d0.copy(x.axis).applyQuaternion(q1),jd=R.JointData.revolute({x:dl.x,y:0,z:dl.z},{x:x.ax.x*e.s.x+dl.x,y:x.y*e.s.y,z:x.ax.z*e.s.z+dl.z},al);
  x.joint=s.w.createImpulseJoint(jd,foot,B,true);x.joint.setContactsEnabled(false);x.joint.setLimits(-.04,2.6);x.foot=foot;
  // środek ciężkości za zawiasem (korona przeważa w tył): cios musi przeprowadzić pień przez pion, inaczej drzewo kiwnie się i stanie
  B.recomputeMassPropertiesFromColliders();const cm=B.worldCom(),mc=c0.set(cm.x,cm.y,cm.z).applyQuaternion(s.q).add(s.O).sub(x.pivot),up=mc.dot(e.up),ba=x.ax.r*e.s.x*.8-mc.dot(e.d),Lc=Math.max(4,Math.hypot(up,ba)),th=Math.max(0,Math.atan2(ba,up));
  x.w=Math.max(x.w,Math.sqrt(3*(e.b.g||60)/Lc*(1-Math.cos(th)))*1.15+.14);
  x.body=B;x.site=s;s.items.add(x);swing(x,x.w)}
 // obrót wokół zawiasu, nie wokół środka ciężkości
 function swing(x,v){const s=x.site,B=x.body,w=b0.copy(x.axis).applyQuaternion(s.qi).multiplyScalar(v),cm=B.worldCom();B.setAngvel(w,true);B.setLinvel(c0.set(cm.x,cm.y,cm.z).sub(toSite(s,x.pivot,d0)).cross(w).negate(),true)}
 // kąt, przy którym czubek dotyka gruntu (droga uproszczona)
 function restAngle(x){const {b}=x.e,L=x.tip-x.y*x.e.s.y;for(let t=.5;t<2.4;t+=.06){a.copy(x.e.up).multiplyScalar(L).applyAxisAngle(x.axis,t).add(x.pivot).sub(b.ctr);const r=a.length();a.divideScalar(r);if(r<height(b,a)+L*.06)return t}return 1.6}
 // ——— skała, filar, kryształ, grzyb ———
 function rock(e,k,pos){
  st.rocks++;const mat=matOfChunk(e.src),s=rig(e),h=e.s.y,boom=e.how==='blast'||e.how==='land',v0=(18+46*e.en)*Math.sqrt(h/50),g=e.b.g||60;
  const hitP=b0.copy(pos).sub(e.base).applyQuaternion(q1.copy(e.q).invert()).divide(e.s).clone();hitP.y=clamp(hitP.y,0,1);if(hitP.length()>.8)hitP.setLength(.8);
  const smalls=k.cells.length,co=live.length>RULE.live*.8?3:live.length>RULE.live*.55?2:1;for(let i=0;i<smalls;i+=co){if(live.length>=RULE.live)break;const c=k.cells[i],o=new T.Mesh(c.geo,mat);o.name='Odlamek';
   const p=c.c.clone().multiply(e.s).applyQuaternion(e.q).add(e.base);place(o,p,e.q,e.s);scene.add(o);
   const near=1/(1+3.5*c.c.distanceTo(hitP)),v=V().copy(c.c).setY(0).applyQuaternion(e.q).normalize().multiplyScalar(boom?.35:.45).addScaledVector(e.d,boom?.5:1).addScaledVector(e.up,.25+.5*c.c.y*(boom?1.3:.6)).multiplyScalar(v0*(.35+1.3*near));
   const w=V((i*7919%13)/13-.5,(i*104729%11)/11-.5,(i*1299709%17)/17-.5).multiplyScalar((2+5*e.en)*near*2);
   const x={kind:'chunk',e,g:o,own:[],t:0,rest:0,p,q:e.q.clone(),pp:p.clone(),pq:e.q.clone(),v,w,r:c.r*h*.55,body:null,site:null,hit:0,life:RULE.chunkLife*(.7+.6*((i*31%7)/7))};
   if(s&&busy()<RULE.bodies)chunkBody(x,s,c);else st.simple++;live.push(x)}
  F.nova?.hits?.impact(e.kind==='crystal'?'ice':e.kind==='mushroom'?'flesh':e.kind==='log'?'wood':'rock',a.copy(e.base).addScaledVector(e.up,h*.4),e.d,e.up,{power:1.3,scale:clamp(h/22,1,4),solarLayer:false});
  sound(e.kind==='crystal'?'krysztal':e.kind==='mushroom'?'miekko':e.kind==='log'?'trzask':'glaz',e.base,.8,clamp(45/h,.7,1.3))}
 function chunkBody(x,s,c){const e=x.e,p=toSite(s,x.p,a),f=new Float32Array(c.hull.length);for(let i=0;i<f.length;i+=3){f[i]=c.hull[i]*e.s.x*.94;f[i+1]=c.hull[i+1]*e.s.y*.94;f[i+2]=c.hull[i+2]*e.s.z*.94}
  const D=R.ColliderDesc.convexHull(f);if(!D){st.simple++;return}
  const B=s.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q0.copy(s.qi).multiply(x.q)).setAngularDamping(.35).setCcdEnabled(true));s.w.createCollider(D.setDensity(2.4).setFriction(.85).setRestitution(.18),B);
  B.setLinvel(b0.copy(x.v).applyQuaternion(s.qi),true);B.setAngvel(c0.copy(x.w).applyQuaternion(s.qi),true);x.body=B;x.site=s;s.items.add(x)}
 // ——— efekty ———
 function chips(p,d,up,r,clean,D){F.nova?.hits?.impact('wood',p,d,up,{power:clean?.9:1.5,scale:clamp(r/3,1,4),solarLayer:false})}
 const sound=(n,p,v,rate)=>{try{(F.sfxBreak||(()=>{}))(n,p,v,rate)}catch(_){}};
 function thud(x,p,k){st.landed++;const h=x.e.s.y;x.hit++;
  if(x.e.b===F.landed||x.e.b===F.near)F.react?.shock?.(p,h*(x.kind==='tree'?.55:.3)*Math.min(1.3,k),.35+.4*k,x.kind==='tree'?x.e.d:null,.7);
  const D=camera.position.distanceTo(p);if(x.kind==='tree'){if(D<420)F.combat?.kick?.(a.copy(x.e.up).negate(),clamp(h/90,.3,1.2)*k*.8,p);sound('upadek',p,clamp(.5+.4*k,.3,1),clamp(95/h,.65,1.3))}else if(x.r>4&&k>.5)sound('glaz',p,.35*k,1.2)}
 // korona odrywa się przy uderzeniu: kępy, które dotknęły ziemi, dostają własne ciało
 function detach(x){if(x.off)return;x.off=true;const e=x.e,s=x.site;
  for(let i=0;i<x.crowns.length;i++){const c=x.crowns[i];if(!c.on)continue;
   a.copy(c.c.c).multiply(e.s).applyQuaternion(x.q).add(x.p);const n=b0.copy(a).sub(e.b.ctr).normalize(),hi=a.distanceTo(e.b.ctr)-height(e.b,n);leaves(a,e.d,c.c.r*e.s.y,hi<c.c.r*e.s.y*1.5?1:.4);
   if((i*2+st.trees)%3===0||!s||!x.body)continue; // część konarów zostaje przy pniu
   tear(x,i)}}
 // konar odłamany od pnia: własna bryła, reszta drzewa opada dalej
 function tear(x,i){const e=x.e,s=x.site,c=x.crowns[i];{
   const col=c.col;if(!col)return;c.on=false;st.detached++;if(busy()>=RULE.bodies||live.length>=RULE.live){s.w.removeCollider(col,true);c.col=null;c.o.visible=false;return}const lv=x.body.linvel(),B=s.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...Object.values(x.body.translation())).setRotation(x.body.rotation()).setLinvel(lv.x*.6,lv.y*.2+6+4*(i%3),lv.z*.6).setLinearDamping(.25).setAngularDamping(.6));
   const f=new Float32Array(c.c.hull.length);for(let j=0;j<f.length;j+=3){f[j]=c.c.hull[j]*e.s.x;f[j+1]=c.c.hull[j+1]*e.s.y;f[j+2]=c.c.hull[j+2]*e.s.z}
   s.w.removeCollider(col,true);s.w.createCollider(R.ColliderDesc.convexHull(f).setDensity(.05).setCollisionGroups(0x2fffd).setFriction(1),B);B.setAngvel({x:.6-(i%3)*.6,y:(i%2)-.5,z:.4},true);
   const g=new T.Group();g.name='Konar';g.add(c.o);place(g,x.p,x.q,e.s);scene.add(g);const y={kind:'crown',e,g,own:[],t:0,rest:0,p:x.p.clone(),q:x.q.clone(),pp:x.p.clone(),pq:x.q.clone(),body:B,site:s,hit:1,r:c.c.r*e.s.y,life:RULE.chunkLife*1.4,c0:c.c.c};live.push(y);s.items.add(y)}}
 function leaves(p,d,r,k){const n=F.vfx?.count(26*k,p,5)||0;for(let i=0;i<n;i++){a.set(Math.random()-.5,Math.random()*.6,Math.random()-.5).normalize();const s=14+Math.random()*34;F.vfx.dust.emit(p.x+a.x*r*.6,p.y+a.y*r*.6,p.z+a.z*r*.6,a.x*s+d.x*12,a.y*s+d.y*12,a.z*s+d.z*12,1.4+Math.random()*1.4,.9+Math.random()*1.1,.8,.18+.12*Math.random(),.42+.2*Math.random(),.36,1,2,1,0,0,0,1.6)}}
 // ——— klatka ———
 function stepSite(s,dt){
  s.acc=Math.min(s.acc+dt,3.2/RULE.hz);
  while(s.acc>=1/RULE.hz){s.acc-=1/RULE.hz;
   const h=toSite(s,H.pos,a);s.hero.setNextKinematicTranslation(F.landed===s.b&&h.length()<RULE.site*2?{x:h.x,y:h.y+4.5,z:h.z}:{x:0,y:-500,z:0});
   for(const x of s.items){x.pp.copy(x.p);x.pq.copy(x.q);const v=x.body.linvel(),w=x.body.angvel();x.sp=Math.hypot(v.x,v.y,v.z)+Math.hypot(w.x,w.y,w.z)*(x.kind==='tree'?x.tip*.6:x.r*.6)}
   s.w.step();
   for(const x of [...s.items]){const t=x.body.translation(),q=x.body.rotation(),v=x.body.linvel(),w=x.body.angvel(),sp=Math.hypot(v.x,v.y,v.z)+Math.hypot(w.x,w.y,w.z)*(x.kind==='tree'?x.tip*.6:x.r*.6);
    x.p.set(t.x,t.y,t.z).applyQuaternion(s.q).add(s.O);x.q.set(q.x,q.y,q.z,q.w).premultiply(s.q);
    if(x.kind!=='tree'){ // siatka gruntu to powierzchnia bez wnętrza: bryła wbita w ziemię albo wyrzucona poza siatkę wraca na prawdziwy grunt
     if(x.c0)a.copy(x.c0).multiply(x.e.s).applyQuaternion(x.q).add(x.p);else a.copy(x.p);const n=b0.copy(a).sub(s.b.ctr),r=n.length();n.divideScalar(r);const lift=height(s.b,n)+Math.min(x.r*.22,3)-r;
     if(-lift<x.r&&!x.roll){x.roll=true;x.body.setAngularDamping(x.kind==='chunk'?2.4:1.2);x.body.setLinearDamping(.55)} // opór toczenia: kanciasta bryła w piachu i trawie szybko staje
     else if(x.roll===true&&x.t>4){x.roll=2;x.body.setAngularDamping(7);x.body.setLinearDamping(1.8)} // na długim stoku grzęźnie, zamiast toczyć się bez końca
     if(lift>0){x.p.addScaledVector(n,lift);const T0=toSite(s,x.p,c0);x.body.setTranslation(T0,true);const l=d0.set(v.x,v.y,v.z),y=l.y;l.multiplyScalar(.72);l.y=Math.max(0,-y*.15);x.body.setLinvel(l,true);x.body.setAngvel({x:w.x*.7,y:w.y*.7,z:w.z*.7},true)}}
    if(x.kind==='tree'){a.copy(Y).applyQuaternion(x.q);const c=a.dot(x.e.up);if(c<.94&&c>.2)for(let i=0;i<x.crowns.length;i++){const o=x.crowns[i];if(!o.on||!o.col||c>o.lim)continue; // konar, który pierwszy sięgnął ziemi, pęka pod ciężarem pnia, zamiast go podpierać
       a.copy(o.c.c).multiply(x.e.s).applyQuaternion(x.q).add(x.p);const n=b0.copy(a).sub(s.b.ctr),r=n.length();n.divideScalar(r);if(r-height(s.b,n)<o.c.r*x.e.s.y*.8){leaves(a,x.e.d,o.c.r*x.e.s.y,.8);tear(x,i);sound('trzask',a,.4,1.35)}}
     // pień na drzazgach nie zatrzymuje się i nie wraca: po oderwaniu przedniej kępy środek ciężkości bywa za pniakiem
     if(x.joint&&c>.45){const l=.28+.5*(1-c);if(b0.set(w.x,w.y,w.z).dot(c0.copy(x.axis).applyQuaternion(s.qi))<l)swing(x,l)}
     if(c<.42&&!x.lies){x.lies=true;x.body.setAngularDamping(5);x.body.setLinearDamping(1.6)} // leżący pień hamują konary wbite w ziemię: bez tego toczyłby się i obracał po stoku
     if(x.joint&&(c<(x.y*x.e.s.y>10?.16:-.55)||x.t>9)) /* niskie cięcie: pień trzyma się pniaka drzazgami, więc nie obraca się na stoku; wysokie: spada z pniaka */ {s.w.removeImpulseJoint(x.joint,true);x.joint=null}
     if(c<.55&&x.sp-sp>16&&x.hit<3){b0.copy(a).multiplyScalar(x.tip*.75).add(x.p);thud(x,b0,clamp((x.sp-sp)/60,.3,1.3));detach(x)}}
    else if(x.sp-sp>18&&x.hit<2)thud(x,x.p,clamp((x.sp-sp)/70,.2,1));
    x.calm=sp<2.2?(x.calm||0)+1/RULE.hz:0;
    if(x.kind==='tree'&&x.calm>.12&&a.copy(Y).applyQuaternion(x.q).dot(x.e.up)>.3){ // pień zawisł na konarze: pęka ten najniższy
     let lo=-1,m=1e9;for(let i=0;i<x.crowns.length;i++){const o=x.crowns[i];if(!o.on||!o.col)continue;const r=a.copy(o.c.c).multiply(x.e.s).applyQuaternion(x.q).add(x.p).distanceTo(s.b.ctr)-o.c.r*x.e.s.y;if(r<m){m=r;lo=i}}
     if(lo>=0){tear(x,lo);x.calm=0;x.body.wakeUp()}}
    if(x.calm>.55||x.t>14||x.body.isSleeping())settle(x);}}
  }
 function settle(x){const s=x.site;if(x.joint){s.w.removeImpulseJoint(x.joint,true);x.joint=null}if(x.foot)s.w.removeRigidBody(x.foot);s.w.removeRigidBody(x.body);s.items.delete(x);x.body=x.site=x.foot=null;x.done=true;x.pp.copy(x.p);x.pq.copy(x.q);x.rest=0}
 function simple(x,dt){const g=x.e.b.g||60;
  if(x.kind==='tree'){const L=Math.max(8,x.tip-x.y*x.e.s.y);for(let i=0,n=Math.ceil(dt*120),h=dt/n;i<n;i++){x.w+=1.5*g/L*Math.sin(x.th+.02)*h;x.th+=x.w*h;if(x.th>=x.max){x.th=x.max;if(x.w>.35){if(!x.hit)thud(x,a.copy(x.e.d).multiplyScalar(L*.7).add(x.pivot),clamp(x.w/1.6,.3,1.2));x.hit++;x.w*=-.16}else{x.w=0;x.done=true;break}}}
   q0.setFromAxisAngle(x.axis,x.th);x.q.copy(q0).multiply(x.e.q);x.p.copy(x.pivot0).negate().applyQuaternion(q0).add(x.pivot)}
  else{x.v.addScaledVector(x.e.up,-g*dt);x.p.addScaledVector(x.v,dt);const w=x.w.length();if(w>1e-4)x.q.premultiply(q0.setFromAxisAngle(a.copy(x.w).divideScalar(w),w*dt));
   const n=b0.copy(x.p).sub(x.e.b.ctr),r=n.length();n.divideScalar(r);const gr=height(x.e.b,n)+x.r*.35;
   if(r<gr){x.p.addScaledVector(n,gr-r);const vn=x.v.dot(n);if(vn<0){if(vn<-24&&!x.hit)thud(x,x.p,clamp(-vn/70,.2,1));x.v.addScaledVector(n,-vn*1.22).multiplyScalar(.62);x.w.multiplyScalar(.55);if(x.v.length()<7){x.done=true}}}}
  x.pp.copy(x.p);x.pq.copy(x.q)}
 function kill(o){o.removeFromParent();for(const x of o.userData.own||[])x.dispose()}
 function remove(i){const x=live[i];if(x.body)settle(x);x.g.removeFromParent();for(const o of x.own)o.dispose();if(x.kind==='tree')logs--;live.splice(i,1)}
 function update(dt){
  budget=RULE.perFrame;clear0();woods();const b=F.landed||F.near;if(b&&!R&&!loading&&b.propSrc&&(F.alt??1e9)<4000)load();if(!job&&prep.length&&(prepT-=dt)<0){prepT=.12;const [src,n]=prep.shift();if(!kits.has(src.geo.uuid))job={src,it:kitSteps(src,n)}}
  if(job){const t=performance.now();let r;do r=job.it.next();while(!r.done&&performance.now()-t<1.2);st.prepMax=Math.max(st.prepMax||0,performance.now()-t);if(r.done)job=null}
  if(!live.length&&!stumps.length&&!sites.length)return;const t0=performance.now();dt=Math.min(dt,.05);
  if(dt>0){for(const s of sites){if(s.items.size){s.idle=0;stepSite(s,dt)}else s.idle+=dt}for(let i=sites.length;i--;)if(sites[i].idle>6||sites[i].b.cutT>0||sites[i].b.absT>0){drop(sites[i]);sites.splice(i,1)}
   for(let i=live.length;i--;){const x=live[i];x.t+=dt;if(!x.body&&!x.done)simple(x,dt);if(x.done){x.rest+=dt;const gone=x.e.b.cutT>0||x.e.b.absT>0||x.e.b!==b&&x.e.b.ctr.distanceTo(H.pos)>x.e.b.R*3;
      const old=x.kind==='tree'?logs>RULE.logs&&live.findIndex(y=>y.kind==='tree'&&!y.sink)===i:x.rest>x.life||live.length>RULE.rest&&i<live.length-RULE.rest;if((old||x.sink)&&!gone){x.sink=(x.sink||0)+dt;x.p.addScaledVector(x.e.up,-dt*(x.kind==='tree'?6:Math.max(2,x.r)));x.pp.copy(x.p);if(x.sink>(x.kind==='tree'?3:1.6)){remove(i);continue}}else if(gone){remove(i);continue}}
     const s=x.site,f=s?s.acc*RULE.hz:1;x.g.position.lerpVectors(x.pp,x.p,f);x.g.quaternion.slerpQuaternions(x.pq,x.q,f)}}
  for(let i=stumps.length;i--;){const o=stumps[i],B=o.userData.b;o.visible=o.position.distanceTo(camera.position)<RULE.far;if(B.cutT>0||B.absT>0||!F.planets.includes(B)){kill(o);stumps.splice(i,1)}}
  st.ms=performance.now()-t0;st.msMax=Math.max(st.msMax,st.ms)}
 const prep=[];let prepT=3;
 function register(b,n,src){(b.propSrc??={})[n]=src;if(!prep.some(p=>p[0].geo===src.geo))prep.push([src,n])}
 // próbki do prekompilacji (motion/warmup.js): złamany pień, bryła, przekrój
 function sample(b){const g=new T.Group();g.name='BreakageWarm';const u={brk:{value:V(.1,1,.01)},c:{value:new T.Vector2()}};for(const n in b.propSrc||{}){const s=b.propSrc[n],o=new T.BufferGeometry();for(const k of ['position','normal','uv'])o.setAttribute(k,s.geo.attributes[k]);
   if(n==='tree')g.add(new T.Mesh(o,broken(s.mat(),u)));else{const c=new T.Float32BufferAttribute(new Float32Array(s.geo.attributes.position.count*3).fill(1),3);o.setAttribute('color',c);g.add(new T.Mesh(o,matOfChunk(s)))}}g.add(new T.Mesh(stub(new Float32Array(8).fill(1),.1,1),wood));g.visible=false;return g}
 function reset(){for(let i=live.length;i--;)remove(i);while(stumps.length)kill(stumps.pop());while(sites.length)drop(sites.pop());logs=0}
 return {take,fell,snap,from,done:clear0,update,register,sample,reset,load,kits,live,stumps,sites,st,RULE,get physics(){return !!R},set off(v){off=v},get off(){return off},warmed:false}}
