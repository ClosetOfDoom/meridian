import * as T from 'three';
// Build both sides of each tapered, ribbed frond once. The existing instanced
// palm draw call and its wind transform carry the entire crown.
export function canopy(bank,seed){
 let v=seed|0;
 const rand=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
 const p=[],rgb=[],c=new T.Color(),end=new T.Color(),tmp=new T.Color();
 function tri(a,b,d,f){
  for(const q of [a,b,d,d,b,a]){
   p.push(q[0],q[1],q[2]);tmp.copy(c).lerp(end,q[3]).multiplyScalar(f);rgb.push(tmp.r,tmp.g,tmp.b)
  }
 }
 for(let i=0;i<15;i++){
  const a=i*2.39996+rand()*.24,x=Math.cos(a),z=Math.sin(a);
  const reach=6.7+rand()*4.6,lift=2.1+rand()*3.8,drop=i<10?4.8+rand()*4.1:1.75+rand()*3;
  const span=.86+rand()*.56;
  c.setHex(i<10?0x125736:0x317f3f);end.setHex(i<10?0x64b332:0xabca4c);
  function point(t,s,j){
   const w=s*(.10+span*Math.sin(Math.PI*t)),r=t*reach+w*w*.21+j;
   return [x*r-z*w,19.5+lift*Math.sin(t*1.98)-drop*t*t-.55*Math.abs(w),z*r+x*w,t]
  }
  for(let k=0;k<11;k++)for(const side of [-1,1]){
   const t=k/11,h=(k+1)/11,a=point(t,0,0),b=point(h,0,0),d=point(t,side,.15),e=point(h,side,-.06);
   const f=(side>0?1:.69)*(.88+rand()*.21);
   tri(a,d,b,f);tri(d,e,b,f)
  }
 }
 const old=bank.palm,g=new T.BufferGeometry();
 for(const [name,extra] of [['position',p],['color',rgb]]){
  const a=old.attributes[name].array,buf=new Float32Array(a.length+extra.length);
  buf.set(a);buf.set(extra,a.length);g.setAttribute(name,new T.BufferAttribute(buf,3))
 }
 bank.palm=g;old.dispose()
}
