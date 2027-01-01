/* CIAŁA BOSSÓW KAMPANII z Blendera (tools/assets/bossy): obraz oraz styk z ciałem Fenrira (styk). Położenia segmentów, promienie trafień, HP i stany liczy game.js.
   apepBody    55 segmentów na wspólnej krzywej: brzeg każdego jest punktem środkowym między sąsiadami, więc na zgięciach nie ma szczelin.
               Zniszczony segment znika, a sąsiednie pokazują przekrój. Co trzeci ma złotą obręcz, ostatni to ogon.
   fenrirBody  tułów wyrywający się z lodu planety, szyja z kości prowadzona do głowy, łańcuchy z ogniw od okuć do pieczęci. */
import * as T from 'three';
const NAG='attribute vec3 aA,aP,aB,aU,aW;attribute vec3 aR;varying float vHeat;\n',
 ZGIECIE=`float bt=clamp(position.z,0.,1.);vec3 bT=normalize((1.-bt)*(aP-aA)+bt*(aB-aP)),bU=mix(aU,aW,bt);bU=normalize(bU-bT*dot(bU,bT));vec3 bX=cross(bU,bT);
 float bR=mix(aR.x,aR.y,bt);vec3 objectNormal=normalize(bX*normal.x+bU*normal.y+bT*normal.z);vHeat=aR.z;\n`,
 MIEJSCE=`vec3 transformed=(1.-bt)*(1.-bt)*aA+2.*bt*(1.-bt)*aP+bt*bt*aB+(bX*position.x+bU*position.y)*bR+bT*(position.z-bt)*distance(aA,aB);if(bR<1e-3)transformed=aP;\n`;
