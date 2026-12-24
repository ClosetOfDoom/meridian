// FORGE asset-validate: import GLB w three r160 (GLTFLoader + MeshoptDecoder, jak bedzie w grze), kontrola szkieletu, klipow,
// odtwarzania animacji, bledow GL, obwiedni i renderu. Opcjonalnie porownanie z oryginalem (?ref=): nazwy kosci, poza spoczynkowa,
// klipy (nazwy, dlugosci) i probki pozy kosci w czasie. Wynik w window.__validate (czyta tools/assets/asset-validate.cjs).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const q=new URLSearchParams(location.search);
const file=q.get('f'),ref=q.get('ref'),mode=q.get('game'),expectClips=(q.get('clips')||'').split(',').filter(Boolean);
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
renderer.setSize(384,384,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'?';
const glErr=()=>{let e,n=[];while((e=gl.getError())!==gl.NO_ERROR)n.push(e);return n};
const checks=[];const check=(name,ok,info)=>{checks.push({name,ok:!!ok,info});return ok};

async function load(url){
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const t=performance.now();const g=await loader.loadAsync(url);return {g,ms:performance.now()-t};
}
function skinnedBox(root){
 root.updateMatrixWorld(true);const box=new THREE.Box3(),tmp=new THREE.Box3();
 root.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();tmp.copy(o.boundingBox)}else{o.geometry.computeBoundingBox();tmp.copy(o.geometry.boundingBox)}box.union(tmp.applyMatrix4(o.matrixWorld))});
 return box;
}
function bones(root){const b=[];root.traverse(o=>{if(o.isBone)b.push(o)});return b}
function stats(root){let tri=0,vert=0,mats=new Set(),meshes=0,skinned=0;root.traverse(o=>{if(!o.isMesh)return;meshes++;if(o.isSkinnedMesh)skinned++;const g=o.geometry;vert+=g.attributes.position.count;tri+=(g.index?g.index.count:g.attributes.position.count)/3;[].concat(o.material).forEach(m=>mats.add(m))});return {tri,vert,meshes,skinned,mats:[...mats]}}
const finiteBox=b=>[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite);
// poza kosci w czasie t klipu (kwaterniony lokalne)
function sample(g,clip,t){
 const root=g.scene,mixer=new THREE.AnimationMixer(root),a=mixer.clipAction(clip);a.play();mixer.setTime(t);root.updateMatrixWorld(true);
 const out={};for(const b of bones(root))out[b.name]={q:b.quaternion.clone(),p:b.position.clone()};
 const box=skinnedBox(root);a.stop();mixer.uncacheRoot(root);return {out,box};
}
function restPose(g){const r={};g.scene.traverse(o=>{if(o.isBone)r[o.name]={p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}});return r}

// Sciezki ladowania z gry (kopie logiki, bez importu kodu gry):
// tree = motion/cast.js drzewa i free.js loadProp: pierwszy mesh, geometry.clone().applyMatrix4(matrixWorld), translate, scale 1/h
// cast = motion/cast.js postacie: measure() z obwiedni skinned, norm = wysokosc_gry / h, klipy walk/run
function gameTree(g){let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});mesh.updateWorldMatrix(true,false);
 const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const b=geo.boundingBox,c=b.getCenter(new THREE.Vector3()),h=b.max.y-b.min.y;
 geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/h,1/h,1/h);geo.computeBoundingBox();const n=geo.boundingBox;
 return {h:+h.toFixed(4),znormalizowana:[n.min.toArray(),n.max.toArray()].map(v=>v.map(x=>+x.toFixed(3))),szerokosc:+(Math.max(n.max.x-n.min.x,n.max.z-n.min.z)).toFixed(3),mapa:!!mesh.material.map,uv:!!geo.attributes.uv,normalne:!!geo.attributes.normal}}
