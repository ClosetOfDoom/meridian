// Izolowane testy kompatybilności bibliotek z three 0.160.0 (wersja MERIDIANA). Nie są częścią gry.
// Każdy test zwraca {ok, info}; wynik trafia do window.__compat, run.cjs go odczytuje.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
renderer.setSize(256,256,false);
const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'?';
const cam=new THREE.PerspectiveCamera(50,1,.1,1000);cam.position.set(0,1.5,6);cam.lookAt(0,1,0);
const glErr=()=>{let e,n=[];while((e=gl.getError())!==gl.NO_ERROR)n.push(e);return n};
// ile pikseli kadru różni się od tła (czy coś faktycznie się narysowało)
function litPixels(bg=[0,0,0]){const p=new Uint8Array(256*256*4);gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,p);let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-bg[0])+Math.abs(p[i+1]-bg[1])+Math.abs(p[i+2]-bg[2])>24)n++;return n}
const ms=f=>{const t=performance.now();const r=f();return [r,performance.now()-t]};

async function quarks(spec){
 const Q=await import(spec);
 const scene=new THREE.Scene();const batch=new Q.BatchedRenderer();scene.add(batch);
 const tex=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);tex.needsUpdate=true;
 const ps=new Q.ParticleSystem({duration:2,looping:true,startLife:new Q.IntervalValue(1,2),startSpeed:new Q.IntervalValue(1,3),startSize:new Q.IntervalValue(.2,.4),
  startColor:new Q.ConstantColor(new THREE.Vector4(1,.6,.2,1)),worldSpace:true,maxParticle:500,emissionOverTime:new Q.ConstantValue(200),
  shape:new Q.ConeEmitter({radius:.3,angle:.4}),material:new THREE.MeshBasicMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),renderMode:Q.RenderMode.BillBoard});
 ps.emitter.position.set(0,0,0);scene.add(ps.emitter);batch.addSystem(ps);
 let maxN=0;const t0=performance.now();
 for(let i=0;i<90;i++){ps.emitter.updateMatrixWorld?.(true);batch.update(1/60);renderer.render(scene,cam);maxN=Math.max(maxN,ps.particleNum??ps.particles?.length??0)}
 const frameMs=(performance.now()-t0)/90,lit=litPixels(),errs=glErr();
 batch.deleteSystem?.(ps);ps.dispose?.();
 return {ok:maxN>50&&lit>200&&!errs.length,info:{wersja:spec,czastki:maxN,piksele:lit,msNaKlatke:+frameMs.toFixed(2),bledyGL:errs}};
}

async function rapier(){
 const R=(await import('@dimforge/rapier3d-compat')).default;const [,initMs]=await (async()=>{const t=performance.now();await R.init();return [0,performance.now()-t]})();
 const world=new R.World({x:0,y:-9.81,z:0});
 world.createCollider(R.ColliderDesc.cuboid(20,.5,20).setTranslation(0,-.5,0));
 const balls=[];for(let i=0;i<200;i++){const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((i%10)-5,2+Math.floor(i/10)*1.1,(i%7)-3));world.createCollider(R.ColliderDesc.ball(.4).setRestitution(.1),b);balls.push(b)}
 const [,stepMs]=ms(()=>{for(let i=0;i<600;i++)world.step()});
 const ys=balls.map(b=>b.translation().y),minY=Math.min(...ys),asleep=balls.filter(b=>b.isSleeping()).length;
 const hit=world.castRay(new R.Ray({x:0,y:50,z:0},{x:0,y:-1,z:0}),100,true);
 const res={ok:minY>-.05&&hit!==null&&Number.isFinite(stepMs),info:{wersja:R.version(),initMs:+initMs.toFixed(1),msNaKrok200kul:+(stepMs/600).toFixed(3),minY:+minY.toFixed(3),uspione:asleep,promienTrafia:hit?+hit.timeOfImpact.toFixed(2):null}};
 world.free();return res;
}

