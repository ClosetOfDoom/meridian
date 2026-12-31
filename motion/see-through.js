/* Postać (wróg, mieszkaniec, drapieżnik) między kamerą a bohaterem rozsiewa się w punkty, zamiast zasłaniać walkę. Liczone w pikselu z położenia
   bohatera w widoku kamery: zostaje walec wzdłuż linii wzroku i wszystko tuż przy obiektywie. Postacie obok bohatera, przed nim i dalej za nim z boku
   bez zmian. W rozmowie wyłączone: tam kamera sama pilnuje rozmówcy (motion/talk.js). Materiał jest wspólny dla modelu, więc koszt to kilka działań
   na piksel postaci, bez obiektów i bez kopii materiałów. */
const DONE=new WeakSet(); // nie w userData: clone() kopiuje userData, a onBeforeCompile gubi
export function seeThrough(mat,G){
 if(!mat||DONE.has(mat))return mat;DONE.add(mat);
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey(),hero={value:G.H.pos},on={get value(){return window.F?.talk?0:1}};
 mat.onBeforeCompile=function(sh,r){
  prev?.call(this,sh,r);sh.uniforms.seeHero=hero;sh.uniforms.seeOn=on;
  sh.vertexShader='varying vec3 vSee;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSee=mvPosition.xyz;');
  sh.fragmentShader='uniform vec3 seeHero;uniform float seeOn;varying vec3 vSee;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(seeOn>.5){vec3 sA=(viewMatrix*vec4(seeHero,1.)).xyz+vec3(0.,3.,0.);float sL=max(dot(sA,sA),1.),sT=dot(vSee,sA)/sL,sD=length(vSee-sA*sT),sR=mix(3.5,7.,clamp(sT,0.,1.));
   float sK=sA.z<-6.?(1.-smoothstep(sR*.8,sR*1.5,sD))*(1.-smoothstep(.72,.86,sT)):0.;sK=max(sK,1.-smoothstep(4.,9.,length(vSee)))*.76;
   if(sK>.004&&sK>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)};
 mat.customProgramCacheKey=()=>key+'-przeswit2';mat.needsUpdate=true;return mat}
