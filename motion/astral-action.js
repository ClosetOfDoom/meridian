import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAstralBow} from './astral-bow.js';
// One explicitly sampled layer. Restore its saved inputs before advancing the shared mixer.
// This is visual only. It never advances the base clock or creates a projectile.
export async function makeAstralArcher(scene,hero,standClip){
 const file=await new GLTFLoader().loadAsync(new URL('./astral-poses.glb',import.meta.url).href);
 const S=T.MathUtils.smoothstep,all=new Map(),layers={};
 for(const label of ['Draw','Anchor','Loose']){
   const clip=file.animations.find(a=>a.name==='MS_'+label);
   if(!clip?.validate())throw Error('Missing bow pose '+label);
   const tracks=clip.tracks.map(t=>{
     const x=T.PropertyBinding.parseTrackName(t.name);
     const node=T.PropertyBinding.findNode(hero,x.nodeName);
     if(!node?.isBone||!['position','quaternion'].includes(x.propertyName))throw Error('Incompatible archer '+t.name);
     if(!all.has(t.name)){
       const target=node[x.propertyName];
       all.set(t.name,{target,lower:/Hips|UpLeg|Leg|Foot/.test(x.nodeName),q:x.propertyName==='quaternion',
          saved:target.clone(),next:target.clone(),last:target.clone()});
     }
     return {item:all.get(t.name),curve:t.createInterpolant()};
   });
   layers[label]={tracks,duration:clip.duration};
 }
 // The legacy resting state can freeze an arbitrary Walking frame. At rest while
 // aiming the bow, sample the same neutral stance as the ground layer instead.
 for(const {item,curve} of layers.Draw.tracks)item.rest=item.target.clone().fromArray(curve.evaluate(0));
 for(const t of standClip?.tracks||[]){
   const d=all.get(t.name);
   if(d)d.idle=t.createInterpolant();
 }
 const bow=createAstralBow(scene,hero),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
 let ready=0,wrote=false,full=0,age=-1,hold=0,energy=0,armed=false,tipValid=false;
 const byName=n=>hero.getObjectByName('mixamorig'+n)||hero.getObjectByName('mixamorig:'+n);
 const torso=byName('Spine'),lh=byName('LeftHand'),rh=byName('RightHand');
 const lm=byName('LeftHandMiddle1'),rm=byName('RightHandMiddle1');
 const left=b,right=new T.Vector3(),aux=new T.Vector3(),want=new T.Vector3();
 const pQ=new T.Quaternion(),correction=pQ.clone(),partial=pQ.clone();
 const status={clip:null,weight:0,tip:v,full:0};
 function restore(){
   if(wrote)for(const d of all.values())d.target.copy(d.saved);
   wrote=false;
 }
 function cancel(){restore();armed=tipValid=false;age=-1;hold=energy=full=ready=0;bow.g.visible=false;status.clip=null;status.weight=0;status.full=0}
 function release(worldTip,currentRootPosition){
   if(!armed||age>=0)return false;
   age=0;armed=false;
   for(const d of all.values())d.last.copy(d.next);
   // Correct the previously rendered tip for the displacement already integrated this tick.
   if(tipValid)worldTip.copy(v).sub(a).add(currentRootPosition);
   const ok=tipValid;tipValid=false;return ok;
 }
 function update(dt,{drawing,seconds,charge,steady,aim,normal,time,enabled,aiming}){
   if(!enabled){cancel();return}
   ready=T.MathUtils.damp(ready,aiming&&steady?1:0,17,dt);
   if(drawing){armed=true;age=-1;hold=seconds;energy=charge}
   else if(age<0||age>=(hold>=layers.Draw.duration?layers.Loose.duration:.39)){
     if(ready<.001){cancel();return}
     age=-1;hold=0;energy=0;armed=tipValid=false;
   }
   const fired=age>=0,long=hold>=layers.Draw.duration,recover=long?layers.Loose.duration:.39;

   const name=fired?'Loose':long?'Anchor':'Draw',layer=layers[name];
   const t=fired?age:long?(hold-layers.Draw.duration)%layer.duration:hold;
   const start=S(hold,0,.24),mix=fired?S(age,0,.082)*S(hold,.35,1.08):1;
   const w=start*(fired?1-S(age,recover*.60,recover):1);
   full=T.MathUtils.damp(full,steady?1:0,20,dt);
   for(const {item:d,curve} of layer.tracks){
     d.saved.copy(d.target);
     if(ready>.001){
       if(d.idle)d.rest.fromArray(d.idle.evaluate(time%standClip.duration));
       d.target[d.q?'slerp':'lerp'](d.rest,ready);
     }
     d.next.fromArray(curve.evaluate(t));
     if(fired&&mix<1)d.next[d.q?'slerp':'lerp'](d.last,1-mix);
     d.target[d.q?'slerp':'lerp'](d.next,d.lower?full*w:w);
   }
   wrote=true;hero.updateWorldMatrix(true,true);
   // Aim the whole chest, leaving the planted feet, elbows and finger contacts intact.
   // The chest is restored with the other sampled tracks before the next base update.
   const align=S(hold,.41,1.04)*(fired?1-S(age,0,.19):1);
   if(align>0){
     lh.getWorldPosition(left).lerp(lm.getWorldPosition(aux),.82);
     rh.getWorldPosition(right).lerp(rm.getWorldPosition(aux),.87);
     torso.parent.getWorldQuaternion(pQ).invert();
     left.sub(right).normalize().applyQuaternion(pQ);
     want.copy(aim).normalize().applyQuaternion(pQ);
     correction.setFromUnitVectors(left,want);
     const max=.62/Math.max(.001,left.angleTo(want));
     partial.identity().slerp(correction,align*Math.min(1,max));
     torso.quaternion.premultiply(partial);
     torso.updateWorldMatrix(true,true);
   }
   const vis=S(hold,.07,.29)*(fired?1-S(age,recover*.45,recover*.85):1);
   const out=bow.update({time,progress:S(hold,0,layers.Draw.duration),charge:energy,release:age,aim,surfaceNormal:normal,visibility:vis});
   tipValid=!!out&&!fired&&hold>.36;
   if(out){v.copy(out.tip);hero.parent.getWorldPosition(a)}
   status.clip=w>0?'MS_'+name:null;status.weight=w;status.full=full;
   if(fired)age+=dt;
 }
 function dispose(){cancel();bow.dispose()}
 return {bow,restore,cancel,release,update,status,dispose};
}
