import {controls} from './motion/controls.js'; // pierwszy import: jego nasłuch klawiszy musi wyprzedzać pozostałe
import {atlas} from './atlas.js';
import {turnArc} from './motion/coronal.js';
import {perform} from './motion/actors.js';
import {bracers,plates,rime} from './motion/regalia.js';
import {diag} from './motion/diag.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {readMotion} from './motion/motion.js';
import {loadFlight,flightLayer} from './motion/flight.js';
import {adjustSkin} from './motion/skin.js';
import {makeSolarWake} from './motion/solar-wake.js';
import {groundLayer} from './motion/ground.js';
import {footIK} from './motion/foot-ik.js';
import {loadGait} from './motion/kinetic-gait.js';
import {strafe,posture,gaze} from './motion/kinetic.js';
import {inertia,motionState,groundClips} from './motion/kinetic-blend.js';
import {moves,loadMoves} from './motion/kinetic-moves.js';
import {upperBody} from './motion/motion.js';
import {makeBowContact,drawProgress} from './motion/bow-contact.js';
import {spatial} from './motion/spatial.js';import {acoustics} from './motion/acoustics.js';
import {bodyAudio} from './motion/step-audio.js';
import {buses,limiter,guard} from './motion/music/buses.js';
import {cameraFeel} from './motion/camera.js';
import {view as camView} from './motion/camera-view.js';
import {uiWarm,HURT} from './motion/ui-warm.js';
import {gfx,bindGfx,keep as keepFx,PX} from './motion/gfx.js';
import {alive,fabric} from './motion/relief.js';
import {glowa} from './motion/boss-body.js';
import{apepBody,fenrirBody,rozgrzej} from './motion/boss-forms.js';
import {look,uniforms as lookUniforms,HEAD as LOOK_HEAD,TAPS as LOOK_TAPS,COLOR as LOOK_COLOR} from './motion/grade.js';

const $=id=>document.getElementById(id);
const rnd=(a=0,b=1)=>a+Math.random()*(b-a);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const TEST=/[?&]test/.test(location.search);

/* ---------- szum ---------- */
function mkNoise(seed){const p=new Uint8Array(512),q=[];for(let i=0;i<256;i++)q[i]=i;let s=seed;for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[q[i],q[j]]=[q[j],q[i]]}for(let i=0;i<512;i++)p[i]=q[i&255];
  const f=t=>t*t*t*(t*(t*6-15)+10),g=(h,x,y,z)=>{const u=(h&15)<8?x:y,v=(h&15)<4?y:((h&15)===12||(h&15)===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v)};
  return(x,y,z)=>{const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);const u=f(x),v=f(y),w=f(z),A=p[X]+Y,AA=p[A]+Z,AB=p[A+1]+Z,B=p[X+1]+Y,BA=p[B]+Z,BB=p[B+1]+Z;
    return lerp(lerp(lerp(g(p[AA],x,y,z),g(p[BA],x-1,y,z),u),lerp(g(p[AB],x,y-1,z),g(p[BB],x-1,y-1,z),u),v),lerp(lerp(g(p[AA+1],x,y,z-1),g(p[BA+1],x-1,y,z-1),u),lerp(g(p[AB+1],x,y-1,z-1),g(p[BB+1],x-1,y-1,z-1),u),v),w)}}
const N1=mkNoise(1234);
const fbm=(x,y,z,o=4)=>{let a=1,f=1,s=0,n=0;for(let i=0;i<o;i++){s+=N1(x*f,y*f,z*f)*a;n+=a;a*=.5;f*=2}return s/n};

/* ---------- renderer / scena ---------- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
// BENCH: synchroniczne getProgramInfoLog przy kompilacji = przycięcia 200-550 ms w walce; sprawdzanie shaderów tylko w ?test=1 / ?dev=1 (albo ?shadercheck=1)
{const q=new URLSearchParams(location.search);const sc=q.get('shadercheck');renderer.debug.checkShaderErrors=sc!==null?sc!=='0':(q.has('test')||q.has('dev'))}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05040f);
{const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55}
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,1,350000);
const sunDir=new THREE.Vector3(.8,.35,-.5).normalize();
const sun=new THREE.DirectionalLight(0xfff0d0,3.2);sun.position.copy(sunDir).multiplyScalar(1000);scene.add(sun);
scene.add(new THREE.HemisphereLight(0x6a5cff,0x1a0f33,.9));
const fill=new THREE.DirectionalLight(0xff9a4a,.6);fill.position.set(-.6,-.3,.8);scene.add(fill);

const toonGrad=(()=>{const d=new Uint8Array([40,40,40,255, 110,110,110,255, 190,190,190,255, 255,255,255,255]);const t=new THREE.DataTexture(d,4,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const inkMat=new THREE.MeshBasicMaterial({color:0x000000,side:THREE.BackSide});

/* ---------- tło: gwiazdy, konstelacje, zorze, mgławica ---------- */
const skyU={uT:{value:0}};
// tło leży za wszystkim: wierzchołki na dalekiej płaszczyźnie (zorza i słońce stały przed planetami oddalonymi o ponad 9000 j.)
const farSky=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace(/}\s*$/,'gl_Position.z=gl_Position.w;}')};m.customProgramCacheKey=()=>'farSky';return m};
function starLayer(n,px,bright,hueLo,hueHi){const pos=new Float32Array(n*3),col=new Float32Array(n*3),ph=new Float32Array(n);
  for(let i=0;i<n;i++){const v=new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(12000);pos.set([v.x,v.y,v.z],i*3);const c=new THREE.Color().setHSL(rnd(hueLo,hueHi),rnd(.15,.7),rnd(.75,1)).multiplyScalar(bright*rnd(.6,1));col.set([c.r,c.g,c.b],i*3);ph[i]=rnd(0,6.28)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('ph',new THREE.BufferAttribute(ph,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:skyU.uT,uPx:{value:px*renderer.getPixelRatio()},uG:PX},
   vertexShader:`attribute float ph;varying vec3 vC;uniform float uT,uPx,uG;void main(){vC=color*(.8+.35*sin(uT*1.7+ph*3.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;gl_PointSize=uG*uPx*(.85+.3*sin(uT*1.3+ph));}`,
   fragmentShader:`varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;if(r>1.)discard;float a=pow(1.-r,1.6);gl_FragColor=vec4(vC*a*1.6,1.);}`,vertexColors:true});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=-5;scene.add(p);(window.__skyAll=window.__skyAll||[]).push(p);return p}
starLayer(9000,2.2,.8,.5,.95);starLayer(1400,4,1,.55,.12+1);starLayer(160,9,1.4,.55,.15+1);
// konstelacje: wzory 2D (jednostki ~ stopnie) -> linie między jaśniejszymi gwiazdami
{const shapes=[[[0,0],[3,4],[7,5],[9,9],[13,8],[16,12]],[[0,0],[4,-2],[8,0],[10,4],[6,7],[3,5],[0,0]],[[0,0],[5,3],[10,2],[14,-2],[10,-5],[5,-4]],[[0,6],[3,0],[6,6],[3,3]],[[0,0],[4,2],[8,0],[12,3],[15,0],[19,4]],[[0,0],[2,5],[6,7],[9,3],[6,-1],[2,2]]];
  const lp=[],sp=[],sc=[];let k=0;
  for(const sh of shapes){for(let rep=0;rep<2;rep++){const c=new THREE.Vector3(rnd(-1,1),rnd(-.7,.9),rnd(-1,1)).normalize(),ax=new THREE.Vector3(0,1,0).cross(c).normalize(),bx=c.clone().cross(ax).normalize();const rot=rnd(0,6.28),cr=Math.cos(rot),sr=Math.sin(rot),sz=rnd(.9,1.5);
    const pts=sh.map(([x,y])=>{x*=sz;y*=sz;const X=(x*cr-y*sr)*.0175,Y=(x*sr+y*cr)*.0175;return c.clone().addScaledVector(ax,X).addScaledVector(bx,Y).normalize().multiplyScalar(11950)});
    for(let i=0;i<pts.length;i++){sp.push(pts[i].x,pts[i].y,pts[i].z);if(i<pts.length-1){lp.push(pts[i].x,pts[i].y,pts[i].z,pts[i+1].x,pts[i+1].y,pts[i+1].z)}}}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
  const ln=new THREE.LineSegments(lg,farSky(new THREE.LineBasicMaterial({color:0x9fb4ff,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending})));ln.frustumCulled=false;ln.renderOrder=-4;scene.add(ln);window.__skyCon=[ln];
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  const sm=farSky(new THREE.PointsMaterial({color:0xdfe8ff,size:5*renderer.getPixelRatio(),sizeAttenuation:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));const spts=new THREE.Points(sg,sm);spts.frustumCulled=false;spts.renderOrder=-4;scene.add(spts);window.__skyCon.push(spts)}
// zorze: wolno falujące wstęgi, subtelne
const auroraMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:skyU.uT},
  vertexShader:`attribute vec2 uv2;varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec2 vU;uniform float uT;
  float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  void main(){float u=vU.x,v=vU.y;float rays=.55+.45*n(u*60.+uT*.4)*n(u*23.-uT*.3);float fade=smoothstep(0.,.08,v)*pow(max(0.,1.-v),1.4);float edge=smoothstep(0.,.1,u)*smoothstep(1.,.9,u);
   vec3 c=mix(vec3(.1,1.,.55),vec3(.55,.3,1.),smoothstep(.2,.9,v+.15*sin(u*6.+uT*.2)));gl_FragColor=vec4(c*rays*fade*edge*.5,1.);}`});
function mkAurora(c0,span,y0,h,seed){const NU=140,NV=14,pos=[],uv=[],idx=[];
  for(let i=0;i<=NU;i++){const u=i/NU,ang=c0+(u-.5)*span,wob=Math.sin(u*7+seed)*.06+Math.sin(u*17+seed*2)*.025,r=9800;
    for(let j=0;j<=NV;j++){const v=j/NV,y=y0+wob*r+v*h*(.8+.4*Math.sin(u*9+seed*3));pos.push(Math.cos(ang)*r*Math.sqrt(1-(y/r)**2),y,Math.sin(ang)*r*Math.sqrt(1-(y/r)**2));uv.push(u,v)}}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const m=new THREE.Mesh(g,auroraMat);m.frustumCulled=false;m.renderOrder=-3;scene.add(m);(window.__skyAll=window.__skyAll||[]).push(m)}
mkAurora(.4,1.5,500,2600,1.2);mkAurora(3.7,1.2,-1400,2200,4.1);mkAurora(5.4,1.0,1200,1800,7.7);
const nebMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,defines:{OCT:5},uniforms:{},vertexShader:`varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 vP;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n(p);p*=2.03;a*=.5;}return s+(OCT<5?.5*(a*2.-.03125):0.);}
  void main(){vec3 p=vP*2.2;float a=fb(p+3.1),b=fb(p*1.7-7.3),c=fb(p*.8+11.);
    vec3 base=vec3(.02,.015,.07);
    vec3 col=base+vec3(.28,.07,.46)*smoothstep(.5,.88,a)+vec3(.05,.35,.5)*smoothstep(.5,.9,b)*.8+vec3(.9,.35,.15)*smoothstep(.66,.95,c)*.4;
    float q=floor(col.r*5.)/5.;col=col;
    gl_FragColor=vec4(col,1.);}`});
{const nm=new THREE.Mesh(new THREE.SphereGeometry(14000,32,16),nebMat);scene.add(nm);(window.__skyAll=window.__skyAll||[]).push(nm)}
// słońce: tarcza z pociemnieniem brzegowym i ziarnem fotosfery, wokół korona z promieniami (jeden czworokąt zwrócony do kamery)
const sunMat=new THREE.ShaderMaterial({uniforms:{uT:{value:0}},vertexShader:`varying vec3 vN,vP;void main(){vP=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vN.z=dot(vN,normalize(-p.xyz));gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 vN,vP;uniform float uT;float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){float mu=clamp(vN.z,0.,1.),g=n(vP*9.+uT*.05)*.6+n(vP*23.-uT*.08)*.4;vec3 c=mix(vec3(1.15,.34,.05),vec3(1.45,1.08,.58),pow(mu,.5));gl_FragColor=vec4(c*(.84+.32*g),1.);}`});
const sunMesh=new THREE.Mesh(new THREE.SphereGeometry(520,48,24),sunMat);sunMesh.renderOrder=1;sunMesh.position.copy(sunDir).multiplyScalar(9000);scene.add(sunMesh);window.__skyAll.push(sunMesh);
{const s=new THREE.Mesh(new THREE.PlaneGeometry(6400,6400),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:sunMat.uniforms.uT},vertexShader:`varying vec2 v;void main(){v=position.xy/520.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec2 v;uniform float uT;void main(){float r=length(v),a=atan(v.y,v.x),e=max(0.,r-.96);
  float ray=.5+.28*sin(a*7.+uT*.03)+.22*sin(a*17.-uT*.05+1.7);float k=exp(-e*5.5)*.42+exp(-e*1.5)*(.03+.1*ray);k*=smoothstep(6.1,2.2,r)*smoothstep(.9,1.,r);
  gl_FragColor=vec4(mix(vec3(1.,.42,.12),vec3(1.,.8,.48),exp(-e*1.4))*k,1.);}`}));
 s.position.copy(sunMesh.position);s.onBeforeRender=()=>{sunMat.uniforms.uT.value=performance.now()/1000%3600};s.lookAt(0,0,0);scene.add(s);window.__skyAll.push(s)}

/* ---------- planety (kule, proste kolizje) ---------- */
function mkPlanet(R,pal,seed=1,amp=.025,freq=2.2){
  const g=new THREE.SphereGeometry(R,96,64),p=g.attributes.position,c=new Float32Array(p.count*3),v=new THREE.Vector3();
  const cols=pal.map(h=>new THREE.Color(h)),o=seed*17.3;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const n=fbm(v.x*freq+o,v.y*freq+o,v.z*freq+o,5),m=fbm(v.x*5+o,v.y*5,v.z*5,3);
    const d=1+n*amp;p.setXYZ(i,v.x*R*d,v.y*R*d,v.z*R*d);
    let t=clamp(n*1.6+.5+m*.25,0,.999)*cols.length,k=Math.floor(t);const col=cols[k];c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshToonMaterial({vertexColors:true,gradientMap:toonGrad}));
  const ink=new THREE.Mesh(new THREE.SphereGeometry(R*1.012,48,32),inkMat);m.add(ink);m.userData.R=R;return m}
const planets2=[];
const DESERT=['#6b2f1a','#a8501f','#d98a2b','#f0b84a','#ffd98a'];
let planet=mkPlanet(400,DESERT,3,.03,2.4);scene.add(planet);let curPal=DESERT;
const ICE=['#1c3b63','#3f86c4','#9fdcf0','#eaf8ff','#ffffff'];
const LV=[{name:'Piaskowa',pal:DESERT,boss:'apep',seed:3,orb:0xff3a3a,ring:0xffc928,hp:3,dirs:null},{name:'Lodowa',pal:ICE,boss:'fenrir',seed:21,orb:0x58d8ff,ring:0xe6fbff,hp:5,dirs:[[-.7,.2,.7],[.7,.3,.65],[0,-.6,.8],[.1,.9,.4]]}];let LVI=0;
const R0=400;
{const d=[[-2600,500,-3400,520,['#1c3b63','#2f6fa3','#8ad0e8','#eaf8ff'],5],[3800,-700,-1800,300,['#0f0f1c','#3a1d5a','#7a3fb0','#e04aff'],8],[-1500,1100,2800,360,['#12351f','#1f7a3b','#5ac45a','#d6f58a'],11]];
  for(const [x,y,z,r,pal,s] of d){const m=mkPlanet(r,pal,s,.03);m.position.set(x,y,z);m.rotation.set(rnd(0,3),rnd(0,3),0);scene.add(m);m.userData.spin=rnd(.01,.03);planets2.push(m)}}

/* ---------- cząsteczki ---------- */
const PN=7000;const pGrav=new Float32Array(PN*3);const pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pSize=new Float32Array(PN),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN),pMax=new Float32Array(PN),pDrag=new Float32Array(PN),pBase=new Float32Array(PN);let pHead=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));pGeo.setAttribute('size',new THREE.BufferAttribute(pSize,1));
const pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,uniforms:{cap:{value:0},uG:PX},
  vertexShader:`uniform float cap,uG;attribute float size;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;if(size<=0.||mv.z>-.01){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 gl_PointSize=size*(520./-mv.z);if(cap>0.)gl_PointSize=min(cap,gl_PointSize)*smoothstep(.1,6.,-mv.z);gl_PointSize*=uG;}`,
  fragmentShader:`varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;float gl=exp(-r*16.);float core=exp(-r*95.);gl_FragColor=vec4(vC*gl*1.25+vec3(1.,.96,.88)*core*1.1,1.);}`});;
const pts=new THREE.Points(pGeo,pMat);pts.frustumCulled=false;scene.add(pts);

const _gt=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.12,'rgba(255,255,255,.9)');gr.addColorStop(.4,'rgba(255,255,255,.22)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
  x.globalCompositeOperation='lighter';{const h=x.createLinearGradient(0,0,128,0);h.addColorStop(0,'rgba(255,255,255,0)');h.addColorStop(.5,'rgba(255,255,255,.5)');h.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=h;x.fillRect(0,62,128,4);const v=x.createLinearGradient(0,0,0,128);v.addColorStop(0,'rgba(255,255,255,0)');v.addColorStop(.5,'rgba(255,255,255,.5)');v.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=v;x.fillRect(62,0,4,128)}return new THREE.CanvasTexture(c)})();
const FL=[];for(let i=0;i<28;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:_gt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.visible=false;s.renderOrder=6;scene.add(s);FL.push({s,t:0,d:0,sz:0,grow:1})}
let flH=0;function flashSprite(p,size,color,life=.18,grow=1.6){const f=FL[flH];flH=(flH+1)%FL.length;f.s.position.copy(p);f.s.material.color.set(color);f.t=f.d=life;f.sz=size;f.grow=grow;f.s.visible=true}
function updFlash(dt){for(const f of FL){if(!f.s.visible)continue;f.t-=dt;if(f.t<=0){f.s.visible=false;continue}const k=f.t/f.d;f.s.material.opacity=k*k;const size=f.sz*(1+(1-k)*f.grow);
 if(S.mode==='free'){const dist=camera.position.distanceTo(f.s.position);f.s.scale.setScalar(Math.min(size,dist*.19));f.s.material.opacity*=.68*Math.min(1,dist/10)}
 else f.s.scale.setScalar(size)}}
