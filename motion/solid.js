import * as T from 'three';
import {entry} from './helios.js';
const V=(...x)=>new T.Vector3(...x);
// Coordinates and radii are local to the root. Empty apertures stay empty.
export function rim(radius,tube,segments=56,axis='z'){
 return Array.from({length:segments},(_,i)=>{
 const a=2*Math.PI*i/segments,x=radius*Math.cos(a),y=radius*Math.sin(a),r=Math.hypot(tube,radius*Math.sin(Math.PI/segments));
 return axis==='z'?[x,y,0,r]:axis==='x'?[0,x,y,r]:[x,0,y,r]})
}
// Sample occupied surface cells for unlabelled rigid GLB hulls, not one bounding sphere.
export function shell(root,div=30){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),cells=new Map(),parts=[],box=new T.Box3();
 root.traverseVisible(o=>{
  if(!o.isMesh||o.userData.noCollision||o.material?.blending===T.AdditiveBlending)return;
  const g=o.geometry;if(!g.attributes.position)return;
  g.computeBoundingBox();const mat=inv.clone().multiply(o.matrixWorld);
  box.union(g.boundingBox.clone().applyMatrix4(mat));parts.push([g,mat])
 });
 const span=box.getSize(V()),h=Math.max(span.x,span.y,span.z)/div;
 if(!Number.isFinite(h)||h<=0)throw Error('Missing rigid mesh');
 const a=V(),b=V(),c=V(),q=V();
 for(const [g,m] of parts){
  const pos=g.attributes.position,I=g.index,at=(i,o)=>o.fromBufferAttribute(pos,I?I.getX(i):i).applyMatrix4(m);
  for(let i=0;i+2<(I?.count??pos.count);i+=3){
   at(i,a);at(i+1,b);at(i+2,c);
   const k=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c))*1.6/h));
   for(let j=0;j<=k;j++)for(let l=0;l<=k-j;l++){
    q.copy(a).multiplyScalar(1-(j+l)/k).addScaledVector(b,j/k).addScaledVector(c,l/k);
    const x=Math.round(q.x/h),y=Math.round(q.y/h),z=Math.round(q.z/h);
    cells.set(x+','+y+','+z,[x*h,y*h,z*h,h*1.04])
   }
  }
 }
 return [...cells.values()]
}
export function solids(G,F,ships,blast){
 const objects=[],owners=new Map(),prior=V(),normal=V(),delta=V(),p0=V(),r0=V(),path=V(),tmp=V();
 let ready=false;
 function register(m,{hp=10,parts,name='Kadłub',respawn=45}={}){
  if(owners.has(m))return owners.get(m);
  const local=parts||shell(m);if(!local.length)throw Error('Empty collider');
  const o={m,hp,max:hp,name,respawn,dead:0,parts:local.map(([x,y,z,r])=>({local:V(x,y,z),r,c:V(),last:V()}))};
  owners.set(m,o);objects.push(o);sync(o,true);return o
 }
 function sync(o,first){
  o.m.updateWorldMatrix(true,false);const mat=o.m.matrixWorld,k=mat.getMaxScaleOnAxis();
  for(const a of o.parts){a.last.copy(a.c);a.c.copy(a.local).applyMatrix4(mat);a.radius=k*a.r;if(first)a.last.copy(a.c)}
 }
 function hit(o,d,p){
  if(o.dead||!o.m.visible)return false;
  const h0=o.hp;o.hp-=d;G.burst(p,12,100,.32,4,0xffae3e);F.combat?.solidHit(o,d,h0,p);
  if(o.hp<=0){
   o.dead=o.respawn;o.m.visible=false;F.res+=8;F.kills++;
   for(let i=0;i<Math.min(3,o.parts.length);i++){
    const a=o.parts[Math.floor(i*o.parts.length/3)];blast({m:{position:a.c.clone(),scale:{x:Math.min(155,a.radius*1.5)}}})
   }
  }
  return true
 }
 function each(fn){for(const o of objects)if(o.m.visible&&!o.dead)for(const a of o.parts)fn(o,a.c,a.radius)}
 function area(p,r,d,set,scale){ // scale(o): przelicznik punktów broni na HP (motion/damage.js)
  for(const o of objects)if(!o.dead&&o.m.visible&&!set?.has(o)){
   const a=o.parts.find(a=>a.c.distanceTo(p)<=a.radius+r);
   if(a){hit(o,scale?d*scale(o):d,a.c);set?.add(o)}
  }
 }
 // RING: w rozmowie przelatujący statek nie spycha bohatera z kadru; po niej kolizja wraca dopiero, gdy się rozejdą (bez skoku)
 function passing(e,pad){if(F.hover?.holding==='talk')return e.ghost=true;if(e.ghost&&G.H.pos.distanceTo(e.m.position)>e.m.scale.x*.95+pad)e.ghost=false;return !!e.ghost}
 function update(dt){
  const {H,S}=G;
  for(const o of objects){
   if(o.dead){o.dead=Math.max(0,o.dead-dt);if(o.dead){o.m.visible=false;continue}
    sync(o,true);if(o.parts.some(a=>a.c.distanceTo(H.pos)<a.radius+20)){o.dead=1;continue}
    o.m.visible=true;o.hp=o.max
   }else if(o.m.visible)sync(o,false)
  }
  const pos=H.pos;
  const skip=!ready||F.landed||F.dock||F.life.trip||S.over||pos.distanceTo(prior)>Math.max(500,dt*(H.spd+H.gv.length()+300)*2);
  if(!skip){
   const pad=7*(S.grow||1);
   for(let pass=0;pass<4;pass++){
    let first=Infinity,R=0;
    function contact(c,r,last=c){
     const rr=r+pad;
     path.subVectors(pos,prior).sub(tmp.subVectors(c,last));
     const len=path.length(),dist=prior.distanceTo(last);
     if(dist<=rr+.0001){
      if(pos.distanceTo(c)>=rr&&tmp.subVectors(prior,last).dot(path)>=0)return;
      if(dist<rr-.1&&pos.distanceTo(c)>dist)return
     }
     if(len)path.divideScalar(len);
     const t=dist<=rr?0:entry(prior,path,last,rr);
     if(t>len||t/Math.max(len,1e-8)>=first)return;
     first=t/Math.max(len,1e-8);
     normal.subVectors(prior,last).addScaledVector(path,t);
     if(normal.lengthSq()<1e-8)normal.copy(path).negate();
     if(!normal.lengthSq())normal.set(0,1,0);
     normal.normalize();p0.copy(c);R=rr
    }
    for(const o of objects)if(!o.dead&&o.m.visible)for(const a of o.parts)contact(a.c,a.radius,a.last);
    for(const e of ships())if(e.m.visible&&!e.dead&&!e.dying&&!e.suck&&e!==F.dock&&!passing(e,pad))contact(e.m.position,e.m.scale.x*.95,e.previousSolid||e.m.position);
    if(!R)break;
    const into=tmp.subVectors(pos,p0).dot(normal);
    pos.addScaledVector(normal,R+.08-into);
    H.gv.addScaledVector(normal,-Math.min(0,H.gv.dot(normal)));
    if(pass===0)H.spd*=.34
   }
  }
  for(const e of ships())(e.previousSolid??=V()).copy(e.m.position);
  prior.copy(pos);ready=true
 }
 return {objects,register,each,area,hit,update,reset(){ready=false},unregister(m){const o=owners.get(m);if(o){owners.delete(m);objects.splice(objects.indexOf(o),1)}}}
}
