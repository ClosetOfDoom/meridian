import * as T from 'three';
import {model} from './grove.js';
// Cross sections along the spine. Bake coat patterns into the instanced mesh.
function coat(rows,colors,tail=false){
 const verts=[],rgb=[],N=18;
 function point(i,j){
  const [z,y,w,h]=rows[i],a=2*Math.PI*j/N,side=Math.sin(a),up=Math.cos(a);
  const x=w*side;
  verts.push(x,y+h*up,z);
  const stripe=Math.sin(z*3.2+up*2.7);
  const c=new T.Color(colors[up<-.33?2:stripe>.61&&up>.04?1:0]);
  if(tail&&i>=rows.length-2)c.setHex(colors[2]);
  c.multiplyScalar(.7+.24*up+.15*side+.06*Math.sin(i*17+j%N*5));rgb.push(c.r,c.g,c.b)
 }
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){
  point(i,j);point(i+1,j);point(i,j+1);point(i,j+1);point(i+1,j);point(i+1,j+1)
 }
 const g=new T.BufferGeometry();
 for(const [k,v] of [['position',verts],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
 return g
}
export const limbs=['muzzle0','muzzle1','brush0','brush1','haunch0','haunch1','ankle','paw'];
export function fauna(bank,b){
 const dark=0x291e2a;
 for(let i=0;i<2;i++){
  const tones=i?[0x633344,0x331e32,0xc17b59]:b.eco===3?[0x9caec2,0x4b627b,0xfdf6e3]:[0xd8833b,0x94442b,0xffe6b6];
  const [fur,shade,cream]=tones;
  bank['beast'+i].dispose();
  bank['beast'+i]=coat([[-3.4,.15,0,0],[-3.1,.12,.87,.82],[-2.45,.14,1.3,1.26],[-1.8,.24,1.32,1.24],[-1,.32,1.09,1.04],[0,.16,1.15,1.31],[1,.09,1.36,1.56],[2,.19,1.41,1.59],[2.65,.5,1.21,1.38],[3.1,1,.97,1.12],[3.55,1.32,.75,.93],[3.9,1.42,0,0]],tones);
  bank['brush'+i]=coat([[-5.7,.3,0,0],[-4.8,0,.54,.52],[-3.6,-.26,.81,.76],[-2.3,-.25,.78,.69],[-1,.1,.51,.51],[0,0,.36,.33],[.4,0,0,0]],tones,true);
  bank['muzzle'+i]=model(p=>{
   p('rock',fur,0,.18,.21,1.21,1.2,1.35);
   p('rock',cream,0,-.24,1.08,.72,.56,1.09);
   p('rock',dark,0,-.05,2,.34,.23,.22);
   for(const a of [-1,1]){
    p('rock',cream,.84*a,-.26,.38,.53,.48,.8,0,0,.45*a);
    p('0,1,1,6',shade,.86*a,1.53,.1,.58,i?1.87:2.31,.45,-.21,0,-.27*a);
    p('0,1,1,5',i?0xff6532:0xe69776,.86*a,1.55,.39,.33,1.56,.12,-.21,0,-.27*a);
    p('rock',dark,.63*a,.32,1.12,.33,.23,.21,0,0,.23*a);
    p('bud',i?0xff7331:0xffdc71,.64*a,.35,1.27,.125,.11,.08);
    if(i)for(let k=0;k<3;k++)p('0,1,1,5',0xeb5328,.5*a,1.12-k*.18,-.6-k*.48,.32,1.79,.32,-1.03)
   }
  });
  bank['haunch'+i]=model(p=>p('1,.49,1,9',fur,0,-.79,0,.54,1.99,.64));
 }
 bank.ankle=model(p=>p('1,.57,1,8',dark,0,-.83,0,.286,1.84,.32));
 bank.paw=model(p=>p('rock',dark,0,0,.13,.32,.28,.52))
}
export function stride(o,put,t,dt,ds,ground){
 const stride=o.walk,run=o.pace=(o.pace||0)+(Math.min(1,ds/Math.max(.00001,dt)/15)-(o.pace||0))*(1-Math.exp(-11*dt));
 const phase=t*2+o.phase;
 const y=3.22+.16*run*Math.sin(2*stride)+.06*Math.sin(phase);
 const tilt=Math.atan2(ground(0,-2)-ground(0,2),4),pitch=T.MathUtils.clamp(tilt,-.36,.36);
 const kind=+!!o.hostile;
 const watch=(1-run)*(.5+.5*Math.sin(.63*t+o.phase*2.9));
 const graze=kind?0:Math.pow(watch,3);
 const look=(1-run)*.4*Math.sin(.87*t+o.phase);
 put('beast'+kind,0,y,0,pitch);
 put('muzzle'+kind,look*.54,y+1.48-3.54*Math.sin(pitch)-1.48*graze,3.64-.24*graze,pitch+.075*Math.sin(phase)+(o.warn?.36:0)+.76*graze,.062*Math.sin(.85*phase),look);
 put('brush'+kind,0,y+.61+2.9*Math.sin(pitch),-2.85,.13+.14*Math.sin(phase),0,.38*Math.sin(phase*1.35));
 for(const side of [-1,1])for(const end of [-1,1]){
  const u=(stride/(Math.PI*2)+(side===end?0:.5))%1,swing=u>.5,f=swing?2*u-1:2*u;
  const reach=Math.min(1,run*3)*(swing?2*f-1-.27*Math.sin(2*Math.PI*f):1-2*f)*1.24;
  const x=side*.87,z=end*2.06,hip=y-z*Math.sin(pitch);
  const lift=swing?Math.sin(Math.PI*f)*.84*run:0;
  const h=hip-ground(x,z+reach)-.26-lift;
  const a=-Math.atan2(reach,h),bend=end*Math.acos(T.MathUtils.clamp(Math.hypot(reach,h)/3.48,0,1));
  const knee=hip-1.74*Math.cos(a+bend),kz=z-1.74*Math.sin(a+bend);
  put('haunch'+kind,x,hip,z,a+bend);
  put('ankle',x,knee,kz,a-bend);
  put('paw',x,knee-1.74*Math.cos(a-bend),kz-1.74*Math.sin(a-bend))
 }
}
