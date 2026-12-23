import * as T from 'three';
import {swarm} from './gravity.mjs';
const s=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const fire=`
 varying vec3 v,n;varying float heat;
 uniform float clock,opacity;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 i=vec3(1.,0.,0.);
return mix(mix(mix(h(a),h(a+i),f.x),mix(h(a+i.yxz),h(a+i+i.yxz),f.x),f.y),mix(mix(h(a+i.zyx),h(a+i.zyx+i),f.x),mix(h(a+i.zyx+i.yxz),h(a+1.),f.x),f.y),f.z);}
void main(){
 vec3 p=v*5.7;float t=clock*.1;
 float a=noise(p+vec3(t,0.,0.)),b=noise(p*2.7+a+t),c=noise(p*7.+b);
 float d=.53*a+.27*b+.14*c+.06*noise(p*15.);
 float cracks=1.-smoothstep(.0,.045,abs(d-.52));
 float molten=smoothstep(.72,.93,d+heat*.49);
 float diffuse=.28+.7*max(0.,dot(normalize(n),normalize(vec3(-.6,.6,1.))));
 vec3 rock=mix(vec3(.056,.026,.023),vec3(.31,.18,.11),c)*diffuse;
 vec3 magma=mix(vec3(.72,.027,.001),vec3(1.6,.58,.048),smoothstep(.41,.78,d));
 vec3 col=mix(rock,magma,molten)+heat*cracks*vec3(1.25,.27,.005);
 col+=pow(1.-abs(normalize(n).z),2.6)*vec3(.59,.085,.016)*heat;
 gl_FragColor=vec4(col,opacity);}`;
// Fixed-step trajectories, played on an accelerated clock. The disk represents
// a local feeding zone. Gravity uses macro-particles and dissipative mergers.
// Miękki okrągły sprite dla pyłu i iskier (zamiast kwadratów PointsMaterial). Jedna tekstura na całą grę.
let soft=null;
function softDot(){if(soft)return soft;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(.6,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,64,64);soft=new T.CanvasTexture(c);return soft}
// bryły zbijające się w planetę; osobna funkcja także dla prekompilacji (motion/warmup.js)
function rockMat(){return new T.ShaderMaterial({
  transparent:true,uniforms:{clock:{value:0},opacity:{value:1}},fragmentShader:fire,
  vertexShader:`varying vec3 v,n; varying float heat;
  attribute vec2 body;
  void main(){
   v=position;n=normalMatrix*mat3(instanceMatrix)*normal;heat=body.y;
   float f=sin(v.x*8.+v.z*4.)*cos(v.y*7.)+.44*sin(16.*v.z-10.*v.y);
   vec3 p=v*(1.+body.x*f);
   // Bryła przy kamerze kurczy się do zera (QA 21-creation: odłamek przelatywał przez kamerę).
   vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float rs=length((modelViewMatrix*instanceMatrix*vec4(1.,0.,0.,0.)).xyz);
   p*=smoothstep(rs*1.6,rs*4.5+40.,-c.z);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`})}
