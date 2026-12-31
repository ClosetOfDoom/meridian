import * as T from 'three';
import {particleLayer} from './particles.js';
// NOVA: menedżer efektów. Jedna instancja na grę (F.vfx).
// - cząstki: dwie warstwy GPU (addytywna, alfa), stały bufor kołowy, ruch w shaderze;
// - efekty siatkowe (błysk, pierścień uderzeniowy) z puli: stały zestaw obiektów, zero tworzenia geometrii/materiałów w trakcie gry;
// - budżet: liczba aktywnych efektów (najstarszy o najniższym priorytecie ustępuje), mnożnik cząstek wg jakości i odległości od kamery;
// - jedno współdzielone światło punktowe (dodane raz przy starcie: stała liczba świateł = brak rekompilacji shaderów).
export const QUALITY={
 low:{mul:.35,maxFx:12,far:2600,light:false},
 medium:{mul:.65,maxFx:24,far:6000,light:true},
 high:{mul:1,maxFx:40,far:12000,light:true}
};
const flashVert=`varying vec2 vU;uniform float uS;
void main(){vU=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*uS;gl_Position=projectionMatrix*c;}`;
const flashFrag=`varying vec2 vU;uniform float uA,uR,uL;uniform vec3 uC;
void main(){float r=length(vU),a=atan(vU.y,vU.x);
 // bez kierunku: miękka kula z ledwie widocznymi promieniami; z kierunkiem (uL): wąska szczelina światła wzdłuż cięcia
 float rays=(pow(max(0.,cos(a*4.+uR)),24.)*exp(-r*2.6)*.45+pow(max(0.,cos(a*3.-uR*.7)),40.)*exp(-r*3.4)*.3)*(1.-uL);
 vec2 q=vec2(cos(uR)*vU.x+sin(uR)*vU.y,-sin(uR)*vU.x+cos(uR)*vU.y);
 rays+=uL*exp(-abs(q.y)*(26.+44.*abs(q.x)))*exp(-abs(q.x)*2.8)*1.5;
 float g=(exp(-r*r*mix(9.,34.,uL))*1.6+exp(-r*mix(3.5,6.5,uL))*mix(.55,.4,uL));
 vec3 c=mix(uC,vec3(1.,.98,.92),exp(-r*r*30.))*(g+rays*1.2);
 float al=uA*clamp(g+rays,0.,1.)*(1.-smoothstep(.8,1.,r));if(al<.003)discard;
 gl_FragColor=vec4(c*uA,al);}`;
