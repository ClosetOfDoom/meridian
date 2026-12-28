// ODBICIE ŚWIETLNE: zamrożona poza bohatera zostawiona na drodze szybkiego ruchu (krok słoneczny, mrugnięcie bojowe, szarża).
// Zamiast kapsuł: te same siatki skóry co bohater, z kopią macierzy kości z chwili zrzutu. Stała pula POOL odbić, więc nic nie rośnie w walce.
import * as T from 'three';
import {gfx} from '../gfx.js';
const POOL=10,LIFE=.42;
const mat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,uniforms:{uK:{value:0},uC:{value:new T.Color(0xffb347)}},
 vertexShader:`varying vec3 vN,vV;
 #include <common>
 #include <skinning_pars_vertex>
 #include <logdepthbuf_pars_vertex>
 void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;vN=normalize(normalMatrix*objectNormal);vV=normalize(-mvPosition.xyz);
  #include <logdepthbuf_vertex>
 }`,
 // rąbek świeci, środek prawie przezroczysty: widać sylwetkę i cel za nią
 fragmentShader:`uniform float uK;uniform vec3 uC;varying vec3 vN,vV;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  float r=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);vec3 c=mix(uC,vec3(1.,.93,.74),r*.6);gl_FragColor=vec4(c*(.10+1.15*r)*uK,1.);}`});
export function afterimage(G){
 const {scene,heroRoot}=G,pool=[],inv=new T.Matrix4(),off=new T.Matrix4(),one=new T.Vector3();let src=null,head=0;
 function sources(){const l=[];G.heroModel?.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&o.material&&!o.material.transparent)l.push(o)});return l}
 function make(){const m=mat(),g=new T.Group();g.name='Odbicie';g.visible=false;g.matrixAutoUpdate=false;const parts=[];
  for(const s of src){const q=new T.SkinnedMesh(s.geometry,m),sk=new T.Skeleton(s.skeleton.bones,s.skeleton.boneInverses);sk.computeBoneTexture();sk.update=()=>{};
   q.bindMode=s.bindMode;q.bindMatrix.copy(s.bindMatrix);q.bindMatrixInverse.copy(s.bindMatrixInverse);q.skeleton=sk;q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false;q.renderOrder=12;q.updateMatrixWorld=()=>{};g.add(q);parts.push([s,q])}
  scene.add(g);return {g,m,parts,t:0}}
 // cała pula od razu, żeby pierwszy unik nie kompilował shadera i nie zakładał tekstur kości w środku walki
 function build(){if(src)return true;if(!G.heroModel)return false;src=sources();if(!src.length){src=null;return false}for(let i=0;i<POOL;i++)pool.push(make());window.F?.warm?.add?.(pool[0].g);return true}
 // p, q: przesunięcie odbicia względem obecnego miejsca bohatera (świat)
 function drop(p=null,quat=null){
  if(!build())return;
  heroRoot.updateWorldMatrix(true,true);const e=pool[head++%POOL];
  if(p){off.compose(p,quat||heroRoot.quaternion,one.copy(heroRoot.scale)).multiply(inv.copy(heroRoot.matrixWorld).invert())}else off.identity();
  for(const [s,q] of e.parts){s.skeleton.update();q.skeleton.boneMatrices.set(s.skeleton.boneMatrices);q.skeleton.boneTexture.needsUpdate=true;q.matrixWorld.copy(s.matrixWorld).premultiply(off);
   // przyczepiona skóra: kości są w świecie, więc przesuwamy także powrót z układu wiązania
   q.bindMatrixInverse.copy(s.bindMode==='attached'?inv.copy(s.matrixWorld).invert():s.bindMatrixInverse)}
  e.t=LIFE;e.g.visible=true}
 function update(dt){if(!src)build();const k=gfx.motion===undefined?1:.55+.45*gfx.motion;for(const e of pool){if(e.t<=0)continue;e.t-=dt;if(e.t<=0){e.g.visible=false;continue}const x=e.t/LIFE;e.m.uniforms.uK.value=x*x*.85*k}}
 const clear=()=>{for(const e of pool){e.t=0;e.g.visible=false}};
 return {drop,update,clear,pool,get live(){return pool.filter(e=>e.t>0).length}}}
