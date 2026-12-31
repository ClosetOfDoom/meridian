/* STUDIO STWORZEŃ – rodzina latająca: podniebne płaszczki (motion/aerie.js) z prawdziwym szkieletem skrzydeł (tools/blender/flyer_build.py).
   Sześć budów, po jednej na świat (własny obrys skrzydeł, grzebień, ogon i malowanie), wspólny szkielet i klipy. Tu jest tylko ciało: klipy, przechył w zakręcie, LOD, materiał.
   Kto, kiedy i gdzie leci, atakuje i ginie, decyduje motion/aerie.js i motion/deaths.js. Bez pliku GLB zostają dawne płaszczki proceduralne. */
import * as T from 'three';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {alive} from './relief.js';
export const FLYERS=Object.fromEntries(['las','nemea','pustynia','sarga','lod','velin'].map(k=>['flyer_'+k,`assets/forge/flyer_${k}/flyer_${k}.glb`]));
// barwy są w teksturach każdej budowy; glow: światło znaków
export const FLOCK={
 ZIELONA:{form:'flyer_las',glow:[.25,1,.6]},
 NEMEA:{form:'flyer_nemea',glow:[.15,1.1,.9]},
 PIASKOWA:{form:'flyer_pustynia',glow:[1,.6,.18]},
 SARGA:{form:'flyer_sarga',glow:[1.7,.5,.07]},
 LODOWA:{form:'flyer_lod',glow:[.35,.85,1.1]},
 VELIN:{form:'flyer_velin',glow:[.9,.6,1.3]}};
