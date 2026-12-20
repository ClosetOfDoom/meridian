import * as T from 'three';
export function turnArc(scene){
 const dir=new T.Vector3(),last=dir.clone(),right=dir.clone(),mid=dir.clone(),q=new T.Quaternion(),scale=dir.clone();
 let ready=false,bend=0;
 const tracks=[-1,1].map(side=>{
  const g=new T.PlaneGeometry(1,1,1,46),m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;void main(){float x=v.x*2.-1.;float y=v.y;float l=exp(-abs(x)*12.)+exp(-abs(x)*3.)*.45;
   gl_FragColor=vec4(vec3(1.,.28,.026)+vec3(1.,.62,.16)*exp(-abs(x)*9.),l*y*y);}`});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  return {mesh,side,g,points:Array.from({length:47},()=>({p:dir.clone(),r:dir.clone(),age:10})),len:0}
 });
 return (dt,root,h,fly,r)=>{
  if(dt===0)return;
  root.updateWorldMatrix(true,false);root.matrixWorld.decompose(mid,q,scale);
  if(!fly||dt>.1||!ready||mid.distanceTo(last)>Math.max(7*scale.x,h.spd*dt*3)){
   bend=0;ready=fly;for(const t of tracks){t.len=0;t.mesh.visible=false}last.copy(mid);return
  }
  last.copy(mid);
  const target=T.MathUtils.clamp(h.yawV/dt*.51-(h.strV||0)*.62,-1,1);
  bend=T.MathUtils.damp(bend,target,11,dt);
  right.set(1,0,0).applyQuaternion(q);
  for(const t of tracks){
   const {mesh,side,g,points}=t;
   for(let i=0;i<t.len;i++)points[i].age+=dt;
   const o=points.pop();points.unshift(o);o.age=0;
   o.p.set(side*1.41,0,-.52).multiplyScalar(r*scale.x).applyQuaternion(q).add(mid);
   const strength=Math.abs(bend)*(.6-.4*side*Math.sign(bend));
   o.r.copy(right).multiplyScalar(scale.x*(strength*.47+.048*h.boost));
   t.len=Math.min(t.len+1,points.length);
   while(t.len>1&&points[t.len-1].age>.34)t.len--;
   let active=false;
   for(let i=0;i<t.len;i++){
    const {p,r,age}=points[i],w=1-age/.34;
    if(r.lengthSq()>.003*scale.x*scale.x)active=true;
    for(let j=0;j<2;j++){dir.copy(p).addScaledVector(r,(2*j-1)*w);g.attributes.position.setXYZ(2*i+j,dir.x,dir.y,dir.z);g.attributes.uv.setY(2*i+j,w)}
   }
   mesh.visible=active&&t.len>1;g.setDrawRange(0,6*(t.len-1));g.attributes.position.needsUpdate=g.attributes.uv.needsUpdate=true
  }
 }
}
export function eruption(scene,b,n,pos,p,wet){
 const r=33+p*78,root=new T.Group();scene.add(root);root.position.copy(pos);
 root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},color:{value:new T.Color(wet?0x83deff:0xff9f37)}},
 vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float t;uniform vec3 color;void main(){
 float a=atan(v.y,v.x),r=length(v);
 float n=.5+.24*sin(19.*a+sin(54.*a+t*2.))+.16*cos(71.*a+30.*r);
 float f=exp(-abs(r-.95-.04*n)*71.)+.71*n*exp(-abs(r-.86)*12.);
 gl_FragColor=vec4(color,f*(1.-smoothstep(.08,.84,t)));}`});
 mat.forceSinglePass=true;
 const wave=new T.Mesh(new T.RingGeometry(.33,1.06,144),mat);wave.rotation.x=-Math.PI*.5;root.add(wave);
 const chips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1,flatShading:true}),130);
 root.add(chips);chips.frustumCulled=false;
 const list=Array.from({length:130},(_,i)=>{
  chips.setColorAt(i,new T.Color(wet?0x80eaff:i%6?0x724532:0xff9b27));
  return {a:i*2.399963,reach:.23+Math.random()*.92,h:.07+Math.random()*.43,size:.004+Math.random()**3*.035}
 });
 const o=new T.Object3D();let t=0;
 function dispose(){root.removeFromParent();for(const m of [wave,chips]){m.geometry.dispose();m.material.dispose();m.dispose?.()}}
 return {dispose,update(dt){
  t+=dt;if(t>1.8||b.cutT||b.absT){dispose();return false}
  mat.uniforms.t.value=t;wave.position.y=r*(.065+.18*t);wave.scale.setScalar(r*(.28+2.6*(1-Math.exp(-3.2*t))));
  for(let i=0;i<list.length;i++){
   const {a,reach,h,size}=list[i],d=r*(.15+reach*t),y=r*(.02+h*t)-b.g*t*t*.5;
   o.position.set(d*Math.cos(a),y,d*Math.sin(a));o.rotation.set(a+t*4,a-t*2,t*7);
   const k=r*size*(1-T.MathUtils.smoothstep(t,.64,1.72))*T.MathUtils.smoothstep(y,-2,3);
   o.scale.set(k*1.6,k*.74,k);o.updateMatrix();chips.setMatrixAt(i,o.matrix)
  }chips.instanceMatrix.needsUpdate=true;return true
 }}
}
