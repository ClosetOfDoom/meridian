import * as T from 'three';
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI,sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export const unfinished=b=>b.made&&b.birth<1;
const density=b=>b.n==='ZIELONA'?1:b.n==='LODOWA'?.84:.19;
export function air(b,h){
 const u=Math.max(0,h/b.R);
 return density(b)*Math.exp(-u/.051)*(1-sm(.16,.29,u))
}
export function gravity(b,d){
 const mass=b.mass??1,r=b.R*(b.size??1);
 return b.g*mass*(b.R/Math.max(r,d,1))**2*Math.min(1,d/Math.max(.001,r))*(1-sm(2.4,3.3,d/b.R))
}
export function skyLayer(G,F){
 const u={axis:{value:V()},sun:{value:G.sunDir},opacity:{value:0},color:{value:new T.Color()},horizon:{value:new T.Color()},time:{value:0},low:{value:0},day:{value:1}};
 const sky=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,uniforms:u,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform vec3 axis,sun,color,horizon;uniform float time,opacity,day,low;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 i=vec3(1,0,0);
    return mix(mix(mix(hash(a),hash(a+i),f.x),mix(hash(a+i.yxz),hash(a+i+i.yxz),f.x),f.y),
    mix(mix(hash(a+i.zyx),hash(a+i.zyx+i),f.x),mix(hash(a+i.zyx+i.yxz),hash(a+1.),f.x),f.y),f.z);}
   void main(){
    vec3 v=normalize(d);float h=dot(axis,v),s=max(dot(v,sun),0.);
    float horizonK=exp(-max(0.,h)*4.3);
    vec3 air=mix(color,horizon,horizonK);
    air=mix(vec3(.006,.013,.046)+.029*horizonK,air,day);
    air+=vec3(1.,.51,.18)*pow(s,9.)*horizonK*(1.-abs(2.*day-1.));
    air+=vec3(1.,.87,.57)*(pow(s,5000.)*4.+pow(s,49.)*.29)*day;
    vec3 q=v*3.1/(.37+max(h,0.))+vec3(time*.015,0.,0.);
    float n=noise(q)*.55+noise(q*2.15)*.27+noise(q*5.)*.13+noise(q*11.)*.05;
    float clouds=smoothstep(.53,.72,n)*smoothstep(.0,.17,h)*low;
    air=mix(air,mix(vec3(.045,.065,.14),vec3(.69,.78,.9)+.23*n,day),clouds*.85);
    gl_FragColor=vec4(air,clamp(opacity*(1.+.45*horizonK),0.,1.));}`
 }));
 sky.frustumCulled=false;sky.renderOrder=18;G.scene.add(sky);
 return function(){
  const cam=G.camera;let planet=null,best=1;
  for(const b of F.planets){
   if(b.absT>0||b.cutT>0||unfinished(b))continue;
   const h=cam.position.distanceTo(b.ctr)/b.R-1;
   if(h<best){best=h;planet=b}
  }
  sky.visible=false;F.air=null;
  if(!planet||best>.32)return;
  const b=planet,n=u.axis.value.subVectors(cam.position,b.ctr).normalize();
  const day=sm(-.21,.23,n.dot(G.sunDir)),a=1-sm(.055,.32,best);
  const thick=b.n!=='PIASKOWA';
  u.opacity.value=a*(thick?(.78+.22*day):.19+.23*day);
  u.day.value=day;u.time.value=G.S.t;u.low.value=(1-sm(.045,.12,best))*(thick?1:.27);
  u.color.value.setHex(!thick?0xbb6044:b.n==='ZIELONA'?0x2376d5:0x5b8abd);
  u.horizon.value.setHex(!thick?0xffca8b:b.n==='ZIELONA'?0xb8deef:0xdaecff);
  sky.position.copy(cam.position);sky.scale.setScalar(Math.max(320,b.R*.32));sky.visible=true;
  F.air={world:b.n,opacity:u.opacity.value,layer:best<.055?'TROPOSFERA':best<.12?'STRATOSFERA':best<.17?'MEZOSFERA':best<.255?'TERMOSFERA':'EGZOSFERA'};
 }
}
export function startGrowth(b,G){
 const g=new T.Group();g.position.copy(b.ctr);g.rotation.set(.31,.1,-.28);G.scene.add(g);
 let seed=b.seed*23;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const N=3400,positions=new T.BufferAttribute(new Float32Array(N*3),3),colors=new T.BufferAttribute(new Float32Array(N*3),3);
 const particles=Array.from({length:N},(_,i)=>{
 const c=new T.Color().setHSL(.055+rnd()*.065,.56,.4+rnd()*.41);colors.setXYZ(i,c.r,c.g,c.b);
 return {r:.43+1.54*rnd(),a:tau*rnd(),h:(rnd()-.5)*.24,end:.045+.665*rnd(),ecc:.015+.11*rnd()}
 });
 // Each swarm carries mass. Smaller particles dominate early, larger ones arrive later.
 const weights=particles.map(o=>o.end**1.95*(.25+o.r));
 const total=weights.reduce((a,b)=>a+b,0);
 const geo=new T.BufferGeometry();geo.setAttribute('position',positions);geo.setAttribute('color',colors);
 const dust=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:b.R*.011,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
 dust.frustumCulled=false;g.add(dust);
 const fragments=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xaa6741,flatShading:true,emissive:0x44160d}),130);
 fragments.frustumCulled=false;g.add(fragments);
 const o=new T.Object3D();
 const hot=new T.Mesh(b.mesh.geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{solid:{value:0},clock:{value:0}},
  vertexShader:`varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;uniform float solid,clock;
  void main(){vec3 p=normalize(v)*8.;
  float t=clock*.33;float f=sin(p.x+sin(p.z+t))*cos(p.y-t)+.54*sin(2.8*p.y+p.x+cos(p.z*3.+t))+.27*cos(p.z*6.+p.y*4.+t);
  float q=abs(f)*.51;
  float melt=1.-smoothstep(.02,.18,q+solid*1.45-.85);
  vec3 lava=mix(vec3(1.,.091,.008),vec3(1.7,.73,.11),.5+.5*sin(p.z+f*6.+t));
  vec3 crust=mix(vec3(.045,.019,.016),vec3(.26,.092,.03),clamp(q,0.,1.));
  gl_FragColor=vec4(mix(crust,lava,melt),1.-smoothstep(.53,1.,solid));}`
 }));
 hot.scale.setScalar(1.001);hot.renderOrder=.4;b.mesh.add(hot);
 const final=b.mesh.geometry.attributes.position,rest=final.array.slice();
 const sphere=rest.slice();
 for(let i=0;i<final.count;i++){o.position.fromBufferAttribute(final,i).setLength(b.R).toArray(sphere,i*3)}
 let last=-1;
 function tick(dt){
  b.birth=Math.min(1,b.birth+dt/24);
  if(b.birth>1-1e-8)b.birth=1;
  const k=b.birth,t=k*24;
  let gathered=0;
  for(let i=0;i<N;i++){const end=particles[i].end;gathered+=weights[i]*sm(end-.044,end+.033,k)}
  b.mass=.000008+.999992*(gathered/total);
  const size=b.size=Math.cbrt(b.mass);
  b.mesh.scale.setScalar(size);
  const relief=sm(.38,.87,k);
  if(Math.abs(relief-last)>.004||relief===1&&last!==1){
   for(let j=0;j<rest.length;j++)final.array[j]=sphere[j]+(rest[j]-sphere[j])*relief;
   final.needsUpdate=true;last=relief;
  }
  const fade=sm(.62,.95,k);
  b.atmM.material.uniforms.col.value.setHex(b.atm).multiplyScalar(fade);
  hot.material.uniforms.solid.value=sm(.29,.895,k);
  hot.material.uniforms.clock.value=t;
  if(b.wm)b.wm.scale.setScalar(.87+.13*sm(.705,.967,k));
  if(b.cl){b.cl.visible=k>.77;b.cl.material.uniforms.birth.value=sm(.77,.998,k)}
  for(let i=0;i<N;i++){
   const p=particles[i],f=Math.min(1,k/p.end),drift=sm(.0,1,f);
   const a=p.a+(t*.67+f*f*2.7)/(p.r**1.5);
   const radius=.996*size+p.r*(1-drift)*(1-p.ecc*Math.cos(a));
   const x=radius*b.R*Math.cos(a),y=b.R*p.h*(1-drift),z=radius*b.R*Math.sin(a);
   positions.setXYZ(i,f===1?0:x,f===1?0:y,f===1?0:z);
   if(i<fragments.count){
    o.position.set(x,y,z);o.rotation.set(a,p.a+t,a*.6);o.scale.setScalar((.007+.009*p.r)*b.R*(1-sm(.79,1,f)));o.updateMatrix();fragments.setMatrixAt(i,o.matrix)
   }
  }
  positions.needsUpdate=fragments.instanceMatrix.needsUpdate=true;
  if(k===1){
   g.removeFromParent();hot.removeFromParent();hot.material.dispose();geo.dispose();dust.material.dispose();fragments.geometry.dispose();fragments.material.dispose();fragments.dispose();b.evolve=null;
   b.grp.visible=true
  }
 }
 b.evolve=tick;tick(0)
}
// Lookup on the rendered Three SphereGeometry grid, including polar triangles.
const ray=new T.Ray(),aa=V(),bb=V(),cc=V(),point=V();
export function ground(b,n,fallback){
 if(!b.mesh||unfinished(b))return fallback(b,n);
 const g=b.reference||b.mesh.geometry,p=g.attributes.position;
 const {widthSegments:w,heightSegments:h}=g.parameters;
 const col=Math.min(w-1,Math.floor(((Math.atan2(n.z,-n.x)/tau+1)%1)*w));
 const row=Math.min(h-1,Math.floor(Math.acos(T.MathUtils.clamp(n.y,-1,1))/Math.PI*h));
 const a=row*(w+1)+col;
 ray.direction.copy(n);
 function test(i,j,k){
  return ray.intersectTriangle(aa.fromBufferAttribute(p,i),bb.fromBufferAttribute(p,j),cc.fromBufferAttribute(p,k),false,point)
 }
 let r=(test(a+1,a,a+w+2)||test(a,a+w+1,a+w+2))?point.length():fallback(b,n);
 for(const c of b.pits||[])r+=offset(c,n,b.R);
 return b.sea===undefined?r:Math.max(r,b.R*(1+b.sea))
}
function offset(c,n,R){
 const q=n.distanceTo(c.n)*R/c.r;
 if(q>1.3)return 0;
 const a=Math.atan2(c.v.dot(n),c.u.dot(n)),rough=.011*Math.sin(a*7)+.008*Math.sin(13*a)+.019*Math.cos(a*4);
 if(q>1.3)return 0;
 return c.r*((.092+rough)*Math.exp(-((q-.88-rough)**2)/.018)-.21*(1-sm(.18,.835,q)))*(1-sm(1.16,1.3,q))
}
export function excavate(b,normal,power,G,water){
 if(!b||unfinished(b)||b.cutT>0)return;
 const r=26+power*53,base=G.H.pos.clone(),n=normal.clone();
 if(!water){
  b.reference??=b.mesh.geometry;b.pits??=[];
  if(!b.pits.some(c=>n.distanceTo(c.n)*b.R<c.r*.55)){
   if(b.pits.length===8)b.pits.shift();
   const ax=V().crossVectors(n,Math.abs(n.y)<.9?V(0,1,0):V(1,0,0)).normalize();b.pits.push({n,r,u:ax,v:V().crossVectors(n,ax)});retessellate(b)
  }
 }
 const u=V().crossVectors(n,Math.abs(n.y)<.94?V(0,1,0):V(1,0,0)).normalize(),v=V().crossVectors(n,u);
 for(let i=0;i<96;i++){
  const a=i/96*tau,d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
  const pos=base.clone().addScaledVector(d,r*(.2+.65*Math.random()));
  const vel=d.multiplyScalar(24+power*74+Math.random()*39).addScaledVector(n,10+Math.random()*48);
  G.emit(...pos.toArray(),...vel.toArray(),.38+Math.random()*.54,1+Math.random()*3,water?0x9bdcff:i%6?0x98704d:0xffbc56,.85)
 }
}
function retessellate(b){
 const src=b.reference,p=src.attributes.position,c=src.attributes.color,I=src.index.array;
 const pts=Array.from(p.array),colors=Array.from(c.array),indices=[];
 const A=V(),B=V(),C=V(),d=V(),q=V(),N=V(),step=22;
 const margin=b.R*8/src.parameters.widthSegments;
 for(let j=0;j<I.length;j+=3){
  const ia=I[j],ib=I[j+1],ic=I[j+2];A.fromBufferAttribute(p,ia);N.copy(A).normalize();
  if(!b.pits.some(h=>N.distanceTo(h.n)*b.R<h.r*1.35+margin)){indices.push(ia,ib,ic);continue}
  B.fromBufferAttribute(p,ib);C.fromBufferAttribute(p,ic);
  let prev=[];
  for(let a=0;a<=step;a++){
   const row=[];
   for(let z=0;z<=step-a;z++){
    const u=a/step,v=z/step,w=1-u-v;
    q.copy(A).multiplyScalar(w).addScaledVector(B,u).addScaledVector(C,v);
    d.copy(q).normalize();let shade=1,rock=0,light=0;
    for(const pit of b.pits){const y=offset(pit,d,b.R);q.addScaledVector(d,y);const radius=d.distanceTo(pit.n)*b.R/pit.r;
    const ang=Math.atan2(pit.v.dot(d),pit.u.dot(d));
    const grit=.45+.21*Math.cos(17*ang+radius*8)+.22*Math.sin(74*ang-14*radius);
    const rim=Math.exp(-((radius-.9)**2)/.018);
    light=Math.max(light,.19*rim*(.37+grit)+.065*grit*sm(.22,.62,radius)*(1-sm(.66,.93,radius)));
    rock=Math.max(rock,1-sm(.86,1.09+.18*grit,radius));shade*=1-.7*(1-sm(.45,1.17,radius))}
    row.push(pts.length/3);pts.push(q.x,q.y,q.z);
    for(let k=0;k<3;k++){
      const original=(c.array[3*ia+k]*w+c.array[3*ib+k]*u+c.array[3*ic+k]*v)*shade;
      colors.push(T.MathUtils.lerp(original,(light+.028)*[1.42,.84,.52][k],rock))
    }
    if(a){indices.push(prev[z],row[z],prev[z+1]);if(z)indices.push(prev[z],row[z-1],row[z])}
   }prev=row
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 if(b.mesh.geometry!==b.reference)b.mesh.geometry.dispose();
 b.mesh.geometry=g
}
