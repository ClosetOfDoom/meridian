// CIAŁA NIEBIESKIE: obraz zderzenia planet (motion/celestial-grip.js liczy ruch i skutki). Jedno zderzenie naraz, wszystko z puli zbudowanej raz:
//  powłoka   ściśnięte powietrze przed zetknięciem i fala biegnąca po atmosferze od miejsca uderzenia (2 kule)
//  rana      niecka z magmą na terenie planety, stygnie do ciemnej blizny (4 płaty, kształt z F.heightAt)
//  wyrzut    1600 rozżarzonych odprysków, tor liczy karta graficzna          odłamki  90 obracających się brył, część zostaje na orbicie ocalałej planety
// Bez nowych świateł i bez alokacji w klatce; próbka jest w scenie od startu (ukryta), więc motion/warmup.js kompiluje programy w tle.
import * as T from 'three';
const NOISE=`float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.53+vn(p*2.1+7.)*.27+vn(p*4.3)*.13+vn(p*9.1)*.07;}`;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const RINGS=30,SEGS=44,DUST=1600,ROCKS=90;
export function impactFx(G,F){
 const root=new T.Group();root.name='CelestialFx';G.scene.add(root);const time={value:0},sun={value:G.sunDir.clone()};
 const mesh=(g,m,o,name)=>{const x=new T.Mesh(g,m);x.frustumCulled=false;x.renderOrder=o;x.visible=false;x.name=name;root.add(x);return x};
 // ————— powłoka —————
 const sph=new T.SphereGeometry(1,96,64);
 const airs=[0,1].map(()=>{const u={uD:{value:V(0,0,1)},uPre:{value:0},uA:{value:9},uI:{value:0},uT:time,uC:{value:new T.Color(0x9fd8ff)}};
  return {b:null,t:99,pow:1,pre:0,u,o:mesh(sph,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
   vertexShader:'varying vec3 vP,vN,vV;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vV=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}',
   fragmentShader:`uniform vec3 uD,uC;uniform float uPre,uA,uI,uT;varying vec3 vP,vN,vV;${NOISE}
void main(){vec3 q=normalize(vP);float an=acos(clamp(dot(q,uD),-1.,1.)),n=fb(q*7.+vec3(0.,uT*.25,0.)),f=1.-abs(dot(normalize(vN),normalize(vV)));
 float cap=exp(-an*an*9.)*uPre,edge=exp(-pow((an-.34-.10*n)*11.,2.))*uPre;
 vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.62,.20),smoothstep(.55,1.2,cap*(.6+n)))*cap*(.35+1.1*n)+uC*edge*.55*(.4+n);
 float w=an-uA-.10*(n-.5),fr=exp(-pow(w*(w>0.?30.:7.),2.))*uI,lip=exp(-pow(w*46.,2.))*uI;
 c+=mix(uC,vec3(1.,.55,.18),exp(-uA*1.3))*fr*(.25+.9*n)*(.55+.8*f)+vec3(1.,.82,.55)*lip*.55;
 float a=clamp(cap*.45+fr*.4+lip*.35,0.,.8);if(a+c.r<.004)discard;gl_FragColor=vec4(c,a);}`}),4,'CelAir')}});
 // ————— rana —————
 const wounds=[0,1,2,3].map(i=>{const n=RINGS*SEGS+1,g=new T.BufferGeometry(),ix=[],r=new Float32Array(n);g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aR',new T.BufferAttribute(r,1));
  for(let k=0;k<RINGS;k++)for(let s=0;s<SEGS;s++){const v=1+k*SEGS+s,w=1+k*SEGS+(s+1)%SEGS;r[v]=(k+1)/RINGS;if(!k)ix.push(0,v,w);else{const p=v-SEGS,q=w-SEGS;ix.push(p,v,w,p,w,q)}}g.setIndex(ix);
  const u={uK:{value:0},uIn:{value:0},uSeed:{value:i*3.7},uT:time,uSun:sun,uS:{value:1}};
  return {b:null,t:0,u,g,o:mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40,uniforms:u,
   vertexShader:'attribute float aR;varying float vR;varying vec3 vP,vN;void main(){vR=aR;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uK,uIn,uSeed,uT,uS;uniform vec3 uSun;varying float vR;varying vec3 vP,vN;${NOISE}
void main(){vec3 q=vP*uS+uSeed;float n=fb(q*2.2),m=fb(q*6.+n*1.7),r=vR+(n-.5)*.42;if(r>uIn)discard;
 float ridge=1.-abs(2.*m-1.),crack=smoothstep(.80,.97,ridge+.16*(1.-r)),pool=smoothstep(.40,.02,r+uK*.42+(m-.5)*.35),heat=clamp(1.15-uK*1.1-r*.75,0.,1.);
 float lit=clamp(dot(normalize(vN),uSun)*.8+.35,.10,1.);lit=floor(lit*4.+.5)/4.;
 vec3 scar=mix(vec3(.050,.034,.036),vec3(.17,.11,.085),smoothstep(.45,.95,r)+.25*(m-.5))*lit;
 vec3 lava=mix(vec3(.55,.035,.006),vec3(1.,.30,.03),smoothstep(.2,.75,heat+m*.3));lava=mix(lava,vec3(1.,.54,.14),smoothstep(.92,1.25,heat+m*.45));
 float g=max(pool,crack*smoothstep(1.,.2,r)*smoothstep(1.05,.55,uK));vec3 c=mix(scar,lava*(.75+.25*sin(uT*1.4+m*14.)),g*(1.-.85*smoothstep(.75,1.,uK)));
 float rim=exp(-pow((r-.62)*13.,2.))*(1.-uK);c+=vec3(1.,.30,.05)*rim*.35;
 gl_FragColor=vec4(c,smoothstep(1.,.74,r)*smoothstep(uIn,uIn-.05,r)*.97);}`}),2,'CelWound')}});let wi=0;
 const e1=V(),e2=V(),dir=V(),ab=V(),ac=V(),nn=V();
 // płat na terenie: wysokości liczone raz, w chwili uderzenia; niecka obniża środek o tyle, ile pozwala siatka planety pod spodem
 function wound(b,d,ang){const w=wounds[wi++%4],p=w.g.attributes.position,nr=w.g.attributes.normal;w.b=b;w.t=0;e1.set(d.y,d.z,d.x).cross(d);if(e1.lengthSq()<.01)e1.set(1,0,0).cross(d);e1.normalize();e2.crossVectors(d,e1);
  const put=(i,x)=>{const h=F.heightAt(b,x)+b.R*.0035;p.setXYZ(i,x.x*h,x.y*h,x.z*h);nr.setXYZ(i,x.x,x.y,x.z)};put(0,dir.copy(d));
  for(let k=0;k<RINGS;k++){const t=ang*(k+1)/RINGS;for(let s=0;s<SEGS;s++){const f=s/SEGS*Math.PI*2;put(1+k*SEGS+s,dir.copy(d).multiplyScalar(Math.cos(t)).addScaledVector(e1,Math.sin(t)*Math.cos(f)).addScaledVector(e2,Math.sin(t)*Math.sin(f)))}}
  p.needsUpdate=nr.needsUpdate=true;w.u.uS.value=2.4/(b.R*ang);w.u.uSeed.value=(w.u.uSeed.value*1.9+2.3)%30;w.o.visible=true;return w}
 // ————— wyrzut —————
 const rnd=(a,b)=>a+(b-a)*Math.random(),frame=new T.Matrix3();
 const dustU={uC:{value:V()},uM:{value:frame},uV:{value:1},uAge:{value:99},uSz:{value:1},uT:time},dust=(()=>{const g=new T.BufferGeometry(),d=new Float32Array(DUST*3),s=new Float32Array(DUST*2);
  for(let i=0;i<DUST;i++){const f=rnd(0,Math.PI*2),z=(Math.random()<.72?rnd(-.22,.22):rnd(-.8,.8)),r=Math.sqrt(1-z*z);d.set([Math.cos(f)*r,Math.sin(f)*r,z],i*3);
   // smugi: większość w kilkunastu strugach, więc widać łuki wyrzutu, nie kulę szumu
   if(i%5){const k=Math.round(f/(Math.PI*2)*17)/17*Math.PI*2+rnd(-.05,.05)+.12*Math.sin(f*9);d[i*3]=Math.cos(k)*r;d[i*3+1]=Math.sin(k)*r}s[i*2]=Math.pow(Math.random(),1.6)*.92+.08;s[i*2+1]=Math.random()}
  g.setAttribute('position',new T.BufferAttribute(d,3));g.setAttribute('aS',new T.BufferAttribute(s,2));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:dustU,
   vertexShader:`attribute vec2 aS;uniform vec3 uC;uniform mat3 uM;uniform float uV,uAge,uSz;varying float vH,vA,vQ;varying vec2 vD;void main(){float k=.32,L=5.+9.*aS.y,x=(1.-exp(-k*uAge))/k;vec3 dr=uM*(position*vec3(1.,1.,1.+.5*aS.y))*aS.x*uV,w=uC+dr*x;
 vec4 m=viewMatrix*vec4(w,1.);vec4 p0=projectionMatrix*m,p1=projectionMatrix*viewMatrix*vec4(w+dr*.05,1.);vec2 sd=(p1.xy/p1.w-p0.xy/p0.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],-1.);vD=length(sd)>1e-7?normalize(sd):vec2(1.,0.);vQ=mix(6.,2.2,smoothstep(0.,7.,uAge));vH=clamp(1.15-uAge/L*1.25-(1.-aS.x)*.12,0.,1.);vA=smoothstep(L,L*.6,uAge)*smoothstep(0.,.12,uAge);gl_Position=projectionMatrix*m;gl_PointSize=vA<.01?0.:clamp(uSz*(.45+pow(aS.y,5.)*2.)*(.45+.55*exp(-uAge*.3))/max(1.,-m.z),2.,34.);}`,
   fragmentShader:`varying float vH,vA,vQ;varying vec2 vD;void main(){vec2 p=gl_PointCoord*2.-1.;p=vec2(dot(p,vD),dot(p,vec2(-vD.y,vD.x))*vQ);float r=dot(p,p);if(r>1.)discard;float c=exp(-r*7.),g=(1.-r)*exp(-r*2.);vec3 k=mix(vec3(.10,.035,.03),vec3(1.,.22,.03),smoothstep(.05,.5,vH));k=mix(k,vec3(1.,.66,.24),smoothstep(.6,1.,vH));
 gl_FragColor=vec4(k*(g*.5+c)*vA,(.55*g+.3*c)*vA*(1.-.6*vH));}`}));o.frustumCulled=false;o.renderOrder=6;o.visible=false;o.name='CelDust';root.add(o);return o})();
 // ————— odłamki —————
 const rockU={uC:{value:V()},uM:{value:frame},uO:{value:V()},uN:{value:V(0,1,0)},uP:{value:V(1,0,0)},uRo:{value:1},uV:{value:1},uAge:{value:999},uSurv:{value:0},uSun:sun,uZ:{value:1}},LIFE=150;
 const rocks=(()=>{const base=new T.IcosahedronGeometry(1,2),p=base.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const f=1+.22*Math.sin(v.x*5+1)*Math.cos(v.y*4)-.20*Math.max(0,Math.sin(v.z*4+v.x*3));p.setXYZ(i,v.x*f*1.25,v.y*f*.8,v.z*f)}
  const g=new T.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',p);const a=new Float32Array(ROCKS*4),d=new Float32Array(ROCKS*3);
  for(let i=0;i<ROCKS;i++){const f=rnd(0,Math.PI*2),z=rnd(-.35,.35),r=Math.sqrt(1-z*z);d.set([Math.cos(f)*r,Math.sin(f)*r,z],i*3);a.set([Math.pow(Math.random(),2.2)*.036+.007,rnd(.2,1),Math.random(),i%2?1:-1],i*4)}
  g.setAttribute('aA',new T.InstancedBufferAttribute(a,4));g.setAttribute('aD',new T.InstancedBufferAttribute(d,3));g.instanceCount=ROCKS;
  return mesh(g,new T.ShaderMaterial({uniforms:rockU,vertexShader:`attribute vec4 aA;attribute vec3 aD;uniform vec3 uC,uO,uN,uP;uniform mat3 uM;uniform float uRo,uV,uAge,uSurv,uZ;varying vec3 vL,vW;varying float vHeat,vSd;
vec3 rot(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
void main(){float k=.30,x=(1.-exp(-k*uAge))/k;vec3 c=uC+uM*aD*(aA.y*uV*.62*x);
 float ro=uRo*(1.34+.5*aA.z),f=aA.w*(.35+1.3*aA.y)+(.055+.05*(1.-aA.z))*max(0.,uAge-3.);vec3 q=cross(uN,uP);vec3 orb=uO+(uP*cos(f)+q*sin(f))*ro+uN*(aA.y-.6)*uRo*.10;
 c=mix(c,orb,uSurv*smoothstep(2.5,17.,uAge+aA.y*2.));
 float s=aA.x*uRo*uZ*smoothstep(0.,.35,uAge)*smoothstep(${LIFE}.,${LIFE-20}.,uAge+aA.z*10.);if(uSurv<.5)s*=smoothstep(34.,20.,uAge+aA.z*6.);
 vec3 ax=normalize(aD+vec3(.1,.3*aA.w,.2));vec3 v=rot(position,ax,uAge*(.25+aA.z*1.1)*aA.w);vL=position;vW=v;vSd=aA.z*20.;vHeat=clamp(1.15-uAge/(5.+11.*aA.z),0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(c+v*s,1.);}`,
   fragmentShader:`uniform vec3 uSun;varying vec3 vL,vW;varying float vHeat,vSd;${NOISE}
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));float l=clamp(dot(n,uSun)*.75+.34,.08,1.);l=floor(l*4.+.5)/4.;float m=fb(vL*2.6+vSd),cr=smoothstep(.72,.95,1.-abs(2.*fb(vL*4.1+vSd+3.)-1.));
 vec3 c=mix(vec3(.16,.11,.10),vec3(.36,.27,.22),m)*l;vec3 hot=mix(vec3(.7,.05,.01),vec3(1.,.52,.14),smoothstep(.35,1.,vHeat*m*2.));c=mix(c,hot,clamp(cr*vHeat*1.3+smoothstep(.62,.9,vHeat*(.5+m)),0.,1.));gl_FragColor=vec4(c,1.);}`}),1,'CelRocks')})();
 const st={age:999,surv:null,O:V(),collisions:0,woundMs:0},vis=o=>o&&!(o.absT>0)&&!(o.cutT>0);
 function airOf(b){let x=airs.find(x=>x.b===b);if(!x){x=airs[0].t>airs[1].t&&!(airs[0].pre>0)?airs[0]:airs[1].pre>0?airs[0]:airs[1];x.b=b;x.t=99;x.pre=0;x.u.uC.value.set(b.atm||0x9fd8ff)}return x}
 // przed zetknięciem: gap = odległość powierzchni
 function press(x,y,gap){const k=sm(1.1,0,gap/Math.min(x.R,y.R));if(k<=0)return;for(const [b,o] of [[x,y],[y,x]]){const s=airOf(b);s.pre=k;s.hold=.12;s.u.uD.value.subVectors(o.ctr,b.ctr).normalize()}}
 function push(b,v){const s=airOf(b);s.pre=0;s.t=0;s.pow=.35;s.u.uD.value.copy(v).normalize().negate()}
 function collide({x,y,p,pt,pow,kind,rm,survivor,gone}){st.collisions++;const t0=performance.now();
  for(const [b,s] of [[x,1],[y,-1]]){const a=airOf(b);a.pre=0;a.t=0;a.pow=pow;a.u.uD.value.copy(p).multiplyScalar(s);
   if(!gone.has(b)&&pow>.2){const o=b===x?y:x,w=Math.min(.62,(kind==='graze'?.20:kind==='surface'?.30:kind==='merge'?.32:.44)*Math.sqrt(Math.min(2.2,o.R/b.R)));wound(b,dir.copy(p).multiplyScalar(s).clone(),w)}}
  st.woundMs=performance.now()-t0;
  e1.set(p.y,p.z,p.x).cross(p);if(e1.lengthSq()<.01)e1.set(1,0,0).cross(p);e1.normalize();e2.crossVectors(p,e1);frame.set(e1.x,e2.x,p.x,e1.y,e2.y,p.y,e1.z,e2.z,p.z);
  dustU.uC.value.copy(pt);dustU.uV.value=rm*(.5+.75*pow);dustU.uSz.value=rm*52*(.6+.6*pow);dustU.uAge.value=0;dust.visible=true;
  if(kind!=='graze'&&kind!=='merge'){const o=survivor||(massy(x)>massy(y)?x:y),s=o===x?1:-1;rockU.uC.value.copy(pt);rockU.uV.value=rm*(.35+.5*pow);rockU.uRo.value=o.R;rockU.uZ.value=kind==='surface'?.55:kind==='partial'?.85:1.15;rockU.uP.value.copy(p).multiplyScalar(s);
   nn.crossVectors(p,V(.2,1,.1)).cross(p).normalize();rockU.uN.value.copy(nn);rockU.uAge.value=0;rockU.uSurv.value=survivor?1:0;st.surv=survivor;st.O.copy(o.ctr);rocks.visible=true}}
 const massy=b=>b.R;
 function update(dt){time.value+=dt;
  for(const s of airs){const b=s.b;if(!b){continue}s.t+=dt;if(s.hold>0)s.hold-=dt;else s.pre*=Math.exp(-5*dt);const k=s.t/7.5,on=(s.pre>.01||k<1)&&!(b.absT>0)&&F.planets.includes(b);s.o.visible=on;if(!on){if(k>=1&&s.pre<=.01)s.b=null;continue}
   s.o.position.copy(b.ctr);s.o.scale.setScalar(b.R*1.125);s.u.uPre.value=s.pre;s.u.uA.value=.12+3.05*(1-Math.pow(1-Math.min(1,k),1.7));s.u.uI.value=k<1?s.pow*Math.pow(1-k,1.2)*1.15:0}
  for(const w of wounds){if(!w.b)continue;w.t+=dt;const b=w.b;if(!F.planets.includes(b)||b.absT>0||b.cutT>0){w.b=null;w.o.visible=false;continue}w.o.position.copy(b.ctr);w.u.uIn.value=1.25*sm(-.15,1.6,w.t);w.u.uK.value=Math.min(1,w.t/95)}
  if(dust.visible){dustU.uAge.value+=dt;if(dustU.uAge.value>14.5)dust.visible=false}
  if(rocks.visible){rockU.uAge.value+=dt;const o=st.surv;if(o){if(vis(o))st.O.copy(o.ctr);else rockU.uSurv.value=Math.max(0,rockU.uSurv.value-dt)}rockU.uO.value.copy(st.O);if(rockU.uAge.value>(o?LIFE:35))rocks.visible=false}}
 // wczytanie innego stanu świata: ślady poprzedniego znikają
 function clear(){for(const s of airs){s.b=null;s.t=99;s.pre=0;s.o.visible=false}for(const w of wounds){w.b=null;w.o.visible=false}dust.visible=rocks.visible=false;st.surv=null}
 return {press,push,collide,update,clear,wound,airs,wounds,dust,rocks,st,root,get active(){return (dust.visible?1:0)+(rocks.visible?1:0)+airs.filter(a=>a.o.visible).length+wounds.filter(w=>w.b).length}}
}