const ringVert=`varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const ringFrag=`varying vec2 vU;uniform float uA,uK,uT;uniform vec3 uC;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vU),a=atan(vU.y,vU.x);
 float n=vn(vec2(a*6.,uT*3.))*.5+vn(vec2(a*17.,uT*5.))*.5;
 float w=.035+.05*(1.-uK);
 float band=exp(-abs(r-uK*(.92+.08*n))/w);
 float inner=exp(-abs(r-uK*.8)/(w*2.5))*.35*n;
 float al=uA*(band+inner)*(1.-uK)*(1.-smoothstep(.95,1.,r));if(al<.003)discard;
 gl_FragColor=vec4(mix(uC,vec3(1.,.96,.85),band*.6)*al*1.6,al);}`;
export function vfxManager(G,{quality='high'}={}){
 const {scene,camera,renderer}=G;
 let Q=QUALITY[quality]||QUALITY.high,qName=quality;
 const add=particleLayer(scene,{limit:6144,additive:true,name:'NovaSparks'});
 const dust=particleLayer(scene,{limit:3072,additive:false,name:'NovaDust'});
 const light=new T.PointLight(0xffb050,0,0,2);light.name='NovaLight';scene.add(light);
 let lightT=0,lightLife=0,lightPeak=0,lightHold=null;
 const quad=new T.PlaneGeometry(2,2),ringGeo=new T.RingGeometry(.02,1,72,1);
 const pools={flash:[],ring:[]},active=[];
 const mk={
  flash(){const m=new T.Mesh(quad,new T.ShaderMaterial({uniforms:{uA:{value:0},uS:{value:1},uR:{value:0},uL:{value:0},uC:{value:new T.Color()}},vertexShader:flashVert,fragmentShader:flashFrag,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,toneMapped:false}));m.frustumCulled=false;m.renderOrder=9;m.name='NovaFlash';return m},
  ring(){const m=new T.Mesh(ringGeo,new T.ShaderMaterial({uniforms:{uA:{value:0},uK:{value:0},uT:{value:0},uC:{value:new T.Color()}},vertexShader:ringVert,fragmentShader:ringFrag,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));m.frustumCulled=false;m.renderOrder=8;m.name='NovaRing';return m}
 };
 const POOL_MAX=24;
 let created=0;
 // obiekt z puli zostaje w scenie (ukryty), więc audit/leaks nie widzi geometrii poza sceną; nadmiar ponad POOL_MAX jest usuwany
 function take(kind){const m=pools[kind].pop()||(created++,mk[kind]());if(m.parent!==scene){m.userData.vfxPool=1;scene.add(m)}m.visible=true;return m}
 function give(kind,m){m.visible=false;if(pools[kind].length<POOL_MAX)pools[kind].push(m);else{m.removeFromParent();m.material.dispose();created--}}
 const tmp=new T.Vector3();
 // 0..1: jak mocno pokazać efekt w tym miejscu (odległość od kamery, jakość)
 function lod(p){const d=camera.position.distanceTo(p);return Math.max(0,1-d/Q.far)}
 function admit(prio){
  if(active.length<Q.maxFx)return true;
  let w=-1,wp=1e9,wt=-1;
  for(let i=0;i<active.length;i++){const f=active[i];if(f.prio<wp||f.prio===wp&&f.t>wt){w=i;wp=f.prio;wt=f.t}}
  if(wp>prio)return false;
  kill(w);return true
 }
 function kill(i){const f=active[i];active.splice(i,1);give(f.kind,f.m)}
 function flash(p,{size=6,life=.12,color=0xffc060,prio=1,rot=Math.random()*6.3,dir=null}={}){
  if(lod(p)<=0&&prio<2)return null;if(!admit(prio))return null;
  // COMBAT2: błysk zajmuje najwyżej ok. 1/3 wysokości kadru (nie zasłania bohatera ani celu) i słucha suwaka błysków
  const vf=window.F?.vol?.f??1;if(vf<=.02)return null;size=Math.min(size,camera.position.distanceTo(p)*.2);const amp=.25+.75*vf;
  const m=take('flash');m.position.copy(p);const u=m.material.uniforms;if(dir){tmp.copy(dir).transformDirection(camera.matrixWorldInverse);rot=Math.atan2(tmp.y,tmp.x)}u.uL.value=dir?1:0;u.uC.value.set(color);u.uR.value=rot;u.uS.value=size;u.uA.value=amp;
  const f={kind:'flash',m,t:0,life,prio,size,update(k){u.uA.value=amp*(1-k)*(1-k);u.uS.value=size*(.75+.5*Math.sqrt(k))}};active.push(f);return f
 }
 function ring(p,normal,{size=20,life=.35,color=0xffa040,prio=1}={}){
  if(lod(p)<=0&&prio<2)return null;if(!admit(prio))return null;
  const m=take('ring');m.position.copy(p);m.quaternion.setFromUnitVectors(tmp.set(0,0,1),normal);m.scale.setScalar(size);
  const u=m.material.uniforms;u.uC.value.set(color);u.uA.value=1;u.uK.value=0;
  const f={kind:'ring',m,t:0,life,prio,update(k,t){u.uK.value=1-(1-k)*(1-k)*(1-k);u.uT.value=t;u.uA.value=1}};active.push(f);return f
 }
 // impuls światła: najjaśniejszy wygrywa, gaśnie wykładniczo
 function pulse(p,{intensity=6,distance=120,color=0xffb050,life=.18}={}){
  if(!Q.light)return;intensity*=.3+.7*(window.F?.vol?.f??1);
  if(intensity<lightPeak*(1-lightT/Math.max(lightLife,1e-3)))return;
  light.position.copy(p);light.color.set(color);light.distance=distance;lightPeak=intensity;lightLife=life;lightT=0
 }
 // stałe światło (ładowanie): ustawiane co klatkę, null = koniec
 function hold(p,intensity,distance,color){lightHold=p?{p:p.clone?p.clone():p,intensity,distance,color}:null}
 // emisja ze skalowaniem budżetu (n = liczba przy jakości high i bliskiej kamerze)
 function count(n,p,min=0){return Math.max(min,Math.round(n*Q.mul*(p?Math.max(.15,lod(p)):1)))}
 let time=0;
 function update(dt){
  if(!(dt>=0))return;time+=dt;
  const sz=renderer.getDrawingBufferSize(tmp2);
  add.update(dt,sz.x,sz.y);dust.update(dt,sz.x,sz.y);
  for(let i=active.length-1;i>=0;i--){const f=active[i];f.t+=dt;const k=Math.min(1,f.t/f.life);f.update(k,time);if(k>=1)kill(i)}
  if(lightHold){light.position.copy(lightHold.p);light.intensity=lightHold.intensity;light.distance=lightHold.distance;light.color.set(lightHold.color)}
  else{lightT+=dt;const k=lightLife?Math.min(1,lightT/lightLife):1;light.intensity=lightPeak*(1-k)*(1-k);if(k>=1)lightPeak=0}
 }
 const tmp2=new T.Vector2();
 function setQuality(q){if(QUALITY[q]){Q=QUALITY[q];qName=q}}
 function clear(){while(active.length)kill(active.length-1);add.clear();dust.clear();light.intensity=0;lightPeak=0;lightHold=null}
 function dispose(){clear();for(const k in pools){for(const m of pools[k]){m.removeFromParent();m.material.dispose()}pools[k].length=0}quad.dispose();ringGeo.dispose();add.dispose();dust.dispose();light.removeFromParent();light.dispose?.()}
 // rozgrzewka shaderów: kompilacja programów VFX przy starcie zamiast hitchu przy pierwszym ciosie
 // grow=false (ponowna rozgrzewka z motion/warmup.js): bez dokładania obiektów do puli - liczba obiektów VFX w scenie zależy tylko od użycia
 function prewarm(extra=[],grow=true){
  if(grow)for(const k of ['flash','ring'])for(let i=0;i<2;i++)if(pools[k].length<2){pools[k].push(mk[k]());created++}
  const objs=[add.mesh,dust.mesh,...pools.flash,...pools.ring,...extra],keep=objs.map(o=>[o.parent,o.visible]),warm=new T.Scene();
  for(const o of objs){warm.add(o);o.visible=true}
  // PERF: klucz programu zależy od świateł sceny i celu rysowania (bufor composera: liniowo, bez tone mappingu) - inaczej program
  // skompilowany tutaj nie pasuje do rysowania i gra i tak kompiluje go w klatce pierwszego ciosu
  const rt=renderer.getRenderTarget();
  try{renderer.setRenderTarget(G.composer?.readBuffer||null);renderer.compile(warm,camera,scene)}finally{renderer.setRenderTarget(rt);objs.forEach((o,i)=>{const [p,v]=keep[i];if(p)p.add(o);else o.removeFromParent();o.visible=v})}
 }
 function stats(){return {active:active.length,pooled:pools.flash.length+pools.ring.length,created,quality:qName,sparks:add.emitted,dust:dust.emitted,light:+light.intensity.toFixed(2)}}
 return {add,dust,flash,ring,pulse,hold,count,lod,update,clear,dispose,stats,prewarm,setQuality,get quality(){return qName},get Q(){return Q},light,get time(){return time}}
}
