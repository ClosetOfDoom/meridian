// AUREOLA HELIOSA: warstwa wizualna pierścienia (motion/aureola.js liczy stany).
//  obręcz     istniejący torus; uGrow rozsuwa promień bez pogrubiania przekroju (kopuła)
//  płytki     12 elementów korony wysuwających się z wnętrza obręczy (tarcza, halo)
//  membrana   „zaćmienie”: ciemne, półprzezroczyste wnętrze, siatka sześciokątów, płomienny brzeg; fala trafienia biegnie komórkami
//  kopuła     geodezyjna czasza z trójkątów, ta sama paleta i bufor trafień
// Bufor trafień: HITS wpisów (x, y, wiek, siła) w układzie tarczy, bez alokacji w klatce.
import * as T from 'three';
export const HITS=8,R0=1.5,RV=1.43;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.07+3.1)*.3+vn(p*4.3+7.7)*.15;}`;
const RAMP=`vec3 ramp(float s){vec3 a=vec3(1.,.66,.20),b=vec3(1.,.27,.05),c=vec3(1.,.08,.22);return s<.6?mix(a,b,s/.6):mix(b,c,(s-.6)/.4);}`;
const VEIL_V=`uniform vec4 uHit[${HITS}];uniform float uOpen,uBreak;varying vec2 vP;varying vec3 vN,vV;
void main(){vP=position.xy/${RV.toFixed(2)};float r2=dot(vP,vP);vec3 p=position;p.z+=.17*(1.-r2)*uOpen;
 for(int i=0;i<${HITS};i++){vec4 h=uHit[i];if(h.w<=0.)continue;float d=distance(vP,h.xy);float f=d-h.z*1.9;p.z-=.10*h.w*exp(-f*f*26.)*exp(-h.z*3.)*(1.-r2);}
 vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*vec3(vP*.34,1.));vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`;
const VEIL_F=`uniform vec4 uHit[${HITS}];uniform float uT,uOpen,uStress,uStore,uBreak,uFlash;varying vec2 vP;varying vec3 vN,vV;${NOISE}${RAMP}
vec4 hexa(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}
float hd(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main(){
 float r=length(vP);if(r>1.)discard;const float K=6.2;vec4 h=hexa(vP*K);vec2 cc=vP-h.xy/K;float rc=length(cc),e=hd(h.xy),id=h1(h.zw+.37);
 // otwarcie: komórki zapalają się od obręczy do środka; rozpad: wypadają w kolejności losowej, od miejsca przeciążenia
 float front=uOpen*1.32-(1.-min(rc,1.))-id*.10,vis=smoothstep(0.,.10,front);if(uBreak>0.)vis*=smoothstep(uBreak-.12,uBreak,id*.75+.25*rc);if(vis<.004)discard;
 float lead=vis*(1.-smoothstep(.0,.42,front))*(1.-step(.999,uOpen)*.0);
 float aa=fwidth(e)*1.2,line=smoothstep(.5-.028-aa,.5-.012,e),fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
 vec3 hot=ramp(uStress);vec3 cool=vec3(.20,.52,1.);
 // plazma: powolny wir w głębi, bardzo ciemny środek
 float an=atan(vP.y,vP.x);vec2 sw=mat2(cos(uT*.22+r*1.7),-sin(uT*.22+r*1.7),sin(uT*.22+r*1.7),cos(uT*.22+r*1.7))*vP;float pl=fb(sw*3.1+vec2(0.,uT*.35));
 float rim=exp(-(1.-r)*13.),ray=fb(vec2(an*3.2,r*2.4-uT*1.5));
 vec3 c=mix(vec3(.018,.028,.12),hot*.05,uStress)*pl*(.5+.9*r);
 c+=hot*rim*(.16+.62*ray);
 c+=mix(cool,hot,.35+.5*r+.4*uStress)*line*(.035+.17*r*r+.03*sin(uT*1.6+id*6.3));
 c+=hot*fr*.05;c+=hot*lead*(line*.8+.16);
 // zmagazynowana energia: rozżarzone komórki wokół środka
 float st=smoothstep(rc-.05,rc+.02,uStore*.62)*step(.02,uStore);c+=vec3(1.,.55,.13)*st*(line*.45+.09+.05*sin(uT*5.+id*9.));
 float glow=0.,fill=0.;
 for(int i=0;i<${HITS};i++){vec4 q=uHit[i];if(q.w<=0.)continue;
  float d=distance(cc,q.xy),f=d-q.z*1.9,a=q.w*exp(-q.z*2.3);
  float wv=exp(-f*f*52.)+.42*exp(-pow(d-q.z*1.05,2.)*70.);           // czoło fali i echo, kwantowane komórkami
  float ph=clamp(.5-f*2.2,0.,1.);float inner=smoothstep(.055,.0,abs(e-.46*ph));  // w komórce rośnie mniejszy sześciokąt
  glow+=a*wv*(line*1.25+inner*.7);fill+=a*wv*(.05+.10*id);
  float loc=distance(vP,q.xy);fill+=q.w*exp(-loc*loc*34.)*exp(-q.z*7.5)*1.1;glow+=q.w*line*exp(-loc*loc*7.)*exp(-q.z*4.)*.8;}
 glow=min(glow,1.15);fill=min(fill,.8);vec3 imp=mix(vec3(.62,.86,1.),vec3(1.,.93,.72),.45+.55*uStress);c+=imp*(glow+fill);
 // naprężenie: rozżarzone pęknięcia krawędzi
 float ck=smoothstep(.62,.86,fb(vP*5.+id*.4+floor(uT*7.)*.13))*uStress*uStress;c+=vec3(1.,.42,.2)*ck*line*2.2;
 c+=hot*uFlash*(line*.6+.05);
 float a=vis*clamp(.56-.22*r+.10*uStress*(1.-r),.0,.6);
 gl_FragColor=vec4(c*vis,a);}`;
const DOME_V=`attribute vec3 bary;attribute vec3 mid;uniform vec4 uHitW[${HITS}];uniform float uOpen,uT;flat varying vec3 vM;varying vec3 vB,vN,vV;varying float vY;
void main(){vB=bary;vM=mid;vY=position.y;vec3 p=position;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`;
const DOME_F=`uniform vec4 uHitW[${HITS}];uniform float uOpen,uT,uStress,uBreak;flat varying vec3 vM;varying vec3 vB,vN,vV;varying float vY;${NOISE}${RAMP}
void main(){float id=h1(vM.xz*7.3+vM.y);float up=clamp(vM.y,0.,1.);float fr0=uOpen*1.3-up-id*.12;float vis=smoothstep(0.,.1,fr0);if(uBreak>0.)vis*=smoothstep(uBreak-.12,uBreak,id);if(vis<.004)discard;
 float e=min(vB.x,min(vB.y,vB.z)),w=fwidth(e),line=1.-smoothstep(.012,.012+w*1.6,e);float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6);
 vec3 hot=ramp(uStress);vec3 c=mix(vec3(.2,.5,1.),hot,.35+.5*(1.-up))*line*(.10+.34*fr+.05*sin(uT*1.4+id*6.));c+=hot*(fr*.16+exp(-max(vY,0.)*9.)*.55);c+=hot*vis*(1.-smoothstep(0.,.35,fr0))*(line+.25);
 for(int i=0;i<${HITS};i++){vec4 h=uHitW[i];if(h.w==0.)continue;float ag=abs(h.w);float d=acos(clamp(dot(normalize(vM),h.xyz),-1.,1.)),f=d-ag*1.5;c+=vec3(.7,.88,1.)*exp(-f*f*30.)*exp(-ag*2.2)*(line*3.2+.5*id);}
 gl_FragColor=vec4(c*vis,vis*(.03+.08*fr));}`;
// fala uderzeniowa impulsu: wycinek kuli (pół kąta 60°, tyle co zasięg rażenia) biegnie przed tarczą; te same sześciokąty co membrana,
// od osi ku brzegowi biegną pierścienie, a komórki wypadają kolejno, aż fala się rozpada
export const WAVES=4;
const WAVE_V=`attribute vec2 polar;varying vec2 vP;varying vec3 vN,vV;void main(){vP=polar;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*position);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`;
const WAVE_F=`uniform float uAge,uAmp,uK,uSeed;varying vec2 vP;varying vec3 vN,vV;${NOISE}
vec4 hexa(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}
float hd(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main(){vec4 h=hexa(vP*uK);vec2 cc=vP-h.xy/uK;float r=length(vP),rc=length(cc),e=hd(h.xy),id=h1(h.zw+uSeed);if(rc>1.-.12*id)discard;
 float keep=smoothstep(uAge-.10,uAge+.02,.30+.62*id+.22*rc);if(keep<.004)discard;
 float aa=fwidth(e)*1.3,line=smoothstep(.5-.05-aa,.5-.02,e),in2=smoothstep(.05+aa,.0,abs(e-.33));
 float f=rc-uAge*1.5,ring=exp(-f*f*110.)+.4*exp(-pow(rc-uAge*.95+.08,2.)*160.),rim=smoothstep(.62,.98,rc);
 float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);vec3 gold=vec3(1.,.56,.12),hot=vec3(1.,.74,.34),cool=vec3(.24,.52,1.);
 vec3 c=mix(cool,gold,.35+.65*rc)*line*(.05+.26*rim+.06*fr);c+=mix(gold,hot,uAmp)*ring*(line*.62+in2*.20+.03*id);c+=gold*rim*.018;
 float k=uAmp*keep*(1.-smoothstep(.62,1.,uAge));gl_FragColor=vec4(min(c,vec3(.8))*k,k*(.02+.05*rim+.05*ring));}`;
const premul={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,toneMapped:false};
export function ringFx(G){
 const {ring,heroRoot}=G,grow={value:0},u={uHit:{value:Array.from({length:HITS},()=>new T.Vector4())},uT:{value:0},uOpen:{value:0},uStress:{value:0},uStore:{value:0},uBreak:{value:0},uFlash:{value:0}};
 const metal=ring.children[0].material;
 // promień rośnie, przekrój obręczy zostaje
 for(const m of ring.children){m.material.onBeforeCompile=s=>{s.uniforms.uGrow=grow;s.vertexShader='uniform float uGrow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xy+=normalize(transformed.xy)*uGrow;')};m.material.customProgramCacheKey=()=>'aureola'+(m.material.isMeshBasicMaterial?'b':'s');m.material.needsUpdate=true;m.frustumCulled=false}
 // płytki korony
 const N=16,sh=new T.Shape(),half=.13,r1=-.10,r2=.17;
 sh.moveTo(-half,r1);sh.lineTo(half,r1);sh.lineTo(half*.62,r2*.1);sh.lineTo(half*.2,r2*.75);sh.lineTo(0,r2);sh.lineTo(-half*.2,r2*.75);sh.lineTo(-half*.62,r2*.1);sh.closePath();
 const pg=new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1});pg.translate(0,0,-.025);
 const plates=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:0xffc241,emissive:0xff8a12,emissiveIntensity:.22,metalness:.95,roughness:.3}),N);plates.frustumCulled=false;plates.visible=false;plates.name='AureolaPlates';ring.add(plates);
 const o=new T.Object3D();let lp=-1,lr=-1;
 // k: wysunięcie 0..1 (każda płytka startuje z małym opóźnieniem dookoła obręczy), ray: wydłużenie promieni halo
 function setPlates(k,ray=0){if(Math.abs(k-lp)<.002&&Math.abs(ray-lr)<.002)return;lp=k;lr=ray;plates.visible=k>.01;if(!plates.visible)return;
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,d=T.MathUtils.smoothstep(k*1.5-.5*i/N,0,1),big=i%2===0?1:0,l=(big?1.75:1)+ray*(big?2.2:.9);
   o.position.set(Math.cos(a)*(R0+.21*d+.10*(l-1)*d),Math.sin(a)*(R0+.21*d+.10*(l-1)*d),0);o.rotation.set(0,0,a-Math.PI/2);o.scale.set(d>.01?1-.35*ray*(big?0:1):.001,d>.01?l:.001,1);o.updateMatrix();plates.setMatrixAt(i,o.matrix)}
  plates.instanceMatrix.needsUpdate=true}
 // membrana
 const veil=new T.Mesh(new T.RingGeometry(.0001,RV,72,12),new T.ShaderMaterial({uniforms:u,vertexShader:VEIL_V,fragmentShader:VEIL_F,...premul}));veil.name='EclipseVeil';veil.visible=false;veil.frustumCulled=false;veil.renderOrder=6;heroRoot.add(veil);
 // czasza: rozłączne trójkąty, żeby każdy miał środek i współrzędne barycentryczne
 let dome=null;
 function makeDome(){
  let g=new T.IcosahedronGeometry(1,5);if(g.index)g=g.toNonIndexed();const p=g.attributes.position,keep=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);if((a.y+b.y+c.y)/3>-.03)keep.push(a.clone(),b.clone(),c.clone())}
  const n=keep.length,pos=new Float32Array(n*3),mid=new Float32Array(n*3),bar=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){a.copy(keep[i]).add(keep[i+1]).add(keep[i+2]).divideScalar(3);for(let j=0;j<3;j++){keep[i+j].y=Math.max(0,keep[i+j].y);keep[i+j].toArray(pos,(i+j)*3);a.toArray(mid,(i+j)*3);bar[(i+j)*3+j]=1}}
  g.dispose();const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(pos,3));q.setAttribute('normal',new T.BufferAttribute(pos.slice(),3));q.setAttribute('mid',new T.BufferAttribute(mid,3));q.setAttribute('bary',new T.BufferAttribute(bar,3));
  dome=new T.Mesh(q,new T.ShaderMaterial({uniforms:{uHitW:{value:Array.from({length:HITS},()=>new T.Vector4())},uT:u.uT,uOpen:{value:0},uStress:u.uStress,uBreak:{value:0}},vertexShader:DOME_V,fragmentShader:DOME_F,...premul}));dome.name='SolarDome';dome.visible=false;dome.frustumCulled=false;dome.renderOrder=6;G.scene.add(dome);return dome}
 // pula fal: siatki powstają raz, w grze tylko się je przestawia
 const waves=[],axZ=new T.Vector3(0,0,1);let wh=0;
 function capGeometry(){const NR=14,NA=48,p=[],pl=[],ix=[];for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){const r=i/NR,t=r*Math.PI/3,a=j/NA*Math.PI*2;p.push(Math.sin(t)*Math.cos(a),Math.sin(t)*Math.sin(a),Math.cos(t));pl.push(r*Math.cos(a),r*Math.sin(a));if(i<NR&&j<NA){const k=i*(NA+1)+j;ix.push(k,k+NA+1,k+1,k+1,k+NA+1,k+NA+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('polar',new T.Float32BufferAttribute(pl,2));g.setIndex(ix);return g}
 {const g=capGeometry();for(let i=0;i<WAVES;i++){const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uAge:{value:0},uAmp:{value:0},uK:{value:7},uSeed:{value:i*1.7}},vertexShader:WAVE_V,fragmentShader:WAVE_F,...premul}));m.name='AureolaWave';m.visible=false;m.frustumCulled=false;m.renderOrder=7;G.scene.add(m);waves.push({m,t:0,dur:1,wait:0,r0:1,r1:1,on:false})}}
 // s: zmagazynowana energia 0..1; zasięg fali = zasięg rażenia, większa energia = dalej, jaśniej, dłużej, a od połowy magazynu druga fala za pierwszą
 function shock(at,n,r0,reach,s){const one=(k,wait,amp)=>{const w=waves[wh];wh=(wh+1)%WAVES;w.on=true;w.t=0;w.wait=wait;w.dur=.5+.45*s;w.r0=r0;w.r1=reach*k;w.amp=amp;w.m.visible=false;w.m.position.copy(at);w.m.quaternion.setFromUnitVectors(axZ,n);w.m.material.uniforms.uK.value=6+5*s;w.m.material.uniforms.uSeed.value=wh*1.7;return w};
  const w=one(1,0,.55+.45*s);if(s>.5)one(.78,.16,.2+.3*s);return w}
 function waveTick(dt){for(const w of waves){if(!w.on)continue;if(w.wait>0){w.wait-=dt;continue}w.t+=dt;const k=w.t/w.dur;if(k>=1){w.on=false;w.m.visible=false;continue}w.m.visible=true;w.m.scale.setScalar(w.r0+(w.r1-w.r0)*(1-Math.pow(1-k,2.1)));w.m.material.uniforms.uAge.value=k;w.m.material.uniforms.uAmp.value=w.amp}}
 function waveOff(){for(const w of waves){w.on=false;w.m.visible=false}}
 let head=0,dh=0;
 function hit(x,y,amp){const l=Math.hypot(x,y);if(l>.86){x*=.86/l;y*=.86/l}u.uHit.value[head].set(x,y,0,amp);head=(head+1)%HITS}
 function domeHit(iq,w){if(!dome)return;const d=o.position.copy(w).applyQuaternion(iq);dome.material.uniforms.uHitW.value[dh].set(d.x,d.y,d.z,.001);dh=(dh+1)%HITS}
 function tick(dt){waveTick(dt);u.uT.value+=dt;for(const h of u.uHit.value)if(h.w>0){h.z+=dt;if(h.z>1.9)h.w=0}if(dome)for(const h of dome.material.uniforms.uHitW.value)if(h.w>0){h.w+=dt;if(h.w>1.9)h.w=0}u.uFlash.value*=Math.exp(-6*dt)}
 return {u,grow,metal,plates,setPlates,veil,hit,domeHit,tick,shock,waves,waveOff,get dome(){return dome||makeDome()},get domeMade(){return !!dome},live:()=>u.uHit.value.filter(h=>h.w>0).length}
}
