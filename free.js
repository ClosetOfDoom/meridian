/* WOLNY LOT: planety z grawitacją i lądowaniem, czarne dziury, bestie. Ładowany leniwie z game.js (window.G). */
import {cosmos} from './motion/cosmos.js';
import {perform,leviathan} from './motion/actors.js';
import {orbits} from './motion/orbits.js';
import {solar,ribbon,entry} from './motion/helios.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {makeAstralArcher} from './motion/astral-action.js';
import {DLG} from './dialogues.js';

export function init(G){
const {THREE,scene,camera,composer,H,S,keys,fwd,up,right,T1,T2,T3,rnd,clamp,lerp,fbm,heroRoot,ring,emit,burst,flash,msg,hurt,SFX,planets2,seals,shots,lock,gl,$}=G;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const F={landed:null,act:'Walking',ts:.05};
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/* --- wyłącz elementy kampanii --- */
G.planet().visible=false;planets2.forEach(m=>m.visible=false);
seals.forEach(q=>{q.alive=false;q.g.visible=false});
for(const o of G.asts())o.alive=false;
S.phase='free';S.sealsTotal=99;S.seals=0;S.slow=1;
$('boss').style.display='none';$('oa').textContent='';$('ob').textContent='';
H.gv=V();

/* --- planety --- */
const ICE=['#1c3b63','#3f86c4','#9fdcf0','#eaf8ff','#ffffff'],DESERT=['#6b2f1a','#a8501f','#d98a2b','#f0b84a','#ffd98a'],GREEN=['#12351f','#1f7a3b','#5ac45a','#d6f58a','#f1f7c8'];
const defs=[
  {n:'ZIELONA',R:3000,c:[0,-600,-9000],pal:GREEN,seed:11,g:90,atm:0x7fe0ff,seaQ:.3,cloud:'#ffffff'},
  {n:'LODOWA',R:2400,c:[11000,1500,-12000],pal:ICE,seed:21,g:60,atm:0xcfeeff,seaQ:.18,water:'#8fd8f5',deep:'#5fb0e0',rock:'#5d7690',cloud:'#e8f6ff'},
  {n:'PIASKOWA',R:4000,c:[-13000,-400,-5000],pal:DESERT,seed:3,g:120,atm:0xffc27a,rock:'#6b3a22',snow:'#ffd9a0',cloud:'#ffd8a8'}];
const AMP=.03,FRQ=2.2;
function tH(b,d,raw){const o=b.o,n=fbm(d.x*FRQ+o,d.y*FRQ+o,d.z*FRQ+o,5);
  const mm=sm(.02,.3,fbm(d.x*1.1+o*.3,d.y*1.1,d.z*1.1+o,2)),rg=1-Math.abs(fbm(d.x*3.4+o,d.y*3.4+o*.5,d.z*3.4,3)*2.4);
  let h=n*AMP+mm*Math.max(0,rg)*Math.max(0,rg)*AMP*2.4;h+=fbm(d.x*14+o,d.y*14,d.z*14+o,2)*AMP*.12;
  if(!raw&&b.sea!==undefined&&h<b.sea)h=b.sea;return h}
const heightAt=(b,d)=>b.R*(1+tH(b,d));
function cutify(mat,U,bo){const base=bo!==undefined?bo:mat.onBeforeCompile;mat.__base=base;mat.onBeforeCompile=sh=>{if(base&&base!==Object.getPrototypeOf(mat).onBeforeCompile)base(sh);sh.uniforms.uCut=U;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvCW=(modelMatrix*wq).xyz;}');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;uniform vec4 uCut;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(dot(vCW,uCut.xyz)+uCut.w<0.)discard;')};mat.needsUpdate=true;return mat}
const NOISE_GLSL=`float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function mkWater(b){const U=b.cutU;return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uCut:U,uSh:{value:new THREE.Color(b.water||'#35b6d4')},uDp:{value:new THREE.Color(b.deep||'#0e4a8c')},uSun:{value:G.sunDir.clone()}},
  vertexShader:'varying vec3 vW,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uT;uniform vec4 uCut;uniform vec3 uSh,uDp,uSun;varying vec3 vW,vL;
${NOISE_GLSL}
void main(){if(dot(vW,uCut.xyz)+uCut.w<0.)discard;
 vec3 N=normalize(vL);vec3 q=vL*.045+vec3(uT*.12,0.,uT*.07);float e=.35;
 float c0=vn(q)+vn(q*2.3)*.5;vec3 g=vec3(vn(q+vec3(e,0,0))+vn(q*2.3+vec3(e,0,0))*.5-c0,vn(q+vec3(0,e,0))+vn(q*2.3+vec3(0,e,0))*.5-c0,vn(q+vec3(0,0,e))+vn(q*2.3+vec3(0,0,e))*.5-c0);
 g-=N*dot(g,N);vec3 Np=normalize(N-g*.9);
 vec3 V=normalize(cameraPosition-vW);vec3 L=normalize(uSun);
 float fr=pow(1.-max(dot(Np,V),0.),3.);float df=clamp(dot(N,L)*.7+.35,.18,1.);
 vec3 col=mix(uDp,uSh,clamp(fr*.9+.4+c0*.12,0.,1.));
 vec3 Hh=normalize(L+V);float sp=pow(max(dot(Np,Hh),0.),120.);sp=step(.5,sp)*1.3;
 float sp2=step(.86,vn(vL*.33+vec3(uT*.9)))*.35*df;
 col=col*df+vec3(1.,.95,.8)*(sp+sp2)*df;
 gl_FragColor=vec4(col,clamp(.62+fr*.3,0.,.95));}`})}
function mkP(b){
  const R=b.R,o=b.o=b.seed*17.3,g=new THREE.SphereGeometry(R,b.seg?b.seg[0]:320,b.seg?b.seg[1]:200),p=g.attributes.position,c=new Float32Array(p.count*3),v=V();
  const cols=b.pal.map(h=>new THREE.Color(h));
  if(b.seaQ!==undefined){const hs=[];const dd=V();let s2=b.seed*131;for(let i=0;i<3000;i++){s2=(s2*16807)%2147483647;const z=s2/2147483647*2-1;s2=(s2*16807)%2147483647;const a2=s2/2147483647*6.283,r=Math.sqrt(1-z*z);dd.set(r*Math.cos(a2),z,r*Math.sin(a2));const sv=b.sea;b.sea=undefined;hs.push(tH(b,dd));b.sea=sv}hs.sort((x,y)=>x-y);b.sea=hs[Math.floor(hs.length*b.seaQ)]}
  const water=new THREE.Color(b.water||'#1d6fb8'),deep=new THREE.Color(b.deep||'#0f3f80'),rock=new THREE.Color(b.rock||'#8d9189'),snow=new THREE.Color(b.snow||'#f4fbff');
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();
    const h=tH(b,v),hr=tH(b,v,true);let hm=h;if(b.sea!==undefined&&hr<b.sea)hm=b.sea-(b.sea-hr)*.85;const d=1+hm;p.setXYZ(i,v.x*R*d,v.y*R*d,v.z*R*d);
    const m=fbm(v.x*5+b.o,v.y*5,v.z*5,3),n=fbm(v.x*FRQ+o,v.y*FRQ+o,v.z*FRQ+o,5);
    let col;
    if(b.sea!==undefined&&hr<b.sea){const dep=clamp((b.sea-hr)/(AMP*.3),0,1);col=cols[cols.length-2].clone().lerp(water,clamp(dep*7,0,1)).lerp(deep,sm(.08,1,dep)*.85)}
    else if(b.sea!==undefined&&h<b.sea+AMP*.12){col=cols[cols.length-2].clone().lerp(water,.35)}
    else{const t=clamp(n*1.25+.36+m*.22,0,.999)*cols.length;col=cols[Math.floor(t)].clone();
      const mt=sm(AMP*1.25,AMP*2.1,h);if(mt>0){col.lerp(rock,mt*.8);col.lerp(snow,sm(AMP*2.4,AMP*3.3,h))}}
    c[i*3]=col.r*.66;c[i*3+1]=col.g*.66;c[i*3+2]=col.b*.66}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();
  const mat=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:G.toonGrad});
  mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vLP;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <color_fragment>',`#include <color_fragment>
{float d=length(vCameraPos0);}`.replace('{float d=length(vCameraPos0);}',`{float a=vn(vLP*.02),b2=vn(vLP*.11),c2=vn(vLP*.6),e=vn(vLP*2.6);float st=vn(vec3(vLP.x*.9,vLP.y*.9,vLP.z*.9)+vec3(c2*3.));
 float k=.5+.5*a*.6+.28*b2+.22*c2+.16*e;diffuseColor.rgb*=k;diffuseColor.rgb*=.9+.2*smoothstep(.35,.75,st);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,1.03,.92),smoothstep(.45,.8,b2)*.3);}`))};
  b.cutU={value:new THREE.Vector4(0,0,0,1)};cutify(mat,b.cutU);
  const mesh=new THREE.Mesh(g,mat);
  if(b.sea!==undefined){const wm=new THREE.Mesh(new THREE.SphereGeometry(R*(1+b.sea),256,160),mkWater(b));wm.renderOrder=.5;mesh.add(wm);b.wm=wm}
  const atm=new THREE.Mesh(new THREE.SphereGeometry(R*1.07,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{col:{value:new THREE.Color(b.atm)},uF:{value:1}},
    vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 col;uniform float uF;varying vec3 vN,vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.)*uF;gl_FragColor=vec4(col*f*.9,f);}'}));
  mesh.add(atm);b.atmM=atm;
  if(b.cloud){const cl=new THREE.Mesh(new THREE.SphereGeometry(R*1.115,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0},uC:{value:new THREE.Color(b.cloud)},uO:{value:o},uCut:b.cutU,uF:{value:1}},
    vertexShader:'varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uT,uO,uF;uniform vec3 uC;uniform vec4 uCut;varying vec3 vP,vW;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){if(dot(vW,uCut.xyz)+uCut.w<0.)discard;vec3 q=normalize(vP)*3.2+vec3(uO,uT*.02,0.);float n=vn(q)*.55+vn(q*2.1)*.3+vn(q*4.4)*.15;float a=smoothstep(.6,.76,n);a=floor(a*3.+.5)/3.;gl_FragColor=vec4(uC*(.8+.2*a),a*.5*uF);}`}));
    cl.renderOrder=1;mesh.add(cl);b.cl=cl}
  mesh.position.set(...b.c);scene.add(mesh);b.mesh=mesh;b.ctr=V(...b.c);return b}
defs.forEach(mkP);
F.planets=defs;F.orbits=F.orbits||orbits(G,defs);F.cosmos=F.cosmos||cosmos(G,F);F.tH=tH;F.heightAt=heightAt;

/* --- czarne dziury --- */
const diskMat=(inner,outer,bright)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uI:{value:inner/outer},uB:{value:bright}},
  vertexShader:'varying vec2 vP;uniform float uI;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,uI,uB;varying vec2 vP;
  void main(){float Ro=${outer.toFixed(1)};float r=length(vP)/Ro;float a=atan(vP.y,vP.x);
   float sw=a+2.2/(r+.05)-uT*(1.6/(r+.1));
   float b=.5+.5*sin(sw*4.)*.6+.5*sin(sw*9.+r*20.)*.25;
   float d=smoothstep(uI,uI+.05,r)*(1.-smoothstep(.62,1.,r));
   vec3 hot=mix(vec3(1.,.97,.85),vec3(1.,.5,.12),smoothstep(uI,.5,r));hot=mix(hot,vec3(.55,.18,.7),smoothstep(.45,1.,r));
   float dop=.65+.55*cos(a-.6);
   gl_FragColor=vec4(hot*d*(.45+b)*dop*uB,d*.9);}`});
function mkBH(b){
  const g=new THREE.Group();g.position.set(...b.c);g.rotation.set(b.tilt,0,b.tilt*.6);scene.add(g);b.g=g;b.ctr=V(...b.c);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(b.Rs,48,32),new THREE.MeshBasicMaterial({color:0x000000})));
  const Ro=b.Rs*5.6,disk=new THREE.Mesh(new THREE.RingGeometry(b.Rs*1.55,Ro,128,1),diskMat(b.Rs*1.55,Ro,.8));disk.rotation.x=-Math.PI/2;g.add(disk);b.disk=disk;
  const pr=new THREE.Mesh(new THREE.TorusGeometry(b.Rs*1.08,b.Rs*.018,12,128),new THREE.MeshBasicMaterial({color:0xffe9c0,blending:THREE.AdditiveBlending,transparent:true,opacity:.9}));
  g.add(pr);b.pr=pr;
  const halo=new THREE.Mesh(new THREE.RingGeometry(b.Rs*1.06,b.Rs*1.9,96,1),diskMat(b.Rs*1.06,b.Rs*1.9,.7));scene.add(halo);b.halo=halo;halo.position.copy(b.ctr);
  b.u=V(1,0,0).applyEuler(g.rotation);b.v=V(0,0,1).applyEuler(g.rotation);b.ax=V(0,1,0).applyEuler(g.rotation);return b}
const bhs=[{n:'WRATA',Rs:150,c:[2800,300,4200],tilt:.28},{n:'PASZCZA',Rs:220,c:[-3600,900,5600],tilt:-.34}].map(mkBH);
F.bhs=bhs;const BHK=2080;

/* --- soczewkowanie grawitacyjne (post) --- */
const lens=new ShaderPass({uniforms:{tDiffuse:{value:null},uC:{value:[new THREE.Vector2(),new THREE.Vector2()]},uR:{value:[0,0]},uAsp:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uC[2];uniform float uR[2];uniform float uAsp;varying vec2 vUv;
  void main(){vec2 uv=vUv;for(int i=0;i<2;i++){float R=uR[i];if(R>0.){vec2 d=(uv-uC[i])*vec2(uAsp,1.);float r=length(d);float m=min(R*R/(r+R*.35),r*1.6);uv-=d/max(r,1e-4)*m/vec2(uAsp,1.);}}
   gl_FragColor=texture2D(tDiffuse,uv);}`});
composer.insertPass(lens,2);

/* --- bestie --- */
const LEN=1;let beastTpl=null,beastTplLen=1;
function bendify(mat,zmin,zlen,uni){mat.onBeforeCompile=sh=>{sh.uniforms.uT=uni.uT;sh.uniforms.uAmp=uni.uAmp;sh.uniforms.uZ=uni.uZ;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uAmp;uniform vec2 uZ;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat bt=clamp((transformed.z-uZ.x)/uZ.y,0.,1.);float bw=(1.-bt);transformed.x+=sin(bt*7.-uT*3.2)*uAmp*uZ.y*(.04+.14*bw);transformed.y+=sin(bt*5.-uT*2.1+1.3)*uAmp*uZ.y*.05*bw;')}}
function placeholder(){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0x14081f,roughness:.6,emissive:0x4a1a7a,emissiveIntensity:.5});
  for(let i=0;i<16;i++){const r=.075*(1-i/20)+.012;const s=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);s.position.z=-.5+i*.065;g.add(s)}
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:0xff2a9a}));eye.position.set(.04,.04,.48);g.add(eye);return {g,len:1.1,zmin:-.55,zlen:1.1}}
const bendU={uT:{value:0},uAmp:{value:1},uZ:{value:new THREE.Vector2(-.5,1)}};
function loadBeast(){return new Promise(res=>{gl.load('assets/leviathan.glb',gt=>{const m=gt.scene;
  m.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;o.material.envMapIntensity=.8;o.material.emissive=new THREE.Color(0xff2a9a);o.material.emissiveIntensity=0}});
  const bb=new THREE.Box3().setFromObject(m),sz=bb.getSize(V()),ct=bb.getCenter(V());
  const pv=new THREE.Group();m.position.sub(ct);pv.add(m);pv.scale.setScalar(1/sz.z);
  const w=new THREE.Group();w.add(pv);res({g:w,len:1,zmin:-.5,zlen:1,anims:gt.animations,skinned:true})},undefined,()=>res(placeholder()))})}
const beasts=[];
/* Stellar Light (Q): aura światła, ogłusza i pali wrogów, oswaja nieskrzywdzone bestie */
F.sl=100;F.slOn=false;const SLR=650;
const slLight=new THREE.PointLight(0xffe2a8,0,5500,.8);scene.add(slLight);
const slOrb={visible:false,position:V(),scale:{setScalar(){}},material:{uniforms:{k:{value:0}}}};
const SUN=(()=>{const mk=(n,draw)=>{const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
 const glow=mk(256,(x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,252,225,1)');g.addColorStop(.12,'rgba(255,238,170,.95)');g.addColorStop(.35,'rgba(255,180,60,.5)');g.addColorStop(.7,'rgba(255,130,20,.16)');g.addColorStop(1,'rgba(255,120,0,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
 const rays=(N,seed)=>mk(512,(x,n)=>{x.translate(n/2,n/2);let s=seed;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let i=0;i<N;i++){const a=i/N*6.2832+r()*.1,L=n*(.28+.22*r()),w=.045+.05*r();x.save();x.rotate(a);const g=x.createLinearGradient(0,0,L,0);g.addColorStop(0,'rgba(255,214,110,.9)');g.addColorStop(.5,'rgba(255,168,40,.45)');g.addColorStop(1,'rgba(255,120,10,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-n*w*.5);x.lineTo(L,0);x.lineTo(0,n*w*.5);x.closePath();x.fill();x.restore()}
  const g=x.createRadialGradient(0,0,0,0,0,n*.2);g.addColorStop(0,'rgba(255,250,220,.9)');g.addColorStop(1,'rgba(255,200,90,0)');x.fillStyle=g;x.fillRect(-n/2,-n/2,n,n)});
 const sp=(t,o)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:o}));s.visible=false;s.renderOrder=5;scene.add(s);return s};
 return {core:sp(glow,1),halo:sp(glow,.5),r1:sp(rays(16,11),.9),r2:sp(rays(11,29),.7),k:0}})();
const SPR={p:V(),init:false,a:0,cd:.4,bolts:[],tg:null};
function spiritTarget(){let best=null,bd=2600;
  for(const be of beasts){if(!beastOK(be)||!(be.angry||be.boss||be.state==='lunge'||be.state==='tele'))continue;const d=be.pos.distanceTo(H.pos)-be.L*.3;if(d<bd){bd=d;best={k:'b',o:be,p:be.pos}}}
  for(const e of ships){if(!e.m.visible)continue;const d=e.m.position.distanceTo(H.pos);if(d<bd){bd=d;best={k:'s',o:e,p:e.m.position}}}return best}
function sunUpdate(dt,on){const S2=SUN;S2.k=lerp(S2.k,on?1:0,clamp(dt*(on?4:3),0,1));const k=S2.k,vis=k>.01;
  for(const q of [S2.core,S2.halo,S2.r1,S2.r2])q.visible=vis;
  if(!vis){slLight.intensity=0;for(const b of SPR.bolts){scene.remove(b.s);b.s.material.dispose()}SPR.bolts.length=0;SPR.init=false;return}
  texInit();const gs=Math.max(1,S.grow||1);SPR.a+=dt*(1.6+(SPR.tg?1.3:0));
  const a=SPR.a;T2.copy(H.pos).addScaledVector(up,(17+Math.sin(S.t*2.3)*4)*gs).addScaledVector(right,Math.cos(a)*38*gs).addScaledVector(fwd,Math.sin(a)*38*gs);
  SPR.tg=on?spiritTarget():null;
  if(SPR.tg){T3.copy(SPR.tg.p).sub(H.pos).normalize();T2.addScaledVector(T3,36*gs)}
  if(!SPR.init){SPR.p.copy(T2);SPR.init=true}else SPR.p.lerp(T2,1-Math.exp(-9*dt));
  const p=SPR.p,fl=1+Math.sin(S.t*13)*.06+Math.sin(S.t*5.3)*.05;
  for(const q of [S2.core,S2.halo,S2.r1,S2.r2])q.position.copy(p);
  {const cd=Math.min(1,camera.position.distanceTo(p)/90),z=gs*cd;S2.core.scale.setScalar(5*z*k*fl);S2.halo.scale.setScalar(13*z*k*fl);S2.r1.scale.setScalar(24*z*k);S2.r2.scale.setScalar(17*z*k)}
  S2.r1.material.rotation+=dt*.9;S2.r2.material.rotation-=dt*.6;
  S2.core.material.opacity=.9*k;S2.halo.material.opacity=.28*k;S2.r1.material.opacity=.42*k;S2.r2.material.opacity=.3*k;
  slLight.position.copy(p);slLight.intensity=lerp(slLight.intensity,SPR_I*.6*gs*k*fl,clamp(dt*6,0,1));
  if(Math.random()<.6)for(let i=0;i<1;i++)emit(p.x+rnd(-4,4)*gs,p.y+rnd(-4,4)*gs,p.z+rnd(-4,4)*gs,rnd(-40,40),rnd(-40,40),rnd(-40,40),rnd(.4,.9),(1.2+rnd(0,1.2))*gs,i?0xfff2c0:0xffb43a,.7);
  // walka: samonaprowadzające kule słońca
  SPR.cd-=dt;
  if(SPR.tg&&SPR.cd<=0){SPR.cd=SPR.tg.k==='b'&&SPR.tg.o.boss?.38:.55;const sp=new THREE.Sprite(sprMat(TX.glow,{color:0xffe08a}));sp.scale.setScalar(24*gs);sp.renderOrder=6;sp.position.copy(p);scene.add(sp);
    T3.copy(SPR.tg.p).sub(p).normalize();SPR.bolts.push({s:sp,v:T3.clone().multiplyScalar(900).add(V(rnd(-250,250),rnd(-250,250),rnd(-250,250))),tg:SPR.tg,t:0});burst(p,6,120,.4,4,0xffe08a)}
  for(let i=SPR.bolts.length-1;i>=0;i--){const b=SPR.bolts[i];b.t+=dt;const tp=b.tg.p,live=b.tg.k==='b'?beastOK(b.tg.o):b.tg.o.m.visible;
    if(live){T3.copy(tp).sub(b.s.position);const d=T3.length();T3.multiplyScalar(1/Math.max(d,1));b.v.lerp(T3.multiplyScalar(1900),clamp(dt*6,0,1));
      const rad=b.tg.k==='b'?b.tg.o.L*.3+20:b.tg.o.m.scale.x*1.1+20;
      if(d<rad){if(b.tg.k==='b')hitBeast(b.tg.o,b.tg.o.boss?1.1:2.4,b.s.position);else hitShip(b.tg.o,3,b.s.position);burst(b.s.position,16,220,.5,6,0xffd070);b.t=99}}
    b.s.position.addScaledVector(b.v,dt);emit(b.s.position.x,b.s.position.y,b.s.position.z,rnd(-30,30),rnd(-30,30),rnd(-30,30),.35,5*gs,0xffc450,.8);
    if(b.t>2.6){scene.remove(b.s);b.s.material.dispose();SPR.bolts.splice(i,1)}}}
F.SPR=SPR;const SPR_I=14;
const lanternLight=new THREE.PointLight(0xc89aff,0,1800,1.2);scene.add(lanternLight);
function makeBeast(bh,L,hp){const tpl=beastTpl;const g=tpl.skinned?skClone(tpl.g):tpl.g.clone(true);g.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.material=o.material.clone();if(!tpl.skinned)bendify(o.material,0,0,bendU)}});
    let mx=null,acts={};if(tpl.skinned&&tpl.anims.length){mx=new THREE.AnimationMixer(g);for(const c of tpl.anims){const a=mx.clipAction(c);a.setLoop(THREE.LoopRepeat);acts[c.name]=a}acts.Idle&&acts.Idle.play()}
    g.scale.setScalar(L);g.visible=false;scene.add(g);
    const eyeMats=[];g.traverse(o=>{if((o.isMesh||o.isSkinnedMesh)&&o.material.emissive)eyeMats.push(o.material)});
    const be={bh,g,L,hp,max:hp,state:'hidden',t:0,a:rnd(0,6),pos:V(),vel:V(),tgt:V(),fwdv:V(0,0,1),rad:1.1,sc:0,dead:0,mats:eyeMats,rest:rnd(3,5),mx,acts,cur:'Idle'};beasts.push(be);return be}
async function mkBeasts(){const tpl=await loadBeast();beastTpl=tpl;
  for(const [i,b] of bhs.entries())makeBeast(b,i?560:400,8)}
