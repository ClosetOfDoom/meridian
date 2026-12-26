import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// RUCH: klipy ruchu po ziemi z kluczy w Blenderze (tools/blender/forge_locomotion.py -> motion/hero-locomotion.glb, klipy ML_*).
// Pętle chodu i biegu: faza 0 = postawienie LEWEJ stopy we wszystkich klipach, więc mieszanie prędkości i kierunków nie myli nóg.
// Długość cyklu (stride, metry modelu) i udział podpory (stance) zapisuje generator; stopa w podporze jedzie dokładnie z tą prędkością.
export const DIRS=['','FL','L','BL','B','BR','R','FR']; // co 45° w lewo od przodu; '' = przód
export const GAITS=['Walk','Jog'].flatMap(g=>DIRS.map(d=>g+d)).concat('Run','Sprint');
export const SOLO=['Stand','Shift','Look','Hand','Ready','Coil','Air','LeapL','LeapR','Drop','LandSoft','LandHard','BrakeL','BrakeR','SkidL','SkidR'];
export async function loadGait(root,clips,url=new URL('hero-locomotion.glb',import.meta.url).href){
 const g=await new GLTFLoader().loadAsync(url),info=g.parser.json.animations,cal={};
 for(const name of [...GAITS,...SOLO]){
  const i=g.animations.findIndex(c=>c.name==='ML_'+name),c=g.animations[i];
  if(!c||!(c.duration>0))throw Error('Brak klipu ruchu: '+name);
  for(const t of c.tracks){const b=T.PropertyBinding.parseTrackName(t.name);if(!T.PropertyBinding.findNode(root,b.nodeName)?.isBone)throw Error('Klip '+name+': brak kości '+t.name)}
  c.name='MS_'+name;clips[name]=c;const e=info[i].extras||{};
  if(e.stride)cal[name]={dur:c.duration,stride:e.stride,stance:e.stance,right:.5,offset:0,speed:e.stride/c.duration,dir:e.dir};
 }
 return cal;
}
