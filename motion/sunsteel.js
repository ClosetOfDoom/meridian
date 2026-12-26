import * as T from 'three';
const common={transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending};
const path=`
uniform float uT,age,power,signX;
vec3 arc(float x){
 float k=max(0.,1.-x*x);
 return vec3(170.*x,k*(32.+3.*sin(x*6.+uT*14.)), -x*x*72.);
}
float gate(float x){
 float tip=1.-smoothstep(.72,1.,abs(x));
 return tip*smoothstep(-.18,.08,age*(power>.5?19.:14.)-(x*signX*.5+.5));
}`;
export function sunArc(power=false,sign=1){
 const uniforms={uA:{value:1},uT:{value:0},age:{value:0},power:{value:+power},signX:{value:sign}};
 const mat=new T.ShaderMaterial({...common,uniforms,
 vertexShader:path+`
 varying vec2 st;varying float vD;
 void main(){
  st=uv*2.-1.;float x=st.x;float w=.19+.81*(1.-x*x);
  vec3 p=arc(x)+vec3(0.,1.,.53)*st.y*w*(37.+power*9.);
  vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z/length(modelMatrix[0].xyz);
  gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:path+`
 varying vec2 st;varying float vD;uniform float uA;
 float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 void main(){
  float x=st.x,y=st.y,t=uT;
  float a=sin(x*18.-t*12.+sin(x*11.+t*7.)),b=sin(55.*x-t*17.+2.*a);
  float z=y-.024*a-.009*b;
  float w=max(mix(.048,.014,power),fwidth(z)*.86);
  float line=exp(-abs(z)/w);
  float fringe=exp(-abs(z-.14-.073*a)/w)*.56+exp(-abs(z+.29+.12*a+.06*b)/w)*.31;
  float dust=exp(-5.*abs(z))*(.83+.18*b+.12*sin(144.*x+t*36.));
  float point=exp(-10.*abs(x*signX+1.-age*(power>.5?38.:28.))-abs(y)*5.);
  vec3 c=vec3(1.,.19,.012)*(dust*1.52+fringe)+vec3(1.,.56,.15)*fringe+vec3(1.,.89,.64)*(line*2.35+point*2.);
  float al=uA*gate(x)*(1.-smoothstep(.68,1.,abs(y)));
  if(power>.5){
   // NOVA: fala plazmy zamiast sztywnego półksiężyca: turbulentna krawędź, języki plazmy za frontem, rozpad z wiekiem
   float n=vn2(vec2(x*9.-t*7.,y*4.+t*3.))*.6+vn2(vec2(x*23.+t*5.,y*9.-t*8.))*.4;
   float tongue=smoothstep(.25,.75,n+.35*exp(-abs(z)*6.)-.18*clamp(age*.4,0.,1.));
   float trail=exp(-max(0.,-z)*1.6)*step(z,0.)*(.35+.65*n);
   float wisp=exp(-abs(z+.35+.25*sin(x*7.+t*9.))*7.)*n;
   c=c*(.45+.8*tongue)+vec3(1.,.3,.04)*trail*1.5*n+vec3(1.,.55,.15)*wisp*1.2;
   al*=mix(.25,1.,tongue)+trail*.6+wisp*.5;
   // QA 08-planet-cut: fala przechodząca przez kamerę nie wybiela ekranu (zanik blisko kamery + miękki limit)
   al*=.15+.85*smoothstep(20.,120.,vD);
   c/=1.+.45*max(c.r,max(c.g,c.b));
  }
  gl_FragColor=vec4(c,al);
 }`});
 mat.forceSinglePass=true;
 const m=new T.Mesh(new T.PlaneGeometry(1,1,112,1),mat);
 m.frustumCulled=false;m.name=power?'SolarWave':'SolarSlash';
 const count=power?184:70,g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 const seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random();
 g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));g.instanceCount=count;
 const sparks=new T.ShaderMaterial({...common,uniforms,vertexShader:path+`
 attribute vec4 seed;varying vec2 v;varying float alpha,heat;
 void main(){
  v=uv*2.-1.;float x=seed.x*1.92-.96;
  float a=power>.5?fract(age*3.4+seed.y):clamp((age-seed.y*.066)*5.,0.,1.);
  float s=seed.z*2.-1.;
  vec3 p=arc(x)+vec3(x*43.+signX*21.,s*69.,-32.-seed.w*130.)*a;
  vec3 d=normalize(vec3(x*.65+signX*.36,s,-.57));
  p+=d*v.x*(1.5+seed.w*6.)+vec3(-d.y,d.x,0.)*v.y*(.52+seed.w*.76);
  alpha=gate(x)*sin(3.14159*a);heat=seed.w;
  vec4 mv=modelViewMatrix*vec4(p,1.);alpha*=smoothstep(8.,40.,-mv.z/length(modelMatrix[0].xyz)); // iskra przy kamerze znika zamiast wielkiego prostokąta
  gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform float uA;varying vec2 v;varying float alpha,heat;
 void main(){gl_FragColor=vec4(mix(vec3(1.,.2,.01),vec3(1.7,1.3,.55),heat),uA*alpha*max(0.,1.-dot(v,v)));}
 `});sparks.forceSinglePass=true;
 const shower=new T.Mesh(g,sparks);shower.frustumCulled=false;m.add(shower);
 return m
}
// COMBAT2: zasłona fali naładowanej (znak rozpoznawczy ciosu). Powidok krawędzi fali zostaje w miejscu i rozrywa się w pionowe
// języki plazmy, więc fala czyta się także zza pleców bohatera, gdzie sama krawędź jest cienką linią. Mieszanie premultiplied:
// ciemniejszy, nasycony brzeg kryje jasne niebo zamiast się w nim rozpływać. k = wiek 0..1.
export function waveVeil(){
 const uniforms={uA:{value:1},uT:{value:0},age:{value:1},power:{value:1},signX:{value:1},k:{value:0},hot:{value:1}};
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,uniforms,
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:path+`
  uniform float k;varying vec2 st;varying float vD;
  void main(){st=uv*2.-1.;float x=st.x,w=.25+.75*(1.-x*x);
   vec3 p=arc(x*(1.+.12*k))+vec3(0.,1.,.25)*st.y*w*(30.+62.*k)-vec3(0.,0.,1.)*k*(18.+22.*st.y*st.y);
   vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z/length(modelMatrix[0].xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 st;varying float vD;uniform float uA,uT,k,hot,signX;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  void main(){
   float x=st.x,y=abs(st.y),taper=1.-smoothstep(.55,1.,abs(x));
   // języki: szum rozciągnięty w pionie, uciekający od krawędzi
   float n=vn2(vec2(x*15.+signX*uT*1.4,st.y*2.2-sign(st.y)*uT*2.6))*.6+vn2(vec2(x*38.,st.y*4.6-sign(st.y)*uT*4.8))*.4;
   float fine=vn2(vec2(x*64.,st.y*7.-sign(st.y)*uT*6.));
   float reach=taper*(.34+.78*n),yy=y+k*.6*(1.-n);float body=pow(1.-smoothstep(0.,reach+.04,yy),1.35)*(.35+.65*smoothstep(.25,.8,n*.7+fine*.45));
   float edge=exp(-abs(yy-reach*.62)*9.)*taper*smoothstep(.35,.85,fine);
   float core=exp(-y*y*(26.+40.*k))*taper*(1.-k)*(1.-k);
   float fade=(1.-k)*(1.-k)*uA*(.12+.88*smoothstep(25.,140.,vD));
   vec3 c=mix(vec3(.62,.025,.05),vec3(1.,.30,.03),(1.-y)*(.5+.5*n))*body*.8+vec3(1.,.36,.05)*edge*.45*(1.-k)+vec3(1.,.84,.55)*core*hot;
   float al=clamp(body*.5*(1.-.5*k)+core*.3,0.,.6)*fade;if(al<.004)discard;
   gl_FragColor=vec4(c*fade,al);}`});
 mat.forceSinglePass=true;
 const m=new T.Mesh(new T.PlaneGeometry(1,1,64,8),mat);m.frustumCulled=false;m.name='SolarVeil';m.renderOrder=5;m.visible=false;return m
}
export function disposeArc(m){m.removeFromParent();m.traverse(o=>{o.geometry.dispose();o.material.dispose()})}

// Sample only after mixer and final hand pose. Use real blade coordinates.
export function bladeWake(scene,root=null){
 const geom=new T.PlaneGeometry(1,1,1,21),attr=geom.attributes.position;
 const mat=new T.ShaderMaterial({...common,vertexShader:`
 varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){float a=v.y*v.y*smoothstep(.02,.46,v.x)*(.68+.32*v.x);
 gl_FragColor=vec4(mix(vec3(1.,.23,.015),vec3(1.8,1.34,.66),smoothstep(.76,.98,v.x)),a*.83);}`});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geom,mat);mesh.name='SwordWake';mesh.frustumCulled=false;scene.add(mesh);mesh.visible=false;
 const sample=Array.from({length:22},()=>({a:new T.Vector3(),b:new T.Vector3(),t:-1}));
 let now=0,len=0;const anchor=new T.Vector3(),prev=new T.Vector3();
 return (dt,blade,enabled)=>{
  if(dt<=0)return;now+=dt;
  if(!enabled||!blade?.visible||dt>.1){len=0;mesh.visible=false;return}
  if(root)anchor.copy(root);
  if(anchor.distanceToSquared(prev)>40000)len=0;
  mesh.position.copy(anchor);prev.copy(anchor);
  blade.updateWorldMatrix(true,false);const e=sample.pop();
  e.a.set(0,blade.userData.root??4,0).applyMatrix4(blade.matrixWorld).sub(anchor);e.b.set(0,2.9+blade.userData.L,0).applyMatrix4(blade.matrixWorld).sub(anchor);e.t=now;
  if(len&&e.b.distanceTo(sample[0].b)>4*e.a.distanceTo(e.b))len=0;
  sample.unshift(e);len=Math.min(len+1,22);
  while(len>1&&now-sample[len-1].t>.118)len--;
  mesh.visible=len>1;
  for(let i=0;i<len;i++){
   const {a,b,t}=sample[i];attr.setXYZ(i*2,a.x,a.y,a.z);attr.setXYZ(i*2+1,b.x,b.y,b.z);
   for(let j=0;j<2;j++)geom.attributes.uv.setY(i*2+j,1-(now-t)/.118);
  }
  geom.setDrawRange(0,6*(len-1));geom.attributes.uv.needsUpdate=attr.needsUpdate=true
 }
}
