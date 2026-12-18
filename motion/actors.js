import * as T from 'three';
const smooth=T.MathUtils.smoothstep;
export function perform(gltf){
 const mx=new T.AnimationMixer(gltf.scene), actions={};
 for(const c of gltf.animations){
  const a=actions[c.name]=mx.clipAction(c);
  a.paused=true;a.play();a.setEffectiveWeight(0);
 }
 const rest=actions.Rest,head=['Helm','Head','Beak','Mane','Hat'].map(n=>gltf.scene.getObjectByName(n)).find(Boolean);
 let clock=0,greet=10,speech=0,blend=0,near=false,last='',age=1,skip=0;
 function mix(a,t,w){if(!a)return;a.time=Math.min(a.getClip().duration,Math.max(0,t));a.setEffectiveWeight(w)}
 function base(w){mix(rest,clock%rest.getClip().duration,w);mx.update(0)}
 return {actions,
  npc(dt,d,talking,yaw,pitch){
   if(dt<=0)return;
   if(d>8&&!talking){near=false;skip=0;return}
   if(d>4&&!talking){skip+=dt;if(skip<.12)return;dt=skip;skip=0}
   if(!near&&d<3){near=true;greet=0}
   if(d>3.7)near=false;
   clock+=dt;greet+=dt;
   if(talking&&blend<.01)speech=0;
   speech+=dt;blend=T.MathUtils.damp(blend,+talking,7,dt);
   const h=smooth(greet,0,.24)*(1-smooth(greet,1.98,2.44))*(1-blend);
   mix(actions.Greet,greet,h);mix(actions.Speak,speech%3.25,blend);
   base(Math.max(0,1-h-blend));
   if(head){head.rotateY(T.MathUtils.clamp(yaw,-.37,.37));head.rotateX(T.MathUtils.clamp(-pitch,-.24,.38))}
  },
  boss(dt,state,remaining,dur,spit=false){
   if(!dt)return;
   clock+=dt;age+=dt;
   if((last==='tele'&&state!=='tele')||spit)age=0;
   last=state;
   const charge=state==='tele'?1-Math.max(0,remaining)/dur:0;
   const a=smooth(charge,0,.25),b=(1-a)*(1-smooth(age,.35,.58));
   mix(actions.Threat,charge,a);mix(actions.Bite,age,b);base(1-a-b)
  }
 }
}
export function leviathan(be,dt){
 const st=be.state;
 if(st==='dead'||st==='hidden'||!dt)return;
 const name=st==='lunge'?'Lunge':st==='tele'?'Rage':st==='tamed'?'Idle':'Swim';
 if(!be.acts[name])return;
 if(be.cur!==name){
  const next=be.acts[name],prev=be.acts[be.cur];
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
  if(name==='Lunge'||name==='Rage'){
   next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true;
   next.setDuration(name==='Lunge'?1.5:1.25)
  }else next.setLoop(T.LoopRepeat,Infinity);
  next.play();if(prev)next.crossFadeFrom(prev,name==='Lunge'?.095:.27,false);
  be.cur=name;
 }
 be.mx.timeScale=be.stun>0?.14:st==='tamed'?.7:st==='recover'?.66:1;
 be.mx.update(dt)
}
