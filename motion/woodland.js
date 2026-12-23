import * as T from 'three';
import {model,random} from './grove.js';
// Generate each species once. Near trees add a second instanced layer of leaves.
export function woodland(bank,b){
 const j=b.eco===1,d=b.eco===2,w=b.eco===3;
 const bark=j?0x62402c:d?0x754133:0x50342e;
 const palette=j?[0x2a6334,0x4a8f3c,0x79ad38,0xb6d25a]:d?[0x65592c,0x968137,0xabba48,0xe3c95a]:[0x0d3442,0x185663,0x307771,0x9ebfb9];
 for(let k=0;k<4;k++){
  const r=random(b.seed+937*k),h=(j?20:d?10:21)*(1+r()*.54),p=[],c=[];
  const vec=(...a)=>new T.Vector3(...a);
  function blade(x,y,z,a,l,width,lift,tint){
   const u=Math.cos(a),v=Math.sin(a),q=l*.47,B=vec(x,y,z),tip=vec(x+u*l,y+lift,z+v*l);
   const L=vec(x+q*u-width*v,y+lift*.62+.13,z+q*v+width*u),R=vec(x+q*u+width*v,y+lift*.42,z+q*v-width*u);
   for(const v of [B,L,tip,B,tip,R]){p.push(v.x,v.y,v.z);const f=v===B?.54:v===tip?1.26:1;c.push(tint.r*f,tint.g*f,tint.b*f)}
  }
  const tree=model(part=>{
   const bend=(r()-.5)*.24;
   part('.52,1,1,8',bark,0,h*.45,0,1.52,h*1.04,1.52,0,0,bend);
   for(let q=0;q<7;q++){
    const a=q*2.399;
    part('.12,1,1,5',bark,1.56*Math.cos(a),.84,1.56*Math.sin(a),.76,4.55,.79,0,-a,1.05)
   }
   for(let i=0;i<(w?21:13);i++){
    const a=i*2.39996+r()*.38,f=i/(w?21:13),len=(w?7.4*(1-f)+1.4:(d?8:6)*(1-f*.56))*(.63+r()*.69);
    const base=h*((w?.19:.54)+f*(w?.86:.40)),rise=w?1.8:Math.min(h*.49,h-base+1.9)*(d?.63:.9),cx=-bend*(base-h*.45);
    const u=Math.cos(a),v=Math.sin(a),x=cx+u*len,y=base+rise,z=v*len;
    part('.24,1,1,5',bark,cx+u*len*.5,base+rise*.5,z*.5,.47,Math.hypot(len,rise),.5,0,-a,-Math.atan2(len,rise));
    const rad=w?len*.56+1.1:(d?4.6:4.15)+r()*1.7;
    for(let n=0;n<3;n++){
     const a2=a+n*2.1,X=x+Math.cos(a2)*rad*.45,Y=y+r()*(w?1:2),Z=z+Math.sin(a2)*rad*.45;
     if(!j)part('bud',palette[(i+n)%3],X,Y,Z,rad*.81,w?1.55:d?.86:1.9,rad*.7,0,a2,.19);
     if(w&&n!==2)part('bud',0xe8f5f7,X,Y+1.02,Z,rad*.75,.78,rad*.67,0,a2,.19);
     for(let l=0;l<19;l++){
      const az=r()*6.283,t=r()*1.76-.77,R=rad*Math.sqrt(Math.max(0,1-t*t))*(.52+.39*r());
      const tint=new T.Color(w&&t>.49?0xe5f3f5:palette[Math.floor(r()*2)+(t>.13?2:0)]).multiplyScalar(.69+r()*.65);
      blade(X+R*Math.cos(az),Y+t*(w?1.52:d?1.02:2.31),Z+R*Math.sin(az),az,.91+r()*1.91,.32+r()*.46,w?-1.35:r()*1.7-.85,tint)
     }
    }
    if(j&&i%3===0)for(let f=0;f<3;f++)part('box',0x2a713f,x+f*.42,y-4,z,.059,3+r()*4,.08,0,0,.07)
   }
  });
  const leaves=new T.BufferGeometry();
  for(const [name,data] of [['position',p],['color',c]])leaves.setAttribute(name,new T.Float32BufferAttribute(data,3));
  bank['treeFar'+k]=bank['tree'+k];bank['tree'+k]=tree;bank['leaves'+k]=leaves;
 }
 // Distinct silhouettes on the same house footprint.
 for(let k=0;k<3;k++)bank['roof'+k]=model(part=>{
  const trim=d?0xeeb671:j?0xe4ac51:0xc2dcdf,paint=d?0xa13326:j?0x166d74:0x385472;
  if(k===0){
   for(const x of [-7,7]){
    part('box',bark,x,5,10,.34,5,.34);
    part('box',trim,x,10,10,.64,.34,.64)
   }
   for(let i=-5;i<=5;i++)part('box',i%2?paint:trim,i*1.44,11,10,.73,.11,3.8,.22);
  }else if(k===1){
   for(const x of [-6,6]){
    part('box',bark,x,15,0,1.47,11,1.52);
    part('box',trim,x,26,0,1.92,.58,1.88);
    part('box',paint,x,27,0,1.62,.45,1.62)
   }
  }else{
   const h=d?24:j?31:39;
   part('.4,1,1,7',trim,0,h,0,.52,14,.52);
   part('box',paint,3,h+4,0,3.2,1.64,.15,0,.03,.08);
   part('box',trim,3,h+3,0,3.2,.19,.16,0,.03,.08);
   for(let i=0;i<10;i++){const a=i*.6283;part('box',trim,11*Math.sin(a),12,11*Math.cos(a),.33,1.37,.35,0,a)}
  }
 });
}
