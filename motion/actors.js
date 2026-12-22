import * as T from 'three';
const smooth=T.MathUtils.smoothstep;
export function perform(gltf){
 const mx=new T.AnimationMixer(gltf.scene), actions={};
 for(const c of gltf.animations){
  const a=actions[c.name]=mx.clipAction(c);
  a.paused=true;a.play();a.setEffectiveWeight(0);
 }
 const rest=actions.Rest,head=['Helm','Head','Beak','Mane','Hat'].map(n=>gltf.scene.getObjectByName(n)).find(Boolean);
 // Undo only the secondary layer. Includes nodes without authored rotation tracks.
 const extra=new Map();
 function reset(){for(const [b,q] of extra)b.quaternion.copy(q);extra.clear()}
 function add(name,x,y,z){
  const b=typeof name==='string'?gltf.scene.getObjectByName(name):name;
  if(!b)return;
  if(!extra.has(b))extra.set(b,b.quaternion.clone());
  b.rotateX(x);b.rotateY(y);b.rotateZ(z)
 }
 let gaze=0,nod=0;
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
   reset();
   clock+=dt;greet+=dt;
   if(talking&&blend<.01)speech=0;
   speech+=dt;blend=T.MathUtils.damp(blend,+talking,7,dt);
   const h=smooth(greet,0,.24)*(1-smooth(greet,1.98,2.44))*(1-blend);
   mix(actions.Greet,greet,h);mix(actions.Speak,speech%3.25,blend);
   base(Math.max(0,1-h-blend));
   const focus=1-smooth(d,2.4,6);
   gaze=T.MathUtils.damp(gaze,T.MathUtils.clamp(yaw,-.37,.37)*focus,9,dt);
   nod=T.MathUtils.damp(nod,T.MathUtils.clamp(-pitch,-.24,.38)*focus,8,dt);
   const phrase=blend*Math.sin(5.8*speech)*(.5+.5*Math.cos(2.4*speech));
   add(head,nod+.074*phrase,gaze,.033*h);
   add('Chest',.023*Math.sin(clock*1.94)+.042*phrase,.23*gaze,0);
   add('Cloak',.058*Math.sin(2.2*clock-.8),0,.04*Math.sin(1.38*clock));
   add('Strum',.16*phrase,0,0);
   add('Lantern',0,0,.068*Math.sin(clock*2.7));
   add('Tail',0,.12*Math.sin(clock*1.7),0);
   for(const [bone,side] of [['TipsL1',-1],['Tips1',1]])add(bone,0,0,side*(.06+.036*h)*Math.sin(clock*2-.5));
  },
  boss(dt,state,remaining,dur,spit=false){
   if(!dt)return;
   reset();clock+=dt;age+=dt;
   if((last==='tele'&&state!=='tele')||spit)age=0;
   last=state;
   const charge=state==='tele'?1-Math.max(0,remaining)/dur:0;
   const recoil=Math.exp(-9*age)*Math.sin(16*age);
   const a=smooth(charge,0,.25),b=(1-a)*(1-smooth(age,.35,.58));
   mix(actions.Threat,charge,a);mix(actions.Bite,age,b);base(1-a-b);
   add('Skull',.135*recoil-.079*charge,.032*Math.sin(1.8*clock)*(1-a),0);
   for(const side of [-1,1]){
    const suffix=side<0?'L1':'1';
    add('Hood'+suffix,0,0,side*(.19*charge+.09*recoil));
    add('Ear'+suffix,-.28*charge+.2*recoil,0,side*.055*Math.sin(clock*3+side))
   }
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
