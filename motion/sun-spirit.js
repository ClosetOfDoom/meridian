// FORGE3: Duch Słońca z modelu (assets/forge/sun_spirit, tools/assets/forge_phoenix.py): jedna siatka skórowana (1 draw call zamiast 57),
// ruch kości liczony tutaj (machnięcie z opóźnieniem ramię -> przedramię -> dłoń, składanie w górę, fala ogona, szyja, wzrok na cel).
// Interfejs jak phoenix() z corona.js; gdy pliku nie da się wczytać, wraca stara wersja proceduralna.
import * as T from 'three';
import {phoenix} from './corona.js';
const V=(...a)=>new T.Vector3(...a),AX=[V(1,0,0),V(0,1,0),V(0,0,1)];
function plumage(){
 const uT={value:0},uHot={value:0};
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.uT=uT;s.uniforms.uHot=uHot;
  s.vertexShader='varying vec3 vN,vE,vL;varying vec2 vQ;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvN=normalize(transformedNormal);vE=-mvPosition.xyz;vQ=uv;vL=position;');
  s.fragmentShader='uniform float uT,uHot;varying vec3 vN,vE,vL;varying vec2 vQ;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),e=normalize(vE);
   float quill=abs(vQ.x-.5)*2.,plume=step(.002,abs(vQ.x-.5)+abs(vQ.y-.5)); // tułów i nogi mają uv (.5,.5)
   // bryła: światło z góry w trzech stopniach (styl komiksowy) i ciepła krawędź
   float li=dot(n,normalize(vec3(.25,.9,.45))),st=.50+.28*smoothstep(-.28,-.16,li)+.34*smoothstep(.34,.46,li);
   float rim=pow(1.-abs(dot(n,e)),2.6);
   // promienie chorągiewki ukośnie do stosiny, zanik z odległością (bez migotania)
   float f=vQ.y*46.-quill*9.,fw=fwidth(f),barb=mix(1.,.80+.28*smoothstep(-.35,.35,sin(f)),plume*(1.-smoothstep(1.2,2.8,fw)));
   // żar płynący od nasady do końca pióra, po tułowiu od głowy do ogona
   float w=plume>.5?vQ.y*1.6+vL.z*.12-uT*1.15:-vL.z*.55-uT*.9,wave=pow(.5+.5*sin(w*6.283),5.);
   vec3 c=diffuseColor.rgb*st*barb;
   c+=diffuseColor.rgb*vec3(.95,.8,.5)*wave*(.45+.9*uHot);
   c+=vec3(1.,.26,.02)*rim*.30;
   diffuseColor.rgb=c;`);
 };
 mat.customProgramCacheKey=()=>'sun-spirit';
 return {mat,uT,uHot}
}
export function sunSpirit(scene,loader){
 const root=new T.Group();root.name='Duch Słońca';root.visible=false;scene.add(root);
 let old=null,model=null,skin=null,last=null,flap=0,power=.6,bank=0,pitch=0;
 const B={},basis=new T.Matrix4(),x=V(),y=V(),z=V(),prev=V(0,0,1),q=new T.Quaternion(),q2=new T.Quaternion(),face=new T.Quaternion(),look=V();
 loader.load('assets/forge/sun_spirit/sun_spirit.glb',g=>{
  model=g.scene;skin=plumage();model.updateMatrixWorld(true);
  model.traverse(o=>{if(o.isMesh){o.material.dispose();o.material=skin.mat;o.frustumCulled=false;o.castShadow=false}
   // obroty podawane w osiach modelu: zapamiętana orientacja rodzica w spoczynku
   if(o.isBone){const pw=o.parent.getWorldQuaternion(new T.Quaternion());B[o.name]={b:o,rest:o.quaternion.clone(),pos:o.position.clone(),to:pw.clone().invert(),from:pw}}});
  root.add(model)
 },undefined,()=>{console.warn('Duch Słońca: brak modelu, wersja proceduralna');old=phoenix(scene);root.removeFromParent()});
 function turn(n,rx,ry,rz){const o=B[n];if(!o)return;
  q.setFromAxisAngle(AX[2],rz);if(ry)q.premultiply(q2.setFromAxisAngle(AX[1],ry));if(rx)q.premultiply(q2.setFromAxisAngle(AX[0],rx));
  o.b.quaternion.copy(o.to).multiply(q).multiply(o.from).multiply(o.rest)}
 function pose(t,dt,target){
  // machnięcie: mocniejsze w walce; w spokojnym locie seria uderzeń przechodzi w szybowanie
  const glide=target?0:T.MathUtils.smoothstep(Math.sin(t*.62),.35,.8);
  power=T.MathUtils.damp(power,target?1:.72-.55*glide,3.5,dt);flap+=dt*(target?7.2:5.2-1.6*glide);
  const a=flap,s0=Math.sin(a),s1=Math.sin(a-.8),s2=Math.sin(a-1.45),up=Math.max(0,Math.cos(a-.35)); // up: faza unoszenia (skrzydło lekko złożone)
  for(const [n,s] of [['R',1],['L',-1]]){
   const lead=s*bank*.16;
   turn('arm'+n,-.10*Math.cos(a)*power,s*(.10*up*power),s*(.10+.50*s0*power)+lead);
   turn('fore'+n,-.05*Math.cos(a-.6)*power,-s*.12*up*power,s*(.04+.34*s1*power-.10*up*power));
   turn('hand'+n,.10*Math.cos(a-1.2)*power,s*.26*up*power,s*(.05+.34*s2*power))
  }
  const o=B.root;o.b.position.copy(o.pos);o.b.position.y-=.16*s0*power;
  turn('root',.05*Math.cos(a)*power,0,0);turn('chest',-.05*Math.cos(a-.3)*power,0,0);
  // szyja równoważy ruch tułowia, głowa patrzy na cel albo rozgląda się
  const ly=target?look.x:.30*Math.sin(t*.7)*Math.sin(t*.31+1),lx=target?look.y:.10*Math.sin(t*.53);
  turn('neck1',.05*Math.sin(a-.5)*power+.25*lx,.28*ly,0);turn('neck2',-.06*Math.sin(a-.8)*power+.25*lx,.30*ly,0);turn('head',-.04*Math.cos(a)*power+.4*lx,.38*ly,-.12*bank);
  turn('jaw',target?.16+.12*Math.sin(t*9):0,0,0);turn('leg',.10*Math.sin(a-1)*power,0,0);
  // ogon: fala biegnie ku końcom, w skręcie odchyla się na zewnątrz
  for(const [c,s] of [['C',0],['A',-1],['B',1]])for(let i=0;i<6;i++){const k=.35+.13*i;
   turn('tail'+c+i,k*(.13*Math.sin(t*2.6-i*.72+s*.5)+.05*Math.sin(a-i*.6)*power)-.03*pitch,k*(.10*Math.sin(t*1.7-i*.6+s*.9)-.22*bank)+(i===0?s*.05:0),0)}
 }
 return {root,get model(){return model},get old(){return old},bones:B,update(p,up,fwd,right,t,size,target){
  if(old){old.root.visible=root.visible;old.update(p,up,fwd,right,t,size,target);return}
  if(!model)return;
  const dt=last===null?1/60:T.MathUtils.clamp(t-last,0,.05);last=t;
  root.position.copy(p);root.scale.setScalar(size);
  z.copy(fwd);if(target)z.lerp(x.copy(target.p).sub(p).normalize(),.42).normalize();
  x.crossVectors(up,z).normalize();y.crossVectors(z,x);face.setFromRotationMatrix(basis.makeBasis(x,y,z));
  // przechył w skręcie i pochylenie przy wznoszeniu z faktycznej zmiany kierunku
  if(dt>0){const yaw=x.dot(prev)/dt,rise=(prev.dot(y))/dt;bank=T.MathUtils.damp(bank,T.MathUtils.clamp(yaw*.8,-1,1),4,dt);pitch=T.MathUtils.damp(pitch,T.MathUtils.clamp(rise,-1,1),4,dt)}
  prev.copy(z);
  if(target){look.copy(target.p).sub(p).normalize();const lx=look.dot(x),ly=look.dot(y),lz=look.dot(z);look.set(T.MathUtils.clamp(Math.atan2(lx,lz),-1,1),T.MathUtils.clamp(-ly,-.7,.7),0)}
  root.quaternion.copy(face).multiply(q.setFromAxisAngle(AX[2],bank*.55));
  skin.uT.value=t;skin.uHot.value=T.MathUtils.damp(skin.uHot.value,target?1:0,4,dt);
  pose(t,dt,target)
 }}
}
