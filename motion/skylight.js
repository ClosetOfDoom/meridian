// Światło otoczenia z nieba planety (IBL): kopuła z barwą horyzontu, zenitu, gruntu i tarczą słońca w sześciu ścianach 256 px, przefiltrowana przez PMREM
// do tego samego celu. Liczone od nowa tylko po wyraźnej zmianie (planeta, wysokość, pora, obrót „góry”), najwyżej 4 razy na sekundę. W kosmosie zostaje
// dawne studio (RoomEnvironment); przy zniżaniu oba mieszają się w kopule, więc nie ma skoku. Rozmiar jak dawniej = te same programy materiałów.
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RL} from './relief.js';
export const SKY={env:1,k:1,on:true,n:0,ms:0,max:0,w:0,apply(){}};
// barwa gruntu odbitego od dołu
const GROUND={NEMEA:[.15,.17,.08],ZIELONA:[.15,.18,.09],SARGA:[.25,.19,.165],PIASKOWA:[.34,.15,.07],VELIN:[.17,.17,.15],LODOWA:[.50,.56,.64]};
export function skylight(G){
 const {scene,renderer}=G,room=scene.environment,V=()=>new T.Vector3();
 const half={type:T.HalfFloatType,generateMipmaps:false,magFilter:T.LinearFilter,minFilter:T.LinearFilter};
 const studio=new T.WebGLCubeRenderTarget(128,{...half,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cube=new T.WebGLCubeRenderTarget(256,half);
 const u={studio:{value:studio.texture},up:{value:V()},sun:{value:V()},air:{value:new T.Color()},ground:{value:V()},w:{value:0},day:{value:0},dusk:{value:0}};
 const dome=new T.Scene(),ball=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform samplerCube studio;uniform vec3 up,sun,air,ground;uniform float w,day,dusk;
  void main(){vec3 D=normalize(d);float e=dot(D,up),s=max(0.,dot(D,sun));
   vec3 warm=mix(vec3(1.,.95,.84),vec3(1.,.50,.20),dusk);
   vec3 sky=mix(air*1.25,air*vec3(.52,.72,1.05),pow(clamp(e,0.,1.),.5));
   sky+=day*warm*(.35*pow(s,6.)+1.6*pow(s,48.)+22.*smoothstep(.992,.998,s))*smoothstep(-.12,.02,e);
   vec3 low=ground*(.10+.95*day)*mix(vec3(1.),warm,.5);
   sky=mix(sky,low,smoothstep(.02,-.22,e));
   // złoto i czerń bohatera mają zostać czytelne: niebo częściowo odbarwione, a światła studia zostają w tle jako punkty połysku
   vec3 st=textureLod(studio,vec3(-D.x,D.yz),2.).rgb;sky=mix(vec3(dot(sky,vec3(.3,.59,.11))),sky,.62);
   gl_FragColor=vec4(mix(st,sky*.72+st*.45,w),1.);}`}));
 ball.frustumCulled=false;dome.add(ball);
 const eye=new T.CubeCamera(.1,10,cube);dome.add(eye);const pm=new T.PMREMGenerator(renderer);let env=null,last=0;
 const was={pl:null,w:0,day:0,dusk:0,up:V(),sun:V()};
 function bake(){const t=performance.now();eye.update(renderer,dome);env=pm.fromCubemap(cube.texture,env);SKY.n++;SKY.ms=performance.now()-t;if(SKY.n>1)SKY.max=Math.max(SKY.max,SKY.ms)}
 SKY.warm=()=>{ // po starcie: studio w kostce i pierwsze przeliczenie (kompilacja filtrów PMREM), zanim bohater doleci do planety
  if(env)return;const r=new RoomEnvironment();const c=new T.CubeCamera(.1,100,studio);r.add(c);c.update(renderer,r);r.dispose();u.up.value.set(0,1,0);u.sun.value.copy(G.sunDir);u.w.value=0;bake()};
 SKY.apply=()=>{const use=SKY.on&&SKY.k>0&&SKY.w>0&&env,x=!SKY.env?null:use?env.texture:room;if(scene.environment!==x)scene.environment=x};
 // a: widok światła dnia z daylight.js (null = kosmos), d: jego uniformy
 SKY.tick=(a,d,now)=>{
  const w=a?a.fade:0;SKY.w=w<.04?0:w;
  if(SKY.w>0&&SKY.on&&SKY.k>0){
   const day=d.day.value,dusk=d.dusk.value;
   if((was.pl!==a.name||Math.abs(was.w-w)>.12||w===1&&was.w!==1||Math.abs(was.day-day)>.05||Math.abs(was.dusk-dusk)>.08||was.up.dot(d.axis.value)<.995||was.sun.dot(d.sun.value)<.998)&&(was.pl!==a.name||Math.abs(now-last)>.25)){
    last=now;was.pl=a.name;was.w=w;was.day=day;was.dusk=dusk;was.up.copy(d.axis.value);was.sun.copy(d.sun.value);
    u.up.value.copy(was.up);u.sun.value.copy(was.sun);u.air.value.copy(d.air.value);u.ground.value.set(...(GROUND[a.name]||[.2,.2,.2]));u.w.value=w;u.day.value=day;u.dusk.value=dusk;
    SKY.warm();bake()}
   RL.sky.value.copy(d.air.value).multiplyScalar(1.1)
  }else RL.sky.value.setRGB(.10,.12,.18);
  SKY.apply()};
 return SKY
}