mkBeasts();
F.beasts=beasts;
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion();
function beastUpdate(be,dt){const b=be.bh,hd=H.pos.distanceTo(b.ctr);const Rs=b.Rs;be.t+=dt;
  if(be.boss&&be.state!=='dead'&&hd>Rs*3.2&&be.state!=='emerge')b.ctr.addScaledVector(T0.copy(H.pos).sub(b.ctr).normalize(),Math.min(hd-Rs*3.2,230*dt));
  if(be.mx)leviathan(be,dt);
  if(be.g.visible&&be.state!=='hidden'&&be.state!=='dead'&&be.fwdv){for(let k=0;k<3;k++){const u=rnd(-.5,.5);const col=be.state==='tamed'?0xe8d0ff:(be.angry?0xff3aa0:(Math.random()<.5?0x9a4aff:0x5a1a9a));emit(be.pos.x+be.fwdv.x*be.L*u+rnd(-1,1)*be.L*.06,be.pos.y+be.fwdv.y*be.L*u+rnd(-1,1)*be.L*.06,be.pos.z+be.fwdv.z*be.L*u+rnd(-1,1)*be.L*.06,rnd(-12,12),rnd(8,30),rnd(-12,12),rnd(.9,1.8),rnd(3,7)*(be.sc||1),col,.5)}}
  const inAura=F.slOn&&be.pos.distanceTo(H.pos)<SLR+be.L*.3&&be.state!=='hidden'&&be.state!=='dead'&&be.sc>.4;
  if(be.state==='tamed'){tamedUpdate(be,dt);return}
  if(inAura){
    if(!be.angry){be.trust=Math.min(1,(be.trust||0)+dt/6);be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.5+be.trust,dt*3));
      if(be.state==='tele'||be.state==='lunge'){be.state='circle';be.t=0}
      if(be.trust>=1){be.state='tamed';be.t=0;SFX.win();flash(.3,'#e8d0ff');burst(be.pos,80,260,1.2,10,0xe8d0ff);return}}
    else if(!be.boss){be.stun=Math.max(be.stun||0,.6);be.hp-=dt*.9;if(Math.random()<.7)burst(T0.copy(be.pos).add(T1.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(be.L*.3)),1,40,.7,7,0xff8a2a);
      if(be.hp<=0){beastDie(be);return}}}
  else if(!be.angry&&be.trust>0)be.trust=Math.max(0,be.trust-dt*.12);
  if((be.stun||0)>0){be.stun-=dt;be.mats.forEach(m=>m.emissiveIntensity=.8+Math.sin(S.t*40)*.5);be.g.position.copy(be.pos);return}
  if(be.state==='dead'){be.dead-=dt;if(be.dead<=0){be.hp=be.max;be.state='hidden';be.sc=0;be.g.visible=false}return}
  if(be.state==='hidden'){if(hd<Rs*8&&!S.over){be.state='emerge';be.t=0;be.rad=1.1;SFX.roar();be.g.visible=true}return}
  const circleR=Rs*3.4;
  const orbit=(r,adv)=>{be.a+=adv*dt;const A=be.a;return be.pos.copy(b.ctr).addScaledVector(b.u,Math.cos(A)*r).addScaledVector(b.v,Math.sin(A)*r).addScaledVector(b.ax,Math.sin(A*2+be.t*.3)*Rs*.35)};
  const prev=T0.copy(be.pos);
  if(be.state==='emerge'){const k=sm(0,3,be.t);be.rad=lerp(1.1,3.4,k);be.sc=k;orbit(Rs*be.rad,.5);if(be.t>3){be.state='circle';be.t=0}}
  else if(be.state==='circle'){be.sc=1;orbit(circleR,.55*(Rs<200?1:.8));
    if(hd>Rs*11&&!be.boss){be.state='sink';be.t=0}
    else if(be.t>be.rest&&hd<Rs*(be.boss?14:8.5)&&hd>Rs*1.2){be.state='tele';be.t=0;be.tgt.copy(H.pos);SFX.roar();}}
  else if(be.state==='sink'){be.sc=1-sm(0,2.5,be.t);orbit(lerp(circleR,Rs*1.1,sm(0,2.5,be.t)),.5);if(be.t>2.5){be.state='hidden';be.g.visible=false}}
  else if(be.state==='tele'){be.tgt.lerp(H.pos,dt*3);T1.copy(be.tgt).sub(be.pos);T1.normalize();be.fwdv.lerp(T1,clamp(dt*4,0,1));
    be.pos.addScaledVector(T1,-30*dt);S.shake=Math.max(S.shake,.12);const pulse=.5+.5*Math.sin(be.t*20);be.mats.forEach(m=>m.emissiveIntensity=.4+pulse*1.1);
    if(be.t>1.25){be.state='lunge';be.t=0;be.vel.copy(T1).multiplyScalar(be.boss?1050:620);SFX.dive&&SFX.dive()}}
  else if(be.state==='lunge'){be.pos.addScaledVector(be.vel,dt);be.fwdv.copy(be.vel).normalize();
    const head=T1.copy(be.fwdv).multiplyScalar(be.L*.32).add(be.pos);
    if(head.distanceTo(H.pos)<be.L*.16+10||be.pos.distanceTo(H.pos)<be.L*.22){hurt(be.boss?38:22);H.gv.addScaledVector(be.fwdv,be.boss?320:160);burst(H.pos,40,200,.8,7,0xff3aa0);be.state='recover';be.t=0}
    else if(be.t>1.5||be.pos.distanceTo(b.ctr)<Rs*1.3){be.state='recover';be.t=0}}
  else if(be.state==='recover'){be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,0,dt*2));
    T1.copy(b.ctr).addScaledVector(b.u,Math.cos(be.a)*circleR).addScaledVector(b.v,Math.sin(be.a)*circleR);be.pos.lerp(T1,clamp(dt*1.4,0,1));be.fwdv.lerp(T2.copy(T1).sub(be.pos).normalize(),clamp(dt*3,0,1));if(be.t>2.4){be.state='circle';be.t=0;be.rest=be.boss?rnd(1.1,2):rnd(2.5,4.5)}}
  if(be.state==='emerge'||be.state==='circle'||be.state==='sink'){const v=T2.copy(be.pos).sub(prev);if(v.lengthSq()>1e-6){v.normalize();be.fwdv.lerp(v,clamp(dt*5,0,1))}be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.12,dt*3))}
  // orientacja + skala
  be.g.position.copy(be.pos);tmpM.lookAt(V(),T2.copy(be.fwdv).multiplyScalar(-1),V(0,1,0));be.g.quaternion.setFromRotationMatrix(tmpM);
  const breath=1+Math.sin(S.t*2.2+be.a)*.025+(be.state==='tele'?Math.sin(be.t*24)*.05:0);
  be.g.scale.setScalar(be.L*Math.max(.001,be.sc)*breath);be.g.visible=be.sc>.01;
  /* falowanie ciała: fala biegnąca wzdłuż kręgosłupa (nakładka na klip), amplituda rośnie z prędkością */
  if(be.mx&&be.g.visible){if(!be.spine){be.spine=[];be.g.traverse(o=>{if(o.isBone){const m=/^Spine(\d+)$/.exec(o.name);if(m)be.spine[+m[1]]=o}})}
    const mv=Math.min(1,be.pos.distanceTo(be.pp||be.pos)/Math.max(1e-3,dt)/(be.L*.35));be.pp=(be.pp||V()).copy(be.pos);be.mvK=lerp(be.mvK||0,be.state==='lunge'?1.3:mv,clamp(dt*3,0,1));
    const A=.05+.07*be.mvK,w=(be.state==='lunge'?9:4)+be.mvK*2;be.ph=(be.ph||0)+dt*w;
    for(let i=0;i<be.spine.length;i++){const b2=be.spine[i];if(!b2)continue;tmpQ.setFromAxisAngle(AX_Z,A*Math.sin(be.ph-i*.5)*(.6+.4*(i/25)));b2.quaternion.multiply(tmpQ)}}
  /* solidne ciało: kapsuła wzdłuż bestii, bohater nie przenika */
  if(be.g.visible&&be.sc>.4&&be.state!=='dead'&&!S.over&&be.fwdv){const a=T0.copy(be.pos).addScaledVector(be.fwdv,-be.L*.5*be.sc),bb=T1.copy(be.pos).addScaledVector(be.fwdv,be.L*.4*be.sc),ab=T2.copy(bb).sub(a),t=clamp(T3.copy(H.pos).sub(a).dot(ab)/Math.max(1e-6,ab.lengthSq()),0,1);
    const c=a.addScaledVector(ab,t),n=T3.copy(H.pos).sub(c),d=n.length(),r=be.L*.11*be.sc+8;
    if(d<r&&d>1e-4){n.multiplyScalar(1/d);H.pos.addScaledVector(n,r-d);const vi=H.gv.dot(n);if(vi<0)H.gv.addScaledVector(n,-vi);H.spd*=.85;S.shake=Math.max(S.shake,.15)}}}
const T0=V(),AX_Z=V(0,0,1);
function tamedUpdate(be,dt){be.sc=lerp(be.sc,.62,dt*1.5);const L=be.L*.62;
  T1.set(0,0,0).addScaledVector(fwd,-L*.55).addScaledVector(right,L*.62).addScaledVector(up,L*.3).add(H.pos);
  if(F.landed)T1.addScaledVector(up,L*.4);
  be.pos.lerp(T1,clamp(dt*1.3,0,1));be.fwdv.lerp(T2.copy(fwd).addScaledVector(right,-.15).normalize(),clamp(dt*2,0,1));
  tmpM.lookAt(V(),T2.copy(be.fwdv).multiplyScalar(-1),V(0,1,0));be.g.quaternion.setFromRotationMatrix(tmpM);be.g.position.copy(be.pos);
  be.g.scale.setScalar(be.L*be.sc*(1+Math.sin(S.t*2.4)*.03));be.g.visible=true;
  be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.55+Math.sin(S.t*2)*.15,dt*3));
  S.hp=Math.min(100,S.hp+2.2*dt);be.lamp=true;
  lanternLight.position.copy(be.pos).addScaledVector(be.fwdv,be.L*.3);lanternLight.intensity=lerp(lanternLight.intensity,3.2,dt*2)}
function beastDie(be){if(be.boss){be.state='dead';be.g.visible=false;scene.remove(be.g);const i=beasts.indexOf(be);if(i>=0)beasts.splice(i,1);F.boss=null;$('boss').style.display='none';F.res+=700;if(be.fin)setTimeout(victory,1800);burst(be.pos,300,900,2,30,0xff3aa0);burst(be.pos,200,700,1.8,22,0xffd070);burst(be.pos,120,500,1.5,16,0xffffff);flash(.7,'#ffd0f0');S.shake=1.4;SFX.win&&SFX.win();return}F.res+=60;be.state='dead';be.dead=50;be.g.visible=false;burst(be.pos,160,420,1.6,16,0xff3aa0);burst(be.pos,100,300,1.4,12,0x9a4aff);flash(.4,'#ff6ad0');S.shake=.8;SFX.win();msg('Bestia pokonana','Wróci, gdy wszystko ucichnie')}

/* --- fizyka --- */
const acc=V();
function respawn(){F.landed=null;H.pos.set(0,150,300);H.gv.set(0,0,0);H.q.setFromAxisAngle(V(0,1,0),Math.PI);H.spd=110;S.hover=false;ring.visible=true;heroRoot.scale.setScalar(G.hscale);S.slow=1}
F.respawn=respawn;respawn();
function land(b,dir){const vel=T1.copy(fwd).multiplyScalar(H.spd).add(H.gv),vin=-vel.dot(dir);
  F.landed=b;F.lq=(F.lq||new THREE.Quaternion()).copy(H.q);F.lb=0;F.lp=(F.lp||V()).copy(H.pos);H.spd=0;H.gv.set(0,0,0);S.hover=false;ring.visible=false;
  F.hd=(F.hd||V()).copy(fwd).addScaledVector(dir,-fwd.dot(dir));if(F.hd.lengthSq()<.01)F.hd.set(0,1,0).cross(dir);if(F.hd.lengthSq()<.01)F.hd.set(1,0,0);F.hd.normalize();
  F.ja=0;F.jv=0;F.spHeld=!!keys.Space;F.jcOn=false;
  if(vin>330){hurt(22);burst(H.pos,50,200,.9,7,0xffd070);flash(.2,'#ffd070');S.shake=.8}
  msg('Lądowanie',b.n);burst(H.pos,20,60,.8,5,b.atm)}
function takeoff(){const b=F.landed;if(!b)return;const n=T1.copy(H.pos).sub(b.ctr).normalize();F.landed=null;ring.visible=true;
  T2.copy(F.hd).multiplyScalar(.55).addScaledVector(n,.85).normalize();H.pos.addScaledVector(n,8);H.gv.copy(n).multiplyScalar(260);H.spd=190;F.lift=3;
  {const Z=T2.clone(),X=V().crossVectors(n,Z).normalize(),Y=V().crossVectors(Z,X);tmpM.makeBasis(X,Y,Z);H.q.setFromRotationMatrix(tmpM)}
  fwd.set(0,0,1).applyQuaternion(H.q);up.set(0,1,0).applyQuaternion(H.q);right.set(1,0,0).applyQuaternion(H.q);burst(H.pos,30,120,.7,6,0xffe0a0)}
addEventListener('keydown',e=>{if(S.mode!=='free')return;if(e.code==='KeyE'){if(F.dock)undock();else if(F.landed)takeoff();else tryDock()}});
const dz=v=>{const a=Math.abs(v);return a<.03?0:Math.sign(v)*Math.pow((a-.03)/.97,1.15)};
/* ================= RUCH NA PLANECIE / WODA / SKOK ================= */
const _n=V(),_rt=V(),_mv=V(),_d=V(),_mz=V(),_ad=V(),_cd=V(),_ap=V(),_p1=V(),_p2=V();
F.swim=0;F.cp=0;F.jc=0;F.jcOn=false;F.spHeld=false;F.swimRx=0;F.swimDy=0;F.myaw=0;F.megaT=0;

// ===== krater po mega skoku =====
const craters=[];
function mkCrater(b,n,p){const gs=Math.max(1,S.grow||1);const R=(22+46*p)*gs;const g=new THREE.Group();
  const surf=b.ctr.clone().addScaledVector(n,heightAt(b,n)+.6);g.position.copy(surf);g.quaternion.setFromUnitVectors(V(0,0,1),n);
  const mk=(geo,col,o)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));g.add(m);return m};
  const bowl=mk(new THREE.CircleGeometry(R,40),0x150d08,.8);const scorch=mk(new THREE.RingGeometry(R*.55,R*1.25,40),0x3a2412,.55);scorch.position.z=.1;
  const glow=mk(new THREE.CircleGeometry(R*.7,32),0xff7a20,.55);glow.material.blending=THREE.AdditiveBlending;glow.position.z=.2;
  const rocks=[];const rm=new THREE.MeshStandardMaterial({color:0x2a2018,roughness:1,flatShading:true});
  for(let i=0;i<16;i++){const a=i/16*6.283+Math.random()*.3,rr=R*(1.0+Math.random()*.35),sz=R*(.06+Math.random()*.1);const m=new THREE.Mesh(new THREE.IcosahedronGeometry(sz,0),rm);m.position.set(Math.cos(a)*rr,Math.sin(a)*rr,sz*.5);m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);g.add(m);rocks.push(m)}
  scene.add(g);craters.push({g,b,bowl,scorch,glow,rocks,rm,t:0,life:40});if(craters.length>14){const o=craters.shift();scene.remove(o.g)}}
function craterUpdate(dt){for(let i=craters.length-1;i>=0;i--){const c=craters[i];c.t+=dt;const k=c.t/c.life;
    c.glow.material.opacity=Math.max(0,.55*(1-c.t/3.5));const f=k>.75?Math.max(0,1-(k-.75)/.25):1;c.bowl.material.opacity=.8*f;c.scorch.material.opacity=.55*f;
    for(const r of c.rocks)r.scale.setScalar(f);c.g.visible=camera.position.distanceTo(c.g.position)<2600;
    if(k>=1||!defs.includes(c.b)){scene.remove(c.g);craters.splice(i,1)}}}
function megaJump(p){const b=F.landed;if(!b)return;const n=_n.copy(H.pos).sub(b.ctr).normalize();
  F.landed=null;ring.visible=true;S.hover=false;H.pos.addScaledVector(n,10);
  H.gv.copy(n).multiplyScalar(420+620*p);H.spd=30+90*p;F.megaT=1.2+1.4*p;F.lift=F.megaT+1.6;F.megaFly=true;
  {const Z=V().copy(n).multiplyScalar(.92).addScaledVector(F.hd,.4).normalize(),X=V().crossVectors(n,Z).normalize(),Y=V().crossVectors(Z,X);tmpM.makeBasis(X,Y,Z);H.q.setFromRotationMatrix(tmpM)}
  fwd.set(0,0,1).applyQuaternion(H.q);up.set(0,1,0).applyQuaternion(H.q);right.set(1,0,0).applyQuaternion(H.q);
  const rt=V().crossVectors(F.hd,n).normalize();
  for(let i=0;i<54;i++){const a=i/54*6.283,ca=Math.cos(a),sa=Math.sin(a);const dx=F.hd.x*ca+rt.x*sa,dy=F.hd.y*ca+rt.y*sa,dz=F.hd.z*ca+rt.z*sa;
    emit(H.pos.x+dx*6,H.pos.y+dy*6,H.pos.z+dz*6,dx*(150+p*190),dy*(150+p*190),dz*(150+p*190),.8,4.2,i%2?0xffe08a:0xffffff,1.1)}
  mkCrater(b,n,p);{const gsz=Math.max(1,S.grow||1);for(let i=0;i<40;i++){const a=rnd(0,6.283),ca=Math.cos(a),sa=Math.sin(a),up2=rnd(.4,1.6);T1.set(F.hd.x*ca+rt.x*sa,F.hd.y*ca+rt.y*sa,F.hd.z*ca+rt.z*sa);emit(H.pos.x+T1.x*10*gsz,H.pos.y+T1.y*10*gsz,H.pos.z+T1.z*10*gsz,T1.x*(90+p*150)+n.x*up2*(120+p*160),T1.y*(90+p*150)+n.y*up2*(120+p*160),T1.z*(90+p*150)+n.z*up2*(120+p*160),rnd(.8,1.6),rnd(2,5)*gsz,i%3?0x4a3a2a:0x8a7a62,.2)}}F.smash(H.pos,(40+60*p)*Math.max(1,S.grow||1),80);burst(H.pos,40,220,.8,6,0xffb060);flash(.1+.08*p,'#ffd9a0');S.shake=Math.max(S.shake,.9);
  }
function releaseJump(){if(F.jc<.2){F.jv=F.swim?44:58}else megaJump(clamp((F.jc-.2)/1.3,0,1));F.jc=0}
function walk(dt){const start=H.pos.clone();const b=F.landed;const n=_n.copy(H.pos).sub(b.ctr).normalize();
  const sg=.0021*(S.aim?.55:1);
  if(S.fdx)F.hd.applyAxisAngle(n,-S.fdx*sg);
  {const tr=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);if(tr)F.hd.applyAxisAngle(n,tr*2.2*dt)}
  F.hd.addScaledVector(n,-F.hd.dot(n)).normalize();
  const rt=_rt.copy(F.hd).cross(n);
  const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  const run=keys.ShiftLeft||keys.ShiftRight;
  let dep=-1;if(b.sea!==undefined)dep=(b.sea-tH(b,n,true))*b.R;
  const swm=dep>3.2,wasSw=F.swim>0;
  const charging=F.jcOn&&F.jc>.2;
  const sp=(swm?(run?46:28):(run?78:keys.ControlLeft?17:40)*(S.aim?.65:1))*(charging?.25:1)*(S.spdMul||1)*Math.pow(S.grow||1,.6);
  const mv=_mv.set(0,0,0).addScaledVector(F.hd,f).addScaledVector(rt,s);const moving=mv.lengthSq()>.01;
  if(moving){mv.normalize();H.pos.addScaledVector(mv,sp*dt)}
  // kolizje z obiektami 3D (nieprzenikalne)
  const col=b.col;if(col&&col.length&&!swm){const px=H.pos.x,py=H.pos.y,pz=H.pos.z;
    for(let i=0;i<col.length;i+=5){const dx=px-col[i],dy=py-col[i+1],dz=pz-col[i+2],rr=col[i+3]+1.7*(S.grow||1),hh2=col[i+4];const R2=(rr+hh2)*(rr+hh2);if(dx*dx+dy*dy+dz*dz>R2)continue;
      const dn=dx*n.x+dy*n.y+dz*n.z;if(dn>hh2*.85||dn<-6)continue;
      const tx=dx-n.x*dn,ty=dy-n.y*dn,tz=dz-n.z*dn,l=Math.hypot(tx,ty,tz);
      if(l<rr){const k=(rr-l)/Math.max(l,1e-4);H.pos.x+=tx*k;H.pos.y+=ty*k;H.pos.z+=tz*k}}}
  // skok / mega skok (przytrzymaj SPACJĘ)
  const spc=!!keys.Space;
  if(spc&&!F.spHeld){F.spHeld=true;if(F.ja<.05){F.jcOn=true;F.jc=0}}
  if(!spc)F.spHeld=false;
  if(F.jcOn){if(spc)F.jc=Math.min(F.jc+dt,1.6);else{F.jcOn=false;const jc=F.jc;releaseJump();if(jc>=.2)return}}
  F.jv-=b.g*dt;F.ja+=F.jv*dt;if(F.ja<0){F.ja=0;F.jv=0}
  const d=_d.copy(H.pos).sub(b.ctr).normalize();
  let hh=heightAt(b,d);{const fr=_p2.copy(F.hd).cross(d).normalize(),rr=3.4/b.R;for(let q=0;q<4;q++){const sx=q<2?(q?1:-1):0,sy=q>=2?(q===3?1:-1):0;T1.copy(d).addScaledVector(F.hd,sy*rr).addScaledVector(fr,sx*rr).normalize();const h2=heightAt(b,T1);if(h2>hh)hh=h2}}
  if(F.gy===undefined||F.gb!==b||F.ja>.5)F.gy=hh;else F.gy=hh>F.gy?hh:lerp(F.gy,hh,clamp(dt*14,0,1));F.gb=b;hh=F.gy;
  H.pos.copy(b.ctr).addScaledVector(d,hh+1.1+F.ja);
  F.hd.addScaledVector(d,-F.hd.dot(d)).normalize();const X=_p1.copy(d).cross(F.hd);
  tmpM.makeBasis(X,d,F.hd);H.q.setFromRotationMatrix(tmpM);
  if(F.lb<1){F.lb=Math.min(1,F.lb+dt/.42);const e=F.lb*F.lb*(3-2*F.lb);H.q.copy(F.lq).slerp(H.q,e);{const gp=H.pos.clone();H.pos.lerpVectors(F.lp,gp,Math.min(1,e*1.6))}}
  fwd.copy(F.hd);up.copy(d);right.copy(X);H.yawV=0;H.pitchV=0;H.spd=0;H.boost=0;
  // woda: plusk, fale
  F.swim=swm?(moving?2:1):0;
  if(swm&&!wasSw){burst(H.pos,16,80,.7,3,0x9fd8f0);for(let i=0;i<20;i++)emit(H.pos.x,H.pos.y,H.pos.z,d.x*rnd(30,90)+rnd(-25,25),d.y*rnd(30,90)+rnd(-25,25),d.z*rnd(30,90)+rnd(-25,25),rnd(.6,1.1),rnd(1.4,2.4),0xbfe6f5,.9);S.shake=Math.max(S.shake,.25);msg('Woda',b.n)}
  if(!swm&&wasSw)burst(H.pos,12,60,.6,4,0xcfeeff);
  if(swm&&(moving||Math.random()<.08)&&(S.t-(F.wk||0)>.11)){F.wk=S.t;const ro=moving?15:7;
    for(let i=0;i<14;i++){const a=i/14*6.283,ca=Math.cos(a),sa=Math.sin(a);const dx=F.hd.x*ca+rt.x*sa,dy=F.hd.y*ca+rt.y*sa,dz=F.hd.z*ca+rt.z*sa;
      emit(H.pos.x+dx*3,H.pos.y+dy*3,H.pos.z+dz*3,dx*ro,dy*ro,dz*ro,.9,1.1,0x8fcfe8,.35)}
    if(moving)for(let i=0;i<2;i++)emit(H.pos.x-F.hd.x*5,H.pos.y-F.hd.y*5,H.pos.z-F.hd.z*5,-F.hd.x*18+rnd(-8,8)+d.x*14,-F.hd.y*18+rnd(-8,8)+d.y*14,-F.hd.z*18+rnd(-8,8)+d.z*14,.6,1.3,0xbfe6f5,.6)}
  // animacje
  const back=f<0&&s===0&&!swm;
  let tyaw=0;if(moving&&!S.aim&&!swm)tyaw=-Math.atan2(s,Math.abs(f));
  F.myaw=tyaw;
 const distance=start.sub(H.pos).projectOnPlane(d).length();
 F.stepInfo={v:moving&&F.lb>=1&&dt>0?Math.min(sp,distance/dt):0,back:f<0};
  if(swm){F.act='Fly_Forward';F.ts=moving?(run?1.15:.75):.2;F.swimRx=lerp(F.swimRx||0,moving?1.4:-1.3,clamp(dt*4,0,1));F.swimDy=lerp(F.swimDy,(moving?-.5:-.9)+Math.sin(S.t*(moving?5:1.8))*(moving?.18:.3),clamp(dt*8,0,1));F.myaw=0}
  else{F.swimRx=0;
    if(charging){F.act='Walking';F.ts=.04;const k=clamp((F.jc-.2)/1.3,0,1);F.swimDy=0;
      {const gs2=Math.max(1,S.grow||1);for(let i=0,N=1+Math.round(k*3);i<N;i++){const a=rnd(0,6.283),r=rnd(16,34)*(1.2-k*.5)*gs2,ca=Math.cos(a)*r,sa=Math.sin(a)*r;
        const x=H.pos.x+F.hd.x*ca+rt.x*sa,y=H.pos.y+F.hd.y*ca+rt.y*sa,z=H.pos.z+F.hd.z*ca+rt.z*sa;
        emit(x,y,z,(H.pos.x-x)*3.2+n.x*(30+70*k),(H.pos.y-y)*3.2+n.y*(30+70*k),(H.pos.z-z)*3.2+n.z*(30+70*k),.5,(.5+k*.5)*gs2,i%2?0xff9a30:0xffc860,.25)}
       if(Math.random()<.35+k*.5){const a=rnd(0,6.283),r=rnd(10,26)*gs2,ca=Math.cos(a)*r,sa=Math.sin(a)*r;emit(H.pos.x+F.hd.x*ca+rt.x*sa,H.pos.y+F.hd.y*ca+rt.y*sa,H.pos.z+F.hd.z*ca+rt.z*sa,n.x*(40+80*k)+rnd(-8,8),n.y*(40+80*k)+rnd(-8,8),n.z*(40+80*k)+rnd(-8,8),.6,(1+k)*gs2,0x5a4630,.4)}
       S.shake=Math.max(S.shake,.05+k*.28)}
      }
    else{F.swimDy=lerp(F.swimDy,0,clamp(dt*12,0,1));
      {const wa=F.ja>.3?'Running':(moving?(back?'Walking':'Running'):'Walking');if(wa!==F.actW){F.actW=wa;F.actT=S.t}if(wa===F.act||S.t-F.actT>.14||F.lb<1&&0)F.act=wa}
      F.ts=F.ja>.3?.25:moving?(back?-1.05:(run?1.5:.95)):.04}}
  F.alt=0}
/* ================= WALKA: Solar Blade / Cosmic Bolt / Czarna Iskra ================= */
const W={wpn:0,hold:0,ch:false,cd:0,cK:0,lzK:0,rec:0,swing:0,cnt:0,lz:null,blade:0,mode:0};
F.W=W;F.blade=()=>blade;const WN=['BŁYSK','ŁUK STELARNY','COSMIC BOLT','STWÓRCA'];
function chooseMeridianWeapon(next){
  if(next===W.wpn)return;
  F.archer?.cancel();W.lz=null;
  W.wpn=next;S.lmbDown=false;
  W.ch=false;W.hold=0;W.bhK=0;W.cK=0;W.lzK=0;W._bd=0;W._bf=0;W.bowT=0;
  S.bow=0;S.bowPull=0;
  if(bowG){bowG.g.visible=false;if(bowG.userData)bowG.userData.rel=0}
  if(bhP)bhP.g.visible=false;
}
addEventListener('wheel',e=>{if(S.mode!=='free'||!S.running||paused||e.ctrlKey||S.over)return;const n=performance.now();if(n-(W._wh||0)<130)return;W._wh=n;chooseMeridianWeapon((W.wpn+(e.deltaY>0?1:3))%4);SFX.swap&&SFX.swap()},{passive:true});
addEventListener('keydown',e=>{if(S.mode!=='free'||e.repeat)return;if(e.code==='KeyB'&&W.wpn===2&&!W.ch&&!W.lz&&!F.talk&&!paused){const cap=F.kills>=8?3:F.kills>=3?2:1;W.tier=(W.tier+1)%cap;msg(['KORONA','PROTUBERANCJA','SUPERNOWA'][W.tier],cap===3?'B • przełącz moc':'Kolejny poziom po '+(cap===1?3:8)+' statkach')}
  if(e.code==='KeyH')F.helpOn=!F.helpOn;if(e.code==='KeyR')chooseMeridianWeapon((W.wpn+1)%4);if(/^Digit[1-4]$/.test(e.code))chooseMeridianWeapon(Number(e.code.slice(5))-1)});
