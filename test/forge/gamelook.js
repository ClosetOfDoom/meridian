// FORGE: podglad modeli w materialach i swietle zblizonych do gry (kopie logiki motion/sight.js detailedTree, motion/cast.js toon,
// free.js istoty), z kamery w perspektywie gracza (FOV 70). Kilka plikow obok siebie: ?f=a.glb,b.glb&labels=przed,po&mode=tree|cast|std
// &clip=walk&t=0.3&tint=ffcc66. Wynik: window.__look = {ok, info}; zrzut robi tools/assets/game-preview.cjs.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';

const q=new URLSearchParams(location.search);
const files=q.get('f').split(','),labels=(q.get('labels')||'').split(','),mode=q.get('mode')||'std',clipName=q.get('clip'),tClip=+(q.get('t')||0);
const W=+(q.get('w')||520),H=+(q.get('h')||420),BENCH=+(q.get('bench')||0);   // bench=N: N egzemplarzy i pomiar ms/klatke
// siatka N punktow przed kamera (do pomiaru): [x,y,z,obrot,przesuniecie fazy]
const grid=(n,step,z0)=>Array.from({length:n},(_,i)=>{const c=Math.ceil(Math.sqrt(n));return [((i%c)-c/2)*step,0,z0+Math.floor(i/c)*step,(i*2.39)%6.28,(i*.137)%1]});
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W*files.length,H,false);canvas.style.width=W*files.length+'px';canvas.style.height=H+'px';
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setScissorTest(true);
const envTex=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
// gradient toon jak game.js (G.toonGrad)
const toonGrad=(()=>{const d=new Uint8Array([40,40,40,255,110,110,110,255,190,190,190,255,255,255,255,255]);const t=new THREE.DataTexture(d,4,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);

function sceneBase(){const s=new THREE.Scene();s.background=new THREE.Color(0x8fb4d8);s.fog=new THREE.Fog(0x8fb4d8,160,520);
 const g=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshLambertMaterial({color:0x4d6b34}));g.rotation.x=-Math.PI/2;s.add(g);
 s.add(new THREE.HemisphereLight(0xcfe3ff,0x4a3a2a,1.1));const d=new THREE.DirectionalLight(0xfff0d8,2.2);d.position.set(-40,80,-30);s.add(d);return s}

async function treeScene(url){
 const g=await loader.loadAsync(url);let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});mesh.updateWorldMatrix(true,false);
 // motion/cast.js: normalizacja do wysokosci 1, motion/sight.js detailedTree: skala 23x28x23 i jasnosc z normalnych
 const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const b=geo.boundingBox,c=b.getCenter(new THREE.Vector3()),h=b.max.y-b.min.y;
 geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/h,1/h,1/h);geo.scale(23,28,23);if(!geo.attributes.normal)geo.computeVertexNormals();
 const pos=geo.attributes.position,n=geo.attributes.normal,col=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){const s=.85+.45*Math.max(0,.82*n.getY(i)+.42*n.getX(i)+.38*n.getZ(i))+.23*pos.getY(i)/26;col.set([s,s,s],i*3)}
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 const map=mesh.material.map;if(map)map.colorSpace=THREE.SRGBColorSpace;
 const mat=new THREE.MeshBasicMaterial({map,vertexColors:true});mat.color.setRGB(.116+.98,.18+.89,.32+.61);
 const s=sceneBase();const spots=BENCH?grid(BENCH,30,40):[[0,0,62,0],[-26,0,84,1.3],[22,0,92,2.4],[-6,0,128,.7],[40,0,140,4],[-44,0,150,5]];
 const im=new THREE.InstancedMesh(geo,mat,spots.length);const m=new THREE.Matrix4(),qq=new THREE.Quaternion();
 spots.forEach(([x,y,z,r],i)=>{const k=.85+.3*((i*37)%10)/10;m.compose(new THREE.Vector3(x,y,z),qq.setFromAxisAngle(new THREE.Vector3(0,1,0),r),new THREE.Vector3(k,k,k));im.setMatrixAt(i,m)});s.add(im);
 const cam=new THREE.PerspectiveCamera(70,W/H,1,3000);cam.position.set(4,11,22);cam.lookAt(0,16,90);
 return {s,cam,info:{trojkaty:(geo.index?geo.index.count:pos.count)/3,instancje:spots.length}};
}
async function castScene(url){
 const g=await loader.loadAsync(url);const s=sceneBase();
 const box=new THREE.Box3(),tmp=new THREE.Box3();g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();tmp.copy(o.boundingBox)}else{o.geometry.computeBoundingBox();tmp.copy(o.geometry.boundingBox)}box.union(tmp.applyMatrix4(o.matrixWorld))});
 const h=box.max.y-box.min.y,norm=6.2/h,base=-box.min.y;
 g.scene.traverse(o=>{if(o.isMesh){const map=o.material.map||null;if(map)map.colorSpace=THREE.SRGBColorSpace;o.material=new THREE.MeshToonMaterial({map,color:0xffffff,gradientMap:toonGrad,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.32});o.frustumCulled=false}});
 const clip=clipName&&g.animations.find(a=>a.name===clipName);
 const spots=BENCH?grid(BENCH,7,4):[[0,0,0,Math.PI/2,0],[-9,0,6,Math.PI*.8,.33],[9,0,7,-Math.PI*.15,.66]];const mixers=[];
 for(const [x,y,z,yaw,dt] of spots){const o=skClone(g.scene);o.position.set(x,base*norm,z);o.rotation.y=yaw;o.scale.setScalar(norm);s.add(o);
  if(clip){const mx=new THREE.AnimationMixer(o);const a=mx.clipAction(clip);a.play();mx.setTime((tClip+dt)*clip.duration);mixers.push(mx)}}
 const cam=new THREE.PerspectiveCamera(70,W/H,.5,3000);cam.position.set(0,8.5,-17);cam.lookAt(0,3,4);
 return {s,cam,mixers,info:{wysokoscModelu:+h.toFixed(3),klip:clip?clip.name:null}};
}
async function stdScene(url){
 const g=await loader.loadAsync(url);const s=sceneBase();s.environment=envTex;
 const tint=new THREE.Color('#'+(q.get('tint')||'ffd27a'));
 g.scene.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;const m=o.material;m.envMapIntensity=.8;m.emissive=tint.clone();m.emissiveMap=m.map||null;m.emissiveIntensity=.22}});
 const bb=new THREE.Box3().setFromObject(g.scene),sz=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3());
 g.scene.position.sub(ct);g.scene.position.y+=sz.y*.5;const w=new THREE.Group();w.add(g.scene);w.scale.setScalar(8/sz.y);w.rotation.y=Math.PI;s.add(w);
 const clip=clipName&&g.animations.find(a=>a.name===clipName);if(clip){const mx=new THREE.AnimationMixer(g.scene);mx.clipAction(clip).play();mx.setTime(tClip*clip.duration)}
 const cam=new THREE.PerspectiveCamera(70,W/H,.5,3000);cam.position.set(3,6.2,-8.5);cam.lookAt(0,4.4,0);
 return {s,cam,info:{}};
}
(async()=>{
 const info=[];
 for(let i=0;i<files.length;i++){
  const r=await (mode==='tree'?treeScene:mode==='cast'?castScene:stdScene)(files[i]);
  renderer.setViewport(i*W,0,W,H);renderer.setScissor(i*W,0,W,H);renderer.render(r.s,r.cam);
  const d=document.createElement('div');d.textContent=(labels[i]||files[i].split('/').pop())+(r.info.trojkaty?' | '+Math.round(r.info.trojkaty)+' tri':'');
  d.style.cssText=`position:absolute;top:8px;left:${i*W+10}px;color:#ffe08a;font:bold 15px sans-serif;text-shadow:0 0 3px #000,0 0 6px #000`;document.body.appendChild(d);
  if(BENCH){const gl=renderer.getContext();for(let k=0;k<20;k++){r.mixers?.forEach(m=>m.update(1/60));renderer.render(r.s,r.cam)}gl.finish();
   const t0=performance.now(),N=200;for(let k=0;k<N;k++){r.mixers?.forEach(m=>m.update(1/60));renderer.render(r.s,r.cam);gl.finish()}
   r.info.bench={egzemplarze:BENCH,msNaKlatke:+((performance.now()-t0)/N).toFixed(3),wywolania:renderer.info.render.calls,trojkatyKlatki:renderer.info.render.triangles}}
  info.push(r.info);
 }
 const gl=renderer.getContext();window.__look={ok:gl.getError()===gl.NO_ERROR,info};
})().catch(e=>{window.__look={ok:false,blad:String(e&&e.stack||e)}});
