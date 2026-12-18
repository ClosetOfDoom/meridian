import * as T from 'three';
import {fingerprint, body, cape} from './mask.js';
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
  each(body,i=>{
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
    const top=idx.getX(i);
    idx.setXYZW(i,ch,top,0,0);w.setXYZW(i,t,1-t,0,0);
    if(y<1.48)ends.push(i);
  });
  mesh.geometry=geo;
  const dynamic=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let i=0;i<pos.count;i++)dynamic.setXYZ(i,pos.getX(i),pos.getY(i),pos.getZ(i));
  dynamic.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',dynamic);
  const pivot=1.48;
  let time=0,current=0;
  function update(dt,wind=0){
    time+=dt;
    current=T.MathUtils.damp(current,T.MathUtils.clamp(wind,0,1),6.5,dt);
    for(const i of ends){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const h=pivot-y, t=h/1.17, phi=t*(.17+.47*current)+.078*Math.sin(time*4-7*t+3*x)*t;
      dynamic.setXYZ(i,x+.033*t*t*Math.sin(time*3-5*t),pivot-h*Math.cos(phi),z-h*Math.sin(phi));
    }
    dynamic.needsUpdate=true;
  }
  function dispose(){if(mesh.geometry===geo)mesh.geometry=orig;geo.dispose()}
  update(0);
  return {update,dispose};
}