let hand=null;
function findHand(){if(hand||!G.heroModel)return;G.heroModel.traverse(o=>{if(o.isBone&&/RightHand$/.test(o.name))hand=o});if(hand)mkBlade()}
const gTex=(n,draw)=>{const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const TX={};
function texInit(){if(TX.ring)return;
  TX.ring=gTex(128,(x,n)=>{const g=x.createRadialGradient(n/2,n/2,n*.2,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,200,80,0)');g.addColorStop(.42,'rgba(255,214,110,.9)');g.addColorStop(.5,'rgba(255,255,230,1)');g.addColorStop(.62,'rgba(255,150,30,.55)');g.addColorStop(1,'rgba(255,100,0,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
  TX.glow=gTex(64,(x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.25,'rgba(255,220,120,.7)');g.addColorStop(1,'rgba(255,150,20,0)');x.fillStyle=g;x.fillRect(0,0,n,n)})}
const sprMat=(t,o={})=>new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,...o});
// ostrze
let blade=null;const bladeParts={};
function mkBlade(){texInit();const g=new THREE.Group();const L=9.5;
  // klinga: wydłużony romb z zębem przy czubku, wytłoczony
  const sh=new THREE.Shape();sh.moveTo(-.95,0);sh.lineTo(-1.05,L*.62);sh.lineTo(-.7,L*.9);sh.lineTo(0,L);sh.lineTo(.7,L*.9);sh.lineTo(1.05,L*.62);sh.lineTo(.95,0);sh.lineTo(-.95,0);
  const bg=new THREE.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:2,steps:1});bg.translate(0,0,-.17);
  const bladeMat=new THREE.MeshStandardMaterial({color:0xfff2d2,metalness:.55,roughness:.28,emissive:0xff9a1a,emissiveIntensity:.3});
  const core=new THREE.Mesh(bg,bladeMat);core.position.y=2.9;
  // rowek (fuller) w złocie
  const fs=new THREE.Shape();fs.moveTo(-.2,.6);fs.lineTo(-.2,L*.78);fs.lineTo(0,L*.86);fs.lineTo(.2,L*.78);fs.lineTo(.2,.6);fs.lineTo(-.2,.6);
  const fg=new THREE.ExtrudeGeometry(fs,{depth:.5,bevelEnabled:false});fg.translate(0,0,-.25);
  const fuller=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:0xffb21c}));fuller.position.y=2.9;
  // aura energii
  const glow=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0xffa81c,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.y=2.9;glow.scale.set(1.18,1.02,2.2);
  const gold=new THREE.MeshStandardMaterial({color:0xd9a441,metalness:.9,roughness:.3,emissive:0x4a2800,emissiveIntensity:.5});
  const dark=new THREE.MeshStandardMaterial({color:0x1a120a,metalness:.2,roughness:.7});
  // jelec: dwa skrzydła + środek
  const guard=new THREE.Group();const gw=(s)=>{const w=new THREE.Mesh(new THREE.BoxGeometry(2.4,.5,.9),gold);w.position.x=s*1.9;w.rotation.z=s*-.22;return w};guard.add(gw(1),gw(-1));const gc=new THREE.Mesh(new THREE.BoxGeometry(1.5,.9,1.1),gold);guard.add(gc);guard.position.y=2.65;
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,3.3,10),dark);grip.position.y=.75;
  const wraps=new THREE.Group();for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.46,.07,6,12),gold);r.rotation.x=Math.PI/2;r.position.y=-.55+i*.65;wraps.add(r)}
  const pommel=new THREE.Mesh(new THREE.SphereGeometry(.8,14,10),gold);pommel.position.y=-1.1;
  const gem=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),new THREE.MeshBasicMaterial({color:0xfff0b0}));gem.position.set(0,-1.1,.62);
  const gs=new THREE.Sprite(sprMat(TX.glow,{opacity:.28}));gs.scale.set(5,5,1);gs.position.y=2.9+L*.55;
  g.add(core,fuller,glow,guard,grip,wraps,pommel,gem,gs);Object.assign(bladeParts,{core,glow,guard,grip,gs,fuller});
  const ws=new THREE.Vector3();hand.getWorldScale(ws);blade=g;blade.userData.ws=ws.x;hand.add(blade);blade.scale.setScalar(.0001);blade.visible=false;
  blade.userData.L=L;blade.userData.sc=.5;blade.rotation.z=-Math.PI/2;blade.position.set(0,0,0)}
function layoutBlade(){}
let _bT=0,_bOn=0;
function bladeUpdate(dt){findHand();if(!blade)return;
  // miecz istnieje tylko w trakcie ataku (+ krótki zapas po ostatnim ciosie)
  if(S.lmb||W.ch||W.swing>0||W.sc||W.cmbT>0)_bT=1.6;else _bT=Math.max(0,_bT-dt);
  const want=!(W.wpn===1&&F.archer?.status.weight>.02)&&_bT>0&&!S.over&&!(S.aim&&W.wpn>0&&W.wpn<3&&W.swing<=0)?1:0;
  W.blade=lerp(W.blade,want,clamp(dt*(want?9:2.2),0,1));
  if(S.clip)blade.rotation.set(Math.PI/2,0,0);else blade.rotation.set(0,0,-Math.PI/2);
  const k=W.blade;blade.visible=k>.02;
  const ws=blade.userData.ws||1,sc=(blade.userData.sc||1)/Math.max(ws,1e-4);
  // materializacja: najpierw cienka linia światła rośnie od rękojeści, potem grubieje
  const ky=want?1-Math.pow(1-clamp(k,0,1),2.2):Math.pow(clamp(k,0,1),.3),kx=want?clamp((k-.25)/.65,0,1):Math.pow(clamp(k,0,1),.6);const kx2=kx*kx*(3-2*kx);
  blade.scale.set(sc*Math.max(.05,kx2),sc*ky,sc*Math.max(.05,kx2));
  const form=want?1-clamp(k,0,1):0;
  bladeParts.core.material.emissiveIntensity=.3+form*3.2+(want&&k<.98?.6:0);
  const L=blade.userData.L||1,live=k>.02&&k<.98;
  if(want&&!_bOn&&k<.2){_bOn=1;if(hand){hand.getWorldPosition(T1);burst(T1,26,150,.45,3.2,0xffd070);burst(T1,12,90,.35,2.4,0xffffff);SFX.create&&0}}
  if(!want&&k<.12)_bOn=0;
  if(live&&want){blade.updateWorldMatrix(true,false);const n=want?3:5;for(let i=0;i<n;i++){const u=Math.random()*ky;T2.set((Math.random()-.5)*.8,2.9+L*u,(Math.random()-.5)*.8);blade.localToWorld(T2);
    emit(T2.x,T2.y,T2.z,rnd(-40,40),rnd(-10,60),rnd(-40,40),want?.28:.45,want?2.2:3,i%2?0xffd070:0xfff2d2,.15)}}
  const pulse=1+.12*Math.sin(S.t*40)+(W.cK>0?W.cK*.8:0);bladeParts.gs.scale.setScalar(5*pulse*(1+(W.cK||0)*1.5));
  bladeParts.glow.material.opacity=(.28+.1*Math.sin(S.t*30)+(W.cK||0)*.4+form*.5)*(want?1:clamp(k*1.3,0,1))}
// pomocnicze
function muzzle(o){if(hand){hand.getWorldPosition(o);if(o.distanceToSquared(H.pos)>2500)o.copy(H.pos)}else o.copy(H.pos).addScaledVector(fwd,8)}
function aimDir(o,from){camera.getWorldDirection(_cd);_ap.copy(camera.position).addScaledVector(_cd,1400);if(lock.p&&S.aim&&lock.kind!=='peace'&&lock.kind!=='ast')_ap.copy(lock.p);return o.copy(_ap).sub(from).normalize()}
const beastOK=be=>be.state!=='hidden'&&be.state!=='dead'&&be.state!=='tamed'&&be.sc>.5;
function hitBeast(be,dmg,p){be.hp-=dmg;be.angry=true;be.trust=0;((W.swing>0||S.t-(W.lastHit||-9)<.4)?SFX.swordHit():SFX.hit());burst(p,22,200,.6,6,0xff3aa0);if(W.swing>0||S.t-(W.lastHit||-9)<.4){burst(p,18,320,.35,3,0xffffff);burst(p,10,260,.5,5,0xffd070)}S.shake=Math.max(S.shake,.2);
  if(be.state==='circle'&&Math.random()<.3){be.state='tele';be.t=0;be.tgt.copy(H.pos)}if(be.hp<=0)beastDie(be)}
// półksiężyc (cięcie)
function mkCrescent(Ro,th,a,seg=44){const pos=[],uv=[],idx=[];
  for(let i=0;i<=seg;i++){const t=i/seg*2-1,ph=t*a,w=th*Math.pow(Math.cos(t*Math.PI/2),.75);const z=-(1-Math.cos(ph))*Ro*.7;
    pos.push(Math.sin(ph)*(Ro-w),Math.cos(ph)*(Ro-w)-Ro*.5,z,Math.sin(ph)*Ro,Math.cos(ph)*Ro-Ro*.5,z);uv.push(i/seg,0,i/seg,1);
    if(i<seg){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
const crescMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:1},uT:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uA,uT;varying vec2 vU;void main(){float v=vU.y,u=vU.x;float tip=pow(sin(3.14159*u),.55);vec3 c=mix(vec3(1.,.42,.04),vec3(1.,.97,.8),pow(v,2.2));float a=(.18+.82*pow(v,1.6))*tip*uA;a*=.85+.15*sin(u*40.-uT*30.);gl_FragColor=vec4(c*1.25,a);}'});
const CR_S=mkCrescent(30,9,1.25),CR_L=mkCrescent(150,32,1.2,64);
const swings=[],waves=[];window.__WV=waves;
function meleeHit(c,dir,reach,dmg){meleeRocks(c,dir,reach);for(const e of tgtsShips()){if(!e.m.visible)continue;const v=_p1.copy(e.m.position).sub(c),d=v.length();if(d<reach+e.m.scale.x*1.1&&(d<e.m.scale.x||v.dot(dir)/d>.2))hitShip(e,dmg*1.5,e.m.position)}for(const be of beasts){if(!beastOK(be))continue;const v=_p1.copy(be.pos).sub(c),d=v.length();if(d<reach+be.L*.3&&(d<be.L*.3||v.dot(dir)/d>.2)){const p=_p2.copy(be.pos).addScaledVector(v.normalize(),-be.L*.2);hitBeast(be,dmg,p)}}}
function meleeRocks(c,dir,reach){const A=G.A;if(A)for(let i=0;i<A.length;i++){const o=A[i];if(!o.alive)continue;const v=_p1.copy(o.p).sub(c),d=v.length();if(d<reach+o.s*1.05+30&&(d<o.s||v.dot(dir)/Math.max(d,1)>.1))G.astBreak(i,0)}
  F.orbits?.hitJunk(T3.copy(c).addScaledVector(dir,reach*.4),reach+20)}
const COMBO=[{n:'Slash_L',from:.5,dur:1.05,ts:1.7,hits:[.27],k:1,tl:.62},
 {n:'Slash_2',from:.3,dur:1.55,ts:1.8,hits:[.18,.5],k:1.05,tl:[-.5,.5]},
 {n:'Slash_T',from:.6,dur:1.3,ts:1.7,hits:[.5],k:1.5,tl:.08}];
const SLASH=COMBO[0];
function slash(){const st=W.cmbT>0?((W.cmbI||0)+1)%COMBO.length:0;const C=COMBO[st];
  if(!G.playClip||!G.playClip(C.n,C.from,C.dur,C.ts,.06)){slashHit(true);return}
  W.cmbI=st;const rd=C.dur/C.ts;W.cmbT=rd+.75;W.cd=rd*(st===COMBO.length-1?.95:.62);W.swing=rd;W.rec=3.5;
  W.pq=C.hits.map((t,i)=>({t,fn:()=>slashHit(false,C.k,Array.isArray(C.tl)?C.tl[i]:C.tl)}))}
function slashHit(legacy,k,tlo){k=k||1;smashAhead(k);W.hits=(W.hits||0)+1;W.lastHit=S.t;if(legacy){W.cd=.38;W.swing=.36;W.var=W.cnt%3;W.rec=3.5}const dirC=camera.getWorldDirection(_cd.clone());
  const dir=S.aim||F.landed||F.dock?dirC:_ad.copy(fwd);dir.normalize();
  const tilts=[.62,-.5,.08];const tl=tlo!==undefined?tlo:tilts[W.cnt%3];W.cnt++;
  const m=new THREE.Mesh(CR_S,crescMat());m.position.copy(H.pos).addScaledVector(dir,24).addScaledVector(up,6);m.lookAt(T1.copy(m.position).add(dir));m.rotateZ(tl+(F.landed?0:0));m.scale.setScalar(.7*k);scene.add(m);
  swings.push({m,t:0,life:.26,tl,k});SFX.sword&&SFX.sword(W.cnt%3);
  const c=V().copy(H.pos).addScaledVector(dir,34);
  for(let i=0;i<22;i++){const t=i/21*2-1,ph=t*1.2;const lx=Math.sin(ph)*30,ly=Math.cos(ph)*30-15;const q=T2.set(lx,ly,0).applyQuaternion(m.quaternion);emit(m.position.x+q.x,m.position.y+q.y,m.position.z+q.z,dir.x*70+q.x*1.4,dir.y*70+q.y*1.4,dir.z*70+q.z*1.4,.4,3.4,i%2?0xffe08a:0xffffff,2.6)}
  S.shake=Math.max(S.shake,.12);meleeHit(c,dir,58*k,k>1.2?3:2);
  for(const s of sparks){if(s.ph!==0)continue;const rc=s.rc||s.r;if(s.g.position.distanceTo(H.pos)<rc*1.25+170+(s.big?0:40)){s.v.copy(dir).multiplyScalar(Math.max(s.v.length()*1.4,s.big?1100:1500));s.t=Math.max(0,s.t-.8);burst(s.g.position,24,300,.6,7,0xffd070);flash(.18,'#ffe7a0');S.shake=Math.max(S.shake,.5);SFX.hit&&SFX.hit()}}}
const SOLAR={n:'Slash_C',from:.7,dur:1.1,ts:1.6,hit:.28};
function solarCut(){if(W.sc)return;if(G.playClip&&G.playClip(SOLAR.n,SOLAR.from,SOLAR.dur,SOLAR.ts,.06)){const rd=SOLAR.dur/SOLAR.ts;W.cd=rd+.45;W.rec=4;W.swing=rd;W.cmbT=0;W.sc=1;W.pq=[{t:SOLAR.hit,fn:()=>{W.sc=0;if(!S.over)solarCutFx()}}];return}solarCutFx()}
function solarCutFx(){W.cd=Math.max(W.cd,1.1);W.rec=4;W.swing=.36;W.var=2;const dir=camera.getWorldDirection(V()).normalize();
  const m=ribbon(true);m.position.copy(H.pos).addScaledVector(dir,70).addScaledVector(up,10);m.up.copy(camera.up).applyQuaternion(camera.quaternion);m.lookAt(V().copy(m.position).add(dir));const vert=!!(keys.KeyW||keys.KeyS||keys.ArrowUp||keys.ArrowDown);W.cnt++;m.rotateZ(vert?Math.PI/2:.42);m.scale.setScalar(.5);scene.add(m);
  const axis=V(1,0,0).applyQuaternion(m.quaternion).normalize();
  waves.push({m,dir,axis,vert,t:0,g:1,dist:0,hit:new Set()});
  flash(.045,'#ffe9a0');S.shake=Math.max(S.shake,.15);burst(m.position,15,145,.23,1.35,0xffd070);SFX.boom&&SFX.boom(1)}
function wavesUpdate(dt){
  for(let i=swings.length-1;i>=0;i--){const s=swings[i];s.t+=dt;const k=s.t/s.life;s.m.material.uniforms.uA.value=Math.max(0,1-k*k);s.m.material.uniforms.uT.value=S.t;s.m.scale.setScalar((.7+k*.75)*(s.k||1));
    if(k>=1){scene.remove(s.m);s.m.material.dispose();swings.splice(i,1)}}
  for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;F.smash(w.m.position,Math.min(450,40+w.g*9),120);
    /* proceduralny wzrost: im dalej i szybciej leci, tym większe ostrze (do rozmiaru planet) */
    const spd=2300*(1+w.t*1.1);w.m.position.addScaledVector(w.dir,spd*dt);w.dist+=spd*dt;
    w.g=Math.min(70,Math.exp(w.t*1.55));const k=w.t/3.2;w.m.material.uniforms.uA.value=Math.min(1,w.t*18)*(1-Math.pow(Math.max(0,k-.6)/.4,2));w.m.material.uniforms.uT.value=S.t;
    const sc=(.5+Math.min(1,w.t*2.5)*.55)*w.g;w.m.scale.setScalar(sc);const half=150*sc,reach=170*sc;
    const p=w.m.position;
    w.dust=(w.dust||0)+dt*230;
    while(w.dust>=1){w.dust--;const x=rnd(-1,1),q=T2.set(170*x,(1-x*x)*32,-72*x*x).multiplyScalar(w.m.scale.x).applyQuaternion(w.m.quaternion);
      emit(p.x+q.x,p.y+q.y,p.z+q.z,w.dir.x*1300+q.x,w.dir.y*1300+q.y,w.dir.z*1300+q.z,rnd(.08,.27),rnd(1.3,4)*Math.min(6,Math.sqrt(w.g)),Math.random()<.7?0xffac39:0xfff7ce,.8)}
    for(const sp of sparks.slice()){if(sp.ph!==0||w.hit.has(sp))continue;const rc=sp.rc||sp.r;if(rc<14||sp.fragment)continue;if(p.distanceTo(sp.g.position)<rc+reach){w.hit.add(sp);splitBH(sp,w)}}
    {const A=G.A;if(A)for(let k=0;k<A.length;k++){const o=A[k];if(o.alive&&p.distanceTo(o.p)<o.s+reach)G.astBreak(k,0)}F.orbits?.hitJunk(p,reach)}
    for(const be of beasts){if(!beastOK(be)||w.hit.has(be))continue;if(p.distanceTo(be.pos)<be.L*.4+reach){w.hit.add(be);hitBeast(be,7,be.pos)}}
    for(const e of tgtsShips()){if(!e.m.visible||w.hit.has(e))continue;if(p.distanceTo(e.m.position)<e.m.scale.x*1.2+reach){w.hit.add(e);hitShip(e,99,e.m.position)}}
    for(const b of defs){if(b.cutT>0||F.landed===b||!b.grp||!b.mesh)continue;T1.copy(b.ctr).sub(p);const al=T1.dot(w.dir),lat=Math.sqrt(Math.max(0,T1.lengthSq()-al*al));
      if(Math.abs(al)<b.R*.5+spd*dt*2&&lat<b.R+half*.9){const n=V().crossVectors(w.axis,w.dir).normalize();F.cleave(b,n)}}
    if(w.t>3.2){scene.remove(w.m);w.m.material.dispose();waves.splice(i,1)}}}
// Czarna Dziura (ładowana): tap = mała iskra, pełne naładowanie = ogromna, pochłania bestie i planety
const sparks=[];let bhP=null;
const TITAN_PK=()=>{if(!PK.titan)PK.titan={n:'TYTAN',col:0xffd070,dur:60,desc:'większy, szybszy, więcej energii'}};
const RAT=r=>{const t=Math.min(1,Math.max(0,(r-6)/60));return [7.3+(2.7-7.3)*t,11.7+(3.6-11.7)*t]};
const DISK_V='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const DISK_F='uniform float uT,uA;varying vec2 vP;void main(){float r=length(vP);float a=atan(vP.y,vP.x);float h=clamp((r-1.3)/2.9,0.,1.);float heat=pow(1.-h,1.6);'+
 'float st=.5+.5*sin(a*9.+uT*7./(r*r*.4+.3))*sin(a*23.-uT*11./(r+.3)+r*6.);st=.35+.9*st;'+
 'vec3 col=mix(vec3(1.,.28,.04),vec3(1.,.93,.7),pow(heat,2.2))*st*heat*2.2;float al=heat*smoothstep(1.3,1.5,r)*uA;gl_FragColor=vec4(col*al,al);}';
function mkSpk(r){texInit();const g=new THREE.Group();const core=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.MeshBasicMaterial({color:0x000000}));
  const r1=new THREE.Sprite(sprMat(TX.ring,{opacity:.8}));const r2=new THREE.Sprite(sprMat(TX.glow,{opacity:.4}));
  const dm=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:1}},vertexShader:DISK_V,fragmentShader:DISK_F,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const disk=new THREE.Mesh(new THREE.RingGeometry(1.2,4.2,128,1),dm);disk.rotation.x=-1.18;disk.rotation.y=rnd(-.25,.25);
  g.add(r2,r1,disk,core);scene.add(g);const o={g,core,r1,r2,disk};setBH(o,r);return o}
function setBH(o,r,a=1){o.core.scale.setScalar(r);const q=RAT(r);o.r1.scale.setScalar(r*q[0]);o.r2.scale.setScalar(r*q[1]);o.disk.scale.setScalar(r);o.disk.material.uniforms.uT.value=S.t;o.disk.material.uniforms.uA.value=a;o.disk.rotation.z+=.01}
const _tip=V();
function tipPos(o){if(blade&&blade.visible&&W.blade>.5){blade.updateWorldMatrix(true,false);o.set(0,2.9+blade.userData.L+2,0);blade.localToWorld(o);if(o.distanceToSquared(H.pos)<(400*S.grow*S.grow||400)*6){return o}}muzzle(o);o.addScaledVector(_ad,6);return o}
const _bu=V(),_br=V();let bowG=null;F.getBow=()=>bowG;F.aimV=()=>_ad;F.dbgBow=()=>({bowG,_ad,_mz,_cd,cam:camera.position,_bu,_br});
// Geometria łuku dochodzi po finalnej ewaluacji pozy (astral-bow.js). Brak emisji co klatkę przy wylocie.
F.archerReady=new Promise(res=>{const t=setInterval(()=>{if(G.heroModel&&window.__MS?.clips?.Stand){clearInterval(t);
  makeAstralArcher(scene,G.heroModel,window.__MS.clips.Stand).then(archer=>{F.archer=archer;bowG=archer.bow;bowG.userData=bowG.g.userData;res(archer)}).catch(e=>{console.error('Astral archer',e);res(null)})}},60)});
function bhChargeFx(k){if(!W._bd){W._bd=1;SFX.bowDraw&&SFX.bowDraw()}}
function bowFxEnd(){if(!W.ch||!S.lmb||W.wpn!==1)W._bd=0}
const bowAim=V(),bowNormal=V();
F.finishArcher=function(dt){if(!F.archer)return;
  const drawing=W.wpn===1&&W.ch&&W.mode===1&&S.aim&&S.lmb&&W.cd<=0;
  if(drawing){muzzle(_mz);aimDir(bowAim,_mz)}
  bowNormal.set(0,1,0).applyQuaternion(H.q);
  F.archer.update(dt,{drawing,seconds:W.hold,charge:W.bhK||0,time:S.t,
    steady:!!(F.landed||F.dock)&&!F.swim&&!(F.ja>.05)&&Math.abs(F.ts||0)<.12,
    aiming:S.aim,enabled:W.wpn===1&&!S.over&&S.mode==='free',aim:bowAim,normal:bowNormal})};
function spark(k=0){texInit();aimDir(_ad,_mz);if(!F.archer?.release(_tip,H.pos))tipPos(_tip);if(bhP)bhP.g.visible=false;k=clamp(k,0,1);
  const big=k>=.5,r=6+k*k*640,rS=Math.min(r,2.8);W.cd=.75+k*1.4;W.rec=4;W.castT=.35;SFX.bowShot&&SFX.bowShot(k);if(big)setTimeout(()=>SFX.bhGrow&&SFX.bhGrow(),250);burst(_tip,4,34,.10,.46,0x9a5cff);
  const o=mkSpk(rS);o.g.scale.setScalar(.105);o.g.position.copy(_tip).addScaledVector(_ad,rS*1.05);
  const spd=big?1500+H.spd*.3:1900+H.spd*.4;
  sparks.push({...o,v:_ad.clone().multiplyScalar(spd),t:0,ph:0,r,rS,k,big,life:big?9+k*6:3,absorbed:0,o0:o.g.position.clone(),D:big?(()=>{let D=Math.min(3600,700+r*3.2+k*600);for(const b of defs){if(b===F.landed)continue;T1.copy(b.ctr).sub(_tip);const t=T1.dot(_ad);if(t<=0)continue;const dd=Math.sqrt(Math.max(0,T1.lengthSq()-t*t));if(dd<b.R+r*.9)D=Math.min(D,Math.max(700,t-b.R-r*.9-200))}return D})():0});burst(_tip,3,18,.12,.34,0xffd070);
  if(big){S.shake=Math.max(S.shake,.085);SFX.boom&&SFX.boom(.9)}}
F.mkSpk=mkSpk;F.slash=slash;F.slashLegacy=()=>slashHit(true);F.SLASH=SLASH;F.solarCut=solarCut;F.res=170;F.unl=['ZIELONA'];F.boss=null;F.sparks=sparks;F.summonBoss=(p,r)=>summonBoss(p,r);
function summonBoss(pos,rc){if(!beastTpl||F.boss)return;
  const bh={ctr:pos.clone(),Rs:Math.max(260,Math.min(420,rc*.5)),u:V(1,0,0),v:V(0,0,1),ax:V(0,1,0),n:'WŁADCA OTCHŁANI'};
  const be=makeBeast(bh,1900,90);be.boss=true;be.angry=true;be.state='emerge';be.t=0;be.sc=0;be.rest=1.4;be.pos.copy(pos);be.g.position.copy(pos);be.g.visible=true;F.boss=be;
  be.mats.forEach(m=>{m.emissive&&m.emissive.set(0xff1a40);m.emissiveIntensity=1.2});
  flash(.8,'#ff3a60');S.shake=Math.max(S.shake,1.6);SFX.roar&&SFX.roar();burst(pos,260,1200,1.8,30,0xff2a60);burst(pos,120,800,1.4,20,0xffd070);
  for(let i=0;i<90;i++){const a=rnd(0,6.283),u=rnd(-1,1),q=Math.sqrt(1-u*u);emit(pos.x,pos.y,pos.z,Math.cos(a)*q*rnd(500,1700),u*rnd(500,1700),Math.sin(a)*q*rnd(500,1700),rnd(.8,1.8),rnd(10,26),i%2?0xff3a60:0xffffff,.4)}}
function splitBH(s,w){const rc=s.rc||s.r,r2=Math.max(5,rc*.62),pos=s.g.position.clone(),ax=w.axis.clone(),v0=s.v.clone(),sp=Math.max(260,rc*1.6+v0.length()*.25);
  burst(pos,70,500+rc,1,12,0xffd070);burst(pos,40,400,.8,9,0xffffff);flash(.3,'#ffe7a0');S.shake=Math.max(S.shake,.9);SFX.boom&&SFX.boom(1.2);
  for(const sg of [1,-1]){const o=mkSpk(r2);o.g.position.copy(pos).addScaledVector(ax,sg*rc*.5);
    const ns={...o,fragment:true,v:v0.clone().multiplyScalar(.8).addScaledVector(ax,sg*sp),t:2,ph:0,r:r2,rS:r2,k:s.k*.8,big:true,life:Math.max(5,s.life-s.t+2),absorbed:0,rc:r2,fm:.001,o0:pos.clone(),D:0};sparks.push(ns);w.hit.add(ns)}
  scene.remove(s.g);const i=sparks.indexOf(s);if(i>=0)sparks.splice(i,1);for(const b of defs)if(b.absT>0&&b.absS===s&&b.absPh===0)b.absPh=1}
function sparkBoom(s){if(!s.big){burst(s.g.position,14,80,.3,2,0xffcf84);for(const be of beasts)if(beastOK(be)&&be.pos.distanceTo(s.g.position)<be.L*.3+s.r+16)hitBeast(be,1+s.k*3,be.pos);return}const p=s.g.position,r=s.r,k=s.k;F.smash(p,r*1.4+110,200);burst(p,80+k*60,420+r,1.2,10+k*30,0xffd070,1.1);burst(p,40,300+r,.9,7+k*20,0xffffff,1.2);flash(.22+k*.2,'#ffe7a0');S.shake=Math.max(S.shake,.7+k*.5);SFX.boom&&SFX.boom(.9+k);
  for(const be of beasts)if(beastOK(be)&&p.distanceTo(be.pos)<be.L*.3+230+r*1.2)hitBeast(be,4+k*20,be.pos);
  for(const e of tgtsShips())if(e.m.visible&&p.distanceTo(e.m.position)<230+r*1.2)hitShip(e,3+k*10);
  for(let i=0;i<40;i++){const a=rnd(0,6.283),u=rnd(-1,1),q=Math.sqrt(1-u*u);emit(p.x,p.y,p.z,Math.cos(a)*q*(300+r),u*(300+r),Math.sin(a)*q*(300+r),rnd(.5,1),3.4+k*6,0xffe08a,.9)}}
// statki i wraki: obrażenia / pochłanianie
const tgtsShips=()=>ships.concat(derel);
function hitShip(e,dmg,p){if(!e.m.visible||e.suck>0||e.dying>0)return;if(e.hp===undefined)e.hp=e.m.userData.dm=(ships.includes(e)?4:6);e.hp-=dmg;const q=p||e.m.position;burst(q,14,160,.5,5,0xffa030);SFX.hit&&SFX.hit();
  if(e.hp<=0)killShip(e,false)}
F.kills=0;F.quest=null;F.killShip=(e)=>killShip(e,false);
function killShip(e,sucked){if(!sucked&&e.dying>0)return;F.kills++;qProg();F.res+=sucked?15:8;
  if(sucked){const q=e.m.position;burst(q,60,200,1.1,8,0xffd070);burst(q,50,260,.9,9,0xffffff);SFX.boom&&SFX.boom(.6);e.m.visible=false;e.dead=45;e.suck=0;if(F.dock===e){F.dock=null;ring.visible=true}return}
  e.dying=1.25;e.dyT=0;e.hp=-1;if(F.dock===e){undock()}flash(.12,'#ffb060');S.shake=Math.max(S.shake,.4);SFX.boom&&SFX.boom(.5)}
