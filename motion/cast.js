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
   const mats=new Map(),one=m=>mats.get(m)||(mats.set(m,toon(m)),mats.get(m));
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
  for(const c of ['walk','run'])if(L.clips[c]){const a=mixer.clipAction(L.clips[c]);a.play();a.setEffectiveWeight(0);inst.act[c]=a}
  obj.name='cast_'+n;return inst
 }
 function give(inst){if(!inst)return;inst.obj.removeFromParent();(pool[inst.key]||(pool[inst.key]=[])).push(inst)}
 // ustawienie egzemplarza: pozycja lokalna w ukladzie osady, kurs, skala, predkosc do mieszania chod/bieg
 function drive(inst,parent,x,y,z,yaw,sc,speed,dt,lean=0){
  if(inst.obj.parent!==parent)parent.add(inst.obj);sc*=inst.vs;
  inst.obj.visible=true;inst.obj.position.set(x,y+inst.base*inst.norm*sc,z);inst.obj.rotation.set(lean,yaw,0,'YXZ');inst.obj.scale.setScalar(inst.norm*sc);
  const {walk,run}=inst.act;
  if(walk){
   const k=sc>0?speed/sc:0,r=T.MathUtils.smoothstep(k,WALK*1.15,RUN*.8);
   walk.setEffectiveWeight(1-r);if(run)run.setEffectiveWeight(r);
   // w miejscu: klip chodu zatrzymany w pozie stojacej (bez T-pozy)
   const moving=k>.4;walk.setEffectiveTimeScale(moving?Math.max(.35,k/WALK):0);if(run)run.setEffectiveTimeScale(moving?Math.max(.5,k/RUN):0);
   if(!moving&&inst.still!==true){walk.time=0;if(run)run.time=0}
   inst.still=!moving;
   inst.mixer.update(dt)
  }
 }
 return {take,give,drive,key,alt,lib,trees,get ready(){return pending===0},get loaded(){return Object.keys(lib).filter(n=>lib[n]).length}}
}
