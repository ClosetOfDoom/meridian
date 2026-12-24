import * as T from 'three';
import {PX} from './gfx.js';
const V=(...a)=>new T.Vector3(...a),sat=x=>Math.max(0,Math.min(1,x));
export function casting(){
 const saved=[];
 return {reset(){for(const [bone,q] of saved)bone.quaternion.copy(q);saved.length=0},
 pose(hand,d,t,out){
  const elbow=hand.parent,arm=elbow.parent;
  const w=sat(t/.12);
  for(const [bone,end,weight] of [[arm,elbow,.36],[elbow,hand,.74]]){
   if(!bone.isBone)continue;
   saved.push([bone,bone.quaternion.clone()]);
   const axis=end.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize();
   if(axis.dot(d)<-.94)continue;
   const q=bone.parent.getWorldQuaternion(new T.Quaternion());
   const rot=new T.Quaternion().setFromUnitVectors(axis,d);
   rot.rotateTowards(new T.Quaternion(),Math.max(0,rot.angleTo(new T.Quaternion())-.68));
   const delta=q.clone().invert().multiply(rot).multiply(q);
   bone.quaternion.slerp(delta.multiply(bone.quaternion),w*weight)
  }
  hand.getWorldPosition(out);
  const mid=hand.children.find(o=>/Middle1$/.test(o.name));
  if(mid)out.lerp(mid.getWorldPosition(V()),.82)
 }}
}
export function reveal(parts){
 const cut={value:0};
 for(const mesh of [parts.core,parts.fuller,parts.glow]){
  mesh.material.onBeforeCompile=s=>{
   s.uniforms.front=cut;
   s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
   s.fragmentShader='varying vec3 localP;uniform float front;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float dist=front-localP.y+.17*sin(localP.x*9.+front*3.)+.09*cos(localP.x*17.+front);
    if(dist<0.)discard;
    outgoingLight+=vec3(3.,1.5,.36)*(1.-smoothstep(.0,.45,dist));
    #include <opaque_fragment>`)
  }
 }
 return (k,t,power)=>{
  const grip=sat(k*5),u=sat((k-.15)/.85);
  cut.value=11*u-.58;
  for(const o of [parts.guard,parts.grip,parts.gem,parts.pommel,parts.wraps])o.scale.setScalar(grip);
  parts.gs.position.y=2.9+Math.min(9.5,cut.value);
  // NOVA: ładunek rozgrzewa klingę (emisja), zamiast pompować płaski duszek i płaską aurę (wyglądały jak biała łopata)
  parts.gs.scale.setScalar((u===1?2:4.5)*grip*(1+.3*power));
  parts.glow.material.opacity=.16+.04*Math.sin(t*21)+.1*power;
  if(parts.core.material.emissiveIntensity!==undefined)parts.core.material.emissiveIntensity=.3+1.4*power*(.85+.15*Math.sin(t*31))
 }
}
export function constellation(g,c,clock){
 const geo=new T.BufferGeometry().setFromPoints(c.pts);
 geo.setAttribute('lum',new T.Float32BufferAttribute(c.s.map(s=>s[3]||1),1));
 geo.setAttribute('hue',new T.Float32BufferAttribute(c.s.flatMap((s,i)=>new T.Color(s[4]||[0xc0e2ff,0xffddb5,0xe6efff,0x92beff][i%4]).toArray()),3));
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{clock,uG:PX},
 vertexShader:`attribute float lum;attribute vec3 hue;uniform float clock,uG;varying vec3 col;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 float tw=1.+.065*sin(clock*1.83+position.x*.1);
 gl_PointSize=uG*clamp(23.*lum*tw*sqrt(24000./max(100.,-p.z)),10.,46.);
 col=hue*tw*smoothstep(30.,460.,-p.z);}`,
 fragmentShader:`varying vec3 col;void main(){vec2 uv=abs(gl_PointCoord*2.-1.);float r=length(uv);
 float a=exp(-r*r*85.)*2.+exp(-r*5.)*.63+.41*exp(-min(uv.x,uv.y)*40.-r*2.7);
 gl_FragColor=vec4(col*a*(1.-smoothstep(.72,1.,r)),1.);}`});
 g.add(new T.Points(geo,mat));
 const pts=[],colors=[];
 for(const [a,b] of c.e)for(const u of [.035,.19,.19,.81,.81,.965]){
  pts.push(c.pts[a].clone().lerp(c.pts[b],u));const gain=u<.1||u>.9?.04:1;
  colors.push(.09*gain,.29*gain,.62*gain)
 }
 g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts).setAttribute('color',new T.Float32BufferAttribute(colors,3)),new T.LineBasicMaterial({transparent:true,opacity:.43,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})))
}
export function phoenix(scene){
 const root=new T.Group();scene.add(root);root.visible=false;root.name='Duch Słońca';
 const ribbons=[],basis=new T.Matrix4(),z=V(),x=V(),y=V();
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false});
 // Curved, tapered vanes. Each has a raised keel and a shaded trailing edge.
 function feather(parent,a,b,c,width,tint,phase,tail=false){
  const n=14,geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((n+1)*9),3),colors=[],ix=[];
  const base=new T.Color(tint),axis=c.clone().sub(a).normalize(),side=V().crossVectors(axis,tail?V(0,1,0):V(0,0,1)).normalize();
  for(let i=0;i<=n;i++){
   const k=i*3;
   for(let j=0;j<3;j++){
    const color=base.clone().lerp(new T.Color(0xfff4b4),j===1?.67:.03).multiplyScalar((j===0?.55:1)*(.56+i/n*.62));
    colors.push(...color.toArray());
    if(i<n&&j<2)ix.push(k+j,k+j+1,k+j+3,k+j+3,k+j+1,k+j+4)
   }
  }
  geo.setIndex(ix);geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=new T.Mesh(geo,mat);parent.add(m);m.frustumCulled=false;
  const curve=new T.QuadraticBezierCurve3(a,b,c),p=V();
  ribbons.push(t=>{
   for(let i=0;i<=n;i++){
    const u=i/n,w=width*Math.pow(Math.sin(Math.PI*u),.69);
    curve.getPoint(u,p);p.y+=u*u*Math.sin(6*t+phase-4*u)*(tail?.64:.23);
    if(tail)p.x+=u*u*.53*Math.sin(4*t+phase-5*u);
    for(let j=-1;j<2;j++)pos.setXYZ(3*i+j+1,p.x+j*w*side.x,p.y+j*w*side.y+(j===0?.38*w:0),p.z+j*w*side.z+(j===0?.24*w:0))
   }pos.needsUpdate=true
  })
 }
 const wings=[];
 for(const s of [-1,1]){
  const wing=new T.Group();wing.scale.x=s;root.add(wing);wings.push([wing,s]);
  for(let i=0;i<11;i++){
   const u=i/10;
   feather(wing,V(.12,0,.2-u),V(2.4,.15+1.35*(1-u),.5-u*2),V(6.6-4.9*u,2.1-3.3*u,-.5-3*u),.33-.08*u,i%3?0xff8513:0xf1410b,i*.26)
  }
  for(let i=0;i<7;i++)feather(wing,V(0,.1,.2),V(1.7,.95,.56-i*.2),V(4-i*.44,1.51-i*.34,.24-i*.39),.25,i%3?0xffcd39:0x35d7cc,i*.26);
  for(let i=0;i<3;i++)feather(root,V(0,.54,1.5),V(.23*s,1.26,1),V(s*(.29+i*.32),1.69-i*.2,-.26),.11,0xffc333,i);
 }
 for(let i=-3;i<=3;i++)feather(root,V(0,0,-.56),V(.52*i,-.98,-3),V(.69*i,-1.7,-9+1.55*Math.abs(i)),.19,i%2?0xff7016:0x34e6e2,i*.54,true);
 for(let i=-3;i<=3;i++)feather(root,V(0,.52,1.84),V(.28*i,.6,-.21),V(.11*i,-.3,-2.36),.23,i%2?0xef5100:0xffbd16,i*.17,true);
 feather(root,V(0,.75,1.38),V(0,.73,2.11),V(0,.33,2.45),.23,0xffef76,0,true);
 return {root,update(p,up,fwd,right,t,size,target){
  root.position.copy(p);root.scale.setScalar(size);
  z.copy(fwd);if(target)z.lerp(x.copy(target.p).sub(p).normalize(),.42).normalize();
  x.crossVectors(up,z).normalize();y.crossVectors(z,x);
  root.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
  for(const [wing,s] of wings)wing.rotation.z=s*(.38*Math.sin(t*5.2)+.07*Math.sin(t*10.4));
  for(const fn of ribbons)fn(t)
 }}
}
export function fracture(scene,b){
 const count=390,geo=new T.DodecahedronGeometry(1,0),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=.86+.25*Math.sin(13*x+8*y+5*z);
  pos.setXYZ(i,x*k,y*k,z*k)
 }geo.computeVertexNormals();
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.92,flatShading:true}),count);
 mesh.frustumCulled=false;scene.add(mesh);mesh.position.copy(b.ctr);
 const [u,v]=b.cutBasis,m=new T.Object3D(),a=[];
 for(let i=0;i<count;i++){
  const th=i*2.39996,r=Math.random();
  a.push({d:u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v,Math.sin(th)),r,side:i%2?1:-1,start:i<140?r*.46:5.21+r*.96,size:(.005+.038*r*r)*(i<140?.5:1)});
  mesh.setColorAt(i,new T.Color(i%5?0x51332a:0xff7222))
 }
 return {update(t,off,k){
  for(let i=0;i<count;i++){
   const {d,r,side,start,size}=a[i],age=Math.max(0,t-start);
   const length=b.R*size*sat(age*7)*sat((6.9-t)*3)*sat((3-age)*1.5);
   m.position.copy(d).multiplyScalar(b.R*(.53+.47*r+age*(.13+.34*r))).addScaledVector(b.cutN,side*(off+b.R*(.1*age+.67*k)));
   m.rotation.set(i+age*2,r*age*6,i-age);m.scale.set(length*1.7,length*.55,length);m.updateMatrix();mesh.setMatrixAt(i,m.matrix)
  }mesh.instanceMatrix.needsUpdate=true
 },dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mesh.material.dispose()}}
}