const DEB=[],_dg=new THREE.IcosahedronGeometry(1,0),_dm=[new THREE.MeshLambertMaterial({color:0x4a2c1e}),new THREE.MeshLambertMaterial({color:0x2a2a30}),new THREE.MeshLambertMaterial({color:0x7a1f12,emissive:0x7a2208})];
function shipBlast(e){texInit();const q=e.m.position,sc=e.m.scale.x;burst(q,160,420,1.3,16,0xff7a30);burst(q,70,300,1,10,0xffffff);burst(q,50,520,1.6,7,0xffc060);flash(.35,'#ffb060');S.shake=Math.max(S.shake,.7);SFX.boom&&SFX.boom(1);
  for(let i=0;i<16;i++){const m=new THREE.Mesh(_dg,_dm[i%3]);const r=sc*rnd(.05,.16);m.scale.set(r*rnd(.6,1.6),r*rnd(.4,1),r*rnd(.6,1.4));m.position.copy(q).add(V(rnd(-1,1),rnd(-.4,.6),rnd(-1,1)).multiplyScalar(sc*.5));scene.add(m);DEB.push({m,v:V(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize().multiplyScalar(rnd(60,260)),w:V(rnd(-3,3),rnd(-3,3),rnd(-3,3)),t:0,life:rnd(2.2,3.6),r})}
  const ring=new THREE.Sprite(sprMat(TX.glow||TX.ring,{color:0xffa050,opacity:.9}));ring.position.copy(q);ring.scale.setScalar(sc);scene.add(ring);DEB.push({m:ring,sp:1,t:0,life:.8,r:sc})}
function debrisUpdate(dt){for(let i=DEB.length-1;i>=0;i--){const d=DEB[i];d.t+=dt;const k=d.t/d.life;if(d.sp){d.m.scale.setScalar(d.r*(1+k*9));d.m.material.opacity=.9*(1-k)}else{d.m.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-dt*.25);d.m.rotation.x+=d.w.x*dt;d.m.rotation.y+=d.w.y*dt;d.m.rotation.z+=d.w.z*dt;d.m.scale.multiplyScalar(1-dt*.18*k);if(Math.random()<dt*14)emit(d.m.position.x,d.m.position.y,d.m.position.z,rnd(-10,10),rnd(-10,10),rnd(-10,10),rnd(.3,.7),d.r*.9,Math.random()<.5?0xff8a30:0x442211,.5)}
  if(k>=1){scene.remove(d.m);if(d.m.material&&d.sp)d.m.material.dispose();DEB.splice(i,1)}}}
function shipsUpdate(dt){debrisUpdate(dt);for(const e of tgtsShips()){if(e.dying>0){e.dying-=dt;e.dyT+=dt;const h=e.m.userData.hull,k=e.dyT/1.25,sc=e.m.scale.x;if(h){h.position.set(rnd(-.02,.02)*k*2,rnd(-.02,.02)*k*2,rnd(-.02,.02)*k*2);h.rotation.z=Math.sin(e.dyT*40)*.05*k;h.rotation.x=Math.sin(e.dyT*33)*.04*k}e.m.position.y-=dt*sc*.12;e.m.rotation.z+=dt*.4*(e.dyT>.3?1:0);
    if(Math.random()<dt*(10+k*30)){const p=V(rnd(-1,1),rnd(-.4,.6),rnd(-1,1)).multiplyScalar(sc*.8).add(e.m.position);burst(p,10,120,.6,7,Math.random()<.5?0xffa030:0xff5020);emit(p.x,p.y,p.z,rnd(-20,20),rnd(10,50),rnd(-20,20),1.2,sc*.08,0x221810,.4);if(Math.random()<.3)SFX.hit&&SFX.hit()}
    if(e.dying<=0){e.dying=0;shipBlast(e);if(h){h.position.set(0,0,0);h.rotation.set(0,-Math.PI/2,0)}e.m.rotation.z=0;e.m.visible=false;e.dead=45;e.suck=0;e.qi=0}}}
  for(const e of tgtsShips()){if(e.suck>0&&e.m.visible&&S.t-(e._s||0)>.25){e.suck=Math.max(0,e.suck-dt*.5);const q=e.suck,s0=e.sc0||e.m.scale.x;e.m.scale.set(s0*(1-.7*q),s0*(1-.7*q),s0*(1+3.5*q));if(q<=0)e.m.scale.setScalar(s0)}
    if(e.dead>0){e.dead-=dt;if(e.dead<=0){e.dead=0;e.hp=undefined;e.m.visible=true;e.m.scale.setScalar(e.sc0||e.m.scale.x);if(!ships.includes(e)){e.m.position.addScalar(rnd(-60,60))}}}}}
function grantTitan(b){TITAN_PK();S.stk=Math.min(3,(S.stk||0)+1);S.buffs.titan=60;S.buffs.light=Math.max(S.buffs.light||0,60);S.hp=100;F.sl=100;
  flash(.5,'#ffd070');S.shake=1;burst(H.pos,90,360,1.2,14,0xffd070);SFX.win&&SFX.win()}
const _asv=V(),_aM=new THREE.Matrix4(),_aT=new THREE.Matrix4(),_aMi=new THREE.Matrix4(),_aq=new THREE.Quaternion(),_az=V(0,0,1),_ad1=V(),_ad2=V(),_ad3=V(),_ac=V();
function absorbFlare(b,s,pt){const col=b.atm||0xffd070;burst(pt,160,1100,1.5,24,0xffd070);burst(pt,90,700,1.2,16,0xffffff);burst(pt,80,600,1.3,14,col);flash(.5,'#ffe2a0');S.shake=Math.max(S.shake,1.1);SFX.boom&&SFX.boom(2);
  const ax=s?s.g.getWorldDirection(_ad1).clone():V(0,1,0);const rc=(s&&s.rc)||600;
  for(let i=0;i<120;i++){const a=rnd(0,6.283);_ad2.set(Math.cos(a),0,Math.sin(a));_ad2.applyQuaternion(s?s.g.quaternion:_aq);emit(pt.x,pt.y,pt.z,_ad2.x*rnd(500,1500),_ad2.y*rnd(500,1500),_ad2.z*rnd(500,1500),rnd(.8,1.6),rnd(8,20)+rc*.02,i%3?0xffb040:0xffffff,.4)}
  for(let i=0;i<70;i++){const sg=i%2?1:-1;emit(pt.x,pt.y,pt.z,ax.x*sg*rnd(900,2200)+rnd(-80,80),ax.y*sg*rnd(900,2200)+rnd(-80,80),ax.z*sg*rnd(900,2200)+rnd(-80,80),rnd(.8,1.6),rnd(6,16)+rc*.015,0x9fd8ff,.3)}
  if(s){s.flare=.9}}
function absorbUpdate(dt){for(let bi=defs.length-1;bi>=0;bi--){const b=defs[bi];if(!(b.absT>0))continue;const s=b.absS,m=b.mesh;
  if(b.absPh===0){const alive=s&&(s.fixed||sparks.includes(s))&&s.ph===0;if(alive){b.absK=Math.min(1,b.absK+dt/1.8);if(b.absK>=1){b.absPh=2;b.absWait=60;m.visible=false;b.grp.visible=false;grantTitan(b);if(s.life!==undefined){s.life=Math.max(s.life,s.t+10)}absorbFlare(b,s,s.g.position);if(b.mesh2){healCut(b,true);b.cutT=1e-6;b.absP=null;m.quaternion.identity();m.scale.setScalar(1);b.grp.quaternion.identity();b.grp.scale.setScalar(1);m.visible=false;b.grp.visible=false}F.res+=Math.round(b.R/8);if(F.unl&&!F.unl.includes(b.n))F.unl.push(b.n);
        if(b.made){scene.remove(m,b.grp);const ix=propGroups.indexOf(b.grp);if(ix>=0)propGroups.splice(ix,1);defs.splice(bi,1);continue}}}else b.absPh=1}
  else if(b.absPh===2){b.absWait-=dt;if(b.absWait<=0){b.absPh=1;m.visible=true;b.grp.visible=true}}
  else if(b.absPh===1){b.absK=Math.max(0,b.absK-dt/5)}
  const k=b.absK;
  if(s&&b.absPh===0)b.absTo=s.g.position;
  const pt=b.absTo||b.ctr;
  _ad1.copy(pt).sub(b.ctr);const dist=_ad1.length()||1;_ad1.multiplyScalar(1/dist);
  const f=Math.pow(k,1.7),cr=Math.max(.0008,Math.pow(1-k,.85)),al=cr*(1+4.2*Math.pow(k,1.3));
  _ad2.crossVectors(_ad1,Math.abs(_ad1.y)<.9?up:right).normalize();_ad3.crossVectors(_ad1,_ad2);
  const ang=0,spr=0;
  _ac.copy(b.ctr).addScaledVector(_ad1,dist*f).addScaledVector(_ad2,Math.cos(ang)*spr).addScaledVector(_ad3,Math.sin(ang)*spr);
  _aq.setFromUnitVectors(_az,_ad1);
  if(!b.absP){b.absP=[b.mesh,b.grp].concat(b.mesh2?[b.mesh2,b.grp2,b.capA,b.capB]:[]).map(o=>({o,p0:o.position.clone(),q0:o.quaternion.clone(),cap:o===b.capA||o===b.capB}));
    b.absPl=b.mesh2?[[b.cutU,b.cutU.value.clone()],[b.cutU2,b.cutU2.value.clone()]]:[]}
  _asv.set(cr,cr,al);
  for(const pc of b.absP){const o=pc.o;T3.copy(pc.p0).sub(b.ctr).multiply(_asv).applyQuaternion(_aq);o.position.copy(_ac).add(T3);o.quaternion.copy(_aq).multiply(pc.q0);if(pc.cap)o.scale.setScalar(cr);else o.scale.copy(_asv)}
  if(b.absPl.length){_aM.compose(_ac,_aq,_asv).multiply(_aT.makeTranslation(-b.ctr.x,-b.ctr.y,-b.ctr.z));_aMi.copy(_aM).invert().transpose();for(const [u,v0] of b.absPl){u.value.copy(v0).applyMatrix4(_aMi)}}
  const g=b.grp;
  if(b.absPh===0&&k>.04&&k<1){const N=Math.round(14+k*40);for(let q=0;q<N;q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=b.R*cr*rnd(.7,1.05);T2.set(Math.cos(a)*qq,u,Math.sin(a)*qq);
    T1.copy(_ac).addScaledVector(T2,R).addScaledVector(_ad1,T2.dot(_ad1)*b.R*al*.5);const sp=300+k*2400;emit(T1.x,T1.y,T1.z,(pt.x-T1.x)*(1.8+k*2.6),(pt.y-T1.y)*(1.8+k*2.6),(pt.z-T1.z)*(1.8+k*2.6),rnd(.5,1.1),8+b.R*.006+k*8,q%3===0?0xffffff:(q%3===1?0xffb040:b.atm||0x9fd8ff),.2)}}
  if(b.absPh===1&&k<=0){b.absT=0;if(b.mesh2){for(const pc of b.absP){pc.o.position.copy(pc.p0);pc.o.quaternion.copy(pc.q0);pc.o.scale.setScalar(1)}for(const [u,v0] of b.absPl)u.value.copy(v0);if(b.atmM)b.atmM.visible=false}else{b.cutT=0;m.scale.setScalar(1);m.quaternion.identity();m.position.copy(b.ctr);g.scale.setScalar(1);g.quaternion.identity();g.position.set(0,0,0);if(b.atmM)b.atmM.visible=true}b.absP=null;b.absS=null}}}

function fixedBHAbsorb(){for(const bh of bhs){if(!bh.fs){const g=new THREE.Object3D();g.position.copy(bh.ctr);bh.fs={fixed:true,ph:0,g,rc:bh.Rs*2.4,flare:0}}
  for(const b of defs){if(!b.made||b.absT>0||F.landed===b)continue;if(b.ctr.distanceTo(bh.ctr)<bh.Rs*9+b.R){b.absT=1;b.absS=bh.fs;b.absPh=0;b.absK=0;b.absTo=null;b.absP=null;if(!(b.cutT>0))b.cutT=1e-6;if(b.atmM)b.atmM.visible=false}}}}
function sparksUpdate(dt){fixedBHAbsorb();absorbUpdate(dt);shipsUpdate(dt);F.lens=bhP&&bhP.g.visible&&F.lens&&W.ch?F.lens:null;
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;const p=s.g.position,r=s.r;s.r1.material.rotation+=dt*5;s.r2.material.rotation-=dt*2;
  if(s.ph===0){s.g.scale.setScalar(.105+.895*sm(0,s.big?.46:.12,s.t));const prev=p.clone();p.addScaledVector(s.v,dt);if(s.big&&s.fm){s.v.multiplyScalar(Math.exp(-dt*.35));let nb=null,nd=1e9;for(const b of defs){if(b.absT>0||F.landed===b||(b.cutT>0&&!b.mesh2))continue;const d=p.distanceTo(b.ctr)-b.R;if(d<nd){nd=d;nb=b}}
      if(nb&&nd<60000&&s.t-s.fm>1.2){T1.copy(nb.ctr).sub(p).normalize();s.v.addScaledVector(T1,(900+s.r*1.2)*dt);const m=s.v.length();if(m>2200)s.v.multiplyScalar(2200/m)}}
    if(s.big&&!s.fm&&s.o0&&p.distanceTo(s.o0)>=s.D){s.fm=s.t;s.v.set(0,0,0);burst(p,70,300,.9,6,0xb070ff);burst(p,34,200,.7,4,0xffd070);for(let q=0;q<110;q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=rnd(.55,1)*(240+r*.35);emit(p.x+Math.cos(a)*qq*R,p.y+u*R,p.z+Math.sin(a)*qq*R,-Math.cos(a)*qq*R*1.45+Math.sin(a)*R*.5,-u*R*1.45,-Math.sin(a)*qq*R*1.45-Math.cos(a)*R*.5,.75,rnd(2,4.5),q%3?0xb070ff:0xffc060,.2)}S.shake=Math.max(S.shake,.22);SFX.boom&&SFX.boom(.6)}const tg=s.big?(s.fm?s.t-s.fm:0):0;const gr=s.big?1-Math.pow(1-Math.min(1,tg/2.4),3):1,rc=s.big?s.rS+(r-s.rS)*gr:r;if(s.flare>0){s.flare=Math.max(0,s.flare-dt);}setBH(s,rc*(1+(s.flare||0)*.18),1+(s.flare||0)*1.4);s.r1.material.opacity=.32+.22*sm(.15,1,s.t)+(s.flare||0);s.r2.material.opacity=.09+.10*sm(.15,1,s.t);
    if(s.big&&defs.some(b=>b.absT>0&&b.absS===s&&b.absPh===0))s.v.multiplyScalar(Math.pow(.04,dt));
    F.lens={pos:p,r:rc*s.g.scale.x,k:Math.min(.85,.35+s.k*.5)*Math.min(1,sm(.09,.55,s.t)*1.4)*(s.big?(s.fm?Math.min(1,tg*1.3):0):Math.min(1,s.t*2))};s.rc=rc;{const dh=p.distanceTo(H.pos),mn=rc*1.25+50;if(dh<mn){T1.copy(p).sub(H.pos).normalize();p.copy(H.pos).addScaledVector(T1,mn)}}
    s.embers=(s.embers||0)+(s.t<.15?0:dt*(s.big?110:48));const emitCount=Math.floor(s.embers);s.embers-=emitCount;for(let q=0;q<emitCount;q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=rc*rnd(1.7,3.2);emit(p.x+Math.cos(a)*qq*R,p.y+u*R,p.z+Math.sin(a)*qq*R,-Math.cos(a)*qq*R*3.2-s.v.x*.25+Math.sin(a)*R*.9,-u*R*3.2-s.v.y*.25,-Math.sin(a)*qq*R*3.2-s.v.z*.25-Math.cos(a)*R*.9,.38,2.4+(s.big?Math.min(rc*.02,14):0),q%2?0xffc040:0xffffff,.5)}
    let hit=s.t>s.life;
    if(s.big){
      for(const be of beasts)if(beastOK(be)&&p.distanceTo(be.pos)<rc*1.5+be.L*.3){hitBeast(be,99,be.pos);s.absorbed+=.5}
      for(const b of defs){if((b.cutT>0&&!b.mesh2)||b.absT>0||F.landed===b)continue;if(p.distanceTo(b.ctr)<b.R+rc*1.4+(s.fm?500:0)){b.absT=1;b.absS=s;b.absPh=0;b.absK=0;b.absTo=null;b.absP=null;if(!(b.cutT>0))b.cutT=1e-6;if(b.atmM)b.atmM.visible=false}}
      for(const e of tgtsShips()){if(!e.m.visible)continue;const d=p.distanceTo(e.m.position),zone=rc*4+300;
        if(d<zone){if(e.sc0===undefined)e.sc0=e.m.scale.x;e._s=S.t;e.suck=Math.min(1,(e.suck||0)+dt*(.5+zone/Math.max(d,30)*.6));const q=e.suck;
          e.m.position.lerp(p,clamp(dt*(.6+3.5*q*q),0,1));e.m.lookAt(p);e.m.scale.set(e.sc0*(1-.7*q),e.sc0*(1-.7*q),e.sc0*(1+3.5*q));e.m.rotateZ(S.t*8*q);
          if(Math.random()<.5)emit(e.m.position.x+rnd(-20,20),e.m.position.y+rnd(-20,20),e.m.position.z+rnd(-20,20),(p.x-e.m.position.x)*1.5,(p.y-e.m.position.y)*1.5,(p.z-e.m.position.z)*1.5,.5,2.2,0xffb050,.5);
          if(q>=.97||d<rc*.7){e.m.scale.setScalar(e.sc0);killShip(e,true);s.absorbed++}}}
      if(G.A)for(let k2=0;k2<G.AN;k2++){const o=G.A[k2];if(o.alive&&p.distanceTo(o.p)<rc*1.6+60)G.astBreak(k2,0)}
    }else{
      if(!hit&&!s.boss){for(const g of sparks){if(g.big&&g.ph===0&&!g.boss&&g!==s&&g.t>1.2&&p.distanceTo(g.g.position)<(g.rc||g.r)*1.05){g.boss=true;g.life=0;summonBoss(g.g.position,g.rc||g.r);hit=true;break}}
        if(!hit)for(const bh of bhs){if(!bh.boss&&p.distanceTo(bh.ctr)<bh.Rs*1.15){bh.boss=true;summonBoss(bh.ctr,bh.Rs*2.2);hit=true;break}}}
      if(!hit)for(const b of defs){if(b.cutT>0)continue;T1.copy(p).sub(b.ctr);const L=T1.length();if(L<b.R*1.06&&L<heightAt(b,T1.normalize())+4){hit=true;break}}
      if(!hit)for(const be of beasts)if(beastOK(be)&&p.distanceTo(be.pos)<be.L*.3+10+r){hit=true;break}
      if(!hit){
        const d=p.clone().sub(prev),L=d.length();d.normalize();
        let best=L+1,consume=null,source=null;
        const offer=(c,R,fn)=>{const t=entry(prev,d,c,R+Math.min(32,r));if(t<=L&&t<best){consume=fn;source=c;best=t}};
        for(const e of tgtsShips())if(e.m.visible&&e!==F.dock&&!(e.dying>0)&&!(e.suck>0))offer(e.m.position,e.m.scale.x*1.1,()=>{killShip(e,true)});
        if(G.A)for(let k2=0;k2<G.AN;k2++){const a=G.A[k2];if(a.alive)offer(a.p,a.s,()=>{a.alive=false})}
        if(consume){p.copy(prev).addScaledVector(d,best);for(let j=0;j<20;j++){
           const v=source.clone().add(V(rnd(-12,12),rnd(-12,12),rnd(-12,12))),dv=p.clone().sub(v).multiplyScalar(5);
           emit(v.x,v.y,v.z,dv.x,dv.y,dv.z,.2,1.3,j%3?0x9d62ff:0xffe6be,0)}
          consume();s.absorbed=1;hit=true;s.micro=true;burst(p,16,75,.25,2,0xac74ff)}
      }}
    if(hit){s.ph=1;s.t=0;s.v.set(0,0,0);for(const b of defs)if(b.absT>0&&b.absS===s&&b.absPh===0&&b.absK<1)b.absPh=1}}
  else{const k=s.t/.8,rc=s.rc||r;const sc=s.big?rc*(1-k*.85):r+k*11;setBH(s,Math.max(.1,sc),1-k*.5);F.lens={pos:p,r:Math.max(.1,sc),k:Math.max(0,1-k)*.9};
    for(let q=0;q<(s.big?16:9);q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=(s.big?rc*rnd(1.4,2.2):rnd(90,130));emit(p.x+Math.cos(a)*qq*R,p.y+u*R,p.z+Math.sin(a)*qq*R,-Math.cos(a)*qq*R*2.4+Math.sin(a)*40,-u*R*2.4,-Math.sin(a)*qq*R*2.4-Math.cos(a)*40,.5,3.2+(s.big?Math.min(rc*.01,10):0),q%2?0xffd070:0xffffff,.3)}
    if(s.micro)s.g.scale.setScalar(Math.max(.01,1-s.t/.29));if(s.t>(s.micro?.29:.8)){if(!s.micro)sparkBoom(s);scene.remove(s.g);sparks.splice(i,1)}}}
  if(!sparks.length&&!(bhP&&bhP.g.visible))F.lens=null}

/* ===== STWÓRCA: tworzenie planet i budowanie ===== */
const KND=[['tree','Drzewo',20],['crystal','Kryształ',30],['mushroom','Grzyb',15],['boulder','Głaz',10],['pillar','Filar',25],['X','Rozbiórka',0]];
F.kind=0;F.pt=0;F.tip='';F.tipT=0;const PCOST=150,MADE_R=520;let madeN=0;
addEventListener('keydown',e=>{if(S.mode!=='free'||e.repeat)return;if(e.code==='KeyC')F.kind=(F.kind+1)%KND.length;if(e.code==='KeyV')F.pt=(F.pt+1)%F.unl.length});
const tip=t=>{F.tip=t;F.tipT=2.6};
function creatorRay(to){texInit();const d=T3.copy(to).sub(_mz),L=d.length();d.multiplyScalar(1/L);
  for(let i=0;i<46;i++){const t=Math.random()*L;emit(_mz.x+d.x*t+rnd(-3,3),_mz.y+d.y*t+rnd(-3,3),_mz.z+d.z*t+rnd(-3,3),d.x*rnd(200,900),d.y*rnd(200,900),d.z*rnd(200,900),rnd(.3,.6),rnd(2.5,5),i%2?0x7affc8:0xffffff,.5)}
  burst(to,26,200,.7,6,0x7affc8);flash(.12,'#bfffe0');S.shake=Math.max(S.shake,.25);SFX.create&&SFX.create()}
F.mk=(p,t)=>makePlanet(p,t);F.dbgL=()=>({land,defs});
function makePlanet(pos,type){const src=defs.find(d=>d.n===type&&!d.made)||defs[0];madeN++;
  const b={n:src.n,R:MADE_R,c:[pos.x,pos.y,pos.z],pal:src.pal,seed:40+madeN*13,g:80,atm:src.atm,seaQ:src.seaQ,cloud:src.cloud,water:src.water,deep:src.deep,rock:src.rock,snow:src.snow,made:true,seg:[200,120],birth:0,built:[]};
  mkP(b);defs.push(b);const grp=new THREE.Group();grp.userData.b=b;scene.add(grp);propGroups.push(grp);b.col=[];b.grp=grp;
  b.mesh.scale.setScalar(.001);grp.scale.setScalar(.001);return b}
/* --- formowanie planety: time-lapse akrecja -> magma -> stygnięcie -> oceany/atmosfera/chmury, wg typu --- */
const FORM={ZIELONA:{h1:0xffd060,h2:0xff3a10,deb:0xffc080,cool:[.3,.62],water:[.58,.82],atm:[.66,.95],cloud:[.84,1],dust:0},
  LODOWA:{h1:0xeaf8ff,h2:0x7fc8ff,deb:0xcfeeff,cool:[.3,.5],water:[.45,.7],atm:[.6,.9],cloud:[.8,1],dust:0,ice:1},
  PIASKOWA:{h1:0xffb040,h2:0xb01400,deb:0xffa060,cool:[.3,.78],water:[9,9],atm:[.75,1],cloud:[.85,1],dust:1}};
