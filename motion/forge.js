import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {swarm,stepSize} from './gravity.mjs';
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const vert=`varying vec3 v,n;void main(){v=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const frag=`varying vec3 v,n;uniform float heat,clock,alpha;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 i=vec3(1.,0.,0.);
return mix(mix(mix(h(a),h(a+i),f.x),mix(h(a+i.yxz),h(a+i+i.yxz),f.x),f.y),mix(mix(h(a+i.zyx),h(a+i.zyx+i),f.x),mix(h(a+i.zyx+i.yxz),h(a+1.),f.x),f.y),f.z);}
void main(){
 vec3 p=v*18.;float t=clock*.1;
 float a=noise(p+vec3(t,0.,0.)),b=noise(p*2.7+a+t),c=noise(p*7.+b);
 float d=.53*a+.27*b+.14*c+.06*noise(p*15.);
 float cracks=1.-smoothstep(.0,.045,abs(d-.52));
 float molten=smoothstep(.72,.93,d+heat*.49);
 float diffuse=.28+.7*max(0.,dot(normalize(n),normalize(vec3(-.6,.6,1.))));
 vec3 rock=mix(vec3(.056,.026,.023),vec3(.31,.18,.11),c)*diffuse;
 vec3 magma=mix(vec3(.72,.027,.001),vec3(1.6,.58,.048),smoothstep(.41,.78,d));
 vec3 col=mix(rock,magma,molten)+heat*cracks*vec3(1.25,.27,.005);
 col+=pow(1.-abs(normalize(n).z),2.6)*vec3(.59,.085,.016)*heat;
 gl_FragColor=vec4(col,alpha);}`;
export function startGrowth(b,G){
 const sim=swarm(b.seed),root=new T.Group(),R=b.R;
 root.position.copy(b.ctr);root.rotation.set(.25,.3,-.25);G.scene.add(root);
 const uniforms={heat:{value:0},clock:{value:0},alpha:{value:1}};
 const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,transparent:true,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const N=64,D=4,field=new MarchingCubes(N,mat,false,false,28000);
 field.scale.setScalar(D*R);field.isolation=1;field.frustumCulled=false;root.add(field);
 const count=sim.a.length,cache=sim.a.map(p=>({...p,target:p.id})),tmp=new T.Object3D();
 const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.9,flatShading:true}),count);
 stones.frustumCulled=false;root.add(stones);
 const colors=new T.Color(),sparks=[];
 const size=count*18,xyz=new T.BufferAttribute(new Float32Array(3*size),3);
 const attr=new T.BufferAttribute(new Float32Array(3*size),3),geo=new T.BufferGeometry();
 geo.setAttribute('position',xyz);geo.setAttribute('color',attr);
 const dust=new T.Points(geo,new T.PointsMaterial({size:R*.011,blending:T.AdditiveBlending,vertexColors:true,transparent:true,depthWrite:false}));
 dust.frustumCulled=false;root.add(dust);
 for(let i=0;i<size;i++){colors.setHSL(.04+.08*((i*.747)%1),.68,.46+.32*((i*.826)%1));attr.setXYZ(i,colors.r,colors.g,colors.b)}
 let age=0,bank=0,cooling=0,energy=0,renderDebt=.05;
 b.mesh.visible=false;b.grp.visible=false;
 const final=b.mesh.geometry.attributes.position,rest=final.array.slice();
 const dir=rest.slice();for(let i=0;i<final.count;i++)tmp.position.fromBufferAttribute(final,i).normalize().toArray(dir,i*3);
 function sample(){
  field.reset();
  for(const p of cache){
   if(p.r<.085)continue;
   const step=N/(D*2),x=N*.5+p.x*step,y=N*.5+p.y*step,z=N*.5+p.z*step;
   const rr=p.r*step,inv=1/(rr*rr),lim=rr*1.41;
   for(let k=Math.max(1,Math.floor(z-lim));k<Math.min(N-1,z+lim);k++)
   for(let j=Math.max(1,Math.floor(y-lim));j<Math.min(N-1,y+lim);j++)
   for(let i=Math.max(1,Math.floor(x-lim));i<Math.min(N-1,x+lim);i++){
    const rugged=(1-smooth(.3,1,p.r))*.27;
    const f=1.96-((x-i)**2+(y-j)**2+(z-k)**2)*inv+rugged*(Math.sin((x-i)*1.78+p.spin)*Math.cos((y-j)*1.2)+.55*Math.cos((z-k)*2.1));
    if(f>0)field.field[k*N*N+j*N+i]+=f*f/.9216;
   }
  }
  field.update()
 }
 function tick(dt){
  age+=dt;bank+=dt*.78;renderDebt+=dt;
  while(bank+1e-10>=stepSize){
   bank-=stepSize;
   if(sim.a.length>1){
    sim.advance();
    for(const ev of sim.events){
     cache[ev.from].target=ev.to;energy=Math.min(1,energy+ev.hit*15);
     if(ev.hit>.002){const pos=new T.Vector3(ev.x,ev.y,ev.z).multiplyScalar(R).applyQuaternion(root.quaternion).add(b.ctr);
      G.burst(pos,Math.min(56,Math.round(9+ev.hit*400)),R*.39,.56,R*.008,0xff9637)}
    }
   }else cooling+=stepSize/.78;
   energy*=.995;
   for(const p of sim.a){
    const c=cache[p.id];c.goal=p;
   }
   for(const p of cache){
    let target=cache[p.target];while(target.id!==target.target)target=cache[target.target];
    const q=target.goal||target;
    const gain=1-Math.exp(-stepSize*(p===target?9:5));
    for(const k of ['x','y','z'])p[k]+=(q[k]-p[k])*gain;
    p.r+=((target===p?q.r:0)-p.r)*gain*.72;
    p.heat=target.goal?.heat||0
   }
  }
  const main=sim.a.reduce((a,p)=>a.m>p.m?a:p),k=smooth(.3,8,cooling);
  b.mass=main.m;b.size=main.r;b.birth=sim.a.length===1?.7+.3*k:.7*main.m;
  b.stats={age,objects:sim.a.length,mass:main.m,merged:count-sim.a.length,cooling};
  uniforms.clock.value=age;uniforms.heat.value=(.025+.94*smooth(.06,.68,main.m)+.38*energy)*(1-smooth(.4,5.9,cooling));
  uniforms.alpha.value=1-smooth(3.1,6.45,cooling);
  root.rotation.y+=dt*(.24-.15*k);
  if(renderDebt>=1/30-1e-7){sample();renderDebt=0}
  for(const p of cache){
   tmp.position.set(p.x*R,p.y*R,p.z*R);tmp.rotation.set(p.spin+age*.39,p.spin,age*.26);
   const r=R*p.r*(1-smooth(.094,.23,p.r));
   tmp.scale.set(r*1.1,r*.95,r);tmp.updateMatrix();stones.setMatrixAt(p.id,tmp.matrix);
   colors.setRGB(.33+p.heat,.19+.23*p.heat,.11);stones.setColorAt(p.id,colors);
   for(let j=0;j<18;j++){
    const i=p.id*18+j,a=i*2.4+age*(.57+j*.028),s=(.21+.047*j)*Math.min(1,p.r*8)*R;
    xyz.setXYZ(i,p.x*R+s*Math.sin(a),p.y*R+.29*s*Math.sin(2*a+j),p.z*R+s*Math.cos(a));
   }
  }
  stones.instanceMatrix.needsUpdate=stones.instanceColor.needsUpdate=xyz.needsUpdate=true;
  dust.material.opacity=.79*(1-smooth(.33,.995,main.m));dust.visible=dust.material.opacity>.003;
  if(cooling>.85){
   b.mesh.visible=true;
   const relief=smooth(.85,5.8,cooling);
   for(let j=0;j<rest.length;j++)final.array[j]=dir[j]*R*.966*(1-relief)+rest[j]*relief;
   final.needsUpdate=true;
   if(b.wm)b.wm.scale.setScalar(.9+.1*smooth(4.6,7.44,cooling));
   b.atmM.material.uniforms.col.value.setHex(b.atm).multiplyScalar(smooth(3,7,cooling));
   if(b.cl){b.cl.visible=cooling>5;b.cl.material.uniforms.birth.value=smooth(5,8,cooling)}
  }
  if(k===1){
   root.removeFromParent();for(const m of [dust,stones,field]){m.geometry.dispose();m.material.dispose()}stones.dispose();
   b.evolve=null;b.birth=b.mass=b.size=1;b.grp.visible=true
  }
 }
 b.evolve=tick;tick(0)
}