export function wezowy(mat,zar){ // zar: barwa żaru w szwach (metal) i w przekroju
 mat.onBeforeCompile=s=>{s.uniforms.uZar={value:zar};
  s.vertexShader=NAG+s.vertexShader.replace('#include <beginnormal_vertex>',ZGIECIE).replace('#include <begin_vertex>',MIEJSCE);
  s.fragmentShader='varying float vHeat;uniform vec3 uZar;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(vMapUv.y>.78&&vMapUv.x<.11)totalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.12,.7,diffuseColor.r-diffuseColor.b)*step(diffuseColor.g,.5*diffuseColor.r)*2.2;
  totalEmissiveRadiance+=uZar*vHeat*(.12+1.5*smoothstep(.75,1.,metalnessFactor));`)};
 mat.customProgramCacheKey=()=>'boss-waz';return mat}
export function apepBody(scene,loader,n,zar){
 const G=new T.Group();G.name='ApepCialo';G.visible=false;scene.add(G);const parts=[],m=Array.from({length:n+1},()=>new T.Vector3()),up=Array.from({length:n+1},()=>new T.Vector3()),r=new Float32Array(n+1),e=new T.Vector3(),h=new T.Vector3();
 function czesc(geo,mat,ids){const g=new T.InstancedBufferGeometry();g.index=geo.index;for(const k of ['position','normal','uv'])g.setAttribute(k,geo.attributes[k]);g.instanceCount=ids.length;const a={};for(const k of ['aA','aP','aB','aU','aW','aR']){a[k]=new T.InstancedBufferAttribute(new Float32Array(ids.length*3),3);a[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,a[k])}
  const q=new T.Mesh(g,mat);q.frustumCulled=false;G.add(q);parts.push({ids,a,q})}
 const F={ready:false,G,parts,
  update(P,R,alive,heat,glowa){ // P środki segmentów, R promienie trafień, heat(i) 0..1, glowa: grupa głowy
   if(!F.ready)return;G.visible=true;F.duch?.();h.set(0,1,0).applyQuaternion(glowa.quaternion);
   for(let i=1;i<=n;i++){const a=P[i-1];if(i===1)m[1].copy(a);else if(i<n)m[i].addVectors(a,P[i]).multiplyScalar(.5);else m[n].copy(P[n-1]).addScaledVector(e.subVectors(P[n-1],P[n-2]),1.7);
    r[i]=i===1?R[1]*1.06:i<n?(R[i-1]+R[i])/2:r[n-1];
    // grzbiet: przy głowie jej własna góra, dalej na zewnątrz planety
    const k=T.MathUtils.smoothstep(i,1,13);up[i].copy(m[i]).normalize().multiplyScalar(k).addScaledVector(h,1-k);if(up[i].lengthSq()<1e-4)up[i].copy(h)}
   for(const {ids,a} of parts){for(let j=0;j<ids.length;j++){const i=ids[j],ok=alive[i],k=j*3;m[i].toArray(a.aA.array,k);P[i].toArray(a.aP.array,k);m[i+1].toArray(a.aB.array,k);up[i].toArray(a.aU.array,k);up[i+1].toArray(a.aW.array,k);const w=a.aR.array;w[k]=ok?r[i]:0;w[k+1]=ok?r[i+1]:0;w[k+2]=heat(i)}
    for(const q in a)a[q].needsUpdate=true}},
  hide(){G.visible=false}};
 loader.load('assets/forge/bossy/apep_cialo.glb',g=>{const q={};g.scene.traverse(o=>{if(o.isMesh)q[o.name]=o});const mat=wezowy(q.segment.material,zar);mat.envMapIntensity=.9;const all=Array.from({length:n-2},(_,i)=>i+1);
  czesc(q.segment.geometry,mat,all);czesc(q.pierscien.geometry,mat,all.filter(i=>i%3===0));czesc(q.ogon.geometry,mat,[n-1]);F.ready=true},undefined,e=>{F.brak=true;console.error('apep ciało',e)});
 return F}
/* krzywa szyi: ta sama co w tools/assets/bossy/fenrir.py */
export function szyja(t,a,da,b,db,out,sty){const L=.9*a.distanceTo(b),t2=t*t,t3=t2*t;out.copy(a).multiplyScalar(2*t3-3*t2+1).addScaledVector(da,(t3-2*t2+t)*L).addScaledVector(b,3*t2-2*t3).addScaledVector(db,(t3-t2)*L);
 sty.copy(a).multiplyScalar(6*t2-6*t).addScaledVector(da,(3*t2-4*t+1)*L).addScaledVector(b,6*t-6*t2).addScaledVector(db,(3*t2-2*t)*L).normalize();return out}
export function fenrirBody(scene,loader,{n0,R0,ile=4}){
 const G=new T.Group();G.name='FenrirCialo';G.visible=false;scene.add(G);
 // układ ciała: początek na powierzchni pod głową, +z od planety, +y ku górze świata
 {const z=n0.clone().normalize(),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);G.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));G.position.copy(z).multiplyScalar(R0);G.updateMatrixWorld(true)}
 const A=new T.Vector3(0,-58,62),DA=new T.Vector3(0,.25,1).normalize(),B0=new T.Vector3(0,-34,200),DB0=new T.Vector3(0,.75,.66).normalize(),NK=6,
  // miejsce i kierunek wejścia karku w głowę, w układzie modelu głowy (skala 66, głowa spoczynkowa w 0,0,210)
  w0=new T.Vector3(0,-34,-10),B=new T.Vector3(),DB=new T.Vector3(),p=new T.Vector3(),s=new T.Vector3(),u=new T.Vector3(),x=new T.Vector3(),M=new T.Matrix4(),q=new T.Quaternion(),hq=new T.Quaternion(),Y=new T.Vector3(0,1,0),v=new T.Vector3(),o=new T.Object3D();
 const bones=[],anch=[];let tul=null,tul0=null,links=null,mat=null,t=0,szarp=0;
 // macierze sześciu kości szyi z położenia i obrotu głowy (w układzie ciała)
 function rama(i,b,db,gora,out){const k=i/(NK-1);szyja(k,A,DA,b,db,p,s);u.copy(Y).lerp(gora,k);x.crossVectors(u,s);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();u.crossVectors(s,x);return out.makeBasis(x,u,s).setPosition(p)}
 const F={ready:false,G,get links(){return links},
  // glowa: model głowy z odrzutem i bezwładem; cele[i]: pieczęć łańcucha i albo null; napiecie 0..1 zapowiedź ataku
  update(dt,glowa,cele,napiecie=0,smierc=0){if(!F.ready)return;G.visible=true;F.duch?.();t+=dt;szarp+=(napiecie-szarp)*(1-Math.exp(-5*dt));
   glowa.updateWorldMatrix(true,false);glowa.matrixWorld.decompose(v,q,s);hq.copy(G.quaternion).invert().multiply(q);const gl=G.worldToLocal(v),gora=Y.clone().applyQuaternion(hq);B.copy(w0).applyQuaternion(hq).add(gl);DB.copy(DB0).applyQuaternion(hq);
   const od=1+.014*Math.sin(t*1.7)+.035*szarp;tul.scale.setScalar(od*(1-.05*smierc));tul.position.copy(tul0);tul.position.z+=9*szarp-22*smierc*smierc;
   for(let i=0;i<NK;i++){const b=bones[i];rama(i,B,DB,gora,M);M.multiply(b.odw);M.decompose(b.o.position,b.o.quaternion,s);b.o.scale.setScalar(i<2?1+.03*szarp:1)}
   G.updateMatrixWorld(true);
   // łańcuchy: ogniwa co drugie obrócone, lekki łuk nad powierzchnią, napięte przy szarpnięciu
   let n=0;for(let i=0;i<ile;i++){const c=cele[i];if(!c)continue;anch[i].getWorldPosition(p);const L=p.distanceTo(c),K=Math.max(4,Math.min(60,Math.round(L/19))),luk=(26-14*szarp)*(1+.12*Math.sin(t*1.3+i*2));u.copy(p).add(c).normalize();
    for(let k=0;k<K;k++){const f=(k+.5)/K,g=(e,out)=>out.copy(p).lerp(c,e).addScaledVector(u,4*luk*e*(1-e));g(f,o.position);g(f+.02,v);o.up.copy(u);o.lookAt(v);o.rotateZ(k%2*Math.PI/2+.35);o.scale.set(24,24,L/K*1.18);o.updateMatrix();links.setMatrixAt(n++,o.matrix)}}
   links.count=n;links.instanceMatrix.needsUpdate=true;links.visible=n>0;
   if(mat){mat.emissiveIntensity=.32*szarp+smierc*.9*Math.max(0,smierc-.55)}},
  // punkty rozprysku przy rozpadzie
  punkty(f){for(const [a,b,c] of [[0,-70,60],[-90,-90,20],[90,-90,20],[-150,-130,-20],[150,-130,-20],[0,-40,110]]){f(G.localToWorld(v.set(a,b,c)))}},
  hide(){G.visible=false;if(links)links.visible=false},
  // styk kuli z widocznym ciałem. Zwraca {p,n} w świecie (n od ciała) albo null
  styk(at,r){if(!F.ready||!G.visible||!czesci)return null;let b=r*r,jest=null;const k=v=>Math.floor(v/KR);
   for(const c of czesci){if(!c)continue;/* punkt w spoczynkowym układzie części: trójkąty stoją, kość się rusza */M.multiplyMatrices(c.kosc.matrixWorld,c.odw);sp.copy(at).applyMatrix4(W.copy(M).invert());const o=c.obr;
    if(sp.x<o.min.x-r||sp.x>o.max.x+r||sp.y<o.min.y-r||sp.y>o.max.y+r||sp.z<o.min.z-r||sp.z>o.max.z+r)continue;let t=false;
    for(let X=k(sp.x-r);X<=k(sp.x+r);X++)for(let Y=k(sp.y-r);Y<=k(sp.y+r);Y++)for(let Z=k(sp.z-r);Z<=k(sp.z+r);Z++){const l=c.kraty.get(klucz(X,Y,Z));if(l)for(const i of l){tr.a.fromArray(c.troj,i);tr.b.fromArray(c.troj,i+3);tr.c.fromArray(c.troj,i+6);tr.closestPointToPoint(sp,sq);const d=sq.distanceToSquared(sp);if(d<b){b=d;t=true;wynik.p.copy(sq);tr.getNormal(wynik.n)}}}
    if(t){jest=c;const d=Math.sqrt(b);if(d>1e-3)wynik.n.copy(sp).sub(wynik.p).divideScalar(d);wynik.p.applyMatrix4(M);wynik.n.transformDirection(M)}}
   return jest?wynik:null}};
 // kolizja z trójkątów modelu w kratach KR: tułów z lodem (ponad powierzchnią planety) i sześć części szyi, każda jedzie ze swoją kością
 const KR=24,klucz=(x,y,z)=>(x+64)*16384+(y+64)*128+z+64,tr=new T.Triangle(),sp=new T.Vector3(),sq=new T.Vector3(),W=new T.Matrix4(),wynik={p:new T.Vector3(),n:new T.Vector3()};let czesci=null;
 function kolizja(m){const a=m.geometry.attributes,ix=m.geometry.index.array,P=a.position,I=a.skinIndex,w=a.skinWeight,sk=m.skeleton,nr=sk.bones.map(k=>/^Szyja/.test(k.name)?+k.name[5]+1:0),gr=new Uint8Array(P.count),cz=[];
  for(let i=0;i<P.count;i++){let g=0,k=0;for(let j=0;j<4;j++){const q=w.getComponent(i,j);if(q>g){g=q;k=I.getComponent(i,j)}}gr[i]=nr[k]}
  const c=new T.Vector3(0,0,-R0),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],lo=new T.Vector3(),hi=new T.Vector3(),f=x=>Math.floor(x/KR);
  for(let i=0;i<ix.length;i+=3){let nad=false;for(let j=0;j<3;j++){v[j].fromBufferAttribute(P,ix[i+j]);if(v[j].distanceTo(c)>R0-6)nad=true}if(!nad)continue;
   const g=gr[ix[i]];if(!cz[g]){const kosc=g?bones[g-1].o:tul;cz[g]={kosc,odw:sk.boneInverses[sk.bones.indexOf(kosc)],t:[],kraty:new Map(),obr:new T.Box3()}}const q=cz[g],o=q.t.length;for(const e of v){q.t.push(e.x,e.y,e.z);q.obr.expandByPoint(e)}lo.copy(v[0]).min(v[1]).min(v[2]);hi.copy(v[0]).max(v[1]).max(v[2]);
   for(let X=f(lo.x);X<=f(hi.x);X++)for(let Y=f(lo.y);Y<=f(hi.y);Y++)for(let Z=f(lo.z);Z<=f(hi.z);Z++){const k=klucz(X,Y,Z);let l=q.kraty.get(k);if(!l)q.kraty.set(k,l=[]);l.push(o)}}
  for(const q of cz)if(q){q.troj=new Float32Array(q.t);q.t=null}czesci=cz}
 loader.load('assets/forge/bossy/fenrir_cialo.glb',g=>{const R=g.scene;G.add(R);R.updateMatrixWorld(true);const kosc={};let og=null,cialo=null;R.traverse(k=>{if(k.isBone)kosc[k.name]=k;if(k.isMesh){k.frustumCulled=false;if(k.name==='ogniwo')og=k;else{cialo=k;mat=k.material;/* Direct3D buduje osobny wariant programu dla całkowitych numerów kości (motion/warmup.js) */const a=k.geometry.attributes.skinIndex;if(!(a.array instanceof Float32Array)){const f=new Float32Array(a.count*4);for(let i=0;i<a.count;i++){f[i*4]=a.getX(i);f[i*4+1]=a.getY(i);f[i*4+2]=a.getZ(i);f[i*4+3]=a.getW(i)}k.geometry.setAttribute('skinIndex',new T.BufferAttribute(f,4))}}}});og.removeFromParent();
  mat.envMapIntensity=.55;mat.color.setScalar(.82);mat.emissive=new T.Color(0x2fa8e0);mat.emissiveMap=mat.map;mat.emissiveIntensity=0;
  tul=kosc.Tulow;tul0=tul.position.clone();const up0=Y.clone();
  // kości płasko pod wspólnym rodzicem: M(teraz)·M(spoczynek)⁻¹·kość(spoczynek)
  for(let i=0;i<NK;i++){const k=kosc['Szyja'+i];k.updateMatrix();bones.push({o:k})}
  for(let i=0;i<NK;i++){const b=bones[i];rama(i,B0,DB0,up0,M);b.odw=M.clone().invert().multiply(b.o.matrix)} // rodzic kości stoi w początku układu ciała
  for(let i=0;i<ile;i++)anch.push(kosc['Kotwa'+i]);
  {const t0=performance.now();kolizja(cialo);F.kolizjaMs=performance.now()-t0}
  const lm=og.material.clone();lm.vertexColors=false;lm.emissiveIntensity=0;links=new T.InstancedMesh(og.geometry,lm,ile*60);links.frustumCulled=false;links.visible=false;scene.add(links);F.ready=true},undefined,e=>{F.brak=true;console.error('fenrir ciało',e)});
 return F}
/* Przygotowanie przed walką (kampania nie ładuje free.js, więc nie ma tam motion/warmup.js): tekstury po jednej na zadanie, programy zlecone
   sterownikowi, na końcu niewidocznie mały kadr, który wysyła siatkę na kartę. Bez tego pierwsza klatka walki stała 230–320 ms. */
// dodatki: to, co pojawia się pierwszy raz tuż przed przebudzeniem (błysk, pieczęć, strzał, smuga pierścienia), tylko tekstury i programy
export function rozgrzej(r,scene,camera,bufor,F,glowa,dodatki=[]){if(F.grzane)return;if(!F.ready){if(!F.brak)setTimeout(()=>rozgrzej(r,scene,camera,bufor,F,glowa,dodatki),200);return}F.grzane=1;
 const co=[F.G,F.links,glowa,...dodatki].filter(Boolean),tex=new Set();for(const c of co)c.traverse(o=>{if(o.material)for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(o.material[k])tex.add(o.material[k])});
 const t=[...tex],krok=()=>{if(t.length){r.initTexture(t.shift());return setTimeout(krok,40)}
  const rt=r.getRenderTarget();try{r.setRenderTarget(bufor());for(const c of co)r.compile(c,camera,scene)}finally{r.setRenderTarget(rt)}let n=0;
  (function gotowe(){if(F.G.visible)return;/* walka już trwa */if(n++<60&&!r.info.programs.every(p=>p.isReady()))return setTimeout(gotowe,50);
   const gl=!glowa.visible;F.G.scale.setScalar(1e-4);F.G.visible=true;if(gl){glowa.scale.setScalar(1e-4);glowa.visible=true}
   // update() w walce od razu kończy próbny kadr; bez walki kończy go zegar
   F.duch=()=>{F.duch=null;F.G.scale.setScalar(1);if(gl)glowa.scale.setScalar(1);F.grzane=2};setTimeout(()=>{if(!F.duch)return;F.duch();F.hide();if(gl)glowa.visible=false},120)})()};setTimeout(krok,0)}