async function bvh(){
 const B=await import('three-mesh-bvh');
 const geo=new THREE.TorusKnotGeometry(1,.3,400,60);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial());mesh.updateMatrixWorld();
 const rc=new THREE.Raycaster();const rays=[];let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
 for(let i=0;i<1500;i++){const o=new THREE.Vector3(rnd()*6-3,rnd()*6-3,5);rays.push([o,new THREE.Vector3(-o.x*.3+rnd()-.5,-o.y*.3+rnd()-.5,-5).normalize()])}
 const cast=()=>rays.map(([o,d])=>{rc.set(o,d);const h=rc.intersectObject(mesh,false)[0];return h?h.distance:-1});
 const [plain,plainMs]=ms(cast);
 const origRay=THREE.Mesh.prototype.raycast;THREE.BufferGeometry.prototype.computeBoundsTree=B.computeBoundsTree;THREE.BufferGeometry.prototype.disposeBoundsTree=B.disposeBoundsTree;THREE.Mesh.prototype.raycast=B.acceleratedRaycast;
 const [,buildMs]=ms(()=>geo.computeBoundsTree());
 const [fast,bvhMs]=ms(cast);
 let mism=0;for(let i=0;i<plain.length;i++)if(Math.abs(plain[i]-fast[i])>1e-4)mism++;
 const sphere=new THREE.Sphere(new THREE.Vector3(1,0,0),.5),touch=geo.boundsTree.intersectsSphere(sphere);
 geo.disposeBoundsTree();delete THREE.BufferGeometry.prototype.computeBoundsTree;delete THREE.BufferGeometry.prototype.disposeBoundsTree;THREE.Mesh.prototype.raycast=origRay;
 return {ok:mism===0&&bvhMs<plainMs&&typeof touch==='boolean',info:{trojkaty:geo.index.count/3,promienie:rays.length,trafienia:plain.filter(x=>x>=0).length,rozne:mism,msBezBVH:+plainMs.toFixed(1),msBudowaBVH:+buildMs.toFixed(1),msZBVH:+bvhMs.toFixed(1),przyspieszenie:+(plainMs/bvhMs).toFixed(1)}};
}

async function gltfAnim(file,meshopt){
 const L=new GLTFLoader();if(meshopt)L.setMeshoptDecoder(MeshoptDecoder);
 const g=await L.loadAsync('./assets/'+file);
 let skinned=null;g.scene.traverse(o=>{if(o.isSkinnedMesh)skinned=o});
 const clip=g.animations[0],mixer=new THREE.AnimationMixer(g.scene);mixer.clipAction(clip).play();
 const bone=skinned?.skeleton.bones.find(b=>b.name==='tip');const q0=bone?.quaternion.clone();
 mixer.update(1);g.scene.updateMatrixWorld(true);const ang=bone?2*Math.acos(Math.min(1,Math.abs(q0.dot(bone.quaternion))))*180/Math.PI:0;
 const scene=new THREE.Scene();scene.add(new THREE.AmbientLight(0xffffff,2));scene.add(g.scene);renderer.render(scene,cam);const lit=litPixels(),errs=glErr();
 mixer.stopAllAction();g.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});
 return {ok:!!skinned&&!!clip&&ang>20&&lit>50&&!errs.length,info:{plik:file,rozszerzenia:g.parser.json.extensionsUsed||[],klip:clip?.name,dlugoscS:clip&&+clip.duration.toFixed(2),kosci:skinned?.skeleton.bones.length,wierzcholki:skinned?.geometry.attributes.position.count,obrotKosciPo1s:+ang.toFixed(1),piksele:lit,bledyGL:errs}};
}