// PERF: próbka narodzin planety do prekompilacji: te same materiały (bryły instancjonowane, pył i iskry), nigdy nierysowana
export function growthSample(){
 const g=new T.Group(),geo=new T.IcosahedronGeometry(1,0);geo.setAttribute('body',new T.InstancedBufferAttribute(new Float32Array(2),2));
 const pts=new T.BufferGeometry();pts.setAttribute('position',new T.BufferAttribute(new Float32Array(3),3));pts.setAttribute('color',new T.BufferAttribute(new Float32Array(3),3));
 g.add(new T.InstancedMesh(geo,rockMat(),1),new T.Points(pts,new T.PointsMaterial({map:softDot(),vertexColors:true,transparent:true,blending:T.AdditiveBlending,size:1,depthWrite:false})),
  new T.Points(pts,new T.PointsMaterial({map:softDot(),size:1,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
 return g
}
export function startGrowth(b,G){
 const sim=swarm(b.seed),R=b.R,root=new T.Group();
 root.position.copy(b.ctr);root.rotation.set(.37,.2,-.18);root.scale.setScalar(R);G.scene.add(root);
 const state=sim.a.map(p=>({...p,into:p.id})),count=state.length;
 // Time-warp only the playback. Measure the contraction stage for this seed.
 const scout=swarm(b.seed);let end=0;
 while(scout.a.length>1&&end<5000){scout.advance();end++}
 const O=new T.Object3D(),color=new T.Color(),cols=new T.Color();
 const geo=new T.IcosahedronGeometry(1,9),mat=rockMat();
 const body=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
 geo.setAttribute('body',body);
 const rocks=new T.InstancedMesh(geo,mat,count);rocks.frustumCulled=false;root.add(rocks);
 const N=count*30,cloud=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(N*3),3),rgb=new T.BufferAttribute(new Float32Array(N*3),3);
 cloud.setAttribute('position',pts);cloud.setAttribute('color',rgb);
 const dust=new T.Points(cloud,new T.PointsMaterial({map:softDot(),vertexColors:true,transparent:true,blending:T.AdditiveBlending,size:R*.059,depthWrite:false}));
 dust.frustumCulled=false;root.add(dust);
 const seeds=new Float32Array(N*4);let r=b.seed;
 const rnd=()=>((r=(Math.imul(1664525,r)+1013904223)>>>0)/4294967296);
 for(let i=0;i<seeds.length;i++)seeds[i]=rnd();
 // Ejecta are visual tracers, not additional gravitating mass.
 const plumes=new T.BufferGeometry(),pl=new T.BufferAttribute(new Float32Array(480*3),3),lit=new T.BufferAttribute(new Float32Array(480*3),3);
 plumes.setAttribute('position',pl);plumes.setAttribute('color',lit);
 const sparks=new T.Points(plumes,new T.PointsMaterial({map:softDot(),size:R*.066,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sparks.frustumCulled=false;root.add(sparks);
 const eject=Array.from({length:480},()=>({t:-5}));let cursor=0;
 let age=0,steps=0,energy=0;
 b.mesh.visible=b.grp.visible=false;
 const final=b.mesh.geometry.attributes.position,rest=final.array.slice(),ball=rest.slice();
 for(let i=0;i<final.count;i++)O.position.fromBufferAttribute(final,i).setLength(.985*R).toArray(ball,i*3);
 function advance(dt){
  age=Math.min(5,age+dt);if(age>5-1e-8)age=5;
  const target=Math.round(end*s(.62,3.54,age));
  while(steps<target){
   sim.advance();steps++;
   for(const hit of sim.events){
    state[hit.from].into=hit.to;
    energy=Math.min(1,energy+hit.hit*12);
    if(hit.hit>.00015)for(let j=0;j<Math.min(104,5+hit.hit*1500);j++){
     const e=eject[cursor++%480],a=rnd()*6.283,h=.24+rnd()*1.8;
     Object.assign(e,{t:age,x:hit.x,y:hit.y,z:hit.z,vx:Math.sin(a)*h,vy:(rnd()-.5)*h,vz:Math.cos(a)*h})
    }
   }
   energy*=.995;
   for(const q of sim.a)state[q.id].goal=q;
   for(const p of state){
    let dest=state[p.into];while(dest.id!==dest.into)dest=state[dest.into];
    const q=dest.goal||dest,f=dest===p?.045:.032;
    for(const key of ['x','y','z'])p[key]+=(q[key]-p[key])*f;
    p.m+=((dest===p?q.m:0)-p.m)*.048;
    p.heat=q.heat||0
   }
  }
  const main=sim.a.reduce((p,q)=>p.m>q.m?p:q),cool=s(3.49,4.52,age),settle=s(3.29,3.7,age);
  b.mass=main.m;b.size=main.r;b.birth=age===5?1:Math.min(.999,age/5);
  b.stats={age,objects:sim.a.length,mass:main.m,merged:count-sim.a.length,cooling:Math.max(0,age-3.54),phase:age<.62?'dust':age<1.6?'planetesimals':age<3.36?'accretion':age<4.2?'magma':'crust'};
  root.rotation.y=.2+age*.51;
  mat.uniforms.clock.value=age;mat.uniforms.opacity.value=1-s(4.04,4.81,age);
  rocks.visible=age>.18&&age<4.81;
  let k=0;
  for(const p of state){
   const big=p.id===main.id;
   const radius=Math.cbrt(Math.max(0,p.m*(1-settle)+(big?settle:0)))*s(.18,.93,age);
   const cx=p.x*(1-settle),cy=p.y*(1-settle),cz=p.z*(1-settle);
   if(radius>.012){
    O.position.set(cx,cy,cz);O.rotation.set(p.spin+.67*age,p.spin,age*.26);
    O.scale.setScalar(radius);O.updateMatrix();rocks.setMatrixAt(k,O.matrix);
    body.setXY(k++,.185*(1-s(.22,.84,radius)),(.018+.86*s(.34,.95,radius)+.12*energy+.09*p.heat)*(1-cool))
   }
   if(age>3.64)continue;
   for(let j=0;j<30;j++){
    const i=p.id*30+j,h=i*4,ph=seeds[h]*6.283+age*1.04;
    const spread=(.82-.68*s(.05,.96,age)+.27*s(.94,2.,age))*(.17+seeds[h+1]);
    const d=spread+radius;
    pts.setXYZ(i,cx+d*Math.cos(ph),cy+(seeds[h+2]-.5)*spread*.61,cz+d*Math.sin(ph));
    const a=(.028+seeds[h+3]**5*.42)*(1-s(.7,1.56,age)*.69)*(1-settle)*Math.min(1,p.m*450);
    color.setRGB(a,a*(.35+.48*seeds[h]),a*.28);rgb.setXYZ(i,color.r,color.g,color.b)
   }
  }
  rocks.count=k;rocks.instanceMatrix.needsUpdate=body.needsUpdate=true;
  dust.visible=age<3.64;pts.needsUpdate=rgb.needsUpdate=true;
  let j=0;
  for(const e of eject){
   const d=age-e.t;if(d>.52)continue;const a=(1-d/.52)**2;
   pl.setXYZ(j,e.x+e.vx*d,e.y+e.vy*d,e.z+e.vz*d);lit.setXYZ(j++,a*2,a*.84,a*.23)
  }
  plumes.setDrawRange(0,j);pl.needsUpdate=lit.needsUpdate=true;
  if(age>=3.59){
   b.mesh.visible=true;
   const f=s(3.62,4.95,age);
   for(let i=0;i<rest.length;i++)final.array[i]=ball[i]*(1-f)+rest[i]*f;
   final.needsUpdate=true;
   if(b.wm)b.wm.scale.setScalar(.85+.15*s(4.17,4.89,age));
   b.atmM.material.uniforms.col.value.setHex(b.atm).multiplyScalar(s(3.77,4.96,age));
   if(b.cl){b.cl.visible=age>=4.37;b.cl.material.uniforms.birth.value=s(4.37,5,age)}
  }
  if(age===5){
   root.removeFromParent();for(const o of [rocks,dust,sparks]){o.geometry.dispose();o.material.dispose()}rocks.dispose();
   b.evolve=null;b.birth=b.mass=b.size=1;b.grp.visible=true
  }
 }
 b.evolve=advance;advance(0)
}
