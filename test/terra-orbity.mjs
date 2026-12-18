import * as T from 'three';
import {orbits} from '../motion/orbits.js';
global.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
const G={scene:new T.Scene(),S:{mode:'free'},A:[],camera:new T.PerspectiveCamera(),sunDir:new T.Vector3(.8,.35,-.5).normalize()};
const worlds=[[0,-600,-9000,4200],[11000,1500,-12000,3100],[-13000,-400,-5000,4800]].map(([x,y,z,R])=>({R,ctr:new T.Vector3(x,y,z)}))
const f=orbits(G,worlds);
for(let o of f.comets){
 const v=new T.Vector3(),min=worlds.map(()=>1e10);
 for(let i=0;i<720;i++){let a=Math.PI*i/360;v.set(o.rr*Math.cos(a),0,o.rr*Math.sin(a)).applyQuaternion(o.plane).add(o.ctr);worlds.forEach((w,k)=>min[k]=Math.min(min[k],v.distanceTo(w.ctr)-w.R))}
 console.log(min.map(Math.round));
}
