// POWIETRZE BIOMU: jedna pula cząstek GPU wokół kamery (jedno wywołanie rysowania, zero pracy CPU na cząstkę). Uzupełnia pył i świetliki
// z motes.js oraz opady z weather() (wilderness.js), nie powtarza ich:
//  1 las     spadające liście, owady krążące przy trawie, zarodniki unoszące się ze ściółki
//  2 piasek  strugi piasku pełznące tuż nad ziemią, ziarna w powietrzu i wędrujący wir pyłu
//  3 śnieg   nawiewany śnieg przy gruncie i kryształki lodu błyskające w słońcu
//  0 kosmos  rzadki pył, który przy prędkości wydłuża się w smugi
// Układ własny przenoszony równolegle z kamerą: przebudowa strefy ani punkt odniesienia planety nie powodują skoku cząstek.
import * as T from 'three';
import {gfx} from './gfx.js';
export const AIR=420;
const sm=T.MathUtils.smoothstep,V=()=>new T.Vector3();
const vert=`
attribute vec4 seed;uniform vec3 uOff,uDrift,uVel;uniform vec4 uAmt;uniform vec2 uRes;uniform float uT,uDay,uGround,uFade,uGust;uniform int uMode;uniform vec4 uVort;
varying vec4 vC;varying vec2 vQ;varying float vS,vG;
vec3 wrap(vec3 p,vec3 b){return mod(p-uOff+.5*b,b)-.5*b;}
float rim(vec3 p,vec3 b){vec3 e=abs(p)/(b*.5);return 1.-smoothstep(.72,1.,max(e.x,max(e.y,e.z)));}
void main(){
 vec3 p=vec3(0.),b=vec3(1.),ax=vec3(0.);float c=seed.w,s=fract(seed.w*37.31+seed.x*11.7),size=.1,alpha=0.,len=0.;vec3 col=vec3(1.);vS=0.;vG=0.;float ph=seed.x*131.+seed.z*57.;
 float lit=.16+.84*uDay;
 if(uMode==1){
  if(c<.26){ // liść: opada z wiatrem, kołysząc się
   b=vec3(104.,46.,104.);p=wrap(seed.xyz*b+uDrift*(.8+.5*s)+vec3(2.6*sin(uT*.9+ph),-uT*(2.6+1.8*s),2.6*cos(uT*.7+ph)),b);
   size=.30+.24*s;alpha=.95*uAmt.x;col=(s<.4?vec3(.16,.34,.06):s<.75?vec3(.42,.42,.08):vec3(.50,.25,.06))*lit;vS=1.;len=uT*(1.4+s*2.)+ph;
  }else if(c<.52){ // owad: nerwowe kółka w pasie trawy
   b=vec3(84.,1e4,84.);vec3 q=seed.xyz*b;p=wrap(q,b);p.y=uGround+1.2+8.*seed.y;p+=vec3(sin(uT*(1.7+s)+ph)*2.4+sin(uT*5.1+ph*2.)*.5,sin(uT*2.3+ph)*.9+sin(uT*7.+ph)*.25,cos(uT*(1.5+s)+ph*1.3)*2.4);
   size=.17+.11*s;alpha=(.5+.5*abs(sin(uT*31.+ph)))*uAmt.x*uDay;col=mix(vec3(.10,.09,.05),vec3(1.,.86,.5),step(.55,s));b=vec3(84.,1e6,84.);
  }else{ // zarodnik: unosi się powoli, miękki
   b=vec3(96.,40.,96.);p=wrap(seed.xyz*b+uDrift*.35+vec3(1.4*sin(uT*.4+ph),uT*(.35+.4*s),1.4*cos(uT*.33+ph)),b);
   size=.18+.16*s;alpha=.95*(.45+.55*sin(uT*.8+ph)*sin(uT*.8+ph))*uAmt.x;col=mix(vec3(.30,.75,.62)*.8,vec3(1.25,1.3,.85)*lit,uDay);vG=1.-.55*uDay;}
 }else if(uMode==2){
  if(c<.42){ // struga piasku przy ziemi
   b=vec3(140.,1e4,140.);p=wrap(seed.xyz*b+uDrift*(3.2+1.4*s),b);p.y=uGround+.3+1.7*seed.y*seed.y+.35*sin(uT*1.3+ph);b.y=1e6;
   size=1.2+1.5*s;ax=vec3(.952,0.,.305);len=size*3.6;alpha=.30*uAmt.y*uGust*smoothstep(0.,.35,seed.y+.35);col=vec3(.80,.42,.19)*lit;vS=2.;
  }else if(c<.70){ // wir pyłu
   float y=seed.y,a=seed.x*6.2832+uT*(5.2-3.*y)+y*7.;p=uVort.xyz+vec3(cos(a),0.,sin(a))*(1.1+5.2*y*y+.8*s)+vec3(1.6*y*sin(uT*.9),y*27.,1.6*y*cos(uT*.7));
   b=vec3(420.,1e6,420.);size=.9+2.2*y+.7*s;alpha=.34*uVort.w*uAmt.y*(1.-y*y)*smoothstep(0.,.08,y);col=vec3(.76,.38,.17)*lit*(.85+.3*s);vS=2.;
  }else{ // ziarna w powietrzu
   b=vec3(110.,44.,110.);p=wrap(seed.xyz*b+uDrift*(1.6+s)+vec3(0.,2.*sin(uT*.8+ph),0.),b);size=.10+.09*s;alpha=.8*uAmt.y*(.4+.6*uGust);col=vec3(.95,.60,.30)*lit;}
 }else if(uMode==3){
  if(c<.5){ // nawiewany śnieg
   b=vec3(140.,1e4,140.);p=wrap(seed.xyz*b+uDrift*(2.6+1.3*s),b);p.y=uGround+.25+2.2*seed.y*seed.y+.4*sin(uT*1.1+ph);b.y=1e6;
   size=1.1+1.6*s;ax=vec3(.952,0.,.305);len=size*3.4;alpha=.36*uAmt.z*uGust*smoothstep(0.,.35,seed.y+.35);col=vec3(.86,.94,1.)*lit;vS=2.;
  }else{ // kryształek lodu: błysk, gdy ścianka łapie słońce
   b=vec3(92.,40.,92.);p=wrap(seed.xyz*b+uDrift*.7+vec3(.8*sin(uT*.6+ph),-uT*(.7+.6*s),.8*cos(uT*.5+ph)),b);float f=pow(.5+.5*sin(uT*(1.6+2.*s)+ph),9.);
   size=.15+.22*f+.07*s;alpha=(.30+.70*f)*uAmt.z*(.25+.75*uDay);col=mix(vec3(.70,.88,1.),vec3(2.1,2.3,2.6),f)*lit;vS=3.;vG=.7*f;len=ph+uT*.5;}
 }else{ // kosmos
  b=vec3(520.);p=wrap(seed.xyz*b,b);float v=length(uVel);size=.32+.38*s;ax=v>1.?uVel/v:vec3(1.,0.,0.);len=min(v*.022,46.);
  alpha=(.42+.38*s)*uAmt.w*min(1.,.55+v*.002);col=s<.7?vec3(.62,.80,1.):vec3(1.,.82,.55);vG=.85;vS=4.;}
 vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;
 alpha*=rim(p,b)*smoothstep(vS==4.?16.:3.,vS==2.?16.:vS==4.?60.:9.,d)*uFade;
 if(alpha<.004||d<.3){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 px=vec2(size*projectionMatrix[1][1]*uRes.y*.5/d);float full=px.y;if(vS==4.)px=min(px,vec2(uRes.y*.0032));px=max(px,vec2(1.1));alpha*=min(1.,full/1.1*.75+.25); // mniejsze niż piksel: słabsze, nie większe
 vec4 clip=projectionMatrix*mv;vec2 e=vec2(1.,0.);
 if(vS==1.||vS==3.){e=vec2(cos(len),sin(len));if(vS==1.){px.x*=1.6;px.y*=.25+.75*abs(cos(len*1.7+ph));}}
 else if(len>0.){vec4 t=projectionMatrix*(mv+modelViewMatrix*vec4(ax*len*.5,0.));vec2 w=(t.xy/max(t.w,.3)-clip.xy/clip.w)*uRes*.5;float l=length(w);if(l>.5){e=w/l;px.x=max(px.x,min(l,vS==4.?uRes.y*.16:uRes.y*.3));if(vS==4.)alpha*=.35+.65*min(1.,full*3./px.x+.25);}}
 vec2 q=position.xy;clip.xy+=(e*q.x*px.x+vec2(-e.y,e.x)*q.y*px.y)/(uRes*.5)*clip.w;
 // miękkie zetknięcie z gruntem: kłąb przy ziemi liczony głębią bliżej kamery
 if(vS==2.){vec4 nr=projectionMatrix*vec4(mv.xy,min(mv.z+size*1.2,-.6),1.);clip.z=nr.z/nr.w*clip.w;}
 gl_Position=clip;vQ=q;vC=vec4(col,alpha);
}`;
const frag=`
varying vec4 vC;varying vec2 vQ;varying float vS,vG;
void main(){float r=length(vQ),m;
 if(vS==1.){float w=.6*(1.-vQ.x*vQ.x);m=smoothstep(w,w-.16,abs(vQ.y));}
 else if(vS==3.){vec2 q=abs(vQ);float st=exp(-q.x*9.)*exp(-q.y*2.4)+exp(-q.y*9.)*exp(-q.x*2.4);m=clamp(exp(-7.*r*r)+st*.6,0.,1.)*(1.-smoothstep(.6,1.,r));}
 else m=exp(-3.4*r*r)*(1.-smoothstep(.55,1.,r));
 float a=vC.a*m;if(a<.003)discard;
 gl_FragColor=vec4(vC.rgb*a,a*(1.-vG));}`; // barwa pomnożona przez krycie: liście zasłaniają, błyski tylko dodają światło
