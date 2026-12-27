import * as T from 'three';
import {keep} from '../gfx.js';
// NOVA VFX: cząstki GPU w jednym wywołaniu rysowania na warstwę (addytywna / alfa).
// Ruch liczony w shaderze z chwili narodzin (bez aktualizacji CPU co klatkę): p = p0 + v*(1-e^(-k t))/k + a t²/2.
// Bufor kołowy o stałym rozmiarze: zero alokacji po starcie, przepełnienie nadpisuje najstarsze.
const vert=`
attribute vec4 p0;      // xyz start, w = czas narodzin
attribute vec4 vel;     // xyz prędkość, w = czas życia
attribute vec4 acc;     // xyz przyspieszenie, w = opór
attribute vec4 col;     // rgb, a = jasność
attribute vec4 shp;     // x = rozmiar, y = rozmiar końcowy (mnożnik), z = rozciąganie wzdłuż ruchu, w = kształt (0 kropla,1 iskra,2 płatek,3 odłamek)
uniform float uTime,uAlpha;uniform vec2 uRes;
varying vec4 vCol;varying vec2 vUv;varying float vShape,vAge,vSeed,vTurn;
void main(){
 vSeed=fract(dot(vel.xyz,vec3(.1311,.7173,.3797))+p0.w*3.7);
 float age=uTime-p0.w,life=vel.w;
 float k=max(acc.w,1e-3);
 if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
 float u=age/life;
 float damp=(1.-exp(-k*age))/k;
 vec3 pos=p0.xyz+vel.xyz*damp+.5*acc.xyz*age*age;
 vec3 v=vel.xyz*exp(-k*age)+acc.xyz*age;
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 vec4 clip=projectionMatrix*mv;
 vec4 tip=projectionMatrix*(mv+modelViewMatrix*vec4(v*.016*shp.z,0.));
 vec2 a=clip.xy/clip.w,b=tip.xy/max(tip.w,1e-3);
 vec2 dir=(b-a)*uRes*.5;float len=length(dir);
 vec2 ax=len>1e-4?dir/len:vec2(1.,0.);
 float size=shp.x*mix(1.,shp.y,u);
 float pix=size*projectionMatrix[1][1]*uRes.y*.5/max(-mv.z,.1);
 pix=clamp(pix,1.2,shp.w>1.5?64.:220.);
 float stretch=shp.w==1.?max(1.,min(len,pix*14.)/pix):1.;
 // płatek i odłamek koziołkują: obrót w kadrze + pozorny obrót w głębi (zmienna szerokość i światłocień vTurn)
 float thin=1.;vTurn=1.;
 if(shp.w>1.5){float sd=fract(vSeed*7.13);float r=vSeed*40.+age*(2.+sd*7.)*(sd>.5?1.:-1.);ax=vec2(cos(r),sin(r));vTurn=cos(vSeed*23.+age*(3.+sd*5.));thin=.28+.72*abs(vTurn);stretch=shp.w==2.?1.5:1.15+.5*sd;}
 vec2 q=position.xy;
 vec2 off=ax*q.x*pix*stretch+vec2(-ax.y,ax.x)*q.y*pix*thin;
 clip.xy+=off/(uRes*.5)*clip.w;
 // kłąb pyłu dotykający gruntu: głębia przesunięta ku kamerze o promień, więc teren nie przycina go prostą krawędzią
 if(uAlpha>.5&&shp.w==0.){vec4 nr=projectionMatrix*vec4(mv.xy,min(mv.z+size*1.1,-.6),1.);clip.z=nr.z/nr.w*clip.w;}
 gl_Position=clip;
 vUv=q;vShape=shp.w;vAge=u;
 float fade=shp.w==0.?(1.-u)*(1.-u):1.-smoothstep(.55,1.,u);
 // zanik przy kamerze: cząstka tuż przed obiektywem nie zasłania kadru
 vCol=vec4(col.rgb,col.a*fade*smoothstep(0.,.04,age)*smoothstep(2.,9.,-mv.z));
}`;
const frag=`
varying vec4 vCol;varying vec2 vUv;varying float vShape,vAge,vSeed,vTurn;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
uniform float uAlpha;
void main(){
 float d=length(vUv);
 float m,sh=1.;
 if(vShape==1.)m=exp(-4.*dot(vUv*vec2(1.,2.2),vUv*vec2(1.,2.2)));
 else if(vShape==2.){ // liść: soczewka z nerwem i jaśniejszą połową
  float w=.62*(1.-vUv.x*vUv.x)*(1.-.25*vUv.x);m=smoothstep(w,w-.12,abs(vUv.y));
  sh=(.62+.38*step(0.,vUv.y*vTurn))*(.75+.25*smoothstep(.0,.1,abs(vUv.y)))*(.7+.3*abs(vTurn));}
 else if(vShape==3.){ // odłamek: nieregularny wielokąt z dwiema ścianami i jasną krawędzią
  float e=-1.;for(int i=0;i<5;i++){float a=(float(i)+.7*fract(vSeed*(3.+float(i)*2.7)))*1.2566;e=max(e,dot(vUv,vec2(cos(a),sin(a)))-(.5+.32*fract(vSeed*(11.+float(i)*5.1))));}
  m=smoothstep(.02,-.03,e);float fa=dot(vUv,vec2(cos(vSeed*19.),sin(vSeed*19.)))+.15*vTurn;
  sh=mix(.5,1.15,step(0.,fa))*(.75+.25*vTurn)+.55*smoothstep(.09,.0,abs(fa))*step(0.,vTurn);}
 else if(uAlpha>.5){
  // kłąb pyłu: miękki brzeg + szum zależny od cząstki i wieku (rozrywa się w miarę rozszerzania)
  vec2 q=vUv*1.7+vec2(vSeed*17.,vSeed*9.);
  float n=vn(q+vAge*1.3)*.6+vn(q*2.3-vAge)*.4;
  m=pow(max(0.,1.-d*d),1.6)*smoothstep(.15+vAge*.35,.7,n+.25*(1.-d));
 }else m=exp(-3.2*d*d);
 float a=vCol.a*m;if(a<.003)discard;
 vec3 c=vCol.rgb*sh;
 if(uAlpha<.5)c+=vec3(.35)*exp(-9.*d*d)*vCol.a;
 gl_FragColor=uAlpha>.5?vec4(c,min(a,1.)):vec4(c*a,a);
}`;
export function particleLayer(scene,{limit=4096,additive=true,name='NovaParticles'}={}){
 const geo=new T.InstancedBufferGeometry();
 geo.setIndex([0,1,2,2,3,0]);
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const at={};
 for(const k of ['p0','vel','acc','col','shp']){const a=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);a.setUsage(T.DynamicDrawUsage);geo.setAttribute(k,a);at[k]=a}
 for(let i=0;i<limit;i++)at.p0.array[i*4+3]=-1e6;
 geo.instanceCount=limit;
 const uniforms={uTime:{value:0},uRes:{value:new T.Vector2(960,540)},uAlpha:{value:additive?0:1}};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,depthTest:true,
  blending:additive?T.AdditiveBlending:T.NormalBlending,toneMapped:false});
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name=name;mesh.renderOrder=additive?6:4;scene.add(mesh);
 let head=0,dirty=false,lastBirth=-1e6,count=0;
 const state={time:0};
 // emit(x,y,z, vx,vy,vz, life, size, endSize, r,g,b,a, shape, stretch, ax,ay,az, drag)
 function emit(x,y,z,vx,vy,vz,life,size,end,r,g,b,a,shape=0,stretch=1,ax=0,ay=0,az=0,drag=0){
  count++;if(!keep())return; // udział cząstek z ustawień grafiki
  const i=head*4;head=(head+1)%limit;
  at.p0.array[i]=x;at.p0.array[i+1]=y;at.p0.array[i+2]=z;at.p0.array[i+3]=state.time;
  at.vel.array[i]=vx;at.vel.array[i+1]=vy;at.vel.array[i+2]=vz;at.vel.array[i+3]=life;
  at.acc.array[i]=ax;at.acc.array[i+1]=ay;at.acc.array[i+2]=az;at.acc.array[i+3]=drag;
  at.col.array[i]=r;at.col.array[i+1]=g;at.col.array[i+2]=b;at.col.array[i+3]=a;
  at.shp.array[i]=size;at.shp.array[i+1]=end;at.shp.array[i+2]=stretch;at.shp.array[i+3]=shape;
  dirty=true;lastBirth=Math.max(lastBirth,state.time+life)
 }
 function update(dt,w,h){
  state.time+=dt;uniforms.uTime.value=state.time;if(w)uniforms.uRes.value.set(w,h);
  mesh.visible=state.time<lastBirth;
  if(dirty){for(const k in at)at[k].needsUpdate=true;dirty=false}
 }
 function clear(){for(let i=0;i<limit;i++)at.p0.array[i*4+3]=-1e6;at.p0.needsUpdate=true;lastBirth=-1e6;mesh.visible=false}
 function dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}
 return {emit,update,clear,dispose,mesh,get time(){return state.time},get emitted(){return count},limit}
}
