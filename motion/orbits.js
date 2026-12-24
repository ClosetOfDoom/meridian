import * as T from 'three';
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI;
function comet(group,index,sun){
 const cold=index%2===0;
 const tail=new T.Mesh(new T.PlaneGeometry(1,1,80,1),new T.ShaderMaterial({
  uniforms:{time:{value:0},tint:{value:new T.Color(cold?0x4abaff:0xff9f40)}},
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=vec3(uv.x,(uv.y-.5)*(.14+uv.x),0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float time;uniform vec3 tint;varying vec2 v;
  void main(){float x=v.x,y=v.y-.5;
  float n=.5+.5*sin(y*134.+x*14.-time*2.7+sin(y*45.+time*1.7+x*5.));
  float dust=exp(-abs(y-.15*x)*8.)*(.33+.67*n)*1.13;
  float ion=exp(-abs(y+.12*x+.008*sin(x*24.-time*5.))*65.);
  float a=pow(1.-x,1.42)*(1.-smoothstep(.31,.5,abs(y)));
  gl_FragColor=vec4((dust*tint+ion*vec3(.46,.79,1.))*1.6,a);}`
 }));
 tail.material.forceSinglePass=true;tail.frustumCulled=false;group.add(tail);
 const head=new T.Sprite(new T.SpriteMaterial({map:halo(),color:cold?0x88eaff:0xffc270,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
 head.scale.setScalar(325);group.add(head);
 const back=V(),across=V(),normal=V(),m=new T.Matrix4();
 return (o,t,camera,velocity)=>{
  tail.visible=head.visible=o.alive;if(!o.alive)return;
  head.position.copy(o.p);tail.position.copy(o.p);
  back.copy(sun).negate().addScaledVector(velocity,-.43).normalize();
  across.subVectors(camera.position,o.p).cross(back).normalize();normal.crossVectors(back,across);
  tail.quaternion.setFromRotationMatrix(m.makeBasis(back,across,normal));
  tail.scale.set(1650+index*110,550,1);tail.material.uniforms.time.value=t
 }
}
let map;
function halo(){
 if(map)return map;
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 for(const [t,a] of [[0,1],[.12,1],[.25,.48],[.5,.1],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
 x.fillStyle=g;x.fillRect(0,0,128,128);return map=new T.CanvasTexture(c)
}
export function orbits(G,worlds){
 let seed=43575,t=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const group=new T.Group();group.name='Orbital fields';G.scene.add(group);
 const body=new T.Object3D(),iq=new T.Quaternion(),q=V(),axis=V(),vel=V(),rocks=[],junk=[],comets=[];
 const cycles=[{ctr:V(0,0,-2450),R:1150},...worlds.slice(0,3),{ctr:V(),R:13900}];
 const palette=[0x806968,0x737993,0x536982,0xb89884,0x7e8891];
 for(const [i,w] of cycles.entries()){
  const plane=new T.Quaternion().setFromEuler(new T.Euler([.11,-.26,.4,.19,-.38][i],0,[.18,.27,-.23,-.33,.23][i]));
  for(let k=0;k<110;k++){
   const a=tau*(Math.floor(k/10)/11+random()*.048),rr=w.R*(1.34+.42*random());
   const o={p:V(),s:9+Math.pow(random(),2)*Math.min(4500,w.R)*.022,alive:true,a,rr,ctr:w.ctr,plane,y:(random()-.5)*w.R*.09,
    rate:(15+random()*11)/rr,spin:random()*.31,rot:random()*6};
   rocks.push(o);G.A.push(o)
  }
  for(let j=0;j<68;j++){
   const d=j%3?380:100,a=(j%3)*1.98+.38;
   const o={p:V(Math.cos(a)*w.R*1.48+(random()-.5)*d,(random()-.5)*d*.55,Math.sin(a)*w.R*1.48+(random()-.5)*d).applyQuaternion(plane).add(w.ctr),
    alive:true,spin:random()-.5,scale:3+random()**3*23,dir:V(random()-.5,random()-.5,random()-.5).normalize(),seed:random()*6};
   junk.push(o)
  }
 }
 for(let i=0;i<5;i++){
  const o={p:V(),s:21+i*4,alive:true,a:[1.22,3.8,4.92,1.72,.9][i],rate:.083-i*.011,rr:3800+i*1950,
  ctr:V(0,0,-5750),plane:new T.Quaternion().setFromEuler(new T.Euler(i===0?1.39:i===1?1.17:.11+.42*i,.1*i,.29*i)),spin:.24,rot:i,fx:comet(group,i,G.sunDir)};
  comets.push(o);G.A.push(o)
 }
 function inst(geo,count){
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({metalness:.18,roughness:.8,flatShading:true,vertexColors:!!geo.attributes.color}),count);
  m.frustumCulled=false;group.add(m);return m
 }
 const shapes=Array.from({length:3},(_,k)=>{
  const geo=new T.IcosahedronGeometry(1,2),p=geo.attributes.position;
  const colors=[],hollow=V(.65,.15,-.6).normalize();
  for(let j=0;j<p.count;j++){
   q.fromBufferAttribute(p,j);const radius=q.distanceTo(hollow);
   const vein=Math.sin(q.x*13+k)*Math.cos(8*q.y+q.z*7),pit=Math.max(0,1-radius*2.35);
   const f=.94+.117*vein+.087*Math.sin(q.z*11)+.093*Math.sin(q.x*4+q.y*2)-.29*pit;
   const shade=(.77+.22*vein+.14*Math.cos(21*q.z+q.y*5))*(1-pit*.79);
   colors.push(shade,shade*(1-.09*vein),shade*(1-.14*vein));
   p.setXYZ(j,q.x*f*(1.09-k*.09),q.y*f*(.68+k*.11),q.z*f)
  }geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return inst(geo,Math.ceil((rocks.length+comets.length)/3))
 });
 const pod=inst(new T.CylinderGeometry(.13,.25,.72,8),junk.length);
 const rib=inst(new T.BoxGeometry(.035,.13,.52),junk.length*3);
 const plate=inst(new T.BoxGeometry(1,.08,.52),junk.length),rail=inst(new T.BoxGeometry(1.09,.12,.064),junk.length);
 const all=rocks.concat(comets);
 all.forEach((o,j)=>shapes[j%3].setColorAt(Math.floor(j/3),new T.Color(o.fx?0xaffcff:palette[j%5])));
 junk.forEach((o,j)=>{pod.setColorAt(j,new T.Color(j%2?0xb8a390:0x62697c));for(let k=0;k<3;k++)rib.setColorAt(3*j+k,new T.Color(j%2?0xa9d0df:0x926b3c));plate.setColorAt(j,new T.Color([0x325594,0x68636a,0x944828,0x363956][j%4]));rail.setColorAt(j,new T.Color(j%2?0xd7bd88:0x9eaabe))});
 const initial=G.A.length-all.length;
 function hitJunk(c,r){let n=0;for(const o of junk){if(!o.alive)continue;const px=o.p.x-c.x,py=o.p.y-c.y,pz=o.p.z-c.z,rr=r+o.scale*1.6+65;if(px*px+py*py+pz*pz<rr*rr){o.alive=false;n++;G.burst(o.p,14,90+o.scale*3,.7,3+o.scale*.15,0xd7bd88);}}if(n){G.S.shake=Math.max(G.S.shake,.12)}return n}
 function update(dt){
  group.visible=G.S.mode==='free';if(!group.visible)return;
  t+=dt;
  for(let j=0;j<all.length;j++){
   const o=all[j],a=o.a+o.rate*t;
   if(!o.grip)o.p.set(o.rr*Math.cos(a),o.y||0,o.rr*Math.sin(a)).applyQuaternion(o.plane).add(o.ctr); // grip: tor liczy motion/gravity-grip.js
   if(o.fx){vel.set(-Math.sin(a),0,Math.cos(a)).applyQuaternion(o.plane);o.fx(o,t,G.camera,vel)}
   body.position.copy(o.p);body.rotation.set(o.rot+t*o.spin,o.rot*.6+t*.07,a+(o.rz||0));body.scale.setScalar(o.alive?o.s:0);body.updateMatrix();
   shapes[j%3].setMatrixAt(Math.floor(j/3),body.matrix)
  }
  for(let j=0;j<junk.length;j++){
   const o=junk[j];
   if(!o.alive){body.matrix.makeScale(0,0,0);plate.setMatrixAt(j,body.matrix);pod.setMatrixAt(j,body.matrix);rail.setMatrixAt(j,body.matrix);for(let k=0;k<3;k++)rib.setMatrixAt(j*3+k,body.matrix);continue}
   body.position.copy(o.p).addScaledVector(o.dir,o.grip?0:65*Math.sin(t*.12+o.seed));
   body.rotation.set(t*o.spin+o.seed,o.seed*3,t*.27);body.scale.setScalar(o.scale);body.updateMatrix();
   const center=q.copy(body.position),module=j%4===0;
   plate.setMatrixAt(j,body.matrix);
   if(module){body.scale.setScalar(o.scale*1.35);body.updateMatrix()}else body.matrix.makeScale(0,0,0);
   pod.setMatrixAt(j,body.matrix);
   body.scale.setScalar(o.scale);
   for(let k=0;k<3;k++){
    body.position.copy(center).addScaledVector(axis.set(.32*(k-1),0,0).applyQuaternion(body.quaternion),o.scale);
    body.updateMatrix();rib.setMatrixAt(j*3+k,body.matrix)
   }
   body.position.copy(center);
   axis.set(0,.045,-.23).applyQuaternion(body.quaternion);body.position.addScaledVector(axis,o.scale);body.updateMatrix();rail.setMatrixAt(j,body.matrix)
  }
  for(const m of shapes.concat(plate,rail,pod,rib))m.instanceMatrix.needsUpdate=true
 }
 // chwyt grawitacyjny: ciało puszczone w dowolnym miejscu wraca na orbitę liczoną wzorem, bez skoku pozycji i obrotu
 function adopt(o){if(o.dir){o.p.addScaledVector(o.dir,-65*Math.sin(t*.12+o.seed));return}
  q.subVectors(o.p,o.ctr).applyQuaternion(iq.copy(o.plane).invert());const old=o.a+o.rate*t,a=Math.atan2(q.z,q.x),v=o.rate*o.rr;o.rr=Math.hypot(q.x,q.z);o.y=q.y;o.rate=v/Math.max(o.rr,300);o.a=a-o.rate*t;o.rz=(o.rz||0)+old-a}
 const swing=(o,out)=>out.copy(o.p).addScaledVector(o.dir,o.grip?0:65*Math.sin(t*.12+o.seed));
 update(0);
 return {adopt,swing,hitJunk,update,rocks,comets,junk,group,initial}
}