function formShell(b,F0){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uH:{value:1},uT:{value:0},c1:{value:new THREE.Color(F0.h1)},c2:{value:new THREE.Color(F0.h2)},uCut:b.cutU},
  vertexShader:'varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uH,uT;uniform vec3 c1,c2;uniform vec4 uCut;varying vec3 vP,vW;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 q=normalize(vP)*3.+vec3(0.,uT*.15,0.);float n=vn(q)*.5+vn(q*2.3+uT*.1)*.3+vn(q*5.1)*.2;
 float th=1.04-uH*1.05;float m=smoothstep(th,th+.1,n);float edge=smoothstep(th+.1,th+.02,n)*(1.-smoothstep(th,th+.02,n));
 vec3 hot=mix(c2,c1,smoothstep(.35,.85,n+uH*.25));float crack=smoothstep(th-.06,th+.02,n);
 vec3 col=hot*(.9+.9*n)+c1*edge*.6;float a=max(m,crack*.0)*(.25+.75*smoothstep(0.,.25,uH+.05));
 if(dot(vW,uCut.xyz)+uCut.w<0.)discard;gl_FragColor=vec4(col,clamp(a*.96,0.,.97));}`});
  const sh=new THREE.Mesh(new THREE.SphereGeometry(b.R*1.006,96,64),m);sh.renderOrder=.8;b.mesh.add(sh);return {sh,m}}
function madeUpdate(dt){for(const b of defs){if(!b.made||b.birth>=1||b.absT>0)continue;
    const F0=FORM[b.n]||FORM.ZIELONA;
    if(!b.fx){b.fx=formShell(b,F0);b.fx.t0=0;if(b.wm)b.wm.scale.setScalar(.9);b.atmM.material.uniforms.col.value.setHex(b.atm).multiplyScalar(0);if(b.cl)b.cl.visible=false}
    b.birth=Math.min(1,b.birth+dt/11);const k=b.birth,fx=b.fx,W3=(x,a,c)=>clamp((x-a)/(c-a),0,1);
    const grow=ease(W3(k,0,.3));b.mesh.scale.setScalar(Math.max(.001,grow));b.grp.scale.setScalar(Math.max(.001,grow));b.grp.position.copy(b.ctr).multiplyScalar(1-grow);
    fx.m.uniforms.uT.value+=dt*3;
    const cl=F0.cool;fx.m.uniforms.uH.value=1-W3(k,cl[0],cl[1]);
    // faza A: akrecja — pył i okruchy spiralnie zlatują się do rosnącej kuli
    if(k<.34){const n=Math.round(16*(1-W3(k,.2,.34))+4);for(let i=0;i<n;i++){const a=rnd(0,6.283),u=rnd(-.5,.5),q=Math.sqrt(1-u*u),R=b.R*rnd(1.3,3.4)*(1.2-k*.9);
      emit(b.ctr.x+Math.cos(a)*q*R,b.ctr.y+u*R*.6,b.ctr.z+Math.sin(a)*q*R,-Math.cos(a)*q*R*1.5+Math.sin(a)*R*1.3,-u*R*.9,-Math.sin(a)*q*R*1.5-Math.cos(a)*R*1.3,.8,F0.ice?4:5,i%3?F0.deb:0xffffff,.2)}}
    // uderzenia planetoid (błyski + iskry na powierzchni) — częściej na początku
    if(k<.62&&Math.random()<dt*(F0.ice?3:6)*(1.2-k)){const a=rnd(0,6.283),u=rnd(-1,1),q=Math.sqrt(1-u*u),P=V(b.ctr.x+Math.cos(a)*q*b.R*grow,b.ctr.y+u*b.R*grow,b.ctr.z+Math.sin(a)*q*b.R*grow);
      burst(P,F0.ice?14:24,b.R*.5,.8,F0.ice?6:9,F0.ice?0xeaf8ff:0xffb060);S.shake=Math.max(S.shake,.05)}
    // zielone/lodowe światy: ocean kondensuje (poziom wody rośnie); pustynny: burze pyłowe
    if(b.wm){const w=ease(W3(k,F0.water[0],F0.water[1]));b.wm.scale.setScalar(.9+.1*w)}
    if(F0.dust&&k>.5&&k<.92&&Math.random()<.9){const a=rnd(0,6.283),u=rnd(-.7,.7),q=Math.sqrt(1-u*u),R=b.R*1.02;emit(b.ctr.x+Math.cos(a)*q*R,b.ctr.y+u*R,b.ctr.z+Math.sin(a)*q*R,Math.sin(a)*b.R*.9,0,-Math.cos(a)*b.R*.9,1.4,9,0xd9a060,.4)}
    b.atmM.material.uniforms.col.value.setHex(b.atm).multiplyScalar(ease(W3(k,F0.atm[0],F0.atm[1])));
    if(b.cl){const c=W3(k,F0.cloud[0],F0.cloud[1]);b.cl.visible=c>0;b.cl.scale.setScalar(.94+.06*ease(c))}
    if(b.birth>=1){b.mesh.scale.setScalar(1);b.grp.scale.setScalar(1);b.grp.position.set(0,0,0);b.mesh.remove(fx.sh);fx.sh.geometry.dispose();fx.m.dispose();b.fx=null;
      if(b.wm)b.wm.scale.setScalar(1);b.atmM.material.uniforms.col.value.setHex(b.atm);if(b.cl){b.cl.visible=true;b.cl.scale.setScalar(1)}
      burst(b.ctr,60,600,1.2,14,0x7affc8);flash(.3,'#bfffe0')}}}
function creatorFire(){F.evCreate=S.t+1e-6;aimDir(_ad,_mz);camera.getWorldDirection(_cd);W.cd=.4;W.castT=.3;W.rec=3;
  let hb=null,ht=1e9;for(const b of defs){if(!b.made||b.absT>0||b.birth<1)continue;T1.copy(b.ctr).sub(camera.position);const tc=T1.dot(_cd),d2=T1.lengthSq()-tc*tc,RR=b.R*1.06;if(tc>0&&d2<RR*RR){const t=tc-Math.sqrt(RR*RR-d2);if(t>0&&t<ht&&t<9000){ht=t;hb=b}}}
  if(hb){const kd=KND[F.kind],hp=V().copy(camera.position).addScaledVector(_cd,ht);creatorRay(hp);
    if(kd[0]==='X'){let bi=-1,bd=120;hb.built.forEach((q,i)=>{const d=q.mesh.position.distanceTo(hp);if(d<bd){bd=d;bi=i}});
      if(bi<0){tip('Nic tu nie stoi');return}const q=hb.built.splice(bi,1)[0];hb.grp.remove(q.mesh);q.mesh.material.dispose();hb.col=[].concat(...hb.built.map(z=>z.c));F.res+=Math.round(q.cost*.5);burst(hp,20,160,.6,6,0xffd070);return}
    if(F.res<kd[2]){tip('Za mało materii: '+kd[2]);return}
    const d=V().copy(hp).sub(hb.ctr).normalize(),m=F.mkProp&&F.mkProp(hb,kd[0],d);
    if(m){F.res-=kd[2];m.cost=kd[2]}else tip('Tu nie da się budować');return}
  if(F.res<PCOST){tip('Za mało materii: '+PCOST+' — zdobywaj ją czarną dziurą, pochłaniając planety');return}
  const pos=V().copy(camera.position).addScaledVector(_cd,1800);
  for(const b of defs){if(b.absT>0)continue;if(pos.distanceTo(b.ctr)<b.R+MADE_R+500){tip('Za blisko innej planety');return}}
  F.res-=PCOST;creatorRay(pos);const ty=F.unl[F.pt%F.unl.length];makePlanet(pos,ty);burst(pos,80,500,1,10,0x7affc8);SFX.win&&SFX.win()}
// Cosmic Bolt — Solar Ray (motion/helios.js)
W.tier=0;
F.solar=solar(G,F,{ships:tgtsShips,beasts,ok:beastOK,ship:hitShip,beast:hitBeast});
function fireLaser(){W.lz={t:0,dur:1.4,acc:0,tier:W.tier};W.cd=1.7;W.rec=4;W.castT=.5;SFX.bolt?.()}
function laserSmash(dt){const z=W.lz;if(!z||!z.len||!F.solar.beam.visible)return;z.sm=(z.sm||0)+dt;if(z.sm<.2)return;z.sm=0;const bm=F.solar.beam;T2.set(1,0,0).applyQuaternion(bm.quaternion);const len=z.len;
  for(let tt=0;tt<=len;tt+=300)F.smash(T3.copy(bm.position).addScaledVector(T2,tt-len/2),70,40);F.smash(T3.copy(bm.position).addScaledVector(T2,len/2),110,60)}

// ===== niszczenie surowców (drzewa, kryształy, grzyby, głazy, filary) =====
const _zm=new THREE.Matrix4().makeScale(0,0,0);const PCOL={tree:0x7ad060,crystal:0x9fe8ff,mushroom:0xd080ff,boulder:0xb8a890,pillar:0xe0c090};
F.smash=function(pos,rad,maxN=60){let n=0;
  for(const b of defs){if(!b.ci||!b.col||b.cutT>0&&0)continue;if(pos.distanceToSquared(b.ctr)>(b.R*1.25)*(b.R*1.25))continue;const c=b.col;
    for(let j=0;j<c.length&&n<maxN;j+=5){const r=c[j+3];if(r<=0)continue;const dx=c[j]-pos.x,dy=c[j+1]-pos.y,dz=c[j+2]-pos.z;const rr=rad+r+c[j+4]*.4;if(dx*dx+dy*dy+dz*dz>rr*rr)continue;
      const q=j/5,im=b.ci[q*3],ix=b.ci[q*3+1],kind=b.ci[q*3+2];if(!im)continue;im.setMatrixAt(ix,_zm);im.instanceMatrix.needsUpdate=true;
      T2.set(c[j],c[j+1],c[j+2]);const h=c[j+4];c[j]=c[j+1]=c[j+2]=1e9;c[j+3]=0;n++;
      burst(T2,6+Math.min(10,Math.round(h*.12)),70+h*1.2,.7,3+h*.03,PCOL[kind]||0xb8a890);F.res=(F.res||0)+(kind==='crystal'?3:1)}}
  if(n>0){S.shake=Math.max(S.shake,Math.min(.5,.1+n*.02));SFX.boom&&n>3&&SFX.boom(.3)}return n};
function smashAhead(k){const gs=Math.max(1,S.grow||1);camera.getWorldDirection(_cd);T1.copy(H.pos).addScaledVector(_cd,55*gs);F.smash(T1,(60+25*k)*gs)}
function shellFade(){for(const b of defs){const d=camera.position.distanceTo(b.ctr);const f=clamp((d-b.R*1.0)/(b.R*.2),0,1);const u=b.atmM&&b.atmM.material.uniforms.uF;if(u)u.value=f;const v=b.cl&&b.cl.material.uniforms.uF;if(v)v.value=clamp((d-b.R*1.02)/(b.R*.16),0,1)}}
function combat(dt){shellFade();craterUpdate(dt);findHand();
  if(W.cmbT>0)W.cmbT-=dt;if(W.sc&&!(W.pq&&W.pq.length))W.sc=0;if(W.pq&&W.pq.length){for(const p of W.pq)p.t-=dt;while(W.pq.length&&W.pq[0].t<=0){const f=W.pq.shift().fn;if(!S.over)f()}}W.cd-=dt;W.rec=Math.max(0,W.rec-dt);W.swing=Math.max(0,W.swing-dt);W.castT=Math.max(0,(W.castT||0)-dt);muzzle(_mz);S.muzzle=_mz;
  wavesUpdate(dt);sparksUpdate(dt);laserSmash(dt);bladeUpdate(dt);poseUpdate();bowFxEnd(dt);
  if(S.over){W.lz=null;W.ch=false;S.lmbDown=S.lmbUp=false;return}
  if(S.lmbDown){S.lmbDown=false;W.ch=true;W.hold=0;W.cK=0;W.lzK=0;W.mode=S.aim?1:0;
    if(S.aim){if(W.wpn===0&&W.cd<=0){shoot();W.cd=.15}}
    else if(W.cd<=0&&W.wpn!==3)slash();
    if(W.wpn===3&&W.cd<=0)creatorFire()}
  if(W.ch&&S.lmb){W.hold+=dt;
    if(W.mode===1&&S.aim){if(W.wpn===0&&W.cd<=0){shoot();W.cd=.15/(S.multi>0?1.6:1)}
      if(W.wpn===2&&!W.lz&&W.cd<=0){W.lzK=clamp(W.hold+1e-8,0,1)}
      if(W.wpn===1&&W.cd<=0&&W.hold>.22){W.bhK=clamp((W.hold-.22)/2.6,0,1);bhChargeFx(W.bhK)}}
    else if(W.mode===0&&W.wpn!==3){const k=clamp((W.hold-.4)/1.1,0,1);if(k>0&&W.cd<=.9){const was=W.cK;W.cK=k;chargeFx(k*.8,true);if(k>=1&&was<1){burst(H.pos,24,160,.5,5,0xffffff);SFX.seal&&SFX.seal();flash(.12,'#ffe9a0')}}}}
  if(S.lmbUp){S.lmbUp=false;
    if(W.ch){if(W.mode===1&&W.wpn===1&&W.cd<=0)spark(W.bhK||0);else if(W.mode===1&&S.aim&&W.wpn===2&&W.lzK>=1&&!W.lz)fireLaser();else if(W.mode===0&&W.cK>=1&&W.cd<=.9)solarCut()}
    W.ch=false;W.hold=0;W.cK=0;W.lzK=0;W.bhK=0;if(bhP)bhP.g.visible=false}
  if(!S.lmb&&W.ch){W.ch=false;W.cK=0;W.lzK=0;W.bhK=0;if(bhP)bhP.g.visible=false}}

// pozy miecza: kierunki segmentów (ramię, przedramię, klinga) w układzie modelu (+Y góra, +Z przód, prawa strona = -X)
const PD={
  idle:{u:[-.28,-.86,.42],f:[-.12,.28,.95],b:[-.1,.93,.36]},
  run:{u:[-.16,-.72,-.68],f:[-.2,.2,.96],b:[-.08,.55,-.83]},
  fly:{u:[-.32,-.78,-.54],f:[-.18,-.46,-.87],b:[-.02,.12,-.99]},
  solar:{u:[-.42,.88,-.2],f:[-.1,1,.08],b:[0,1,-.05]},
  bh:{u:[-.2,.3,.93],f:[-.08,.5,.86],b:[0,.82,.57]},
  cast:{u:[-.18,.12,.98],f:[-.08,.1,.99],b:[0,.12,.99]}};
const SWK=[ // [zamach, cięcie]
  [{u:[-.72,.5,-.4],f:[-.45,.88,-.15],b:[-.5,.78,-.38]},{u:[.08,-.32,.94],f:[.32,-.4,.86],b:[.78,-.42,.46]},-28,30],
  [{u:[.35,-.35,.62],f:[.52,-.1,.84],b:[.72,-.2,.66]},{u:[-.72,.12,.68],f:[-.72,.25,.64],b:[-.82,.42,.38]},30,-32],
  [{u:[-.32,.94,-.22],f:[-.12,1,-.1],b:[0,.92,-.38]},{u:[-.1,-.12,.99],f:[0,-.22,.98],b:[0,-.36,.93]},-5,6]];
F.pose={u:[...PD.idle.u],f:[...PD.idle.f],b:[...PD.idle.b],y:0,w:0,tw:0,tu:[...PD.idle.u],tf:[...PD.idle.f],tb:[...PD.idle.b],ty:0};
const ease=t=>t*t*(3-2*t);
const nl=(A,B,k)=>{const o=[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k],l=Math.hypot(...o)||1;return [o[0]/l,o[1]/l,o[2]/l]};
function poseUpdate(){const P=F.pose;const gnd=!!(F.landed||F.dock);
  let base=PD.idle;
  if(!gnd||F.swim)base=PD.fly;else if(F.ja>.3||F.act==='Running'||(F.act==='Walking'&&Math.abs(F.ts)>.2))base=PD.run;
  let tu=base.u,tf=base.f,tb=base.b,y=0;
  if(W.swing>0){const u=clamp(1-W.swing/.36,0,1),v=SWK[W.var|0],A=v[0],B=v[1];let k;
    if(u<.3){k=ease(u/.3);tu=nl(base.u,A.u,k);tf=nl(base.f,A.f,k);tb=nl(base.b,A.b,k);y=v[2]*k}
    else if(u<.58){k=ease((u-.3)/.28);tu=nl(A.u,B.u,k);tf=nl(A.f,B.f,k);tb=nl(A.b,B.b,k);y=v[2]+(v[3]-v[2])*k}
    else{k=ease((u-.58)/.42);tu=nl(B.u,base.u,k);tf=nl(B.f,base.f,k);tb=nl(B.b,base.b,k);y=v[3]*(1-k)}}
  else if(W.ch&&W.mode===0&&W.hold>.12){const k=ease(clamp((W.hold-.12)*3,0,1)),tr=(W.cK||0)*.05;tu=nl(base.u,PD.solar.u,k);tf=nl(base.f,PD.solar.f,k);tb=nl(base.b,[PD.solar.b[0]+Math.sin(S.t*50)*tr,PD.solar.b[1],PD.solar.b[2]],k)}
  else if(W.ch&&W.mode===1&&W.wpn===1&&W.hold>.1){const k=ease(clamp((W.hold-.1)*3,0,1));tu=nl(base.u,PD.bh.u,k);tf=nl(base.f,PD.bh.f,k);tb=nl(base.b,PD.bh.b,k)}
  else if(W.castT>0){const k=Math.min(1,W.castT*6);tu=nl(base.u,PD.cast.u,k);tf=nl(base.f,PD.cast.f,k);tb=nl(base.b,PD.cast.b,k)}
  P.tu=tu;P.tf=tf;P.tb=tb;P.ty=y;P.tw=(W.blade>.08&&!S.clip)?1:0}
function shoot(){F.evPulse=S.t+1e-6;aimDir(_ad,_mz);G.fire(_ad.clone());W.rec=3.5;W.castT=.18}
function chargeFx(k,melee){texInit();const p=melee?T3.copy(H.pos).addScaledVector(up,4):_mz;
  for(let i=0,N=2+Math.round(k*5);i<N;i++){const a=rnd(0,6.283),u=rnd(-1,1),r=Math.sqrt(1-u*u),R=rnd(30,56)*(1.2-k*.5);emit(p.x+Math.cos(a)*r*R,p.y+u*R,p.z+Math.sin(a)*r*R,-Math.cos(a)*r*R*2.6,-u*R*2.6,-Math.sin(a)*r*R*2.6,.45,1.2+k*1.4,i%3?0xffd070:0xffffff,.3)}
}
// ===== rozpołowienie planety =====
function dupeMat(m,U){const c=m.clone();if(m.isShaderMaterial){c.uniforms.uCut=U;return c}return cutify(c,U,m.__base)}
const CUT_HOLD=5.5,CUT_BACK=1.4;
F.cleave=function(b,n){if(b.cutT>0||F.landed===b)return;
  b.cutT=.001;b.cutN=n.clone().normalize();b.cutU2={value:new THREE.Vector4(0,0,0,1)};
  const U2=b.cutU2;
  const m2=new THREE.Mesh(b.mesh.geometry,dupeMat(b.mesh.material,U2));m2.position.copy(b.mesh.position);
  if(b.wm){const w2=new THREE.Mesh(b.wm.geometry,dupeMat(b.wm.material,U2));w2.renderOrder=.5;m2.add(w2);b.wm2=w2}
  if(b.cl){const c2=new THREE.Mesh(b.cl.geometry,dupeMat(b.cl.material,U2));c2.renderOrder=1;m2.add(c2);b.cl2=c2}
  scene.add(m2);b.mesh2=m2;
  const g2=new THREE.Group();for(const im of b.grp.children){const i2=new THREE.InstancedMesh(im.geometry,dupeMat(im.material,U2),im.count);i2.instanceMatrix.copy(im.instanceMatrix);i2.instanceMatrix.needsUpdate=true;i2.count=im.count;i2.frustumCulled=false;g2.add(i2)}
  g2.userData.b=b;scene.add(g2);propGroups.push(g2);b.grp2=g2;
  const cm=()=>new THREE.ShaderMaterial({uniforms:{uT:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT;varying vec2 vU;${NOISE_GLSL}
void main(){float r=length(vU);float n=vn(vec3(vU*5.,uT*.4))*.6+vn(vec3(vU*11.,uT*.7))*.4;vec3 core=vec3(1.,.93,.6),mid=vec3(1.,.5,.08),crust=vec3(.17,.06,.03);float m=smoothstep(0.,.92,r+n*.28-.16);vec3 col=mix(core,mid,smoothstep(.1,.5,m));col=mix(col,crust,smoothstep(.5,.95,m));col+=vec3(1.,.6,.2)*step(.78,n)*.5*(1.-m);gl_FragColor=vec4(col*1.15,1.);}`});
  const capG=new THREE.CircleGeometry(b.R*1.045,96);b.capA=new THREE.Mesh(capG,cm());b.capB=new THREE.Mesh(capG,cm());scene.add(b.capA,b.capB);
  b.capA.quaternion.setFromUnitVectors(V(0,0,1),V().copy(b.cutN).negate());b.capB.quaternion.setFromUnitVectors(V(0,0,1),b.cutN);
  if(b.atmM)b.atmM.visible=false;
  b.cutBasis=(()=>{const u=V().crossVectors(b.cutN,Math.abs(b.cutN.y)<.9?V(0,1,0):V(1,0,0)).normalize();return [u,V().crossVectors(b.cutN,u).normalize()]})();
  flash(.5,'#ffe9a0');S.shake=Math.max(S.shake,1);SFX.boom&&SFX.boom(2);burst(b.ctr,1,1,1,1,0xffffff)};
function healCut(b,quiet){b.cutT=0;b.cutU.value.set(0,0,0,1);b.mesh.position.copy(b.ctr);b.grp.position.set(0,0,0);
    scene.remove(b.mesh2,b.capA,b.capB,b.grp2);const ix=propGroups.indexOf(b.grp2);if(ix>=0)propGroups.splice(ix,1);
    b.mesh2.traverse(o=>{if(o.material&&o!==b.mesh)o.material.dispose&&o.material.dispose()});b.mesh2=null;b.wm2=b.cl2=null;b.grp2=null;b.capA=b.capB=null;if(b.atmM)b.atmM.visible=true;
    if(!quiet){flash(.3,'#ffe9a0');burst(b.ctr,1,1,1,1,0xffffff)}}
function cleaveUpdate(dt){for(const b of defs){if(!(b.cutT>0)||b.absT>0)continue;b.cutT+=dt;const t=b.cutT;
  let k;if(t<1.6)k=1-Math.pow(1-t/1.6,3);else if(t<CUT_HOLD)k=1;else if(t<CUT_HOLD+CUT_BACK){const u=(t-CUT_HOLD)/CUT_BACK;k=1-u*u*(3-2*u)}else k=0;
  const tr=t<1.6?(1-t/1.6)*b.R*.012:0,off=b.R*.36*k;const n=b.cutN;
  const jx=tr?rnd(-tr,tr):0;
  b.mesh.position.copy(b.ctr).addScaledVector(n,off).x+=jx;b.mesh2.position.copy(b.ctr).addScaledVector(n,-off).x-=jx;
  b.grp.position.copy(n).multiplyScalar(off);b.grp.position.x+=jx;b.grp2.position.copy(n).multiplyScalar(-off);b.grp2.position.x-=jx;
  const pA=T1.copy(b.ctr).addScaledVector(n,off),pB=T2.copy(b.ctr).addScaledVector(n,-off);
  b.cutU.value.set(n.x,n.y,n.z,-n.dot(pA));b.cutU2.value.set(-n.x,-n.y,-n.z,n.dot(pB));
  b.capA.position.copy(pA);b.capB.position.copy(pB);b.capA.material.uniforms.uT.value=S.t;b.capB.material.uniforms.uT.value=S.t;
  if(k>.05&&t<7){const [u,w]=b.cutBasis;for(let i=0;i<9;i++){const a=rnd(0,6.283),ca=Math.cos(a),sa=Math.sin(a),sg=Math.random()<.5?1:-1;const R=b.R*1.03;
    const px=b.ctr.x+(u.x*ca+w.x*sa)*R+n.x*off*sg,py=b.ctr.y+(u.y*ca+w.y*sa)*R+n.y*off*sg,pz=b.ctr.z+(u.z*ca+w.z*sa)*R+n.z*off*sg;
    emit(px,py,pz,(u.x*ca+w.x*sa)*60+n.x*sg*-30,(u.y*ca+w.y*sa)*60+n.y*sg*-30,(u.z*ca+w.z*sa)*60+n.z*sg*-30,rnd(1,2.2),rnd(8,16),Math.random()<.5?0xffb030:0xffe9a0,.5)}}
  if(t>CUT_HOLD-1.5&&t<CUT_HOLD+CUT_BACK&&Math.random()<.9){const sg=Math.random()<.5?1:-1,a=rnd(0,6.283),[u,w]=b.cutBasis,R=b.R*rnd(.2,1);emit(b.ctr.x+(u.x*Math.cos(a)+w.x*Math.sin(a))*R+n.x*off*sg,b.ctr.y+(u.y*Math.cos(a)+w.y*Math.sin(a))*R+n.y*off*sg,b.ctr.z+(u.z*Math.cos(a)+w.z*Math.sin(a))*R+n.z*off*sg,rnd(-1,1)*b.R*.6,rnd(-1,1)*b.R*.6,rnd(-1,1)*b.R*.6,rnd(1.2,2.4),rnd(10,26),Math.random()<.5?0xffb030:0x8a7a6a,.5)}
  if(t>=CUT_HOLD+CUT_BACK){const m=b.mesh;burst(b.ctr,200,b.R*1.2,1.8,24,0xffb030);burst(b.ctr,120,b.R*.8,1.5,16,0xffffff);flash(.5,'#ffe9a0');S.shake=Math.max(S.shake,1.2);SFX.boom&&SFX.boom(2);
    b.absT=1;b.absS=null;b.absPh=2;b.absK=1;b.absWait=75;b.absTo=null;b.absP=null;healCut(b,true);b.cutT=1e-6;m.quaternion.identity();m.scale.setScalar(1);b.grp.quaternion.identity();b.grp.scale.setScalar(1);m.visible=false;b.grp.visible=false;F.res+=Math.round(b.R/10);
    if(b.made){scene.remove(m,b.grp);const ix=propGroups.indexOf(b.grp);if(ix>=0)propGroups.splice(ix,1);const di=defs.indexOf(b);if(di>=0)defs.splice(di,1)}}}}
F.spWant=false;
addEventListener('keydown',e=>{if(S.mode==='free'&&!e.repeat&&e.code==='KeyQ')F.spWant=!F.spWant});
function stellar(dt){if(F.sl<=3)F.slLock=true;else if(F.sl>=30)F.slLock=false;
  if(F.slLock||S.over)F.spWant=false;
  const want=!!F.spWant&&F.sl>3&&!S.over;F.slOn=want;
  F.sl=clamp(F.sl+(want?(S.buffs&&S.buffs.light?0:-5):11)*dt,0,100);
  sunUpdate(dt,want);
  if(!beasts.some(b=>b.state==='tamed'))lanternLight.intensity=lerp(lanternLight.intensity,0,dt*3)}
F.post=function(dt){F.orbits.update(dt);F.cosmos?.update(dt);for(const b of defs){if(b.cl)b.cl.material.uniforms.uT.value=S.t;if(b.wm)b.wm.material.uniforms.uT.value=S.t;if(b.cl2)b.cl2.material.uniforms.uT.value=S.t;if(b.wm2)b.wm2.material.uniforms.uT.value=S.t}stellar(dt);madeUpdate(dt);pkUpdate(dt);combat(dt);cleaveUpdate(dt);if(F.sec)F.sec(dt);if(F.vd)F.vd(dt);
  // wygaszenie efektów
  let nearBH=null,dBH=1e9;
  for(const b of bhs){const d=H.pos.distanceTo(b.ctr);if(d<dBH){dBH=d;nearBH=b}}
  F.dBH=dBH;F.nearBH=nearBH;
  if(F.dock){S.slow=1;dockUpdate(dt);return}
  if(F.landed){S.slow=1;walk(dt);return}
  acc.set(0,0,0);let near=null,nd=1e9;
  for(const b of defs){if(b.cutT>0)continue;T1.copy(b.ctr).sub(H.pos);const d=T1.length();if(d<b.R*3){acc.addScaledVector(T1.normalize(),b.g*Math.pow(b.R/d,2))}if(d-b.R<nd){nd=d-b.R;near=b}}
  F.near=near;F.alt=nd;
  if(F.megaFly){if(near&&nd>near.R*.125+60){F.megaFly=false;flash(.25,'#ffe9a0');burst(H.pos,40,200,.8,7,0xffffff);S.shake=Math.max(S.shake,.5)}else if(F.megaT<=0&&H.gv.length()<60)F.megaFly=false}
  for(const b of bhs){T1.copy(b.ctr).sub(H.pos);const d=T1.length();if(d<b.Rs*9){acc.addScaledVector(T1.normalize(),BHK*Math.pow(b.Rs/d,2))}}
  const slow=nearBH?lerp(.16,1,sm(nearBH.Rs*1.1,nearBH.Rs*4.5,dBH)):1;S.slow=slow;
  H.gv.addScaledVector(acc,dt*slow);if(F.megaT>0)F.megaT-=dt;else H.gv.multiplyScalar(Math.exp(-.8*dt));H.pos.addScaledVector(H.gv,dt*slow);
  // kontakt z planetą
  if(F.lift>0)F.lift-=dt;
  for(const b of defs){if(F.lift>0)break;if(b.cutT>0)continue;T1.copy(H.pos).sub(b.ctr);const d=T1.length();if(d<b.R*1.06){T1.normalize();const hh=heightAt(b,T1);if(d<hh+1.5){H.pos.copy(b.ctr).addScaledVector(T1,hh+.3);land(b,T1.clone());return}}}
  // horyzont zdarzeń
  if(nearBH&&dBH<nearBH.Rs*1.04&&!S.over){H.inv=0;burst(H.pos,40,200,.8,6,0xffe0a0);hurt(999)}
  // spaghettyfikacja
  const k=nearBH?lerp(.3,1,sm(nearBH.Rs*1.0,nearBH.Rs*2.6,dBH)):1;heroRoot.scale.setScalar(G.hscale*k);
  for(const be of beasts)beastUpdate(be,dt)
};
const _bs=()=>{for(const be of beasts)if(F.landed)beastUpdate(be,.016)};
F.shotHit=(p,r)=>{
  for(const e of tgtsShips()){if(e.m.visible&&e.suck!==1&&p.distanceTo(e.m.position)<e.m.scale.x*1.1+r){hitShip(e,1,p);return true}}
  for(const b of defs){if(b.cutT>0)continue;T1.copy(p).sub(b.ctr);const d=T1.length();if(d<b.R*1.06){const hh=heightAt(b,T1.normalize());if(d<hh+1){burst(p,16,120,.6,5,b.atm);return true}}}
  for(const b of bhs)if(p.distanceTo(b.ctr)<b.Rs*1.05)return true;
  for(const be of beasts){if(be.state==='hidden'||be.state==='dead'||be.state==='tamed'||be.sc<.5)continue;
    const head=T1.copy(be.fwdv).multiplyScalar(be.L*.3).add(be.pos);
    if(p.distanceTo(head)<be.L*.2+r||p.distanceTo(be.pos)<be.L*.28+r){be.hp--;be.angry=true;be.trust=0;SFX.hit();burst(p,22,200,.6,6,0xff3aa0);S.shake=Math.max(S.shake,.2);
      if(be.state==='circle'&&Math.random()<.3){be.state='tele';be.t=0;be.tgt.copy(H.pos)}
      if(be.hp<=0)beastDie(be);return true}}
  return false};
