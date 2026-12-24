// ZIELONA2: rekwizyty planet (assets/p_*.glb, po 4000 trójkątów, sektory InstancedMesh w b.grp) rysowane były w pełnej geometrii
// aż po horyzont – 3/4 trójkątów klatki w dżungli. Sektory dostają lekką geometrię (assets/forge/prop_lod, 420–900 trójkątów),
// a egzemplarze bliżej niż NEAR od bohatera rysuje osobna partia z pełną geometrią. Podział robi shader (wspólny promień),
// z ditheringiem w pasie BAND, więc macierze sektorów (niszczenie rekwizytów, cięcie planety) i kolizje zostają bez zmian.
import * as T from 'three';
export const NEAR=430,BAND=45,CAP=64,STEP=60;
const V=()=>new T.Vector3();
// full: true = partia bliska, false = sektor z lekką geometrią
export function split(mat,u,full){
 mat.onBeforeCompile=sh=>{
  sh.uniforms.uPropEye=u.eye;sh.uniforms.uPropR=u.r;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uPropEye;uniform float uPropR;varying float vPropF;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vPropF=1.;
   #ifdef USE_INSTANCING
   if(uPropR>0.){float pd=distance(instanceMatrix[3].xyz,uPropEye);vPropF=${full?`1.-smoothstep(uPropR-${BAND}.,uPropR,pd)`:`smoothstep(uPropR-${BAND}.,uPropR,pd)`};if(vPropF<=0.)transformed*=0.;}
   #endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPropF;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   {float pg=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(${full?'pg>=vPropF':'1.-pg>vPropF'})discard;}`)
 };
 mat.__key='prop-lod-'+(full?'near':'far');mat.customProgramCacheKey=()=>mat.__key;
 return mat
}
export function propLod(b,scene){
 const u={eye:{value:V()},r:{value:0}},group=new T.Group(),kinds=[],last=V().setScalar(1e9),m=new T.Matrix4();
 group.name='propNear';group.visible=false;scene.add(group);let seen=-1;const at=V(); // b.off: planeta przesunięta chwytem, macierze sektorów zostają w układzie z budowy
 // sektory jednego rodzaju + ich pełna geometria
 function add(geo,mat,sectors,name){
  const o=new T.InstancedMesh(geo,mat,CAP);o.name='prop_'+name;o.count=0;o.frustumCulled=false;o.matrixAutoUpdate=false;group.add(o);kinds.push({o,sectors})
 }
 function update(eye,on){if(b.off){eye=at.copy(eye).sub(b.off);group.position.copy(b.off)}
  on=on&&kinds.length>0;group.visible=on;
  if(!on){u.r.value=0;last.setScalar(1e9);return}
  u.r.value=NEAR;u.eye.value.copy(eye);
  let ver=0;for(const k of kinds)for(const s of k.sectors)ver+=s.instanceMatrix.version;
  if(ver===seen&&last.distanceTo(eye)<STEP)return;
  seen=ver;last.copy(eye);const R2=(NEAR+STEP+8)**2;
  for(const {o,sectors} of kinds){
   let n=0;
   for(const s of sectors){const a=s.instanceMatrix.array;
    for(let i=0,e=s.count*16;i<e&&n<CAP;i+=16){const x=a[i+12]-eye.x,y=a[i+13]-eye.y,z=a[i+14]-eye.z;
     if(x*x+y*y+z*z<R2&&a[i+15]&&(a[i+5]||a[i+4]||a[i+6])){m.fromArray(a,i);o.setMatrixAt(n++,m)}}}
   o.count=n;o.instanceMatrix.needsUpdate=true
  }
 }
 return {u,group,add,update,get near(){return kinds.map(k=>[k.o.name,k.o.count])}}
}