// smugi prędkości: cienkie linie lecące obok kamery
const SLN=170,slPos=new Float32Array(SLN*6),slCol=new Float32Array(SLN*6),slP=[];for(let i=0;i<SLN;i++)slP.push({p:new THREE.Vector3(),v:new THREE.Vector3(),l:0,len:0,c:new THREE.Color()});
const slGeo=new THREE.BufferGeometry();slGeo.setAttribute('position',new THREE.BufferAttribute(slPos,3));slGeo.setAttribute('color',new THREE.BufferAttribute(slCol,3));
const slLines=new THREE.LineSegments(slGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));slLines.frustumCulled=false;slLines.renderOrder=7;scene.add(slLines);let slH=0;
function spawnStreak(){const q=slP[slH];slH=(slH+1)%SLN;const a=Math.random()*6.283,r=22+Math.pow(Math.random(),.6)*150;
  q.p.copy(H.pos).addScaledVector(fwd,60+Math.random()*300).addScaledVector(right,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);
  q.v.copy(fwd).multiplyScalar(-(H.spd*1.5+260));q.l=.5+Math.random()*.25;q.len=.05+Math.random()*.05;q.c.set(Math.random()<.5?0x9fe8ff:0xffffff).multiplyScalar(.5+Math.random()*.5)}
function updStreaks(dt,rate){for(let n=0;n<rate;n++)spawnStreak();
  for(let i=0;i<SLN;i++){const q=slP[i];if(q.l<=0){slCol.fill(0,i*6,i*6+6);continue}q.l-=dt;q.p.addScaledVector(q.v,dt);const k=Math.min(1,q.l*4);
    slPos[i*6]=q.p.x;slPos[i*6+1]=q.p.y;slPos[i*6+2]=q.p.z;slPos[i*6+3]=q.p.x-q.v.x*q.len;slPos[i*6+4]=q.p.y-q.v.y*q.len;slPos[i*6+5]=q.p.z-q.v.z*q.len;
    slCol[i*6]=q.c.r*k;slCol[i*6+1]=q.c.g*k;slCol[i*6+2]=q.c.b*k;slCol[i*6+3]=0;slCol[i*6+4]=0;slCol[i*6+5]=0}
  slGeo.attributes.position.needsUpdate=true;slGeo.attributes.color.needsUpdate=true}
const _c=new THREE.Color();
function emit(x,y,z,vx,vy,vz,life,size,color,drag=.6,grav=null){if(!keepFx())return;const i=pHead;pHead=(pHead+1)%PN;if(grav){pGrav[i*3]=grav.x;pGrav[i*3+1]=grav.y;pGrav[i*3+2]=grav.z}else pGrav[i*3]=pGrav[i*3+1]=pGrav[i*3+2]=0;pPos[i*3]=x;pPos[i*3+1]=y;pPos[i*3+2]=z;pVel[i*3]=vx;pVel[i*3+1]=vy;pVel[i*3+2]=vz;pLife[i]=pMax[i]=life;pSize[i]=size;pBase[i]=size;pDrag[i]=drag;_c.set(color);pCol[i*3]=_c.r;pCol[i*3+1]=_c.g;pCol[i*3+2]=_c.b}
function burst(p,n,spd,life,size,color,drag=1.2){if(n>=6)flashSprite(p,size*(n>=10?9:5),color,n>=10?.28:.16,n>=10?2.2:1.2);if(n>=10){for(let i=0;i<Math.ceil(n/3);i++){const v=new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(1,2.2));emit(p.x,p.y,p.z,v.x,v.y,v.z,life*rnd(.3,.6),size*.45,0xffffff,2.2)}emit(p.x,p.y,p.z,0,0,0,.18,size*3.2,color,0)}for(let i=0;i<n;i++){const v=new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.3,1));emit(p.x,p.y,p.z,v.x,v.y,v.z,life*rnd(.6,1),size*rnd(.6,1.2),color,drag)}}
function updParticles(dt){pMat.uniforms.cap.value=S.mode==="free"?16:0;for(let i=0;i<PN;i++){if(pLife[i]<=0){pSize[i]=0;continue}pLife[i]-=dt;const k=Math.exp(-pDrag[i]*dt);pVel[i*3]=pVel[i*3]*k+pGrav[i*3]*dt;pVel[i*3+1]=pVel[i*3+1]*k+pGrav[i*3+1]*dt;pVel[i*3+2]=pVel[i*3+2]*k+pGrav[i*3+2]*dt;pPos[i*3]+=pVel[i*3]*dt;pPos[i*3+1]+=pVel[i*3+1]*dt;pPos[i*3+2]+=pVel[i*3+2]*dt;const f=Math.max(0,pLife[i]/pMax[i]);pSize[i]=pBase[i]*(.18+.82*Math.pow(f,.55));pCol[i*3]*=1-dt*.9*(1-f);pCol[i*3+1]*=1-dt*.9*(1-f);pCol[i*3+2]*=1-dt*.9*(1-f);if(pLife[i]<=0)pSize[i]=0}
  pGeo.attributes.position.needsUpdate=pGeo.attributes.color.needsUpdate=pGeo.attributes.size.needsUpdate=true}

/* ---------- stan gry ---------- */
const S={t:0,phase:'fly',hp:100,seals:0,sealsTotal:6,shake:0,bossHP:0,bossMax:0,slow:1,over:false,locked:false,kills:0};
const H={pos:new THREE.Vector3(0,120,1900),q:new THREE.Quaternion(),spd:110,boost:0,yawV:0,pitchV:0,bank:0,cd:0,inv:0,punch:0};
const fwd=new THREE.Vector3(),up=new THREE.Vector3(),right=new THREE.Vector3(),T1=new THREE.Vector3(),T2=new THREE.Vector3(),T3=new THREE.Vector3(),QQ=new THREE.Quaternion();
H.q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI); // patrzy w -Z (hero model patrzy +Z)
const keys={};let mdx=0,mdy=0;

/* ---------- bohater ---------- */
const heroRoot=new THREE.Group();scene.add(heroRoot);
const heroModel=new THREE.Group();heroRoot.add(heroModel);
let mixer=null,acts={},curAct=null,heroLoaded=false;
const ring=new THREE.Group();heroRoot.add(ring);
{const gm=new THREE.MeshStandardMaterial({color:0xffc928,emissive:0xff9a00,emissiveIntensity:.42,metalness:.9,roughness:.25});
  const t=new THREE.Mesh(new THREE.TorusGeometry(1.5,.14,12,48),gm);ring.add(t);const t2=new THREE.Mesh(new THREE.TorusGeometry(1.5,.17,6,48),new THREE.MeshBasicMaterial({color:0x000000,side:THREE.BackSide}));ring.add(t2);ring.rotation.x=Math.PI/2}
S.clip=null;function playClip(n,from,dur,ts,fade){const a=acts[n];if(!a)return false;a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.time=from||0;a.fadeIn(fade==null?.05:fade).play();if(curAct&&curAct!==a)curAct.fadeOut(fade==null?.05:fade);curAct=a;S.clip={n,t:0,d:dur,ts:ts||1};return true}
function playAct(n,fade=.25,once=false){const a=acts[n];if(!a||curAct===a)return;a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=once;a.fadeIn(fade).play();if(curAct)curAct.fadeOut(fade);curAct=a}
const CAPE={uTm:{value:0},uD:{value:0},uA:{value:.012}};
/* peleryna: odpina się od rąk/nóg (wagi kości tylko na tułów) + proceduralne falowanie na wietrze */
function capeFix(o){try{const g=o.geometry,pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!si||!sw||!o.skeleton)return;
  g.computeBoundingBox();const bb=g.boundingBox,h=bb.max.y-bb.min.y,zmin=bb.min.z;const B=o.skeleton.bones,ix=n=>B.findIndex(b=>b.name.replace('mixamorig:','').replace('mixamorig','')===n);
  const iS2=ix('Spine2'),iS1=ix('Spine1'),iS=ix('Spine'),iH=ix('Hips');if(iS2<0||iS1<0||iS<0||iH<0)return;
  const cap=new Float32Array(pos.count);let n=0;
  for(let i=0;i<pos.count;i++){const yn=(pos.getY(i)-bb.min.y)/h,z=pos.getZ(i);if(z<zmin*.69&&yn>.15&&yn<.9&&nor.getZ(i)<-.15&&Math.abs(pos.getX(i))<h*.2){
      let a,b,t;if(yn>.74){a=iS2;b=iS1;t=.35}else if(yn>.6){a=iS1;b=iS;t=.45}else{a=iS;b=iH;t=.6}
      si.setXYZW(i,a,b,0,0);sw.setXYZW(i,1-t,t,0,0);cap[i]=Math.min(1,Math.max(.05,(.9-yn)/.62));n++}}
  if(!n)return;si.needsUpdate=sw.needsUpdate=true;g.setAttribute('cape',new THREE.BufferAttribute(cap,1));
  const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){const base=m.onBeforeCompile;m.onBeforeCompile=sh=>{if(base)base(sh);Object.assign(sh.uniforms,CAPE);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float cape;uniform float uTm,uD,uA;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float cw=cape*cape;transformed.z-=cw*uD;transformed.x+=cw*sin(uTm*4.+position.y*7.+position.x*10.)*uA;transformed.z+=cw*sin(uTm*5.3+position.y*9.+position.x*6.)*uA*.8;transformed.y+=cw*sin(uTm*3.1+position.x*8.)*uA*.25;}')};m.customProgramCacheKey=()=>'cape1';m.needsUpdate=true}
  console.log('cape verts',n)}catch(e){console.warn('capeFix',e)}}
const gl=new GLTFLoader();gl.setMeshoptDecoder(MeshoptDecoder);

// Warstwa górnej połowy ciała: broń. Nie zmienia nóg ani zegara globalnego.
function mkUpper(mixer,cl){
  const names=['Draw','Anchor','Loose','Pulse','Beam','Create'],A={},D={};
  for(const n of names){const c=upperBody(cl[n]);D[n]=c.duration;const a=mixer.clipAction(c);a.setLoop(n==='Anchor'||n==='Beam'?THREE.LoopRepeat:THREE.LoopOnce,Infinity);a.clampWhenFinished=true;a.setEffectiveWeight(0);a.play();a.paused=true;A[n]=a}
  const w={};for(const n of names)w[n]=0;
  let lt=-1,pt=-1,ct=-1,wasAct=false,beamT=0,lastP=0,lastC=0;
  const BOOST=20; // miksowanie znormalizowane: duża waga = dominacja nad bazą
  function set(n,v){w[n]=v;A[n].setEffectiveWeight(v*BOOST)}
  function update(dt,st){
    const W=st.W,t=st.t;
    const bowAct=!!(st.free&&W.ch&&W.mode===1&&W.wpn===1);
    const lzAct=!!(st.free&&((W.ch&&W.mode===1&&W.wpn===2)||W.lz));
    if(wasAct&&!bowAct&&W.bowT>0)lt=0;
    wasAct=bowAct;
    if(st.pulseAt>lastP){lastP=st.pulseAt;pt=0}
    if(st.createAt>lastC){lastC=st.createAt;ct=0}
    if(lt>=0){lt+=dt;if(lt>=D.Loose){lt=-1}}
    if(pt>=0){pt+=dt;if(pt>=D.Pulse)pt=-1}
    if(ct>=0){ct+=dt;if(ct>=D.Create)ct=-1}
    const f=clamp(dt*14,0,1),f2=clamp(dt*8,0,1);
    const hold=W.hold||0;
    const anchorOn=bowAct&&hold>=2.82;
    // Draw: wprost z postępu naciągu
    const tgDraw=bowAct&&!anchorOn?1:0,tgAnc=anchorOn?1:0,tgLoose=lt>=0?1:0;
    set('Draw',w.Draw+(tgDraw-w.Draw)*(bowAct&&!anchorOn?f:clamp(dt*18,0,1)));
    set('Anchor',w.Anchor+(tgAnc-w.Anchor)*f);
    set('Loose',w.Loose+(tgLoose-w.Loose)*clamp(dt*(lt>=0?30:10),0,1));
    set('Pulse',w.Pulse+((pt>=0?1:0)-w.Pulse)*clamp(dt*(pt>=0?40:14),0,1));
    set('Beam',w.Beam+((lzAct?1:0)-w.Beam)*f2);
    set('Create',w.Create+((ct>=0?1:0)-w.Create)*clamp(dt*(ct>=0?40:12),0,1));
    if(bowAct||w.Draw>.02){A.Draw.paused=true;A.Draw.time=clamp(drawProgress(hold,W.bhK||0),0,1)*(D.Draw-.001)}
    A.Anchor.paused=!(w.Anchor>.01);
    if(lt>=0){A.Loose.paused=true;A.Loose.time=Math.min(lt,D.Loose-.001)}else if(w.Loose<.01){A.Loose.time=0;A.Loose.paused=true}
    if(pt>=0){A.Pulse.paused=true;A.Pulse.time=Math.min(pt,D.Pulse-.001)}else if(w.Pulse<.01){A.Pulse.time=0;A.Pulse.paused=true}
    if(ct>=0){A.Create.paused=true;A.Create.time=Math.min(ct,D.Create-.001)}else if(w.Create<.01){A.Create.time=0;A.Create.paused=true}
    A.Beam.paused=!(w.Beam>.01);
  }
  function reset(){lt=pt=ct=-1;for(const n of names){set(n,0)}}
  return {update,reset,get weights(){return {...w}},get active(){return Math.max(...names.map(n=>w[n]))}};
}
const _pv=new THREE.Vector3();const cloth=[],MS={ok:false,clips:null,flight:null,ground:null,wake:null,fw:0,gw:0,pp:new THREE.Vector3(),vT:0,gl:0};window.__MS=MS;
async function loadHero(){return new Promise((res,rej)=>gl.load('assets/meridian_hero.glb',g=>{const m=g.scene;m.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;if(o.material){o.material.envMapIntensity=.8;o.material.side=THREE.FrontSide}if(o.isSkinnedMesh){let p=null;try{p=window.__NOMS?null:adjustSkin(o)}catch(e){console.warn('adjustSkin',e)}if(p){cloth.push(p);window.__CAPE=p.chain;fabric(o.material)}else capeFix(o)}}});
  bracers(m);m.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))alive(o.material)});heroModel.add(m);mixer=new THREE.AnimationMixer(m);if(!window.__NOMS)try{groundClips(m,g.animations)}catch(e){console.warn('groundClips',e)}for(const c of g.animations)acts[c.name]=mixer.clipAction(c);heroLoaded=true;
  if(!window.__NOMS)readMotion(m).then(async cl=>{MS.clips=cl;const fl=await loadFlight(m);MS.cal=await loadGait(m,cl);MS.flight=flightLayer(mixer,fl,window.G);MS.ground=groundLayer(mixer,cl,MS.cal);MS.up=mkUpper(mixer,cl);loadMoves().then(c=>{MS.mt=c}).catch(e=>console.error('hero-transitions',e));MS.ok=true;console.log('motion pack ok')}).catch(e=>console.warn('motion pack',e));
  const bb=new THREE.Box3().setFromObject(m);H.h=bb.max.y-bb.min.y;res(g)},undefined,rej))}
const hscale=4.6; // metry modelu -> jednostki gry
heroRoot.scale.setScalar(hscale);

