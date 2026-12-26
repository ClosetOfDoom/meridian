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
