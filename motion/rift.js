import * as T from 'three';
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function rift(scene,b,axis,noise,boom){
 const n=b.cutN,u=(axis||b.cutBasis[0]).clone().projectOnPlane(n).normalize();
 if(u.lengthSq()<.5)u.copy(b.cutBasis[0]);
 const v=new T.Vector3().crossVectors(n,u),root=new T.Group();
 // NOVA: płaszczyzna przesunięta od środka o b.cutOff (z miejsca trafienia), w jednostkach promienia
 // PERF: przesunięcie jako uniform (wcześniej wpisane w tekst shadera = nowy program przy każdym cięciu, bez prekompilacji)
 const off=Math.max(-.9,Math.min(.9,(b.cutOff||0)/b.R)),ofs={value:off};
 root.position.copy(b.ctr);root.scale.setScalar(b.R);
 root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n));scene.add(root);
 const time={value:0},gap={value:0},loss={value:0};
 let seed=(b.seed||721)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sh=(geo,frag,vertex,side=T.FrontSide)=>{
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side,blending:T.AdditiveBlending,
   uniforms:{t:time,gap,loss,ofs},vertexShader:'varying vec3 p;void main(){p=position;'+(vertex||'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);')+'}',
   fragmentShader:'varying vec3 p;uniform float t,gap,loss,ofs;'+noise+frag});
  const m=new T.Mesh(geo,mat);root.add(m);m.renderOrder=5;return m
 };
 const shells=[1,-1].map(s=>sh(new T.SphereGeometry(1.043,96,64),`
 void main(){
 vec3 q=normalize(p);float z=(q.z-ofs)*${s}.;
 if(z<loss)discard;
 float tip=smoothstep(-.06,.40,t)*2.5-1.25;
 float a=1.-smoothstep(tip-.09,tip,q.x);
 float h=z-loss;
 float f=vn(q*6.)+.36*vn(q*16.)+.13*vn(q*40.)+.06*vn(q*87.);
 float fault=abs(f-.78);
 float crack=(exp(-fault*83.)+.20*exp(-fault*13.))*(1.-smoothstep(.0,.28,z-.2*t-.55*smoothstep(2.7,3.8,t)));
 float heat=.35+smoothstep(2.75,3.8,t)*1.5;
 float seam=exp(-h*100.)*2.7+exp(-h*13.)*.56;
 // COMBAT2: czoło pęknięcia to wąska rozżarzona linia (wcześniej biały stożek na pół kadru)
 float head=exp(-30.*abs(tip-q.x)-h*26.)*(.6+.8*vn(q*46.));
 vec3 col=vec3(1.,.165,.019)*(crack*heat*2.+seam)+vec3(1.,.72,.29)*(head*4.+exp(-h*160.)*3.);
 col/=1.+.5*max(col.r,max(col.g,col.b));
 gl_FragColor=vec4(col*a*1.25,1.);}`));
 for(const c of [b.capA,b.capB]){
  const m=c.material;m.uniforms.t=time;m.uniforms.loss=loss;
  m.fragmentShader=`uniform float t,loss,inner,mantle,capR,capO;uniform vec3 core;varying vec2 vU;${noise}
  void main(){
   float d=length(vU);vec3 q=vec3(vU*5.,t*.38);
   float w=vn(q)+.55*vn(q*2.4)+.24*vn(q*7.)+.12*vn(q*17.);
   float r=sqrt(pow(d*1.015*capR,2.)+capO*capO)+.15*(w-.92);
   vec3 magma=mix(vec3(.13,.006,.003),vec3(1.5,.28,.009),smoothstep(.42,1.26,w));
   magma+=vec3(1.,.53,.09)*exp(-45.*abs(w-.79));
   magma+=vec3(1.,.21,.012)*(.28+.26*sin(56.*r-4.*t));
   magma=mix(magma,vec3(.055,.014,.006),smoothstep(inner+mantle,.99,r));
   magma+=vec3(1.8,.58,.06)*exp(-65.*abs(d-.975));
   magma+=mix(core,vec3(1.,.63,.19),.6)*1.5*(1.-smoothstep(inner*.6,inner+.14,r+loss));
   // QA 08-planet-cut: jądro przekroju bez wybielenia (miękki limit), warstwy płaszcza dalej czytelne
   gl_FragColor=vec4(magma/(1.+.35*max(magma.r,max(magma.g,magma.b))),1.);
  }`;m.needsUpdate=true
 }
 const flare=sh(new T.PlaneGeometry(5,5),`
 void main(){
 float r=length(p.xy),a=atan(p.y,p.x);
 float shock=exp(-4.*abs(t-3.74)),first=exp(-6.*abs(t-.46));
 float hot=(.26+.28*smoothstep(1.,3.6,t)+first*.83+shock*1.5)*(1.-smoothstep(3.83,5.7,t))*p.z;
 float ray=pow(max(0.,sin(19.*a+.5*t)*cos(32.*a-t)),4.);
 float glow=exp(-r*4.)*2.+exp(-r*1.9)*.39+ray*exp(-r*2.)*shock;
 float spike=exp(-abs(p.y)*93.-abs(p.x)*1.85);
 vec3 c=vec3(1.,.30,.044)*glow+vec3(1.,.78,.42)*(exp(-10.*r)*3.+spike);
 vec3 o=hot*c*(1.-smoothstep(1.8,2.45,r));
 // QA 08-planet-cut: miękki limit jasności, żeby flara nie wybielała ekranu (cięcie ma zostać czytelne)
 gl_FragColor=vec4(o/(1.+.55*max(o.r,max(o.g,o.b))),1.);
 }`,'float R=length(modelMatrix[0].xyz);vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*R;gl_Position=projectionMatrix*q;p.z=clamp(-q.z/(R*5.),.3,1.);');
 flare.frustumCulled=false;flare.position.z=off;
 const waves=[0,1].map(i=>sh(new T.RingGeometry(.42,1.12,160),`
 void main(){float age=t-${i?'3.71':'.4'};
 float d=length(p.xy)+.024*(vn(p*16.)-.5)+.011*vn(p*47.);
 float fog=vn(p*12.+t)*vn(p*36.-t);
 float light=exp(-abs(d-1.)*135.)+exp(-abs(d-.97)*19.)*fog*2.9+exp(-abs(d-.84)*11.)*fog*.45;
 gl_FragColor=vec4(vec3(1.,.45,.115)*light*(1.-smoothstep(.05,1.45,age)),1.);}`,null,T.DoubleSide));
 waves[1].rotation.x=.34;for(const w of waves)w.position.z=off;
 // Solid angular plates and incandescent splinters use separate instanced draws.
 const batches=[0,1].map(kind=>{
  const count=kind?1350:236,geo=new T.IcosahedronGeometry(1,0);
  const mat=kind?new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}):new T.MeshStandardMaterial({roughness:1,flatShading:true,emissive:0x210601});
  const m=new T.InstancedMesh(geo,mat,count);m.frustumCulled=false;root.add(m);
  const data=[];
  for(let i=0;i<count;i++){
   const angle=i*2.399963,early=i<count*.28,z=early?(rand()-.5)*.24:(rand()*2-1),r=Math.sqrt(1-z*z);
   const dir=new T.Vector3(r*Math.cos(angle),r*Math.sin(angle),z);
   const size=kind?.0014+rand()**3*.006:.015+rand()**4*.112;
   const start=early?.31+rand()*.45:3.58+Math.abs(z)*.85+rand()*.41;
   const speed=(kind?.44:.21)+rand()**2*(kind?1.58:.76);
   data.push({dir,z,start,size:size*(early?.44:1),speed,life:early?1.4+rand()*1.8:2.7+rand(),spin:rand()*3,early});
   m.setColorAt(i,new T.Color(kind?[0xff650b,0xffcf57,0xfff6d5][i%3]:[0x33262b,0xa94a27,0x522727,0x231a20,0xff5d0b][i%5]));
  }
  return {m,data,kind}
 });
 const o=new T.Object3D(),up=new T.Vector3(0,0,1),camL=new T.Vector3();let camOK=false;
 for(const {m} of batches)m.onBeforeRender=(r,sc,cam)=>{camL.setFromMatrixPosition(cam.matrixWorld);root.worldToLocal(camL);camOK=true};
 let last=0;
 function update(t,off,k){
  time.value=t;loss.value=k;gap.value=off/b.R;
  if(last<.43&&t>=.43)boom(.95);
  if(last<3.72&&t>=3.72)boom(2);
  last=t;
  shells.forEach((s,i)=>{s.position.z=(i?-1:1)*gap.value;s.visible=k<.999});
  waves.forEach((s,i)=>{const a=t-(i?3.71:.4);s.visible=a>0&&a<1.46;s.scale.setScalar((i?.3:1.04)+Math.max(0,a)*(i?2.54:1.65))});
  flare.visible=t<5.7;
  for(const {m,data,kind} of batches){
   for(let i=0;i<data.length;i++){
    const {dir,z,start,size,speed,life,spin,early}=data[i],a=t-start;
    const l=size*smooth(0,.14,a)*(1-smooth(life*.57,life,a))*(1-smooth(5.62,6.88,t));
    if(l===0){m.instanceMatrix.array.fill(0,16*i,16*i+16);continue}
    o.position.copy(dir).multiplyScalar((early?1:.94)+speed*a);
    o.position.z+=Math.sign(z)*(early?.11*a:.36+.17*a)+(early?off:0);
    // QA: odłamek przy kamerze kurczy się zamiast zasłaniać kadr (pozycja kamery z poprzedniej klatki, w układzie root)
    const f=camOK?smooth(l*1.5,l*6+.01,o.position.distanceTo(camL)):1;
    if(kind){o.quaternion.setFromUnitVectors(up,dir);o.scale.set(l*f,l*f,l*f*(2+speed*5))}
    else{o.rotation.set(i+a*spin,spin+a,i*3-a*spin);o.scale.set(l*1.7*f,l*.59*f,l*f)}
    o.updateMatrix();m.setMatrixAt(i,o.matrix)
   }m.instanceMatrix.needsUpdate=true
  }
 }
 update(0,0,0);
 return {update,dispose(){root.removeFromParent();for(const m of root.children){m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose()}}}
}
