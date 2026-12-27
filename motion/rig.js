// RING: pozy nakładane na szkielet bohatera po mikserze (tarcza, rozmowa). Kierunki w układzie modelu: +X lewa strona, +Y góra, +Z przód.
// restore() na początku klatki oddaje kości mikserowi i inercjalizacji (motion/kinetic-blend.js), więc nic się nie kumuluje.
import * as T from 'three';
export function rig(G){
 const saved=[],pool=[],a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),hq=new T.Quaternion(),pq=new T.Quaternion(),q=new T.Quaternion(),t=new T.Quaternion(),ax=new T.Vector3();
 let B=null,open=false;
 function bones(){if(!B||!B.Hips){B={};G.heroModel.traverse(o=>{if(o.isBone){const n=o.name.replace(/^mixamorig:?/,'');B[n]??=o}})}return B}
 function restore(){while(saved.length){const e=saved.pop();e.o.quaternion.copy(e.k)}open=false}
 function begin(){bones();if(!open){G.heroModel.updateWorldMatrix(true,true);open=true}G.heroModel.getWorldQuaternion(hq);return !!B.Hips}
 const keep=o=>{const e=pool[saved.length]??={o:null,k:new T.Quaternion()};e.o=o;e.k.copy(o.quaternion);saved.push(e)}; // pula: bez alokacji co klatkę
 // obrót kości o kwaternion zadany w świecie
 function world(o,rot,w){o.parent.getWorldQuaternion(pq);t.copy(pq).invert().multiply(rot).multiply(pq).multiply(o.quaternion);keep(o);o.quaternion.slerp(t,w);o.updateWorldMatrix(false,true)}
 // kość celuje swoim dzieckiem w kierunek (układ modelu)
 function aim(name,child,x,y,z,w){const o=B[name],c=B[child];if(!o||!c||w<.003)return;
  o.getWorldPosition(a);c.getWorldPosition(b);b.sub(a).normalize();d.set(x,y,z).normalize().applyQuaternion(hq);world(o,q.setFromUnitVectors(b,d),w)}
 function turn(name,x,y,z,rad,w=1){const o=B[name];if(!o||Math.abs(rad*w)<1e-4)return;world(o,q.setFromAxisAngle(ax.set(x,y,z).applyQuaternion(hq),rad*w),1)}
 // lokalny obrót kości z klipu (palce tarczy)
 function local(name,k,w){const o=B[name];if(!o||w<.003)return;keep(o);o.quaternion.slerp(k,w)}
 return {begin,restore,aim,turn,local,bones,get count(){return saved.length}}
}
