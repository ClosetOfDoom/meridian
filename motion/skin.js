import * as T from 'three';
import {fingerprint, body, cape} from './mask.js';
import {capeChain} from './kinetic-cape.js';
const smooth=T.MathUtils.smoothstep;
function each(pairs,f){for(let j=0;j<pairs.length;j+=2)for(let i=pairs[j],end=i+pairs[j+1];i<end;i++)f(i)}
export function adjustSkin(mesh) {
  if(!mesh.isSkinnedMesh||!mesh.skeleton) return null;
  const orig=mesh.geometry, pos=orig.getAttribute('position');
  if(pos.count!==21223||orig.getAttribute('cape')||orig.userData.meridianSkin) return null;
  const view=new DataView(new ArrayBuffer(4));
  let hash=2166136261;
  for(let i=0;i<pos.count;i++) for(let j=0;j<3;j++){
    const v=j===0?pos.getX(i):j===1?pos.getY(i):pos.getZ(i);
    view.setFloat32(0,v,true);
    hash=Math.imul(hash^view.getUint32(0,true),16777619)>>>0;
  }
  if(hash!==fingerprint)return null;
  const names=mesh.skeleton.bones.map(b=>b.name.replace(/^mixamorig:?/,''));
  const ch=names.indexOf('Spine2'),left=names.indexOf('LeftUpLeg'),right=names.indexOf('RightUpLeg'),hips=names.indexOf('Hips');
  if(Math.min(ch,left,right,hips)<0)return null;
  const geo=orig.clone(),a=geo.attributes,idx=a.skinIndex,w=a.skinWeight;
  geo.userData={...orig.userData,meridianSkin:true};
  // assets/meridian_hero.glb: wagi poprawione w Blenderze (tools/blender/fix_skin.py), bez poprawek w locie
  const fixed=mesh.userData.meridianSkin===2;
  if(!fixed)each(body,i=>{
    const support=pos.getY(i)>1.16?names.indexOf('Spine'):pos.getY(i)>1.055?hips:pos.getX(i)>0?left:right;
    const ids=[idx.getX(i),idx.getY(i),idx.getZ(i),idx.getW(i)];
    const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
    const retain=smooth(pos.getY(i),1.16,1.32);
    let removed=0;
    for(let k=0;k<4;k++){
      if(/Hand|Arm|Shoulder/.test(names[ids[k]])){
        removed+=(1-retain)*weights[k];weights[k]*=retain;
      }
    }
    const originalBody=weights.reduce((v,n,k)=>v+(/Hand|Arm|Shoulder/.test(names[ids[k]])?0:n),0);
    if(originalBody>.1){
      for(let k=0;k<4;k++)if(!/Hand|Arm|Shoulder/.test(names[ids[k]])){
        weights[k]+=removed*weights[k]/originalBody;
      }
    }else{
      const k=weights.indexOf(Math.min(...weights));ids[k]=support;weights[k]+=removed;
    }
    idx.setXYZW(i,...ids);w.setXYZW(i,...weights);
  });
  const ends=[];
  each(cape,i=>{
    const y=pos.getY(i),t=1-smooth(y,1.44,1.58);
    if(t===0)return;
    if(!fixed){const top=idx.getX(i);
    idx.setXYZW(i,ch,top,0,0);w.setXYZW(i,t,1-t,0,0);}
    if(y<1.48)ends.push(i);
  });
  mesh.geometry=geo;
  const dynamic=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let i=0;i<pos.count;i++)dynamic.setXYZ(i,pos.getX(i),pos.getY(i),pos.getZ(i));
  dynamic.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',dynamic);
  const nrm=orig.getAttribute('normal'),dn=nrm?new T.BufferAttribute(new Float32Array(pos.count*3),3):null;
  if(dn){for(let i=0;i<pos.count;i++)dn.setXYZ(i,nrm.getX(i),nrm.getY(i),nrm.getZ(i));dn.setUsage(T.DynamicDrawUsage);geo.setAttribute('normal',dn)}
  // tkanina peleryny ma własną szorstkość (relief.js fabric): słońce w plecy nie robi z niej białej plamy
  const cl=new T.BufferAttribute(new Uint8Array(pos.count),1,true);each(cape,i=>cl.setX(i,1));geo.setAttribute('cloth',cl);
  const pivot=1.48,len=1.17;
  let time=0,current=0;
  // KINETIC: łańcuchy Verleta (motion/kinetic-cape.js); falowanie materiału zostaje jako drobny dodatek zależny od wiatru
  const chain=capeChain(mesh,ends,pos,ch,pivot,len),o=new T.Vector3(),q=new T.Vector3();
  function update(dt,wind=0,ctx={}){
    time+=dt;
    current=T.MathUtils.damp(current,T.MathUtils.clamp(wind,0,1),6.5,dt);
    chain.update(dt,{up:ctx.up,wind:current,water:!!ctx.water});
    for(let j=0;j<ends.length;j++){
      const i=ends[j],x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const t=(pivot-y)/len,r=(.012+.03*current)*t;
      chain.offset(j,o);
      dynamic.setXYZ(i,x+o.x+r*Math.sin(time*3.1-5*t+2*x),y+o.y,z+o.z-r*.6*Math.sin(time*4-7*t+3*x));
      if(dn){q.set(nrm.getX(i),nrm.getY(i),nrm.getZ(i));chain.rotate(j,q);dn.setXYZ(i,q.x,q.y,q.z)}
    }
    dynamic.needsUpdate=true;if(dn)dn.needsUpdate=true;
  }
  function dispose(){if(mesh.geometry===geo)mesh.geometry=orig;geo.dispose()}
  return {update,dispose,chain};
}