// pięć osobników nad osadą: wielkość, głowa i ogon, odcień, siwizna; ostatni (zawsze spokojny) jest młody
const OSOBNIK=[{sc:1.03,glowa:1.02,ogon:1.12,barwa:[1,1,1],siwy:0},{sc:.93,glowa:1,ogon:.92,barwa:[1.22,.9,.74],siwy:0},{sc:1.07,glowa:.96,ogon:1.04,barwa:[.94,.92,.9],siwy:.5},{sc:.96,glowa:1.04,ogon:1.2,barwa:[.78,.96,1.16],siwy:.08},{sc:.8,glowa:1.26,ogon:.76,barwa:[1.16,1.14,.98],siwy:.15,mlody:true}],land0=n=>Object.keys(FLOCK).indexOf(n)+1;
const LOOPS=new Set(['fly','glide','hover','flee','dive','perch','lie']),DIST=[75,190],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function flyer(G,gltf,form){
 const src=gltf.scene,clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a])),free=[];let made=0,mat0=null;
 src.traverse(o=>{if(o.isMesh){mat0??=o.material;o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.frustumCulled=false;o.castShadow=false;o.visible=o.name==='body0'}});
 for(const k of ['map','normalMap','emissiveMap'])mat0[k].anisotropy=4;
 function skin(){
  const m=new T.MeshToonMaterial({map:mat0.map,normalMap:mat0.normalMap,emissiveMap:mat0.emissiveMap,emissive:0xffffff,gradientMap:G.toonGrad,side:T.DoubleSide,alphaHash:true}),
   u=m.userData.u={uMix:{value:new T.Matrix3()},uGlow:{value:new T.Vector3()},uFoe:{value:0},uWarn:{value:0},uPlam:{value:new T.Vector2()},uRana:{value:new T.Vector4()}};
  m.customProgramCacheKey=()=>'latacz';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   s.vertexShader='varying float vBok;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBok=position.x;');
   s.fragmentShader='varying float vBok;uniform mat3 uMix;uniform vec3 uGlow;uniform float uFoe,uWarn;uniform vec2 uPlam;uniform vec4 uRana;\nfloat h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*40.);}\nfloat n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=uMix*diffuseColor.rgb;
 // osobnik: cętki i łaty w swoim układzie, blizna: wyrwany kawałek błony na jednym skrzydle (uRana: strona, miejsce, szerokość, głębokość)
 {float pl=smoothstep(.55,.63,n2(vMapUv*vec2(11.,15.)+uPlam.x)+.12*n2(vMapUv*70.+uPlam.x));diffuseColor.rgb*=1.+pl*uPlam.y;
  if(vMapUv.y>.497&&vBok*uRana.x>0.){float a=(.996-vMapUv.y)/.5,q=abs(vMapUv.x-uRana.y+.004*sin(a*60.))/uRana.z;if(a>1.-uRana.w*(1.-q))discard;}}
 // wrogość: ciało zostaje w barwach gatunku; czerwienią się tylko skraj błony, przednia krawędź skrzydła, grzebień, oczy i znaki (w zapowiedzi pas skraju się poszerza i pulsuje) (podział atlasu: RECT w flyer_build.py)
 float sv=(.996-vMapUv.y)/.5,skraj=vMapUv.y>.497?smoothstep(.9-.34*uWarn,.985,sv+.03*sin(vMapUv.x*70.)):0.,oko=step(.612,vMapUv.x)*step(vMapUv.x,.782)*step(.318,vMapUv.y)*step(vMapUv.y,.488);
 if(vMapUv.x>.612&&vMapUv.x<.772&&vMapUv.y<.3)skraj=smoothstep(.2-.06*uWarn,.09,vMapUv.y);skraj*=uFoe;oko*=uFoe;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.035,.02),max(skraj*.92,oko*.8));`)
    .replace('#include <emissivemap_fragment>',`
 vec3 zn=texture2D(emissiveMap,vEmissiveMapUv).rgb;float znak=max(zn.r,max(zn.g,zn.b)),skos=1.-saturate(abs(dot(normal,normalize(vViewPosition))));
 float jas=dot(diffuseColor.rgb,vec3(.3,.5,.2));totalEmissiveRadiance=diffuseColor.rgb*(.3+.35*smoothstep(.55,.95,skos))*(1.-.72*smoothstep(.25,.75,jas))+mix(uGlow,vec3(1.5,.2,.05),uFoe)*znak*(1.+2.6*uWarn)+vec3(1.,.09,.03)*(skraj*(.22+1.5*uWarn)+oko*(1.1+1.4*uWarn)+uWarn*.4*skos*skos*skos);`)
    // błona pod słońce: światło przechodzi przez skrzydło i niesie jego barwę
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 if(vMapUv.y>.497)reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.3*saturate(-dot(normal,directionalLights[0].direction));
 #endif`)};
  return alive(m)}
 function make(){
  made++;const root=new T.Group(),obj=skClone(src),mat=skin(),lod=[],bones={};obj.traverse(o=>{if(o.isMesh){o.material=mat;lod[+o.name.slice(4)]=o}if(o.isBone)bones[o.name]=o});root.add(obj);root.name='latacz';
  const mixer=new T.AnimationMixer(obj),act={};for(const [n,c] of Object.entries(clips)){const a=act[n]=mixer.clipAction(c);if(!LOOPS.has(n)){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}}
  const i={form,root,obj,mat,lod,bones,mixer,act,level:0,st:'',busy:0,roll:0,yaw:null,acc:0,skip:0,life:0,u:mat.userData.u};
  i.play=(n,fade=.25,rate=1,at=0)=>{const a=act[n];a.setEffectiveTimeScale(rate);if(i.st===n)return a;const old=act[i.st];a.reset();a.time=at*clips[n].duration;a.setEffectiveTimeScale(rate).setEffectiveWeight(1).play();if(old){if(fade>0)old.crossFadeTo(a,fade,false);else old.stop()}i.st=n;return a};
  return i}
 function take(land,nr=0){
  const D=FLOCK[land]||Object.values(FLOCK).find(f=>f.form===form),i=free.pop()||make();i.mixer.stopAllAction();i.st='';i.busy=i.roll=i.acc=i.life=0;i.yaw=null;i.mat.opacity=1;
  const q=OSOBNIK[nr%5],r=n=>{const v=Math.sin((nr+1)*12.9898+land0(land)*7.13+n*78.233)*43758.5453;return v-Math.floor(v)},g=q.siwy,[a,b2,c]=q.barwa;
  i.u.uMix.value.set(a*(1-g*.7),a*g*.55,a*g*.15, b2*g*.3,b2*(1-g*.45),b2*g*.15, c*g*.3,c*g*.55,c*(1-g*.85));i.u.uPlam.value.set(r(1)*40,(r(2)<.5?-1:1)*(.18+.22*r(3)));i.u.uRana.value.set(r(4)<.5?-1:1,q.mlody?-9:.25+.55*r(5),.014+.018*r(6),q.mlody?0:.2+.3*r(7));i.tempo=q.mlody?1.18:.92+.16*r(8);i.szyb=.34+.2*r(9);i.u.uGlow.value.set(...D.glow);i.u.uFoe.value=i.u.uWarn.value=0;
  for(const [n,b] of Object.entries(i.bones)){const k=n.replace(/_[LR]$/,'');b.scale.setScalar(k==='Head'?q.glowa:k==='Tail1'?q.ogon:k==='FinB'?1+.1*(r(10)-.5):k==='FinC'?1+.14*(r(11)-.5):1)}
  i.sc=q.sc
  i.root.position.set(0,0,0);i.root.rotation.set(0,0,0);return i}
 function give(i){i.root.removeFromParent();free.push(i)}
 const f=new T.Vector3();
 /* o: płaszczka z aerie.js; speed: prędkość lotu (j./s), D: odległość od kamery */
 function step(i,o,dt,speed,D,climb){
  const c=o.dth,u=i.u,id=o.i;i.life+=dt;
  if(o.hp<=0){if(c?.on)i.play('lie',.35);else i.play('death',.12);u.uWarn.value*=Math.exp(-dt*3);u.uFoe.value*=Math.exp(-dt*.5);i.roll*=Math.exp(-dt*5)}
  else{
   if(!i.st)i.play('fly',0,1,id*.23%1);
   i.busy-=dt;const warn=o.mode==='warn',dive=o.mode==='dive';
   if(dive){i.busy=0;i.play('dive',.12)}
   else if(warn){if(i.st!=='warn'){i.busy=0;i.play('warn',.1)}}
   else if(i.busy>0);
   else if(o.sit==='siad')i.play('perch',.3);
   else if(o.sit==='siada')i.play('land',.22);
   else if(o.away>0||speed>50)i.play('flee',.25);
   else if(speed<11)i.play('hover',.3);
   else{ // kilka machnięć, potem szybowanie; w górę zawsze macha
    const w=(i.life*.16+id*.37)%1,g=climb<4&&w>(i.szyb||.42);i.play(g?'glide':'fly',g?.6:.35,(g?1:1.05+clamp(climb*.03,-.2,.45))*(i.tempo||1))}
   u.uFoe.value+=((o.hostile?1:0)-u.uFoe.value)*(1-Math.exp(-dt*3));u.uWarn.value=warn?.55+.45*Math.sin(o.t*23):u.uWarn.value*Math.exp(-dt*6);
   // przechył do wnętrza zakrętu
   f.set(0,0,1).applyQuaternion(o.m.quaternion);const y=Math.atan2(f.x,f.z),r=i.yaw===null||dt<=0?0:Math.atan2(Math.sin(y-i.yaw),Math.cos(y-i.yaw))/dt;i.yaw=y;i.roll+=((o.sit==='siad'?0:clamp(-r*1.05,-.85,.85))-i.roll)*(1-Math.exp(-dt*3.2));
  }
  i.root.rotation.z=i.roll+(o.imp?.roll||0);if(o.imp)i.root.rotation.x=o.imp.pitch; // zachwianie po trafieniu (motion/aerie.js)
  let lv=i.level;lv=D<DIST[0]*(lv>0?.92:1.08)?0:D<DIST[1]*(lv>1?.92:1.08)?1:2;if(lv!==i.level||i.lod[lv].visible===false){i.level=lv;i.lod.forEach((m,k)=>m.visible=k===lv)}
  i.acc+=dt;if(D>260&&++i.skip%3)return;i.mixer.update(i.acc);i.acc=0}
 function hit(i,left){i.busy=.42;i.st==='hitL'||i.st==='hitR'?i.act[i.st].reset().play():0;i.play(left?'hitL':'hitR',.06)}
 const once=(i,n,fade)=>{i.busy=clips[n].duration-.08;i.play(n,fade)};
 return {scene:gltf.scene,take,give,step,hit,once,clips,get made(){return made},get free(){return free.length},get spare(){return free.map(i=>i.root)},stock(n){if(made<n)free.push(make())}}
}