F.lockT=test=>{for(const be of beasts)if(be.state!=='hidden'&&be.state!=='dead'&&be.state!=='tamed'&&be.sc>.5)test(be.pos,be.L*.3,be.angry?'head':'peace')};

/* --- HUD: markery, podpowiedzi --- */
const hud=$('hud'),box=document.createElement('div');box.style.cssText='position:absolute;inset:0;pointer-events:none';hud.appendChild(box);
const mk=(t,col)=>{const d=document.createElement('div');d.className='ink';d.style.cssText='position:absolute;left:0;top:0;font-size:10.5px;letter-spacing:.06em;color:'+col+';text-align:center;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none';d.innerHTML='<div style="font-size:12px;line-height:1">◆</div><div class="n" style="opacity:.85"></div>';box.appendChild(d);return d};
const targets=[...defs.map(b=>({o:b,el:mk(0,'#8fe6ff'),pos:b.ctr,name:b.n})),...bhs.map(b=>({o:b,el:mk(0,'#ff8ad8'),pos:b.ctr,name:'CZARNA DZIURA · '+b.n}))];
const pr=document.createElement('div');pr.className='ink';pr.style.cssText='position:absolute;left:50%;bottom:96px;transform:translateX(-50%);text-align:center;font-size:13px;color:#ffe08a;line-height:1.7;white-space:nowrap';box.appendChild(pr);
const warn=document.createElement('div');warn.className='ink';warn.style.cssText='position:absolute;left:50%;top:150px;transform:translateX(-50%);font-size:22px;color:#ff4a6a;opacity:0;transition:opacity .2s';box.appendChild(warn);
$('help').innerHTML='<b>MYSZ</b> kamera · <b>WASD</b> ruch · <b>PPM</b> celuj · <b>LPM</b> cięcie / strzał (przytrzymaj: Solar Cut) · <b>KÓŁKO</b> broń · <b>H</b> pomoc · <b>SPACJA</b> skok (przytrzymaj: mega skok; w locie zawis) · <b>SHIFT</b> dopalacz · <b>Q</b> Stellar Light · <b>E</b> start · <b>M</b> dźwięk';
const _p=V();
F.hud=function(dt){
  bendU.uT.value=S.t;const ds=bhs[0].disk.material.uniforms;
  for(const b of bhs){b.disk.material.uniforms.uT.value=S.t;b.halo.material.uniforms.uT.value=S.t;b.halo.lookAt(camera.position);b.pr.rotation.set(Math.PI/2,0,0)}
  // soczewka
  const asp=innerWidth/innerHeight,th=Math.tan(camera.fov*Math.PI/360);let i=0;
  for(const b of bhs){_p.copy(b.ctr).project(camera);const d=camera.position.distanceTo(b.ctr);let R=0;
    if(_p.z<1&&d>b.Rs*1.2&&d<b.Rs*16){R=Math.min(.42,(b.Rs*1.9)/(2*th*d)*clamp(1.4-d/(b.Rs*16),0,1)*.9);lens.uniforms.uC.value[i].set(_p.x*.5+.5,_p.y*.5+.5)}
    lens.uniforms.uR.value[i]=R;i++}
  lens.uniforms.uAsp.value=asp;
  // markery
  const camP=camera.position;
  for(const t of targets){const d=H.pos.distanceTo(t.pos);_p.copy(t.pos).project(camera);let x=_p.x,y=_p.y;const behind=_p.z>1;if(behind){x=-x;y=-y}
    const m=.8;let off=false;if(Math.abs(x)>m||Math.abs(y)>m||behind){off=true;const k=Math.max(Math.abs(x),Math.abs(y))||1;x=x/k*m;y=y/k*m*.88}
    t.el.style.transform='translate('+((x*.5+.5)*innerWidth)+'px,'+((-y*.5+.5)*innerHeight)+'px) translate(-50%,-50%)';
    const far=d>(t.o.Rs?t.o.Rs*14:t.o.R*4);{const fade=clamp(1.15-d/45000,.35,.85),mine=F.landed&&F.gb===t.o,nearOnly=t.sec&&d>11000;t.el.style.opacity=((off||far)&&!mine&&!nearOnly)?(off?fade*.8:fade):0}t.el.querySelector('.n').textContent=t.name+' · '+Math.round(d/10)+' km'}
  for(const t of targets)if(t.sec&&!t.keep)t.el.style.opacity=0;
  // podpowiedzi
  let txt='';
  if(F.landed)txt=F.landed.n+' · grawitacja '+(F.landed.g/90).toFixed(1)+' g<br><span style="color:#8fe6ff">E — start z planety</span>';
  else if(F.near&&F.alt<F.near.R*2.2)txt=F.near.n+' · wysokość '+Math.round(F.alt)+' · grawitacja '+(F.near.g*Math.pow(F.near.R/(F.alt+F.near.R),2)/90).toFixed(2)+' g'+(F.alt<250?'<br><span style="color:#fff">zwolnij i opadnij, aby wylądować (SPACJA = zawis)</span>':'');
  if(F.dock)txt='Wrak statku · odpoczywasz (+Qi) · <b style="color:#8fe6ff">E odlot</b>';else if(F.canDock&&!F.landed)txt=(txt?txt+'<br>':'')+'<span style="color:#fff">Dryfujący statek w zasięgu · <b style="color:#8fe6ff">E zacumuj</b></span>';
  const tb=beasts.find(b=>b.trust>0&&b.state!=='tamed'&&!b.angry);if(tb&&!F.landed)txt+=(txt?'<br>':'')+'<span style="color:#e8d0ff">Zaufanie bestii: '+Math.round(tb.trust*100)+'%</span>';
  txt+=(txt?'<br>':'')+'<span style="color:#fff;opacity:.8">Q: Duch Słońca</span> <span style="display:inline-block;width:90px;height:7px;background:#000;border:1px solid #000;box-shadow:0 0 0 1px #ffe08a;vertical-align:middle"><i style="display:block;height:100%;width:'+F.sl+'%;background:#ffe9a0"></i></span>';
  pr.innerHTML=txt;
  let w=0;if(F.nearBH){const r=F.dBH/F.nearBH.Rs;if(r<9)w=r<3.2?1:.6;warn.textContent=r<3.2?'POLE GRAWITACYJNE · ZAWRÓĆ ALBO ODPAL SHIFT':'CZARNA DZIURA W ZASIĘGU';warn.style.opacity=w}
  if(!F.nearBH||F.dBH>F.nearBH.Rs*9)warn.style.opacity=0;
  H.gvLen=H.gv.length();
};

/* --- znajdźki z buffami --- */
const PK={
 speed:{n:'ZENIT+',col:0x58e0ff,dur:14,desc:'prędkość ×1.5'},
 multi:{n:'TRZY BŁYSKI',col:0xff5a4a,dur:16,desc:'potrójny, szybszy strzał'},
 shield:{n:'TARCZA',col:0xe8f4ff,dur:9,desc:'nietykalność'},
 light:{n:'ŚWIATŁO GWIAZD',col:0xffd24a,dur:12,desc:'Stellar Light bez limitu'},
 qi:{n:'QI',col:0x66ff8a,dur:0,desc:'+45 życia'},
 ice:{n:'PRÓBKA LODU',col:0x9fe8ff,dur:0,desc:'dla Ursy'}};
const pks=[];let rs=7;const rr=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};
const pkGeo=new THREE.OctahedronGeometry(1,0),pkGlow=new THREE.SphereGeometry(1,16,12);
let orbT=null;const orbWait=[];
function dressOrb(m){const o=orbT.clone(true);o.traverse(x=>{if(x.isMesh)x.material=orbMat});m.add(o);m.userData.core.scale.set(4.2,4.2,4.2)}
const orbMat=new THREE.MeshBasicMaterial({color:0xffffff});
gl.load('assets/p_orb.glb',gt=>{let mesh=null;gt.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(!mesh)return;mesh.updateWorldMatrix(true,false);const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const bb=geo.boundingBox,c=bb.getCenter(V()),s=26/(bb.max.y-bb.min.y);geo.translate(-c.x,-c.y,-c.z);geo.scale(s,s,s);
  if(mesh.material.map)mesh.material.map.colorSpace=THREE.SRGBColorSpace;orbMat.map=mesh.material.map;orbMat.needsUpdate=true;orbT=new THREE.Mesh(geo,orbMat);for(const m of orbWait)dressOrb(m);orbWait.length=0});
function addPK(pos,type){const d=PK[type];
  const g=new THREE.Group();g.position.copy(pos);
  const m=new THREE.Group();m.userData.col=d.col;{const core=new THREE.Mesh(pkGeo,new THREE.MeshBasicMaterial({color:d.col}));core.scale.set(5,7,5);m.add(core);m.userData.core=core}g.add(m);if(orbT)dressOrb(m);else orbWait.push(m);
  const gl2=new THREE.Mesh(pkGlow,new THREE.MeshBasicMaterial({color:d.col,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));gl2.scale.setScalar(20);g.add(gl2);
  const rg=new THREE.Mesh(new THREE.TorusGeometry(15,.5,6,32),new THREE.MeshBasicMaterial({color:d.col,transparent:true,opacity:.8}));g.add(rg);
  scene.add(g);pks.push({g,m,rg,type,pos:pos.clone(),t:0,on:true,ph:rr()*6})}
const pick=a=>a[Math.floor(rr()*a.length)];
const rndDir=()=>{const z=rr()*2-1,a=rr()*6.283,r=Math.sqrt(1-z*z);return V(r*Math.cos(a),z,r*Math.sin(a))};
// wokół planet (na orbitach)
for(const b of defs)for(let i=0;i<7;i++){addPK(b.ctr.clone().addScaledVector(rndDir(),b.R*(1.25+rr()*.9)),pick(['speed','qi','shield','multi','qi']))}
// przy czarnych dziurach: ryzykowne, lepsze nagrody
for(const b of bhs)for(let i=0;i<6;i++){const a=i/6*6.283;addPK(b.ctr.clone().addScaledVector(b.u,Math.cos(a)*b.Rs*(4.6+rr()*1.2)).addScaledVector(b.v,Math.sin(a)*b.Rs*(4.6+rr()*1.2)).addScaledVector(b.ax,(rr()-.5)*b.Rs),pick(['light','speed','light','multi']))}
// szlak przyspieszaczy między planetami
{const A=defs[0].ctr,B=defs[1].ctr,C=defs[2].ctr;for(const [p,q] of [[V(0,150,300),A],[A,B],[A,C]]){for(let i=1;i<=5;i++){const t=i/6;const pos=p.clone().lerp(q,t);pos.y+=Math.sin(t*3.14)*260;addPK(pos,i%2?'speed':'qi')}}}
// rozproszone po przestrzeni
for(let i=0;i<14;i++)addPK(V((rr()-.5)*14000,(rr()-.5)*2600,(rr()-.5)*14000),pick(['speed','multi','shield','light','qi']));
F.pks=pks;
S.buffs={};const buffEl=document.createElement('div');buffEl.className='ink';buffEl.style.cssText='position:absolute;left:24px;top:86px;font-size:12px;line-height:1.7';box.appendChild(buffEl);
function applyPK(p){const d=PK[p.type];SFX.seal&&SFX.seal();flash(.12,'#'+new THREE.Color(d.col).getHexString());burst(p.pos,40,180,.8,6,d.col);
  if(p.type==='ice'){F.iceGot(p);p.on=false;p.t=1e9;p.g.visible=false;return}
  if(p.type==='qi')S.hp=Math.min(100,S.hp+45);else S.buffs[p.type]=d.dur;
  if(p.type==='shield')H.inv=Math.max(H.inv,d.dur);
  if(p.type==='light')F.sl=100;
  msg(d.n,d.desc);p.on=false;p.t=45;p.g.visible=false}
function pkUpdate(dt){
  for(const p of pks){
    if(!p.on){p.t-=dt;if(p.t<=0){p.on=true;p.g.visible=true}continue}
    p.m.rotation.y+=dt*1.6;p.rg.rotation.x+=dt*1.1;p.rg.rotation.y+=dt*.7;p.g.position.y=p.pos.y+Math.sin(S.t*1.5+p.ph)*2.5;
    if(H.pos.distanceTo(p.g.position)<(F.landed?36:46)){applyPK(p)}}
  let any=false,h='';for(const k in S.buffs){S.buffs[k]-=dt;if(S.buffs[k]<=0){delete S.buffs[k];continue}any=true;const d=PK[k];h+='<div style="color:#'+new THREE.Color(d.col).getHexString()+'">◆ '+d.n+' <span style="color:#fff">'+Math.ceil(S.buffs[k])+'s</span></div>'}
  buffEl.innerHTML=h;
  TITAN_PK();S.spdMul=(S.buffs.speed?1.5:1)*(S.buffs.titan?1.5:1);if(!S.buffs.titan)S.stk=0;S.growT=S.buffs.titan?1+.45*(S.stk||1):1;if(S.buffs.titan)S.hp=Math.min(100,S.hp+4*dt);S.multi=S.buffs.multi?1:0;if(S.buffs.shield)H.inv=Math.max(H.inv,.3);}
F.pk=pkUpdate;

/* --- SEKTORY: prawdziwe gwiazdozbiory w ich prawdziwych kierunkach, statki żeglują po liniach, dryfujące wraki do zacumowania --- */
if(window.__skyCon)window.__skyCon.forEach(o=>o.visible=false);
const SR=24000,DEG=Math.PI/180;
const dirRA=(ra,dec)=>{const a=ra*15*DEG,d=dec*DEG;return V(Math.cos(d)*Math.cos(a),Math.sin(d),-Math.cos(d)*Math.sin(a)).multiplyScalar(SR)};
const CON=[
{n:'WIELKI WÓZ',en:'Ursa Major',s:[[11.062,61.75,'Dubhe',1.3],[11.031,56.38,'Merak',1],[11.897,53.69,'Phecda',1],[12.257,57.03,'Megrez',.8],[12.9,55.96,'Alioth',1.3],[13.399,54.93,'Mizar',1.1],[13.792,49.31,'Alkaid',1.2]],e:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]],p:[0,1,2,3,4,5,6]},
{n:'MAŁY WÓZ · GWIAZDA POLARNA',en:'Ursa Minor',s:[[2.53,89.26,'Polaris',2.4,'#cfe6ff'],[17.537,86.59,'Yildun',.7],[16.766,82.04,'Epsilon',.7],[15.734,77.79,'Zeta',.7],[16.292,75.76,'Eta',.7],[14.845,74.16,'Kochab',1.3,'#ffcf8a'],[15.345,71.83,'Pherkad',1]],e:[[0,1],[1,2],[2,3],[3,4],[4,6],[6,5],[5,3]],p:[0,1,2,3,4,6,5]},
{n:'WOLARZ · ARKTUR',en:'Boötes',s:[[14.261,19.18,'Arcturus',2.6,'#ffb870'],[14.749,27.07,'Izar',1],[14.535,38.31,'Seginus',.9],[15.032,40.39,'Nekkar',.8],[13.911,18.4,'Muphrid',.8],[14.531,30.37,'Rho',.7],[15.258,33.31,'Delta',.8]],e:[[0,1],[1,5],[5,2],[2,3],[3,6],[6,1],[0,4]],p:[4,0,1,5,2,3,6]},
{n:'KASJOPEJA',en:'Cassiopeia',s:[[.153,59.15,'Caph',1],[.675,56.54,'Schedar',1.2],[.945,60.72,'Gamma',1.2],[1.43,60.24,'Ruchbah',1],[1.907,63.67,'Segin',.9]],e:[[0,1],[1,2],[2,3],[3,4]],p:[0,1,2,3,4]},
{n:'ORION',en:'Orion',s:[[5.919,7.41,'Betelgeuse',2.2,'#ff9a6a'],[5.242,-8.2,'Rigel',2.2,'#bcd8ff'],[5.419,6.35,'Bellatrix',1.3],[5.796,-9.67,'Saiph',1],[5.679,-1.94,'Alnitak',1.2],[5.603,-1.2,'Alnilam',1.3],[5.533,-.3,'Mintaka',1.1],[5.585,9.93,'Meissa',.8]],e:[[7,0],[7,2],[0,4],[2,6],[4,5],[5,6],[4,3],[6,1]],p:[3,4,5,6,2,7,0]},
{n:'ŁABĘDŹ',en:'Cygnus',s:[[20.69,45.28,'Deneb',2,'#e6f0ff'],[20.37,40.26,'Sadr',1.2],[19.512,27.96,'Albireo',1.3,'#ffd08a'],[20.77,33.97,'Epsilon',.9],[19.75,45.13,'Delta',.9]],e:[[0,1],[1,2],[3,1],[1,4]],p:[0,1,2]},
{n:'LUTNIA · WEGA',en:'Lyra',s:[[18.616,38.78,'Vega',2.6,'#d8e8ff'],[18.746,37.61,'Zeta',.7],[18.835,33.36,'Sheliak',.9],[18.982,32.69,'Sulafat',.9],[18.908,36.9,'Delta',.7]],e:[[0,1],[1,2],[2,3],[3,4],[4,1]],p:[0,1,2,3]},
{n:'LEW',en:'Leo',s:[[10.14,11.97,'Regulus',2,'#bcd8ff'],[11.818,14.57,'Denebola',1.2],[10.333,19.84,'Algieba',1.2],[11.235,20.52,'Zosma',1],[10.122,16.76,'Eta',.7],[9.764,23.77,'Algenubi',.8]],e:[[0,4],[4,2],[2,5],[2,3],[3,1],[1,0]],p:[5,2,3,1,0,4]},
{n:'KRZYŻ POŁUDNIA',en:'Crux',s:[[12.443,-63.1,'Acrux',1.8,'#bcd8ff'],[12.519,-57.11,'Gacrux',1.5,'#ff9a6a'],[12.795,-59.69,'Mimosa',1.6,'#bcd8ff'],[12.252,-58.75,'Delta',1.1]],e:[[0,1],[2,3]],p:[0,1]}];
const gtex=(()=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);
  let g=x.createRadialGradient(0,0,0,0,0,N/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.035,'rgba(255,255,255,1)');g.addColorStop(.09,'rgba(255,255,255,.55)');g.addColorStop(.22,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-N/2,-N/2,N,N);
  const spike=(ang,L,w,al)=>{x.save();x.rotate(ang);const gg=x.createLinearGradient(-L,0,L,0);gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(.5,'rgba(255,255,255,'+al+')');gg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gg;x.beginPath();x.moveTo(-L,0);x.lineTo(0,-w);x.lineTo(L,0);x.lineTo(0,w);x.closePath();x.fill();x.restore()};
  spike(0,N*.48,2.6,.95);spike(Math.PI/2,N*.48,2.6,.95);spike(Math.PI/4,N*.26,1.6,.5);spike(-Math.PI/4,N*.26,1.6,.5);
  return new THREE.CanvasTexture(c)})();
const conG=new THREE.Group();scene.add(conG);
const segGeo=new THREE.CylinderGeometry(1,1,1,5,1,true);segGeo.rotateX(Math.PI/2);
const segMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uT;varying vec2 vUv;void main(){float t=vUv.y;float e=pow(abs(t-.5)*2.,2.2);float a=.07+.34*e;float p=fract(t*3.-uT*.12+floor(t*3.)*.37);a+=.35*smoothstep(.0,.06,p)*smoothstep(.2,.06,p);gl_FragColor=vec4(vec3(.62,.74,1.)*a,a);}'});
const YA=V(0,0,1);
for(const c of CON){
  c.pts=c.s.map(s=>dirRA(s[0],s[1]));c.ctr=V();c.pts.forEach(p=>c.ctr.add(p));c.ctr.multiplyScalar(1/c.pts.length);
  c.s.forEach((s,i)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:new THREE.Color(s[4]||'#eaf0ff'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp.position.copy(c.pts[i]);sp.scale.setScalar(620*s[3]);sp.userData.b=620*s[3];sp.userData.ph=Math.random()*20;(c.sps=c.sps||[])[i]=sp;conG.add(sp)});
  for(const [a,b] of c.e){const A=c.pts[a],B=c.pts[b],m=new THREE.Mesh(segGeo,segMat);m.position.copy(A).add(B).multiplyScalar(.5);m.scale.set(4,4,A.distanceTo(B));m.lookAt(B);conG.add(m)}
  // polilinia dla statków
  c.path=c.p.map(i=>c.pts[i]);c.len=[0];for(let i=1;i<c.path.length;i++)c.len.push(c.len[i-1]+c.path[i].distanceTo(c.path[i-1]));c.L=c.len[c.len.length-1];
}
function pathAt(c,u,out,tan){let d=u;const L=c.L,k=d%(2*L);d=k<L?k:2*L-k;const fw=k<L?1:-1;let i=1;while(i<c.len.length-1&&c.len[i]<d)i++;const t=(d-c.len[i-1])/(c.len[i]-c.len[i-1]||1);out.copy(c.path[i-1]).lerp(c.path[i],t);tan.copy(c.path[i]).sub(c.path[i-1]).normalize().multiplyScalar(fw)}
const ships=[],derel=[];let shipSrc=null;
function mkShip(sc){const c=shipSrc.clone(true);c.rotation.y=-Math.PI/2;c.traverse(o=>{if(o.isMesh)o.frustumCulled=false});const m=new THREE.Group();m.add(c);m.scale.setScalar(sc);m.userData.hull=c;scene.add(m);return m}
gl.load('assets/skyjunk.glb',g=>{shipSrc=g.scene;
  for(const c of CON){const n=c.L>5000?3:2;for(let k=0;k<n;k++)ships.push({c,m:mkShip(rnd(170,230)),u:rnd(0,2*c.L),v:rnd(230,330)})}
  [[1900,250,-1500],[-2300,400,900],[900,-600,-2900],[3500,900,1300],[-4200,-300,3000],[2400,1500,-6900],[-1500,800,-5300],[600,500,2600]].forEach(p=>{const m=mkShip(105);m.position.set(...p);derel.push({m,vel:V(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).normalize().multiplyScalar(rnd(7,13)),spin:rnd(.03,.07)*(Math.random()<.5?-1:1)})})},undefined,e=>console.error('skyjunk',e));
const _tn=V(),_pp=V(),_so=new THREE.Object3D(),_sa=V(),_sb=V(),_sc=V(),_sv=V(),_sf=V(),_sf0=V(),_upw=V(0,1,0);
const DOCKH=.55;
function nearDerel(){let best=null,bd=1e9;for(const d of tgtsShips()){if(!d.m.visible||d.dying>0||d.dead>0||d.suck>0)continue;const q=d.m.position.distanceTo(H.pos)-d.m.scale.x*.9;if(q<bd){bd=q;best=d}}return bd<130&&H.spd<(ships.includes(best)?420:260)?best:null}
function tryDock(){const d=nearDerel();if(!d)return;F.dock=d;F.act='Walking';F.ts=.05;ring.visible=false;H.gv.set(0,0,0);H.spd=0;ships.includes(d)?msg('Zacumowano na statku','Płyniesz po konstelacji — odpocznij'):msg('Zacumowano','Wrak dryfuje przez galaktykę — odpocznij');SFX.win()}
function undock(){const d=F.dock;if(!d)return;F.dock=null;ring.visible=true;T1.set(0,1,0).applyQuaternion(H.q);H.pos.addScaledVector(T1,60);H.spd=160;H.gv.set(0,0,0);burst(H.pos,20,80,.8,6,0xffe08a)}
function dockUpdate(dt){const d=F.dock;H.pos.copy(d.m.position);H.pos.y+=d.m.scale.y*DOCKH;
  _tn.set(0,0,1).applyQuaternion(H.q);H.q.setFromAxisAngle(YA.set(0,1,0),Math.atan2(_tn.x,_tn.z));YA.set(0,0,1);H.spd=0;H.gv.set(0,0,0);
  S.hp=Math.min(100,S.hp+7*dt);F.sl=Math.min(100,F.sl+10*dt)}
F.sector=null;F.derel=derel;F.ships=ships;
const sectTargets=CON.map(c=>({o:{R:1500},el:mk(0,'#b9c6ff'),pos:c.ctr,name:'SEKTOR · '+c.n,sec:c}));targets.push(...sectTargets);
/* ===== ISTOTY KONSTELACJI — gwiazdy matki =====
   Każda konstelacja ma jedną gwiazdę matkę zamieszkaną przez istotę. Dane (dialog/zadania/sklep/sojusz) to sloty pod fabułę. */
