import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const loops=new Set(['Orbit','Cruise','Zenith','BankLeft','BankRight','Stand','Tread','Swim','Anchor','Beam','Run','Sprint']);
const all='Orbit Cruise Zenith Ignition Brake BankLeft BankRight Stand Coil Rise Fall Land Tread Swim Draw Anchor Loose Pulse Beam Create Run Sprint'.split(' ');
export async function readMotion(root,url=new URL('meridian-motion.glb',import.meta.url).href){
  const doc=await new GLTFLoader().loadAsync(url);
  const clips={};
  if(doc.animations.length!==all.length)throw Error('Incomplete motion file');
  for(const name of all){
    const c=T.AnimationClip.findByName(doc.animations,'MS_'+name);
    if(!c||!c.validate()||!(c.duration>0))throw Error('Missing or corrupt clip: '+name);
    for(const t of c.tracks){
      const binding=T.PropertyBinding.parseTrackName(t.name);
      const b=T.PropertyBinding.findNode(root,binding.nodeName);
      if(!b?.isBone||!b[binding.propertyName])throw Error('Cannot bind '+t.name+' to this rig');
    }
    clips[name]=c;
  }
  return clips; // never add doc.scene to the game
}
// Use only with a complementary lower-body base, or with a deliberately designed overlay.
export function upperBody(clip){
  const tracks=clip.tracks.filter(t=>/^mixamorig:?(Spine[12]?|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand))\.quaternion$/.test(t.name));
  if(!tracks.length)throw Error('Empty upper body track mask');
  return new T.AnimationClip(clip.name+'_upper',clip.duration,tracks);
}
export function lowerBody(clip){
  const tracks=clip.tracks.filter(t=>!/^mixamorig:?(Spine[12]?|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand))\.quaternion$/.test(t.name));
  if(!tracks.length)throw Error('Empty lower body track mask');
  return new T.AnimationClip(clip.name+'_lower',clip.duration,tracks);
}
// Flight layer only. This function never advances the mixer. Call update BEFORE mixer.update(dt).
export function flightLayer(mixer,clips){
  const list=['Orbit','Cruise','BankLeft','BankRight','Ignition','Zenith','Brake'];
  const actions=list.map(k=>mixer.clipAction(clips[k]));
  const weights=new Float64Array(list.length),goal=new Float64Array(list.length);
  const {clamp,smoothstep:s,damp}=T.MathUtils;
  let playing=false,wasBoost=false,transient=0,age=0,total=0;
  function reset(){
    for(const a of actions)a.stop();
    wasBoost=playing=false;transient=age=total=0;weights.fill(0);
  }
  function update(dt,{speed=0,boost=0,boostHeld=false,turn=0,weight=1}={}){
    weight=clamp(weight,0,1);
    if(weight===0){if(playing)reset();return}
    const cruise=s(speed,4,91),fast=s(boost,.32,.88),bank=s(Math.abs(turn),.1,.94)*.85*(1-fast);
    if(!playing){
      actions.forEach((a,i)=>{
        const loop=loops.has(list[i]);
        a.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
        a.clampWhenFinished=!loop;a.setEffectiveWeight(0).play();a.paused=!loop;
      });
      playing=true;wasBoost=boostHeld;
    }
    age+=dt;
    if(boostHeld!==wasBoost){
      transient=boostHeld?4:((boost>.34||weights[5]>.3)?6:0);
      if(transient){actions[transient].time=0;age=0}
      wasBoost=boostHeld;
    }
    const base=cruise*(1-fast);
    goal[0]=(1-cruise)*(1-fast);goal[1]=base*(1-bank);
    goal[2]=turn>0?base*bank:0;goal[3]=turn<0?base*bank:0;
    goal[4]=goal[6]=0;goal[5]=fast;
    if(transient){
      const a=actions[transient],d=a.getClip().duration;
      const t=clamp(age/d,0,1);
      const blend=s(t,0,.19)*(1-s(t,.61,1));
      a.time=Math.min(age,d);
      for(let i=0;i<goal.length;i++)goal[i]*=1-blend;
      goal[transient]=blend;
      if(t>=1)transient=0;
    }
    let sum=0;
    for(let i=0;i<actions.length;i++){
      weights[i]=!total?goal[i]:damp(weights[i],goal[i],transient?34:14,dt);
      sum+=weights[i];
    }
    total=sum;
    for(let i=0;i<actions.length;i++)actions[i].setEffectiveWeight(weight*weights[i]/sum);
  }
  return {update,reset,get weights(){return Object.fromEntries(list.map((k,i)=>[k,actions[i].getEffectiveWeight()]))}};
}