/* ---------- dźwięk (WebAudio, syntetyczny) ---------- */
const AU={ctx:null,m:null,on:true,eng:null,engG:null,pad:null};
function auInit(){if(AU.ctx)return;try{const c=AU.ctx=new (window.AudioContext||window.webkitAudioContext)();AU.m=c.createGain();AU.m.gain.value=AU.on?.55:0;AU.m.connect(AU.limit=limiter(c));
  AU.music=c.createGain();AU.fx=c.createGain();AU.music.connect(AU.m);AU.fx.connect(AU.m);buses(AU);AU.refresh?.();
  const len=c.sampleRate*2,nb=c.createBuffer(1,len,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.nb=nb;
  // silnik -> „pierścień słoneczny”: miękki, strojony akord z wolnym pulsem + eteryczny połysk (bez piły)
  {const rg=c.createGain();rg.gain.value=0;const rf=c.createBiquadFilter();rf.type='lowpass';rf.frequency.value=700;rf.Q.value=.7;rf.connect(rg).connect(AU.fx);AU.eng=[];
   for(const [fr,dt,gn,ty] of [[82.4,-4,.5,'sine'],[82.4,5,.45,'sine'],[123.5,3,.35,'sine'],[164.8,-3,.3,'triangle'],[247,6,.14,'sine']]){const o=c.createOscillator();o.type=ty;o.frequency.value=fr;o.detune.value=dt;const g=c.createGain();g.gain.value=gn;o.connect(g).connect(rf);o.start();AU.eng.push([o,fr])}
   const pl=c.createOscillator();pl.frequency.value=.32;const pg=c.createGain();pg.gain.value=.25;pl.connect(pg).connect(rg.gain);pl.start();
   AU.engF=rf;AU.engG=rg;
   const sg=c.createGain();sg.gain.value=0;sg.connect(AU.fx);AU.shG=sg;
   for(const fr of [880,1318.5,1760,2637]){const o=c.createOscillator();o.type='sine';o.frequency.value=fr;o.detune.value=rnd(-8,8);const g=c.createGain();g.gain.value=.25;const l=c.createOscillator();l.frequency.value=.12+Math.random()*.35;const lg=c.createGain();lg.gain.value=.22;l.connect(lg).connect(g.gain);o.connect(g).connect(sg);o.start();l.start()}}
  // szum pędu
  const n=c.createBufferSource();n.buffer=AU.nb;n.loop=true;const nf=c.createBiquadFilter();nf.type='bandpass';nf.frequency.value=700;nf.Q.value=.35;const ng=c.createGain();ng.gain.value=0;n.connect(nf).connect(ng).connect(AU.fx);n.start();AU.wind=ng;AU.windF=nf;
  // pad kosmiczny
  for(const [fr,gn] of [[110,.05],[164.8,.035],[220.5,.03],[329.6,.015]]){const p=c.createOscillator();p.type='sine';p.frequency.value=fr;const pg=c.createGain();pg.gain.value=gn;const l=c.createOscillator();l.frequency.value=.07+Math.random()*.1;const lg=c.createGain();lg.gain.value=gn*.6;l.connect(lg).connect(pg.gain);p.connect(pg).connect(AU.padG);p.start();l.start()}
 }catch(e){AU.ctx=null}}
function tone(f0,f1,dur,type='sine',vol=.2,delay=0){const c=AU.ctx;if(!c||!AU.on)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);if(AU.take&&!AU.take(o))return;o.connect(g).connect(AU.out||AU.fx);o.onended=()=>g.disconnect();o.start(t);o.stop(t+dur+.05)}
// własne losowanie dźwięku: limit głosów i odległość nie przesuwają strumienia losowego rozgrywki
let auSeed=1;const auRnd=()=>(auSeed=auSeed*16807%2147483647)/2147483647;
function nz(dur,vol=.3,f0=2000,f1=200,delay=0,type='lowpass'){const c=AU.ctx;if(!c||!AU.on)return;const t=c.currentTime+delay,n=c.createBufferSource();n.buffer=AU.nb;const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);if(AU.take&&!AU.take(n))return;n.connect(f).connect(g).connect(AU.out||AU.fx);n.onended=()=>{f.disconnect();g.disconnect()};n.start(t,auRnd());n.stop(t+dur+.05)}
const SFX={shot(){tone(900,260,.13,'square',.07);tone(1500,500,.08,'triangle',.05)},
 boom(sz=1){nz(.5+sz*.35,.5*Math.min(1,.4+sz*.4),1800,80);tone(110,35,.5+sz*.3,'sine',.4*Math.min(1,.5+sz*.3))},
 hit(){nz(.12,.25,3000,600);tone(300,120,.1,'square',.08)},
 seal(){SFX.boom(1.2);tone(660,1320,.4,'triangle',.12,.05);tone(990,1980,.5,'sine',.08,.12)},
 hurt(){tone(180,50,.35,'sawtooth',.25);nz(.3,.3,900,120)},
 roar(){nz(1.1,.35,500,90,0,'bandpass');tone(90,45,1.1,'sawtooth',.2);tone(130,60,.9,'sawtooth',.1,.1)},
 spit(){nz(.3,.18,2500,500,0,'bandpass');tone(500,200,.25,'sawtooth',.06)},
 dive(){nz(.9,.4,3500,300,0,'bandpass');tone(220,70,.9,'sawtooth',.12)},
 shatter(){nz(3,.7,2500,40);tone(70,22,3,'sine',.6);tone(140,30,2.2,'sawtooth',.15,.1);setTimeout(()=>nz(2,.3,1200,60),500)},
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.5,'triangle',.12,i*.14))},
 die(){tone(300,40,1.2,'sawtooth',.25);nz(1,.3,1500,60)},
 sword(i=0){const f=1500+i*260;nz(.22,.3,f*1.7,f*.3,0,'bandpass');nz(.12,.12,6000,2000,.03,'highpass');tone(f*1.9,f*1.15,.2,'sine',.045);tone(f*2.76,f*2.0,.14,'sine',.028,.02);tone(200,110,.12,'triangle',.07)},
 swordHit(){nz(.1,.32,6000,1800,0,'highpass');[1180,1870,2740,3620].forEach((fr,i)=>tone(fr,fr*.985,.36-i*.06,'sine',.075/(1+i*.5)));tone(240,80,.12,'square',.08)},
 bowDraw(){tone(260,880,1.3,'sine',.05);tone(390,1320,1.3,'triangle',.03,.05);nz(1.3,.05,500,2600,0,'bandpass')},
 bowShot(k=0){tone(150,95,.4,'triangle',.2);tone(620,300,.28,'sine',.09);nz(.3,.22,4000,400,0,'bandpass');tone(72,26,1+k,'sine',.32);tone(180,45,.7,'sawtooth',.05,.05)},
 bhGrow(){tone(38,140,1.8,'sine',.3);tone(76,280,1.8,'triangle',.07,.1);nz(1.8,.16,180,1600,.15,'lowpass')},
 splash(k=1){nz(.5+.25*k,.16+.09*k,2600,300,0,'bandpass');nz(.9,.06*k,900,160,.08);tone(170,60,.25,'sine',.05+.04*k);return true},
 swap(){tone(520,860,.07,'triangle',.06);tone(1040,1300,.05,'sine',.03,.03)},
 pew(){tone(1500,320,.12,'sawtooth',.05);tone(2600,900,.07,'sine',.035)},
 bolt(){nz(1.4,.3,400,5000,0,'bandpass');tone(220,880,1.2,'sawtooth',.09);tone(1760,1760,1.2,'sine',.04,.1);SFX.boom(1.1)},
 create(){[392,523,659,784,1047].forEach((f,i)=>tone(f,f*1.01,.5,'sine',.09,i*.07));nz(.5,.1,3000,800,.1,'bandpass')}};
AU.init=auInit;AU.nz=nz;AU.tone=tone;guard(AU,SFX);
function auUpdate(){if(!AU.ctx)return;const t=AU.ctx.currentTime,on=AU.on,wk=S.mode==='free'&&window.F?.air?Math.sqrt(F.air.here):1/* wiatr tylko w powietrzu: motion/flight-state.js */;const sp=clamp(H.spd/420,0,1.2),pit=1+sp*.55+H.boost*.25;
  for(const [o,fr] of AU.eng)o.frequency.setTargetAtTime(fr*pit,t,.25);
  AU.engF.frequency.setTargetAtTime(420+Math.min(H.spd,1650)*2.2+H.boost*700,t,.2);AU.engG.gain.setTargetAtTime(on?.02+sp*.022+H.boost*.02:0,t,.3);
  AU.shG.gain.setTargetAtTime(on?.004+sp*.007+H.boost*.014:0,t,.35);
  AU.wind.gain.setTargetAtTime(on?(clamp((H.spd-120)/2400,0,.035)+H.boost*.008)*wk:0,t,.3);AU.windF.frequency.setTargetAtTime(380+Math.min(H.spd,1650)*3.2,t,.3);}
try{S.invY=localStorage.invY==='1'}catch(_){}
addEventListener('keydown',e=>{if(e.code==='Digit0'&&!e.repeat&&!window.F?.talk&&!/INPUT|TEXTAREA/.test(e.target?.tagName||''))msg('Kamera · '+camView.next(),controls.label('Digit0')+' · następne ustawienie')});
addEventListener('keydown',e=>{if(e.code==='KeyI'){S.invY=!S.invY;try{localStorage.invY=S.invY?1:0}catch(_){}if(!e.repeat)msg('Oś Y '+(S.invY?'odwrócona':'zwykła'),controls.label('KeyI')+' · zmień z powrotem')}});
try{AU.on=localStorage.merMuted!=='1'}catch{}
const badge=document.createElement('div');
badge.style.cssText='position:fixed;right:18px;bottom:55px;z-index:3000;color:#ffe29d;background:#080e21cc;padding:7px 14px;letter-spacing:2px;pointer-events:none;font:bold 12px system-ui';
badge.textContent='F8   /   WYCISZONO';document.body.append(badge);badge.hidden=AU.on;
AU.toggle=()=>{
 AU.on=!AU.on;badge.hidden=AU.on;
 if(AU.m)AU.m.gain.value=AU.on?.55:0;
 AU.refresh?.();
 if(AU.on&&AU.ctx?.state==='suspended')AU.ctx.resume().catch(()=>{});
 try{localStorage.merMuted=AU.on?'0':'1'}catch{}
};
addEventListener('keydown',e=>{if(e.code==='F8'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)AU.toggle()}},true);
/* ---------- pociski ---------- */
const shotGlow=new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,250,200,1)');gr.addColorStop(.3,'rgba(255,190,60,.55)');gr.addColorStop(1,'rgba(255,120,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
const shots=[];const shotGeo=new THREE.SphereGeometry(1.6,10,8),shotCore=new THREE.MeshBasicMaterial({color:0xffffff}),shotMid=new THREE.MeshBasicMaterial({color:0xffb030,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending});
function fire(dir0){SFX.pew();const offs=S.multi>0?[0,-.11,.11]:[0];const base=dir0||fwd;
  for(const o of offs){const m=new THREE.Group();{const core=new THREE.Mesh(shotGeo,shotCore);core.scale.set(.55,.55,5.2);const mid=new THREE.Mesh(shotGeo,shotMid);mid.scale.set(1.5,1.5,6.5);const gs=new THREE.Sprite(shotGlow);gs.scale.setScalar(dir0?5:26);m.add(mid,core,gs)}const dir=new THREE.Vector3().copy(base).applyAxisAngle(up,o);
    m.position.copy(S.muzzle||H.pos).addScaledVector(dir,dir0?5:14).addScaledVector(up,dir0?0:-3);m.lookAt(m.position.clone().add(dir));scene.add(m);
    shots.push({m,v:dir.clone().multiplyScalar(dir0&&window.F?.aim?F.aim.boltSpeed():(dir0?1400:560)+H.spd*.8),life:3.2,r:7,tgt:o||S.mode==='free'?null:lock.p})}
  if(dir0){burst(T2.copy(S.muzzle||H.pos).addScaledVector(dir0,4),4,23,.09,.38,0xffd686);return}
  const mp=T2.copy(H.pos).addScaledVector(fwd,15).addScaledVector(up,-3);
  burst(mp,8,70,.28,3.2,0xffe9a0,2.2);for(let i=0;i<6;i++)emit(mp.x,mp.y,mp.z,fwd.x*220+rnd(-40,40),fwd.y*220+rnd(-40,40),fwd.z*220+rnd(-40,40),.18,2.4,0xfff4c8,4);
  S.shake=Math.max(S.shake,.08);H.punch=.42}

/* ---------- Pieczęcie ---------- */
const seals=[];
{const pts=[];const golden=Math.PI*(3-Math.sqrt(5));let tries=0;
  const dirs=[new THREE.Vector3(.3,.9,.3),new THREE.Vector3(.9,.2,.4),new THREE.Vector3(-.8,.4,.6),new THREE.Vector3(.1,.1,1),new THREE.Vector3(-.5,-.2,.9),new THREE.Vector3(.7,.5,.5)];
  for(const d of dirs){d.normalize();const g=new THREE.Group();g.position.copy(d).multiplyScalar(R0*1.02);g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(7,12,34,6),new THREE.MeshToonMaterial({color:0x2a1a14,gradientMap:toonGrad}));base.position.y=17;g.add(base);
    const bi=new THREE.Mesh(new THREE.CylinderGeometry(7.6,12.8,35,6),inkMat);bi.position.y=17;g.add(bi);
    const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(11,1),new THREE.MeshBasicMaterial({color:0xff3a3a}));orb.position.y=46;g.add(orb);
    const oi=new THREE.Mesh(new THREE.IcosahedronGeometry(12.4,1),inkMat);oi.position.y=46;g.add(oi);
    const rg=new THREE.Mesh(new THREE.TorusGeometry(20,1.4,6,24),new THREE.MeshBasicMaterial({color:0xffc928}));rg.position.y=46;rg.rotation.x=Math.PI/2;g.add(rg);
    scene.add(g);seals.push({g,orb,rg,hp:3,alive:true,wpos:new THREE.Vector3().copy(g.position).addScaledVector(d,46)})}}
S.sealsTotal=seals.length;const SEAL_DIRS0=[[.3,.9,.3],[.9,.2,.4],[-.8,.4,.6],[.1,.1,1],[-.5,-.2,.9],[.7,.5,.5]];
function setupSeals(lv){const dd=lv.dirs||SEAL_DIRS0;S.seals=0;S.sealsTotal=dd.length;seals.forEach((q,i)=>{if(i>=dd.length){q.alive=false;q.g.visible=false;return}const d=new THREE.Vector3(...dd[i]).normalize();q.g.position.copy(d).multiplyScalar(R0*1.02);q.g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);q.wpos.copy(q.g.position).addScaledVector(d,46);q.hp=lv.hp;q.alive=true;q.g.visible=true;q.orb.material.color.setHex(lv.orb);q.rg.material.color.setHex(lv.ring)})}

/* ---------- asteroidy ---------- */
const AN=170;const astGeo=new THREE.IcosahedronGeometry(1,1);{const p=astGeo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+N1(v.x*2.2,v.y*2.2,v.z*2.2)*.35;p.setXYZ(i,v.x*k,v.y*k,v.z*k)}astGeo.computeVertexNormals()}
const asts=new THREE.InstancedMesh(astGeo,new THREE.MeshToonMaterial({color:0x8a7a9a,gradientMap:toonGrad}),AN);
const astInk=new THREE.InstancedMesh(astGeo,inkMat,AN);scene.add(asts,astInk);
const A=[];{const M=new THREE.Matrix4();for(let i=0;i<AN;i++){const a=rnd(0,Math.PI*2),rr=rnd(900,1600),y=rnd(-160,160),s=rnd(10,52);
  const p=new THREE.Vector3(Math.cos(a)*rr,y,Math.sin(a)*rr);
  // wolna ścieżka lotu: zostaw korytarz wokół osi startowej (+Z) wąski, ale nie pusty
  A.push({p,s,rot:new THREE.Euler(rnd(0,6),rnd(0,6),rnd(0,6)),spin:new THREE.Vector3(rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4)),alive:true,orb:rnd(.01,.03)*(Math.random()<.5?1:-1),a,rr})}
  const c=new THREE.Color();for(let i=0;i<AN;i++){c.setHSL(rnd(.7,.95),.25,rnd(.3,.55));asts.setColorAt(i,c)}}
const _m=new THREE.Matrix4(),_s=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler();
function updAsts(dt){for(let i=0;i<AN;i++){const o=A[i];if(!o.alive){_m.makeScale(0,0,0);asts.setMatrixAt(i,_m);astInk.setMatrixAt(i,_m);continue}
  if(!o.grip){o.a+=o.orb*dt;o.p.set(Math.cos(o.a)*o.rr,o.p.y,Math.sin(o.a)*o.rr)}/* grip: tor liczy motion/gravity-grip.js */o.rot.x+=o.spin.x*dt;o.rot.y+=o.spin.y*dt;o.rot.z+=o.spin.z*dt;_q.setFromEuler(o.rot);_s.setScalar(o.s);_m.compose(o.p,_q,_s);asts.setMatrixAt(i,_m);_s.setScalar(o.s*1.1);_m.compose(o.p,_q,_s);astInk.setMatrixAt(i,_m)}
  asts.instanceMatrix.needsUpdate=astInk.instanceMatrix.needsUpdate=true}

/* ---------- Apep ---------- */
const APN=56;const apep={active:false,pos:[],alive:[],hpHead:0,state:'sleep',t:0,rise:0,head:null,vel:new THREE.Vector3(),tele:0,spit:2,ang:0,axis:new THREE.Vector3(.35,1,.25).normalize(),u:new THREE.Vector3(),v:new THREE.Vector3(),radius:[],spacing:26};
apep.u.crossVectors(apep.axis,new THREE.Vector3(0,0,1)).normalize();apep.v.crossVectors(apep.axis,apep.u).normalize();
const ember=new THREE.Color(0xff6420),segGeo=plates();
const segMesh=new THREE.InstancedMesh(segGeo,new THREE.MeshToonMaterial({color:0xffffff,vertexColors:true,gradientMap:toonGrad}),APN);
const segInk=new THREE.InstancedMesh(segGeo,inkMat,APN);scene.add(segMesh,segInk);segMesh.frustumCulled=segInk.frustumCulled=false;
const headG=new THREE.Group();scene.add(headG);headG.visible=false;
const apepForma=apepBody(scene,gl,APN,new THREE.Color(0xff5a18));apep.forma=apepForma; // ciało z Blendera; bez pliku zostają dawne bryły (segMesh)
apep.eyes=[];apep.mats=[];
gl.load('assets/living/apep_head.glb',g=>{apep.actor=perform(g);const m=g.scene;m.scale.setScalar(62);m.rotation.y=0;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=.9;o.material.emissive=new THREE.Color(0xff2a00);o.material.emissiveIntensity=0;apep.mats.push(o.material)}});headG.add(m);apep.model=m},undefined,e=>console.error('apep head',e));
function apepGlow(v){for(const m of apep.mats)m.emissiveIntensity=v}
const _cc=new THREE.Color();
for(let i=0;i<APN;i++){const t=i/APN;apep.radius.push(i===0?42:lerp(26,7,Math.pow(t,1.3)));_cc.set(i%3===0?0xe0a020:0x16121f);segMesh.setColorAt(i,_cc);apep.alive.push(true);apep.pos.push(new THREE.Vector3())}
apep.hpHead=12;S.bossMax=12;apep.cialo=glowa();
function apepOrbitPoint(ang,out){const r=R0+95;return out.copy(apep.u).multiplyScalar(Math.cos(ang)*r).addScaledVector(apep.v,Math.sin(ang)*r).addScaledVector(apep.axis,Math.sin(ang*3+S.t)*26)}
function apepWake(){apep.active=true;apep.state='rise';apep.t=0;apep.ang=0;apepOrbitPoint(apep.ang,apep.pos[0]);apep.pos[0].multiplyScalar(.78);for(let i=1;i<APN;i++)apep.pos[i].copy(apep.pos[0]).addScaledVector(T1.copy(apep.pos[0]).normalize(),-i*3);headG.visible=true;S.phase='boss';
  msg('Apep się budzi','Pożeracz Światła owinięty wokół planety');boss(true,'APEP · Pożeracz Światła')}
