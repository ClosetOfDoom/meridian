// PANTHEON: wtórna deformacja skóry Lewiatana w shaderze (przed skinningiem, w przestrzeni wiązania).
// Szczęka: wierzchołki żuchwy (maska z rigu, sprawdzona w test/pantheon/rig-view.cjs) obracają się
// wokół zawiasu. Płetwy: kolce dalej od osi kręgosłupa falują wzdłuż stycznej kości, z fazą zależną
// od położenia na ciele i strony (lewa/prawa płetwa nie poruszają się razem).
const HINGE=[0,.015,.2],SLOPE=.35;
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function skinAttributes(T,mesh){
 const geo=mesh.geometry;
 if(geo.userData.pantheon)return geo.userData.pantheon;
 const P=geo.attributes.position,S=geo.attributes.skinIndex,W=geo.attributes.skinWeight,n=P.count;
 const bones=mesh.skeleton.bones,inv=mesh.skeleton.boneInverses;
 const J=inv.map(m=>new T.Vector3().setFromMatrixPosition(m.clone().invert()));
 const idx=bones.map(b=>+b.name.slice(5));
 const dom=new Uint8Array(n);
 for(let i=0;i<n;i++){let b=0,m=-1;for(let k=0;k<4;k++){const w=W.getComponent(i,k);if(w>m){m=w;b=S.getComponent(i,k)}}dom[i]=idx[b]}
 const joint=[];for(let i=0;i<bones.length;i++)joint[idx[i]]=J[i];
 // odległość wierzchołka od odcinka kości i promień ciała (35. percentyl) dla każdej kości 0..18
 const radial=new Float32Array(n),tan=[],lists=Array.from({length:19},()=>[]);
 const v=new T.Vector3(),a=new T.Vector3(),d=new T.Vector3();
 for(let b=0;b<19;b++)tan[b]=new T.Vector3().subVectors(joint[b+1],joint[b]);
 for(let i=0;i<n;i++){
  const b=dom[i];if(b>18)continue;
  v.fromBufferAttribute(P,i);a.copy(joint[b]);d.copy(tan[b]);
  const t=Math.max(0,Math.min(1,v.clone().sub(a).dot(d)/d.lengthSq()));
  radial[i]=v.distanceTo(a.addScaledVector(d,t));lists[b].push(radial[i]);
 }
 const r0=lists.map(l=>{l.sort((x,y)=>x-y);return l[Math.floor(l.length*.35)]||.02});
 // długość łuku od głowy (kość 19) do każdej kości
 const arc=new Float32Array(26);for(let b=18;b>=0;b--)arc[b]=arc[b+1]+tan[b].length();
 const jaw=new Float32Array(n),fin=new Float32Array(n*4);
 let jawN=0,finN=0;
 for(let i=0;i<n;i++){
  const b=dom[i],x=P.getX(i),y=P.getY(i),z=P.getZ(i);
  if(b>=19){
   if(z<.02||z>.4)continue;
   const s=(y-HINGE[1])+(z-HINGE[2])*SLOPE;
   if(s<0){jaw[i]=Math.min(1,-s/.04)*Math.min(1,(.4-z)/.04);jawN++}
   continue;
  }
  const w=smooth(r0[b]*1.25,r0[b]*2.4,radial[i]);if(w<=0)continue;
  const t=tan[b].clone().normalize().multiplyScalar(-(radial[i]-r0[b])*.42*w);
  // strona płetwy: znak składowej bocznej (oś X modelu) przesuwa fazę o pół okresu
  const sideK=x-(joint[b].x+joint[b+1].x)/2>0?0:Math.PI;
  fin.set([t.x,t.y,t.z,arc[b]*9.5+sideK],i*4);finN++;
 }
 geo.setAttribute('aJaw',new T.BufferAttribute(jaw,1));
 geo.setAttribute('aFin',new T.BufferAttribute(fin,4));
 return geo.userData.pantheon={jawN,finN,arc,hinge:new T.Vector3(...HINGE)};
}
export function skinUniforms(T){
 return {uJaw:{value:0},uFinT:{value:0},uFinA:{value:0},uHinge:{value:new T.Vector3(...HINGE)}};
}
// Wstrzyknięcie do MeshStandardMaterial (onBeforeCompile). Zwraca zmieniony shader.
export function skinChunk(s,u){
 Object.assign(s.uniforms,u);
 s.vertexShader='attribute float aJaw;attribute vec4 aFin;uniform float uJaw,uFinT,uFinA;uniform vec3 uHinge;\n'+s.vertexShader
  .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float ja=uJaw*aJaw,jc=cos(ja),js=sin(ja);objectNormal=vec3(objectNormal.x,jc*objectNormal.y-js*objectNormal.z,js*objectNormal.y+jc*objectNormal.z);}')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n{float ja=uJaw*aJaw,jc=cos(ja),js=sin(ja);vec3 jp=transformed-uHinge;transformed=uHinge+vec3(jp.x,jc*jp.y-js*jp.z,js*jp.y+jc*jp.z);\n transformed+=aFin.xyz*uFinA*sin(uFinT-aFin.w);}');
 return s;
}