async function meshoptEncoder(){
 const M=await import('meshoptimizer');await M.MeshoptEncoder.ready;await MeshoptDecoder.ready;
 const geo=new THREE.TorusKnotGeometry(1,.3,200,32),pos=geo.attributes.position.array,n=pos.length/3;
 const raw=new Uint8Array(pos.buffer.slice(0));
 // meshoptimizer 1.x domyślnie koduje w formacie v1, którego dekoder z three r160 nie zna; dla r160 (i dla EXT_meshopt_compression) trzeba wersji 0
 let v1='dekoduje';try{MeshoptDecoder.decodeVertexBuffer(new Uint8Array(n*12),n,12,M.MeshoptEncoder.encodeVertexBuffer(raw,n,12))}catch(e){v1='odrzuca: '+e.message}
 const enc=M.MeshoptEncoder.encodeGltfBuffer(raw,n,12,'ATTRIBUTES',0);
 const out=new Uint8Array(n*12);MeshoptDecoder.decodeVertexBuffer(out,n,12,enc);
 let same=true;for(let i=0;i<raw.length;i++)if(raw[i]!==out[i]){same=false;break}
 const idx=new Uint32Array(geo.index.array),simp=M.MeshoptSimplifier?(await M.MeshoptSimplifier.ready,M.MeshoptSimplifier.simplify(idx,new Float32Array(pos),3,Math.floor(idx.length/4),.01)[0]):null;
 return {ok:same&&enc.length<raw.length,info:{formatV1DomyslnyDekoderR160:v1,formatV0:'bez strat',bajtySurowe:raw.length,bajtyPoKompresji:enc.length,stopien:+(raw.length/enc.length).toFixed(2),dekoderThreeZgodny:same,uproszczenieTrojkatow:simp?[idx.length/3,simp.length/3]:null}};
}

async function ktx2(){
 const L=new KTX2Loader().setTranscoderPath('./node_modules/three/examples/jsm/libs/basis/').detectSupport(renderer);
 const out={};let ok=true;const fmt={};for(const k of Object.keys(THREE))if(/Format$/.test(k)&&typeof THREE[k]==='number')fmt[THREE[k]]=k;
 for(const f of ['sample_uastc_zstd.ktx2','sample_etc1s.ktx2']){
  const t=await L.loadAsync('./assets/'+f);
  const scene=new THREE.Scene(),m=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({map:t}));m.position.y=1;scene.add(m);renderer.render(scene,cam);
  const lit=litPixels(),errs=glErr();out[f]={format:fmt[t.format]||t.format,skompresowana:!!t.isCompressedTexture,mipmapy:t.mipmaps?.length,rozmiar:[t.image.width,t.image.height],piksele:lit,bledyGL:errs};
  ok=ok&&lit>1000&&!errs.length;m.geometry.dispose();m.material.dispose();t.dispose()}
 L.dispose();
 const ext=['WEBGL_compressed_texture_astc','EXT_texture_compression_bptc','WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_etc','WEBGL_compressed_texture_etc1'].filter(e=>gl.getExtension(e));
 return {ok,info:{...out,rozszerzeniaGPU:ext}};
}

const tests={'three.quarks 0.12.1':()=>quarks('three.quarks'),'three.quarks 0.18.0 (najnowsza)':()=>quarks('three.quarks-latest'),'@dimforge/rapier3d-compat':rapier,'three-mesh-bvh':bvh,
 'GLB z Blendera (animacja)':()=>gltfAnim('test-anim.glb',false),'GLB meshopt (EXT_meshopt_compression)':()=>gltfAnim('test-anim-opt.glb',true),'meshoptimizer (koder npm + dekoder three r160)':meshoptEncoder,'KTX2 / Basis Universal':ktx2};
const results={three:THREE.REVISION,gpu,testy:{}};
for(const [name,fn] of Object.entries(tests)){
 try{results.testy[name]=await fn()}catch(e){results.testy[name]={ok:false,blad:String(e&&e.message||e).slice(0,300)}}
}
results.info=renderer.info.memory;window.__compat=results;
