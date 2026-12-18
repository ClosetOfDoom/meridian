import {NodeIO} from '@gltf-transform/core';
import * as THREE from 'three';
const io=new NodeIO();
const MAP={Hips:'Hips',Spine02:'Spine',Spine01:'Spine1',Spine:'Spine2',neck:'Neck',Head:'Head',LeftShoulder:'LeftShoulder',LeftArm:'LeftArm',LeftForeArm:'LeftForeArm',LeftHand:'LeftHand',RightShoulder:'RightShoulder',RightArm:'RightArm',RightForeArm:'RightForeArm',RightHand:'RightHand',LeftUpLeg:'LeftUpLeg',LeftLeg:'LeftLeg',LeftFoot:'LeftFoot',LeftToeBase:'LeftToeBase',RightUpLeg:'RightUpLeg',RightLeg:'RightLeg',RightFoot:'RightFoot',RightToeBase:'RightToeBase'};
const dst=await io.read('/home/claude/mer/assets/meridian.glb');const R=dst.getRoot();const buf=R.listBuffers()[0];
const q=a=>new THREE.Quaternion(a[0],a[1],a[2],a[3]);
// hierarchia docelowa
const dJ=R.listSkins()[0].listJoints();const dByName=new Map(dJ.map(n=>[n.getName(),n]));
function chain(n,stop){const a=[];for(let x=n;x;x=x.getParentNode())a.unshift(x);return a}
function restGlobal(n){const g=new THREE.Quaternion();for(const x of chain(n))g.multiply(q(x.getRotation()));return g}
const dRest=new Map(dJ.map(n=>[n.getName(),restGlobal(n)]));
const out=[];
const jobs=[['left','Slash_L'],['charged','Slash_C'],['combo2','Slash_2'],['thrust','Slash_T']];
for(const [f,name] of jobs){
  const src=await io.read('/home/claude/gen/an/'+f+'.glb');const sr=src.getRoot();const sJ=sr.listSkins()[0].listJoints();
  const sByName=new Map(sJ.map(n=>[n.getName(),n]));
  const sRest=new Map(sJ.map(n=>[n.getName(),restGlobal(n)]));
  const anim=sr.listAnimations()[0];
  const tracks=new Map();let T=0;
  for(const c of anim.listChannels()){if(c.getTargetPath()!=='rotation')continue;const n=c.getTargetNode().getName();const s=c.getSampler();tracks.set(n,{t:s.getInput().getArray(),v:s.getOutput().getArray()});const t=s.getInput().getArray();T=Math.max(T,t[t.length-1])}
  function sample(n,t){const tr=tracks.get(n);if(!tr)return q(sByName.get(n).getRotation());const ts=tr.t;let i=0;while(i<ts.length-2&&ts[i+1]<t)i++;const k=Math.min(1,Math.max(0,(t-ts[i])/((ts[i+1]-ts[i])||1)));const a=q([tr.v[i*4],tr.v[i*4+1],tr.v[i*4+2],tr.v[i*4+3]]),b=q([tr.v[i*4+4],tr.v[i*4+5],tr.v[i*4+6],tr.v[i*4+7]]);return a.slerp(b,k)}
  const FPS=30,N=Math.round(T*FPS)+1;const times=new Float32Array(N);for(let i=0;i<N;i++)times[i]=i/FPS;
  const outRot=new Map();for(const dn of Object.values(MAP))outRot.set(dn,new Float32Array(N*4));
  const sPar=n=>n.getParentNode();
  for(let i=0;i<N;i++){const t=times[i];
    // globalne obroty źródła w klatce
    const sG=new Map();for(const n of sJ){const par=sPar(n);const pg=par&&sG.has(par.getName())?sG.get(par.getName()):(par?restGlobal(par):new THREE.Quaternion());sG.set(n.getName(),pg.clone().multiply(sample(n.getName(),t)))}
    // docelowe
    const dG=new Map();
    const order=[];const visit=n=>{order.push(n);for(const c of n.listChildren())if(dByName.has(c.getName()))visit(c)};visit(dByName.get('mixamorig:Hips'));
    for(const n of order){const nm=n.getName().replace('mixamorig:','');const par=n.getParentNode();const pg=par&&dG.has(par.getName())?dG.get(par.getName()):(par?restGlobal(par):new THREE.Quaternion());
      let local;
      const sn=Object.keys(MAP).find(k=>MAP[k]===nm);
      if(sn){const g=sG.get(sn).clone().multiply(sRest.get(sn).clone().invert()).multiply(dRest.get(n.getName()));local=pg.clone().invert().multiply(g);dG.set(n.getName(),g);outRot.get(nm).set([local.x,local.y,local.z,local.w],i*4)}
      else{local=q(n.getRotation());dG.set(n.getName(),pg.clone().multiply(local))}}}
  const an=dst.createAnimation(name);
  const inp=dst.createAccessor().setType('SCALAR').setArray(times).setBuffer(buf);
  for(const [nm,arr] of outRot){const o=dst.createAccessor().setType('VEC4').setArray(arr).setBuffer(buf);const s=dst.createAnimationSampler().setInput(inp).setOutput(o).setInterpolation('LINEAR');
    an.addSampler(s);an.addChannel(dst.createAnimationChannel().setTargetNode(dByName.get('mixamorig:'+nm)).setTargetPath('rotation').setSampler(s))}
  console.log(name,T.toFixed(2),N)}
await io.write('/home/claude/rt/meridian_atk.glb',dst);
