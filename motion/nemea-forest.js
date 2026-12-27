// LAS NEMEI: strumień kafli, poziomy szczegółu, cienie, kolizje. Rozmieszczenie: forest-plan.js, materiały: forest-assets.js.
// Kafel powstaje, zanim jego rośliny mogą stać się widoczne (zasięg budowy > koniec przenikania w shaderze), a liczba kafli na klatkę wynika
// z drogi, jaka została do tej granicy, nie z zegara: na wolnym komputerze i przy skoku klatki nic nie wyskakuje.
// Pasma LOD (j. od kamery, × gfx.far): siatka 0 | 1 | 2 | impostor | gaj (skyline w habitat.js). Sąsiednie pasma zachodzą na siebie.
import * as T from 'three';
import {gfx} from './gfx.js';
import {faces} from './grid.js';
import {forestPlan,KINDS,K,TREE,FLOOR} from './forest-plan.js';
import {forestStore,forestUniforms,plantMaterial,shadowMaterial,impostorMaterial,quad,AIR} from './forest-assets.js';
const V=()=>new T.Vector3(),UPY=new T.Vector3(0,1,0),ALW=[-2,-1];
export const BAND={big:[[58,74],[128,152],[300,340],[640,700]],small:[[40,52],[92,112],[205,240]],floor:[[34,44],[116,146]],tiny:[[28,36],[78,102]]};
const SHADE=212,COLR=204;
const COKOL=[8.8,7.4,9]; // promień nasady z przyporami na wysokości bohatera (przy skali 1)
export function nemeaForest(G,b,root,ground,{frame,inv}){
 // bestia, z którą trwa walka: najbliższa do 46 j., zmiana dopiero po wygaśnięciu poprzedniej
 let foe=null;const see=new T.Vector3();
 function focus(dt){const w=globalThis.F,H=G.H,u=U.lasFoe.value,ok=(o,d)=>o.hostile&&!o.person&&o.hp>0&&o.world&&o.world.distanceTo(H.pos)<d;
  if(foe&&!ok(foe,54)&&u.w<.02)foe=null;
  if(!foe&&w?.landed){let m=46;for(const o of w.life?.zone?.people||[])if(ok(o,m)){m=o.world.distanceTo(H.pos);foe=o}if(foe)see.copy(foe.world)}
  const on=foe&&w?.landed&&ok(foe,54);if(on)see.lerp(foe.world,1-Math.exp(-14*dt));u.set(see.x,see.y,see.z,u.w+((on?1:0)-u.w)*(1-Math.exp(-dt*(on?4:3))))}
 const st=forestStore,plan=forestPlan(b,ground),U=forestUniforms(),group=new T.Group();group.name='lasNemei';root.add(group);U.lasHero.value=G.H.pos;
 const meshes=[],W=plan.W,trees=new Map(),floors=new Map(),stats={kafle:0,maxNaKlatke:0,bliskie:0,impostory:0,podszyt:0,ms:0};
 const info=KINDS.map(k=>st.info[k]),level=k=>k<K.mlode0?'big':k<K.paproc0?'small':k===K.runo0||k===K.sciolka0||k===K.grzyby0?'tiny':'floor';
 const H=KINDS.map((k,i)=>info[i].H),RAD=KINDS.map((k,i)=>i<K.mlode0?Math.max(info[i].H*.62,info[i].zasieg):i<K.kloda0?info[i].H*.75:i<=K.kloda1?info[i].L*.55:i<=K.glaz1?5:4.2);
 // nazwy zgodne z filtrami testów i dźwięku (drzewa, paprocie, krzewy, głazy, kłody, grzyby, trawa)
 const nameOf=(i,l)=>(i===0&&l===0?'treeMeshy':i===3&&l===0?'treeMeshyB':i<K.kloda0?'treeLas':i<=K.kloda1?'logLas':i<=K.glaz1?'stoneLas':i<=K.paproc1?'fernLas':i<=K.taro1?'bushLas':i===K.runo0?'grassLas':i===K.sciolka0?'litterLas':i===K.grzyby0?'shroomLas':'logRoot')+(l||i&&i!==3?'-'+KINDS[i]+'_'+l:'');
 function inst(geo,mat,name,cap,on){const o=new T.InstancedMesh(geo,mat,cap);o.name=name;o.frustumCulled=false;o.matrixAutoUpdate=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.userData.smallGrass=true;(on||group).add(o);meshes.push(o);return o}
 const mats=new Set(),LO=[],fadeV=[];
 for(let i=0;i<KINDS.length;i++){const lv=level(i),B=BAND[lv],n=info[i].trojkaty.length,typ=i<K.paproc0?'drzewo':i===K.runo0?'runo':i>=K.sciolka0&&i!==K.runo0?'drzewo':'ziele',row=[];
  for(let l=0;l<n;l++){const f=new T.Vector4();fadeV.push([f,l?B[l-1]:ALW,n===1?B[B.length-1]:B[l]]);const m=plantMaterial(U,{typ,fade:f,H:H[i]});mats.add(m);row.push(inst(st.geo[KINDS[i]+'_l'+l],m,nameOf(i,l),lv==='big'?[24,64,220][l]:lv==='small'?[48,90,220][l]:lv==='floor'?[420,1400][l]:[420,1100][l]))}
  LO.push(row)}
 for(let l=1;l<3;l++)LO[0][0].add(LO[0][l]); // treeMeshy: dzieci = dalsze poziomy szczegółu
 // sześć rodzajów w jednej siatce: jedno wywołanie rysowania zamiast sześciu, rodzaj w atrybucie impK
 const q=quad(),qi=q.clone();let IMP;{const f=new T.Vector4();fadeV.push([f,BAND.big[2],BAND.big[3]]);const m=impostorMaterial(U,{kinds:[0,1,2,3,4,5].map(i=>st.imp.obiekty[KINDS[i]]),fade:f});mats.add(m);IMP=inst(qi,m,'treeFarLas',6000)}
 const kindRoom=n=>{const a=new Float32Array(n);if(qi.attributes.impK)a.set(qi.attributes.impK.array);qi.setAttribute('impK',new T.InstancedBufferAttribute(a,1).setUsage(T.DynamicDrawUsage))};kindRoom(6000);
 const shadowM=shadowMaterial(U);mats.add(shadowM);const SH=[];for(let i=0;i<K.paproc0;i++){const o=inst(st.geo[KINDS[i]+'_l'+(info[i].trojkaty.length-1)],shadowM,'cienLas'+i,i<3?60:180);o.userData.smallGrass=false;o.layers.set(27);SH.push(o)}
 const farF=new T.Vector4();
 function scaleBands(){const k=gfx.far;for(const [f,a,c] of fadeV)f.set(a===ALW?-2:a[0]*k,a===ALW?-1:a[1]*k,c[0]*k,c[1]*k);farF.set(BAND.big[3][0]*k,BAND.big[3][1]*k,4500*k*.93,4500*k)}
 scaleBands();
 // daleki las (habitat.js 'skyline'): gaje na tym samym atlasie, zapalają się tam, gdzie gasną impostory drzew
 const grove=st.imp.obiekty.gaj0,skyMat=impostorMaterial(U,{k:6,r:grove.r*.62,h:grove.h*.62,grove:true,fade:farF});mats.add(skyMat);
 /* ——— kafle ——— */
 const m4=new T.Matrix4(),pos=V(),qa=new T.Quaternion(),eu=new T.Euler(),sc=V(),tl=V();
 const key=(f,x,y)=>(((f.ax*2+(f.sign<0?1:0))*65536+x+32768)*65536)+y+32768;
 function place(c){const a=c.a,n=a.length/W;c.m||=new Float32Array(n*16);c.top||=new Float32Array(n);let lo=1e9,hi=-1e9;
  for(let i=0;i<n;i++){const o=i*W;pos.set(a[o+1]+b.ctr.x,a[o+2]+b.ctr.y,a[o+3]+b.ctr.z).applyMatrix4(inv);
   eu.set(a[o+6],a[o+5],a[o+7],'YXZ');qa.setFromEuler(eu);sc.setScalar(a[o+4]);m4.compose(pos,qa,sc).toArray(c.m,i*16);const t=H[a[o]]*a[o+4];c.top[i]=t;if(pos.y<lo)lo=pos.y;if(pos.y+t>hi)hi=pos.y+t}
  c.n=n;c.c.copy(c.d).multiplyScalar(c.r).add(b.ctr).applyMatrix4(inv);if(n){c.c.y=(lo+hi)/2;c.h=(hi-lo)/2}c.R=Math.hypot(c.half,c.h||0)}
 // rośliny kafla ułożone rodzajami (off[k] = pierwsza roślina rodzaju k): daleki kafel przepisuje się całymi zakresami
 function byKind(src){const n=src.length/W,off=new Int32Array(KINDS.length+1),a=new Float64Array(n*W);for(let i=0;i<n;i++)off[src[i*W]+1]++;for(let k=0;k<KINDS.length;k++)off[k+1]+=off[k];const at=off.slice();
  for(let i=0;i<n;i++){const o=at[src[i*W]]++*W;for(let j=0;j<W;j++)a[o+j]=src[i*W+j]}a.off=off;return a}
 function build(map,size,f,x,y){const N=b.R/size,k=key(f,x,y),fc=plan.faces[f.ax*2+(f.sign<0?1:0)],d=plan.dir(fc,(x+.5)/N,(y+.5)/N),a=byKind(size===TREE?plan.trees(fc,x,y):plan.floor(fc,x,y)),c={a,off:a.off,d,r:ground(b,d),c:V(),half:size*.75+(size===TREE?32:4),key:k,h:0,rev};place(c);map.set(k,c);stats.kafle++;return c}
 let rev='',lists=true,pits=[];const want=[],stale=[];
 // Nowy krater zmienia grunt tylko w swoim zasięgu (terra.js offset: 1,3 promienia), a las czyta go najdalej ok. 32 j. od rośliny (kłoda, odsunięcie
 // od olbrzyma, spadek). Kafle poza tym zasięgiem zostają; dotknięte powstają od nowa, od najbliższego, w kilku klatkach (do 3 ms na klatkę).
 const touched=(c,size,q)=>c.d.distanceTo(q.n)*b.R<q.r*1.35+size*.75+34;
 function setRev(r){if(r===rev)return;const now=b.pits||[],diff=now.filter(q=>!pits.includes(q)).concat(pits.filter(q=>!now.includes(q))),old=rev;pits=now.slice();rev=r;
  for(const [map,size] of [[trees,TREE],[floors,FLOOR]])for(const c of map.values())if(c.rev===old&&!diff.some(q=>touched(c,size,q)))c.rev=r}
 // zbiór kafli wokół n: brakujące w kolejności odległości; `must` = od razu, reszta po trochu (tyle, żeby zdążyć przed granicą widoczności)
 function stream(map,size,n,reach,need,all){want.length=stale.length=0;const N=b.R/size,lim=reach+size*.8;
  for(const f of faces(n,lim,b.R,N))for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){const fc=plan.faces[f.ax*2+(f.sign<0?1:0)];plan.dir(fc,(x+.5)/N,(y+.5)/N,tl);const D=tl.distanceTo(n)*b.R;if(D>lim)continue;
    if(Math.abs(x+.5)>N+1||Math.abs(y+.5)>N+1)continue;const c=map.get(key(f,x,y));if(c&&c.rev===rev){c.seen=tick;continue}if(c){c.seen=tick;stale.push([D,f,x,y])}else want.push([D,f,x,y])}
  want.sort((p,q)=>p[0]-q[0]);let made=0;const slack=Math.max(1,reach-need);
  // pas zapasu ma `slack` jednostek; przy prędkości v na klatkę wystarczy v/slack brakujących kafli
  const quota=all?Infinity:Math.max(1,Math.ceil(want.length*Math.min(1,step*2.2/slack)));
  for(const [D,f,x,y] of want){if(D-size*.71>need&&made>=quota){busy=true;break}build(map,size,f,x,y);made++;if(all||D-size*.71<=need)lists=true}
  if(stale.length){stale.sort((p,q)=>p[0]-q[0]);const t1=performance.now();for(const [,f,x,y] of stale){if(!all&&performance.now()-t1>3){busy=true;break}build(map,size,f,x,y);made++;lists=true}}
  // kafel z pasa zapasu jest dalej niż zasięg list (need ma nad nim ≥ 23 j., a listy odświeżają się co 8 j.), więc sam nie wymusza przeliczenia
  if(map.size>1.6*(3.1416*(lim/size)**2)+20)for(const [k,c] of map)if(c.seen!==tick&&c.d.distanceTo(n)*b.R>lim+size*2)map.delete(k)
  return made}
 let tick=0,step=0,busy=false,wasAlt=0,wasRev='',wasVer=-1,ver=-1,first=true,origin=V(),shadowAt=V().setScalar(1e9);const was=V();
 // zasięg poziomy: przecięcie kuli widoczności (wokół kamery) z gruntem, więc przy zniżaniu las narasta od miejsca pod bohaterem
 const cap=(r,alt)=>{const h=Math.max(0,alt-40);return h>=r?-1:Math.sqrt(r*r-h*h)},needT=()=>BAND.big[3][1]*gfx.far+39,needF=()=>BAND.floor[1][1]*gfx.far+33;
 function update(dt,t,day,n,alt,grow,r){
  const t0=performance.now();setRev(r);if(ver!==gfx.ver){ver=gfx.ver;scaleBands();lists=true}
  focus(dt);U.lasT.value=t%4096;{const w=G.F?.weather?.on(b)??globalThis.F?.weather?.on(b);U.lasW.value=w?1+.95*(w.wind-.7):1}U.lasNight.value=1-day;U.lasGrow.value=grow;U.lasSun.value.copy(b.sun);U.lasSunL.value.copy(b.sun).transformDirection(inv);U.lasUp.value.copy(UPY).transformDirection(frame);
  // ten sam kolor powietrza co w daylight.js (horyzont planety, zmierzch, noc)
  {const e=n.dot(b.sun),dd=T.MathUtils.smoothstep(e,-.17,.23),du=1-T.MathUtils.smoothstep(Math.abs(e),.02,.37);AIR.lasAir.value.setHex(b.horizon).multiplyScalar(.68).lerp(dusk.setHex(0xff9061),du*.68).lerp(dusk.setHex(0x162544),1-dd)}
  // przegląd kafli co 3 j. drogi (granica budowy ma ten zapas), a dopóki coś zostało do zbudowania – w każdej klatce
  tick++;step=was.lengthSq()?was.distanceTo(n)*b.R:0;const jump=first||step>90,ile=stats.kafle;
  if(jump||busy||step>3||Math.abs(alt-wasAlt)>3||wasRev!==rev||wasVer!==ver){was.copy(n);wasAlt=alt;wasRev=rev;wasVer=ver;busy=false;
  first=false;const T1=cap(needT(),alt),F1=cap(needF(),alt);
  if(cap(needT()+60,alt-60)>0)stream(trees,TREE,n,cap(needT()+60,alt-60),T1,jump);if(cap(needF()+26,alt-40)>0)stream(floors,FLOOR,n,cap(needF()+26,alt-40),F1,jump)}
  stats.maxNaKlatke=Math.max(stats.maxNaKlatke,jump?0:stats.kafle-ile);stats.ms+=(performance.now()-t0-stats.ms)*.05;
  for(const m of mats)if(m!==shadowM)m.color.copy(light);
  if(drawn<tick-1){draw();drawn=tick-1}} // gra liczona bez rysowania (przyspieszanie, testy): listy i tak są aktualne
 const light=new T.Color(1,1,1),dusk=new T.Color();
 /* ——— listy rysowania: przed renderem, z bieżącej kamery ——— */
 const fr=new T.Frustum(),pm=new T.Matrix4(),cam=V(),pl=Array.from({length:6},()=>new Float64Array(4)),lastCam=V().setScalar(1e9),lastDir=V(),dirNow=V();let lastFov=0;
 const cnt=new Int32Array(KINDS.length*3),shC=new Int32Array(K.paproc0);
 function room(o,n){if(n<=o.instanceMatrix.count)return;o.dispatchEvent({type:'dispose'});const a=new Float32Array(Math.ceil(n*1.5)*16);a.set(o.instanceMatrix.array);o.instanceMatrix=new T.InstancedBufferAttribute(a,16);o.instanceMatrix.setUsage(T.DynamicDrawUsage)}
 function push(o,n,m,i){if(n>=o.instanceMatrix.count)room(o,n+1);const a=o.instanceMatrix.array,p=n*16,s=i*16;for(let k=0;k<16;k++)a[p+k]=m[s+k]}
 function block(o,n,m,i,e){const s=n+e-i;if(s>o.instanceMatrix.count)room(o,s);o.instanceMatrix.array.set(m.subarray(i*16,e*16),n*16);return s}
 function inside(x,y,z,r){for(let i=0;i<5;i++){const p=pl[i];if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false}return true}
 let drawn=0;
 function draw(){drawn=tick;
  const c=G.camera;if(!c.parent)c.updateMatrixWorld();cam.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv);U.lasCam.value.copy(cam);c.getWorldDirection(dirNow).transformDirection(inv);
  // listy mają zapas (kula + 12 j. i ok. 6° obrotu; pasma + 10 j.), więc nie trzeba ich liczyć w każdej klatce
  if(!lists&&cam.distanceToSquared(lastCam)<64&&dirNow.dot(lastDir)>.9975&&Math.abs(c.fov-lastFov)<1.5)return;lists=false;lastCam.copy(cam);lastDir.copy(dirNow);lastFov=c.fov;
  pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(frame);fr.setFromProjectionMatrix(pm);[0,1,2,3,5].forEach((k,i)=>{const p=fr.planes[k];pl[i][0]=p.normal.x;pl[i][1]=p.normal.y;pl[i][2]=p.normal.z;pl[i][3]=p.constant+12});
  const far=gfx.far,B2=BAND.big[2],bz=[BAND.big,BAND.small,BAND.floor,BAND.tiny];cnt.fill(0);let far6=0;const imp=(m,i,e,k)=>{const s=block(IMP,far6,m,i,e);if(IMP.instanceMatrix.count>qi.attributes.impK.count)kindRoom(IMP.instanceMatrix.count);qi.attributes.impK.array.fill(k,far6,s);far6=s};const pad=10,smallEnd=BAND.small[2][1]*far+pad;
  for(const c of trees.values()){if(!c.n)continue;const x=c.c.x-cam.x,z=c.c.z-cam.z,D=Math.sqrt(x*x+z*z);if(D-c.half>BAND.big[3][1]*far+pad)continue;
   if(!inside(c.c.x,c.c.y,c.c.z,c.R+34+D*.105))continue;const a=c.a,m=c.m,allFar=D-c.half>B2[1]*far+pad;
   if(allFar){for(let k=0;k<6;k++){const i=c.off[k],e=c.off[k+1];if(e>i)imp(m,i,e,k)}continue}
   const end=D-c.half>smallEnd?c.off[6]:c.n;
   for(let i=0;i<end;i++){const k=a[i*W],o=i*16+12,px=m[o],py=m[o+1],pz=m[o+2];
    const tp=c.top[i],yy=Math.min(Math.max(cam.y-py,0),tp*.8),dx=px-cam.x,dy=py+yy-cam.y,dz=pz-cam.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz),band=k<6?BAND.big:BAND.small;
    if(!inside(px,py+tp*.5,pz,RAD[k]*(tp/H[k])+d*.105))continue;const L=LO[k];
    for(let l=0;l<L.length;l++){if(d<band[l][1]*far+pad&&(l===0||d>band[l-1][0]*far-pad))push(L[l],cnt[k*3+l]++,m,i)}
    if(k<6&&d>B2[0]*far-pad&&d<BAND.big[3][1]*far+pad)imp(m,i,i+1,k)}}
  const veg=gfx.veg;
  for(const c of floors.values()){if(!c.n)continue;const x=c.c.x-cam.x,y=c.c.y-cam.y,z=c.c.z-cam.z,D=Math.sqrt(x*x+y*y+z*z);if(D-c.R>BAND.floor[1][1]*far+pad||!inside(c.c.x,c.c.y,c.c.z,c.R+4+D*.105))continue;const a=c.a,m=c.m;
   for(let i=0;i<c.n;i++){const k=a[i*W],o=i*16+12,dx=m[o]-cam.x,dy=m[o+1]-cam.y,dz=m[o+2]-cam.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz),band=k>=K.runo0&&k<K.korzen0?BAND.tiny:BAND.floor;
    if(d>band[1][1]*far+pad||veg<1&&a[i*W+5]*17.13%1>=veg)continue;const L=LO[k];
    if(L.length===1){push(L[0],cnt[k*3]++,m,i);continue}
    if(d<band[0][1]*far+pad)push(L[0],cnt[k*3]++,m,i);if(d>band[0][0]*far-pad)push(L[1],cnt[k*3+1]++,m,i)}}
  stats.bliskie=stats.impostory=stats.podszyt=0;
  const set=(o,n)=>{o.count=n;o.visible=n>0;if(n){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,n*16);o.instanceMatrix.needsUpdate=true}};
  for(let k=0;k<KINDS.length;k++)for(let l=0;l<LO[k].length;l++){const n=cnt[k*3+l];set(LO[k][l],n);if(k<K.paproc0)stats.bliskie+=n;else stats.podszyt+=n}
  LO[0][0].visible=true;set(IMP,far6);stats.impostory=far6;if(far6){const a=qi.attributes.impK;a.clearUpdateRanges();a.addUpdateRange(0,far6);a.needsUpdate=true}}
 function shade(){const h=origin.copy(G.H.pos).applyMatrix4(inv);if(!shadeDirty&&h.distanceToSquared(shadowAt)<64)return;shadeDirty=false;shadowAt.copy(h);shC.fill(0);
  for(const c of trees.values()){if(!c.n||Math.hypot(c.c.x-h.x,c.c.z-h.z)-c.half>SHADE)continue;const a=c.a,m=c.m;for(let i=0;i<c.n;i++){const k=a[i*W],o=i*16+12;if(k<K.paproc0&&Math.hypot(m[o]-h.x,m[o+2]-h.z)<SHADE+(k<3?20:0))push(SH[k],shC[k]++,m,i)}}
  for(let k=0;k<K.paproc0;k++){const o=SH[k];o.count=shC[k];o.visible=o.count>0;if(o.count){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16);o.instanceMatrix.needsUpdate=true}}}
 let shadeDirty=true;const mw=group.updateMatrixWorld;group.updateMatrixWorld=function(f){if(root.visible){if(lists)shadeDirty=true;draw();shade()}mw.call(this,f)};
 /* ——— kolizje (b.col: x,y,z,r,h w świecie): pień < 6, przypory i kłoda osobnymi kołami, głaz ——— */
 function cols(out,at,r){setRev(r);const n=pos.copy(at).applyMatrix4(frame).sub(b.ctr).normalize().clone();for(const q of faces(n,COLR+TREE,b.R,b.R/TREE))for(let x=q.x0;x<=q.x1;x++)for(let y=q.y0;y<=q.y1;y++){const N=b.R/TREE,fc=plan.faces[q.ax*2+(q.sign<0?1:0)];if(plan.dir(fc,(x+.5)/N,(y+.5)/N,tl).distanceTo(n)*b.R>COLR+TREE*.8)continue;
   let c=trees.get(key(q,x,y));if(c?.rev!==rev){c=build(trees,TREE,q,x,y);lists=true}c.seen=tick;const a=c.a,m=c.m,w=V();
   for(let i=0;i<c.n;i++){const k=a[i*W],s=a[i*W+4],o=i*16;if(Math.hypot(m[o+12]-at.x,m[o+14]-at.z)>COLR)continue;const I=info[k],add=(lx,ly,lz,r,h)=>{w.set(lx,ly,lz).applyMatrix4(m4.fromArray(m,o)).applyMatrix4(frame);out.push(w.x,w.y,w.z,r,h)};
    if(k<3){// najgrubszy olbrzym jest ścianą (r ≥ 6): zatrzymuje falę miecza i kamerę; pozostałe pnie jak dotąd r < 6.
     // Przypory: jeden niski, okrągły cokół w dwóch stopniach. Osobne koło na każdą przyporę tworzyło kieszenie, w których biegnący prosto bohater stawał na dobre.
     const R0=k===2?Math.max(6.05,I.r*s*1.12):Math.min(5.9,I.r*s),R1=COKOL[k]*s;add(0,0,0,R0,I.H*s*.9);add(0,0,0,R1,5*s);add(0,0,0,(R0+R1)/2,8.5*s)}
    else if(k<K.kloda0)add(0,0,0,Math.max(.6,I.r*s),I.H*s*.8);
    else if(k<=K.kloda1){const e=Math.ceil(I.L/(I.r*.75));for(let j=0;j<=e;j++){const u=j/e-.5;add(u*I.L*.96,0,1.1*Math.sin((u+.5)*2.6+(k===K.kloda0?2:9)),I.r*s*(1.05-.3*(u+.5)),I.r*1.55*s)}}
    else add(0,0,0,I.H*s*.5,I.H*s*.62)}}}
 // kotwica układu strefy zmieniła się: te same rośliny, nowe macierze
 function reframe(){for(const c of trees.values())place(c);for(const c of floors.values())place(c);lists=shadeDirty=true;shadowAt.setScalar(1e9)}
 // lista egzemplarzy do testów: [rodzaj, x,y,z względem środka planety, skala, odległość od bohatera]
 function items(R,all=true){const out=[],h=V().copy(G.H.pos).sub(b.ctr);for(const map of all?[trees,floors]:[trees])for(const c of map.values()){const a=c.a;for(let i=0;i<c.n;i++){const o=i*W,d=Math.hypot(a[o+1]-h.x,a[o+2]-h.y,a[o+3]-h.z);if(d<R)out.push([KINDS[a[o]],a[o+1],a[o+2],a[o+3],a[o+4],d,a[o+5]])}}return out}
 // waga w shaderze (0 = niewidoczna) dla odległości d od kamery
 const sm=T.MathUtils.smoothstep,weight=(k,d)=>{const i=K[k],B=BAND[level(i)],e=B[B.length-1];return 1-sm(d,e[0]*gfx.far,e[1]*gfx.far)};
 // rośliny do szelestu i strzępów po cięciu: runo i paprocie w promieniu r od punktu p (układ strefy)
 function near(p,r){let n=0;for(const c of floors.values()){if(Math.hypot(c.c.x-p.x,c.c.z-p.z)>c.R+r)continue;for(let i=0;i<c.n;i++){const k=c.a[i*W],o=i*16+12;if(k!==K.sciolka0&&k!==K.korzen0&&Math.hypot(c.m[o]-p.x,c.m[o+2]-p.z)<r)n++}}return n}
 return {plan,geo:st.geo,update,cols,get grass(){return LO[K.runo0]},reframe,items,weight,near,stats,light,skyMat,skyGeo:q,uniforms:U,group,BAND,SH,LO,IMP,trees,floors,rebuildLists(){lists=true},dispose(){for(const o of meshes)o.dispose();for(const g of Object.values(st.geo))g.dispose();for(const k of ['map','nm','dal','dalN'])st[k].dispose();q.dispose();qi.dispose();group.removeFromParent();setTimeout(()=>{for(const m of mats)m.dispose()},0)}}
}