function gameCast(g){const b=skinnedBox(g.scene),h=b.max.y-b.min.y;return {h:+h.toFixed(4),baza:+(-b.min.y).toFixed(4),walk:g.animations.some(a=>a.name==='walk'),run:g.animations.some(a=>a.name==='run')}}
// being = free.js istoty (b_*): Box3().setFromObject(scene) bez precise, centrowanie i skala do wysokosci
function gameBeing(g){g.scene.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g.scene),sz=bb.getSize(new THREE.Vector3());return {rozmiar:sz.toArray().map(v=>+v.toFixed(4)),skonczona:finiteBox(bb)}}
async function run(){
 const info={gpu,three:THREE.REVISION,plik:file};
 const {g,ms}=await load(file);info.msWczytania=+ms.toFixed(1);
 const rest=restPose(g);
 const s=stats(g.scene);Object.assign(info,{trojkaty:s.tri,wierzcholki:s.vert,meshe:s.meshes,skinned:s.skinned,materialy:s.mats.map(m=>({typ:m.type,metal:m.metalness,szorstkosc:+(m.roughness??0).toFixed(3),mapy:['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'].filter(k=>m[k])}))});
 check('geometria',s.tri>0&&s.meshes>0,{trojkaty:s.tri});
 const nanPos=(()=>{let bad=0;g.scene.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){bad++;break}});return bad})();
 check('pozycje skonczone',nanPos===0,{meshe_z_NaN:nanPos});
 // normalne jednostkowe (po kwantyzacji meshopt dopuszczalny blad)
 let badN=0,totN=0;g.scene.traverse(o=>{if(!o.isMesh)return;const n=o.geometry.attributes.normal;if(!n)return;for(let i=0;i<n.count;i++){totN++;const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));if(Math.abs(l-1)>.05)badN++}});
 check('normalne jednostkowe',totN>0&&badN/totN<.001,{zle:badN,wszystkie:totN});
 // wagi skory: suma 1, indeksy w zakresie szkieletu
 g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const w=o.geometry.attributes.skinWeight,ix=o.geometry.attributes.skinIndex,nb=o.skeleton.bones.length;let badW=0,badI=0;
  for(let i=0;i<w.count;i++){const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);if(Math.abs(sum-1)>.02)badW++;for(const k of [ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)])if(k<0||k>=nb)badI++}
  check('wagi skory '+o.name,badW===0&&badI===0,{wierzcholki:w.count,zleSumy:badW,zleIndeksy:badI,kosci:nb})});
 const B=bones(g.scene);info.kosci=B.length;info.nazwyKosci=B.map(b=>b.name);
 const box0=skinnedBox(g.scene),size0=box0.getSize(new THREE.Vector3());info.bbox=size0.toArray().map(v=>+v.toFixed(4));
 check('obwiednia',finiteBox(box0)&&size0.length()>0,{rozmiar:info.bbox});
 info.klipy=g.animations.map(c=>({nazwa:c.name,s:+c.duration.toFixed(3),sciezki:c.tracks.length}));
 for(const n of expectClips)check('klip '+n+' obecny',g.animations.some(c=>c.name===n),{});
 // odtwarzanie: kazdy klip w 8 chwilach, obwiednia skonczona i bez eksplozji
 for(const c of g.animations){
  check('klip '+c.name+' poprawny',c.validate()&&c.duration>0,{s:c.duration});
  let maxR=0,fin=true;for(let k=0;k<8;k++){const {box}=sample(g,c,c.duration*k/8);if(!finiteBox(box))fin=false;else maxR=Math.max(maxR,box.getSize(new THREE.Vector3()).length()/size0.length())}
  // wiazania sciezek: kazda sciezka znajduje wezel
  const unbound=c.tracks.filter(t=>{const pb=THREE.PropertyBinding.parseTrackName(t.name);return !THREE.PropertyBinding.findNode(g.scene,pb.nodeName)}).length;
  check('odtwarzanie '+c.name,fin&&maxR<2.5&&unbound===0,{maksStosunekObwiedni:+maxR.toFixed(3),niezwiazaneSciezki:unbound});
 }
 // render: czy model faktycznie sie rysuje i nie ma bledow GL
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xffffff,0x334455,2));const dl=new THREE.DirectionalLight(0xffffff,2);dl.position.set(2,3,4);scene.add(dl);scene.add(g.scene);
 const ctr=box0.getCenter(new THREE.Vector3()),R=size0.length()/2;const cam=new THREE.PerspectiveCamera(40,1,R*.01,R*20);cam.position.copy(ctr).add((q.get('view')==='gora'?new THREE.Vector3(.4,1,.5):new THREE.Vector3(.6,.35,1)).normalize().multiplyScalar(R*2.9));cam.lookAt(ctr);
 glErr();const t0=performance.now();for(let i=0;i<10;i++)renderer.render(scene,cam);gl.finish();info.msRenderu10=+(performance.now()-t0).toFixed(1);
 const px=new Uint8Array(384*384*4);gl.readPixels(0,0,384,384,gl.RGBA,gl.UNSIGNED_BYTE,px);let lit=0;for(let i=0;i<px.length;i+=4)if(px[i]+px[i+1]+px[i+2]>30)lit++;
 const errs=glErr();check('render',lit>384*384*.03,{pikseleModelu:lit});check('bledy GL',errs.length===0,{bledy:errs});
 info.programy=renderer.info.programs?.length;scene.remove(g.scene);
 if(mode==='tree'){const t=gameTree(g);info.gra=t;check('sciezka gry: drzewo/prop (cast.js, loadProp)',Math.abs(t.znormalizowana[1][1]-1)<.01&&Math.abs(t.znormalizowana[0][1])<.01&&t.mapa&&t.uv&&t.normalne,t)}
 if(mode==='being'){const t=gameBeing(g);info.gra=t;check('sciezka gry: istota free.js (setFromObject)',t.skonczona&&t.rozmiar[1]>0,t)}
 if(mode==='cast'){const t=gameCast(g);info.gra=t;check('sciezka gry: postac cast.js (walk+run, wysokosc)',t.h>0&&t.walk&&t.run,t)}
 // porownanie z oryginalem
 if(ref){
  const {g:r}=await load(ref);const rr=restPose(r),rb=bones(r.scene).map(b=>b.name);
  const missing=rb.filter(n=>!(n in rest)),extra=Object.keys(rest).filter(n=>!rb.includes(n));
  if(!rb.length)info.uwaga='oryginal bez szkieletu: porownanie kosci i poz pominiete, sprawdzane skala i orientacja';
  else check('kosci zgodne z oryginalem',!missing.length&&!extra.length,{brak:missing,nadmiar:extra});
  let dp=0,dq=0;for(const n of rb)if(rest[n]){dp=Math.max(dp,rest[n].p.distanceTo(rr[n].p));dq=Math.max(dq,rest[n].q.angleTo(rr[n].q))}
  const rbox=skinnedBox(r.scene).getSize(new THREE.Vector3());
  if(rb.length)check('poza spoczynkowa zgodna',dp<1e-3*rbox.length()&&dq<THREE.MathUtils.degToRad(.5),{maksPrzesuniecie:+dp.toFixed(6),maksKatStopnie:+THREE.MathUtils.radToDeg(dq).toFixed(4)});
  // --base body0: plik z wariantami sylwetki (body0..2); gra normalizuje rozmiar wedlug siatki bazowej, wiec z oryginalem porownujemy ja
  const base=q.get('base');let sizeB=size0;
  if(base){let m=null,n=0;g.scene.traverse(o=>{if(o.isMesh){n++;if(o.name===base)m=o}});check('warianty: siatka bazowa '+base+' i co najmniej 3 siatki',!!m&&n>=3,{siatek:n});if(m)sizeB=skinnedBox(m).getSize(new THREE.Vector3())}
  const ratio=sizeB.toArray().map((v,i)=>+(v/rbox.getComponent(i)).toFixed(4));
  check('skala i orientacja (obwiednia)',ratio.every(x=>Math.abs(x-1)<.03),{stosunekXYZ:ratio,oryginal:rbox.toArray().map(v=>+v.toFixed(4))});
  if(mode==='being'){const a=gameBeing(g).rozmiar,b=gameBeing(r).rozmiar;check('sciezka gry: obwiednia istoty jak oryginal',a.every((v,i)=>Math.abs(v/b[i]-1)<.03),{nowa:a,oryginal:b})}
  if(mode==='tree'){const a=gameTree(g),b=gameTree(r);check('sciezka gry: proporcje jak oryginal',Math.abs(a.szerokosc/b.szerokosc-1)<.03,{nowa:a.szerokosc,oryginal:b.szerokosc})}
  const rc=r.animations.map(c=>c.name);
  check('klipy zgodne z oryginalem',rc.every(n=>g.animations.some(c=>c.name===n)),{oryginal:rc,nowe:g.animations.map(c=>c.name)});
  for(const c of r.animations){const mine=g.animations.find(x=>x.name===c.name);if(!mine)continue;
   let worst=0,worstBone='';for(let k=0;k<6;k++){const t=c.duration*k/6,A=sample(g,mine,t).out,Bq=sample(r,c,t).out;for(const n in Bq){if(!A[n])continue;const d=A[n].q.angleTo(Bq[n].q);if(d>worst){worst=d;worstBone=n}}}
   check('poza klipu '+c.name+' zgodna',Math.abs(mine.duration-c.duration)<.02&&worst<THREE.MathUtils.degToRad(1.5),{dlugosc:[+mine.duration.toFixed(3),+c.duration.toFixed(3)],maksKatStopnie:+THREE.MathUtils.radToDeg(worst).toFixed(3),kosc:worstBone})}
 }
 return {ok:checks.every(c=>c.ok),info,checks};
}
run().then(r=>{window.__validate=r}).catch(e=>{window.__validate={ok:false,info:{plik:file},checks:[{name:'wyjatek',ok:false,info:String(e&&e.stack||e)}]}});
