import * as T from 'three';
// COMBAT2: odłamki rozbitej asteroidy jako pociski wtórne. Stała pula (jedna siatka instancji). Odłamek trafiający statek
// używa istniejącej reguły zderzenia ze skałą (motion/ships.js collide: 0,5 HP, 'collision'/'env'), raz na statek z jednej asteroidy,
// i nigdy nie dobija celu (nagroda za zniszczenie zostaje przy graczu).
export const SHARD_MAX=72,SHARD_DMG=.5;
export function rockShards(G,F,X){
 const {scene,H}=G;
 const geo=new T.IcosahedronGeometry(1,1),pa=geo.attributes.position;
 {const seen=new Map();for(let i=0;i<pa.count;i++){const k=[pa.getX(i),pa.getY(i),pa.getZ(i)].map(v=>v.toFixed(3)).join();if(!seen.has(k))seen.set(k,.68+.5*(((seen.size*7919)%97)/97));const s=seen.get(k);pa.setXYZ(i,pa.getX(i)*s,pa.getY(i)*s*.8,pa.getZ(i)*s)}geo.computeVertexNormals()}
 const mat=new T.MeshLambertMaterial({color:0xb3a4bc,flatShading:true,emissive:0x40323c});
 const mesh=new T.InstancedMesh(geo,mat,SHARD_MAX);mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.name='RockShards';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<SHARD_MAX;i++)mesh.setColorAt(i,new T.Color().setHSL(.72,.08,.42+.3*((i*31)%17)/17));scene.add(mesh);
 const free=Array.from({length:SHARD_MAX},()=>({p:new T.Vector3(),v:new T.Vector3(),w:new T.Vector3(),q:new T.Quaternion(),s:1,t:0,life:1,src:0,hot:0})),live=[];
 const M=new T.Matrix4(),S3=new T.Vector3(),d=new T.Vector3(),u=new T.Vector3(),dq=new T.Quaternion(),st={spawned:0,hits:0,pulled:0};let src=0;const done=new Set();
 function spawn(o,dir=null){
  if(o.p.distanceToSquared(H.pos)>3.6e7)return;src++;
  if(dir&&dir.lengthSq()>1e-4)d.copy(dir);else d.copy(o.p).sub(H.pos);d.normalize();
  const n=Math.min(14,5+Math.round(o.s/7));
  for(let i=0;i<n;i++){const x=free.pop()||live.shift();if(!x)return;
   u.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();x.p.copy(o.p).addScaledVector(u,o.s*.5);
   x.v.copy(u).addScaledVector(d,.9).normalize().multiplyScalar(70+Math.random()*190+o.s);
   x.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(9);x.q.set(Math.random()-.5,Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
   x.s=o.s*(.1+.2*Math.random()*Math.random()+(i<2?.12:0));x.t=0;x.life=2.6+Math.random()*2.2;x.src=src;x.hot=Math.random()<.35?1:0;live.push(x);st.spawned++}
 }
 function update(dt){
  if(!live.length){if(mesh.visible){mesh.visible=false;mesh.count=0;done.clear()}return}
  mesh.visible=true;
  for(let i=live.length-1;i>=0;i--){const x=live[i];x.t+=dt;let dead=x.t>=x.life;
   x.p.addScaledVector(x.v,dt);const a=x.w.length()*dt;if(a>1e-6)x.q.premultiply(dq.setFromAxisAngle(u.copy(x.w).normalize(),a));
   if(!dead)for(const e of X.near){if(e.dead>0||e.dying>0||e.suck>0||!e.m.visible)continue;const r=(e.hr||e.m.scale.x)*.7+x.s;
    if(x.p.distanceToSquared(e.m.position)<r*r){const k=x.src+':'+(e.tick??e.m.id);
     if(!done.has(k)){done.add(k);st.hits++;const h=e.hp??e.max??e.tp?.hp??4;
      if(h>SHARD_DMG+.01&&F.fleet.available(e))F.fleet.hit(e,SHARD_DMG,x.p,'collision','env');
      if(!e.free)e.ov?.addScaledVector(x.v,.12);else e.vl.addScaledVector(x.v,.06)}
     G.burst(x.p,8,60+x.s*4,.4,2+x.s*.12,0xc8b8d8);dead=true;break}}
   if(dead){live.splice(i,1);free.push(x);continue}
   if(x.hot&&x.t<1.1&&F.vfx&&Math.random()<dt*30)F.vfx.add.emit(x.p.x,x.p.y,x.p.z,x.v.x*.3,x.v.y*.3,x.v.z*.3,.35,x.s*.35,.2,1,.45,.12,.8,0,1,0,0,0,1)}
  mesh.count=live.length;for(let i=0;i<live.length;i++){const x=live[i],k=x.s*Math.min(1,(x.life-x.t)*2.2);M.compose(x.p,x.q,S3.setScalar(Math.max(1e-3,k)));mesh.setMatrixAt(i,M)}
  mesh.instanceMatrix.needsUpdate=true}
 function pull(c,Rs,dt){const R=Rs*6+400;for(const x of live){u.copy(c).sub(x.p);const l=u.length();if(l>R)continue;if(l<Rs){x.t=x.life;continue}
  x.v.addScaledVector(u.multiplyScalar(1/l),3300*Math.pow(Math.min(1,Rs*1.6/l),2)*dt).multiplyScalar(1-Math.min(.5,dt*.5));st.pulled++}}
 function clear(){while(live.length)free.push(live.pop());mesh.count=0;mesh.visible=false;done.clear()}
 return {spawn,update,pull,clear,mesh,stats:st,get live(){return live.length},items:live}
}
