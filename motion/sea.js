// Morze przy bohaterze: lokalny plat 1600x1600 j. nad kula wody planety (kula ma ~1000 j. na wierzcholek, za malo na fale).
// Fale Gerstnera zakotwiczone w stalym ukladzie planety (nie plywaja razem z bohaterem), krzywizna planety,
// mapa glebokosci z terenu (plycizny, piana przy brzegu), fresnel i odblask slonca. Do tego rozbryzg przy wpadnieciu
// do wody z lotu, kilwater przy niskim przelocie i krople z grawitacja.
import * as T from 'three';
import {gfx} from './gfx.js';
import {WATER,RIPPLE} from './ground-react.js';
import {WAKE,WAKE_GLSL} from './skim-wake.js';
const SIZE=1600,SEG=200,DEP=64,RECENTER=140,REANCHOR=9000;
const PERF=new URLSearchParams(location.search).get('perf')!=='0',seaPt=new T.Vector3();
const PALETTE={NEMEA:[0x0b5f6e,0x37c9c0],SARGA:[0x0d5a80,0x4fd8d0],VELIN:[0x123d5c,0x7fb8d6]};
// kierunek, dlugosc fali, amplituda, stromosc, predkosc
const WAVES=[[[1,.2],140,1.6,.55,9],[[-.4,1],83,.95,.6,7],[[.7,-.7],47,.5,.7,5.2],[[-.9,-.3],23,.22,.8,3.6]];