const BEINGS={
 'Ursa Major':{id:'ursa',star:4,name:'Ursa, Gwiezdny Niedźwiedź',title:'Pan Lodowego Tronu',h:2600,tint:'#bfe3ff',
  talk:['Rrrr… Kto śmie budzić Niedźwiedzia na Lodowym Tronie?','Wóz to moje sanie. Wiozły kiedyś światło, zanim Czarna Dziura zjadła połowę drogi.','Przynieś mi lód z trzech zamarzniętych planet, a pozwolę ci jeździć moim szlakiem.']},
 'Orion':{id:'orion',star:5,name:'Orion, Olbrzym Pasa',title:'Łowca Trzech Gwiazd',h:3400,tint:'#9fc4ff',
  talk:['Mój pas to trzy gwiazdy: Alnitak, Alnilam i Mintaka. Kto je zgasi, ten zgasi mnie.','Betelgeuza kona. Widzę, jak puchnie. Zostało jej niewiele epok.','Chcesz walczyć u mego boku? Upoluj bestię z Czarnej Dziury i wróć z jej sercem.']},
 'Boötes':{id:'rider',star:0,name:'Arktur, Kupiec Wszechświata',title:'Jeździec Kosmicznego Konia',h:2200,tint:'#ffd29a',shopSlot:true,
  talk:['Witaj, podróżniku! Mój koń przemierzył więcej galaktyk niż ty widziałeś snów.','Mam materię, mapy i trochę rzeczy, o które lepiej nie pytać.','Dla przyjaciela Pustka Wolarza jest tylko tanim zakrętem. Wracaj z towarem, a dobrze zapłacę.']},
 'Cassiopeia':{id:'cassio',star:1,name:'Kasjopeja, Królowa Gwiazd',title:'Pani Gwiezdnego Tronu',h:1900,tint:'#e6c8ff',
  talk:['Pyszna jestem, i słusznie. Moja korona świeci w pięciu miejscach naraz.','Przynieś mi lustro z wraku, a opowiem ci, czemu morze ciągle się mnie boi.']},
 'Cygnus':{id:'cygnus',star:0,name:'Deneb, Łabędź Światła',title:'Duch Drogi Mlecznej',h:2100,tint:'#e6f0ff',
  talk:['Leć za mną wzdłuż Drogi Mlecznej, a pokażę ci ciche przejścia między gwiazdami.']},
 'Lyra':{id:'lyra',star:0,name:'Wega, Bard Lutni',title:'Pieśniarz Kosmosu',h:1500,tint:'#d8e8ff',
  talk:['Lutnia gra to, co gwiazdy szepczą w próżni. Posłuchasz? Każda pieśń to wskazówka.']},
 'Leo':{id:'leo',star:0,name:'Regulus, Lwi Król',title:'Serce Lwa',h:2300,tint:'#ffe0a0',
  talk:['Honor jest walutą Lwa. Walcz uczciwie, a zyskasz sojusznika, który nie zna strachu.']},
 'Crux':{id:'crux',star:0,name:'Acrux, Strażnik Krzyża',title:'Nawigator Południa',h:1700,tint:'#bcd8ff',
  talk:['Krzyż wskazuje Południe każdemu zabłąkanemu. Powiedz, dokąd zmierzasz.']},
 'Ursa Minor':{id:'polaris',star:0,name:'Polaris, Mały Niedźwiadek',title:'Strażnik Latarni Północy',h:1100,tint:'#cfe6ff',
  talk:['Trzymam Gwiazdę Polarną w latarni. Dzięki niej nikt się nie gubi. Prawie nikt.']}
};
for(const k in BEINGS)BEINGS[k].h*=.04;
const toonG=G.toonGrad;
function qMat(col,em,ei){return new THREE.MeshToonMaterial({color:col,gradientMap:toonG,emissive:em||0x000000,emissiveIntensity:ei||0})}
function glowMat(col){return new THREE.MeshBasicMaterial({color:col})}
function buildQuarters(be){const d=be.d,h=d.h,R=h*1.25,tint=new THREE.Color(d.tint),Q=new THREE.Group();be.q=Q;be.g.add(Q);
  const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;Q.add(m);return m};
  const rock=qMat(0x4a4660),top=qMat(tint.clone().multiplyScalar(.55).getHex(),tint.getHex(),.18);
  add(new THREE.CylinderGeometry(R,R*.93,h*.06,28),top,0,-h*.03,0);
  add(new THREE.ConeGeometry(R*.93,R*.9,18),rock,0,-h*.06-R*.45,0,Math.PI);
  for(let i=0;i<5;i++){const a=i/5*6.28+.4,r=R*.62;add(new THREE.ConeGeometry(R*.1,R*.45,6),rock,Math.cos(a)*r,-h*.06-R*.55-i%2*R*.15,Math.sin(a)*r,Math.PI)}
  add(new THREE.TorusGeometry(R,h*.012,8,48),glowMat(tint),0,0,0,Math.PI/2);
  const lamp=(x,z,s)=>{add(new THREE.SphereGeometry(h*.035*(s||1),10,8),glowMat(0xffe9b0),x,h*.1*(s||1),z);add(new THREE.CylinderGeometry(h*.008,h*.01,h*.1*(s||1),6),rock,x,h*.05*(s||1),z)};
  for(let i=0;i<8;i++){const a=i/8*6.28;lamp(Math.cos(a)*R*.9,Math.sin(a)*R*.9)}
  const bk=-R*.5,id=d.id;
  if(id==='ursa'){add(new THREE.BoxGeometry(h*.6,h*.7,h*.1),qMat(0xbfe3ff,0x6fb6ff,.35),0,h*.35,bk-h*.2);add(new THREE.BoxGeometry(h*.12,h*.3,h*.4),qMat(0xbfe3ff,0x6fb6ff,.35),-h*.34,h*.15,bk);add(new THREE.BoxGeometry(h*.12,h*.3,h*.4),qMat(0xbfe3ff,0x6fb6ff,.35),h*.34,h*.15,bk);
    for(let i=0;i<7;i++){const a=i/7*6.28;add(new THREE.ConeGeometry(h*.07,h*.4+i%3*h*.1,5),qMat(0xdff2ff,0x9fd4ff,.4),Math.cos(a)*R*.78,h*.2,Math.sin(a)*R*.78)}}
  else if(id==='orion'){for(let i=-1;i<=1;i++){add(new THREE.CylinderGeometry(h*.05,h*.07,h*.6,8),rock,i*h*.45,h*.3,bk-h*.2);add(new THREE.SphereGeometry(h*.07,12,10),glowMat(0xaecbff),i*h*.45,h*.68,bk-h*.2)}add(new THREE.BoxGeometry(h*1.35,h*.07,h*.1),rock,0,h*.62,bk-h*.2)}
  else if(id==='rider'){add(new THREE.BoxGeometry(h*.7,h*.28,h*.4),qMat(0x8a4b22),h*.05,h*.22,bk);for(const sx of[-1,1])add(new THREE.TorusGeometry(h*.14,h*.025,8,20),qMat(0xc79a52),sx*h*.28,h*.15,bk+h*.22);
    add(new THREE.ConeGeometry(h*.55,h*.35,4),qMat(0xd9552b,0xff7a30,.2),h*.05,h*.62,bk,0,Math.PI/4);for(const sx of[-.28,.28])add(new THREE.CylinderGeometry(h*.015,h*.015,h*.4,6),rock,sx*h,h*.4,bk+h*.17);
    for(let i=0;i<5;i++)add(new THREE.SphereGeometry(h*.03,8,6),glowMat(0xffd070),-h*.3+i*h*.15,h*.5,bk+h*.22)}
  else if(id==='cassio'){add(new THREE.BoxGeometry(h*.5,h*.9,h*.12),qMat(0xe8c15a,0xffd36a,.3),0,h*.45,bk-h*.2);add(new THREE.BoxGeometry(h*.5,h*.1,h*.4),qMat(0xe8c15a,0xffd36a,.3),0,h*.12,bk);
    for(let i=0;i<5;i++){const a=-.8+i*.4;add(new THREE.SphereGeometry(h*.05,10,8),glowMat(0xffeaa8),Math.sin(a)*h*.35,h*1+Math.cos(a)*h*.08,bk-h*.2)}}
  else if(id==='cygnus'){for(let i=0;i<6;i++){const a=i/6*6.28;add(new THREE.OctahedronGeometry(h*(.12+i%3*.06)),qMat(0xe6f0ff,0xbcd8ff,.45),Math.cos(a)*R*.55,h*(.25+i%3*.1),Math.sin(a)*R*.55-R*.15)}}
  else if(id==='lyra'){add(new THREE.TorusGeometry(h*.55,h*.03,8,24,Math.PI),qMat(0xd8c07a,0xffe08a,.3),0,h*.1,bk,0,0,0);for(let i=-3;i<=3;i++)add(new THREE.CylinderGeometry(h*.004,h*.004,h*.5,4),glowMat(0xfff0b0),i*h*.15,h*.35,bk)}
  else if(id==='leo'){for(let i=0;i<3;i++)add(new THREE.CylinderGeometry(h*(.7-i*.18),h*(.76-i*.18),h*.16,14),qMat(0x8a6a3a),0,h*(.08+i*.16),bk);add(new THREE.CylinderGeometry(h*.012,h*.012,h*.8,6),rock,0,h*.9,bk);add(new THREE.BoxGeometry(h*.35,h*.22,h*.01),qMat(0xe0a030,0xffb040,.3),h*.18,h*1.15,bk)}
  else if(id==='crux'){const pp=[[0,1],[0,-1],[1,0],[-1,0]];for(const[x,z]of pp){add(new THREE.CylinderGeometry(h*.05,h*.07,h*(.7+(x?0:.3)),8),rock,x*h*.5,h*.4,z*h*.5+bk);add(new THREE.SphereGeometry(h*.06,10,8),glowMat(0xbcd8ff),x*h*.5,h*(.8+(x?0:.3)),z*h*.5+bk)}}
  else if(id==='polaris'){add(new THREE.CylinderGeometry(h*.2,h*.32,h*1.3,10),qMat(0xe8e8f0),0,h*.65,bk-h*.2);add(new THREE.SphereGeometry(h*.2,14,10),glowMat(0xffffff),0,h*1.45,bk-h*.2);be.beacon=1}
  Q.traverse(o=>{if(o.isMesh)o.frustumCulled=true});
  const sg=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:tint,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.35}));sg.material.opacity=.14;sg.scale.setScalar(R*2.4);sg.position.y=h*.3;Q.add(sg);be.R=R;const ssp=be.c.sps&&be.c.sps[d.star];if(ssp){ssp.scale.setScalar(R*1.5);ssp.material.opacity=.35}}
const beingG=new THREE.Group();scene.add(beingG);F.beings=[];
for(const c of CON){const d=BEINGS[c.en];if(!d)continue;
  const g=new THREE.Group();g.position.copy(c.pts[d.star]);scene.add(g);
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:new THREE.Color(d.tint),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));aura.scale.setScalar(d.h*2.6);g.add(aura);
  const be={c,d,g,aura,m:null,line:0,quests:[],shop:d.shopSlot?[]:null,rep:0,ally:false,met:false};
  F.beings.push(be);
  const pv=new THREE.Group();g.add(pv);be.pv=pv;buildQuarters(be);
  gl.load('assets/living/b_'+d.id+'.glb',gt=>{const m=gt.scene;be.actor=perform(gt);m.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;if(o.material){o.material.emissive=new THREE.Color(d.tint);o.material.emissiveMap=o.material.map||null;o.material.emissiveIntensity=.22}}});
    const bb=new THREE.Box3().setFromObject(m),sz=bb.getSize(V()),ct=bb.getCenter(V());m.position.sub(ct);m.position.y+=sz.y*.5;const w=new THREE.Group();w.add(m);w.scale.setScalar(d.h/sz.y);pv.add(w);be.m=w;aura.scale.setScalar(d.h*1.5);aura.material.opacity=.25},undefined,e=>console.error(d.id,e));
  g.lookAt(0,g.position.y,0)}

// ===== ROZMOWY: dymki, głosy, drzewka dialogowe =====
(()=>{const st=document.createElement('style');st.textContent=`
#dlg{position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);width:min(880px,94vw);z-index:25;display:none;font-family:inherit;color:#fff}
#dlg.on{display:block}
#dlg .box{background:linear-gradient(180deg,#1b1240ee,#0c0820f2);border:4px solid #000;box-shadow:8px 8px 0 #000,0 0 0 2px #ffc92877 inset;padding:16px 22px 14px;border-radius:6px}
#dlg .nm{font-size:22px;color:#ffc928;-webkit-text-stroke:3px #000;paint-order:stroke fill;letter-spacing:.04em}
#dlg .ti{font-size:13px;color:#b9a8ff;margin:-2px 0 8px;letter-spacing:.14em;text-transform:uppercase}
#dlg .hq{font-size:14px;color:#9fe6ff;font-style:italic;min-height:18px;margin-bottom:6px}
#dlg .tx{font-size:19px;line-height:1.4;min-height:78px;text-shadow:1px 1px 0 #000}
#dlg .op{display:flex;flex-direction:column;gap:7px;margin-top:10px}
#dlg .op div{cursor:pointer;background:#ffc928;color:#000;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:8px 14px;font-size:16px;transform:rotate(-.4deg)}
#dlg .op div:hover{background:#fff1a8}
#dlg .op b{display:inline-block;background:#000;color:#ffc928;width:24px;text-align:center;margin-right:10px}
#dlg .hint{font-size:11px;color:#9a8ed0;margin-top:8px;text-align:right}
.bub{position:fixed;z-index:20;max-width:300px;padding:9px 14px;background:#fffbe8;color:#111;border:3px solid #000;border-radius:14px;font-size:15px;line-height:1.3;box-shadow:4px 4px 0 #000;pointer-events:none;opacity:0;transition:opacity .25s;transform:translate(-50%,-100%)}
.bub::after{content:'';position:absolute;left:50%;bottom:-14px;margin-left:-8px;border:8px solid transparent;border-top:12px solid #000}
.bub.h{background:#d6f4ff}
.bub .n{display:block;font-size:11px;letter-spacing:.12em;color:#8a5a00;margin-bottom:2px;text-transform:uppercase}
.bub.on{opacity:1}
@media (max-width:760px),(max-height:520px){#dlg{bottom:1.5vh}#dlg .box{padding:10px 14px}#dlg .nm{font-size:18px}#dlg .tx{font-size:15px;min-height:56px}#dlg .op div{padding:10px 12px;font-size:14px}#dlg .hint{display:none}.bub{max-width:210px;font-size:13px;padding:7px 10px}}
`;document.head.appendChild(st)})();
const dlgEl=document.createElement('div');dlgEl.id='dlg';dlgEl.innerHTML='<div class="box"><div class="nm"></div><div class="ti"></div><div class="hq"></div><div class="tx"></div><div class="op"></div><div class="hint">klawisze 1–3 wybór · spacja pomija pisanie · Esc / T kończy</div></div>';document.body.appendChild(dlgEl);
const dq=s=>dlgEl.querySelector(s);
const bubLayer=document.createElement('div');document.body.appendChild(bubLayer);
const heroBub=document.createElement('div');heroBub.className='bub h';bubLayer.appendChild(heroBub);let heroBubT=0;
function say(txt,t){heroBub.innerHTML='<span class="n">Meridian</span>'+txt;heroBub.classList.add('on');heroBubT=t||3}
F.talk=null;F.say=say;
const vAud={};function playVoice(id){try{const a=vAud[id]||(vAud[id]=new Audio('assets/voice/'+id+'.mp3'));a.volume=Math.min(1,.95*(F.vol?F.vol.v/.9:1));a.currentTime=0;a.play().catch(()=>{})}catch(e){}}
let typeTm=null,curNode=null,typed=false;
function showNode(b,key,heroLine){const D=DLG[b.d.id];if(!D)return;const n=D.tree[key];curNode={b,key,n};
  dq('.hq').textContent=heroLine?'„'+heroLine+'”':'';
  dq('.op').innerHTML='';typed=false;const tx=dq('.tx');tx.textContent='';let i=0;const full=n.t;clearInterval(typeTm);
  typeTm=setInterval(()=>{i+=2;tx.textContent=full.slice(0,i);if(i>=full.length)finishType()},26);
  function finishType(){clearInterval(typeTm);tx.textContent=full;typed=true;const op=dq('.op');op.innerHTML='';n.o.forEach((o,k)=>{const d=document.createElement('div');d.innerHTML='<b>'+(k+1)+'</b>'+o[0];d.onclick=()=>choose(k);op.appendChild(d)})}
  curNode.finish=finishType;SFX.shot&&0}
function choose(k){if(!curNode||!typed)return;const {b,n}=curNode,o=n.o[k];if(!o)return;
  if(o[2]){b.seen=b.seen||{};const sk=curNode.key+'#'+k;if(!b.seen[sk]){b.seen[sk]=1;b.rep+=o[2];if(b.rep>=3&&!b.ally){b.ally=true;setTimeout(()=>{msg('SOJUSZNIK',b.d.name);SFX.win&&SFX.win();flash(.25,'#ffe7a0')},700)}}}
  updHead(b);F.save();
  if(o[1]==='__a'){startQuest(b);closeTalk();say(o[0],2.6);F.save();return}
  if(o[1]==='__r'){claimQuest(b);closeTalk();return}
  if(o[1]==='__q'){showNode(b,questNode(b),o[0]);return}
  if(o[1]==='__shop'){showNode(b,shopNode(b,''),o[0]);return}
  if(o[1]&&o[1].startsWith('__buy')){const r=buyItem(b,+o[1].slice(5));showNode(b,shopNode(b,r),o[0]);return}
  if(!o[1]){closeTalk();say(o[0],2.6);return}
  showNode(b,o[1],o[0])}
function updHead(b){dq('.nm').textContent=b.d.name+(b.ally?'  ★ sojusznik':'');dq('.ti').textContent=b.d.title+'  ·  zażyłość '+'●'.repeat(Math.min(b.rep,5))+'○'.repeat(Math.max(0,5-b.rep))}

const QT={ursa:'ice',crux:'nav',orion:'kill'};
function qNeed(b,t){return t==='ice'?3:t==='nav'?3:8+5*(b.qd||0)}
function qLabel(q){return q.type==='ice'?'próbki lodu':q.type==='nav'?'punkty nawigacyjne':'statki Pustki'}
function qCount(q){return q.type==='kill'?Math.min(F.kills-q.k0,q.need):q.n}
const iceT=[];let navMk=[];
function navPts(){const d=F.planets;return [d[0].ctr.clone().add(V(0,d[0].R*1.5,0)),d[1].ctr.clone().add(V(d[1].R*1.6,0,0)),d[2].ctr.clone().add(V(0,0,d[2].R*1.6))]}
function clearQMarks(){for(const m of navMk)scene.remove(m);navMk=[];for(const p of iceT){p.on=false;p.t=1e9;p.g.visible=false}iceT.length=0}
function setupQMarks(q){clearQMarks();
  if(q.type==='ice'){const L=F.planets.find(x=>x.n==='LODOWA')||F.planets[1];for(let i=0;i<3;i++){if(q.got&&q.got[i])continue;const a=i/3*6.283+.7;addPK(L.ctr.clone().add(V(Math.cos(a)*L.R*1.6,(i-1)*L.R*.5,Math.sin(a)*L.R*1.6)),'ice');const p=pks[pks.length-1];p.ice=i;iceT.push(p)}}
  if(q.type==='nav'){const P=navPts();P.forEach((p,i)=>{if(i<q.n)return;const sp=new THREE.Sprite(sprMat(TX.glow,{opacity:.9}));sp.scale.set(260,260,1);sp.position.copy(p);scene.add(sp);navMk.push(sp)})}}
function startQuest(b){const t=QT[b.d.id]||'kill',need=qNeed(b,t);F.quest={b,type:t,need,k0:F.kills,n:0,got:[],done:false};setupQMarks(F.quest);
  msg('ZADANIE: '+need+' '+qLabel(F.quest),b.d.name.split(',')[0])}
function qDone(q){if(q.done)return;q.done=true;clearQMarks();msg('ZADANIE WYKONANE','Wróć do: '+q.b.d.name.split(',')[0]);SFX.win&&SFX.win();F.save()}
function qProg(){const q=F.quest;if(!q||q.done||q.type!=='kill')return;const n=F.kills-q.k0;if(n>=q.need)qDone(q);else if(n%5===0){msg('ZADANIE',q.b.d.name.split(',')[0]+': '+n+'/'+q.need);F.save()}}
F.iceGot=p=>{const q=F.quest;if(!q||q.type!=='ice'||q.done)return;q.got=q.got||[];if(q.got[p.ice])return;q.got[p.ice]=1;q.n=q.got.filter(Boolean).length;p.t=1e9;msg('PRÓBKA LODU '+q.n+'/'+q.need,'Wróć do Ursy');if(q.n>=q.need)qDone(q);else F.save()};
function navUpdate(){const q=F.quest;if(!q||q.type!=='nav'||q.done)return;const P=navPts();if(q.n<3&&H.pos.distanceTo(P[q.n])<300){const m=navMk.shift();if(m)scene.remove(m);q.n++;SFX.seal&&SFX.seal();flash(.15,'#9fe8ff');if(q.n>=3)qDone(q);else{msg('PUNKT '+q.n+'/3','Następny na kursie');F.save()}}}
function claimQuest(b){const q=F.quest;F.quest=null;b.qd=(b.qd||0)+1;b.rep++;if(q&&q.type==='ice')F.perkUrsa=true;F.save();
  S.hp=100;F.sl=100;S.buffs.light=Math.max(S.buffs.light||0,60);F.res+=40;flash(.3,'#ffe7a0');SFX.win&&SFX.win();msg('NAGRODA',q&&q.type==='ice'?'Pełne zdrowie · +40 materii · osłona Ursy na finał':'Pełne zdrowie · +40 materii · zażyłość +1');updHead(b)}
const TXT={kill:n=>'Strąć '+n+' statków Pustki',ice:()=>'Przynieś mi trzy próbki lodu z orbit Lodowej Planety — wtedy dam ci osłonę, która przetrwa nawet Serce Pustki',nav:()=>'Przeleć przez trzy punkty nawigacyjne nad planetami, bym mógł wyznaczyć ci kurs przez Pustkę'};
function questNode(b){const D=DLG[b.d.id],q=F.quest,nm=b.d.name.split(',')[0],shop=b.d.id==='rider';
  const tail=shop?[['Pokaż towary','__shop',0],['Pogadajmy.','start',0]]:[['Pogadajmy.','start',0],['Nie teraz.',null,0]];
  if(q&&q.b===b&&q.done){D.tree.__q={t:'Czuję to po gwiazdach — dokonałeś tego. Przyjmij moje światło, '+nm+' dziękuje ci.',o:[['Dziękuję.','__r',0]]};return '__q'}
  if(q&&q.b===b){D.tree.__q={t:'Zadanie trwa: '+qLabel(q)+' '+qCount(q)+'/'+q.need+'.',o:[['Wracam do lotu.',null,0],...tail].slice(0,3)};return '__q'}
  if(q){D.tree.__q={t:'Masz już inne zadanie, wędrowcze. Najpierw je dokończ.',o:tail};return '__q'}
  const t=QT[b.d.id]||'kill',need=qNeed(b,t);D.tree.__q={t:'Jesteś moim sojusznikiem — mam dla ciebie zadanie. '+TXT[t](need)+'.',o:[['Biorę to zadanie.','__a',0],...tail].slice(0,3)};return '__q'}
const SHOP=[['Naprawa pancerza (pełne HP)',60,()=>{S.hp=100}],['Zapas światła (Stellar Light na 40 s)',80,()=>{F.sl=100;S.buffs.light=Math.max(S.buffs.light||0,40)}]];
function shopNode(b,res){const D=DLG[b.d.id];D.tree.__shop={t:(res||'Hehe, dobry klient! Materii masz '+Math.floor(F.res)+'. Co biorę dla ciebie z ładowni?'),o:[[SHOP[0][0]+' — '+SHOP[0][1],'__buy0',0],[SHOP[1][0]+' — '+SHOP[1][1],'__buy1',0],['Wystarczy, dziękuję.','__q',0]]};return '__shop'}
function buyItem(b,i){const it=SHOP[i];if(F.res<it[1])return 'Ho ho, brakuje ci materii — masz '+Math.floor(F.res)+', a trzeba '+it[1]+'. Wróć z pełniejszymi kieszeniami.';F.res-=it[1];it[2]();SFX.seal&&SFX.seal();F.save();return 'Umowa stoi! Zostało ci '+Math.floor(F.res)+' materii. Czego jeszcze?'}
function openTalk(b){if(!DLG[b.d.id])return;F.talk=b;b.met=true;dlgEl.classList.add('on');updHead(b);showNode(b,b.ally?questNode(b):'start','');b.greeted=true;playVoice(b.d.id);if(b.bub)b.bub.classList.remove('on')}
function closeTalk(){F.talk=null;dlgEl.classList.remove('on');clearInterval(typeTm);curNode=null}
addEventListener('keydown',e=>{
  if(F.talk){if(e.code==='Escape'||e.code==='KeyT'){closeTalk();e.stopImmediatePropagation();e.preventDefault();return}
    if(/^Digit[1-3]$/.test(e.code)){choose(+e.code[5]-1);e.stopImmediatePropagation();e.preventDefault();return}
    if(e.code==='Space'&&curNode&&!typed){curNode.finish();e.stopImmediatePropagation();e.preventDefault();return}}
  else if(e.code==='KeyT'&&F.nearB){openTalk(F.nearB);e.stopImmediatePropagation()}},true);
const _bp=new THREE.Vector3();
function projTo(el,pos,dy){camera.updateMatrixWorld();_bp.copy(pos);_bp.y+=dy;_bp.project(camera);if(_bp.z>1||_bp.z<-1){el.classList.remove('on');return false}el.style.left=((_bp.x*.5+.5)*innerWidth)+'px';el.style.top=((-_bp.y*.5+.5)*innerHeight)+'px';return true}
function beingsUpdate(dt){let near=null;
  if(heroBubT>0){heroBubT-=dt;if(heroBubT<=0)heroBub.classList.remove('on');else projTo(heroBub,H.pos,22)}

  for(const b of F.beings){const g=b.g,dd=H.pos.distanceTo(g.position);
    b.pv.position.y=b.d.h*.03;
    if(b.m&&b.actor){
      const offset=H.pos.clone().sub(g.position).applyQuaternion(g.quaternion.clone().invert());
      const target=dd<b.d.h*7?Math.atan2(offset.x,offset.z):0;
      const delta=Math.atan2(Math.sin(target-(b.yaw||0)),Math.cos(target-(b.yaw||0)));
      b.yaw=(b.yaw||0)+delta*(1-Math.exp(-dt*2.7));
      b.m.rotation.y=b.yaw;
      const pitch=Math.atan2(offset.y-b.d.h*.79,Math.max(1,Math.hypot(offset.x,offset.z)));
      b.actor.npc(dt,dd/b.d.h,F.talk===b||b.bubT>0,delta*.57,pitch)
    }
    b.aura.material.opacity=(b.m?.28:.7)*(.85+.15*Math.sin(S.t*1.3+b.d.h));
    if(dd<Math.max(b.d.h*2.2,170)&&(!near||dd<near.dd))near={b,dd}}
  for(const b of F.beings){if(!b.bub){b.bub=document.createElement('div');b.bub.className='bub';bubLayer.appendChild(b.bub);b.bubT=0;b.barkT=6+Math.random()*8}
    const D=DLG[b.d.id],isNear=near&&near.b===b&&!F.talk;
    if(isNear){b.barkT-=dt;if(!b.greeted){b.greeted=true;b.greetNow=1;playVoice(b.d.id);b.bub.innerHTML='<span class="n">'+b.d.name.split(',')[0]+'</span>'+D.greet;b.bubT=5.5}
      else if(b.barkT<=0&&D){b.barkT=14+Math.random()*12;const bk=D.barks;b.bub.innerHTML='<span class="n">'+b.d.name.split(',')[0]+'</span>'+bk[(Math.random()*bk.length)|0];b.bubT=5}}
    if(b.bubT>0){b.bubT-=dt;if(!isNear&&b.bubT>1.2)b.bubT=1.2}
    if(b.bubT>0&&!F.talk){b.bub.classList.add('on');projTo(b.bub,b.g.position,b.d.h*1.25)}else b.bub.classList.remove('on')}
  const nb=near?near.b:null;
  if(nb&&F.nearB!==nb){if(!nb.met)msg(nb.d.name,nb.d.title+' · [T] porozmawiaj');else msg(nb.d.name,'[T] porozmawiaj')}
  F.nearB=nb}

/* --- cel gry i finał --- */
const goalEl=document.createElement('div');goalEl.style.cssText='position:fixed;top:clamp(4px,1.5vw,12px);left:50%;transform:translateX(-50%);z-index:20;max-width:88vw;overflow:hidden;text-overflow:ellipsis;font:700 clamp(9px,1.5vw,13px) Inter,system-ui,sans-serif;letter-spacing:.1em;color:#ffe7a0;text-shadow:0 2px 0 #000,0 0 10px #000;background:rgba(10,8,30,.55);border:2px solid #000;border-radius:10px;padding:6px 14px;pointer-events:none;display:none;white-space:nowrap';document.body.appendChild(goalEl);
F.finale=0;let finT=0;
F.hitBeast=hitBeast;
function goalUpdate(dt){if(!F.loaded)loadSave();const n=F.beings.filter(b=>b.ally).length,N=F.beings.length;navUpdate();
  if(F.boss&&F.boss.fin&&!F.boss.p2&&F.boss.hp<=F.boss.max*.5&&F.boss.state!=='dead'){const be=F.boss;be.p2=true;be.rest=.7;be.mats.forEach(m=>{m.emissive&&m.emissive.set(0xffa01a);m.emissiveIntensity=1.5});flash(.6,'#ffb060');S.shake=Math.max(S.shake,1.6);SFX.roar&&SFX.roar();msg('SERCE PUSTKI: FAZA II','Pustka pęka — atakuje szybciej!');
    if(F.perkUrsa){F.perkUrsa=false;S.buffs.shield=20;H.inv=Math.max(H.inv,20);setTimeout(()=>{msg('OSŁONA URSY','Lodowy Niedźwiedź osłania cię przez 20 s');say('Ursa trzyma lód nad nami!',3)},1800)}F.save()}
  F.pace=(F.pace||0)+dt;if(F.pace>10){F.pace=0;F.save()}
  let t;if(F.finale===2)t='';else if(F.finale===1)t='★ FINAŁ: POKONAJ SERCE PUSTKI'+(F.boss&&F.boss.p2?' (FAZA II)':'');else if(F.quest&&!F.quest.done){const q=F.quest,c=qCount(q);let extra='';if(q.type==='nav'&&q.n<3)extra=' · '+Math.round(H.pos.distanceTo(navPts()[q.n]))+' m';t='★ ZADANIE: '+c+'/'+q.need+' '+qLabel(q)+extra+' · sojusznicy '+n+'/'+N}else if(F.quest&&F.quest.done)t='★ ZADANIE WYKONANE: wróć do '+F.quest.b.d.name.split(',')[0];else t='★ CEL: zjednocz konstelacje (T przy postaciach) · sojusznicy '+n+'/'+N;
  goalEl.textContent=t;goalEl.style.display=t&&!F.talk?'block':'none';
  if(!F.finale&&n>=N&&N>0&&!S.over){finT+=dt;if(finT<.05){msg('KONSTELACJE STOJĄ ZA TOBĄ','Pustka wyczuła zjednoczone światło…');SFX.win&&SFX.win();flash(.4,'#ffe7a0')}
    if(finT>5&&beastTpl&&!F.boss){F.finale=1;const fw=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).setY(0).normalize();const p=H.pos.clone().addScaledVector(fw,1100);summonBoss(p,900);if(F.boss){F.boss.fin=true;F.boss.nm='SERCE PUSTKI';F.boss.hp=F.boss.max=4200}msg('SERCE PUSTKI','Ostatnia bitwa o światło')}}}
