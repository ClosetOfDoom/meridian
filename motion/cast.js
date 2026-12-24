// Obsada z Meshy (assets/meshy, pakowane tools/meshy_pack.mjs): mieszkancy osad, strazniki, moby, zwierzeta i drzewa.
// Postacie maja szkielet i dwa klipy (walk, run); klony SkeletonUtils z pula, zeby przebudowa osady nie tworzyla ich od nowa.
// Dopoki model sie nie wczyta (albo gdy plik brakuje), habitat rysuje stare postacie proceduralne.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
// wysokosc w jednostkach gry przy sc=1 (proceduralny mieszkaniec ma ok. 7 j., zwierze ok. 6 j.)
export const CAST={npc_nemea:7.4,npc_sarga:7.4,npc_velin:7.4,npc_guard:8.2,mob_raider:7.6,mob_brute:8.4,animal_grazer:6.2};
export const TREES=['tree_jungle','tree_broad','tree_desert','tree_ice'];
// modele poprawione w FORGE (assets/forge/<nazwa>/<nazwa>.glb, meshopt); reszta z assets/meshy
const FORGE={animal_grazer:1,tree_broad:1};
// FORGE3: sylwetki – jeden GLB z siatkami body0 (oryginal), body1, body2 na wspolnym szkielecie; vs = skala wizualna wariantu (trafienia i sc bez zmian).
// Brak pliku = stary model w jednej sylwetce. inst.n zostaje nazwa bazowa, inst.key wskazuje wariant (pula osobna).
const VARIANTS={npc_nemea:{file:'npc_nemea',vs:[1,.97,1.02]},npc_sarga:{file:'npc_sarga',vs:[1,.97,1.02]},npc_velin:{file:'npc_velin',vs:[1,.97,1.02]},animal_grazer:{file:'animal_herd',vs:[1,.62,1.12]}};
const src=n=>FORGE[n]?'assets/forge/'+n+'/'+n+'.glb':'assets/meshy/'+n+'.glb';
// FORGE2: proceduralne drzewa z Blendera (tools/assets/forge_flora.py) zamiast drzew Meshy, z LOD1/LOD2
// (pliki <gatunek>_lod1.glb, _lod2.glb; geometria LOD normalizowana ta sama transformacja co LOD0)
export const FLORA={tree_jungle:{id:'tree_ancient',scale:32},tree_broad:{id:'tree_canopy',scale:27},tree_desert:{id:'tree_desert',scale:17}};
const flora=(n,l)=>'assets/forge/'+FLORA[n].id+'/'+FLORA[n].id+(l?'_lod'+l:'')+'.glb';
// predkosc (j./s), przy ktorej klip idzie w tempie 1:1
const WALK=5.4,RUN=15;
export function cast(G){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),lib={},alt={},trees={},pool={};let pending=0;
 const box=new T.Box3(),tmp=new T.Box3();
 function measure(root){
  root.updateMatrixWorld(true);box.makeEmpty();
  root.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();tmp.copy(o.boundingBox)}else{o.geometry.computeBoundingBox();tmp.copy(o.geometry.boundingBox)}box.union(tmp.applyMatrix4(o.matrixWorld))});
  return box.clone()
 }
 function toon(m){
  const map=m.map||null;if(map)map.colorSpace=T.SRGBColorSpace;
  return new T.MeshToonMaterial({map,color:0xffffff,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.32,side:T.FrontSide})
 }
 for(const n of Object.keys(CAST)){
  pending++;
  const set=(g,vs)=>{
   const mats=new Map(),one=m=>mats.get(m)||(mats.set(m,fur(toon(m))),mats.get(m)),
    fur=m=>{if(n==='npc_velin'){m.color.setScalar(.6);m.emissiveIntensity=.2}return m}; // białe futra przepalały się w słońcu do poświaty bloom
   g.scene.traverse(o=>{if(o.isMesh){o.material=one(o.material);o.frustumCulled=false;o.castShadow=false}});
   const body=i=>{const s=skClone(g.scene),del=[];s.traverse(o=>{if(o.isMesh&&o.name!=='body'+i)del.push(o)});for(const o of del)o.removeFromParent();return s};
   const base=vs?body(0):g.scene,bb=measure(base),h=bb.max.y-bb.min.y,clips=Object.fromEntries(g.animations.map(a=>[a.name,a]));
   const entry=(scene,k)=>({scene,clips,norm:CAST[n]/h,base:-bb.min.y,rig:g.animations.length>0,vs:k});
   lib[n]=entry(base,1);if(vs)alt[n]=vs.map((k,i)=>i?entry(body(i),k):lib[n]);pending--
  },old=()=>loader.load(src(n),g=>set(g,null),undefined,()=>{pending--;lib[n]=null});
  const v=VARIANTS[n];
  if(v)loader.load('assets/forge/'+v.file+'/'+v.file+'.glb',g=>{const names=new Set();g.scene.traverse(o=>{if(o.isMesh)names.add(o.name)});if(v.vs.every((k,i)=>names.has('body'+i)))set(g,v.vs);else old()},undefined,old);
  else old();
 }
 function firstMesh(g){let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(mesh)mesh.updateWorldMatrix(true,false);return mesh}
 for(const n of TREES){
  pending++;
  loader.load(FLORA[n]?flora(n,0):src(n),g=>{
   const mesh=firstMesh(g);if(!mesh){pending--;return}
   const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();
   const b=geo.boundingBox,c=b.getCenter(new T.Vector3()),h=b.max.y-b.min.y;
   const fit=q=>{q.translate(-c.x,-b.min.y,-c.z);q.scale(1/h,1/h,1/h);return q};fit(geo);
   const map=mesh.material.map;if(map)map.colorSpace=T.SRGBColorSpace;
   const t={geo,map,alpha:mesh.material.alphaTest>0,lods:[],scale:FLORA[n]?[FLORA[n].scale,FLORA[n].scale,FLORA[n].scale]:null};
   if(!FLORA[n]){trees[n]=t;pending--;return}
   // LOD1, LOD2 (bez nich drzewo dziala na samym LOD0); gatunek widoczny dla habitat dopiero z kompletem LOD-ow,
   // inaczej detailedTree powstaje bez dzieci LOD i caly las rysuje LOD0
   let left=2;const done=()=>{if(--left===0){trees[n]=t;pending--}};
   for(const l of [1,2])loader.load(flora(n,l),q=>{const m=firstMesh(q);if(m){const g2=m.geometry.clone();g2.applyMatrix4(m.matrixWorld);t.lods[l-1]=fit(g2)}done()},undefined,done);
  },undefined,()=>{pending--;trees[n]=null});
 }
 // egzemplarz postaci z puli
 // klucz egzemplarza: nazwa albo nazwa#wariant (gdy wariant wczytany)
 const key=(n,v)=>v&&alt[n]?.[v]?n+'#'+v:n;
 function take(k){
  const [n,v]=k.split('#'),L=v?alt[n]?.[v]:lib[n];if(!L)return null;
  const free=pool[k]||(pool[k]=[]);if(free.length)return free.pop();
  const obj=skClone(L.scene),mixer=new T.AnimationMixer(obj),inst={n,key:k,vs:L.vs,obj,mixer,norm:L.norm,base:L.base,act:{}};
  for(const c of ['walk','run','idle'])if(L.clips[c]){const a=mixer.clipAction(L.clips[c]);a.play();a.setEffectiveWeight(0);inst.act[c]=a}
  obj.name='cast_'+n;return inst
 }
 function give(inst){if(!inst)return;inst.obj.removeFromParent();(pool[inst.key]||(pool[inst.key]=[])).push(inst)}
 // ustawienie egzemplarza: pozycja lokalna w ukladzie osady, kurs, skala, predkosc do mieszania chod/bieg
 function drive(inst,parent,x,y,z,yaw,sc,speed,dt,lean=0,act=null){
  if(inst.obj.parent!==parent)parent.add(inst.obj);sc*=inst.vs;
  inst.obj.visible=true;inst.obj.position.set(x,y+inst.base*inst.norm*sc,z);inst.obj.rotation.set(lean,yaw,0,'YXZ');inst.obj.scale.setScalar(inst.norm*sc);
  if(act==='down'){inst.obj.position.y=y+1.1*sc;inst.obj.rotation.set(0,yaw,1.45,'YXZ')}
  const {walk,run,idle}=inst.act;
  if(walk){
   const k=sc>0?speed/sc:0,r=T.MathUtils.smoothstep(k,WALK*1.15,RUN*.8);
   walk.setEffectiveWeight(1-r);if(run)run.setEffectiveWeight(r);
   // w miejscu: klip chodu zatrzymany w pozie stojacej (bez T-pozy)
   const moving=k>.4;walk.setEffectiveTimeScale(moving?Math.max(.35,k/WALK):0);if(run)run.setEffectiveTimeScale(moving?Math.max(.5,k/RUN):0);
   if(!moving&&inst.still!==true){walk.time=0;if(run)run.time=0}
   inst.still=!moving;
   if(idle){const w=inst.idleW=(inst.idleW||0)+((moving||act==='down'?0:1)-(inst.idleW||0))*(1-Math.exp(-6*dt));idle.setEffectiveWeight(w);if(w>.01){walk.setEffectiveWeight(walk.getEffectiveWeight()*(1-w))}}
   inst.mixer.update(dt);gesture(inst,act,sc,dt)
  }
 }
 // ZIELONA2: gesty mieszkańców i zwierząt nakładane na klip (ramiona/tułów/nogi obracane w układzie postaci wokół osi X i Z):
 // carry, talk, listen, work, wave, panic, guard, sit, sittalk; zwierzęta: graze, rest. Wejście i wyjście wygładzone.
 const BONES=['LeftArm','LeftForeArm','RightArm','RightForeArm','Spine','Head','LeftUpLeg','LeftLeg','RightUpLeg','RightLeg'],BEAST=['Neck1','Neck2','Head'];
 const gq=new T.Quaternion(),gp=new T.Quaternion(),ge=new T.Euler(),gt=new Float32Array(20);
 function gesture(inst,act,sc,dt){
  const w=inst.gw=(inst.gw||0)+((act&&act!=='down'?1:0)-(inst.gw||0))*(1-Math.exp(-8*dt));
  if(act&&act!=='down')inst.gact=act;if(w<.01&&!inst.gon)return;inst.gon=w>=.01;
  const beast=!inst.act.idle?0:1,names=beast?BEAST:BONES;
  if(!inst.bones){inst.bones=names.map(n=>inst.obj.getObjectByName(n)||null);inst.pose0=names.map(()=>new T.Quaternion());inst.pose1=names.map(()=>new T.Quaternion(9,9,9,9))}
  // mikser three.js nie zapisuje kości, gdy klip stoi (wartość bez zmian): wtedy najpierw wraca poza bez gestu, inaczej gest by się kumulował
  for(let i=0;i<names.length;i++){const o=inst.bones[i];if(o&&o.quaternion.equals(inst.pose1[i]))o.quaternion.copy(inst.pose0[i])}
  const cur=inst.gv??=new Float32Array(20),g=gt.fill(0),t=inst.gt=(inst.gt||0)+dt;
  // kąty [x,z] na kość; ramiona wiszą wzdłuż -y, więc -x podnosi je do przodu
  if(beast){if(inst.gact==='graze'){g[0]=.78+.05*Math.sin(t*1.3);g[2]=.52;g[4]=-.25+.1*Math.sin(t*5)}else if(inst.gact==='rest'){g[0]=.3;g[2]=.2}}
  else switch(inst.gact){
   case 'carry':g[0]=g[4]=-.62;g[2]=g[6]=-1.02;g[8]=-.06;break;
   case 'talk':g[4]=-.42+.24*Math.sin(t*2.3);g[6]=-1.12+.34*Math.sin(t*3.1+1);g[5]=-.16;g[0]=-.16+.1*Math.sin(t*1.7);g[2]=-.58+.2*Math.sin(t*2.7);g[10]=.05*Math.sin(t*2.2);break;
   case 'listen':g[0]=g[4]=-.3;g[2]=g[6]=-.95;g[3]=.34;g[7]=-.34;g[10]=.07*Math.max(0,Math.sin(t*1.9));break;
   case 'work':g[4]=-1.05+.75*Math.sin(t*5.2);g[6]=-.75+.3*Math.sin(t*5.2+.6);g[0]=-.6;g[2]=-.7;g[8]=.26+.06*Math.sin(t*5.2);break;
   case 'wave':g[4]=-2.55;g[5]=-.2+.3*Math.sin(t*7);g[6]=-.25;g[7]=.4*Math.sin(t*7);break;
   case 'panic':g[0]=-2.4+.35*Math.sin(t*9);g[4]=-2.4+.35*Math.sin(t*9+2);g[2]=g[6]=-.6;g[8]=.16;break;
   case 'guard':g[4]=-.75;g[6]=-1.25;g[0]=-.2;g[8]=.05;break;
   case 'sit':case 'sittalk':g[12]=g[16]=-1.45;g[14]=g[18]=1.35;g[13]=.12;g[17]=-.12;g[8]=.1;g[0]=g[4]=-.55;g[2]=g[6]=-.7;if(inst.gact==='sittalk'){g[4]=-.7+.25*Math.sin(t*2.4);g[6]=-1.1+.35*Math.sin(t*3.2)}break
  }
  const k=1-Math.exp(-10*dt);for(let i=0;i<20;i++)cur[i]+=(g[i]-cur[i])*k;
  const sit=!beast&&/^sit/.test(inst.gact)?1:0;inst.sit=(inst.sit||0)+(sit-(inst.sit||0))*k;
  // obrót kości o R w układzie postaci: local' = P^-1 R P local (P = złożenie rodziców do korzenia postaci)
  for(let i=0;i<names.length;i++){
   const o=inst.bones[i];if(o)inst.pose0[i].copy(o.quaternion);const x=cur[2*i]*w,z=cur[2*i+1]*w;if(!o||Math.abs(x)+Math.abs(z)<.004){if(o)inst.pose1[i].copy(o.quaternion);continue}
   gp.identity();for(let p=o.parent;p&&p!==inst.obj;p=p.parent)gp.premultiply(p.quaternion);
   gq.copy(gp).invert().multiply(qe.setFromEuler(ge.set(x,0,z))).multiply(gp);o.quaternion.premultiply(gq).normalize();inst.pose1[i].copy(o.quaternion)
  }
  if(inst.sit>.01)inst.obj.position.y-=1.72*sc*inst.sit*w
 }
 const qe=new T.Quaternion();
 return {take,give,drive,key,alt,lib,trees,get ready(){return pending===0},get loaded(){return Object.keys(lib).filter(n=>lib[n]).length}}
}
