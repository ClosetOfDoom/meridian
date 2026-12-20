import * as T from 'three';
import {rim} from './solid.js';
export function yard(G,F,ring){
 const {scene,H,S}=G;
 const hull=new T.MeshStandardMaterial({color:0x5b6984,metalness:.51,roughness:.43}),trim=new T.MeshStandardMaterial({color:0xcf6323,emissive:0x472000}),lamp=new T.MeshBasicMaterial({color:0xffe6a5});
 function mesh(parent,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function build(x,y,z,r,w,base){
  const g=new T.Group();scene.add(g);g.position.set(x,y,z);
  mesh(g,new T.TorusGeometry(r,w,12,80),hull);
  for(const s of [-1,1])mesh(g,new T.TorusGeometry(r+s*.74*w,w*.13,6,80),trim,0,0,.66*w);
  mesh(g,new T.TorusGeometry(r-w,.088*w,6,80),lamp);
  const plate=new T.BoxGeometry(w*2.35,w*.71,2.1*w),port=new T.BoxGeometry(w*1.29,w*.18,.18*w);
  for(let i=0;i<24;i++){
   const a=i/12*Math.PI,X=Math.cos(a)*r,Y=Math.sin(a)*r;
   mesh(g,plate,i%3?hull:trim,X,Y).rotation.z=a;
   mesh(g,port,lamp,X,Y,1.08*w).rotation.z=a
  }
  const parts=rim(r,w*1.24,64);
  if(base){
   mesh(g,new T.CylinderGeometry(56,67,136,12),hull).rotation.x=Math.PI/2;
   parts.push([0,0,0,77]);
   for(let j=0;j<4;j++){
    const a=j*Math.PI*.5;mesh(g,new T.BoxGeometry(r,38,44),trim,r*.5*Math.cos(a),r*.5*Math.sin(a),0).rotation.z=a;
    for(let i=1;i<8;i++)parts.push([r*i/8*Math.cos(a),r*i/8*Math.sin(a),0,31])
   }
   g.rotation.x=-1.05
  }
  return F.solids.register(g,{name:base?'Stacja':'Brama',hp:base?12:8,parts})
 }
 const gate=build(15600,18500,17500,186,25,false),station=build(16140,18550,17200,223,31,true);
 addEventListener('keydown',e=>{
  if(e.code!=='Digit9'||e.repeat||S.mode!=='free'||!S.running||S.over||F.life.trip||F.talk||F.dock||window.__PAUSE)return;
  F.depart=F.landed=null;F.jcOn=F.megaFly=false;F.windup=F.ja=F.jv=F.megaT=F.swim=0;
  S.hover=true;ring.visible=true;H.spd=H.boost=0;H.gv.setScalar(0);H.pos.copy(gate.m.position);H.pos.z+=770;
  H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);F.solids.reset()
 });
 return {gate,station}
}