function apepKillSeg(i,fx=true){if(!apep.alive[i])return;apep.alive[i]=false;if(fx){SFX.hit();burst(apep.pos[i],26,140,.9,6,i%2?0xff7a2e:0xffc928,1.5)}S.kills++}
function updApep(dt){if(!apep.active)return;const P=apep.pos,hd=P[0];apep.t+=dt;
  if(apep.state==='rise'){apep.ang+=dt*.4;apepOrbitPoint(apep.ang,T1);hd.lerp(T1,clamp(dt*1.4,0,1));if(apep.t>3)apep.state='orbit'}
  else if(apep.state==='orbit'||apep.state==='tele'||apep.state==='dive'||apep.state==='back'){
    const sp=apep.state==='dive'?330:apep.state==='tele'?40:150;
    if(apep.state==='orbit'){apep.ang+=dt*.42;apepOrbitPoint(apep.ang,T1);T2.copy(T1).sub(hd);const d=T2.length();apep.vel.lerp(T2.normalize().multiplyScalar(Math.min(sp,d*2.5)),clamp(dt*3,0,1));
      apep.tele-=dt;if(apep.tele<=0&&apep.t>5){apep.state='tele';apep.tele=1.1;SFX.roar()}
      apep.spit-=dt;if(apep.spit<=0){apep.spit=2.6;apepSpit()}}
    else if(apep.state==='tele'){apep.tele-=dt;apep.vel.multiplyScalar(Math.exp(-3*dt));apepGlow(.12+.92*Math.pow(1-apep.tele/1.1,2));if(apep.tele<=0){SFX.dive();apep.state='dive';apep.tele=1.5;apep.dir=T1.copy(H.pos).sub(hd).normalize().clone()}}
    else if(apep.state==='dive'){apep.tele-=dt;T2.copy(H.pos).sub(hd).normalize();apep.dir.lerp(T2,dt*.9).normalize();apep.vel.copy(apep.dir).multiplyScalar(sp);apepGlow(0);
      if(hd.length()<R0+30){apep.vel.addScaledVector(hd.clone().normalize(),400*dt)}if(apep.tele<=0){apep.state='back';apep.tele=2}}
    else if(apep.state==='back'){apep.tele-=dt;apepOrbitPoint(apep.ang,T1);T2.copy(T1).sub(hd).normalize();apep.vel.lerp(T2.multiplyScalar(220),clamp(dt*2,0,1));if(apep.tele<=0||hd.distanceTo(T1)<60){apep.state='orbit';apep.tele=rnd(4,6)}}
    hd.addScaledVector(apep.vel,dt);
    // nie wchodź w planetę (poza fazą rise)
    const L=hd.length();if(L<R0+25)hd.multiplyScalar((R0+25)/L)}
  apep.actor?.boss(dt,apep.state,apep.tele,1.1,apep.fired);apep.fired=false;
  // łańcuch ciała
  for(let i=1;i<APN;i++){T1.copy(P[i]).sub(P[i-1]);const d=T1.length()||1;P[i].copy(P[i-1]).addScaledVector(T1,apep.spacing*(apep.radius[i]/30+.55)/d)}
  // głowa orientacja
  if(apep.vel.lengthSq()>1)T2.copy(hd).add(apep.vel);else T2.copy(hd).addScaledVector(T3.copy(P[0]).sub(P[2]),1);headG.position.copy(hd);headG.lookAt(T2);apep.cialo.krok(dt,headG,apep.model);if(apep.state==='dead')apepFall(dt);
  // instancje
  if(apepForma.ready){segMesh.visible=segInk.visible=false;apepForma.update(P,apep.radius,apep.alive,i=>apep.state==='tele'?Math.exp(-Math.pow((i-apep.tele/1.1*APN)/6,2)):0,headG)}else{
  for(let i=0;i<APN;i++){if(i===0||!apep.alive[i]){_m.makeScale(0,0,0);segMesh.setMatrixAt(i,_m);segInk.setMatrixAt(i,_m);continue}
    const heat=apep.state==='tele'?Math.exp(-Math.pow((i-apep.tele/1.1*APN)/6,2)):0;
    _cc.set(i%3===0?0xe0a020:0x2a1934).lerp(ember,heat);segMesh.setColorAt(i,_cc);
    T1.copy(P[i-1]).sub(P[i]);if(T1.lengthSq()<1e-6)T1.set(0,0,1);T3.set(0,0,0);T2.set(0,1,0);tmpM.lookAt(T1,T3,T2);_q.setFromRotationMatrix(tmpM);
    _s.set(apep.radius[i],apep.radius[i],apep.radius[i]*1.28);_m.compose(P[i],_q,_s);segMesh.setMatrixAt(i,_m);_s.multiplyScalar(1.1);_m.compose(P[i],_q,_s);segInk.setMatrixAt(i,_m)}
  segMesh.instanceMatrix.needsUpdate=segInk.instanceMatrix.needsUpdate=true;if(segMesh.instanceColor)segMesh.instanceColor.needsUpdate=true}
  // kontakt ze mną
  if(apep.state==='dive'&&H.inv<=0&&hd.distanceTo(H.pos)<70){hurt(18);const k=T1.copy(H.pos).sub(hd).normalize();H.pos.addScaledVector(k,60);H.spd=60;apep.state='back';apep.tele=2.5;burst(H.pos,40,200,.7,6,0xff5a2e)}}
const spits=[];const spitGeo=new THREE.IcosahedronGeometry(7,1),spitMat=new THREE.MeshBasicMaterial({color:0xff3a3a});
function apepSpit(){apep.fired=true;SFX.spit();const m=new THREE.Mesh(spitGeo,spitMat);m.position.copy(apep.pos[0]);scene.add(m);spits.push({m,v:T1.copy(H.pos).sub(apep.pos[0]).normalize().multiplyScalar(150).clone(),life:7})}
// info (opcjonalne): {kind:'bite'|'body'|'tail'|'projectile'|'gravity'|'aoe'|'rock',dir,point,blockable,reflectable,id,reflect}; dir = kierunek lotu ciosu
function hurt(n,src,info){if(S.over)return;const F=window.F;if(info?.blockable!==false&&F?.style?.onHurt(n))return;const sh=F?.aureola?.onHurt(n,src,info);if(sh===true)return;if(typeof sh==='number')n=sh;if(H.inv>0)return;F?.stage?.onHurt();SFX.hurt();S.hp-=n*S.dmgMul;window.F?.combat?.onHurt(n*S.dmgMul,src);H.inv=.8;S.shake=Math.max(S.shake,.5);flash(.6,HURT);if(S.hp<=0){S.hp=0;die()}}
S.dmgMul=1;
function die(){SFX.die();S.over=true;msg('Padłeś','Pierścień Zenitu cię wskrzesza…');setTimeout(()=>{S.hp=100;S.over=false;if(S.mode==='free')F.respawn();else{H.pos.set(0,120,1900);H.q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI)}H.spd=110;H.inv=3;msg(null)},2600)}

/* ---------- rozpad planety ---------- */
const shards={mesh:null,list:[],t:0,on:false},core={m:null,light:null,on:false,t:0};
function shatterPlanet(){SFX.shatter();
  planet.visible=false;S.phase='after';
  const n=150,g=new THREE.IcosahedronGeometry(1,0);const mat=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:toonGrad});
  const mesh=new THREE.InstancedMesh(g,mat,n),ink=new THREE.InstancedMesh(g,inkMat,n);scene.add(mesh,ink);shards.mesh=mesh;shards.ink=ink;shards.list=[];
  const c=new THREE.Color();for(let i=0;i<n;i++){const d=new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();const col=curPal[Math.floor(rnd(0,5))];c.set(col);mesh.setColorAt(i,c);
    shards.list.push({p:d.clone().multiplyScalar(R0*rnd(.55,1)),v:d.clone().multiplyScalar(rnd(90,330)),s:rnd(22,70),r:new THREE.Euler(rnd(0,6),rnd(0,6),rnd(0,6)),w:new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1))})}
  shards.on=true;shards.t=0;
  // rdzeń
  core.m=new THREE.Mesh(new THREE.IcosahedronGeometry(70,2),new THREE.MeshBasicMaterial({color:0xfff0a0}));scene.add(core.m);core.light=new THREE.PointLight(0xffb040,6,3000);scene.add(core.light);core.on=true;core.t=0;
  // fala uderzeniowa
  shock.mesh=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshBasicMaterial({color:0xffc060,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(shock.mesh);shock.on=true;shock.t=0;shock.r=R0;
  burst(new THREE.Vector3(),700,520,2.8,16,0xffc060,.5);burst(new THREE.Vector3(),400,320,3.6,22,0xff5a1a,.4);
  flash(1,'#fff3c0');S.shake=2;
  for(const s of seals){s.g.visible=false}headG.visible=false;segMesh.visible=segInk.visible=false;apepForma.hide();if(fen.dt<0)fen.forma.hide();boss(false);
  setTimeout(()=>msg('Planeta '+(LVI+1)+' zniszczona',LV[LVI].name+' · Pierwotny pokonany'),900);
  setTimeout(nextLevel,8500)}
const shock={mesh:null,on:false,t:0,r:0};
function updShatter(dt){if(shards.on){shards.t+=dt;const k=clamp(1-(shards.t-6)/3,0,1);for(let i=0;i<shards.list.length;i++){const o=shards.list[i];o.p.addScaledVector(o.v,dt);o.v.multiplyScalar(Math.exp(-.12*dt));o.r.x+=o.w.x*dt;o.r.y+=o.w.y*dt;o.r.z+=o.w.z*dt;_q.setFromEuler(o.r);_s.setScalar(o.s*k);_m.compose(o.p,_q,_s);shards.mesh.setMatrixAt(i,_m);_s.setScalar(o.s*k*1.12);_m.compose(o.p,_q,_s);shards.ink.setMatrixAt(i,_m)}shards.mesh.instanceMatrix.needsUpdate=shards.ink.instanceMatrix.needsUpdate=true;if(shards.mesh.instanceColor)shards.mesh.instanceColor.needsUpdate=true}
  if(core.on){core.t+=dt;const s=1+Math.sin(core.t*3)*.08;core.m.scale.setScalar(s);core.m.rotation.y+=dt*.5;core.light.intensity=5+Math.sin(core.t*3)*1.5;if(core.t%.25<dt)emit(rnd(-60,60),rnd(-60,60),rnd(-60,60),rnd(-30,30),rnd(-30,30),rnd(-30,30),1.6,9,0xffc060,.5)}
  if(shock.on){shock.t+=dt;shock.r+=dt*700;shock.mesh.scale.setScalar(shock.r);shock.mesh.material.opacity=clamp(.55-shock.t*.18,0,.55);const d=H.pos.length();if(Math.abs(d-shock.r)<120&&shock.t<3){T1.copy(H.pos).normalize();H.pos.addScaledVector(T1,900*dt)}if(shock.t>3.2){shock.on=false;shock.mesh.visible=false}}}

/* ---------- UI helpers ---------- */
let msgT=0;function msg(a,b){const e=$('msg');if(!a){e.classList.remove('on');return}e.innerHTML=a+(b?'<small>'+b+'</small>':'');e.classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>e.classList.remove('on'),4200)}
function boss(on,name){$('boss').style.display=on?'block':'none';if(name)$('bn').textContent=name}
function flash(a,col='#fff'){a*=window.F?.vol?.f??1;const f=$('flash');f.style.background=col;f.style.transition='none';f.style.opacity=a;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity '+(.35+a*.9)+'s';f.style.opacity=0}))}
function objective(){const o=$('oa'),b=$('ob');if(S.phase==='fly'){o.textContent='CEL';b.textContent='Zerwij Pieczęcie '+S.seals+'/'+S.sealsTotal}
  else if(S.phase==='boss'){o.textContent='CEL';b.textContent=LV[LVI].boss==='fenrir'?(S.seals<S.sealsTotal?'Zerwij łańcuchy '+S.seals+'/'+S.sealsTotal:'Pokonaj Fenrira'):'Pokonaj Apepa'}else if(S.phase==='after'){o.textContent='';b.textContent=''}}

/* ---------- post: komiksowy raster + bloom ---------- */
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.65,.6,.82);composer.addPass(bloom);
// pojedynczy piksel jaśniejszy od całego otoczenia (iskra na wodzie, mokrym liściu) dawał kwadratową poświatę: jasność wchodząca do poświaty jest ograniczona sąsiedztwem
{const m=bloom.materialHighPassFilter,a='vec4 texel = texture2D( tDiffuse, vUv );';if(!m.fragmentShader.includes(a))console.error('bloom: inny shader progu');
 m.fragmentShader=m.fragmentShader.replace(a,a+`vec2 px=2.5/vec2(textureSize(tDiffuse,0));vec3 ob=max(max(texture2D(tDiffuse,vUv+px*vec2(1.,.4)).rgb,texture2D(tDiffuse,vUv+px*vec2(-1.,-.4)).rgb),max(texture2D(tDiffuse,vUv+px*vec2(-.4,1.)).rgb,texture2D(tDiffuse,vUv+px*vec2(.4,-1.)).rgb));
 float szczyt=max(texel.r,max(texel.g,texel.b)),sasiad=max(ob.r,max(ob.g,ob.b));texel.rgb*=min(1.,(1.1+1.6*sasiad)/max(szczyt,1e-3));`);m.needsUpdate=true}
