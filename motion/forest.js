// SILNIK LASU: strumień kafli, poziomy szczegółu, cienie, kolizje dla opisu biomu `bio` (motion/biome-*.js). Rozmieszczenie: forest-plan.js, materiały: forest-assets.js.
// Kafel powstaje, zanim jego rośliny mogą stać się widoczne (zasięg budowy > koniec przenikania w shaderze), a liczba kafli na klatkę wynika
// z drogi, jaka została do tej granicy, nie z zegara: na wolnym komputerze i przy skoku klatki nic nie wyskakuje.
// Pasma LOD (j. od kamery, × gfx.far): siatka 0 | 1 | 2 | impostor | gaj (skyline w habitat.js). Sąsiednie pasma zachodzą na siebie.
import * as T from 'three';
import {gfx} from './gfx.js';
import {faces} from './grid.js';
import {forestPlan,TREE,FLOOR} from './forest-plan.js';
import {forestStores,forestUniforms,plantMaterial,fellMaterial,shadowMaterial,impostorMaterial,quad,AIR} from './forest-assets.js';
const V=()=>new T.Vector3(),UPY=new T.Vector3(0,1,0),ALW=[-2,-1];
export const BAND={big:[[58,74],[128,152],[300,340],[640,700]],small:[[40,52],[92,112],[205,240]],floor:[[34,44],[116,146]],tiny:[[28,36],[78,102]]};
const SHADE=212,COLR=204;
// GONE: planeta (nazwa) -> zbiór numerów egzemplarzy zwalonych przez gracza; żyje dłużej niż strefa, więc drzewo nie wraca po odlocie. Nie trafia do zapisu gry.
export const GONE=new Map();
export function forest(G,b,root,ground,{frame,inv,bio,lm}){
 const SKALA=bio.skaly||/^gla/,KINDS=bio.kinds,K=bio.K,OP=bio.opis,YOUNG=bio.mlode,LOG=bio.klody,STONE=bio.glazy,RUNO=bio.runo,GRASS=bio.trawa;
 // bestia, z którą trwa walka: najbliższa do 46 j., zmiana dopiero po wygaśnięciu poprzedniej
 let foe=null;const see=new T.Vector3();
 function focus(dt){const w=globalThis.F,H=G.H,u=U.lasFoe.value,ok=(o,d)=>o.hostile&&!o.person&&o.hp>0&&o.world&&o.world.distanceTo(H.pos)<d;
  if(foe&&!ok(foe,54)&&u.w<.02)foe=null;
  if(!foe&&w?.landed){let m=46;for(const o of w.life?.zone?.people||[])if(ok(o,m)){m=o.world.distanceTo(H.pos);foe=o}if(foe)see.copy(foe.world)}
  const on=foe&&w?.landed&&ok(foe,54);if(on)see.lerp(foe.world,1-Math.exp(-14*dt));u.set(see.x,see.y,see.z,u.w+((on?1:0)-u.w)*(1-Math.exp(-dt*(on?4:3))))}
 const st=forestStores[bio.id],plan=forestPlan(b,ground,bio,lm),sunV=()=>b.sun||G.sunDir,U=forestUniforms(st),group=new T.Group();group.name=bio.grupa;group.userData.las=true;root.add(group);U.lasHero.value=G.H.pos;
 const meshes=[],W=plan.W,trees=new Map(),floors=new Map(),stats={kafle:0,maxNaKlatke:0,bliskie:0,impostory:0,podszyt:0,ms:0};
 const info=KINDS.map(k=>st.info[k]),level=k=>OP[k].lv;
 const H=KINDS.map((k,i)=>info[i].H),RAD=KINDS.map((k,i)=>i<YOUNG?Math.max(info[i].H*.62,info[i].zasieg):i<LOG?info[i].H*.75:i<STONE?info[i].L*.55:bio.zasieg(i,info[i]));
 // nazwy zgodne z filtrami testów i dźwięku (drzewa, paprocie, krzewy, głazy, kłody, grzyby, trawa)
 const nameOf=(i,l)=>(OP[i].nazwa==='treeMeshy'||OP[i].nazwa==='treeMeshyB')?(l?'treeLas-'+KINDS[i]+'_'+l:OP[i].nazwa):OP[i].nazwa+'-'+KINDS[i]+'_'+l;
 function inst(geo,mat,name,cap,on){const o=new T.InstancedMesh(geo,mat,cap);o.name=name;o.frustumCulled=false;o.matrixAutoUpdate=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.userData.smallGrass=true;(on||group).add(o);meshes.push(o);return o}
 const mats=new Set(),LO=[],fadeV=[];
 for(let i=0;i<KINDS.length;i++){const lv=level(i),B=BAND[lv],n=info[i].trojkaty.length,typ=OP[i].typ,row=[];
  for(let l=0;l<n;l++){const f=new T.Vector4();fadeV.push([f,l?B[l-1]:ALW,n===1?B[B.length-1]:B[l]]);const m=plantMaterial(U,{typ,fade:f,H:H[i],st,poswiata:bio.poswiata,polysk:bio.polysk,nocny:!!bio.nocny,dziura:OP[i].typ==='drzewo'?bio.dziura:undefined,mech:OP[i].mech===false?null:OP[i].mech===true||!OP[i].mech?bio.mech:OP[i].mech});mats.add(m);row.push(inst(st.geo[KINDS[i]+'_l'+l],m,nameOf(i,l),bio.cap[lv][l]))}
  LO.push(row)}
 for(let l=1;l<3;l++)LO[0][0].add(LO[0][l]); // treeMeshy: dzieci = dalsze poziomy szczegółu
 // wszystkie rodzaje drzew w jednej siatce: jedno wywołanie rysowania zamiast sześciu lub ośmiu, rodzaj w atrybucie impK
 const q=quad(),qi=q.clone();let IMP;{const f=new T.Vector4();fadeV.push([f,BAND.big[2],BAND.big[3]]);const m=impostorMaterial(U,{st,kinds:KINDS.slice(0,YOUNG).map(k=>st.imp.obiekty[k]),fade:f});mats.add(m);IMP=inst(qi,m,'treeFarLas',6000)}
 const kindRoom=n=>{const a=new Float32Array(n);if(qi.attributes.impK)a.set(qi.attributes.impK.array);qi.setAttribute('impK',new T.InstancedBufferAttribute(a,1).setUsage(T.DynamicDrawUsage))};kindRoom(6000);
 const shadowM=shadowMaterial(U,st);mats.add(shadowM);const SH=[];for(let i=0;i<RUNO;i++){const o=inst(st.geo[KINDS[i]+'_l'+(info[i].trojkaty.length-1)],shadowM,'cienLas'+i,bio.cien(i));o.userData.smallGrass=false;o.layers.set(27);SH.push(o)}
 const farF=new T.Vector4();
 function scaleBands(){const k=gfx.far;for(const [f,a,c] of fadeV)f.set(a===ALW?-2:a[0]*k,a===ALW?-1:a[1]*k,c[0]*k,c[1]*k);farF.set(BAND.big[3][0]*k,BAND.big[3][1]*k,4500*k*.93,4500*k)}
 scaleBands();
 // daleki las (habitat.js 'skyline'): gaje na tym samym atlasie, zapalają się tam, gdzie gasną impostory drzew
 const grove=st.imp.obiekty.gaj0,skyMat=impostorMaterial(U,{st,k:bio.gaj.k,r:grove.r*bio.gaj.skala,h:grove.h*bio.gaj.skala,grove:true,fade:farF});mats.add(skyMat);
 /* ——— kafle ——— */
 const m4=new T.Matrix4(),pos=V(),qa=new T.Quaternion(),eu=new T.Euler(),sc=V(),tl=V();
 const key=(f,x,y)=>(((f.ax*2+(f.sign<0?1:0))*65536+x+32768)*65536)+y+32768;
 function place(c){const a=c.a,n=a.length/W;c.m||=new Float32Array(n*16);c.top||=new Float32Array(n);let lo=1e9,hi=-1e9;
  for(let i=0;i<n;i++){const o=i*W;pos.set(a[o+1]+b.ctr.x,a[o+2]+b.ctr.y,a[o+3]+b.ctr.z).applyMatrix4(inv);
   eu.set(a[o+6],a[o+5],a[o+7],'YXZ');qa.setFromEuler(eu);sc.setScalar(a[o+4]);m4.compose(pos,qa,sc).toArray(c.m,i*16);const t=H[a[o]]*a[o+4];c.top[i]=t;if(pos.y<lo)lo=pos.y;if(pos.y+t>hi)hi=pos.y+t}
  c.n=n;c.c.copy(c.d).multiplyScalar(c.r).add(b.ctr).applyMatrix4(inv);if(n){c.c.y=(lo+hi)/2;c.h=(hi-lo)/2}c.R=Math.hypot(c.half,c.h||0)}
 // rośliny kafla ułożone rodzajami (off[k] = pierwsza roślina rodzaju k): daleki kafel przepisuje się całymi zakresami
 function byKind(src){const n=src.length/W,off=new Int32Array(KINDS.length+1),a=new Float64Array(n*W);for(let i=0;i<n;i++)off[src[i*W]+1]++;for(let k=0;k<KINDS.length;k++)off[k+1]+=off[k];const at=off.slice();
  const ids=src.ids?new Array(n):null;for(let i=0;i<n;i++){const o=at[src[i*W]]++*W;if(ids)ids[o/W]=src.ids[i];for(let j=0;j<W;j++)a[o+j]=src[i*W+j]}a.off=off;a.ids=ids;return a}
 // bez zwalonych: `nie` = zbiór numerów
 function without(src,nie){if(!nie?.size||!src.ids.some(x=>nie.has(x)))return src;const out=[];out.ids=[];for(let i=0;i<src.ids.length;i++)if(!nie.has(src.ids[i])){for(let j=0;j<W;j++)out.push(src[i*W+j]);out.ids.push(src.ids[i])}return out}
 function build(map,size,f,x,y){const N=b.R/size,k=key(f,x,y),fc=plan.faces[f.ax*2+(f.sign<0?1:0)],d=plan.dir(fc,(x+.5)/N,(y+.5)/N),a=byKind(size===TREE?without(plan.trees(fc,x,y),GONE.get(b.n)):plan.floor(fc,x,y)),c={a,off:a.off,d,r:ground(b,d),c:V(),half:size*.75+(size===TREE?32:4),key:k,h:0,rev};place(c);map.set(k,c);stats.kafle++;return c}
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
 const cap=(r,alt)=>{const h=Math.max(0,alt-40);return h>=r?-1:Math.sqrt(r*r-h*h)},needT=()=>BAND.big[3][1]*gfx.far+39,needF=()=>BAND.floor[1][1]*Math.max(1,gfx.far)+33;
 // gęstwina dla zwierząt (gaszcz) nie może zależeć od ustawień grafiki: kafle runa sięgają co najmniej tyle co w Wysokiej, a rośliny liczą się tylko
 // w stałym promieniu od bohatera, w którym kafle stoją w każdym presecie (zapas 8 j. na drogę między przeglądami; drzewa: najmniejszy zasięg 0,5)
 const okoP=V(),okoR=[0,0],RF=BAND.floor[1][1]+25,RT=BAND.big[3][1]*.5+31;
 function update(dt,t,day,n,alt,grow,r){
  const t0=performance.now();setRev(r);if(ver!==gfx.ver){ver=gfx.ver;scaleBands();lists=true}
  focus(dt);U.lasT.value=t%4096;{const w=G.F?.weather?.on(b)??globalThis.F?.weather?.on(b);U.lasW.value=w?1+.95*(w.wind-.7):1}U.lasNight.value=1-day;U.lasGrow.value=grow;U.lasSun.value.copy(sunV());U.lasPn.value.set(0,1,0).addScaledVector(n,-n.y).normalize();U.lasSunL.value.copy(sunV()).transformDirection(inv);U.lasUp.value.copy(UPY).transformDirection(frame);
  // ten sam kolor powietrza co w daylight.js (horyzont planety, zmierzch, noc)
  {const e=n.dot(sunV()),dd=T.MathUtils.smoothstep(e,-.17,.23),du=1-T.MathUtils.smoothstep(Math.abs(e),.02,.37);AIR.lasAir.value.setHex(b.horizon??bio.horyzont).multiplyScalar(.68).lerp(dusk.setHex(0xff9061),du*.68).lerp(dusk.setHex(0x162544),1-dd)}
  // przegląd kafli co 3 j. drogi (granica budowy ma ten zapas), a dopóki coś zostało do zbudowania – w każdej klatce
  okoP.copy(n).multiplyScalar(b.R).add(b.ctr).applyMatrix4(inv);okoR[0]=cap(RF,alt+3);okoR[1]=cap(RT,alt+3);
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
 const TINY=KINDS.map((k,i)=>bio.pasmoRuna(i));const cnt=new Int32Array(KINDS.length*3),shC=new Int32Array(RUNO);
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
   if(allFar){for(let k=0;k<YOUNG;k++){const i=c.off[k],e=c.off[k+1];if(e>i)imp(m,i,e,k)}continue}
   const end=D-c.half>smallEnd?c.off[YOUNG]:c.n;
   for(let i=0;i<end;i++){const k=a[i*W],o=i*16+12,px=m[o],py=m[o+1],pz=m[o+2];
    const tp=c.top[i],yy=Math.min(Math.max(cam.y-py,0),tp*.8),dx=px-cam.x,dy=py+yy-cam.y,dz=pz-cam.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz),band=k<YOUNG?BAND.big:BAND.small;
    if(!inside(px,py+tp*.5,pz,RAD[k]*(tp/H[k])+d*.105))continue;const L=LO[k];
    for(let l=0;l<L.length;l++){if(d<band[l][1]*far+pad&&(l===0||d>band[l-1][0]*far-pad))push(L[l],cnt[k*3+l]++,m,i)}
    if(k<YOUNG&&d>B2[0]*far-pad&&d<BAND.big[3][1]*far+pad)imp(m,i,i+1,k)}}
  const veg=gfx.veg;
  for(const c of floors.values()){if(!c.n)continue;const x=c.c.x-cam.x,y=c.c.y-cam.y,z=c.c.z-cam.z,D=Math.sqrt(x*x+y*y+z*z);if(D-c.R>BAND.floor[1][1]*far+pad||!inside(c.c.x,c.c.y,c.c.z,c.R+4+D*.105))continue;const a=c.a,m=c.m;
   for(let i=0;i<c.n;i++){const k=a[i*W],o=i*16+12,dx=m[o]-cam.x,dy=m[o+1]-cam.y,dz=m[o+2]-cam.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz),band=TINY[k]?BAND.tiny:BAND.floor;
    if(d>band[1][1]*far+pad||veg<1&&a[i*W+5]*17.13%1>=veg)continue;const L=LO[k];
    if(L.length===1){push(L[0],cnt[k*3]++,m,i);continue}
    if(d<band[0][1]*far+pad)push(L[0],cnt[k*3]++,m,i);if(d>band[0][0]*far-pad)push(L[1],cnt[k*3+1]++,m,i)}}
  stats.bliskie=stats.impostory=stats.podszyt=0;
  const set=(o,n)=>{o.count=n;o.visible=n>0;if(n){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,n*16);o.instanceMatrix.needsUpdate=true}};
  for(let k=0;k<KINDS.length;k++)for(let l=0;l<LO[k].length;l++){const n=cnt[k*3+l];set(LO[k][l],n);if(k<RUNO)stats.bliskie+=n;else stats.podszyt+=n}
  LO[0][0].visible=true;set(IMP,far6);stats.impostory=far6;if(far6){const a=qi.attributes.impK;a.clearUpdateRanges();a.addUpdateRange(0,far6);a.needsUpdate=true}}
 function shade(){const h=origin.copy(G.H.pos).applyMatrix4(inv);if(!shadeDirty&&h.distanceToSquared(shadowAt)<64)return;shadeDirty=false;shadowAt.copy(h);shC.fill(0);
  for(const c of trees.values()){if(!c.n||Math.hypot(c.c.x-h.x,c.c.z-h.z)-c.half>SHADE)continue;const a=c.a,m=c.m;for(let i=0;i<c.n;i++){const k=a[i*W],o=i*16+12;if(k<RUNO&&Math.hypot(m[o]-h.x,m[o+2]-h.z)<SHADE+(k<3?20:0))push(SH[k],shC[k]++,m,i)}}
  for(let k=0;k<RUNO;k++){const o=SH[k];o.count=shC[k];o.visible=o.count>0;if(o.count){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16);o.instanceMatrix.needsUpdate=true}}}
 let shadeDirty=true;const mw=group.updateMatrixWorld;group.updateMatrixWorld=function(f){if(root.visible){if(lists)shadeDirty=true;draw();shade()}mw.call(this,f)};
 /* ——— kolizje (b.col: x,y,z,r,h w świecie): pień < 6, przypory i kłoda osobnymi kołami, głaz ——— */
 function cols(out,at,r){setRev(r);const n=pos.copy(at).applyMatrix4(frame).sub(b.ctr).normalize().clone();for(const q of faces(n,COLR+TREE,b.R,b.R/TREE))for(let x=q.x0;x<=q.x1;x++)for(let y=q.y0;y<=q.y1;y++){const N=b.R/TREE,fc=plan.faces[q.ax*2+(q.sign<0?1:0)];if(plan.dir(fc,(x+.5)/N,(y+.5)/N,tl).distanceTo(n)*b.R>COLR+TREE*.8)continue;
   let c=trees.get(key(q,x,y));if(c?.rev!==rev){c=build(trees,TREE,q,x,y);lists=true}c.seen=tick;const m=c.m;
   for(let i=0;i<c.n;i++){const o=i*16;if(Math.hypot(m[o+12]-at.x,m[o+14]-at.z)<=COLR)kola(c,i,out)}}}
 const w=V();
 function kola(c,i,out){const a=c.a,m=c.m,k=a[i*W],s=a[i*W+4],o=i*16,I=info[k],add=(lx,ly,lz,r,h)=>{w.set(lx,ly,lz).applyMatrix4(m4.fromArray(m,o)).applyMatrix4(frame);out.push(w.x,w.y,w.z,r,h)};
    if(k<3||bio.cokol[k]){// Nasada: jeden niski, okrągły cokół w dwóch stopniach. Osobne koło na każdą przyporę tworzyło kieszenie, w których biegnący prosto bohater stawał na dobre.
     const R0=bio.pien(k,I,s),R1=bio.cokol[k]*s;add(0,0,0,R0,I.H*s*.9);add(0,0,0,R1,5*s);add(0,0,0,(R0+R1)/2,8.5*s)}
    else if(k<LOG)add(0,0,0,Math.max(.6,(typeof bio.kolo?.[k]==='function'?bio.kolo[k](s):bio.kolo?.[k]??I.r)*s),I.H*s*.8); // kolo: pień pochyły od ziemi potrzebuje szerszego koła niż jego grubość
    else if(k<STONE){const e=Math.ceil(I.L/(I.r*.75));for(let j=0;j<=e;j++){const u=j/e-.5;add(u*I.L*.96,0,bio.klodaZ(k,u,I),I.r*s*(1.05-.3*(u+.5)),I.r*1.55*s)}}
    else add(0,0,0,...bio.kamien(k,I,s))}
 /* ——— ŁAMANIE (F.forest, motion/breakage.js) ——— */
 // egzemplarze, których pień albo bryła leży w kuli (p świat, rad): odległość liczona do osi pnia na całej wysokości. Znikają od razu z list, cieni i kolizji
 const cut=[],kul=V(),os=V(),bp=V(),wm=new T.Matrix4();
 function fell(p,rad,maxN=8){const t0=performance.now(),hit=[];kul.copy(p).applyMatrix4(inv);
  for(const c of trees.values()){if(!c.n||Math.hypot(c.c.x-kul.x,c.c.z-kul.z)>c.half+rad+24)continue;const a=c.a,m=c.m;
   for(let i=0;i<c.n;i++){const o=i*16,k=a[i*W],s=a[i*W+4],I=info[k];bp.set(m[o+12],m[o+13],m[o+14]);if(Math.abs(bp.x-kul.x)>rad+30||Math.abs(bp.z-kul.z)>rad+30)continue;
    const log=k>=LOG&&k<STONE,skala=k>=STONE,L=(log?I.L:I.H)*s,r0=I.r*s;log?os.set(m[o],m[o+1],m[o+2]):os.set(m[o+4],m[o+5],m[o+6]);os.divideScalar(s);
    const q=os.dot(kul)-os.dot(bp),t=log?T.MathUtils.clamp(q,-L/2,L/2):skala?Math.min(Math.max(q,0),L*.45):T.MathUtils.clamp(q,0,L);
    const gr=log||skala?r0:r0*(1-.72*t/L),d=kul.distanceTo(bp.addScaledVector(os,t))-gr;if(d<=rad)hit.push([Math.max(0,d)+t*1e-4,c,i])}}
  hit.sort((x,y)=>x[0]-y[0]);if(hit.length>maxN)hit.length=maxN;const out=[],kafle=new Map();let set=GONE.get(b.n);if(!set)GONE.set(b.n,set=new Set());
  for(const [,c,i] of hit){const a=c.a,k=a[i*W],s=a[i*W+4],I=info[k],base=V(),q=new T.Quaternion();wm.fromArray(c.m,i*16).premultiply(frame).decompose(base,q,sc);
   out.push({id:a.ids[i],kind:KINDS[k],solid:SKALA.test(KINDS[k])?'rock':'wood',geo:st.geo[KINDS[k]+'_l0'],base,q,s,h:I.H*s,r:I.r*s,L:I.L?I.L*s:0});
   kola(c,i,cut);set.add(a.ids[i]);if(!kafle.has(c))kafle.set(c,new Set());kafle.get(c).add(i)}
  for(const [c,z] of kafle){const n=c.n-z.size,src=new Float64Array(n*W),m=new Float32Array(n*16),top=new Float32Array(n);src.ids=[];let j=0;for(let i=0;i<c.n;i++)if(!z.has(i)){src.set(c.a.subarray(i*W,i*W+W),j*W);m.set(c.m.subarray(i*16,i*16+16),j*16);top[j]=c.top[i];src.ids.push(c.a.ids[i]);j++}
   c.a=byKind(src);c.off=c.a.off;c.m=m;c.top=top;c.n=n} // kolejność rodzajów w kaflu się nie zmienia, więc macierze zostają na swoich miejscach
  if(out.length)lists=shadeDirty=true;stats.scinka=performance.now()-t0;return out}
 // koła zwalonych drzew znikają z listy [x,y,z,r,h,...] także wtedy, gdy ktoś policzył ją przed ścięciem
 function bezKol(a){if(!cut.length)return a;const out=[];for(let i=0;i<a.length;i+=5){let jest=true;for(let j=0;j<cut.length&&jest;j+=5)if(Math.abs(a[i+3]-cut[j+3])<.01&&Math.abs(a[i]-cut[j])<.4&&Math.abs(a[i+1]-cut[j+1])<.4&&Math.abs(a[i+2]-cut[j+2])<.4)jest=false;if(jest)out.push(a[i],a[i+1],a[i+2],a[i+3],a[i+4])}return out}
 function restore(){GONE.clear();cut.length=0;trees.clear();first=lists=shadeDirty=true}
 // stan ścinki na tej planecie i powrót do niego (powtórka w laboratorium: motion/gfx-lab.js); true = coś się zmieniło
 const scinka=()=>({pl:b.n,gone:[...GONE.get(b.n)||[]],cut:cut.slice()});
 function cofnij(s){if(s?.pl!==b.n||(GONE.get(b.n)?.size||0)===s.gone.length&&cut.length===s.cut.length)return false;GONE.set(b.n,new Set(s.gone));cut.length=0;for(const x of s.cut)cut.push(x);trees.clear();first=lists=shadeDirty=true;return true}
 const wzor=new Map();for(let i=0;i<RUNO;i++)wzor.set(st.geo[KINDS[i]+'_l0'],i);
 function fallMaterial(geo){const i=wzor.get(geo);if(i===undefined)return null;const m=fellMaterial(U,{st,H:H[i],r:info[i].r,korona:info[i].korona||0,os:i>=LOG&&i<STONE?'x':'y',poswiata:bio.poswiata,mech:OP[i].mech===false||!bio.mech?null:OP[i].mech===true||!OP[i].mech?bio.mech:OP[i].mech});m.color.copy(light);mats.add(m);m.addEventListener('dispose',()=>mats.delete(m));return m}
 // jeden pusty trójkąt z tym materiałem: program kompiluje się razem ze strefą (frontier.js warm), nie w chwili pierwszego ciosu
 const proba=[...new Set(KINDS.slice(0,RUNO).map((k,i)=>OP[i].mech))].map((q,j)=>{const g0=st.geo[KINDS[OP.findIndex(o=>o.mech===q)]+'_l0'],g=new T.BufferGeometry();for(const [n,a] of Object.entries(g0.attributes))g.setAttribute(n,new T.BufferAttribute(new a.array.constructor(a.itemSize*3),a.itemSize,a.normalized));const o=new T.Mesh(g,fallMaterial(g0));o.name='lamanyWzor'+j;o.frustumCulled=false;o.userData.smallGrass=true;o.onAfterRender=()=>{o.visible=false};group.add(o);return o});
 // kotwica układu strefy zmieniła się: te same rośliny, nowe macierze
 function reframe(){for(const c of trees.values())place(c);for(const c of floors.values())place(c);lists=shadeDirty=true;shadowAt.setScalar(1e9)}
 // lista egzemplarzy do testów: [rodzaj, x,y,z względem środka planety, skala, odległość od bohatera]
 function items(R,all=true){const out=[],h=V().copy(G.H.pos).sub(b.ctr);for(const map of all?[trees,floors]:[trees])for(const c of map.values()){const a=c.a;for(let i=0;i<c.n;i++){const o=i*W,d=Math.hypot(a[o+1]-h.x,a[o+2]-h.y,a[o+3]-h.z);if(d<R)out.push([KINDS[a[o]],a[o+1],a[o+2],a[o+3],a[o+4],d,a[o+5]])}}return out}
 // waga w shaderze (0 = niewidoczna) dla odległości d od kamery
 const sm=T.MathUtils.smoothstep,weight=(k,d)=>{const i=K[k],B=BAND[level(i)],e=B[B.length-1];return 1-sm(d,e[0]*gfx.far,e[1]*gfx.far)};
 // rośliny do szelestu i strzępów po cięciu: runo i paprocie w promieniu r od punktu p (układ strefy)
 // rośliny zasłaniające zwierzę: wyższe niż wys, w promieniu r od punktu (układ strefy); drzewa mają kolizje, więc z ich listy tylko młode, kłody i głazy
 // wysokie rośliny kępy: [x,z,promień]*, liczone przy pierwszym pytaniu i po każdej zmianie układu albo po 3 s (cięcie, dosadzenie)
 function wysokie(c,drzewa,wys){const now=G.S.t;if(c.wy&&c.wn===c.n&&c.w0===c.m[12]&&c.w1===c.m[14]&&now-c.wt<3&&now>=c.wt)return c.wy;const L=c.wy||(c.wy=[]);L.length=0;c.wn=c.n;c.w0=c.m[12];c.w1=c.m[14];c.wt=now;
  for(let i=0;i<c.n;i++){const k=c.a[i*W],t=c.top[i],o=i*16+12;if(t<(bio.krzewy?.includes(k)?.9:wys)||bio.ciche.includes(k)||drzewa&&(k<bio.mlode||k>=bio.runo))continue;L.push(c.m[o],c.m[o+2],Math.min(5,Math.max(t*.3,k>=STONE&&k<RUNO?(info[k].r||0)*t/H[k]:0)))}return L}
 function gaszcz(x,z,r,wys){let n=0;for(const map of [floors,trees])for(const c of map.values()){if(!c.n)continue;const e=c.c.x-x,f=c.c.z-z,R=c.R+r+4;if(e*e+f*f>R*R)continue;const L=wysokie(c,map===trees,wys),z2=okoR[map===trees?1:0];if(z2<0)continue;for(let i=0;i<L.length;i+=3){const u=L[i]-x,v=L[i+1]-z,q=r+L[i+2];if(u*u+v*v<q*q&&(L[i]-okoP.x)**2+(L[i+1]-okoP.z)**2<z2*z2)n++}}return n}
 function near(p,r){let n=0;for(const c of floors.values()){if(Math.hypot(c.c.x-p.x,c.c.z-p.z)>c.R+r)continue;for(let i=0;i<c.n;i++){const k=c.a[i*W],o=i*16+12;if(!bio.ciche.includes(k)&&Math.hypot(c.m[o]-p.x,c.m[o+2]-p.z)<r)n++}}return n}
 // rodzaje do łamania: siatka najbliższego poziomu, wysokość modelu, budulec (motion/breakage.js przygotowuje bryły zawczasu)
 const rodzaje=()=>KINDS.slice(0,RUNO).map((k,i)=>({kind:k,geo:st.geo[k+'_l0'],H:info[i].H,solid:i>=LOG&&i<STONE?'log':SKALA.test(k)?'rock':'wood'}));
 return {rodzaje,fell,bezKol,restore,scinka,cofnij,fallMaterial,cut,plan,geo:st.geo,update,cols,bio,get grass(){return LO[GRASS]},reframe,items,weight,near,gaszcz,stats,light,skyMat,skyGeo:q,uniforms:U,group,BAND,SH,LO,IMP,trees,floors,rebuildLists(){lists=true},dispose(){for(const o of meshes)o.dispose();for(const o of proba)o.geometry.dispose();for(const g of Object.values(st.geo))g.dispose();for(const k of ['map','nm','dal','dalN'])st[k].dispose();q.dispose();qi.dispose();group.removeFromParent();setTimeout(()=>{for(const m of mats)m.dispose()},0)}}
}