function victory(){F.finale=2;S.won=true;F.save();const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:150;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(120,90,30,.9),rgba(10,8,30,.96));color:#fff6dc;font-family:Playfair Display,Georgia,serif;text-align:center;opacity:0;transition:opacity 2s';
  d.innerHTML='<div style="font-size:15px;letter-spacing:.4em;color:#ffcf5a">ŁAMACZ ŚWIATÓW</div><div style="font-size:64px;font-weight:900;margin:10px 0;text-shadow:0 4px 0 #000">ŚWIATŁO WRÓCIŁO</div><div style="max-width:620px;font-size:20px;line-height:1.5">Serce Pustki pękło, a uwięzione gwiazdy popłynęły z powrotem na swoje miejsca. Dziewięć konstelacji znów świeci, a nad Zmierzchowym Południkiem wstaje słońce, którego imię nosisz.</div><div style="margin-top:26px;font:700 14px Inter,sans-serif;letter-spacing:.2em;color:#ffcf5a;cursor:pointer;border:2px solid #ffcf5a;border-radius:10px;padding:8px 18px">KONTYNUUJ LOT</div>';
  document.body.appendChild(d);requestAnimationFrame(()=>d.style.opacity=1);d.lastChild.onclick=()=>{d.style.opacity=0;setTimeout(()=>d.remove(),2000)};
  burst(H.pos,200,900,2,24,0xffd070);flash(.8,'#fff6dc')}

/* --- zapis, pauza, ustawienia --- */
const SKEY='mer_save_v1';F.vol={m:.8,v:.9,s:.8};F.loaded=false;let saveWarned=false;
F.save=function(){if(!F.loaded)return;try{const o={v:1,t:Date.now(),fin:F.finale===2?2:0,res:Math.floor(F.res),unl:F.unl,perk:!!F.perkUrsa,vol:F.vol,b:{}};
  for(const b of F.beings)o.b[b.d.id]={rep:b.rep,ally:b.ally,met:b.met,qd:b.qd||0,seen:b.seen||{}};
  const q=F.quest;if(q)o.q={id:q.b.d.id,type:q.type,need:q.need,n:q.type==='kill'?Math.min(F.kills-q.k0,q.need):q.n,got:q.got||[],done:q.done};
  localStorage.setItem(SKEY,JSON.stringify(o))}catch(e){if(!saveWarned){saveWarned=true;msg('ZAPIS NIEDOSTĘPNY','Postęp nie zostanie zachowany po odświeżeniu')}}};
function loadSave(){F.loaded=true;let raw=null;try{raw=localStorage.getItem(SKEY)}catch(e){msg('ZAPIS NIEDOSTĘPNY','Postęp nie zostanie zachowany po odświeżeniu');return}
  if(!raw)return;let o;try{o=JSON.parse(raw);if(!o||o.v!==1||typeof o.b!=='object')throw 0}catch(e){try{localStorage.setItem(SKEY+'_bad',raw);localStorage.removeItem(SKEY)}catch(_){}msg('ZAPIS USZKODZONY','Zaczynasz od nowa (kopia zachowana)');return}
  for(const b of F.beings){const d=o.b[b.d.id];if(!d)continue;b.rep=d.rep|0;b.ally=!!d.ally;b.met=!!d.met;b.qd=d.qd|0;b.seen=d.seen||{}}
  if(typeof o.res==='number')F.res=o.res;if(Array.isArray(o.unl))F.unl=o.unl;F.perkUrsa=!!o.perk;if(o.vol)Object.assign(F.vol,o.vol);
  if(o.fin===2){F.finale=2;S.won=true}
  if(o.q){const b=F.beings.find(x=>x.d.id===o.q.id);if(b){F.quest={b,type:o.q.type,need:o.q.need,k0:F.kills-(o.q.n|0),n:o.q.n|0,got:o.q.got||[],done:!!o.q.done};if(!F.quest.done)setupQMarks(F.quest)}}
  applyVol();msg('ZAPIS WCZYTANY','Sojusznicy '+F.beings.filter(b=>b.ally).length+'/'+F.beings.length)}
F.load=loadSave;
function applyVol(){try{const AU=G.AU;if(AU&&AU.m&&AU.on)AU.m.gain.value=.55*F.vol.s}catch(e){}}
let paused=false;
const setEl=document.createElement('div');setEl.style.cssText='position:fixed;inset:0;z-index:160;display:none;align-items:center;justify-content:center;background:rgba(5,5,20,.72);font:600 15px Inter,system-ui,sans-serif;color:#fff6dc';
setEl.innerHTML='<div style="background:#1a1440;border:3px solid #000;border-radius:14px;box-shadow:0 0 0 3px #ffcf5a;padding:18px 22px;width:min(380px,92vw);max-height:92vh;overflow:auto"><div style="font:900 26px Playfair Display,Georgia,serif;margin-bottom:14px;color:#ffcf5a">PAUZA</div><div id="sv"></div><div style="margin-top:16px;display:flex;gap:10px"><div id="sr" style="text-shadow:none;font-weight:900;letter-spacing:.06em;flex:1;text-align:center;cursor:pointer;background:#ffcf5a;color:#000;border:2px solid #000;border-radius:8px;padding:8px">WZNÓW [P]</div><div id="sn" style="cursor:pointer;border:2px solid #ff6a6a;color:#ff9a9a;border-radius:8px;padding:8px 12px">NOWA GRA</div></div><div style="margin-top:10px;font-size:11px;opacity:.7">P pauza · O ustawienia · T rozmowa · postęp zapisuje się sam</div></div>';document.body.appendChild(setEl);
const svEl=setEl.querySelector('#sv');
for(const [k,l] of [['m','Muzyka'],['v','Głosy'],['s','Efekty']]){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:10px;margin:6px 0';r.innerHTML='<span style="width:110px">'+l+'</span><input type="range" min="0" max="1" step=".05" style="flex:1;accent-color:#ffc928">';const i=r.querySelector('input');i.oninput=()=>{F.vol[k]=+i.value;applyVol();F.save()};r._i=i;r.dataset.k=k;svEl.appendChild(r)}
function setPause(p){paused=p;window.__PAUSE=p;setEl.style.display=p?'flex':'none';if(p){for(const r of svEl.children)r._i.value=F.vol[r.dataset.k];try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}for(const k in G.keys)G.keys[k]=false;G.S.aim=false;G.S.lmb=false}}
setEl.querySelector('#sr').onclick=()=>setPause(false);
let nsArm=0;setEl.querySelector('#sn').onclick=function(){if(!nsArm){nsArm=1;this.textContent='NA PEWNO? KLIKNIJ PONOWNIE';setTimeout(()=>{nsArm=0;this.textContent='NOWA GRA'},4000);return}try{localStorage.removeItem(SKEY)}catch(e){}location.reload()};
addEventListener('keydown',e=>{if(S.mode!=='free'||F.talk)return;if(e.code==='KeyP'&&!e.repeat){setPause(!paused);e.stopImmediatePropagation();e.preventDefault()}else if(e.code==='KeyO'&&!e.repeat){setPause(true);e.stopImmediatePropagation()}else if(paused){e.stopImmediatePropagation()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.mode==='free'&&!S.over&&F.loaded)setPause(true)});
addEventListener('pagehide',()=>F.save());
function sectorUpdateWrap(){}
function sectorUpdate(dt){beingsUpdate(dt);goalUpdate(dt);
  let nc=null,nd=1e9;
  for(const c of CON){const d=H.pos.distanceTo(c.ctr);if(d<nd){nd=d;nc=c}}
  F.nearSec=nc;
  for(const t of sectTargets)t.keep=(t.sec===nc);
  let inn=null;for(const c of CON){for(const p of c.pts)if(H.pos.distanceTo(p)<4800){inn=c;break}if(inn)break}
  if(inn&&F.sector!==inn){F.sector=inn;msg('SEKTOR · '+inn.n,inn.en+' · '+inn.s.filter(s=>s[3]>=1.3).map(s=>s[2]).join(' · '));SFX.win&&0}
  else if(!inn&&F.sector&&H.pos.distanceTo(F.sector.ctr)>11000)F.sector=null;
  for(const s of ships){if(s.dead>0||s.suck>0||s.dying>0)continue;
    if(!s.pos){s.pos=V();s.vel=V();pathAt(s.c,s.u,_pp,_tn);s.pos.copy(_pp);s.vel.copy(_tn).multiplyScalar(s.v);s.ph=rnd(0,100);s.ph2=rnd(0,100);s.roll=0;s.fw=_tn.clone()}
    s.u+=s.v*dt*(.9+.25*Math.sin(S.t*.2+s.ph));
    pathAt(s.c,s.u+700,_pp,_tn);_sa.crossVectors(_tn,_upw);if(_sa.lengthSq()<1e-4)_sa.set(1,0,0);_sa.normalize();_sb.crossVectors(_sa,_tn).normalize();
    const w1=Math.sin(S.t*.27+s.ph)*420+Math.sin(S.t*.61+s.ph2)*140,w2=Math.cos(S.t*.21+s.ph2)*300+Math.sin(S.t*.53+s.ph)*110;
    _sc.copy(_pp).addScaledVector(_sa,w1).addScaledVector(_sb,w2);
    _sv.copy(_sc).sub(s.pos);const dist=_sv.length();_sv.multiplyScalar(1/Math.max(dist,1));
    _sv.multiplyScalar(s.v*(.95+clamp(dist/1500,0,.6)));s.vel.lerp(_sv,1-Math.exp(-dt*.9));s.pos.addScaledVector(s.vel,dt);
    s.m.position.copy(s.pos);s.m.position.y+=Math.sin(S.t*.8+s.ph)*5;
    _sf.copy(s.vel).normalize();_sf0.copy(s.fw);s.fw.lerp(_sf,1-Math.exp(-dt*2.2)).normalize();
    const turn=_sf0.cross(s.fw).y/Math.max(dt,1e-3);s.roll=lerp(s.roll,clamp(turn*3.2,-.65,.65),1-Math.exp(-dt*3));
    _so.position.copy(s.pos);_so.up.set(0,1,0);_so.lookAt(T3.copy(s.pos).add(s.fw));_so.rotateZ(-s.roll);
    if(!s.qi){s.m.quaternion.copy(_so.quaternion);s.qi=1}else s.m.quaternion.slerp(_so.quaternion,clamp(dt*3,0,1));}
  let cd=false;for(const d of derel){if(d.dead>0||d.suck>0||d.dying>0)continue;d.m.position.addScaledVector(d.vel,dt);d.m.rotation.y+=d.spin*dt;d.m.rotation.z=Math.sin(S.t*.3+d.spin*40)*.06}
  F.canDock=!F.dock&&!!nearDerel();
}
F.sec=sectorUpdate;

/* --- BOÖTES VOID: za krawędzią mapy ciemność pochłania postać, w mroku czyhają oczy; Stellar Light rozświetla i pali --- */
const VR0=27000,VR1=30000;
const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1;transition:none';$('hud').parentNode.insertBefore(ov,$('hud'));
const vtxt=document.createElement('div');vtxt.className='ink';vtxt.style.cssText='position:absolute;left:50%;top:190px;transform:translateX(-50%);font-size:20px;color:#c9a6ff;opacity:0;text-align:center;white-space:nowrap';box.appendChild(vtxt);
const eyeTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  let g=x.createRadialGradient(128,64,6,128,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,256,128);
  for(const cx of[70,186]){x.save();x.translate(cx,64);
   x.shadowColor='rgba(255,40,60,.9)';x.shadowBlur=18;x.beginPath();x.moveTo(-40,2);x.quadraticCurveTo(0,-34,40,2);x.quadraticCurveTo(0,30,-40,2);x.closePath();
   const ig=x.createRadialGradient(0,0,2,0,0,40);ig.addColorStop(0,'#fff6a0');ig.addColorStop(.35,'#ffb020');ig.addColorStop(.8,'#c01020');ig.addColorStop(1,'#500010');x.fillStyle=ig;x.fill();
   x.shadowBlur=0;x.lineWidth=3.5;x.strokeStyle='#14000a';x.stroke();
   x.fillStyle='#050005';x.beginPath();x.ellipse(0,1,4.5,17,0,0,6.283);x.fill();
   x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(-11,-6,3,0,6.283);x.fill();x.restore()}
  return new THREE.CanvasTexture(c)})();
const eyes=[];for(let i=0;i<16;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:eyeTex,transparent:true,depthWrite:false,depthTest:false,opacity:0}));sp.renderOrder=20;sp.visible=false;scene.add(sp);eyes.push({sp,on:false,pos:V(),a:0,t:0,hit:0,burn:0})}
F.voidD=0;let voidT=0,vhit=0;
function lit(){return F.slOn||(S.buffs&&S.buffs.light>0)||beasts.some(b=>b.state==='tamed')}
function voidUpdate(dt){
  const r=H.pos.length(),D=sm(VR0,VR1,r);F.voidD=D;
  const L=lit();
  // overlay: ciemność z kółkiem światła wokół postaci
  const hole=L?(F.slOn?62:48):20+8*(1-D);
  ov.style.background='radial-gradient(circle at 50% 56%, rgba(2,0,8,0) '+(hole*.35).toFixed(1)+'%, rgba(2,0,8,'+(.94*D).toFixed(3)+') '+hole.toFixed(1)+'%, rgba(1,0,5,'+Math.min(.985,(.97*D+.02*D)).toFixed(3)+') 100%)';
  ov.style.opacity=D>.01?1:0;
  // ostrzeżenie i pochłanianie
  if(D>0&&D<.97){vtxt.textContent=r<VR1?'KRAWĘDŹ MAPY · BOÖTES VOID · zawróć':'';vtxt.style.opacity=.4+.6*sm(0,.3,D)}
  else if(D>=.97){vtxt.textContent=L?'Światło trzyma ciemność z dala…':'CIEMNOŚĆ CIĘ POCHŁANIA — Q: Duch Słońca';vtxt.style.opacity=1}
  else vtxt.style.opacity=0;
  if(D>.6&&!L&&!S.over){voidT+=dt;vhit+=dt;S.hp-=(3+voidT*.9)*D*dt;S.shake=Math.max(S.shake,.18*D);if(S.hp<=0){H.inv=0;voidT=0;S.hp=1;hurt(999)}}
  else voidT=Math.max(0,voidT-dt*2);
  // oczy
  const want=D>.35?Math.floor(4+D*12):0;let act=0;for(const e of eyes)if(e.on)act++;
  if(act<want&&Math.random()<dt*1.6){const e=eyes.find(q=>!q.on);if(e){const a=rnd(0,6.28),el=rnd(-.6,.6),d=rnd(500,1000);e.pos.set(H.pos.x+Math.cos(a)*d,H.pos.y+Math.sin(el)*d*.6,H.pos.z+Math.sin(a)*d);e.on=true;e.a=0;e.t=rnd(0,6);e.hit=0;e.burn=0;e.sp.visible=true;{const w=rnd(120,200);e.w=w;e.sp.scale.set(w,w/2,1)}}}
  for(const e of eyes){if(!e.on)continue;e.t+=dt;T1.copy(H.pos).sub(e.pos);const d=T1.length();
    const inL=F.slOn&&d<SLR;
    if(inL){e.burn+=dt;T1.normalize().multiplyScalar(-260*dt);e.pos.add(T1);e.a=Math.max(0,e.a-dt*1.8);if(Math.random()<dt*10)burst(e.pos,4,50,.5,3,0xffb060);if(e.burn>1.1||e.a<=0)kill(e)}
    else{const lamp=beasts.some(b=>b.state==='tamed');const sp=lamp&&d<900?-70:(L?-10:34+D*28);T1.normalize().multiplyScalar(sp*dt);e.pos.add(T1);
      const blink=1;e.a=lerp(e.a,(L?.35:1)*blink*clamp(D*2,0,1),clamp(dt*4,0,1));
      if(d<110&&!L){e.hit-=dt;if(e.hit<=0){e.hit=1.1;hurt(8);flash(.25,'#400018')}}
      if(d>1500||D<.2)kill(e)}
    e.sp.position.copy(e.pos);e.sp.material.opacity=e.a;{const bl=Math.abs(Math.sin(e.t*1.7+e.t*e.t*.05));e.sp.scale.set(e.w,e.w/2*(bl>.97?.15:1),1)}}
}
function kill(e){e.on=false;e.sp.visible=false;e.sp.material.opacity=0}
F.vd=voidUpdate;

/* --- życie planet: niebo z atmosferą przy powierzchni + rośliny/kryształy/skały --- */
const skyU={uUp:{value:V(0,1,0)},uSun:{value:G.sunDir.clone()},uA:{value:0},uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(9000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:skyU,
 vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 uUp,uSun,uTop,uHor;uniform float uA;varying vec3 vD;void main(){float h=dot(vD,uUp);float t=smoothstep(-.1,.75,h);vec3 c=mix(uHor,uTop,t);float s=max(dot(vD,uSun),0.);c+=vec3(1.,.85,.55)*(pow(s,40.)*.9+pow(s,6.)*.25);float below=smoothstep(.0,-.25,h);c=mix(c,uHor*.5,below);gl_FragColor=vec4(c,uA);}'}));
sky.renderOrder=-3;sky.frustumCulled=false;scene.add(sky);
const SKY={ZIELONA:['#2a74d8','#bfe8ff'],LODOWA:['#4a7fb8','#eaf6ff'],PIASKOWA:['#8a4a3a','#ffc98a']};
const _skc={};for(const k in SKY)_skc[k]=SKY[k].map(h=>new THREE.Color(h));
function skyUpdate(){for(const o of window.__skyAll||[]){if(!o.userData.off)o.userData.off=o.position.clone();o.position.copy(camera.position).add(o.userData.off)}
 let a=0,nb=null;
  for(const b of defs){T1.copy(camera.position).sub(b.ctr);const alt=T1.length()-b.R;const f=1-sm(b.R*.04,b.R*.5,alt);if(f>a){a=f;nb=b;skyU.uUp.value.copy(T1).normalize()}}
  sky.visible=a>.01;if(!nb)return;sky.position.copy(camera.position);skyU.uA.value=a;skyU.uTop.value.copy(_skc[nb.n][0]);skyU.uHor.value.copy(_skc[nb.n][1])}
F.sky=skyUpdate;
const propGroups=[];
(async()=>{const dummy=new THREE.Object3D(),up0=V(0,1,0);
 const loadProp=n=>new Promise(res=>gl.load('assets/p_'+n+'.glb',gt=>{let mesh=null;gt.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(!mesh)return res(null);
   mesh.updateWorldMatrix(true,false);const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const bb=geo.boundingBox,ct=bb.getCenter(V());
   geo.translate(-ct.x,-bb.min.y,-ct.z);geo.scale(1/(bb.max.y-bb.min.y),1/(bb.max.y-bb.min.y),1/(bb.max.y-bb.min.y));
   const sm=mesh.material,map=sm.map;if(map)map.colorSpace=THREE.SRGBColorSpace;
   res({geo,map,wid:Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)/(bb.max.y-bb.min.y)})},undefined,()=>res(null)));
 const T={};for(const n of ['tree','crystal','boulder','pillar','mushroom'])T[n]=await loadProp(n);
 const CF={tree:.2,mushroom:.42,boulder:.8,crystal:.55,pillar:.7};
 const mk=(n,tint,glow,b)=>{const t=T[n];if(!t)return null;return {geo:t.geo,wid:t.wid,mat:cutify(new THREE.MeshToonMaterial({map:t.map,color:tint,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:t.map,emissiveIntensity:glow}),b.cutU)}};
 // [model, tint, glow, wysokość, liczba(x3)]
 const kinds={
  ZIELONA:[['tree',0xffffff,.55,95,70],['mushroom',0xffffff,.6,46,45],['boulder',0xc8d8c0,.05,30,55],['crystal',0xffffff,.5,40,18]],
  LODOWA:[['crystal',0xa8e4ff,.55,90,60],['boulder',0xdff2ff,.12,34,50],['pillar',0xcfeaff,.2,70,25],['tree',0x9ad0ff,.5,80,12]],
  PIASKOWA:[['pillar',0xe8b078,.25,95,45],['boulder',0xe0a070,.05,38,70],['crystal',0xffb060,.45,60,22],['mushroom',0xffa860,.4,40,10]]};
 for(const b of defs){let seed=b.seed*977;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const grp=new THREE.Group();grp.userData.b=b;scene.add(grp);propGroups.push(grp);b.col=[];b.ci=[];b.grp=grp;
  for(const [n,tint,glow,hh,cnt] of kinds[b.n]){const k=mk(n,tint,glow,b);if(!k)continue;const N=Math.round(cnt*3.6);let kk=0;const im=new THREE.InstancedMesh(k.geo,k.mat,N);const cc=[];for(let c=0;c<Math.max(4,N/22);c++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);cc.push(V(r*Math.cos(a),u,r*Math.sin(a)))}
   for(let i=0;i<N;i++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);const d=V(r*Math.cos(a),u,r*Math.sin(a));
    if(i%5<3){const c=cc[Math.floor(R()*cc.length)],sp=.012+R()*.05;d.copy(c).add(V((R()-.5)*sp*2,(R()-.5)*sp*2,(R()-.5)*sp*2)).normalize()}
    if(Math.abs(u)>.985){d.set(Math.cos(a),0,Math.sin(a))}
    if(b.sea!==undefined&&tH(b,d)<=b.sea+AMP*.1){continue}const h=heightAt(b,d);dummy.position.copy(b.ctr).addScaledVector(d,h-hh*.03);
    dummy.quaternion.setFromUnitVectors(up0,d).multiply(new THREE.Quaternion().setFromAxisAngle(up0,R()*6.28));
    const sc=hh*(.6+R()*.9);dummy.scale.set(sc*(.85+R()*.3),sc,sc*(.85+R()*.3));dummy.updateMatrix();im.setMatrixAt(kk++,dummy.matrix);b.col.push(dummy.position.x,dummy.position.y,dummy.position.z,k.wid*.5*CF[n]*sc,sc*.85);b.ci.push(im,kk-1,n)}
   im.count=kk;im.frustumCulled=false;grp.add(im)}}
const up0b=V(0,1,0);
 F.mkProp=(b,n,d)=>{if(b.sea!==undefined&&tH(b,d)<=b.sea+AMP*.1)return null;
  const row=(kinds[b.n]||[]).find(r=>r[0]===n)||[n,0xffffff,.3,50];const k=mk(n,row[1],row[2],b);if(!k)return null;
  const sc=row[3]*.5*(.9+Math.random()*.3),h=heightAt(b,d);const m=new THREE.Mesh(k.geo,k.mat);
  m.position.copy(b.ctr).addScaledVector(d,h-sc*.03);m.quaternion.setFromUnitVectors(up0b,d).multiply(new THREE.Quaternion().setFromAxisAngle(up0b,Math.random()*6.28));m.scale.set(sc*(.9+Math.random()*.2),sc,sc*(.9+Math.random()*.2));m.frustumCulled=false;
  b.grp.add(m);const c=[m.position.x,m.position.y,m.position.z,k.wid*.5*CF[n]*sc,sc*.85];b.built.push({mesh:m,c,n});b.col=[].concat(...b.built.map(z=>z.c));return m};
 F.props=propGroups})();
// props widoczne tylko w pobliżu planety (oszczędza GPU)
const _pu=F.sky;F.sky=function(){_pu();segMat.uniforms.uT.value=S.t;for(const c of CON)if(c.sps)for(const sp of c.sps){const u=sp.userData;const tw=1+.16*Math.sin(S.t*2.1+u.ph)+.08*Math.sin(S.t*5.3+u.ph*2);sp.scale.setScalar(u.b*tw);sp.material.rotation=Math.sin(S.t*.15+u.ph)*.12}for(const g of propGroups){const b=g.userData.b;g.visible=camera.position.distanceTo(b.ctr)<b.R*2.6}};

{const wp=document.createElement('div');wp.className='ink';wp.style.cssText='position:absolute;right:26px;bottom:128px;text-align:right;font-size:13px;line-height:1.7;color:#ffe08a;white-space:nowrap';box.appendChild(wp);
 const cb=document.createElement('div');cb.style.cssText='position:absolute;left:50%;bottom:158px;transform:translateX(-50%);width:230px;height:9px;border:2px solid #fff;background:rgba(0,0,0,.55);opacity:0;transition:opacity .12s';const ci=document.createElement('i');ci.style.cssText='display:block;height:100%;width:0;background:linear-gradient(90deg,#ff9a1c,#ffe08a)';cb.appendChild(ci);box.appendChild(cb);
 const _h=F.hud;F.hud=function(dt){_h(dt);F.helpT=(F.helpT||0)+dt;{const hp=$('help');if(hp){hp.style.transition='opacity 1.2s';hp.style.opacity=(F.helpOn||F.helpT<22)?.7:0}}
  const nW=WN.length,pv=WN[(W.wpn+nW-1)%nW],nx=WN[(W.wpn+1)%nW];
  const names='<span style="opacity:.5;font-size:11px">◂ '+pv+'</span>&nbsp;&nbsp;<b style="color:#fff;font-size:17px;padding:2px 8px;border:2px solid #ffc928;background:#0008;letter-spacing:.06em">'+WN[W.wpn]+'</b>&nbsp;&nbsp;<span style="opacity:.5;font-size:11px">'+nx+' ▸</span>';
  F.tipT=Math.max(0,F.tipT-dt);const kd=KND[F.kind];
  wp.innerHTML=(S.aim?'<span style="color:#9fe8ff">CELOWANIE</span> · ':'')+names+'<div style="opacity:.55;font-size:10px;margin-top:2px">kółko myszy · R</div>'+'<span style="color:#7affc8">MATERIA <b style="color:#fff">'+Math.floor(F.res)+'</b></span>'+(W.wpn===3?'<br><span style="opacity:.85">[C] '+kd[1]+(kd[2]?' (−'+kd[2]+')':'')+' · [V] planeta: '+F.unl[F.pt%F.unl.length]+' (−'+PCOST+')</span>':'')+(F.tipT>0?'<br><span style="color:#ff9a8a">'+F.tip+'</span>':'');
  if(F.boss&&F.boss.state!=='dead'){$('boss').style.display='block';$('bn').textContent=F.boss.nm||'WŁADCA OTCHŁANI';$('bh').style.width=Math.max(0,F.boss.hp/F.boss.max*100)+'%'}
  let k=0,col='';if(F.jcOn&&F.jc>.2)k=clamp((F.jc-.2)/1.3,0,1);else if(W.ch&&W.mode===0&&W.cK>0)k=W.cK;else if(W.ch&&W.mode===1&&W.wpn===2)k=W.lzK;else if(W.ch&&W.mode===1&&W.wpn===1)k=W.bhK||0;
  cb.style.opacity=k>0?1:0;ci.style.width=(k*100)+'%';ci.style.backgroundColor=W.wpn===2&&W.mode===1?['#ff9928','#26dcff','#bf64ff'][W.tier]:'';ci.style.filter=k>=1?'brightness(1.8)':'none'}}
return F}
