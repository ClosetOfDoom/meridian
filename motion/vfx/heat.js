import * as T from 'three';
// COMBAT2: miejscowe ślady cieplne (promień, cięcie, fala przy gruncie). Jedno wywołanie rysowania, stała pula (bufor kołowy):
// żar stygnie od bieli przez pomarańcz do ciemnej sadzy i znika. Ślad na statku jest przypięty do bryły i leci razem z nią.
export function heatMarks(scene,F,{limit=72}={}){
 const geo=new T.InstancedBufferGeometry();geo.setIndex([0,1,2,2,3,0]);
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const info=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);info.setUsage(T.DynamicDrawUsage);geo.setAttribute('info',info); // narodziny, życie, ziarno, moc
 for(let i=0;i<limit;i++)info.array[i*4]=-1e6;
 const uniforms={uT:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 info;uniform float uT;varying vec2 vU;varying vec4 vI;varying float vR;
  void main(){float a=(uT-info.x)/info.y;if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vU=position.xy;vI=vec4(a,info.z,info.w,uT-info.x);vR=length(instanceMatrix[1].xyz)/max(length(instanceMatrix[0].xyz),1e-3);
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vU;varying vec4 vI;varying float vR;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
   // materiał w części całkowitej ziarna: 0 skała i metal, 1 piasek (szkli się), 2 lód i śnieg (topi się), 3 rośliny (zwęglenie i iskry)
   float mt=floor(vI.y),sd=fract(vI.y);
   vec2 q=vU*vec2(1.,max(1.,vR));float n=vn(q*3.+sd*31.)*.6+vn(q*8.-sd*17.)*.4;
   float r=length(vU)+(n-.5)*.42;float body=1.-smoothstep(.55,.92,r);
   float cr=exp(-abs(n-.5)*26.);                       // żyły żaru stygnące najdłużej
   float t=vI.w,cool=exp(-t*1.5),slow=exp(-t*.55);
   float core=(1.-smoothstep(.05,.62,r));
   vec3 hot=vec3(1.,.62,.24)*core*cool*1.5+vec3(1.,.2,.02)*(core*.6+cr*.9)*body*slow;
   float gone=1.-smoothstep(.62,1.,vI.x);vec3 rest=vec3(.03,.022,.02);float cover=.62+.25*n;
   if(mt==1.){float gl=smoothstep(.75,.2,r);rest=mix(vec3(.20,.125,.06),vec3(.11,.13,.075)+.35*pow(smoothstep(.56,.72,vn(q*5.+sd*9.)),2.)*gl,gl);cover=.5+.3*gl;hot*=.75+.5*gl;}
   else if(mt==2.){float wet=smoothstep(.85,.3,r),rime=smoothstep(.12,.0,abs(r-.78));rest=mix(vec3(.10,.22,.30),vec3(.75,.9,.98),rime);cover=.34+.2*wet+.35*rime;hot*=exp(-t*2.2);}
   else if(mt==3.){float em=smoothstep(.72,.9,vn(q*11.+sd*23.))*(.55+.45*sin(t*7.+n*40.));hot+=vec3(1.,.28,.04)*em*body*exp(-t*.42)*.9;cover=.72+.2*n;}
   hot*=vI.z;float a=clamp(body*cover*gone,0.,.86);if(a<.004)discard;
   gl_FragColor=vec4(hot*gone+rest*a,a);}`});
 const mesh=new T.InstancedMesh(geo,mat,limit);mesh.frustumCulled=false;mesh.name='HeatMarks';mesh.renderOrder=2;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const slots=Array.from({length:limit},()=>({o:null,l:new T.Matrix4(),until:-1}));
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),P=new T.Vector3(),M=new T.Matrix4(),inv=new T.Matrix4();let head=0,now=0,live=0;const stats={made:0};
 // p, n (normalna), size (pół szerokości), {along: kierunek wydłużenia, len, parent: Object3D, life, power}
 function mark(p,n,size,{along=null,len=size,parent=null,life=7,power=1,mat=0}={}){
  Z.copy(n).normalize();if(along)Y.copy(along).addScaledVector(Z,-along.dot(Z));else Y.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(Z);
  if(Y.lengthSq()<1e-6)Y.set(Z.y,Z.z,Z.x).cross(Z);Y.normalize();X.crossVectors(Y,Z);
  P.copy(p).addScaledVector(Z,Math.max(.08,size*.03));
  M.makeBasis(X.multiplyScalar(size),Y.multiplyScalar(len),Z).setPosition(P);
  const i=head,s=slots[i];head=(head+1)%limit;s.o=parent;s.until=now+life;
  if(parent){parent.updateWorldMatrix(true,false);s.l.copy(inv.copy(parent.matrixWorld).invert()).multiply(M)}
  mesh.setMatrixAt(i,M);mesh.instanceMatrix.needsUpdate=true;
  info.setXYZW(i,now,life,mat+Math.random()*.999,power);info.needsUpdate=true;mesh.visible=true;live=Math.max(live,s.until);stats.made++;return i}
 function update(dt){now+=dt;uniforms.uT.value=now;if(!mesh.visible)return;
  if(now>live){mesh.visible=false;for(const s of slots)s.o=null;return}
  let ch=false;for(let i=0;i<limit;i++){const s=slots[i];if(!s.o||s.until<now)continue;
   if(!s.o.visible){s.until=-1;info.setX(i,-1e6);info.needsUpdate=true;s.o=null;continue}
   s.o.updateWorldMatrix(true,false);M.multiplyMatrices(s.o.matrixWorld,s.l);mesh.setMatrixAt(i,M);ch=true}
  if(ch)mesh.instanceMatrix.needsUpdate=true}
 // normalna rzeźby planety w punkcie (różnice wysokości), p zostaje położone na powierzchni
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),U=new T.Vector3(),W2=new T.Vector3();
 function onPlanet(b,p,size,o={}){
  const m=F.react?F.react.scorch(b,p,size):0;if(m<0)return -1; // woda: para zamiast śladu (motion/ground-react.js)
  const at=(v,out)=>{U.copy(v).sub(b.ctr).normalize();return out.copy(b.ctr).addScaledVector(U,F.heightAt(b,U))};
  const k=Math.max(1.5,size*.5);at(p,A);U.copy(A).sub(b.ctr).normalize();X.set(U.y,U.z,U.x).cross(U).normalize();Y.crossVectors(U,X);
  W2.copy(A).addScaledVector(X,k);const y=Y.clone();at(W2,B);W2.copy(A).addScaledVector(y,k);at(W2,C);
  B.sub(A);C.sub(A);const n=B.cross(C).normalize();U.copy(A).sub(b.ctr).normalize();if(n.dot(U)<0)n.negate();if(n.dot(U)<.35)n.copy(U);
  return mark(A.clone(),n.clone(),size,{...o,mat:m,life:(o.life||7)*[1,1.4,.8,1.3][m]})}
 function clear(){for(let i=0;i<limit;i++){info.array[i*4]=-1e6;slots[i].o=null}info.needsUpdate=true;mesh.visible=false}
 function dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();mesh.dispose()}
 return {mark,onPlanet,update,clear,dispose,mesh,stats,get active(){return mesh.visible}}
}