composer.addPass(new OutputPass());
const comic=new ShaderPass({uniforms:{tDiffuse:{value:null},uTime:{value:0},uRes:{value:new THREE.Vector2(innerWidth,innerHeight)},uSpeed:{value:0},uStr:{value:0},uPx:{value:1},uInk:{value:1},uVig:{value:1},uBH:{value:new THREE.Vector4(0,0,0,0)},uSH:{value:new THREE.Vector4(0,0,0,0)},uHero:{value:new THREE.Vector3(0,0,0)},...lookUniforms()},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uTime,uSpeed,uStr,uPx,uInk,uVig;uniform vec4 uBH,uSH;uniform vec3 uHero;varying vec2 vUv;
  ${LOOK_HEAD}  void main(){vec2 uv=vUv;vec2 c=uv-.5;uv-=c*uSpeed*.03*dot(c,c)*4.;
   float d0=0.,rsB=uBH.z;vec2 aspB=vec2(uRes.x/uRes.y,1.);
   if(uBH.w>0.){vec2 p=(uv-uBH.xy)*aspB;d0=length(p);float f=rsB/max(d0,1e-4);float tw=uBH.w;
     float ang=tw*.9*f*f*exp(-d0/(rsB*5.));float cs=cos(ang),sn=sin(ang);p=mat2(cs,-sn,sn,cs)*p;
     p*=1.+tw*2.4*f*f;float wH=1.;if(uHero.z>0.)wH=smoothstep(uHero.z*.7,uHero.z*2.6,length((vUv-uHero.xy)*aspB));uv=mix(uv,uBH.xy+p/aspB,wH);}
   if(uSH.w>.001){vec2 q=(uv-uSH.xy)*aspB;float e=length(q),x=(e-uSH.z)/(uSH.z*.32+.002);uv-=q/max(e,1e-4)/aspB*uSH.w*uSH.z*.17*exp(-x*x)*sign(x+.35);} // drgnięcie powietrza przy uderzeniu (motion/vfx/shock.js)
   vec3 col;
   if(uStr>.002){float rr=length(c);float e=smoothstep(.22,.8,rr);vec2 dir=-c*e*uStr*.07;col=vec3(0.);
     for(int i=0;i<6;i++){vec2 o=dir*float(i)/5.;vec2 q=uv+o;col.r+=texture2D(tDiffuse,q*1.0+dir*.12*float(i)/5.).r;col.g+=texture2D(tDiffuse,q).g;col.b+=texture2D(tDiffuse,q-dir*.12*float(i)/5.).b;}
     col/=6.;
     float an=atan(c.y,c.x)*70.;float h=fract(sin(floor(an)*43.758)*4375.5);float ln=smoothstep(.86,1.,h);float sl=smoothstep(.0,.7,fract(rr*2.6-uTime*2.4*(.6+h)+h*7.))*smoothstep(1.,.5,fract(rr*2.6-uTime*2.4*(.6+h)+h*7.));
     col+=vec3(.75,.88,1.)*ln*sl*e*uStr*.32;}
   else ${LOOK_TAPS}
   if(uBH.w>0.){float wH2=1.;if(uHero.z>0.)wH2=smoothstep(uHero.z*.7,uHero.z*2.6,length((vUv-uHero.xy)*aspB));float ring=wH2*smoothstep(rsB*1.5,rsB*1.04,d0)*smoothstep(rsB*.985,rsB*1.03,d0);col+=vec3(1.,.62,.22)*ring*2.6*uBH.w;col=mix(col,vec3(0.),wH2*smoothstep(rsB*1.0,rsB*.97,d0));}
   ${LOOK_COLOR} // barwa świata (motion/grade.js), przed rastrem i winietą
   float l=dot(col,vec3(.299,.587,.114));
   // raster (halftone) w cieniach
   vec2 g=gl_FragCoord.xy/(5.5*uPx);mat2 R=mat2(.7071,-.7071,.7071,.7071);g=R*g;vec2 f=fract(g)-.5;float d=length(f);
   float dots=smoothstep(.5,.3,d)*smoothstep(.45,.0,l-.0)*.38*uInk;
   col*=1.-dots;
   // lekka posteryzacja
   col=mix(col,floor(col*7.+.5)/7.,.25*uInk);
   // winieta
   col*=1.-dot(c,c)*.55*uVig;
   gl_FragColor=vec4(col,1.);}`});
composer.addPass(comic);
bindGfx({renderer,composer,bloom,comic,neb:nebMat}); // presety grafiki (motion/gfx.js)


/* poza miecza: segmenty ramienia celują w zadane kierunki (układ modelu), klinga dokładnie wg celu */
const PB={};let pbInit=false;const _pza=new THREE.Quaternion(),_pzb=new THREE.Quaternion(),_pzc=new THREE.Quaternion(),_pzd1=new THREE.Vector3(),_pzd2=new THREE.Vector3(),_pzd3=new THREE.Vector3(),_pze=new THREE.Vector3();
function rotModelQ(b,q){heroModel.getWorldQuaternion(_pza);const HQ=_pza.clone();const PQ=b.parent.getWorldQuaternion(_pzb).clone();
  const Wd=HQ.clone().multiply(q).multiply(HQ.clone().invert());b.quaternion.copy(PQ.clone().invert().multiply(Wd).multiply(PQ).multiply(b.quaternion));b.updateMatrixWorld(true)}
function rotModel(b,ax,deg){if(!b||Math.abs(deg)<.01)return;rotModelQ(b,_pzc.setFromAxisAngle(_pzd3.set(ax[0],ax[1],ax[2]),deg*Math.PI/180))}
function aimBone(b,ch,dir){if(!b||!ch)return;heroModel.getWorldQuaternion(_pza);const iHQ=_pza.clone().invert();b.getWorldPosition(_pzd1);ch.getWorldPosition(_pzd2);_pzd2.sub(_pzd1).applyQuaternion(iHQ).normalize();
  _pze.set(dir[0],dir[1],dir[2]).normalize();rotModelQ(b,_pzc.setFromUnitVectors(_pzd2,_pze))}

/* poza lotu: pochylony „surfer” — tułów w przód, ugięte nogi w rozkroku, ręce rozłożone nisko */
S.surf=0;window.__SP=window.__SP||{sp:[16,12,8],hd:-26,ul:[-24,-46],kn:[40,62],ar:[[0,0,-1],[0,0,1]],aa:[68,-58],fa:[-6,-6]};
function surfPose(dt){if(!heroLoaded)return;if(!pbInit){pbInit=true;heroModel.traverse(o=>{if(o.isBone)PB[o.name.replace('mixamorig','')]=o})}const gnd=S.mode==='free'&&window.F&&(F.landed||F.dock||F.swim);
  const fly=!gnd&&!S.clip&&H.punch<=0&&!(window.F&&F.pose&&F.pose.cw>.05)&&!(S.aimK>.3);S.surf=lerp(S.surf,fly?1:0,clamp(dt*5,0,1));const k=S.surf*(.7+.3*Math.min(1,H.boost+H.spd/400));if(k<.01)return;
  const P=window.__SP,bt=S.t,sw=Math.sin(bt*1.1),sw2=Math.sin(bt*.7+1),dyn=Math.min(1,H.spd/300),bo=H.boost||0;heroModel.updateMatrixWorld(true);rotModel(PB.Hips,[1,0,0],-8*k);rotModel(PB.Hips,[0,1,0],-38*k+sw*3*k);rotModel(PB.Hips,[0,0,1],(sw2*2.5)*k);
  rotModel(PB.Spine,[1,0,0],(P.sp[0]+dyn*6+bo*8)*k);rotModel(PB.Spine1,[1,0,0],(P.sp[1]+dyn*4+bo*6)*k);rotModel(PB.Spine2,[1,0,0],(P.sp[2]+bo*4)*k);rotModel(PB.Spine1,[0,1,0],14*k);rotModel(PB.Spine2,[0,1,0],10*k);rotModel(PB.Head,[1,0,0],P.hd*k);
  rotModel(PB.LeftUpLeg,[1,0,0],P.ul[0]*k);rotModel(PB.RightUpLeg,[1,0,0],P.ul[1]*k);rotModel(PB.LeftLeg,[1,0,0],P.kn[0]*k);rotModel(PB.RightLeg,[1,0,0],P.kn[1]*k);
  rotModel(PB.LeftArm,P.ar[0],P.aa[0]*k);rotModel(PB.RightArm,P.ar[1],P.aa[1]*k);rotModel(PB.LeftForeArm,[1,0,0],P.fa[0]*k);rotModel(PB.RightForeArm,[1,0,0],P.fa[1]*k);
  heroModel.updateMatrixWorld(true)}

/* łuk: pozycja strzelecka (lewa ręka z łukiem w przód, prawa naciąga cięciwę do policzka) */
S.bk=0;S.bow=0;const BD={lu:[.12,.22,.97],lf:[.06,.26,.96],ru:[-.98,.14,.1],rf:[-.4,.22,-.89]};
function bowPose(dt){if(!heroLoaded)return;S.bk=lerp(S.bk,S.bow,clamp(dt*(S.bow?9:6),0,1));const k=S.bk;if(k<.02||!pbInit)return;
  heroModel.updateMatrixWorld(true);const ids=['LeftArm','LeftForeArm','RightArm','RightForeArm','Spine1','Spine2'],q0=ids.map(n=>PB[n].quaternion.clone());
  rotModel(PB.Spine1,[0,1,0],-22);rotModel(PB.Spine2,[0,1,0],-14);heroModel.updateMatrixWorld(true);
  const pull=S.bowPull||0;
  aimBone(PB.LeftArm,PB.LeftForeArm,BD.lu);aimBone(PB.LeftForeArm,PB.LeftHand,BD.lf);
  aimBone(PB.RightArm,PB.RightForeArm,[-.98,.14+.1*pull,.1-.12*pull]);aimBone(PB.RightForeArm,PB.RightHand,[-.4+.25*pull,.22,-.89]);
  if(k<.999){ids.forEach((n,i)=>{const b=PB[n],qa=b.quaternion.clone();b.quaternion.slerpQuaternions(q0[i],qa,k)})}heroModel.updateMatrixWorld(true)}

function bowContact(){
  if(!MS.ok||!heroLoaded||S.mode!=='free'||!window.F||!F.W)return;
  const B=F.getBow&&F.getBow();
  if(!B||!B.g.visible||!(F.W.ch&&F.W.mode===1&&F.W.wpn===1))return;
  if(!MS.sock){let L,R;heroModel.traverse(o=>{if(o.isBone){if(/LeftHand$/.test(o.name))L=o;else if(/RightHand$/.test(o.name))R=o}});
    if(!L||!R)return;const mk=(p,x,y,z)=>{const e=new THREE.Object3D();e.position.set(x,y,z);p.add(e);return e};
    MS.sock={grip:mk(L,0,.075,.01),nock:mk(R,0,.07,.01)};MS.rig=null}
  if(!MS.rig||MS.rigB!==B){MS.rigB=B;MS.rig=makeBowContact(B,MS.sock.grip,MS.sock.nock,{size:.4})}
  heroRoot.updateMatrixWorld(true);
  const aim=F.aimV();const r=MS.rig.update(aim,up,S.grow||1);
  if(r){F.bowTip=F.bowTip||new THREE.Vector3();F.bowTip.copy(r.tip);F.bowTipAt=S.t;MS.bowErr=r.shaftError;MS.bowPull=r.pull}
}
const _bv=new THREE.Vector3();
function applyPose(dt){if(!(window.F&&S.mode==='free'&&F.pose&&heroLoaded))return;const P=F.pose;
  if(!pbInit){pbInit=true;heroModel.traverse(o=>{if(o.isBone)PB[o.name.replace('mixamorig','')]=o})}
  const gnd=!!(F.landed||F.dock),idle=gnd&&!F.swim&&F.act==='Walking'&&Math.abs(F.ts||0)<.1&&!(F.ja>.3);
  // oddychanie (idle)
  if(idle&&P.cw<.5){heroModel.updateMatrixWorld(true);const s=Math.sin(S.t*1.7);rotModel(PB.Spine1,[1,0,0],s*1.1);rotModel(PB.Spine2,[1,0,0],s*.9);rotModel(PB.Head,[1,0,0],-s*.8);rotModel(PB.Spine2,[0,1,0],Math.sin(S.t*.7)*1.2)}
  const r=clamp(dt*20,0,1);for(const k of ['u','f','b']){const c=P[k],t=P['t'+k];for(let i=0;i<3;i++)c[i]+= (t[i]-c[i])*r;const l=Math.hypot(...c)||1;c[0]/=l;c[1]/=l;c[2]/=l}
  P.y=lerp(P.y||0,P.ty||0,r);P.cw=lerp(P.cw||0,P.tw||0,clamp(dt*14,0,1));
  if(P.cw<.02||!F.blade||!F.blade()||!F.blade().visible)return;
  const k=P.cw,AR=PB.RightArm,FA=PB.RightForeArm,HD=PB.RightHand;
  heroModel.updateMatrixWorld(true);
  const q0=[AR,FA,HD,PB.Spine1,PB.Spine2].map(b=>b.quaternion.clone());
  rotModel(PB.Spine1,[0,1,0],P.y*.5);rotModel(PB.Spine2,[0,1,0],P.y*.5);
  aimBone(AR,FA,P.u);aimBone(FA,HD,P.f);
  {const bl=F.blade();bl.updateWorldMatrix(true,false);heroModel.getWorldQuaternion(_pza);const iHQ=_pza.clone().invert();_pzd1.set(0,1,0).transformDirection(bl.matrixWorld).applyQuaternion(iHQ).normalize();_pze.set(P.b[0],P.b[1],P.b[2]).normalize();rotModelQ(HD,_pzc.setFromUnitVectors(_pzd1,_pze))}
  if(k<.999){[AR,FA,HD,PB.Spine1,PB.Spine2].forEach((b,i)=>{const qa=b.quaternion.clone();b.quaternion.slerpQuaternions(q0[i],qa,k)});heroModel.updateMatrixWorld(true)}}
/* ---------- wejście ---------- */
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});addEventListener('keyup',e=>{keys[e.code]=false});
let mouseDown=false;S.dx=S.dy=0;S.fdx=S.fdy=0;S.aim=false;S.lmb=false;S.aimK=0;
let TOUCH=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(hover:hover) and (pointer:fine)').matches);window.__TOUCH=TOUCH;let touchLoaded=false;const loadTouch=()=>{if(touchLoaded)return;touchLoaded=true;TOUCH=true;window.__TOUCH=true;import('./touch.js').catch(e=>{touchLoaded=false;console.error('touch.js',e)})};if(TOUCH)loadTouch();else addEventListener('touchstart',loadTouch,{once:true,passive:true});
const locked=()=>S.lockAs??((!!document.pointerLockElement||TOUCH||window.__PAD)&&!TEST); // S.lockAs: stan przejęcia myszy z taśmy powtórki (motion/gfx-lab.js) albo z testu
const grab=()=>{if(!TEST&&canvas.requestPointerLock&&!document.pointerLockElement){try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(_){}}};
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{if(S.running)grab();if(e.button===0){mouseDown=true;S.lmb=true;S.lmbDown=true}if(e.button===2)S.aim=true});
addEventListener('mouseup',e=>{if(e.button===0){mouseDown=false;S.lmb=false;S.lmbUp=true}if(e.button===2)S.aim=false});
addEventListener('blur',()=>{S.aim=false;if(S.lmb){S.lmb=false;S.lmbUp=true}mouseDown=false});
addEventListener('mousemove',e=>{if(document.pointerLockElement){S.dx+=e.movementX;S.dy+=e.movementY}S.mx=(e.clientX/innerWidth-.5)*2;S.my=(e.clientY/innerHeight-.5)*2;S.mouseSeen=true});
document.addEventListener('pointerlockchange',()=>{if(!window.__atlasOpen&&!document.pointerLockElement&&S.running&&!S.over)msg('Mysz uwolniona','Kliknij w grę, aby znów sterować kamerą')});
addEventListener('keydown',e=>{if(e.code==='Space'&&S.running&&!e.repeat){if(S.mode==='free'&&window.F?.hover)F.hover.space();else S.hover=!S.hover}});
async function startGame(mode){if(!heroLoaded||S.starting)return;S.starting=true;
  if(mode==='free'){S.mode='free';try{const m=await import('./free.js');window.F=m.init(window.G)}catch(e){console.error('free',e);S.mode='camp';S.starting=false;return}}
  $('start').style.display='none';document.body.classList.add('playing');$('hud').classList.add('on');S.running=true;S.mx=S.my=0;if(mode!=='free'){if(MS.ok)MS.wake??=makeSolarWake(scene,renderer,{limit:720});rozgrzej(renderer,scene,camera,()=>composer.readBuffer,apepForma,headG,[FL[0].s,seals[0].g,new THREE.Mesh(shotGeo,shotMid),scene.getObjectByName('MeridianSolarWake')])};grab();auInit();if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume();
  if(mode==='free')msg('Wolny lot','Planety, czarne dziury i to, co w nich mieszka');else msg('Leć ku planecie','Zerwij Pieczęcie Cesarzowej Ciemności')}
const goMode=m=>{let seen=0;try{seen=localStorage.getItem('mer_intro')}catch(_){}
  if(seen||S.starting||!heroLoaded){startGame(m);return}
  window.__MUSOFF=true;$('start').style.display='none';import('./intro.js').then(M=>M.playIntro(()=>{window.__MUSOFF=false;try{localStorage.setItem('mer_intro','1')}catch(_){}$('start').style.display='';startGame(m)})).catch(()=>{window.__MUSOFF=false;$('start').style.display='';startGame(m)})};
$('bC').addEventListener('click',e=>{e.stopPropagation();goMode('camp')});$('bF').addEventListener('click',e=>{e.stopPropagation();goMode('free')});
$('bI')&&$('bI').addEventListener('click',e=>{e.stopPropagation();window.__MUSOFF=true;$('start').style.display='none';import('./intro.js').then(M=>M.playIntro(()=>{window.__MUSOFF=false;$('start').style.display=''})).catch(()=>{window.__MUSOFF=false;$('start').style.display=''})});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);comic.uniforms.uRes.value.set(innerWidth,innerHeight)});

/* ---------- pył prędkości + namierzanie ---------- */
const DN=650,DB=700;const dustP=new Float32Array(DN*3);for(let i=0;i<DN*3;i++)dustP[i]=rnd(-DB,DB);
const dustG=new THREE.BufferGeometry();const dustPos=new Float32Array(DN*6);dustG.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
const dust=new THREE.LineSegments(dustG,new THREE.LineBasicMaterial({color:0xcfd8ff,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));dust.frustumCulled=false;scene.add(dust);
function updDust(){const len=clamp(H.spd*.02,.4,14);for(let i=0;i<DN;i++){let x=((dustP[i*3]-H.pos.x)%(2*DB)+3*DB)%(2*DB)-DB,y=((dustP[i*3+1]-H.pos.y)%(2*DB)+3*DB)%(2*DB)-DB,z=((dustP[i*3+2]-H.pos.z)%(2*DB)+3*DB)%(2*DB)-DB;
  const X=H.pos.x+x,Y=H.pos.y+y,Z=H.pos.z+z;dustPos.set([X,Y,Z,X-fwd.x*len,Y-fwd.y*len,Z-fwd.z*len],i*6)}dustG.attributes.position.needsUpdate=true;dust.material.opacity=clamp(.18+H.spd/1400,.18,.38)}
const lock={p:null,kind:''};const _pr=new THREE.Vector3();
function findLock(){
  if(S.mode==='free'){F.sightline();return}
  let best=null,ba=.16;const test=(p,r,k)=>{T2.copy(p).sub(H.pos);const d=T2.length();if(d<40||d>1800)return;const a=Math.acos(clamp(T2.dot(fwd)/d,-1,1))-Math.atan2(r,d);if(a<ba){ba=a;best={p,kind:k}}};
  for(const q of seals)if(q.alive)test(q.wpos,16,'seal');
  if(fen.active&&S.seals>=S.sealsTotal)test(fen.hd,64,'head');
  if(apep.active&&apep.state!=='dead'){test(apep.pos[0],46,'head');for(let k=1;k<APN;k+=2)if(apep.alive[k])test(apep.pos[k],apep.radius[k],'seg')}
  for(let k=0;k<(S.mode==="free"?A.length:AN);k++){const o=A[k];if(o.alive&&o.s>26)test(o.p,o.s,'ast')}
  if(S.mode==='free')F.lockT(test);
  lock.p=best?best.p:null;lock.kind=best?best.kind:''}
function placeRet(){const el=$('ret');
  if(S.mode==='free'){
    el.className='manual'+(S.aim?' precise':'')+(lock.p?' over':'');
    el.style.transform='';el.style.display=window.__PAUSE||S.over||F.talk||!S.running?'none':'block';return
  }
  el.classList.remove('manual','precise','over');
  const tp=lock.p?lock.p:_pr.copy(H.pos).addScaledVector(fwd,700);_pr.copy(tp).project(camera);
  if(_pr.z>1){el.style.display='none';return}el.style.display='block';el.style.transform='translate('+((_pr.x*.5+.5)*innerWidth)+'px,'+((-_pr.y*.5+.5)*innerHeight)+'px)'+(lock.p?' rotate(45deg)':'')+(S.aim?' scale(1.5)':'');el.classList.toggle('lock',!!lock.p);
  }
/* ---------- aktualizacja ---------- */
const msBoom=new THREE.Vector3(),msBoomTarget=new THREE.Vector3(),msCamInv=new THREE.Quaternion();let msBoomOn=false;const transitLine=new THREE.Line3(),nearestTransit=new THREE.Vector3();
const camPos=new THREE.Vector3(),camQ=new THREE.Quaternion(),tmpQ=new THREE.Quaternion(),tmpM=new THREE.Matrix4();let camInit=false;
function update(dt){transitLine.start.copy(H.pos);
  window.F?.restoreGuard?.();window.F?.restoreCast?.();window.F?.solar?.reset();window.F?.archer?.restore();window.F?.rig?.restore();if(S.mode==='free'){window.F?.stage?.pre(dt);window.F?.aureola?.pre(dt)}
  S.t+=dt;H.inv=Math.max(0,H.inv-dt);H.cd=Math.max(0,H.cd-dt);H.punch=Math.max(0,H.punch-dt);
  // sterowanie: mysz = wirtualny drążek (offset od środka), płynnie
  const dz=v=>{const a=Math.abs(v);return a<.03?0:Math.sign(v)*Math.pow((a-.03)/.97,1.15)};
  let yaw=0,pitch=0;const lk=locked();const sens=.0021*(S.aim?.55:1);
  if(lk){yaw=-S.dx*sens;pitch=S.dy*sens}
  S.fdx=lk?S.dx:0;S.fdy=lk?S.dy:0;S.dx=S.dy=0;
  if(S.invY){pitch=-pitch}
  const kb=!lk;
  if(kb){if(keys.KeyA||keys.ArrowLeft)yaw+=2.8*dt;if(keys.KeyD||keys.ArrowRight)yaw-=2.8*dt;}
  if(kb){if((keys.KeyW||keys.ArrowUp)&&!(S.mode==='free'&&(keys.ShiftLeft||keys.ShiftRight)))pitch-=2.4*dt;if(keys.KeyS||keys.ArrowDown)pitch+=2.4*dt;}
  H.yawV=lerp(H.yawV,yaw,clamp(dt*30,0,1));H.pitchV=lerp(H.pitchV,pitch,clamp(dt*30,0,1));
  tmpQ.setFromAxisAngle(T1.set(0,1,0),H.yawV);H.q.multiply(tmpQ);tmpQ.setFromAxisAngle(T1.set(1,0,0),H.pitchV);H.q.multiply(tmpQ);
  {fwd.set(0,0,1).applyQuaternion(H.q);if(!(S.mode==="free"&&(F.depart||F.landed||F.near&&F.alt<F.near.R*.36))&&Math.abs(fwd.y)>.9&&Math.sign(fwd.y)===Math.sign(-H.pitchV)){tmpQ.setFromAxisAngle(T1.set(1,0,0),-H.pitchV);H.q.multiply(tmpQ);H.pitchV=0}}
  // samopoziomowanie (bez kręcenia beczki)
  right.set(1,0,0).applyQuaternion(H.q);fwd.set(0,0,1).applyQuaternion(H.q);
  const frameBody=S.mode==='free'&&(F.landed||F.depart||F.near);
  const localFrame=frameBody&&H.pos.distanceTo(frameBody.ctr)<frameBody.R*1.36;
  if(localFrame){
    const n=T3.copy(H.pos).sub(frameBody.ctr).normalize();
    if(Math.abs(fwd.dot(n))<.994){
      const tilt=Math.atan2(right.dot(n),T2.set(0,1,0).applyQuaternion(H.q).dot(n));
      tmpQ.setFromAxisAngle(T1.set(0,0,1),-tilt*(1-Math.exp(-4.8*dt)));H.q.multiply(tmpQ)
    }
  }else if(Math.abs(fwd.y)<.96){tmpQ.setFromAxisAngle(T1.set(0,0,1),-right.y*2.2*dt);H.q.multiply(tmpQ)}
  H.q.normalize();
  fwd.set(0,0,1).applyQuaternion(H.q);up.set(0,1,0).applyQuaternion(H.q);right.set(1,0,0).applyQuaternion(H.q);
  // prędkość: zawis (spacja), przelot, zenit
  const gndNow=S.mode==='free'&&(F.landed||F.dock);
  const boosting=!gndNow&&(keys.ShiftLeft||keys.ShiftRight)&&!S.over&&!(S.mode==='free'&&window.F?.aureola?.levitating);
  const thr=lk&&!gndNow?((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)):0,str=lk&&!gndNow?((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)):0;
  // walk() i dockUpdate() same przesuwają po powierzchni — nie całkować lotu przed nimi
  if(gndNow){F.stellar?.reset();H.spd=0;H.boost=0}
  else if(!(S.mode==='free'&&(F.aerial?.drive(dt,{thr,str,boosting})||F.hover?.drive(dt,{thr,str,boosting,lk})))){
    let tgt=S.hover&&!boosting?0:(boosting?560:130*(thr>0?1.45:thr<0?.4:1))*(S.spdMul||1);if(S.mode==='free'&&!boosting&&thr>=0&&tgt>0&&!F.landed&&F.near&&F.alt>0){const c=F.near.ctr,dx=H.pos.x-c.x,dy=H.pos.y-c.y,dz=H.pos.z-c.z,rr=Math.hypot(dx,dy,dz)||1,ss=x=>x*x*(3-2*x),u=ss(Math.min(1,Math.max(0,(F.alt/F.near.R-.012)/.05))),ra=ss(Math.min(1,Math.max(0,((fwd.x*dx+fwd.y*dy+fwd.z*dz)/rr-.25)/.5)));tgt*=1+9*u*ra}if(S.mode==='free'&&F.stellar)tgt=F.stellar.advance(dt,boosting,tgt);
    H.spd=lerp(H.spd,tgt,clamp(dt*(boosting?2.2:(tgt===0?2.6:1.4)),0,1));if(tgt===0&&H.spd<1)H.spd=0;H.boost=lerp(H.boost,boosting?1:0,clamp(dt*3,0,1));
    H.pos.addScaledVector(fwd,H.spd*dt*S.slow);if(str)H.pos.addScaledVector(right,-str*95*dt*S.slow);
  }
  H.strV=lerp(H.strV||0,str,clamp(dt*8,0,1));
  if(S.mode==='free'){F.post(dt);F.solids?.update(dt);F.stage?.post()}
  H.bank=lerp(H.bank,clamp(-H.yawV/Math.max(dt,.001)*.14+(H.strV||0)*.34,-.7,.7),clamp(dt*5,0,1));
  // kolizje: planeta
  const L=H.pos.length();if(S.phase!=='after'&&planet.visible&&L<R0+14){T1.copy(H.pos).normalize();H.pos.copy(T1).multiplyScalar(R0+14);
    if(H.spd>260){burst(H.pos,50,260,1,8,0xffc060);S.shake=Math.max(S.shake,.7);flash(.18,'#ffd070');planetImpact(H.pos)}else{S.shake=Math.max(S.shake,.2)}
    H.spd*=.4;fwd.reflect(T1);H.q.setFromRotationMatrix(tmpM.lookAt(new THREE.Vector3(),T2.copy(fwd).multiplyScalar(-1),up));}
  // tułów, szyja i lód Fenrira: przeszkoda jak planeta, bez obrażeń
  if(fenWolny.distanceToSquared(transitLine.start)>14400)fenWolny.copy(transitLine.start);
  if(fenCialo(fenWolny,H.pos,14)){const n=_fn.copy(fenStyk.n);T3.copy(fenStyk.p);H.pos.copy(T3).addScaledVector(n,14.5);
    // między dwiema ścianami: powrót do ostatniego wolnego miejsca i lekko w górę od planety
    if(fen.forma.styk(H.pos,13.5)||fenCialo(fenWolny,H.pos,6))H.pos.copy(fenWolny).addScaledVector(T1.copy(fenWolny).normalize(),1.5);fenStyk.p.copy(T3);
    if(H.spd>260){burst(fenStyk.p,40,240,1,7,0xbfefff);S.shake=Math.max(S.shake,.6);SFX.hit()}else S.shake=Math.max(S.shake,.2);
    if(fwd.dot(n)<0){H.spd*=.4;fwd.reflect(n);H.q.setFromRotationMatrix(tmpM.lookAt(new THREE.Vector3(),T2.copy(fwd).multiplyScalar(-1),up))}}
  fenWolny.copy(H.pos);
  // strzał
  if(S.mode!=='free'&&(mouseDown||keys.KeyF||(lock.p&&lock.kind!=='ast'&&lock.kind!=='peace'))&&H.cd<=0&&!S.over){fire();H.cd=.16/(S.multi>0?1.6:1)}
  // Pieczęcie
  for(const s of seals){if(!s.alive)continue;s.orb.scale.setScalar(1+Math.sin(S.t*5+s.g.id)*.08);s.rg.rotation.z+=dt*1.2;s.rg.rotation.x=Math.PI/2+Math.sin(S.t*2+s.g.id)*.25;
    if(H.pos.distanceTo(s.wpos)<30+8&&H.spd>240){sealBreak(s);H.spd*=.65;H.pos.addScaledVector(T1.copy(H.pos).sub(s.wpos).normalize(),24)}}
  transitLine.end.copy(H.pos);
  const transitDist=transitLine.distanceSq();
  const sweepAst=S.mode==='free'&&H.spd>560&&transitDist>1&&transitDist<(H.spd*dt*1.6+50)**2;
  // asteroidy kolizja z bohaterem
  for(let i=0;i<(S.mode==="free"?A.length:AN);i++){const o=A[i];if(!o.alive||o.mine)continue;if((sweepAst?transitLine.closestPointToPoint(o.p,true,nearestTransit):H.pos).distanceTo(o.p)<o.s*1.1+8){astBreak(i,H.spd>240?0:5);H.spd*=.85}}
  // pociski
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.life-=dt;if(s.tgt===apep.pos[0]&&apep.state==='dead')s.tgt=null;if(s.tgt){T3.copy(s.tgt).sub(s.m.position);const sp=s.v.length();T3.normalize().multiplyScalar(sp);s.v.lerp(T3,clamp(dt*3.2,0,1)).setLength(sp)}(s.prev??=new THREE.Vector3()).copy(s.m.position);s.m.position.addScaledVector(s.v,dt);s.m.lookAt(T3.copy(s.m.position).add(s.v));{const p0=s.m.position;emit(p0.x,p0.y,p0.z,rnd(-10,10),rnd(-10,10),rnd(-10,10),.55,4.2,0xff7a10,2.2);emit(p0.x-s.v.x*dt*.5,p0.y-s.v.y*dt*.5,p0.z-s.v.z*dt*.5,rnd(-4,4),rnd(-4,4),rnd(-4,4),.7,2.6,0xff3a00,1.6);emit(p0.x-s.v.x*dt*.5,p0.y-s.v.y*dt*.5,p0.z-s.v.z*dt*.5,0,0,0,.25,2,0xfff2b0,3)}
    let hit=false;const p=s.m.position;
    for(const q of seals){if(q.alive&&p.distanceTo(q.wpos)<s.r+14){q.hp--;SFX.hit();burst(p,14,120,.4,4,0xffa040);if(q.hp<=0)sealBreak(q);hit=true;break}}
    if(!hit&&S.mode==='free'&&(F.echoes.hit(s.prev,p,s.r)||F.shotHit(p,s.r,s.prev)))hit=true;
    if(!hit)for(let k=0;k<(S.mode==="free"?A.length:AN);k++){const o=A[k];if(o.alive&&p.distanceTo(o.p)<o.s+s.r){astBreak(k,0);hit=true;break}}
    if(!hit&&fen.active&&p.distanceTo(fen.hd)<(S.seals<S.sealsTotal?108:64)+s.r){if(S.seals<S.sealsTotal){burst(p,10,120,.4,3,0x9fe8ff);SFX.hit()}else{fen.hp--;burst(p,20,160,.6,6,0x9fe8ff);fen.cialo.cios(s.v||T1.copy(fen.hd).sub(H.pos));SFX.hit();S.shake=Math.max(S.shake,.25);if(fen.hp<=0)fenDie()}hit=true}
    if(!hit&&apep.active&&apep.state!=='sleep'){for(let k=1;k<APN;k++){if(apep.alive[k]&&p.distanceTo(apep.pos[k])<apep.radius[k]+s.r){apepKillSeg(k);if(k>1&&apep.alive[k-1]&&Math.random()<.55)apepKillSeg(k-1);if(k<APN-1&&apep.alive[k+1]&&Math.random()<.55)apepKillSeg(k+1);hit=true;break}}
      if(!hit&&p.distanceTo(apep.pos[0])<56+s.r&&apep.state!=='rise'&&(apep.state!=='dead'||headG.visible)){const zyje=apep.state!=='dead';SFX.hit();burst(p,20,160,.6,6,0xff5a2e);S.shake=Math.max(S.shake,.25);hit=true;if(zyje){apep.hpHead-=1;apep.cialo.cios(s.v||T1.copy(apep.pos[0]).sub(H.pos));if(apep.hpHead<=0){SFX.win();apepDie()}}}}
    if(!hit&&fenCialo(s.prev,p,s.r)){burst(p.copy(fenStyk.p),16,130,.6,5,0xbfefff);SFX.hit();hit=true}
    if(!hit&&planet.visible&&p.length()<R0+3){burst(p,18,140,.7,5,0xffd070);planetImpact(p);hit=true}
    if(hit||s.life<=0){scene.remove(s.m);shots.splice(i,1)}}
  // plwające pociski Apepa
  for(let i=spits.length-1;i>=0;i--){const s=spits[i];s.life-=dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.x+=dt*4;emit(s.m.position.x,s.m.position.y,s.m.position.z,0,0,0,.4,4,0xff4a2a,2);
    if(s.m.position.distanceTo(H.pos)<18){hurt(9);scene.remove(s.m);spits.splice(i,1);continue}
    // można je zestrzelić
    for(let k=shots.length-1;k>=0;k--){if(shots[k].m.position.distanceTo(s.m.position)<14){burst(s.m.position,20,120,.5,5,0xffa040);scene.remove(s.m);spits.splice(i,1);break}}
    if(s.life<=0&&spits[i]===s){scene.remove(s.m);spits.splice(i,1)}}
  // faza: Apep budzi się po Pieczęciach
  if(S.phase==='fly'&&S.seals>=S.sealsTotal&&LV[LVI].boss==='apep'){apepWake()}
  updApep(dt);fenUpdate(dt);updAsts(dt);updShatter(dt);updParticles(dt);updFlash(dt);updStreaks(dt,MS.ok?0:(H.boost>.25&&!(window.F&&S.mode==='free'&&(F.landed||F.dock)))?Math.round(H.boost*14+H.spd/120):(H.spd>260?1:0));
  {let o=document.getElementById('spdfx');if(!o){o=document.createElement('div');o.id='spdfx';o.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;mix-blend-mode:screen;background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(190,235,255,.0) 0deg,rgba(190,235,255,.55) .6deg,rgba(190,235,255,0) 1.6deg,rgba(255,236,190,0) 4deg,rgba(255,236,190,.35) 4.5deg,rgba(255,236,190,0) 6deg,rgba(0,0,0,0) 9deg);-webkit-mask-image:radial-gradient(ellipse at 50% 52%,transparent 22%,#000 78%);mask-image:radial-gradient(ellipse at 50% 52%,transparent 22%,#000 78%);will-change:transform,opacity';document.body.appendChild(o)}
   const gnd=window.F&&S.mode==='free'&&(F.landed||F.dock);const k=gnd?0:clamp((H.boost-.15)/.6,0,1);S._sx=(S._sx||0)+dt*(40+H.boost*120);o.style.opacity=MS.ok?'0':(k*.85*gfx.motion).toFixed(2);o.style.transform='scale('+(1.02+((S._sx*.02)%.35)*k).toFixed(3)+') rotate('+(Math.sin(S.t*1.7)*1.2*k).toFixed(2)+'deg)'}
  if(heroLoaded&&MS.ok){if(boosting){if(!S._pb){S._pb=1;S.shake=Math.max(S.shake,.12)}}else S._pb=0}
  else{
  if(heroLoaded){if(boosting){if(!S._pb){S._pb=1;for(let i=0;i<30;i++){const a=i/30*6.283,dx=Math.cos(a),dy=Math.sin(a);emit(H.pos.x+(right.x*dx+up.x*dy)*7,H.pos.y+(right.y*dx+up.y*dy)*7,H.pos.z+(right.z*dx+up.z*dy)*7,(right.x*dx+up.x*dy)*170-fwd.x*60,(right.y*dx+up.y*dy)*170-fwd.y*60,(right.z*dx+up.z*dy)*170-fwd.z*60,.5,2.4,0xffe7a0,2.6)}S.shake=Math.max(S.shake,.25)}
      if(Math.random()<.5)emit(H.pos.x-fwd.x*9+rnd(-1,1),H.pos.y-fwd.y*9+rnd(-1,1),H.pos.z-fwd.z*9+rnd(-1,1),-fwd.x*110,-fwd.y*110,-fwd.z*110,.55,1.1,0xffd890,2.6)}else S._pb=0;
    if(Math.random()<.5)emit(H.pos.x-fwd.x*10-up.x*2,H.pos.y-fwd.y*10-up.y*2,H.pos.z-fwd.z*10-up.z*2,-fwd.x*30,-fwd.y*30,-fwd.z*30,.8,1.1,0xffe0a0,1.5)}
  if(H.boost>.25&&heroLoaded){const n=Math.round(10*H.boost);for(let i=0;i<n;i++){const a=rnd(0,6.283),r=rnd(14,70);emit(H.pos.x+fwd.x*rnd(60,260)+(right.x*Math.cos(a)+up.x*Math.sin(a))*r,H.pos.y+fwd.y*rnd(60,260)+(right.y*Math.cos(a)+up.y*Math.sin(a))*r,H.pos.z+fwd.z*rnd(60,260)+(right.z*Math.cos(a)+up.z*Math.sin(a))*r,-fwd.x*H.spd*2.4,-fwd.y*H.spd*2.4,-fwd.z*H.spd*2.4,.28,1.1,i%3?0xcfe8ff:0xffe3a0,.1)}}
  }
  for(const m of planets2)m.rotation.y+=m.userData.spin*dt;planet.rotation.y+=dt*.01;
  // bohater: poza
  S.grow=lerp(S.grow||1,S.growT||1,clamp(dt*1.6,0,1));heroRoot.scale.setScalar(hscale*S.grow);heroRoot.position.copy(H.pos);heroRoot.quaternion.copy(H.q);
  tmpQ.setFromAxisAngle(T1.set(0,0,1),H.bank);heroRoot.quaternion.multiply(tmpQ);
  const gndB=S.mode==='free'&&!!(F.landed||F.dock);const flyNow=!gndB&&!S.clip&&H.punch<=0&&!S.over;const gMS=gndB&&MS.ok&&!S.clip&&H.punch<=0&&!S.over;
  // KINETIC: zmiana stanu ruchu (klip ataku, lot, ziemia, woda, skok) = nowa poza od razu, różnica wygasa bezwładnie (motion/kinetic-blend.js)
  let snap=false;if(mixer&&MS.ok&&window.F){MS.inert??=inertia(window.G);MS.state??=motionState(window.G,window.F);const d=MS.state.step();MS.key=MS.state.key;
    if(d&&S.mode==='free'){snap=true;MS.inert.trigger(d);for(const k in acts)if(!(S.clip&&acts[k]===curAct)&&acts[k].isScheduled())acts[k].stop();if(S.clip&&curAct)curAct.stopFading().setEffectiveWeight(1);else curAct=null}}
  if(mixer){if(H.punch>0){const pa=acts.Punch_Combo;if(pa){if(curAct!==pa)playAct('Punch_Combo',.06);if(H.pnew){H.pnew=false;pa.time=H.pseg||0;pa.paused=false}}}else if(!S.clip){if(MS.ok&&(flyNow||gndNow||gndB)){if(curAct){curAct.fadeOut(.25);curAct=null}}else playAct(S.mode==='free'&&(F.landed||F.dock)?F.act:'Walking',.3)}if(S.mode==='free'&&window.F?.nova){window.F.nova.tempo(dt);if(S.clip)mixer.timeScale=S.clip.ts}
 if(S.clip){S.clip.t+=dt*S.clip.ts;if(S.clip.t>=S.clip.d)S.clip=null}
    if(MS.ok){MS.fw=snap?(flyNow?1:0):lerp(MS.fw,flyNow?1:0,clamp(dt*(flyNow?9:7),0,1));MS.flight.update(dt,{boost:H.boost,turn:clamp(-H.bank/.7,-1,1),fresh:snap&&flyNow&&/[gaw]/.test(MS.state.was),weight:MS.fw<.01?0:MS.fw})}
    if(MS.ok){MS.gw=snap?(gMS?1:0):lerp(MS.gw,gMS?1:0,clamp(dt*(gMS?10:8),0,1));
      let vT=0;if(gMS&&dt>0){T1.copy(H.pos).sub(MS.pp);T1.addScaledVector(up,-T1.dot(up));const dd=T1.length();if(MS.gl>0&&dd>Math.max(3.2,160*(S.grow||1)*dt))vT=MS.vT;/* Solar Step/blink to nie bieg: krok trzyma tempo */else if(dd<60*dt*8+2||MS.gl>0){vT=dd/dt;MS.back=T1.dot(fwd)<-.35*dd&&dd>1e-4}else{vT=0}if(vT<2)vT=0;MS.vR=vT;MS.vT=lerp(MS.vT,vT,clamp(dt*14,0,1));if(vT<1)MS.vT*=.6}
      MS.pp.copy(H.pos);MS.gl=gMS?1:0;
      const swm=gMS?(F.swim||0):0,air=gMS&&!swm&&F.ja>.25;
      MS.strafe??=strafe();const kArm=gMS&&!F.swim&&!F.dock&&!!F.stepInfo?.armed,kDir=MS.strafe.pre(dt,kArm,window.F?.stepInfo);if(window.F)window.F.stridePhase=MS.ground.phase;
      const jc=gMS&&F.jcOn?F.jc:-1,ready=kArm||gMS&&F.W?.guard>0,still=gMS&&!F.dock&&!swm&&!air&&!ready&&!F.jcOn&&!(F.windup>0)&&!F.talk&&!F.glide&&!((F.stepInfo?.v||0)>1)&&!F.stepInfo?.turning;
      MS.ground.update(dt,{snap,speed:gMS&&(F.dock||F.lb<1&&!((F.stepInfo?.v||0)>1))?0:MS.vT,raw:MS.vR,dir:kDir,armed:kArm,ready,calm:still,stop:gMS&&!!F.glide,moving:gMS&&(F.stepInfo?.v||0)>1&&!F.glide,air,jv:gMS?F.jv:0,coil:jc>=0?(jc<=.2?jc*1.25:.25+.75*clamp((jc-.2)/1.3,0,1)):(gMS&&F.windup>0)?clamp((.28-F.windup)/.28,0,1)*.7:-1,swim:swm,fresh:gMS&&!!F.landed&&F.lb<.6,impact:gMS?F.impact:0,scale:hscale*(S.grow||1)},MS.gw<.01?0:MS.gw)}
    if(MS.ok&&MS.up){const fr=S.mode==='free'&&!!window.F&&!!F.W;MS.up.update(dt,{W:fr?F.W:{},free:fr&&!S.over&&!S.clip,t:S.t,pulseAt:fr?(F.evPulse||0):0,createAt:fr?(F.evCreate||0):0})}
    // KINETIC: transformacja modelu PRZED mikserem i IK (IK liczy cele w świecie; obrót/obniżenie po IK przesuwałoby stopy)
    if(MS.ok){MS.lean??=posture(window.G);MS.lean.update(dt,!!(gMS&&F.landed&&!F.swim&&F.ja<.2),MS.vT,hscale*(S.grow||1))}
    {const gnd=window.F&&S.mode==='free'&&(F.landed||F.dock);if(MS.ok&&window.F)MS.ik??=footIK(window.G,window.F);const ft=!!(MS.ok&&S.mode==='free'&&window.F?.landed&&!F.swim&&!S.over);MS.feet=ft;const kd=MS.ik?MS.ik.rootDrop(dt,ft):0;
      const my=kd+(S.mode==='free'&&window.F?.aureola?.lift||0)+(!gnd?MS.ok?MS.flight.ring.y:H.spd<8?Math.sin(S.t*2.2)*.12:0:0)+(gnd?(MS.ok?(F.swim?-.55:0):(F.swimDy||0)):0);
      MS.rx=lerp(MS.rx||0,gnd?(MS.ok?(F.swim?0:(MS.lean?.pitch||0)):(F.swimRx||0)):(MS.ok?0:H.boost*.32)-(window.F&&F.slOn?.14:0),clamp(dt*6,0,1));MS.rz=lerp(MS.rz||0,gnd&&F.swim===2?Math.sin(S.t*3.2)*.16:(gnd&&MS.ok&&!F.swim?(MS.lean?.roll||0):0),clamp(dt*8,0,1));
      const rl=!gnd&&MS.moves?MS.moves.roll(dt):0;heroModel.rotation.set(MS.rx,gnd&&!F.swim?(F.myaw||0):0,MS.rz+rl,'YXZ');if(MS.inert&&S.mode==='free')MS.inert.model(dt,my);else heroModel.position.y=my;MS.moves?.pivot(rl)}
    window.F?.stance?.restore();MS.inert?.restore();mixer.update(dt);MS.inert?.capture();if(MS.ok&&window.F){MS.gaze??=gaze(window.G,window.F);MS.gaze.apply(dt,gMS&&!!F.landed&&!F.swim,F.talk?0:1)}if(S.mode==='free'&&MS.inert){F.stance?.apply(dt,flyNow||F.ja>.25);if(MS.ok&&flyNow)MS.flight.feet(dt,MS.moves?.st.roll>0?0:1);MS.inert.apply(dt);if(MS.mt){MS.moves??=moves(window.G,window.F,MS.mt);if(S.over)MS.moves.reset();else MS.moves.update(dt,MS.state.key,MS.state.was,MS.feet&&F.ja<.2)}}if(MS.ok&&window.F){MS.ik??=footIK(window.G,window.F);MS.ik.update(dt,!!MS.feet&&F.ja<.2)}const wnd=clamp(.1+.35*clamp(H.spd/130,0,1)+.1*H.boost,0,.55);for(const c of cloth)c.update(dt,wnd,{up,water:!!(window.F&&S.mode==='free'&&F.swim)})}
  CAPE.uTm.value=S.t;CAPE.uD.value=lerp(CAPE.uD.value,Math.min(.24,H.spd/520*.14+H.boost*.1)*(window.F&&(F.landed||F.dock||F.swim)?.15:1),clamp(dt*4,0,1));CAPE.uA.value=lerp(CAPE.uA.value,.012+Math.min(.03,H.spd/900*.03)+H.boost*.012,clamp(dt*3,0,1));
  applyPose(dt);if(!MS.ok)surfPose(dt);if(!MS.ok&&!window.F?.archer)bowPose(dt);if(!window.F?.archer)bowContact();
  // RING: pozy tarczy i rozmowy na gotowym szkielecie, potem obręcz (motion/aureola.js)
  if(window.F?.rig&&S.mode==='free'){F.aureola.pose(dt,F.rig);F.stage.pose(dt,F.rig);F.flow.pose(dt);F.flowAir.update(dt)}

  if(MS.ok){if(!MS.wake)MS.wake=makeSolarWake(scene,renderer,{limit:720});MS.wake.update(dt,heroRoot,{speed:H.spd,boost:H.boost,ringScale:ring.scale.x,aim:S.aimK||0,flying:flyNow&&ring.visible})}if(window.F?.aureola&&S.mode==='free')F.aureola.draw(dt);else{ring.rotation.z+=dt*(2+H.boost*8);ring.scale.setScalar(1+H.boost*.3)}
  MS.turnArc??=turnArc(scene);MS.turnArc(dt,heroRoot,H,!!(flyNow&&ring.visible&&S.mode==='free'),ring.scale.x);
  // kamera
  S.aimK=lerp(S.aimK,S.aim&&S.mode==='free'?1:0,clamp(dt*9,0,1));
  const gk=Math.pow(S.grow||1,.95);
  const msAir=MS.ok&&!(S.mode==='free'&&(F.landed||F.dock));
  const pushIn=msAir?THREE.MathUtils.smoothstep(H.boost,0,.81):0;
  // bez mnożenia zbliżenia przez zoom łuku; kierunek strzału i bark zostają
  // nisko nad ziemią na dopalaczu: kamera wyżej i pochylona ku powierzchni, żeby było widać ślad lotu i teren przed bohaterem; celowanie bez zmian
  S.skim=lerp(S.skim||0,msAir&&S.mode==='free'?(F.soar||0)*(1-THREE.MathUtils.smoothstep(F.alt||0,45,150)):0,1-Math.exp(-2.6*dt));const skim=S.skim*(1-S.aimK);
  const cruiseDist=46+.09*clamp(H.spd,0,130);
  // kamera naziemna: bliżej niż lot, bohater ~1/4 wysokości kadru (było 46/15 – postać ginęła w kadrze)
  // ustawienie kamery (motion/camera-view.js); przy celowaniu zawsze dawny kadr: 23,5 / 7,6
  const cv=camView.step(dt,!!window.F?.talk),cvK=1-S.aimK,GND_D=lerp(23.5,cv.gd,cvK),GND_H=lerp(7.6,cv.gh,cvK),airK=lerp(1,cv.air,cvK);
  const closeDist=26,closeHeight=8.5; // KINETIC: było 13.6/7.6 - pierścień i smuga zasłaniały pół kadru w boost/ULTRA
  const dist=msAir?lerp(lerp(cruiseDist,closeDist,pushIn)*airK,cruiseDist*.58,S.aimK)*gk:
    (lerp(GND_D,MS.ok?28:15,Math.pow(H.boost,1.4))+H.spd*.015*(1-H.boost*(MS.ok?.5:.85)))*(1-.42*S.aimK)*gk;
  const hgt=msAir?lerp(lerp(15,closeHeight,pushIn)*Math.max(1,airK),12,S.aimK)*gk:lerp(GND_H,MS.ok?5:4.2,H.boost)*(1-.2*S.aimK)*gk;
  const cf=(MS.camFeel??=cameraFeel(window.G)).arm(dt,msAir); // zryw, bieg, walka, lądowanie (motion/camera.js)
  T1.copy(H.pos).addScaledVector(fwd,-dist-cf.dist*gk).addScaledVector(up,hgt+cf.hgt*gk).addScaledVector(right,-9*S.aimK-cv.side*cvK*gk-cf.duel*gk);
  tmpQ.setFromAxisAngle(T2.set(0,1,0),Math.PI);const tq=H.q.clone().multiply(tmpQ);
  if(gndNow){F.cp=clamp((F.cp||0)-S.fdy*.0021*(S.aim?.55:1)*(S.invY?-1:1),-.5,.35);const cp=F.cp-cv.tilt*cvK;if(cp){T3.copy(T1).sub(H.pos);tmpQ.setFromAxisAngle(right,-cp);T3.applyQuaternion(tmpQ);T1.copy(H.pos).add(T3);tq.premultiply(tmpQ)}}
  if(!camInit){camPos.copy(T1);camQ.copy(tq);camInit=true;msBoomOn=false}
  camQ.slerp(tq,1-Math.exp(-10*dt));
  if(msAir){
    // bom w układzie kamery: +X prawo gracza, +Z do tyłu; rebase przy starcie lotu
    msBoomTarget.set(9*S.aimK+(cf.side+cv.side*1.6*cvK)*gk,hgt+(cf.hgt+7*skim)*gk,dist+(cf.dist+9*skim)*gk);
    if(!msBoomOn){msBoom.copy(camPos).sub(H.pos).applyQuaternion(msCamInv.copy(camQ).invert());if(msBoom.length()>100*gk||msBoom.z<camera.near)msBoom.copy(msBoomTarget)}
    msBoom.lerp(msBoomTarget,1-Math.exp(-14*dt));
    camPos.copy(msBoom).applyQuaternion(camQ).add(H.pos);
  }else camPos.lerp(T1,1-Math.exp(-12*dt));
  msBoomOn=msAir;
  camera.position.copy(camPos);camera.quaternion.copy(camQ);if(skim>.002)camera.rotateX(-.16*skim);
  if(S.mode==='free')F.clipCamera?.(camera,dt);if(window.__CAM)window.__CAM(camera,H);
  MS.camFeel.finish(dt);
  if(S.mode==='free')window.F?.combat?.camera(camera,dt);
  {const ac=(H.spd-(S._ps||0))/Math.max(dt,1e-3);S._ps=H.spd;S.aK=Math.max((S.aK||0)*Math.exp(-dt*1.1),clamp(ac/500,0,1)*(S.aK>0?1:1));const fly2=!(window.F&&S.mode==='free'&&(F.landed||F.dock));S._bk=lerp(S._bk||0,fly2?H.boost:0,1-Math.exp(-dt*2.2));S.strK=fly2?clamp(S._bk*.75+S.aK*.7+clamp((H.spd-250)/1500,0,.25),0,1):0}
  const msLens=MS.ok?66+4*pushIn*(1-S.aimK)+cf.fov+cv.fov*cvK:66+H.boost*48+Math.max(0,(H.spd-130)/60);
  camera.fov=lerp(camera.fov,msLens,MS.ok?1-Math.exp(-8*dt):clamp(dt*3.5,0,1));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  findLock();placeRet();if(!MS.ok)updDust();auUpdate();(MS.spatial??=(AU.tone=tone,AU.nz=nz,spatial(window.G))).update(dt);if(window.F?.planets)(MS.room??=acoustics(window.G,window.F)).update(dt);
  if(mixer){const gnd=S.mode==='free'&&(F.landed||F.dock);mixer.timeScale=S.clip?S.clip.ts:H.punch>0?2.7:gnd?F.ts:H.spd<8?.4:clamp(.6+H.spd/260,.6,1.5);
    if(MS.ok&&((MS.fw>.02&&!gnd)||MS.gw>.02)&&!S.clip&&H.punch<=0)mixer.timeScale=1;
    if(!MS.ok&&gnd&&!S.clip&&H.punch<=0&&F.act==='Walking'&&Math.abs(F.ts)<.1&&acts.Walking){const a=acts.Walking,d=a.getClip().duration,ph=((a.time%d)+d)%d,df=(.732-ph+d)%d;if(df<.07||df>d-.07){a.time=.732;mixer.timeScale=0}else mixer.timeScale=1.5}}
  if(!MS.ok&&dt>0&&H.boost>.3&&!(window.F&&S.mode==='free'&&(F.landed||F.dock))){for(let k=0;k<3;k++){T1.set(rnd(-1,1),rnd(-1,1),rnd(-.3,.3)).normalize().multiplyScalar(rnd(14,34));const bx=T2.copy(right).multiplyScalar(T1.x).addScaledVector(up,T1.y).addScaledVector(fwd,-rnd(4,26));emit(H.pos.x+bx.x,H.pos.y+bx.y,H.pos.z+bx.z,-fwd.x*H.spd*.6,-fwd.y*H.spd*.6,-fwd.z*H.spd*.6,rnd(.25,.5),rnd(1.6,3),Math.random()<.5?0x9fe8ff:0xffffff,.3)}}
  window.F?.finishArcher?.(dt);
  if(S.mode==='free'){F.solar?.update(dt);F.finishCast?.(dt);F.finishGuard?.(dt);F.sampleBlade?.(dt)}else window.F?.sampleBlade?.(.12);
  (AU.body??=bodyAudio(window.G)).update(dt); // kroki, ostrze, trafienia, tarcza: po finalnej pozie klatki (motion/step-audio.js)
  // HUD
  $('hh').style.width=S.hp+'%';{const sv=$('sv'),v=''+Math.round((H.gv?Math.hypot(fwd.x*H.spd+H.gv.x,fwd.y*H.spd+H.gv.y,fwd.z*H.spd+H.gv.z):H.spd)*3);if(sv._txt!==v){sv._txt=v;sv.textContent=v}}if(S.mode==='free'){F.hud(dt);F.sky&&F.sky()}else objective();
  if(apep.active){$('bh').style.width=Math.max(0,apep.hpHead/S.bossMax*100)+'%'}else if(fen.active){$('bh').style.width=Math.max(0,fen.hp/10*100)+'%'}
  comic.uniforms.uSpeed.value=H.boost*gfx.motion;comic.uniforms.uStr.value=lerp(comic.uniforms.uStr.value,(S.strK||0)*gfx.motion,1-Math.exp(-dt*8));
  {const L=window.F&&S.mode==='free'&&F.lens;if(L){T1.copy(L.pos).project(camera);const dd=camera.position.distanceTo(L.pos);const rs=(L.r/dd)/(2*Math.tan(camera.fov*Math.PI/360));if(T1.z<1&&T1.z>-1&&rs>.004&&rs<6){comic.uniforms.uBH.value.set(T1.x*.5+.5,T1.y*.5+.5,rs,L.k);T2.copy(H.pos).addScaledVector(up,10*(S.grow||1)).project(camera);const hd=camera.position.distanceTo(H.pos);comic.uniforms.uHero.value.set(T2.x*.5+.5,T2.y*.5+.5,T2.z<1?(14*(S.grow||1)/hd)/(2*Math.tan(camera.fov*Math.PI/360)):0)}else comic.uniforms.uBH.value.w=0}else comic.uniforms.uBH.value.w=0}
}
function sealBreak(s){if(!s.alive)return;SFX.seal();s.alive=false;s.g.visible=false;S.seals++;burst(s.wpos,90,260,1.2,9,0xff4a2a,1);burst(s.wpos,60,200,1.4,7,0xffc928,1);S.shake=Math.max(S.shake,.6);flash(.25,'#ffb060');
  const w=LV[LVI].boss==='fenrir'?'Łańcuch zerwany':'Pieczęć zerwana';msg(w,S.seals+' / '+S.sealsTotal)}
function astBreak(i,dmg){const o=A[i];if(!o.alive)return;if(S.mode==='free')window.F?.combat?.rocks.spawn(o);SFX.boom(.3+o.s/60);o.alive=false;burst(o.p,36,160+o.s*2,1.1,6+o.s*.1,0xb89ad0,1.4);burst(o.p,10,120,.7,5,0xffc060,1.2);if(dmg)hurt(dmg,o.p,{kind:'rock'});S.shake=Math.max(S.shake,.15+o.s*.004);S.kills++}
function planetImpact(p){const n=p.clone().normalize();for(let i=0;i<24;i++){const v=T3.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).addScaledVector(n,1.6).normalize().multiplyScalar(rnd(40,160));emit(p.x,p.y,p.z,v.x,v.y,v.z,rnd(.6,1.4),rnd(4,9),0xd98a2b,1.2)}}
function igniteShatter(){S.phase='ignite';let t=0;const sh=setInterval(()=>{t+=.1;S.shake=.5+t*.35;planet.position.set(rnd(-1,1)*t*3,rnd(-1,1)*t*3,rnd(-1,1)*t*3);if(t>2.6){clearInterval(sh);planet.position.set(0,0,0);shatterPlanet()}},100)}
function apepDie(){if(apep.state==='dead')return;apep.state='dead';window.F?.memory?.record('boss_defeated',{id:'apep'});boss(false);msg('Apep pokonany','Zapłon…');let i=0;const iv=setInterval(()=>{for(let k=0;k<3&&i<APN;k++,i++)apepKillSeg(APN-1-i);burst(apep.pos[Math.max(0,APN-1-i)],20,200,.8,8,0xffc060);S.shake=.4;if(i>=APN){clearInterval(iv)}},60);
  burst(apep.pos[0],50,260,1,9,0xff5a1a,.9);apep.dt=0;flash(.35,'#ffd070');igniteShatter()}
// ciało rozpada się od ogona, głowa miota się, traci żar i pęka ostatnia (planeta wybucha po 2,6 s)
function apepFall(dt){if(!headG.visible)return;const t=apep.dt+=dt;apep.vel.multiplyScalar(Math.exp(-1.6*dt));apep.pos[0].addScaledVector(apep.vel,dt);apepGlow(.5*Math.max(0,1-t/1.5)*(.5+.5*Math.sin(t*31)));apep.cialo.bezwlad(apep.model,t/1.5,.22*Math.exp(-1.8*t)*Math.sin(t*17));if(t>1.75){headG.visible=false;burst(apep.pos[0],160,400,1.6,14,0xff5a1a,.9);burst(apep.pos[0],40,240,1.2,10,0xffc928,1.2);flash(.35,'#ffd070');S.shake=Math.max(S.shake,.8)}}
function nextLevel(){LVI++;
  if(LVI>=LV.length){S.phase='end';msg('Koniec prototypu','Dwie planety rozbite — Pierwotni czekają dalej');return}
  const lv=LV[LVI];
  if(shards.mesh){scene.remove(shards.mesh,shards.ink);shards.on=false;shards.mesh=null}
  if(core.m){scene.remove(core.m,core.light);core.on=false;core.m=null}
  if(shock.mesh){scene.remove(shock.mesh);shock.on=false;shock.mesh=null}
  for(const s of spits)scene.remove(s.m);spits.length=0;
  scene.remove(planet);curPal=lv.pal;planet=mkPlanet(R0,lv.pal,lv.seed,.03,2.4);scene.add(planet);
  for(const o of A)o.alive=true;
  H.pos.set(0,150,1900);H.q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);H.spd=130;S.hover=false;S.hp=100;H.inv=3;S.over=false;camInit=false;
  setupSeals(lv);flash(1,'#bfe8ff');S.phase='fly';
  msg('Hiperskok','Planeta '+(LVI+1)+' · '+lv.name);
  if(lv.boss==='fenrir'){rozgrzej(renderer,scene,camera,()=>composer.readBuffer,fen.forma,fenG);setTimeout(fenWake,1800)}}
/* ---------- Fenrir ---------- */
const fenG=new THREE.Group();fenG.visible=false;scene.add(fenG);
const fen={active:false,hp:10,state:'idle',t:0,vol:5,ring:8,model:null,base:new THREE.Vector3(0,.45,.89).normalize().multiplyScalar(R0+210),hd:new THREE.Vector3(),rot:0,hit:false,ringR:0,ringN:new THREE.Vector3(),ringOn:false,mats:[]};
fen.hd.copy(fen.base);fen.cialo=glowa();fen.forma=fenrirBody(scene,gl,{n0:fen.base,R0,ile:4});const fenCele=[null,null,null,null]; // tułów, kark i łańcuchy z Blendera; bez pliku zostają dawne walce
const fenBubble=new THREE.Mesh(new THREE.SphereGeometry(105,32,20),new THREE.MeshBasicMaterial({color:0x6fe0ff,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));fenG.add(fenBubble);
// fala mrozu: przekrój 34×47 j. na całej drodze, czyli strefa rażenia 42×55 bez 8 j. bohatera. Dawniej grubość rosła z promieniem (5 j. przy starcie, 60 na końcu)
const FEN_FALA=[34,47],fenRing=new THREE.Mesh(new THREE.TorusGeometry(1,.03,16,160),new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));fenRing.name='FenrirPierscien';fenRing.frustumCulled=false;
{const u=fenRing.userData.u={uR:{value:40},uT:{value:0}};fenRing.material.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
 s.vertexShader='uniform float uR;varying vec2 vKat;varying vec3 vNo,vOk;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float ro=length(transformed.xy),of=(ro-1.)/.03,oz=transformed.z/.03;vec2 os=transformed.xy/ro;vKat=vec2(atan(os.y,os.x),atan(oz,of));
  transformed=vec3(os*(1.+of*${FEN_FALA[0]}./uR),oz*${FEN_FALA[1]}./uR);
  vNo=normalize(normalMatrix*vec3(os*of/${FEN_FALA[0]}.,oz/${FEN_FALA[1]}.));vOk=normalize(-(modelViewMatrix*vec4(transformed,1.)).xyz);`);
 s.fragmentShader='uniform float uT;varying vec2 vKat;varying vec3 vNo,vOk;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
  float br=pow(1.-abs(dot(normalize(vNo),normalize(vOk))),1.7);
  float sm=.5+.5*sin(vKat.x*46.+sin(vKat.y*3.+uT*2.6)*2.2+uT*3.),kr=.5+.5*sin(vKat.x*131.-vKat.y*4.+uT*5.);
  gl_FragColor.rgb*=.17+.72*br+.26*sm*sm*sm+.14*kr*kr*kr*kr;`)}}
fenRing.visible=false;scene.add(fenRing);
const chainMat=new THREE.MeshToonMaterial({color:0x8fa4bd,gradientMap:toonGrad}),chainGeo=new THREE.CylinderGeometry(3,3,1,6);chainGeo.rotateX(Math.PI/2);
const chains=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(chainGeo,chainMat);m.visible=false;scene.add(m);chains.push(m)}
gl.load('assets/living/fenrir_head.glb',g=>{rime(g.scene);fen.actor=perform(g);const m=g.scene;m.scale.setScalar(66);m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=.9;o.material.emissive=new THREE.Color(0x35c8ff);o.material.emissiveIntensity=0;fen.mats.push(o.material)}});const pv=new THREE.Group();pv.add(m);pv.rotation.y=fen.rot;fenG.add(pv);fen.model=pv},undefined,e=>console.error('fenrir',e));
// pierwszy styk kuli r z ciałem Fenrira na odcinku a→b, wynik w fenStyk
const fenStyk={p:new THREE.Vector3(),n:new THREE.Vector3()},_fa=new THREE.Vector3(),_fb=new THREE.Vector3(),_fn=new THREE.Vector3(),fenWolny=new THREE.Vector3();
function fenCialo(a,b,r){if(!(fen.active||fen.dt>=0)||b.distanceToSquared(fen.base)>490000)return false;_fa.copy(a);const L=a.distanceTo(b),n=L>400?1:Math.max(1,Math.ceil(L/r));for(let i=1;i<=n;i++){const q=fen.forma.styk(L>400?b:_fb.copy(_fa).lerp(b,i/n),r);if(q){fenStyk.p.copy(q.p);fenStyk.n.copy(q.n);return true}}return false}
function fenGlow(v){for(const m of fen.mats)m.emissiveIntensity=v}
const iceMat=new THREE.MeshBasicMaterial({color:0x7fdcff}),iceGeo=new THREE.OctahedronGeometry(7,0);
function shard(p,v){const m=new THREE.Mesh(iceGeo,iceMat);m.position.copy(p);m.scale.set(.8,.8,2.2);scene.add(m);spits.push({m,v,life:7,ice:true})}
function fenWake(){fen.dt=-1;fen.cialo.zeruj(fen.model);fen.active=true;fen.hp=10;fen.state='idle';fen.t=0;fen.vol=3;fen.ring=7;fen.hd.copy(fen.base);fenG.visible=true;S.phase='boss';fen.ringOn=false;fenRing.visible=false;
  msg('Fenrir się budzi','Zerwij łańcuchy, zanim ruszy do ataku');boss(true,'FENRIR · Wilk Lodu');SFX.roar()}
function fenUpdate(dt){if(!fen.active){if(fen.dt>=0)fenFall(dt);return}fen.t+=dt;const shield=S.seals<S.sealsTotal;
  fen.hd.copy(fen.base);fen.hd.x+=Math.sin(fen.t*.7)*24;fen.hd.y+=Math.cos(fen.t*.55)*18;fenG.position.copy(fen.hd);
  T1.copy(H.pos).sub(fen.hd);const dsr=T1.length();tmpM.lookAt(H.pos,fen.hd,T2.set(0,1,0));tmpQ.setFromRotationMatrix(tmpM);
  // lookAt dla obiektu: +Z do celu
  fenG.quaternion.slerp(tmpQ,clamp(dt*2.2,0,1));
  fenBubble.visible=shield;fenBubble.material.opacity=.16+Math.sin(fen.t*3)*.05;fenBubble.rotation.y+=dt*.4;
  // łańcuchy
  for(let i=0;i<chains.length;i++){const q=seals[i],c=chains[i];if(!q||!q.alive||i>=S.sealsTotal){c.visible=false;continue}c.visible=!fen.forma.ready;T2.copy(q.wpos).sub(fen.hd);const L=T2.length();c.position.copy(fen.hd).addScaledVector(T2,.5);c.scale.set(1,1,L);c.lookAt(q.wpos)}
  // ataki
  const enr=!shield;fen.vol-=dt;fen.ring-=dt;
  if(fen.state==='idle'&&fen.vol<=0){fen.state='tele';fen.t2=1.0;SFX.roar()}
  if(fen.state==='tele'){fen.t2-=dt;fenGlow(.16+.96*(1-fen.t2)**2);if(fen.t2<=0){fen.state='idle';fenGlow(0);fen.vol=enr?2.6:3.8;const n=enr?9:6;T1.copy(H.pos).sub(fen.hd).normalize();T2.crossVectors(T1,T3.set(0,1,0)).normalize();T3.crossVectors(T1,T2).normalize();
      for(let i=0;i<n;i++){const a=(i/n)*6.283,r=enr?.2:.16;const dir=T1.clone().addScaledVector(T2,Math.cos(a)*r*(i%2?1:.55)).addScaledVector(T3,Math.sin(a)*r*(i%2?1:.55)).normalize();shard(fen.hd.clone().addScaledVector(dir,70),dir.multiplyScalar(enr?200:170))}SFX.spit()}}
  if(fen.ring<=0&&!fen.ringOn){fen.ringOn=true;fen.hit=false;fen.ringR=40;fen.wait=1.1;fen.ring=enr?6:9;fen.ringN.set(rnd(-1,1),rnd(-.4,.4),rnd(-1,1)).normalize();if(Math.abs(fen.ringN.y)<.2)fen.ringN.y=.2;fen.ringN.normalize();fenRing.visible=true;fenRing.position.copy(fen.hd);fenRing.quaternion.setFromUnitVectors(T1.set(0,0,1),fen.ringN);SFX.dive()}
  if(fen.ringOn){fenRing.userData.u.uT.value=S.t;if(fen.wait>0){fen.wait-=dt;fenRing.material.opacity=.35+.25*Math.sin(S.t*20);fenRing.scale.setScalar(fenRing.userData.u.uR.value=fen.ringR)}else{fen.ringR+=dt*430;fenRing.scale.setScalar(fenRing.userData.u.uR.value=fen.ringR);fenRing.material.opacity=.8;
      T1.copy(H.pos).sub(fen.hd);const hh=T1.dot(fen.ringN),rad=Math.sqrt(Math.max(0,T1.lengthSq()-hh*hh));if(!fen.hit&&Math.abs(rad-fen.ringR)<42&&Math.abs(hh)<55){fen.hit=true;hurt(16)}
      if(fen.ringR>2200){fen.ringOn=false;fenRing.visible=false}}}
  fen.actor?.boss(dt,fen.state,fen.t2,1);fen.cialo.krok(dt,fenG,fen.model);fenBody(dt,fen.state==='tele'?1-Math.max(0,fen.t2):0,0);
  if(dsr<78&&H.inv<=0){hurt(10);H.pos.addScaledVector(T1.copy(H.pos).sub(fen.hd).normalize(),90);H.spd=60}
}
function fenDie(){if(!fen.active)return;fen.active=false;window.F?.memory?.record('boss_defeated',{id:'fenrir'});boss(false);msg('Fenrir pokonany','Zapłon…');burst(fen.hd,60,260,1,9,0x9fe8ff,.9);flash(.35,'#bfe8ff');fen.dt=0;fenBubble.visible=false;fenRing.visible=false;for(const c of chains)c.visible=false;SFX.win();igniteShatter()}
// śmierć: głowa opada na stronę ostatniego ciosu, żar w szczelinach miga i gaśnie, łeb osuwa się ku planecie i pęka w lód
function fenBody(dt,napiecie,smierc){if(!fen.forma.ready)return;fenG.updateMatrixWorld(true);for(let i=0;i<4;i++){const q=seals[i];fenCele[i]=q&&q.alive&&i<S.sealsTotal&&fen.active?q.wpos:null}fen.forma.update(dt,fen.model?.children[0]||fenG,fenCele,napiecie,smierc)}
function fenFall(dt){const t=fen.dt+=dt,k=t/1.7;fen.hd.addScaledVector(T1.copy(fen.hd).normalize(),-46*k*dt);fenG.position.copy(fen.hd);fen.actor?.boss(dt,'idle',0,1);fen.cialo.krok(dt,fenG,fen.model);fen.cialo.bezwlad(fen.model,k,.16*Math.exp(-2*t)*Math.sin(t*15));fenBody(dt,0,Math.min(1,t/1.9));fenGlow(t<1.2?Math.max(0,.5-t*.42)*(.55+.45*Math.sin(t*27)):(t-1.2)*1.3);
  if(Math.random()<dt*50)emit(fen.hd.x+rnd(-45,45),fen.hd.y+rnd(-45,45),fen.hd.z+rnd(-45,45),rnd(-20,20),rnd(-20,20),rnd(-20,20),.9,4,0xbfefff,.5);
  if(t>1.9){fen.dt=-1;fenG.visible=false;fenGlow(0);if(fen.forma.G.visible)fen.forma.punkty(v=>burst(v,26,240,1.5,13,0xbfefff,.9));fen.forma.hide();burst(fen.hd,200,420,1.8,14,0x9fe8ff,.9);burst(fen.hd,60,220,1.4,11,0xffffff,1.2);flash(.4,'#bfe8ff');S.shake=Math.max(S.shake,.8)}}

/* ---------- pętla ---------- */
let last=performance.now();
// ?test=1 liczy logikę także w menu; tryb free jest ustawiany przed załadowaniem free.js, więc do czasu window.F pętla zostaje w gałęzi menu (wcześniej: F is not defined w update przez kilka klatek)
function frameBody(now){let dt=window.__PAUSE?0:Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(window.__DIR)dt=window.__DIR.dt(dt);if(window.__atlasOpen)return;if(S.running||TEST&&!(S.mode==="free"&&!window.F))update(dt);else{updAsts(dt);updParticles(dt);for(const m of planets2)m.rotation.y+=m.userData.spin*dt;
    // menu: kamera krąży
    camera.position.set(Math.cos(now*.0001)*900,200,1900+Math.sin(now*.0001)*200);camera.lookAt(0,0,0);heroRoot.position.set(0,-9999,0)}
  window.G.routeUpdate?.();window.__DIR?.post(dt,now);if(window.__NOREN)return;comic.uniforms.uTime.value=now*.001;skyU.uT.value=now*.001;composer.render()}
let body=frameBody; // laboratorium grafiki (?gfxlab=1) podmienia ciało klatki; bez niego to zwykłe wywołanie frameBody
window.G={locked,gfx,comic,bloom,skyU,inkMat,wrapFrame(f){body=f(body)||body},grab,get _P(){return {pPos,pVel,pSize,pCol,pLife}},AU,playClip,fire,A,get AN(){return A.length},astBreak,get mixer(){return mixer},get acts(){return acts},THREE,scene,camera,renderer,composer,H,S,keys,fwd,up,right,T1,T2,T3,QQ,rnd,clamp,lerp,fbm,mkPlanet,toonGrad,heroRoot,heroModel,ring,emit,burst,flash,msg,hurt,SFX,planets2,planet:()=>planet,asts:()=>A,seals,shots,lock,gl,get mixer(){return mixer},acts,playAct,sunDir,hscale,$};
window.G.look=look(window.G); // gradacja barw i rozmycie ruchu w ostatnim przebiegu (motion/grade.js)
atlas(window.G,()=>{mouseDown=false});
// tryb reżyserski tylko dla deweloperów (?dev=1): pauza, krok, tempo, wolna kamera, szkielet, wydajność, scenariusze QA
if(new URLSearchParams(location.search).get('dev')==='1')import('./motion/director.js').then(m=>m.director(window.G));
// laboratorium grafiki tylko dla deweloperów (?gfxlab=1): przełączniki efektów, podział ekranu, powtórki, pomiary GPU
if(new URLSearchParams(location.search).get('gfxlab')==='1')import('./motion/gfx-lab.js').then(m=>m.gfxLab(window.G));
// Petla: wyjatek w jednej klatce nie moze zatrzymac gry na stale (three r160 zamawia nastepna klatke dopiero po callbacku).
// Blad nie jest polykany: trafia do konsoli, na ekran i do __diag.report() z buforem ostatnich klatek.
const DG=diag(window.G,()=>{const F=window.F;return {t:+S.t.toFixed(3),mode:S.mode,running:!!S.running,paused:!!window.__PAUSE,clip:S.clip?.n||null,aim:!!S.aim,planet:F?.landed?.n||F?.near?.n||null,wpn:F?.W?.wpn,ch:!!F?.W?.ch,cK:+(F?.W?.cK||0).toFixed(2),...(F?.diagState?.()||{})}});
function frame(now){const t0=last;try{body(now)}catch(e){DG.fail('frame',e)}DG.frame(now,(now-t0)/1000)}
window.__ms=()=>{if(!S.running)return 'theme';if(S.won||(window.F&&F.finale===2))return 'victory';const b=window.F&&F.boss;if(b&&b.fin&&b.state!=='dead')return 'final';if((b&&b.state!=='dead')||(apep.active&&apep.state!=='dead')||fen.active)return 'battle';return 'cruise'};
window.__M={startFree:()=>startGame('free'),startCamp:()=>startGame('camp'),fen,fenWake,fenDie,nextLevel,setupSeals,LV,get LVI(){return LVI},sealBreak,apepDie,apepKillSeg,S,H,A,apep,seals,update,frame,scene,camera,THREE,planet,shatterPlanet,heroRoot,get mixer(){return mixer},playAct,acts,fire,apepWake,keys,burst,renderer,composer,comic,TESTSTART(){S.running=true;$('start').style.display='none';$('hud').classList.add('on')}};
uiWarm();
(async()=>{try{await loadHero()}catch(e){$('loadt').textContent='Błąd ładowania: '+(e&&e.message||e);throw e}
  $('load').style.opacity=0;setTimeout(()=>$('load').style.display='none',700);
  if(!window.__NORAF)renderer.setAnimationLoop(frame)})();