export function biomeAir(G,F,LAB){
 const {H,S,camera}=G;let seed=90211;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const geo=new T.InstancedBufferGeometry();geo.setIndex([0,1,2,2,3,0]);geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const d=new Float32Array(AIR*4);for(let i=0;i<d.length;i++)d[i]=rnd();for(let i=0;i<AIR;i++)d[i*4+3]=(i*.61803399)%1; // rodzaje po równo także przy mniejszej liczbie cząstek
 geo.setAttribute('seed',new T.InstancedBufferAttribute(d,4));geo.instanceCount=AIR;
 const u={uOff:{value:V()},uDrift:{value:V()},uVel:{value:V()},uAmt:{value:new T.Vector4(1,1,1,1)},uRes:{value:new T.Vector2(960,540)},uT:{value:0},uDay:{value:1},uGround:{value:-6},uFade:{value:0},uGust:{value:1},uMode:{value:0},uVort:{value:new T.Vector4()}};
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
 const mesh=new T.Mesh(geo,mat);mesh.name='BiomeAir';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=9;G.scene.add(mesh);
 const Q=new T.Quaternion(),qi=new T.Quaternion(),dq=new T.Quaternion(),was=V(),up=V(),y=V(),del=V(),a=V(),off=V();let on=false,mode=-1,fade=0,now=0,wind=0,vt=3,vl=0,vlife=1,gt=0;const vx=V();
 const biome=b=>b.eco||(/ZIEL|GREEN/.test(b.n)?1:/PIASK|DESERT/.test(b.n)?2:/LOD|ICE/.test(b.n)||b.water&&b.rock?3:1);
 const KEY=['airSpace','airForest','airSand','airSnow'];
 function hide(){mesh.visible=false;fade=0;on=false}
 function update(dt){
  now+=dt;const b=S.mode==='free'?F.landed||F.near:null;if(S.mode!=='free'||gfx.particles<=0)return hide();
  let want=-1,alt=1e9;
  if(b?.sanct||F.dock)want=-1;else if(b?.ctr){alt=del.copy(camera.position).sub(b.ctr).length()-b.R;want=alt<b.R*.5+400?biome(b):0;if(want){up.copy(del).normalize()}}else want=0;
  const h=want>0?camera.position.distanceTo(b.ctr)-F.heightAt(b,up):0; // wysokość kamery nad gruntem
  if(want>0&&h>230)want=h>1400?0:-1;
  if(want>=0&&LAB[KEY[want]]<=0)want=-1;
  // zmiana środowiska: najpierw zanik, potem nowe cząstki
  if(want!==mode){fade-=dt*2.2;if(fade<=0){fade=0;mode=want;vl=0;vt=4;if(mode<0)return hide()}}else if(mode<0)return hide();else fade=Math.min(1,fade+dt*1.4);
  // układ lokalny: pion planety przenoszony najkrótszym obrotem, przesunięcie kamery sumowane w tym układzie
  if(!on){on=true;was.copy(camera.position);if(want>0)Q.setFromUnitVectors(y.set(0,1,0),up);off.set(rnd()*500,rnd()*500,rnd()*500)}
  if(want>0){y.set(0,1,0).applyQuaternion(Q);Q.premultiply(dq.setFromUnitVectors(y,up)).normalize()}
  qi.copy(Q).invert();del.subVectors(camera.position,was);was.copy(camera.position);if(del.lengthSq()>4e6)del.setScalar(0);del.applyQuaternion(qi);
  const gust=.62+.38*Math.sin(now*.37)*Math.sin(now*.91+1.3);const wx=F.weather?.on(b)?.wind??1;wind+=(gust*(.55+.45*wx)-wind)*Math.min(1,dt*2);
  if(mode>0){const w=mode===1?2.4:mode===2?7.5:5.2;u.uDrift.value.x+=w*wind*dt;u.uDrift.value.z+=w*.32*wind*dt}
  off.add(del);if(!mode){off.x%=520;off.y%=520;off.z%=520}u.uOff.value.copy(off);if(dt>0)u.uVel.value.copy(H.spd||H.gv?a.copy(del).divideScalar(dt):a.setScalar(0)).multiplyScalar(gfx.motion);
  const sun=b?.sun||G.sunDir;u.uDay.value=mode>0?sm(up.dot(sun),-.16,.22):1;
  u.uAmt.value.set(LAB.airForest,LAB.airSand,LAB.airSnow,LAB.airSpace);u.uGust.value=wind;u.uT.value=now;
  u.uFade.value=fade*(mode>0?1-sm(h,70,220):1)*(mode===1?1-.9*Math.min(1,(F.weather?.on(b)?.precip||0)*1.4):1);u.uGround.value=-h;
  if(mode===2)vortex(dt,b);else u.uVort.value.w=0;
  G.renderer.getDrawingBufferSize(u.uRes.value);u.uMode.value=mode;geo.instanceCount=Math.max(1,Math.round(AIR*gfx.particles*(mode?1:.7)));
  mesh.position.copy(camera.position);mesh.quaternion.copy(Q);mesh.visible=u.uFade.value>.003}
 // wir: wędruje z wiatrem 30–75 j. od kamery, rodzi się i rozpływa; stopa wiru leży na gruncie (sprawdzana 5 razy na sekundę)
 function vortex(dt,b){
  const w=u.uVort.value;
  if(vl<=0){w.w=0;vt-=dt;if(vt>0)return;const t=rnd()*6.283,r=34+rnd()*42;vx.set(Math.cos(t)*r,0,Math.sin(t)*r).add(off);vlife=vl=9+rnd()*6;gt=0}
  vl-=dt;if(vl<=0){vt=5+rnd()*9;w.w=0;return}
  vx.x+=5.2*wind*dt;vx.z+=(1.7*wind+1.5*Math.sin(now*.8))*dt;
  if((gt-=dt)<=0){gt=.2;a.set(vx.x-off.x,0,vx.z-off.z).applyQuaternion(Q).add(camera.position).sub(b.ctr);const l=a.length();a.divideScalar(l);const g=F.heightAt(b,a);y.copy(a).multiplyScalar(g).add(b.ctr).sub(camera.position).applyQuaternion(qi);vx.y=y.y+off.y}
  const u0=1-vl/vlife;w.set(vx.x-off.x,vx.y-off.y,vx.z-off.z,sm(u0,0,.18)*(1-sm(u0,.72,1)))}
 return {update,mesh,uniforms:u,get mode(){return mode},get fade(){return fade}}
}