export function sea(G,F,{emit,burst,SFX}){
 const {scene,S,H,camera}=G;
 const geo=new T.PlaneGeometry(SIZE,SIZE,SEG,SEG);geo.rotateX(-Math.PI/2);
 // Woda i odbicia: 0 = rzadsza siatka i gładka piana, 1 = pełna, 2 = drobne zmarszczki z odbiciem nieba i słońca (tylko obraz, wysokość fal na CPU bez zmian)
 const plane=k=>{const g=new T.PlaneGeometry(SIZE,SIZE,k,k);g.rotateX(-Math.PI/2);return g};let coarse=null;
 const depth=new T.DataTexture(new Float32Array(DEP*DEP),DEP,DEP,T.RedFormat,T.FloatType);depth.magFilter=depth.minFilter=T.LinearFilter;depth.needsUpdate=true;
 const U={uT:{value:0},uAnchor:{value:new T.Vector2()},uR:{value:1e5},uDepth:{value:depth},uSun:{value:new T.Vector3(0,1,0)},uCam:{value:new T.Vector3()},
  uDeep:{value:new T.Color()},uShallow:{value:new T.Color()},uSky:{value:new T.Color(0x9fd6ea)},uDay:{value:1},uAmp:{value:1},uFade:{value:1},uGl:{value:1},uBag:{value:new T.Vector4(0,0,1,0)},...WATER,...WAKE};
 const wv=WAVES.map(([d,L,A,Q,c])=>`{vec2 d=normalize(vec2(${d[0].toFixed(2)},${d[1].toFixed(2)}));float k=${(2*Math.PI/L).toFixed(5)};float f=k*(dot(d,w)-${c.toFixed(2)}*uT);float a=${A.toFixed(2)}*uAmp*rim;
   disp.xz+=${Q.toFixed(2)}*a*d*cos(f);disp.y+=a*sin(f);tx+=vec3(-d.x*d.x*${Q.toFixed(2)}*a*k*sin(f),d.x*a*k*cos(f),-d.x*d.y*${Q.toFixed(2)}*a*k*sin(f));
   bz+=vec3(-d.x*d.y*${Q.toFixed(2)}*a*k*sin(f),d.y*a*k*cos(f),-d.y*d.y*${Q.toFixed(2)}*a*k*sin(f));crest+=a*sin(f);}`).join('\n');
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,defines:{WATER:gfx.water},
  vertexShader:`${WAKE_GLSL}uniform float uT,uR,uAmp;uniform vec2 uAnchor;uniform vec4 uBag;varying vec3 vP,vN;varying vec2 vUV;varying float vCrest,vRim,vBag;
   void main(){vec2 p=position.xz;vec2 w=p+uAnchor;float r=length(p)/${(SIZE/2).toFixed(1)};float rim=1.-smoothstep(.62,.98,r);
    // zalany las (motion/bagno.js): woda stoi, fale z otwartego morza tam nie dochodzą
    vBag=uBag.w*(1.-smoothstep(.86,1.28,distance(p,uBag.xy)/uBag.z));rim*=1.-.965*vBag;
    vec3 disp=vec3(0.),tx=vec3(1.,0.,0.),bz=vec3(0.,0.,1.);float crest=0.;
    ${wv}
    // rozstęp po niskim locie: rowek pod torem i dwa grzbiety
    if(uWkN>1){vec4 k=wakeAt(p);float m=wakeArm(k.y),e=(k.x-m)/(4.+5.*k.y),c=k.x/(m*.7);disp.y+=k.z*rim*(2.3*exp(-e*e)*exp(-k.y*.7)-2.6*exp(-c*c)*exp(-k.y*1.6));}
    vec3 q=vec3(p.x,0.,p.y)+disp;q.y-=dot(p,p)/(2.*uR);
    vN=normalize(cross(bz,tx));vP=q;vUV=p/${SIZE.toFixed(1)}+.5;vCrest=crest;vRim=r;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader:`${RIPPLE}${WAKE_GLSL}uniform sampler2D uDepth;uniform vec2 uAnchor;uniform vec3 uSun,uCam,uDeep,uShallow,uSky;uniform float uDay,uT,uFade,uGl;varying vec3 vP,vN;varying vec2 vUV;varying float vCrest,vRim,vBag;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){float d=texture2D(uDepth,vUV).r;if(d< -.5)discard;
    vec3 N=normalize(vN);vec3 V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 rp=uRipN>0?ripples(vP.xz):vec3(0.);float wf=0.,wl=0.;
    if(uWkN>1){vec4 k=wakeAt(vP.xz);float m=wakeArm(k.y),w=2.2+4.5*k.y,e=(k.x-m)/w,st=n2(vec2(vP.x+vP.z,vP.x-vP.z)*.13+k.y)*.45+n2(vP.xz*.55)*.33+n2(vP.xz*1.9+k.y*3.)*.22;
     float arm=exp(-e*e)*exp(-k.y*.75),in1=(1.-smoothstep(m*.55,m,k.x))*exp(-k.y*1.15);
     wf=k.z*(arm*(.30+1.0*st)+in1*smoothstep(.30,.80,st)*.95);wl=st;rp.xy+=k.z*k.w*vec2(.7,-.7)*(e*exp(-e*e)*1.3*exp(-k.y*.6)+.35*sin(k.x*.9-k.y*7.)*in1);}
#if WATER>0
    N=normalize(N-vec3(rp.x,0.,rp.y)*.95);
#endif
#if WATER==2
    // zmarszczki: gradient szumu w układzie kotwicy (nie płyną z graczem), słabną z odległością
    vec2 rw=vP.xz+uAnchor;float far2=1./(1.+dot(uCam-vP,uCam-vP)*.000018),e=.35;
    float r0=n2(rw*.42+uT*.8)+.5*n2(rw*1.1-uT*1.3),rx=n2((rw+vec2(e,0.))*.42+uT*.8)+.5*n2((rw+vec2(e,0.))*1.1-uT*1.3),rz=n2((rw+vec2(0.,e))*.42+uT*.8)+.5*n2((rw+vec2(0.,e))*1.1-uT*1.3);
    N=normalize(N-vec3(rx-r0,0.,rz-r0)*.42*far2*(1.-.72*vBag));
#endif
    float fres=.04+.96*pow(1.-max(dot(N,V),0.),5.);
    vec3 col=mix(uShallow,uDeep,smoothstep(1.,28.,d));
    // bagno: woda jak herbata, przy brzegu brunatna, w korytach prawie czarna
    vec2 bw=vP.xz+uAnchor;col=mix(col,mix(vec3(.150,.125,.040),vec3(.016,.026,.014),smoothstep(.1,2.2,d+.5*n2(bw*.05))),vBag);
#if WATER==2
    vec3 rd=reflect(-V,N);float up=clamp(rd.y,0.,1.);
    vec3 sky=mix(mix(uSky,vec3(1.,.95,.86),.45),uSky*vec3(.42,.62,.86),pow(up,.45))+vec3(1.,.8,.5)*pow(max(dot(rd,uSun),0.),24.)*.5;sky*=1.-.50*vBag; // pod koronami niebo widać w strzępach
    col=mix(col,sky,clamp(fres*.95+.06,0.,.9));
#else
    col=mix(col,uSky,fres*.55);
#endif
    // odbicie słońca rozbite na iskry (jednolita plama prześwietlała bohatera), gaśnie za chmurami (uGl)
    float sr=max(dot(reflect(-uSun,N),V),0.),sf=1./(1.+distance(uCam,vP)*.012),gl=n2((vP.xz+uAnchor)*1.25+uT*1.1)*.6+n2((vP.xz+uAnchor)*.43-uT*.7)*.4;
    float spec=(pow(sr,190.)*1.5*mix(.42,smoothstep(.46,.70,gl)*1.25,sf)+pow(sr,26.)*.13*(.4+gl))*uGl;
    // piana: grzbiety fal (komiksowe pasy) i brzeg
#if WATER==0
    float nz=.5,crestF=0.;
#else
    float nz=n2(vP.xz*.09+uT*.25)*.6+n2(vP.xz*.31-uT*.4)*.4;
    float crestF=smoothstep(2.05,2.5,vCrest+nz*.6)*smoothstep(.42,.62,n2(vP.xz*.55-uT*.7));
    // grzbiety czterech fal spotykają się w regularnej kracie: piana tylko w nieregularnych łatach, z daleka gaśnie
    crestF*=smoothstep(.5,.72,n2((vP.xz+uAnchor)*.0061)*.65+n2((vP.xz+uAnchor)*.019+7.)*.35)*(1.-smoothstep(260.,720.,distance(uCam,vP)));
#endif
    float shore=(1.-vBag)*(1.-smoothstep(.4,3.2+1.4*sin(uT*1.3+vP.x*.05),d+nz*1.2));crestF*=1.-vBag;
    float foam=clamp(max(max(crestF,shore*(.55+.45*nz)),rp.z*(.25+1.15*smoothstep(.34,.7,n2(vP.xz*.85-uT*.9)))),0.,1.);
    // koronka piany z dziurkami i miękkim brzegiem zamiast jednolitych białych plam
#if WATER>0
    float lc=n2(vP.xz*1.55+vec2(uT*.35,-uT*.25))*.62+n2(vP.xz*3.7-uT*.5)*.38,fm=smoothstep(.40,.78,foam*1.15+(lc-.5)*.95-.12)*(.55+.45*lc);
#else
    float fm=step(.45,foam)*.85;
#endif
    col=mix(col,vec3(.86,.94,.97),fm);
    // rzęsa: jasnozielone kożuchy na stojącej wodzie, rozsunięte przez idącego bohatera i fale po nim
    float rz1=0.;if(vBag>.01){float m=n2(bw*.034+3.)*.62+n2(bw*.13)*.28+n2(bw*.9)*.10;rz1=smoothstep(.545,.585,m)*vBag*smoothstep(-.1,.25,d)*(1.-smoothstep(.10,.45,abs(rp.x)+abs(rp.y)+rp.z*1.6));
     col=mix(col,mix(vec3(.055,.115,.018),vec3(.20,.31,.055),n2(bw*2.3)*.6+n2(bw*7.)*.4),rz1*.93);spec*=1.-.8*rz1;spec*=1.-.5*vBag;}
    // ślad lotu: napowietrzona, jaśniejsza woda, a na niej koronka piany z miękkim brzegiem
    if(wf>.01){float lace=smoothstep(.30,.62,wf*.78+(wl-.5)*1.1-.55*abs(n2(vP.xz*.95+uT*.3)-.5)-.35*abs(n2(vP.xz*2.7)-.5));
     col=mix(col,mix(uShallow,vec3(.62,.88,.90),.45),smoothstep(.05,.7,wf)*.62);col=mix(col,vec3(.90,.96,.98)*(.86+.2*wl),lace*.92);foam=max(foam,lace*.44);wf=max(lace,smoothstep(.05,.7,wf)*.8);}
    col=col*(.13+.97*uDay)+spec*uDay;
    // noc na bagnie: woda świeci, gdzie ktoś ją poruszy, i drobinami planktonu w toni
    if(vBag>.01&&uDay<.6){float nc=(1.-smoothstep(.05,.6,uDay))*vBag,pl=smoothstep(.70,.95,n2(bw*1.7+vec2(uT*.10,-uT*.07)))*smoothstep(.45,.8,n2(bw*.06-uT*.02));
     col+=vec3(.03,.62,.50)*nc*(1.-rz1)*(.30*pl+.95*clamp(abs(rp.x)+abs(rp.y)+rp.z,0.,1.));}
    float a=mix(mix(.62,.93,smoothstep(.0,9.,d)),max(rz1,mix(.55,.95,smoothstep(.0,1.7,d))),vBag)*(1.-smoothstep(.78,.99,vRim));a=max(a,max(fm,wf)*(1.-smoothstep(.78,.99,vRim)))*uFade;
    gl_FragColor=vec4(col,a);}`});
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;mesh.name='seaPatch';scene.add(mesh);
 const quality=()=>{const w=gfx.water;if(mat.defines.WATER!==w){mat.defines.WATER=w;mat.needsUpdate=true}mesh.geometry=w?geo:(coarse??=plane(90))};gfx.on(quality);quality();
 const anchor={b:null,p:new T.Vector3(),e1:new T.Vector3(),e2:new T.Vector3()},center=new T.Vector3(),n=new T.Vector3(),t1=new T.Vector3(),t2=new T.Vector3();
 const down=new T.Vector3();let prevH=null,wakeT=0,splashT=0,vPrev=0,armed=false,wasSwim=false;
 const seaR=b=>b.R*(1+b.sea);
 const ok=b=>b&&b.sea!==undefined&&!(b.made&&b.birth<1)&&!(b.cutT>0)&&!(b.absT>0)&&F.tH;
 function setAnchor(b){
  anchor.b=b;n.copy(H.pos).sub(b.ctr).normalize();anchor.p.copy(n).multiplyScalar(seaR(b)).add(b.ctr);
  anchor.e1.set(1,0,0).projectOnPlane(n);if(anchor.e1.lengthSq()<.01)anchor.e1.set(0,0,1).projectOnPlane(n);anchor.e1.normalize();
  anchor.e2.crossVectors(anchor.e1,n).normalize();
  const pal=PALETTE[b.n]||[0x0c5670,0x3fc4c8];U.uDeep.value.set(pal[0]);U.uShallow.value.set(pal[1]);U.uR.value=seaR(b);
 }
 function recenter(b){
  n.copy(H.pos).sub(b.ctr).normalize();center.copy(n).multiplyScalar(seaR(b)).add(b.ctr);
  // osie platu: osie kotwicy rzutowane na lokalna styczna
  t1.copy(anchor.e1).projectOnPlane(n).normalize();t2.crossVectors(t1,n).normalize();
  mesh.position.copy(center);mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(t1,n,t2));
  const off=center.clone().sub(anchor.p);U.uAnchor.value.set(off.dot(anchor.e1),off.dot(anchor.e2));
  // glebokosc wody pod platem (DEPxDEP probek terenu)
  const data=depth.image.data,dir=new T.Vector3();
  for(let j=0;j<DEP;j++)for(let i=0;i<DEP;i++){
   const x=(i/(DEP-1)-.5)*SIZE,z=(j/(DEP-1)-.5)*SIZE;
   dir.copy(center).addScaledVector(t1,x).addScaledVector(t2,z).sub(b.ctr).normalize();
   data[j*DEP+i]=(b.sea-F.tH(b,dir,true))*b.R
  }
  {const g=b.bagno,w=U.uBag.value;w.w=0;if(g){dir.copy(g.n).multiplyScalar(seaR(b)).add(b.ctr).sub(center);if(dir.length()<SIZE){w.set(dir.dot(t1),dir.dot(t2),g.r,1)}}}
  depth.needsUpdate=true;mesh.userData.at=center.clone();mesh.userData.b=b
 }
 function heightAt(b){
  // wysokosc fali pod bohaterem (to samo co w shaderze, CPU) do kolysania i rozbryzgu
  n.copy(H.pos).sub(b.ctr);const r=n.length();n.divideScalar(r);
  const q=n.clone().multiplyScalar(seaR(b)).add(b.ctr).sub(anchor.p);const w=[q.dot(anchor.e1),q.dot(anchor.e2)],cisza=b.bagno?1-.965*(1-T.MathUtils.smoothstep(n.distanceTo(b.bagno.n)*seaR(b)/b.bagno.r,.86,1.28)):1;let y=0;
  for(const [d,L,A,,c] of WAVES){const l=Math.hypot(d[0],d[1]);y+=cisza*A*U.uAmp.value*Math.sin(2*Math.PI/L*((d[0]*w[0]+d[1]*w[1])/l-c*U.uT.value))}
  return r-seaR(b)-y
 }
 function update(dt){
  const b=F.landed||F.near;U.uT.value+=dt;
  if(S.mode!=='free'||!ok(b)){mesh.visible=false;prevH=null;return}
  const alt=H.pos.distanceTo(b.ctr)-seaR(b);
  if(alt>1800){mesh.visible=false;prevH=null;return}
  if(anchor.b!==b||H.pos.distanceTo(anchor.p)>REANCHOR){setAnchor(b);mesh.userData.b=null}
  // PERF: odległość w poziomie (rzut bohatera na sferę morza). Wcześniej liczona od bohatera w 3D, więc powyżej ok. 280 j. nad morzem
  // (np. osada NEMEA na wzgórzu) plat przeliczał się w każdej klatce: 64×64 próbek terenu (szum fbm) = główny koszt szumu w osadzie.
  // Próg poziomy jak dotąd przy samym morzu (RECENTER); ?perf=0 = stara ścieżka.
  const on=PERF&&!window.__perfOff,drift=()=>on?seaPt.copy(H.pos).sub(b.ctr).setLength(seaR(b)).add(b.ctr).distanceTo(mesh.userData.at):H.pos.distanceTo(mesh.userData.at);
  if(mesh.userData.b!==b||drift()>(on?RECENTER:RECENTER+Math.max(0,alt)*.5))recenter(b);
  mesh.visible=true;mesh.updateMatrixWorld();
  const inv=new T.Matrix4().copy(mesh.matrixWorld).invert();
  U.uCam.value.copy(camera.position).applyMatrix4(inv);F.react?.wake?.toSea(inv);
  const sd=b.sun||G.sunDir;U.uFade.value=1-T.MathUtils.smoothstep(alt,170,620);/* z wysoka plat był kołem na oceanie */
  {const w=F.weather?.on(b);U.uGl.value=w?1-.92*Math.min(1,w.cloud||0):1}
  U.uSun.value.copy(sd).transformDirection(inv).normalize();
  n.copy(H.pos).sub(b.ctr).normalize();U.uDay.value=T.MathUtils.smoothstep(sd.dot(n),-.25,.2);
  // rozbryzg: przejscie przez powierzchnie z lotu (ladowe plywanie ma wlasny efekt w free.js)
  const h=heightAt(b),v=H.gv.length()+H.spd;
  down.copy(n).multiplyScalar(-260);
  splashT-=dt;
  // wejscie w wode z gory (takze gdy gra od razu laduje bohatera na wodzie): histereza 4 j. i odstep 0,8 s, zeby fale przy plywaniu nie wywolywaly rozbryzgu
  if(h>4)armed=true;
  const swimNow=!!(F.landed&&F.swim>0),entered=h<=.5||(swimNow&&!wasSwim);wasSwim=swimNow;
  vPrev=Math.max(v,vPrev*Math.exp(-dt*4));
  if(armed&&entered&&splashT<=0&&vPrev>20){
   armed=false;splashT=.8;const k=Math.min(3,vPrev/220),p=H.pos.clone().addScaledVector(n,-h);
   burst(p,14,90*k,.7,4,0xcfeeff);
   for(let i=0;i<Math.round(26*k+10);i++){t1.set(Math.random()-.5,0,Math.random()-.5).projectOnPlane(n).normalize();
    const up=60+Math.random()*130*k,out=20+Math.random()*70*k;
    emit(p.x,p.y,p.z,n.x*up+t1.x*out,n.y*up+t1.y*out,n.z*up+t1.z*out,.9+Math.random()*.7,1.2+Math.random()*2.2,Math.random()<.6?0xe9fbff:0x9fe3f2,.25,down)}
   SFX.splash?.(k)||SFX.hit?.();S.shake=Math.max(S.shake,.15*k);F.splashes=(F.splashes||0)+1
  }
  prevH=h;
  // kilwater: niski przelot nad woda (do 30 j.) albo plywanie w locie
  wakeT-=dt;
  if(!F.landed&&h>-3&&h<30&&v>60&&wakeT<=0){wakeT=.035;const p=H.pos.clone().addScaledVector(n,-h+.3);
   for(let i=0;i<3;i++){t1.set(Math.random()-.5,0,Math.random()-.5).projectOnPlane(n).normalize();
    emit(p.x+t1.x*3,p.y+t1.y*3,p.z+t1.z*3,n.x*(25+Math.random()*45)+t1.x*30,n.y*(25+Math.random()*45)+t1.y*30,n.z*(25+Math.random()*45)+t1.z*30,.55+Math.random()*.4,1+Math.random()*1.6,0xe6f8ff,.6,down)}
   F.wakes=(F.wakes||0)+1
  }
 }
 return {update,mesh,heightAt:()=>{const b=F.landed||F.near;return ok(b)?heightAt(b):null},get anchor(){return anchor}}
}
