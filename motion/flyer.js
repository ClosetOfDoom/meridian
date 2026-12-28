/* STUDIO STWORZEŃ – rodzina latająca: podniebne płaszczki (motion/aerie.js) z prawdziwym szkieletem skrzydeł (tools/blender/flyer_build.py).
   Trzy budowy, każda na dwa światy; drugi świat pary różni się proporcjami kości, barwą i światłem. Tu jest tylko ciało: klipy, przechył w zakręcie, LOD, materiał.
   Kto, kiedy i gdzie leci, atakuje i ginie, decyduje motion/aerie.js i motion/deaths.js. Bez pliku GLB zostają dawne płaszczki proceduralne. */
import * as T from 'three';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {alive} from './relief.js';
export const FLYERS={flyer_las:'assets/forge/flyer_las/flyer_las.glb',flyer_pustynia:'assets/forge/flyer_pustynia/flyer_pustynia.glb',flyer_lod:'assets/forge/flyer_lod/flyer_lod.glb'};
// mix: wiersze macierzy barwy (r, g, b z tekstury -> barwa na tym świecie), glow: światło znaków, bones: proporcje
export const FLOCK={
 ZIELONA:{form:'flyer_las',mix:[1,0,0, 0,1,0, 0,0,1],glow:[.25,1,.6],bones:{}},
 NEMEA:{form:'flyer_las',mix:[.62,.42,0, .30,.16,.12, .1,.62,.55],glow:[.95,.25,1],bones:{Tail1:1.3,FinB:1.16,FinC:1.2,Head:1.08}},
 PIASKOWA:{form:'flyer_pustynia',mix:[1,0,0, 0,1,0, 0,0,1],glow:[1,.6,.18],bones:{}},
 SARGA:{form:'flyer_pustynia',mix:[.42,.06,0, .2,.2,0, .14,.2,.12],glow:[1.7,.42,.05],bones:{Head:1.24,Fore:.9,Tail1:.84,FinT:1.18}},
 LODOWA:{form:'flyer_lod',mix:[1,0,0, 0,1,0, 0,0,1],glow:[.35,.85,1.1],bones:{}},
 VELIN:{form:'flyer_lod',mix:[.5,0,.36, 0,.62,.1, .1,.1,.95],glow:[.75,.4,1.3],bones:{Tail1:1.28,FinA:1.1,Neck:1.18}}};
const LOOPS=new Set(['fly','glide','hover','flee','dive','perch','lie']),DIST=[75,190],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function flyer(G,gltf,form){
 const src=gltf.scene,clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a])),free=[];let made=0,mat0=null;
 src.traverse(o=>{if(o.isMesh){mat0??=o.material;o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.frustumCulled=false;o.castShadow=false;o.visible=o.name==='body0'}});
 for(const k of ['map','normalMap','emissiveMap'])mat0[k].anisotropy=4;
 function skin(){
  const m=new T.MeshToonMaterial({map:mat0.map,normalMap:mat0.normalMap,emissiveMap:mat0.emissiveMap,emissive:0xffffff,gradientMap:G.toonGrad,side:T.DoubleSide,alphaHash:true}),
   u=m.userData.u={uMix:{value:new T.Matrix3()},uGlow:{value:new T.Vector3()},uFoe:{value:0},uWarn:{value:0}};
  m.customProgramCacheKey=()=>'latacz';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   s.fragmentShader='uniform mat3 uMix;uniform vec3 uGlow;uniform float uFoe,uWarn;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=uMix*diffuseColor.rgb;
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
 function take(land){
  const D=FLOCK[land]||Object.values(FLOCK).find(f=>f.form===form),i=free.pop()||make();i.mixer.stopAllAction();i.st='';i.busy=i.roll=i.acc=i.life=0;i.yaw=null;i.mat.opacity=1;
  i.u.uMix.value.set(...D.mix);i.u.uGlow.value.set(...D.glow);i.u.uFoe.value=i.u.uWarn.value=0;
  for(const [n,b] of Object.entries(i.bones)){const k=D.bones[n.replace(/_[LR]$/,'')]||1;b.scale.setScalar(k)}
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
    const w=(i.life*.16+id*.37)%1,g=climb<4&&w>.42;i.play(g?'glide':'fly',g?.6:.35,g?1:1.05+clamp(climb*.03,-.2,.45))}
   u.uFoe.value+=((o.hostile?1:0)-u.uFoe.value)*(1-Math.exp(-dt*3));u.uWarn.value=warn?.55+.45*Math.sin(o.t*23):u.uWarn.value*Math.exp(-dt*6);
   // przechył do wnętrza zakrętu
   f.set(0,0,1).applyQuaternion(o.m.quaternion);const y=Math.atan2(f.x,f.z),r=i.yaw===null||dt<=0?0:Math.atan2(Math.sin(y-i.yaw),Math.cos(y-i.yaw))/dt;i.yaw=y;i.roll+=((o.sit==='siad'?0:clamp(-r*1.05,-.85,.85))-i.roll)*(1-Math.exp(-dt*3.2));
  }
  i.root.rotation.z=i.roll;
  let lv=i.level;lv=D<DIST[0]*(lv>0?.92:1.08)?0:D<DIST[1]*(lv>1?.92:1.08)?1:2;if(lv!==i.level||i.lod[lv].visible===false){i.level=lv;i.lod.forEach((m,k)=>m.visible=k===lv)}
  i.acc+=dt;if(D>260&&++i.skip%3)return;i.mixer.update(i.acc);i.acc=0}
 function hit(i,left){i.busy=.42;i.st==='hitL'||i.st==='hitR'?i.act[i.st].reset().play():0;i.play(left?'hitL':'hitR',.06)}
 const once=(i,n,fade)=>{i.busy=clips[n].duration-.08;i.play(n,fade)};
 return {scene:gltf.scene,take,give,step,hit,once,clips,get made(){return made},get free(){return free.length},get spare(){return free.map(i=>i.root)},stock(n){if(made<n)free.push(make())}}
}
