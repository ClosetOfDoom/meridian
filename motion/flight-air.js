// POWIETRZE W LOCIE: smugi pary przy przeciążeniu, stożek przy przekroczeniu progu prędkości, poświata wejścia w atmosferę.
// Wszystko mnoży F.air (motion/flight-state.js): w próżni żaden z tych efektów nie istnieje i nic nie jest rysowane.
// Trzy siatki o stałym rozmiarze, utworzone raz (prekompiluje je motion/warmup.js); bez cząstek i bez alokacji co klatkę.
// Tylko obraz: ruch, sterowanie i dźwięki bez zmian. Suwak „Efekty ruchu” przygasza stożek i poświatę.
import * as T from 'three';
import {gfx} from './gfx.js';
const {clamp,smoothstep:s}=T.MathUtils;
export const RULE={trail:{n:4,N:34,life:.62,g0:2.6,g1:10,v0:140,v1:320},cone:{v:520,arm:430,life:.8},heat:{v0:800,v1:3200}};
const NOISE=`float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
export function flightAir(G,F){
 const {S,H,scene,camera}=G,V=()=>new T.Vector3(),W=RULE.trail,M=W.n*W.N;
 // ————— smugi —————
 const hist=Array.from({length:W.n},()=>({p:new Float64Array(W.N*3),age:new Float32Array(W.N).fill(9),k:new Float32Array(W.N),len:0,acc:0}));
 const pos=new Float32Array(M*6),att=new Float32Array(M*4),idx=[];
 for(let t=0;t<W.n;t++)for(let i=0;i<W.N-1;i++){const a=2*(t*W.N+i);idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 for(let i=0;i<M;i++){att[4*i]=-1;att[4*i+2]=1}
 const tg=new T.BufferGeometry(),aP=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),aA=new T.BufferAttribute(att,2).setUsage(T.DynamicDrawUsage);tg.setAttribute('position',aP);tg.setAttribute('a',aA);tg.setIndex(idx);
 const tint={value:new T.Color(0xffffff)},time={value:0};
 const trail=new T.Mesh(tg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{tint},
  vertexShader:'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform vec3 tint;void main(){float x=1.-v.x*v.x;gl_FragColor=vec4(tint,v.y*x*x);}'}));
 // ————— stożek i poświata: czasza obrotowa wzdłuż toru; uv.y 0 = czoło, 1 = rąbek —————
 const shell=(rows,prof)=>{const cols=40,p=[],u=[],ix=[];for(let i=0;i<=rows;i++){const y=i/rows,[r,z]=prof(y);for(let j=0;j<=cols;j++){const a=j/cols*Math.PI*2;p.push(Math.cos(a)*r,Math.sin(a)*r,z);u.push(j/cols,y);if(i<rows&&j<cols){const k=i*(cols+1)+j;ix.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
 const VS='varying vec2 v;varying vec3 n;varying vec3 e;varying float hd;void main(){v=uv;hd=length(modelViewMatrix[3].xyz);vec4 q=modelViewMatrix*vec4(position,1.);e=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}';
 const mk=(g,u,fs,blending)=>{const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending,uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;varying vec3 n;varying vec3 e;uniform vec3 tint;uniform float k,time,run;varying float hd;'+NOISE+fs}));m.material.forceSinglePass=true;return m};
 const cu={tint,time,k:{value:0},run:{value:0}},hu={tint:{value:new T.Color(0xff9a4a)},time,k:{value:0},run:{value:0}};
 // brzeg widziany z ukosa jest gęstszy (dłuższa droga przez mgłę), przy samej kamerze mgła znika
 const cone=mk(shell(14,y=>[1.5+9.5*Math.pow(y,.62),6-13*y]),cu,`void main(){float d=length(e),rim=1.-abs(dot(normalize(n),e/d));
  float band=smoothstep(0.,.18,v.y)*(1.-smoothstep(.45,1.,v.y)),w=nz(vec2(v.x*22.,v.y*5.-run*4.))*.55+nz(vec2(v.x*61.,v.y*9.-run*7.))*.45;
  gl_FragColor=vec4(tint,k*band*(.22+.78*rim*rim)*(.45+.75*w)*smoothstep(7.,16.,d));}`,T.NormalBlending);
 const heat=mk(shell(16,y=>[.4+12.6*Math.sqrt(y),12-34*y]),hu,`void main(){float d=length(e),rim=1.-abs(dot(normalize(n),e/d));
  float st=nz(vec2(v.x*26.,v.y*3.4-time*9.)),f2=nz(vec2(v.x*70.,v.y*6.-time*16.)),nose=exp(-v.y*3.4),tail=(1.-smoothstep(.25,1.,v.y));
  // tylko za bohaterem (hd = odległość kamery od niego), żeby nie zasłonić sylwetki
  float a=k*(nose*(.35+.65*rim)*(.5+.9*st*f2)+tail*pow(rim,1.3)*(.25+1.9*st*st*f2))*smoothstep(hd-5.,hd+4.,d);a=1.-exp(-3.2*a);vec3 c=mix(tint*.95,vec3(1.,.8,.52),clamp(nose*st*k*.8,0.,.5));
  gl_FragColor=vec4(c*a*.92,a*.72);}`,T.CustomBlending);
 // barwa mnożona z góry i częściowe krycie: na jasnym niebie zostaje kolorem żaru, zamiast wypalać się do bieli
 heat.material.blendSrc=T.OneFactor;heat.material.blendDst=T.OneMinusSrcAlphaFactor;
 trail.name='LotPara';cone.name='LotStozek';heat.name='LotPoswiata';for(const m of [trail,cone,heat]){m.frustumCulled=false;m.visible=false;m.renderOrder=20;scene.add(m)}
 const st={vapor:0,cone:0,heat:0,cones:0},c={armed:true,t:9,pw:0},Z=new T.Vector3(0,0,1),vel=V(),e=V(),d=V(),w=V(),q=new T.Quaternion(),pr=V();
 const ends=[V(),V(),V(),V()];
 function clear(){for(const h of hist){h.len=0;h.age.fill(9);h.acc=0}trail.visible=cone.visible=heat.visible=false;st.vapor=st.cone=st.heat=0;c.t=9}
 function push(h,p,k){const n=Math.min(h.len+1,W.N);h.p.copyWithin(3,0,(n-1)*3);h.age.copyWithin(1,0,n-1);h.k.copyWithin(1,0,n-1);h.len=n;h.p[0]=p.x;h.p[1]=p.y;h.p[2]=p.z;h.age[0]=0;h.k[0]=k}
 function trails(dt,k,sc){
  let any=false;
  if(k>.004||trail.visible){
   // końce obręczy i dolne rogi peleryny
   e.set(1.42*G.ring.scale.x,0,-.1);d.copy(e);d.x*=-1;ends[0].copy(e).applyMatrix4(G.heroRoot.matrixWorld);ends[1].copy(d).applyMatrix4(G.heroRoot.matrixWorld);
   const P=window.__CAPE?.nodes;for(let i=0;i<2;i++)if(P)ends[2+i].copy(P[i*2][5]);else ends[2+i].copy(H.pos)}
  else return;
  const f=F.flow.force,out=clamp(f.x/12,-1,1); // obciążona krawędź (zewnętrzna w skręcie) ciągnie gęstszą smugę
  for(let t=0;t<W.n;t++){const h=hist[t],kk=k*(t<2?1-.45*out*(t?-1:1):.6);
   for(let i=0;i<h.len;i++)h.age[i]+=dt;while(h.len&&h.age[h.len-1]>W.life)h.len--;
   h.acc+=dt;if(h.acc>=1/62||!h.len){h.acc=0;push(h,ends[t],kk)}else{h.p[0]=ends[t].x;h.p[1]=ends[t].y;h.p[2]=ends[t].z;h.age[0]=0;h.k[0]=kk}
   const base=t*W.N;
   for(let i=0;i<W.N;i++){const o=(base+i)*6,j=Math.min(i,h.len-1),x=h.p[j*3],y=h.p[j*3+1],z=h.p[j*3+2],u=h.age[j]/W.life,al=i<h.len?h.k[j]*Math.pow(1-Math.min(1,u),1.4)*s(i,0,2)*.62:0;
    const jn=Math.min(j+1,h.len-1),jp=Math.max(j-1,0);d.set(h.p[jp*3]-h.p[jn*3],h.p[jp*3+1]-h.p[jn*3+1],h.p[jp*3+2]-h.p[jn*3+2]);w.set(camera.position.x-x,camera.position.y-y,camera.position.z-z).cross(d);
    const l=w.length(),r=l>1e-6?(.1+.62*Math.sqrt(u)+.35*u)*sc*(t<2?1:.7)/l:0;w.multiplyScalar(r);
    pos[o]=x+w.x-H.pos.x;pos[o+1]=y+w.y-H.pos.y;pos[o+2]=z+w.z-H.pos.z;pos[o+3]=x-w.x-H.pos.x;pos[o+4]=y-w.y-H.pos.y;pos[o+5]=z-w.z-H.pos.z;
    const a=(base+i)*4;att[a+1]=att[a+3]=al;if(al>.004)any=true}}
  trail.visible=any;if(any){trail.position.copy(H.pos);aP.needsUpdate=aA.needsUpdate=true}else if(k<=.004)for(const h of hist)h.len=0}
 function update(dt){
  const L=F.flightState,A=L.air,gnd=L.state==='ziemia',jump=pr.distanceTo(H.pos);const far=jump>Math.max(80,(L.speed+H.spd+400)*dt*3);pr.copy(H.pos);
  if(!(dt>0))return;if(far)clear();
  if(gnd||!A||S.over){if(trail.visible||cone.visible||heat.visible)clear();c.armed=true;return}
  time.value=S.t%600;const b=F.near,sp=L.speed,ra=Math.sqrt(A),sc=heroScale(),mo=.35+.65*gfx.motion;tint.value.copy(F.air.tint(b));
  // para: tylko siła w poprzek toru (skręt, wyrwanie), nie sam zryw
  const f=F.flow.force,load=Math.hypot(f.x,f.y);st.vapor=clamp(ra*1.35,0,1)*s(load,W.g0,W.g1)*s(sp,W.v0,W.v1);
  {const i=F.clouds?.st.inside||0;if(i>0)st.vapor=Math.max(st.vapor,.95*i*s(sp,W.v0*.6,W.v1))} // w chmurze para skrapla się także bez przeciążenia
 trails(dt,st.vapor,sc);
  // kierunek toru
  vel.set(0,0,1).applyQuaternion(H.q).multiplyScalar(H.spd);if(H.gv)vel.add(H.gv);if(vel.lengthSq()<1)vel.set(0,0,1).applyQuaternion(H.q);vel.normalize();q.setFromUnitVectors(Z,vel);
  if(c.armed&&sp>RULE.cone.v){c.armed=false;c.t=0;c.pw=clamp(ra*1.5,0,1);st.cones++}else if(!c.armed&&sp<RULE.cone.arm)c.armed=true;
  c.t+=dt;{const u=c.t/RULE.cone.life;st.cone=u<1?c.pw*mo*s(u,0,.12)*Math.pow(1-u,1.3)*.8:0;cone.visible=st.cone>.004;
   if(cone.visible){cu.k.value=st.cone;cu.run.value=c.t;cone.quaternion.copy(q);cone.position.copy(H.pos).addScaledVector(vel,(5-13*u)*sc);e.set(0,1,0).applyQuaternion(H.q);cone.position.addScaledVector(e,.9*4.6*sc);cone.scale.setScalar(sc*(.75+.75*Math.sqrt(u)))}}
  // poświata: rośnie z gęstością i prędkością, przy wznoszeniu słabsza (powietrze rzednie)
  const h=clamp(ra*1.6,0,1)*s(sp,RULE.heat.v0,RULE.heat.v1)*(window.__MS.flight.sig.climb>.12?.55:1);st.heat+=(h-st.heat)*(1-Math.exp(-4*dt));if(st.heat<.002)st.heat=0;heat.visible=st.heat>.006;
  if(heat.visible){hu.tint.value.copy(F.air.heat(b));hu.k.value=st.heat*mo;heat.quaternion.copy(q);e.set(0,1,0).applyQuaternion(H.q);heat.position.copy(H.pos).addScaledVector(e,.7*4.6*sc);heat.scale.setScalar(sc)}}
 const heroScale=()=>S.grow||1;
 return {update,clear,state:st,meshes:{trail,cone,heat},RULE,dispose(){for(const m of [trail,cone,heat]){scene.remove(m);m.geometry.dispose();m.material.dispose()}}}}
