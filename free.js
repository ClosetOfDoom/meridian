import {steering,measured} from './motion/footwork.js';
import {damageSystem} from './motion/damage.js';import {aiming} from './motion/aim.js';import {bladeContact} from './motion/blade-contact.js';import {deaths} from './motion/deaths.js';import {vitals} from './motion/vitals.js';
import {dominion} from './motion/dominion.js';
import {settlements} from './motion/settlement.js';
import {echoes} from './motion/echoes.js';
import {blink} from './motion/blink.js';
import {sea} from './motion/sea.js';
import {cast as castMeshy} from './motion/cast.js';
import {CON} from './sectors.js';
import {starflight} from './motion/starflight.js';
import {clearView} from './motion/sight.js';
import {breach} from './motion/abyss.js';
import {prepareSkin} from './motion/pantheon-skin.js';
import {beastHits,hitView} from './motion/abyss-hit.js';
import {ugiecie} from './motion/boss-body.js';
import {remains} from './motion/abyss-legacy.js';
import {integrate,orbitShare,circularSpeed,sweep,entry as enterBall,hit as sweepHit,DRAG,DRAG_MEGA} from './motion/celestial.js';
import {slingshot} from './motion/slingshot.js';
import {hover} from './motion/hover.js';
import {talkStage} from './motion/talk.js';
import {aureola} from './motion/aureola.js';
import {gravity as gravityGrip} from './motion/gravity-grip.js';
import {rig} from './motion/rig.js';
import {flightState} from './motion/flight-state.js';import {flightAir} from './motion/flight-air.js';
import {radii,accel as bhAccel,debris,LENS_FRAG} from './motion/pantheon-holes.js';
import {duel,bladeCharge} from './motion/duel.js';
import {style} from './motion/style.js';
import {solids} from './motion/solid.js';
import {cameraRig} from './motion/camera-rig.js';
import {structures} from './motion/structure.js';
import {ostance,pokrywa} from './motion/ostance.js';
import {eruption} from './motion/coronal.js';
import {lowGuard} from './motion/guard.js';
import {solInvictus,LEGACY} from './motion/sol-invictus.js';import {swordStance} from './motion/sword-stance.js';import {aerial} from './motion/aerial.js'; // SOL INVICTUS: miecz i szermierka (?miecz=stary = poprzedni)
import {rift} from './motion/rift.js';
import {armada} from './motion/armada.js';
import {shipSystem} from './motion/ships.js';
import {ecology} from './motion/ecology.js';
import {frontier,frontierLife,elevation,globe} from './motion/frontier.js';
import {valleys} from './motion/valleys.js';
import {miejsca} from './motion/miejsca.js';
import {casting,reveal,constellation} from './motion/corona.js';
import {sunSpirit} from './motion/sun-spirit.js';
import {startGrowth} from './motion/genesis.js';
import {groundSkin} from './motion/verdure.js';
import {WIEK} from './motion/biome-zielona.js';
import {storySkin} from './motion/skins.js';import {cloudDeck,DECK} from './motion/cloud-deck.js';
import {propLod,split} from './motion/prop-lod.js';
import {unfinished,air,gravity,skyLayer,ground,excavate} from './motion/terra.js';
/* WOLNY LOT: planety z grawitacją i lądowaniem, czarne dziury, bestie. Ładowany leniwie z game.js (window.G). */
import {cosmos} from './motion/cosmos.js';
import {perform,leviathan} from './motion/actors.js';
import {guardian} from './motion/guardian.js';
import {orbits} from './motion/orbits.js';
import {sunArc,disposeArc} from './motion/sunsteel.js';
import {novaBlade,surfaceMaterial,PROP_MATERIAL} from './motion/nova-blade.js';
import {breakage} from './motion/breakage.js';import {aniso} from './motion/aniso.js';
import {combatFeel} from './motion/combat-feel.js';import {impactBus} from './motion/impact.js';import {solarRupture} from './motion/solar-rupture.js';import {shockLens} from './motion/vfx/shock.js';
import {solar,entry} from './motion/helios.js';
import {stellarShot} from './motion/stellar-shot.js'; // §12: zasięg i lot strzały
import {warmup} from './motion/warmup.js';
import {wczytaj as wczytajWija,osobnik as osobnikWija} from './motion/wij.js';
import {groundReact} from './motion/ground-react.js'; // reakcje trawy, wody i gruntu na bohatera
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {makeAstralArcher} from './motion/astral-action.js';
import {DLG} from './dialogues.js';
import {worldMemory,diffDominion,diffEchoes} from './motion/memory.js';
import {storyAct1} from './motion/story-act1.js';
import {hints} from './motion/hints.js';import {abilityWheel} from './motion/ability-wheel.js';
import {saga} from './motion/saga.js';
import {eclipsed} from './motion/foe-mind.js';
import {refugees,refugeeArrived,gratitude,legacy,legacyStep,legacyRestore,legacyDestroyedKind} from './motion/consequences.js';
import {sanctuaries,LAYOUTS} from './motion/sanctuary.js';
import {relief} from './motion/relief.js';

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
/* Układ współrzędnych v3: planety fabularne powiększone x4 (v2 było x3,5) (promień i położenie środka względem początku układu). Zapis gry nosi znacznik layout=3. */
const STORY_K=4,sk=c=>c.map(x=>x*STORY_K);
const defs=[
  {n:'ZIELONA',R:4200*STORY_K,seg:[448,280],c:sk([0,-600,-9000]),pal:GREEN,seed:11,g:90,atm:0x7fe0ff,seaQ:.3,cloud:'#ffffff'},
  {n:'LODOWA',R:3100*STORY_K,seg:[448,280],c:sk([11000,1500,-12000]),pal:ICE,seed:21,g:60,atm:0xcfeeff,seaQ:.18,water:'#8fd8f5',deep:'#5fb0e0',rock:'#5d7690',cloud:'#e8f6ff'},
  {n:'PIASKOWA',R:4800*STORY_K,seg:[448,280],c:sk([-13000,-400,-5000]),pal:DESERT,seed:3,g:120,atm:0xffc27a,rock:'#6b3a22',snow:'#ffd9a0',cloud:'#ffd8a8'}];
defs.push(...frontier());
const AMP=.03,FRQ=2.2;
function tH(b,d,raw){if(b.sanct)return b.heightAt(d)/b.R-1;if(b.eco){const h=elevation(b,d,fbm);return raw?h:Math.max(h,b.sea)}const o=b.o,n=fbm(d.x*FRQ+o,d.y*FRQ+o,d.z*FRQ+o,5);
  const mm=sm(.02,.3,fbm(d.x*1.1+o*.3,d.y*1.1,d.z*1.1+o,2)),rg=1-Math.abs(fbm(d.x*3.4+o,d.y*3.4+o*.5,d.z*3.4,3)*2.4);
  let h=n*AMP+mm*Math.max(0,rg)*Math.max(0,rg)*AMP*2.4;h+=fbm(d.x*14+o,d.y*14,d.z*14+o,2)*AMP*.12;
  if(!raw&&b.sea!==undefined&&h<b.sea)h=b.sea;return h}
const radial=(b,d)=>b.R*(1+tH(b,d)),rock=(b,d)=>ground(b,d,radial),miejsce=(b,d,r)=>F.miejsca?F.miejsca.over(b,d,r):r,heightAt=(b,d)=>miejsce(b,d,F.vales?F.vales.over(b,d,rock(b,d)):rock(b,d)),
  // grunt pod stopami bohatera: jak heightAt, ale tylko on może stać na łuku skalnym (motion/valleys.js)
  stand=(b,d)=>{const r=b.dolina?miejsce(b,d,F.vales.over(b,d,rock(b,d),F.vales.feetOf(b))):heightAt(b,d);return b.podest&&!(b.absT>0||b.cutT>0)?b.podest(d,r,H.pos,Math.max(2.4,-(F.jv||0)/20)):r}; // podest: pomosty i mosty osady (motion/osada-nemea.js)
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
function mkP(b){if(b.eco)return globe(b,G);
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
  if(b.n==='ZIELONA')groundSkin(mat,b,new URLSearchParams(location.search).get('las')!=='0'?WIEK(b):'');else storySkin(mat,b);
  b.cutU={value:new THREE.Vector4(0,0,0,1)};cutify(mat,b.cutU);
  const mesh=new THREE.Mesh(g,mat);
  if(b.sea!==undefined){const wm=new THREE.Mesh(new THREE.SphereGeometry(R*(1+b.sea),256,160),mkWater(b));wm.renderOrder=.5;mesh.add(wm);b.wm=wm}
  const atm=new THREE.Mesh(new THREE.SphereGeometry(R*1.07,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{col:{value:new THREE.Color(b.atm)},uF:{value:1}},
    vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 col;uniform float uF;varying vec3 vN,vV;void main(){float f=pow(max(0.,1.-abs(dot(normalize(vN),normalize(vV)))),3.)*uF;gl_FragColor=vec4(col*f*.9,f);}'}));
  mesh.add(atm);b.atmM=atm;
  if(b.cloud){const cl=new THREE.Mesh(new THREE.SphereGeometry(R*1.115,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{birth:{value:1},uT:{value:0},uC:{value:new THREE.Color(b.cloud)},uO:{value:o},uCut:b.cutU,uDk:DECK.k,uHole:{value:new THREE.Vector4()},uF:{value:1}},
    vertexShader:`varying vec3 vP,vW,vN,vS;void main(){vP=position;vN=mat3(modelMatrix)*normalize(position);vS=normalize(vec3(${G.sunDir.toArray().map(x=>x.toFixed(4)).join()})*mat3(modelMatrix));vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uT,uO,uF,birth,uDk;uniform vec3 uC;uniform vec4 uCut,uHole;varying vec3 vP,vW,vN,vS;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){if(dot(vW,uCut.xyz)+uCut.w<0.)discard;vec3 q=normalize(vP)*3.2+vec3(uO,uT*.02,0.);float w1=vn(q*1.3+7.);float dt=vn(q*23.)*.6+vn(q*57.)*.4;float n=vn(q+w1*.6)*.53+vn(q*2.1+w1)*.28+vn(q*4.6)*.13+vn(q*11.)*.06+(dt-.5)*.07;vec3 qs=q+vS*.12;float ns=vn(qs+w1*.6)*.53+vn(qs*2.1+w1)*.28+vn(qs*4.6)*.13+vn(qs*11.)*.06,lit=clamp(.58+(n-ns)*4.2+(dt-.5)*.35,0.,1.);float a=smoothstep(.53,.74,n);if(uHole.w>0.)a*=smoothstep(uHole.w*.75,uHole.w*1.5,distance(vW,uHole.xyz)*(.8+.5*n));
// krawędź tarczy: powłoka chmur leży 11% nad gruntem i z boku sterczała poszarpanymi łukami; strona nocna nie świeci bielą
vec3 N=normalize(vN);float face=abs(dot(N,normalize(cameraPosition-vW))),sunL=smoothstep(-.25,.45,dot(N,vec3(${G.sunDir.toArray().map(x=>x.toFixed(4)).join()})));
a*=smoothstep(.26,.6,face)*(1.-uDk*(1.-smoothstep(1500.,2700.,distance(vW,cameraPosition))));/* z bliska kłęby: cloud-deck.js */gl_FragColor=vec4(uC*mix(vec3(.55,.63,.78),vec3(1.),lit)*(.22+.72*sunL)*(.86+.14*a),a*.62*uF*birth*(.45+.55*sunL));}`}));
    cl.renderOrder=1;mesh.add(cl);b.cl=cl}
  mesh.position.set(...b.c);scene.add(mesh);b.mesh=mesh;b.ctr=V(...b.c);return b}
defs.forEach(mkP);
F.planets=defs;F.orbits=F.orbits||orbits(G,defs);F.cosmos=F.cosmos||cosmos(G,F);F.tH=tH;F.heightAt=heightAt;
F.vales=valleys(G,F,{ground:rock,mark:(name,pos)=>{const m={o:{R:180,consumed:true},el:mk(0,'#ffe08a'),pos,name};targets.push(m);return m}}); // DOLINY: kanion słońca i dolina lodowca
F.miejsca=miejsca(G,F,{ground:rock,mark:(name,pos)=>{const m={o:{R:120,consumed:true},el:mk(0,'#bfe9ff'),pos,name};targets.push(m);return m}}); // MIEJSCA: odkrywalne bryły (motion/miejsca.js)
// dno pod stopami przy brzegu (siatka planety rysuje dno na 85% głębokości): bohater brodzi zamiast stać na tafli
F.floorAt=(b,d)=>{if(b.sanct)return b.floor(d);const h=stand(b,d);if(b.sea===undefined)return h;const r=tH(b,d,true);return r<b.sea?Math.min(h,b.R*(1+b.sea-(b.sea-r)*.85)):h};

/* --- czarne dziury --- */
const diskMat=(inner,outer,bright)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uI:{value:inner/outer},uB:{value:bright}},
  // Dopplerowska asymetria jasności: strona dysku poruszająca się ku kamerze jaśniejsza i chłodniejsza w barwie
  vertexShader:'varying vec2 vP;varying vec3 vTg,vVw;uniform float uI;void main(){vP=position.xy;vec4 w=modelMatrix*vec4(position,1.);vTg=normalize((modelMatrix*vec4(-position.y,position.x,0.,0.)).xyz);vVw=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uT,uI,uB;varying vec2 vP;varying vec3 vTg,vVw;
  void main(){float Ro=${outer.toFixed(1)};float r=length(vP)/Ro;float a=atan(vP.y,vP.x);
   float sw=a+2.2/(r+.05)-uT*(1.6/(r+.1));
   float b=.5+.5*sin(sw*4.)*.6+.5*sin(sw*9.+r*20.)*.25;
   float d=smoothstep(uI,uI+.05,r)*(1.-smoothstep(.62,1.,r));
   vec3 hot=mix(vec3(1.,.97,.85),vec3(1.,.5,.12),smoothstep(uI,.5,r));hot=mix(hot,vec3(.55,.18,.7),smoothstep(.45,1.,r));
   float beta=dot(normalize(vTg),normalize(vVw))*.3/sqrt(r+.25);float dop=pow(max(.05,1.+beta),2.2);
   hot=mix(hot,hot*vec3(.8,.95,1.25),clamp(beta*2.,0.,1.));hot=mix(hot,hot*vec3(1.2,.7,.5),clamp(-beta*2.,0.,1.));
   gl_FragColor=vec4(hot*d*(.45+b)*dop*.62*uB,d*.9);}`});
function mkBH(b){
  const g=new THREE.Group();g.position.set(...b.c);g.rotation.set(b.tilt,0,b.tilt*.6);scene.add(g);b.g=g;b.ctr=V(...b.c);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(b.Rs,48,32),new THREE.MeshBasicMaterial({color:0x000000})));
  const Ro=b.Rs*5.6,disk=new THREE.Mesh(new THREE.RingGeometry(b.Rs*1.55,Ro,128,1),diskMat(b.Rs*1.55,Ro,.8));disk.rotation.x=-Math.PI/2;g.add(disk);b.disk=disk;
  const pr=new THREE.Mesh(new THREE.TorusGeometry(b.Rs*1.08,b.Rs*.018,12,128),new THREE.MeshBasicMaterial({color:0xffe9c0,blending:THREE.AdditiveBlending,transparent:true,opacity:.9}));
  g.add(pr);b.pr=pr;
  const halo=new THREE.Mesh(new THREE.RingGeometry(b.Rs*1.06,b.Rs*1.9,96,1),diskMat(b.Rs*1.06,b.Rs*1.9,.7));scene.add(halo);b.halo=halo;halo.position.copy(b.ctr);
  b.u=V(1,0,0).applyEuler(g.rotation);b.v=V(0,0,1).applyEuler(g.rotation);b.ax=V(0,1,0).applyEuler(g.rotation);radii(b,BHK);b.swarm=debris(THREE,scene,b);return b}
const BHK=2080;
const bhs=[{n:'WRATA',Rs:150,c:[2800,300,4200],tilt:.28},{n:'PASZCZA',Rs:220,c:[-3600,900,5600],tilt:-.34}].map(mkBH);
F.bhs=bhs;

/* --- soczewkowanie grawitacyjne (post) --- */
const lens=new ShaderPass({uniforms:{tDiffuse:{value:null},uC:{value:[new THREE.Vector2(),new THREE.Vector2(),new THREE.Vector2()]},uR:{value:[0,0,0]},uS:{value:[0,0,0]},uAsp:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:LENS_FRAG});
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
// FORGE3: assets/forge/leviathan = ta sama siatka, nowe tekstury; bez pliku oryginał
function loadBeast(){return new Promise(res=>{const done=gt=>{const m=gt.scene;
  m.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;o.material.envMapIntensity=.8;o.material.emissive=new THREE.Color(0xff2a9a);o.material.emissiveIntensity=0}});
  const bb=new THREE.Box3().setFromObject(m),sz=bb.getSize(V()),ct=bb.getCenter(V());
  const pv=new THREE.Group();m.position.sub(ct);pv.add(m);pv.scale.setScalar(1/sz.z);
  const w=new THREE.Group();w.add(pv);res({g:w,len:1,zmin:-.5,zlen:1,anims:gt.animations,skinned:true})};
  gl.load('assets/forge/leviathan/leviathan.glb',done,undefined,()=>gl.load('assets/leviathan.glb',done,undefined,()=>res(placeholder())))})}
const beasts=[];
/* Stellar Light (Q): aura światła, ogłusza i pali wrogów, oswaja nieskrzywdzone bestie */
F.sl=100;F.slOn=false;const SLR=650;
const slLight=new THREE.PointLight(0xffe2a8,0,5500,.8);scene.add(slLight);
const slOrb={visible:false,position:V(),scale:{setScalar(){}},material:{uniforms:{k:{value:0}}}};
const SUN={k:0};F.spirit=sunSpirit(scene,gl);
const SPR={p:V(),init:false,a:0,cd:.4,bolts:[],tg:null};
function spiritTarget(){let best=null,bd=2600;
  for(const be of beasts){if(!beastOK(be)||!(be.angry||be.boss||be.state==='lunge'||be.state==='tele'))continue;const d=be.pos.distanceTo(H.pos)-be.L*.3;if(d<bd){bd=d;best={k:'b',o:be,p:be.pos}}}
  for(const e of ships){if(!available(e))continue;const d=e.m.position.distanceTo(H.pos);if(d<bd){bd=d;best={k:'s',o:e,p:e.m.position}}}return best}
function sunUpdate(dt,on){const S2=SUN;S2.k=lerp(S2.k,on?1:0,clamp(dt*(on?4:3),0,1));const k=S2.k,vis=k>.01;
  F.spirit.root.visible=vis;
  if(!vis){slLight.intensity=0;for(const b of SPR.bolts){scene.remove(b.s);b.s.material.dispose()}SPR.bolts.length=0;SPR.init=false;return}
  texInit();const gs=Math.max(1,S.grow||1);SPR.a+=dt*(1.6+(SPR.tg?1.3:0));
  const a=SPR.a;T2.copy(H.pos).addScaledVector(up,(10+Math.sin(a)*.75)*gs).addScaledVector(right,(11+Math.cos(a*.5))*gs).addScaledVector(fwd,6*gs);
  SPR.tg=on?spiritTarget():null;
  if(SPR.tg){T3.copy(SPR.tg.p).sub(H.pos).normalize();T2.addScaledVector(T3,36*gs)}
  if(!SPR.init){SPR.p.copy(T2);SPR.init=true}else SPR.p.lerp(T2,1-Math.exp(-9*dt));
  const p=SPR.p,fl=1+Math.sin(S.t*13)*.06+Math.sin(S.t*5.3)*.05;
  F.spirit.update(p,up,fwd,right,S.t,k*gs,SPR.tg);
  slLight.position.copy(p);slLight.intensity=lerp(slLight.intensity,SPR_I*.6*gs*k*fl,clamp(dt*6,0,1));
  if(Math.random()<dt*14)for(let i=0;i<1;i++)emit(p.x+rnd(-4,4)*gs,p.y+rnd(-4,4)*gs,p.z+rnd(-4,4)*gs,rnd(-40,40),rnd(-40,40),rnd(-40,40),rnd(.4,.9),(.11+rnd(0,.15))*gs,i?0xfff2c0:0xffb43a,.7);
  // walka: samonaprowadzające kule słońca
  SPR.cd-=dt;
  if(SPR.tg&&SPR.cd<=0){SPR.cd=SPR.tg.k==='b'&&SPR.tg.o.boss?.38:.55;const sp=new THREE.Sprite(sprMat(TX.glow,{color:0xffe08a}));sp.scale.setScalar(3.2*gs);sp.renderOrder=6;sp.position.copy(p);scene.add(sp);
    T3.copy(SPR.tg.p).sub(p).normalize();SPR.bolts.push({s:sp,v:T3.clone().multiplyScalar(900).add(V(rnd(-250,250),rnd(-250,250),rnd(-250,250))),tg:SPR.tg,t:0});burst(p,5,39,.2,.4,0xffe08a)}
  for(let i=SPR.bolts.length-1;i>=0;i--){const b=SPR.bolts[i];b.t+=dt;const tp=b.tg.p,live=b.tg.k==='b'?beastOK(b.tg.o):b.tg.o.m.visible;
    if(live){T3.copy(tp).sub(b.s.position);const d=T3.length();T3.multiplyScalar(1/Math.max(d,1));b.v.lerp(T3.multiplyScalar(1900),clamp(dt*6,0,1));
      const rad=b.tg.k==='b'?b.tg.o.L*.3+20:b.tg.o.m.scale.x*1.1+20;
      if(d<rad){F.damage.apply(b.tg.o,{amount:b.tg.k==='b'&&b.tg.o.boss?1.1:F.damage.POWER.spirit,type:'spirit',point:b.s.position});/* wybuch rysowany na kadłubie albo ciele, nie na kuli trafień */if(b.tg.k==='s'?b.tg.o.m.visible:!b.tg.o.encounter)F.combat?.surface(b.tg.k==='s'?'ship':'beast',b.tg.o,V().copy(b.s.position),T3.copy(tp).sub(b.s.position),b.s.position);burst(b.s.position,16,220,.5,6,0xffd070);b.v.setScalar(0);b.t=99}}
    b.s.position.addScaledVector(b.v,dt);emit(b.s.position.x,b.s.position.y,b.s.position.z,rnd(-30,30),rnd(-30,30),rnd(-30,30),.25,.65*gs,0xffc450,.8);
    if(b.t>2.6){scene.remove(b.s);b.s.material.dispose();SPR.bolts.splice(i,1)}}}
F.SPR=SPR;const SPR_I=14;
const lanternLight=new THREE.PointLight(0xc89aff,0,1800,1.2);scene.add(lanternLight);
// PERF: wygaszone światło-zaślepka dla spotkania z Lewiatanem (motion/abyss.js zamienia je na swoje światło i oddaje po walce):
// stała liczba świateł = brak rekompilacji oświetlanych materiałów przy wejściu i wyjściu Lewiatana
if(new URLSearchParams(location.search).get('perf')!=='0'){G.abyssSlot=new THREE.PointLight(0xb27aff,0,2500,1.3);scene.add(G.abyssSlot)}
function makeBeast(bh,L,hp,tpl=beastTpl){const g=tpl.skinned?skClone(tpl.g):tpl.g.clone(true);g.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.material=o.material.clone();if(!tpl.skinned)bendify(o.material,0,0,bendU)}});
    let mx=null,acts={};if(tpl.skinned&&tpl.anims.length){mx=new THREE.AnimationMixer(g);for(const c of tpl.anims){const a=mx.clipAction(c);a.setLoop(THREE.LoopRepeat);acts[c.name]=a}acts.Idle&&acts.Idle.play()}
    g.scale.setScalar(L);g.visible=false;scene.add(g);
    const eyeMats=[];g.traverse(o=>{if((o.isMesh||o.isSkinnedMesh)&&o.material.emissive)eyeMats.push(o.material)});
    const be={bh,g,L,hp,max:hp,state:'hidden',t:0,a:rnd(0,6),pos:V(),vel:V(),tgt:V(),fwdv:V(0,0,1),rad:1.1,sc:0,dead:0,mats:eyeMats,rest:rnd(3,5),mx,acts,cur:'Idle'};beasts.push(be);return be}
async function mkBeasts(){const wij=wczytajWija(gl),tpl=await loadBeast();beastTpl=tpl;
  // atrybuty skóry i kula otaczająca liczone raz, w tle, a nie w klatce przyzwania (kopie dziedziczą geometrię i kulę)
  if(tpl.skinned)tpl.g.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingSphere();prepareSkin(THREE,o)}});
  // dzikie bestie to osobny gatunek (motion/wij.js); bez pliku dawny model
  const dzika=await wij;for(const [i,b] of bhs.entries()){const be=makeBeast({...b,ctr:b.ctr.clone().addScaledVector(b.u,4100)},i?560:400,8,dzika||tpl);if(dzika)osobnikWija(be,i)}}
mkBeasts();
F.beasts=beasts;
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion();
{const q=new URLSearchParams(location.search);if(q.get('dev')==='1'){let v=null;F.hitsOn=q.get('hits')==='1';F.hitView=()=>{if(F.hitsOn||v)(v??=hitView(G,F)).update(F.hitsOn)}}} // podgląd kontaktów: ?dev=1&hits=1 albo F.hitsOn=true
const LUNGE=F.lunge=beastHits(THREE,H); // Władca Otchłani: 26 zamiast 38 i zapowiedź 1,6 s, bo dotąd stałe ciało pchało gracza i szarża prawie nie trafiała; dawne bestie: głowa na torze szarży, kapsuły z kości, zamiatane trafienia
function beastUpdate(be,dt){if(be.encounter)return;const b=be.bh,hd=H.pos.distanceTo(b.ctr);const Rs=b.Rs;be.t+=dt;
  if(be.boss&&be.state!=='dead'&&hd>Rs*3.2&&be.state!=='emerge')b.ctr.addScaledVector(T0.copy(H.pos).sub(b.ctr).normalize(),Math.min(hd-Rs*3.2,230*dt));
  if(be.mx)leviathan(be,dt);
  if(be.g.visible&&be.state!=='hidden'&&be.state!=='dead'&&be.fwdv){for(let k=0;k<3;k++){const u=rnd(-.5,.5);const col=be.state==='tamed'?0xe8d0ff:(be.angry?0xff3aa0:(Math.random()<.5?0x9a4aff:0x5a1a9a));emit(be.pos.x+be.fwdv.x*be.L*u+rnd(-1,1)*be.L*.06,be.pos.y+be.fwdv.y*be.L*u+rnd(-1,1)*be.L*.06,be.pos.z+be.fwdv.z*be.L*u+rnd(-1,1)*be.L*.06,rnd(-12,12),rnd(8,30),rnd(-12,12),rnd(.9,1.8),rnd(3,7)*(be.sc||1),col,.5)}}
  const inAura=F.slOn&&be.pos.distanceTo(H.pos)<SLR+be.L*.3&&be.state!=='hidden'&&be.state!=='dead'&&be.sc>.4;
  if(be.state==='tamed'){tamedUpdate(be,dt);return}
  if(inAura){
    if(!be.angry){be.trust=Math.min(1,(be.trust||0)+dt/6);be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.5+be.trust,dt*3));
      if(be.state==='tele'||be.state==='lunge'){be.state='circle';be.t=0}
      if(be.trust>=1){be.state='tamed';be.t=0;SFX.win();flash(.3,'#e8d0ff');burst(be.pos,80,260,1.2,10,0xe8d0ff);return}}
    else if(!be.boss){be.stun=Math.max(be.stun||0,.6);F.damage.apply(be,{dps:.9,dt,hp:true,type:'light'});if(Math.random()<.7)burst(T0.copy(be.pos).add(T1.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(be.L*.3)),1,40,.7,7,0xff8a2a);
      if(be.hp<=0)return}}
  else if(!be.angry&&be.trust>0)be.trust=Math.max(0,be.trust-dt*.12);
  if((be.stun||0)>0){be.stun-=dt;be.mats.forEach(m=>m.emissiveIntensity=.8+Math.sin(S.t*40)*.5);be.g.position.copy(be.pos);if(be.mx&&be.spine)beastBody(be,dt);else if(be.off)be.g.position.add(be.off);return}
  if(be.state==='dead'){be.dead-=dt;if(be.dead<=0){be.hp=be.max;be.state='hidden';be.sc=0;be.g.visible=false}return}
  if(be.state==='hidden'){if(hd<Rs*8&&!S.over){be.state='emerge';be.t=0;be.rad=1.1;SFX.roar();be.g.visible=true}return}
  const circleR=Rs*3.4;
  const orbit=(r,adv)=>{be.a+=adv*dt;const A=be.a;return be.pos.copy(b.ctr).addScaledVector(b.u,Math.cos(A)*r).addScaledVector(b.v,Math.sin(A)*r).addScaledVector(b.ax,Math.sin(A*2+be.t*.3)*Rs*.35)};
  const prev=T0.copy(be.pos);
  if(be.state==='emerge'){const k=sm(0,3,be.t);be.rad=lerp(1.1,3.4,k);be.sc=k;orbit(Rs*be.rad,.5);if(be.t>3){be.state='circle';be.t=0}}
  else if(be.state==='circle'){be.sc=1;const blind=be.t>be.rest&&eclipsed(be.pos,H.pos,b.ctr,Rs*1.35);orbit(circleR,.55*(Rs<200?1:.8)*(blind?1.7:1)); // czarna dziura na torze szarży: bestia szybciej okrąża ją na czyste miejsce
    if(hd>Rs*11&&!be.boss){be.state='sink';be.t=0}
    else if(be.t>be.rest&&!blind&&hd<Rs*(be.boss?14:8.5)&&hd>Rs*1.2){be.state='tele';be.t=0;be.tgt.copy(H.pos);SFX.roar();}}
  else if(be.state==='sink'){be.sc=1-sm(0,2.5,be.t);orbit(lerp(circleR,Rs*1.1,sm(0,2.5,be.t)),.5);if(be.t>2.5){be.state='hidden';be.g.visible=false}}
  else if(be.state==='tele'){be.tgt.lerp(H.pos,dt*3);T1.copy(be.tgt).sub(be.pos);T1.normalize();be.fwdv.lerp(T1,clamp(dt*4,0,1));
    be.pos.addScaledVector(T1,-30*dt);S.shake=Math.max(S.shake,.12);const pulse=.5+.5*Math.sin(be.t*20);be.mats.forEach(m=>m.emissiveIntensity=.4+pulse*1.1);
    if(be.t>(be.boss?1.6:1.25)){be.state='lunge';be.t=0;be.vel.copy(T1).multiplyScalar(be.boss?1050:620);SFX.dive&&SFX.dive()}}
  else if(be.state==='lunge'){be.pos.addScaledVector(be.vel,dt);be.fwdv.copy(be.vel).normalize();
    const head=T1.copy(be.fwdv).multiplyScalar(be.L*.32).add(be.pos);
    if(!be.mx&&(head.distanceTo(H.pos)<be.L*.16+10||be.pos.distanceTo(H.pos)<be.L*.22)){hurt(be.boss?26:22,be.pos,LUNGE.info(be,head.clone()));H.gv.addScaledVector(be.fwdv,be.boss?320:160);burst(H.pos,40,200,.8,7,0xff3aa0);be.state='recover';be.t=0}
    else if(be.t>1.5||be.pos.distanceTo(b.ctr)<Rs*1.3){be.state='recover';be.t=0}}
  else if(be.state==='recover'){be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,0,dt*2));
    T1.copy(b.ctr).addScaledVector(b.u,Math.cos(be.a)*circleR).addScaledVector(b.v,Math.sin(be.a)*circleR);be.pos.lerp(T1,clamp(dt*1.4,0,1));be.fwdv.lerp(T2.copy(T1).sub(be.pos).normalize(),clamp(dt*3,0,1));if(be.t>2.4){be.state='circle';be.t=0;be.rest=be.boss?rnd(1.1,2):rnd(2.5,4.5)*(be.hp<be.max*.35?1.5:1)}}
  if(be.state==='emerge'||be.state==='circle'||be.state==='sink'){const v=T2.copy(be.pos).sub(prev);if(v.lengthSq()>1e-6){v.normalize();be.fwdv.lerp(v,clamp(dt*5,0,1))}be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.12,dt*3))}
  // orientacja + skala
  be.g.position.copy(be.pos);tmpM.lookAt(V(),T2.copy(be.fwdv).multiplyScalar(-1),V(0,1,0));be.g.quaternion.setFromRotationMatrix(tmpM);
  const breath=1+Math.sin(S.t*2.2+be.a)*.025+(be.state==='tele'?Math.sin(be.t*24)*.05:0);
  be.g.scale.setScalar(be.L*Math.max(.001,be.sc)*breath);be.g.visible=be.sc>.01;
  /* falowanie ciała: fala biegnąca wzdłuż kręgosłupa (nakładka na klip), amplituda rośnie z prędkością */
  if(be.mx&&be.g.visible){beastBody(be,dt);const hit=be.state==='lunge'&&LUNGE.test(be);
    if(hit){hurt(be.boss?26:22,be.pos,LUNGE.info(be,hit));H.gv.addScaledVector(be.fwdv,be.boss?320:160);burst(H.pos,40,200,.8,7,0xff3aa0);be.state='recover';be.t=0}}
  /* solidne ciało: kapsuły z kości (bez szkieletu: jedna wzdłuż bestii), bohater nie przenika */
  if(be.caps){if(be.g.visible&&be.sc>.4&&!S.over){const n=LUNGE.solid(be);if(n){const vi=H.gv.dot(n);if(vi<0)H.gv.addScaledVector(n,-vi);H.spd*=.85;S.shake=Math.max(S.shake,.15)}}}
  else if(be.g.visible&&be.sc>.4&&be.state!=='dead'&&!S.over&&be.fwdv){const a=T0.copy(be.pos).addScaledVector(be.fwdv,-be.L*.5*be.sc),bb=T1.copy(be.pos).addScaledVector(be.fwdv,be.L*.4*be.sc),ab=T2.copy(bb).sub(a),t=clamp(T3.copy(H.pos).sub(a).dot(ab)/Math.max(1e-6,ab.lengthSq()),0,1);
    const c=a.addScaledVector(ab,t),n=T3.copy(H.pos).sub(c),d=n.length(),r=be.L*.11*be.sc+8;
    if(d<r&&d>1e-4){n.multiplyScalar(1/d);H.pos.addScaledVector(n,r-d);const vi=H.gv.dot(n);if(vi<0)H.gv.addScaledVector(n,-vi);H.spd*=.85;S.shake=Math.max(S.shake,.15)}}}
const T0=V(),AX_Z=V(0,0,1);
// poza kręgosłupa: fala, ugięcie w miejscu ciosu (motion/boss-body.js), kapsuły kontaktu z tych samych kości; także w wytrąceniu, żeby ciało nie zastygało jak posąg
function beastBody(be,dt){if(!be.spine){be.spine=[];be.g.traverse(o=>{if(o.isBone){const m=/^Spine(\d+)$/.exec(o.name);if(m)be.spine[+m[1]]=o}})}
    const mv=Math.min(1,be.pos.distanceTo(be.pp||be.pos)/Math.max(1e-3,dt)/(be.L*.35));be.pp=(be.pp||V()).copy(be.pos);be.mvK=lerp(be.mvK||0,be.state==='lunge'?1.3:mv,clamp(dt*3,0,1));
    const A=(.05+.07*be.mvK)*LUNGE.lead(be,dt),w=(be.state==='lunge'?9:4)+be.mvK*2;be.ph=(be.ph||0)+dt*w;
    for(let i=0;i<be.spine.length;i++){const b2=be.spine[i];if(!b2)continue;tmpQ.setFromAxisAngle(AX_Z,A*Math.sin(be.ph-i*.5)*(.6+.4*(i/25)));b2.quaternion.multiply(tmpQ)}
    ugiecie(be.spine,F.combat?.flinch(be),1-.85*(be.lead||0));LUNGE.pose(be)}
function tamedUpdate(be,dt){be.sc=lerp(be.sc,.62,dt*1.5);const L=be.L*.62;
  T1.set(0,0,0).addScaledVector(fwd,-L*.55).addScaledVector(right,L*.62).addScaledVector(up,L*.3).add(H.pos);
  if(F.landed)T1.addScaledVector(up,L*.4);
  be.pos.lerp(T1,clamp(dt*1.3,0,1));be.fwdv.lerp(T2.copy(fwd).addScaledVector(right,-.15).normalize(),clamp(dt*2,0,1));
  tmpM.lookAt(V(),T2.copy(be.fwdv).multiplyScalar(-1),V(0,1,0));be.g.quaternion.setFromRotationMatrix(tmpM);be.g.position.copy(be.pos);
  be.g.scale.setScalar(be.L*be.sc*(1+Math.sin(S.t*2.4)*.03));be.g.visible=true;
  be.mats.forEach(m=>m.emissiveIntensity=lerp(m.emissiveIntensity,.55+Math.sin(S.t*2)*.15,dt*3));
  S.hp=Math.min(100,S.hp+2.2*dt);be.lamp=true;
  lanternLight.position.copy(be.pos).addScaledVector(be.fwdv,be.L*.3);lanternLight.intensity=lerp(lanternLight.intensity,3.2,dt*2)}
function beastDie(be){if(be.boss){F.memory.record('boss_defeated',{id:be.fin?'serce_pustki':'pierwotny'});be.state='dead';be.stun=0;F.deaths.beast(be);const i=beasts.indexOf(be);if(i>=0)beasts.splice(i,1);F.boss=null;$('boss').style.display='none';F.res+=700;if(be.fin)setTimeout(victory,1800);burst(be.pos,300,900,2,30,0xff3aa0);burst(be.pos,200,700,1.8,22,0xffd070);burst(be.pos,120,500,1.5,16,0xffffff);flash(.7,'#ffd0f0');S.shake=1.4;SFX.win&&SFX.win();return}F.res+=60;be.state='dead';be.dead=50;be.stun=0;F.deaths.beast(be);burst(be.pos,160,420,1.6,16,0xff3aa0);burst(be.pos,100,300,1.4,12,0x9a4aff);flash(.4,'#ff6ad0');S.shake=.8;SFX.win();msg('Bestia pokonana','Wróci, gdy wszystko ucichnie')}

/* --- fizyka --- */
function respawn(){const fell=F.saga&&S.mode==='free'?H.pos.clone():null;F.echoes?.stop();F.stellar?.reset();F.boss?.encounter?.cancel();F.depart=null;F.settle=F.lift=F.windup=F.megaT=0;F.megaFly=false;F.landed=null;H.pos.set(0,150,300);H.gv.set(0,0,0);H.q.setFromAxisAngle(V(0,1,0),Math.PI);H.spd=110;S.hover=false;ring.visible=true;heroRoot.scale.setScalar(G.hscale);S.slow=1;F.hover?.reset();F.aureola?.reset();if(fell)F.saga.respawn(fell)}
F.respawn=respawn;respawn();
function land(b,dir){const vel=T1.copy(fwd).multiplyScalar(H.spd).add(H.gv),vin=-vel.dot(dir);F.landVel=(F.landV_??=V()).copy(vel).addScaledVector(dir,vin); // pęd styczny dla motion/footwork.js
  F.windup=0;F.impact=Math.max(0,vin);F.gy=undefined;F.depart=null;F.lift=0;F.megaT=0;F.megaFly=false;F.landed=b;F.lq=(F.lq||new THREE.Quaternion()).copy(H.q);F.lb=0;F.lp=(F.lp||V()).copy(H.pos);H.spd=0;H.gv.set(0,0,0);S.hover=false;ring.visible=false;
  F.hd=(F.hd||V()).copy(fwd).addScaledVector(dir,-fwd.dot(dir));if(F.hd.lengthSq()<.01)F.hd.set(0,1,0).cross(dir);if(F.hd.lengthSq()<.01)F.hd.set(1,0,0);F.hd.normalize();
  F.ja=0;F.jv=0;F.spHeld=!!keys.Space;F.jcOn=false;
  if(vin>330&&!F.aerial?.slamming){hurt(22,null,{kind:'gravity',blockable:false});burst(H.pos,50,200,.9,7,0xffd070);flash(.2,'#ffd070');S.shake=.8}
  F.settle=.42;S.shake=Math.max(S.shake,Math.min(.46,Math.max(0,vin)*.002));
  msg(vin>190?'Twarde lądowanie':'Lądowanie',b.n);burst(H.pos,Math.round(6+clamp(vin/6,0,45)),Math.max(12,vin*.44),.45,2,b.atm)}
function takeoff(){const b=F.landed;if(!b)return;const n=V().copy(H.pos).sub(b.ctr).normalize();
  excavate(b,n,.18,G,F.swim);F.depart=b;F.landed=null;F.jcOn=false;F.swim=0;F.swimRx=F.swimDy=F.myaw=0;ring.visible=true;S.hover=false;
  T2.copy(F.hd).multiplyScalar(.55).addScaledVector(n,.85).normalize();H.gv.copy(n).multiplyScalar(Math.sqrt(2*b.g*190));H.spd=80;F.lift=.38;
  {const Z=T2.clone(),X=V().crossVectors(n,Z).normalize(),Y=V().crossVectors(Z,X);tmpM.makeBasis(X,Y,Z);H.q.setFromRotationMatrix(tmpM)}
  fwd.set(0,0,1).applyQuaternion(H.q);up.set(0,1,0).applyQuaternion(H.q);right.set(1,0,0).applyQuaternion(H.q);burst(H.pos,15,88,.38,1.6,0xffe0a0)}
addEventListener('keydown',e=>{if(S.mode!=='free')return;if(e.code==='KeyE'&&!e.repeat&&!F.talk&&!window.__PAUSE&&!S.over){if(F.dock)undock();else if(F.landed){if(!F.windup&&!F.jcOn){if(F.ja<.2)F.windup=.28;else F.eBuf=.4 /* na nierównym gruncie bohater bywa chwilę w powietrzu: start czeka na dotknięcie ziemi, klawisz nie ginie */}}else tryDock()}});
const dz=v=>{const a=Math.abs(v);return a<.03?0:Math.sign(v)*Math.pow((a-.03)/.97,1.15)};
/* ================= RUCH NA PLANECIE / WODA / SKOK ================= */
const _n=V(),_rt=V(),_mv=V(),_d=V(),_mz=V(),_ad=V(),_cd=V(),_ap=V(),_p1=V(),_p2=V();
F.swim=0;F.cp=0;F.jc=0;F.jcOn=false;F.spHeld=false;F.swimRx=0;F.swimDy=0;F.myaw=0;F.megaT=0;

let launchFX;
function megaJump(p){const b=F.landed;if(!b)return;const n=_n.copy(H.pos).sub(b.ctr).normalize();
  launchFX?.dispose();launchFX=eruption(scene,b,n,H.pos,p,F.swim);
  excavate(b,n,p,G,F.swim);SFX.boom?.(.56+1.1*p);F.depart=b;F.landed=null;F.swim=0;F.swimRx=F.swimDy=F.myaw=0;F.windup=0;ring.visible=true;S.hover=false;
  H.gv.copy(n).multiplyScalar(410+460*p);H.spd=30+90*p;F.megaT=1.2+1.4*p;F.risePower=p;F.riseAge=0;F.lift=.38;F.megaFly=true;
  {const Z=V().copy(n).multiplyScalar(.92).addScaledVector(F.hd,.4).normalize(),X=V().crossVectors(n,Z).normalize(),Y=V().crossVectors(Z,X);tmpM.makeBasis(X,Y,Z);H.q.setFromRotationMatrix(tmpM)}
  fwd.set(0,0,1).applyQuaternion(H.q);up.set(0,1,0).applyQuaternion(H.q);right.set(1,0,0).applyQuaternion(H.q);
  const rt=V().crossVectors(F.hd,n).normalize();
  for(let i=0;i<54;i++){const a=i/54*6.283,ca=Math.cos(a),sa=Math.sin(a);const dx=F.hd.x*ca+rt.x*sa,dy=F.hd.y*ca+rt.y*sa,dz=F.hd.z*ca+rt.z*sa;
    emit(H.pos.x+dx*6,H.pos.y+dy*6,H.pos.z+dz*6,dx*(150+p*190),dy*(150+p*190),dz*(150+p*190),.8,4.2,i%2?0xffe08a:0xffffff,1.1)}
  {const gsz=Math.max(1,S.grow||1);for(let i=0;i<40;i++){const a=rnd(0,6.283),ca=Math.cos(a),sa=Math.sin(a),up2=rnd(.4,1.6);T1.set(F.hd.x*ca+rt.x*sa,F.hd.y*ca+rt.y*sa,F.hd.z*ca+rt.z*sa);emit(H.pos.x+T1.x*10*gsz,H.pos.y+T1.y*10*gsz,H.pos.z+T1.z*10*gsz,T1.x*(90+p*150)+n.x*up2*(120+p*160),T1.y*(90+p*150)+n.y*up2*(120+p*160),T1.z*(90+p*150)+n.z*up2*(120+p*160),rnd(.8,1.6),rnd(2,5)*gsz,i%3?0x4a3a2a:0x8a7a62,.2)}}F.smash(H.pos,(40+60*p)*Math.max(1,S.grow||1),80);burst(H.pos,40,220,.8,6,0xffb060);flash(.1+.08*p,'#ffd9a0');S.shake=Math.max(S.shake,.32+.44*p);
  }
function releaseJump(){if(F.jc<.2){F.jv=F.swim?44:58}else megaJump(clamp((F.jc-.2)/1.3,0,1));F.jc=0}
const steer=steering();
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
  const charging=F.jcOn&&F.jc>=.2&&!F.swim;
  let sp=(swm?(run?46:28):(run?50:keys.ControlLeft?8.5:32)*(S.aim?.65:F.aureola?.holds?.6:1))*(charging?.25:1)*(S.spdMul||1)*Math.pow(S.grow||1,.6);
  const mv=_mv.set(0,0,0).addScaledVector(F.hd,f).addScaledVector(rt,s);const moving=!charging&&mv.lengthSq()>.01;
  sp=steer(F,G,b,n,mv,sp,dt,swm,charging,moving);
  const wading=F.life.zone?.stream(H.pos);
  if(moving){mv.normalize();H.pos.addScaledVector(mv,sp*dt*(wading?.62:1))}else if(F.glide&&!charging&&!swm)H.pos.addScaledVector(F.glide,dt*(wading?.62:1)); // KINETIC: dobieg po puszczeniu klawiszy
  if(F.lb<1)F.lp.add(H.pos).sub(start); // punkt przyziemienia jedzie z bohaterem, inaczej wygładzenie lądowania cofałoby krok
  if(wading&&!charging)H.pos.addScaledVector(wading,dt);
  // kolizje z obiektami 3D (nieprzenikalne)
  const col=b.col;if(!charging&&col&&col.length&&!swm){const px=H.pos.x,py=H.pos.y,pz=H.pos.z;
    for(let i=0;i<col.length;i+=5){const dx=px-col[i],dy=py-col[i+1],dz=pz-col[i+2],rr=col[i+3]+1.7*(S.grow||1),hh2=col[i+4];const R2=(rr+hh2)*(rr+hh2);if(dx*dx+dy*dy+dz*dz>R2)continue;
      const dn=dx*n.x+dy*n.y+dz*n.z;if(dn>hh2*.85||dn<-6)continue;
      const tx=dx-n.x*dn,ty=dy-n.y*dn,tz=dz-n.z*dn,l=Math.hypot(tx,ty,tz);
      if(l<rr){const k=(rr-l)/Math.max(l,1e-4);H.pos.x+=tx*k;H.pos.y+=ty*k;H.pos.z+=tz*k}}}
  if(F.sanct?.walk(start))return; // SANKTUARIUM: ściany, stopnie, zejście z krawędzi (motion/sanctuary.js)
  if(b.dolina&&!charging)F.vales.walk(start); // DOLINY: ściany, półki, iglice
  // skok / mega skok (przytrzymaj SPACJĘ)
  const spc=!!keys.Space;
  if(spc&&!F.spHeld){if(F.ja<.05){F.spHeld=true;F.spBuf=0;F.jcOn=true;F.jc=0}else if((F.spBuf=(F.spBuf||0)+dt)>.15)F.spHeld=true} // skok wciśnięty do 0,15 s przed dotknięciem ziemi się liczy
  if(!spc){F.spHeld=false;F.spBuf=0}
  if(F.jcOn&&keys.KeyC){F.jcOn=false;F.jc=0;F.spHeld=spc}
  if(F.jcOn){if(spc)F.jc=Math.min(F.jc+dt,1.6);else{F.jcOn=false;const jc=F.jc;releaseJump();if(jc>=.2)return}}
  F.jv-=b.g*dt;F.ja+=F.jv*dt;if(F.ja<0){F.ja=0;F.jv=0}
  const d=_d.copy(H.pos).sub(b.ctr).normalize();
  let hh=stand(b,d);const h0=hh,wallK=b.dolina&&F.vales.corridor()?h0+2.2:Infinity; /* przy ścianie kanionu próbka 3,4 j. obok leży na półce wysoko nad głową */{const fr=_p2.copy(F.hd).cross(d).normalize(),rr=3.4/b.R;for(let q=b.sanct?4:0;q<4;q++){const sx=q<2?(q?1:-1):0,sy=q>=2?(q===3?1:-1):0;T1.copy(d).addScaledVector(F.hd,sy*rr).addScaledVector(fr,sx*rr).normalize();const h2=stand(b,T1);if(h2>hh&&h2<wallK)hh=h2}}
  if(F.gb===b&&F.gy!==undefined&&F.miejsca.blocked(b,d,12)){const e=hh-F.gy;if(e<-6||e>4&&F.ja>0){F.ja=Math.max(0,F.ja-e);F.gy=hh}} // krawędź bryły miejsca: spadek i lądowanie na wierzchu zamiast przeskoku
  if(F.gy===undefined||F.gb!==b||F.ja>.5)F.gy=hh;else F.gy=hh>F.gy?Math.max(h0,lerp(F.gy,hh,1-Math.exp(-dt*24))):lerp(F.gy,hh,clamp(dt*14,0,1)); /* krawędź terenu obok: wejście w kilku klatkach zamiast podskoku, nigdy pod grunt */F.gb=b;hh=F.gy;
  H.pos.copy(b.ctr).addScaledVector(d,hh+1.1+F.ja);
  F.hd.addScaledVector(d,-F.hd.dot(d)).normalize();const X=_p1.copy(d).cross(F.hd);
  tmpM.makeBasis(X,d,F.hd);H.q.setFromRotationMatrix(tmpM);
  if(F.lb<1){F.lb=Math.min(1,F.lb+dt/.42);const e=F.lb*F.lb*(3-2*F.lb);tmpQ.copy(H.q);H.q.copy(F.lq).slerp(tmpQ,e); /* było slerp(H.q) po copy: poza z lotu zamrożona .42 s i skok na końcu */{const gp=H.pos.clone();H.pos.lerpVectors(F.lp,gp,Math.min(1,e*1.6))}}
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
  const back=false;
  measured(F,start.sub(H.pos).negate(),d,dt,sp,moving,swm);
  H.bank=0;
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
  F.duel?.cancel();F.style?.cancel();F.archer?.cancel();W.lz=null;
  W.wpn=next;S.lmbDown=false;
  W.pending=false;W.castT=0;W.ch=false;W.hold=0;W.bhK=0;W.cK=0;W.lzK=0;W._bd=0;W._bf=0;W.bowT=0;
  S.bow=0;S.bowPull=0;
  if(bowG){bowG.g.visible=false;if(bowG.userData)bowG.userData.rel=0}
  if(bhP)bhP.g.visible=false;
  if(next===0)F.stance?.summon();
}
addEventListener('wheel',e=>{if(S.mode!=='free'||!S.running||paused||e.ctrlKey||S.over)return;const n=performance.now();if(n-(W._wh||0)<130)return;W._wh=n;if(F.aim.wheel(e.deltaY))return;chooseMeridianWeapon((W.wpn+(e.deltaY>0?1:3))%4);SFX.swap&&SFX.swap()},{passive:true});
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
const guard=lowGuard(G,F);F.restoreGuard=guard.restore;F.finishGuard=dt=>{if(!F.stance)guard.update(dt,blade)};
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
  g.add(core,fuller,glow,guard,grip,wraps,pommel,gem,gs);Object.assign(bladeParts,{core,glow,guard,grip,gs,fuller,gem,pommel,wraps});bladeParts.show=reveal(bladeParts);
  const ws=new THREE.Vector3();hand.getWorldScale(ws);blade=g;blade.userData.ws=ws.x;hand.add(blade);blade.scale.setScalar(.0001);blade.visible=false;
  blade.userData.L=L;blade.userData.sc=.5;blade.rotation.z=-Math.PI/2;blade.position.set(0,0,0);solMount()}
// SOL INVICTUS: model i klipy ładują się od startu; stary miecz zostaje, dopóki (albo jeśli) nie ma kompletu
const solPack=LEGACY?null:{sol:solInvictus(G,F),stance:swordStance(G,F),ok:false};
if(solPack)F.solReady=Promise.all([solPack.sol.load,solPack.stance.load]).then(([ok])=>{solPack.ok=ok;solMount();return ok}).catch(e=>console.error('SOL INVICTUS: zostaje stary miecz',e));
function solMount(){if(!blade||blade.visible||F.stance||!solPack?.ok)return; // podmiana tylko przy schowanym mieczu
  solPack.stance.install();solPack.sol.mount(hand,blade,bladeParts);F.sol=solPack.sol;F.stance=solPack.stance}
function layoutBlade(){}
function bladeUpdate(dt){findHand();if(!blade)return;if(!F.stance)solMount();
  // miecz widoczny tylko w trakcie cięcia/ładowania; odsłania się od rękojeści i znika od czubka (~0,17 s)
  const disabled=S.over||F.jcOn||F.windup>0||F.swim||S.aim||W.castT>0||W.lz||W.wpn===3;
  if(W.swing>0&&!disabled){W.guardWeapon=W.wpn;W.guard=0;W.guardPending=true}
  else if(disabled||W.guardWeapon!==W.wpn){W.guardPending=false;W.guard=0}
  else if(W.guardPending){W.guardPending=false;W.guard=2.65}
  else W.guard=Math.max(0,(W.guard||0)-dt);
  const active=(W.swing>0||W.cK>0||W.guard>.18)&&!S.over;
  // SOL INVICTUS: przyzwanie czeka na zaciśnięcie dłoni, odwołanie gaśnie wolniej od czubka (motion/sword-stance.js)
  const sm=F.stance?.st.sum??-1;
  W.blade=clamp(W.blade+dt*(active?sm>=0&&W.swing<=0?sm>.14?3.4:0:12:F.stance?-4:-6),0,1);
  if(S.over||W.wpn===3)W.blade=0;else if(S.aim&&W.swing<=0)W.blade=F.stance&&blade.userData.fixed?Math.max(0,W.blade-dt*10):0;
  if(active&&!W.guard&&!F.stance){if(S.clip)blade.rotation.set(Math.PI/2,0,0);else blade.rotation.set(0,0,-Math.PI/2)}
  blade.visible=W.blade>0;if(!blade.visible)return;
  blade.scale.setScalar((blade.userData.sc||1)/Math.max(blade.userData.ws||1,.0001));
  bladeParts.show(W.blade,S.t,W.cK||0);
}
// pomocnicze
function muzzle(o){if(hand){hand.getWorldPosition(o);if(o.distanceToSquared(H.pos)>2500)o.copy(H.pos)}else o.copy(H.pos).addScaledVector(fwd,8)}
// GODLIKE/COMBAT: jeden punkt celowania dla wszystkich broni (motion/aim.js)
F.sightline=()=>F.aim.solve();
function aimDir(o,from,range=1400){return F.aim.dir(o,from,range)}
const beastOK=be=>be.state!=='hidden'&&be.state!=='dead'&&be.state!=='tamed'&&be.sc>.5;
// COMBAT2: obrażenia liczy hitBeastRaw (bez zmian), F.combat dostaje wynik i pokazuje reakcję
// GODLIKE/COMBAT: hitBeast/hitShip przyjmują obrażenia w HP celu (moce specjalne) i idą przez F.damage; zwykłe bronie wołają F.damage.apply w punktach
function hitBeast(be,dmg,p){return F.damage.apply(be,{amount:dmg,hp:true,point:p,type:W.lz?'beam':W.swing>0||waves.length?'blade':'arrow'})}
function beastRaw(be,dmg,p,crit,f,via){F.combat?.preBeast(be);hitBeastRaw(be,dmg,p);F.combat?.beastHit(be,dmg,p,via,f,crit)}
function hitBeastRaw(be,dmg,p){if(be.encounter)return be.encounter.hit(dmg,p);be.hp-=dmg;be.angry=true;be.trust=0;((W.swing>0||S.t-(W.lastHit||-9)<.4)?SFX.swordHit():SFX.hit());burst(p,22,200,.6,6,0xff3aa0);if(W.swing>0||S.t-(W.lastHit||-9)<.4){burst(p,18,320,.35,3,0xffffff);burst(p,10,260,.5,5,0xffd070)}S.shake=Math.max(S.shake,.2);
  if(be.state==='circle'&&Math.random()<.3){be.state='tele';be.t=0;be.tgt.copy(H.pos)}if(be.hp<=0)beastDie(be)}
const sunFire=bladeCharge();
// NOVA: ślad cięcia, ładowanie, kontakt materiałowy, rozpad miecza (motion/nova-blade.js); próbkowanie po finalnej pozie dłoni
const nova=novaBlade(G,F);F.nova=nova;F.vfx=nova.vfx;
F.sampleBlade=dt=>{sunFire(blade,W.cK,S.t);nova.sample(dt,blade);F.contact?.step(dt,blade)};
const swings=[],waves=[];window.__WV=waves;
// trafienia zwykłego ciosu: klinga, krawędź i fala ciosu w motion/blade-contact.js (F.contact); fala naładowana niżej (wavesUpdate)
// płaszczki w zasięgu ostrza albo fali (dawniej żadne cięcie ich nie dotykało)
function hitSky(p,r,dmg,dir,opt,hp=false){const z=F.life.zone;let n=0;if(z?.root.visible)for(const o of z.sky.actors)if(o.hostile&&o.hp>0&&o.world.distanceTo(p)<r+7&&F.damage.apply(o,{amount:dmg,hp,type:opt.type,id:opt.id,dir}))n++;return n}
const SLASH={n:'Sun_Dawn',from:0,dur:.62,ts:1,hits:[.31],k:1,tl:-.78};
function slash(){F.duel.down();F.duel.up()}
function slashHit(legacy,k,tlo,side=0){k=k||1;W.hits=(W.hits||0)+1;W.lastHit=S.t;if(legacy){W.cd=.38;W.swing=.36;W.var=W.cnt%3;W.rec=3.5}const dirC=camera.getWorldDirection(_cd.clone());
  const dir=S.aim||F.landed||F.dock?dirC:_ad.copy(fwd);dir.normalize();
  if(side){dir.applyAxisAngle(up,.52*side).normalize()}
  const tilts=[.62,-.5,.08];const tl=tlo!==undefined?tlo:tilts[W.cnt%3];W.cnt++;
  // NOVA: dawny półksiężyc (sunArc) zastąpiony śladem z kości ostrza (nova.strike wzmacnia ślad i zrzuca plazmę); F.legacyArc przywraca stary
  if(F.legacyArc){const m=sunArc(false,tl<0?-1:1);m.position.copy(H.pos).addScaledVector(dir,24).addScaledVector(up,6);m.up.copy(camera.up).applyQuaternion(camera.quaternion);m.lookAt(T1.copy(m.position).add(dir));m.rotateZ(tl);m.scale.setScalar(.096*k);scene.add(m);
  swings.push({m,t:0,life:.29,tl,k,offset:F.landed?null:m.position.clone().sub(H.pos),last:H.pos.clone()})}
  nova.strike(dir,k);SFX.sword&&SFX.sword(W.cnt%3);
  S.shake=Math.max(S.shake,.04);F.contact.strike(dir,k,W.sunMove);F.style?.strike();
  for(const s of sparks){if(s.captured||s.ph!==0)continue;const rc=s.rc||s.r;if(s.g.position.distanceTo(H.pos)<rc*1.25+170+(s.big?0:40)){s.v.copy(dir).multiplyScalar(Math.max(s.v.length()*1.4,s.big?1100:1500));s.t=Math.max(0,s.t-.8);burst(s.g.position,24,300,.6,7,0xffd070);flash(.18,'#ffe7a0');S.shake=Math.max(S.shake,.5);SFX.hit&&SFX.hit()}}}
function solarCut(){if(!W.sc)F.duel.start('Nova')}
const rays=[];
function sunSalvo(){
 const forward=camera.getWorldDirection(V()).normalize(),normal=V(0,1,0).applyQuaternion(camera.quaternion);
 for(const side of [-1,0,1]){
  const dir=forward.clone().applyAxisAngle(normal,side*.075);
  const m=sunArc(true,side<0?-1:1);
  m.position.copy(H.pos).addScaledVector(normal,4).addScaledVector(dir,14);
  m.up.copy(normal);m.lookAt(m.position.clone().add(dir));m.rotateZ(side*.36);m.scale.setScalar(.112);
  scene.add(m);rays.push({m,dir,prev:m.position.clone(),age:0});
 }
 SFX.sword?.(2);SFX.pew?.();S.shake=Math.max(S.shake,.11)
}
function rayUpdate(dt){
 for(let i=rays.length-1;i>=0;i--){
  const a=rays[i],m=a.m,u=m.material.uniforms;
  a.age+=dt;a.prev.copy(m.position);m.position.addScaledVector(a.dir,dt*2300);
  u.uT.value=S.t;u.age.value=a.age;u.uA.value=1-sm(.61,.85,a.age);
  if(F.shotHit(m.position,13,a.prev)||a.age>=.85){disposeArc(m);rays.splice(i,1)}
 }
}
function solarCutFx(){W.cd=Math.max(W.cd,1.1);W.rec=4;W.swing=.36;W.var=2;const dir=camera.getWorldDirection(V()).normalize();
  const m=sunArc(true);m.position.copy(H.pos).addScaledVector(dir,70).addScaledVector(up,10);m.up.copy(camera.up).applyQuaternion(camera.quaternion);m.lookAt(V().copy(m.position).add(dir));const vert=!!(keys.KeyW||keys.KeyS||keys.ArrowUp||keys.ArrowDown);W.cnt++;m.rotateZ(vert?Math.PI/2:.42);m.scale.setScalar(.5);scene.add(m);
  const axis=V(1,0,0).applyQuaternion(m.quaternion).normalize();
  waves.push({m,dir,axis,vert,t:0,g:1,dist:0,hit:new Set(),fx:0});
  nova.release(tipPos(V()),dir,axis);F.combat?.kick(dir,1.9);burst(m.position,15,145,.23,1.35,0xffd070);SFX.boom&&SFX.boom(1)}
// Zgodność obrazu z obrażeniami: fala naładowana rani w kuli 170·skala wokół środka, ale na ekranie jest cienkim łukiem. Cel, którego kula dosięgła,
// czeka w w.czeka i obrywa, gdy dojdzie do niego widoczny łuk (najpóźniej z końcem fali). Kto obrywa i za ile: bez zmian.
const _fd=V(),_fx=V();
function lukDoszedl(w,c,r){const s=w.m.scale.x;_fd.copy(c).sub(w.m.position);if(_fd.length()>255*s+r)return false;/* cel odskoczył daleko: rozlicza go koniec fali */const x=Math.min(1,Math.abs(_fd.dot(_fx.set(1,0,0).applyQuaternion(w.m.quaternion)))/(170*s));return _fd.dot(w.dir)-r<=-72*x*x*s}
function wavePending(w,end){const Q=w.czeka;for(let i=0;i<Q.length;){const q=Q[i];if(end||lukDoszedl(w,q.c,q.r)){Q.splice(i,1);waveImpact(w,q);q.fn()}else i++}}
// zdarzenie uderzenia fali: miejsce styku łuku z powierzchnią celu; bohater czuje opór tylko przy celu na wyciągnięcie ostrza (dalsze rażą samym obrazem i dźwiękiem)
function waveImpact(w,q){if(!F.impacts)return;_fx.copy(w.m.position).sub(q.c);const l=_fx.length()||1,al=Math.min(l,q.r);_fx.multiplyScalar(al/l);const pt=_fd.copy(q.c).add(_fx),n=V().copy(_fx).normalize(),d=pt.distanceTo(H.pos);w.n=(w.n||0)+1;
  F.impacts.emit({id:w.id??=F.damage.newId(),n:w.n,p:pt,dir:w.dir,normal:n,speed:2300*(1+w.t*1.1),power:1.4,weapon:'charged',cls:'charged',material:q.m||'plasma',kind:q.kind||'',o:q.o||null,mass:q.r>120?3:q.r>30?2:1,stop:d<90&&w.n===1?undefined:0})}
function wavesUpdate(dt){
  for(let i=swings.length-1;i>=0;i--){const s=swings[i];
    if(s.offset){
     if(s.last.distanceToSquared(H.pos)>40000||F.landed){disposeArc(s.m);swings.splice(i,1);continue}
     s.m.position.copy(H.pos).add(s.offset);s.last.copy(H.pos)
    }
    s.t+=dt;const k=s.t/s.life;s.m.material.uniforms.uA.value=Math.max(0,1-k*k);s.m.material.uniforms.uT.value=S.t;s.m.material.uniforms.age.value=s.t;s.m.scale.setScalar((.096+.119*(1-(1-k)**2))*(s.k||1));
    if(k>=1){disposeArc(s.m);swings.splice(i,1)}}
  for(let i=waves.length-1;i>=0;i--){const w=waves[i],wt0=w.t;w.t+=dt;w.p0=(w.p0||V()).copy(w.m.position);
    /* proceduralny wzrost: im dalej i szybciej leci, tym większe ostrze (do rozmiaru planet) */
    const spd=2300*(1+w.t*1.1);w.m.position.addScaledVector(w.dir,spd*dt);w.dist+=spd*dt;
    // rekwizyty i budowle: stałe kroki co 1/60 s wzdłuż drogi fali, więc ta sama fala robi tyle samo szkód przy 30, 60 i 120 Hz
    for(w.st??=wt0;w.st<w.t-1e-6;w.st+=1/60)F.breakage?.from(w.dir,.8,'wave'),F.smash(T3.lerpVectors(w.p0,w.m.position,Math.max(0,(w.st-wt0)/dt)),Math.min(450,40+Math.min(70,Math.exp(w.st*1.55))*9),120,undefined,1/60);
    w.g=Math.min(70,Math.exp(w.t*1.55));const k=w.t/3.2;w.m.material.uniforms.uA.value=Math.min(1,w.t*18)*(1-Math.pow(Math.max(0,k-.6)/.4,2));w.m.material.uniforms.uT.value=S.t;w.m.material.uniforms.age.value=w.t;
    const sc=(.5+Math.min(1,w.t*2.5)*.55)*w.g;w.m.scale.setScalar(sc);const half=150*sc,reach=170*sc;
    const p=w.m.position,czeka=w.czeka??=[];
    w.dust=(w.dust||0)+dt*115;
    while(w.dust>=1){w.dust--;const x=rnd(-1,1),q=T2.set(170*x,(1-x*x)*32,-72*x*x).multiplyScalar(w.m.scale.x).applyQuaternion(w.m.quaternion);
      emit(p.x+q.x,p.y+q.y,p.z+q.z,w.dir.x*1300+q.x,w.dir.y*1300+q.y,w.dir.z*1300+q.z,rnd(.08,.27),rnd(.7,2.1)*Math.min(6,Math.sqrt(w.g)),Math.random()<.7?0xffac39:0xfff7ce,.8)}
    for(const sp of sparks.slice()){if(sp.ph!==0||w.hit.has(sp))continue;const rc=sp.rc||sp.r;if(rc<14||sp.fragment)continue;if(p.distanceTo(sp.g.position)<rc+reach){w.hit.add(sp);czeka.push({c:sp.g.position,r:rc,fn:()=>{if(sparks.includes(sp)&&sp.ph===0)splitBH(sp,w)}})}}
    {const A=G.A;if(A)for(let k=0;k<A.length;k++){const o=A[k];if(o.alive&&!o.mine&&!w.hit.has(o)&&p.distanceTo(o.p)<o.s+reach){w.hit.add(o);czeka.push({c:o.p,r:o.s,m:'rock',kind:'rock',o,fn:()=>{if(o.alive&&!o.mine&&G.A[k]===o)G.astBreak(k,0)}})}}F.orbits?.hitJunk(p,reach)}
    for(const be of beasts){if(!beastOK(be)||w.hit.has(be))continue;if(p.distanceTo(be.pos)<be.L*.4+reach){w.hit.add(be);czeka.push({c:be.pos,r:be.L*.3,m:'beast',kind:'beast',o:be,fn:()=>{if(beastOK(be))hitBeast(be,7,be.pos)}})}}
    if(!w.hit.has(F.sanct)&&F.sanct?.area(p,reach))w.hit.add(F.sanct);
    F.life.hit(p,reach,9,null,w.hit);hitSky(p,reach,9,w.dir,{type:'wave',id:w.id??=F.damage.newId()},true);F.solids.each((o,c,R)=>{if(w.hit.has(o)||c.distanceTo(p)>R+reach)return;w.hit.add(o);czeka.push({c,r:R,m:'rock',kind:'solid',o,fn:()=>F.solids.hit(o,99,c)})});for(const e of tgtsShips()){if(!e.m.visible||w.hit.has(e))continue;if(p.distanceTo(e.m.position)<FS.rad(e)*1.2+reach){w.hit.add(e);czeka.push({c:e.m.position,r:FS.rad(e),m:'metal',kind:'ship',o:e,fn:()=>{if(e.m.visible)hitShip(e,99,e.m.position,'blade')}})}}
    wavePending(w,w.t>3.2);
    for(const b of defs){if(unfinished(b)||b.cutT>0||F.landed===b||!b.grp||!b.mesh||w.hit.has(b))continue;T1.copy(b.ctr).sub(p);const al=T1.dot(w.dir),lat=Math.sqrt(Math.max(0,T1.lengthSq()-al*al));
      if(Math.abs(al)<b.R*1.02+reach*.25+spd*dt*2&&lat<b.R+half*.9){const n=V().crossVectors(w.axis,w.dir).normalize();w.hit.add(b);
        // NOVA: płaszczyzna cięcia przez miejsce trafienia fali (nie zawsze przez środek); kontakt i pęknięcie startują z punktu wejścia
        const d0=n.dot(T1.copy(p).sub(b.ctr));F.cleave(b,n,w.axis,d0);if(b.cutT>0)nova.planetHit(b,p,w.dir,n)}}
    nova.wave(w,dt);if(w.t>3.2){w.done=true;disposeArc(w.m);waves.splice(i,1)}}}
// stan dla bufora klatek diagnostyki (motion/diag.js)
F.diagState=()=>({waves:waves.length,swings:swings.length,cuts:defs.filter(b=>b.cutT>0).length,abs:defs.filter(b=>b.absT>0).length,sparks:sparks.length});
// Czarna Dziura (ładowana): tap = mała iskra, pełne naładowanie = ogromna, pochłania bestie i planety
const sparks=[];let bhP=null;
const TITAN_PK=()=>{if(!PK.titan)PK.titan={n:'TYTAN',col:0xffd070,dur:60,desc:'większy, szybszy, więcej energii'}};
const RAT=r=>{const t=Math.min(1,Math.max(0,(r-6)/60));return [7.3+(2.7-7.3)*t,11.7+(3.6-11.7)*t]};
const DISK_V='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const DISK_F='uniform float uT,uA;varying vec2 vP;void main(){float r=length(vP);float a=atan(vP.y,vP.x);float h=clamp((r-1.3)/2.9,0.,1.);float heat=pow(1.-h,1.6);'+
 'float st=.5+.5*sin(a*9.+uT*7./(r*r*.4+.3))*sin(a*23.-uT*11./(r+.3)+r*6.);st=.35+.9*st;'+
 'vec3 col=mix(vec3(1.,.28,.04),vec3(1.,.93,.7),pow(heat,2.2))*st*heat*2.2;float al=heat*smoothstep(1.3,1.5,r)*uA;gl_FragColor=vec4(col*al,al);}';
const spkDiskMat=()=>new THREE.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:1}},vertexShader:DISK_V,fragmentShader:DISK_F,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
F.warmDisk=()=>new THREE.Mesh(new THREE.RingGeometry(1.2,4.2,8,1),spkDiskMat()); // PERF: próbka dysku czarnej dziury do prekompilacji (motion/warmup.js)
function mkSpk(r){texInit();const g=new THREE.Group();const core=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.MeshBasicMaterial({color:0x000000}));
  const r1=new THREE.Sprite(sprMat(TX.ring,{opacity:.8}));const r2=new THREE.Sprite(sprMat(TX.glow,{opacity:.4}));
  const dm=spkDiskMat();
  const disk=new THREE.Mesh(new THREE.RingGeometry(1.2,4.2,128,1),dm);disk.rotation.x=-1.18;disk.rotation.y=rnd(-.25,.25);
  g.add(r2,r1,disk,core);scene.add(g);const o={g,core,r1,r2,disk};setBH(o,r);return o}
// Czarna dziura znika: wlasne geometrie i materialy zwalniane (tekstury TX i geometria sprite sa wspolne)
function dropSpk(o){scene.remove(o.g);for(const m of [o.core,o.disk]){m.geometry.dispose();m.material.dispose()}o.r1.material.dispose();o.r2.material.dispose()}
// HUD: zapis do DOM tylko przy zmianie (kazdy zapis tekstu tworzy nowe wezly i wymusza przeliczenie stylu)
function setText(el,s){if(el._txt!==s){el._txt=s;el.textContent=s}}
function setBH(o,r,a=1){o.core.scale.setScalar(r);const q=RAT(r);o.r1.scale.setScalar(r*q[0]);o.r2.scale.setScalar(r*q[1]);o.disk.scale.setScalar(r);o.disk.material.uniforms.uT.value=S.t;o.disk.material.uniforms.uA.value=a;o.disk.rotation.z=S.t*.6}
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
  if(drawing){muzzle(_mz);camera.getWorldDirection(bowAim)}
  bowNormal.set(0,1,0).applyQuaternion(H.q);
  F.archer.update(dt,{drawing,seconds:W.hold,charge:W.bhK||0,time:S.t,
    steady:!!(F.landed||F.dock)&&!F.swim&&!(F.ja>.05)&&Math.abs(F.ts||0)<.12,
    aiming:S.aim,enabled:W.wpn===1&&!S.over&&S.mode==='free',aim:bowAim,normal:bowNormal})};
function spark(k=0){texInit();camera.getWorldDirection(_ad);if(!F.archer?.release(_tip,H.pos))tipPos(_tip);if(Number.isFinite(lock.depth))aimDir(_ad,_tip,4200);if(bhP)bhP.g.visible=false;k=clamp(k,0,1);
  const big=k>=.5,r=6+k*k*640,rS=Math.min(r,2.8);W.cd=.75+k*1.4;W.rec=4;W.castT=.35;recoil(_ad,.45+1.7*k);SFX.bowShot&&SFX.bowShot(k);if(big)setTimeout(()=>SFX.bhGrow&&SFX.bhGrow(),250);burst(_tip,4,34,.10,.46,0x9a5cff);
  const o=mkSpk(rS);o.g.scale.setScalar(.105);o.g.position.copy(_tip).addScaledVector(_ad,rS*1.05);
  const spd=big?1500+H.spd*.3:1900+H.spd*.4;
  sparks.push(F.shot.launch({...o,launch:F.landed,v:_ad.clone().multiplyScalar(spd),t:0,ph:0,r,rS,k,big,life:big?15:3,absorbed:0},_ad)); // duży pocisk kończy lot zasięgiem (stellar-shot.js), life to bezpiecznik
  burst(_tip,3,18,.12,.34,0xffd070);
  if(big){SFX.boom&&SFX.boom(.9)}}
F.shot=stellarShot(G,F,{planets:defs,heightAt,skip:q=>unfinished(q)||q.cutT>0||q.absT>0});
F.mkSpk=mkSpk;F.slash=slash;F.slashLegacy=()=>slashHit(true);F.SLASH=SLASH;F.solarCut=solarCut;F.res=170;F.unl=['ZIELONA'];F.boss=null;F.sparks=sparks;F.summonBoss=(p,r)=>summonBoss(p,r);
function abyssHit(a,p,r){
 const v=p.clone().sub(a),len=v.length();if(!len)return false;v.normalize();
 let best=Infinity,src=null;
 for(const h of bhs){
  const k=entry(a,v,h.ctr,h.Rs+r);
  if(k<=len&&k<best){best=k;src=h}
 }
 if(!src)return false;
 if(F.boss||!beastTpl){msg('Otchłań',F.boss?'Najpierw pokonaj obecną bestię':'Bestia się budzi · powtórz strzał');return true}
 const be=makeBeast(src,745,84);
 src.consumed=true;bhs.splice(bhs.indexOf(src),1);
 be.boss=be.angry=true;be.pos.copy(src.ctr);F.boss=be;
 be.encounter=breach(G,F,be,src,leviathan,win=>{
   be.state='dead';scene.remove(be.g);beasts.splice(beasts.indexOf(be),1);F.boss=null;$('boss').style.display='none';
   if(win){F.res+=700;burst(be.pos,180,780,1.8,14,0xffbc55);SFX.win?.();msg('Otchłań ucichła','+700 materii');F.memory.record('boss_defeated',{id:'leviathan',x:be.encounter?.legacy||{hole:src.n,pos:src.ctr.toArray()}});chron(F.story.onEvent('boss_defeated',{id:'leviathan'}))}
 });
 chron(F.story.onEvent('boss_spawned',{id:'leviathan'}));
 return true
}
// QA (PANTHEON): deterministyczne wywołanie spotkania z Lewiatanem bez strzału łuku.
// F.leviathan.qaSpawn() – gracz 2250 j. od WRATA (jak klawisz 8), promień prosto w środek dziury → abyssHit.
// F.leviathan.qaFight(faza=1) – jak qaSpawn, potem przewinięcie ZAPAŚCI i PRZEBUDZENIA (7.6 s w krokach 1/60)
// i ustawienie HP na początek fazy (1: 84, 2: 50, 3: 25). Zwraca F.boss.encounter albo null.
F.leviathan={
 qaSpawn(){
  if(F.boss||!beastTpl||!bhs.length)return null;
  const h=bhs.find(x=>x.n==='WRATA')||bhs[0],d=V(.42,-.54,-1).normalize();
  F.landed=F.depart=null;F.lift=F.windup=F.ja=F.jv=F.megaT=F.swim=0;F.megaFly=false;
  S.hover=true;ring.visible=true;H.spd=H.boost=0;H.gv.setScalar(0);
  H.pos.copy(h.ctr).addScaledVector(d,2250);H.q.setFromUnitVectors(V(0,0,1),d.clone().negate());
  const a=h.ctr.clone().addScaledVector(d,h.Rs*3),p=h.ctr.clone().addScaledVector(d,h.Rs*.5);
  return abyssHit(a,p,1)&&F.boss?F.boss.encounter:null;
 },
 qaFight(phase=1){
  const e=F.leviathan.qaSpawn();if(!e)return null;
  for(let i=0;i<Math.round((e.timeline.sink+e.timeline.emerge)*60)+2&&!e.open;i++)e.update(1/60);
  F.boss.hp=[84,84,50,25][phase]||84;e.update(1/60);return e;
 }
};
function summonBoss(pos,rc){if(!beastTpl||F.boss)return;
  const bh={ctr:pos.clone(),Rs:Math.max(260,Math.min(420,rc*.5)),u:V(1,0,0),v:V(0,0,1),ax:V(0,1,0),n:'WŁADCA OTCHŁANI'};
  const be=makeBeast(bh,1900,90);be.boss=true;be.angry=true;be.state='emerge';be.t=0;be.sc=0;be.rest=1.4;be.pos.copy(pos);be.g.position.copy(pos);be.g.visible=true;F.boss=be;
  be.mats.forEach(m=>{m.emissive&&m.emissive.set(0xff1a40);m.emissiveIntensity=1.2});
  flash(.8,'#ff3a60');S.shake=Math.max(S.shake,1.6);SFX.roar&&SFX.roar();burst(pos,260,1200,1.8,30,0xff2a60);burst(pos,120,800,1.4,20,0xffd070);
  for(let i=0;i<90;i++){const a=rnd(0,6.283),u=rnd(-1,1),q=Math.sqrt(1-u*u);emit(pos.x,pos.y,pos.z,Math.cos(a)*q*rnd(500,1700),u*rnd(500,1700),Math.sin(a)*q*rnd(500,1700),rnd(.8,1.8),rnd(10,26),i%2?0xff3a60:0xffffff,.4)}}
function splitBH(s,w){const rc=s.rc||s.r,r2=Math.max(5,rc*.62),pos=s.g.position.clone(),ax=w.axis.clone(),v0=s.v.clone(),sp=Math.max(260,rc*1.6+v0.length()*.25);
  burst(pos,70,500+rc,1,12,0xffd070);burst(pos,40,400,.8,9,0xffffff);SFX.boom&&SFX.boom(1.2);
  for(const sg of [1,-1]){const o=mkSpk(r2);o.g.position.copy(pos).addScaledVector(ax,sg*rc*.5);
    const ns={...o,fragment:true,v:v0.clone().multiplyScalar(.8).addScaledVector(ax,sg*sp),t:2,ph:0,r:r2,rS:r2,k:s.k*.8,big:true,life:Math.max(5,s.life-s.t+2),absorbed:0,rc:r2,fm:.001,o0:pos.clone(),D:0};sparks.push(ns);w.hit.add(ns)}
  dropSpk(s);const i=sparks.indexOf(s);if(i>=0)sparks.splice(i,1);for(const b of defs)if(b.absT>0&&b.absS===s&&b.absPh===0)b.absPh=1}
function sparkBoom(s){const sp0=T1.copy(s.v).normalize().clone();if(!s.big){F.react?.shock(s.g.position,24+16*s.k,.35+.3*s.k,sp0,.5,true);burst(s.g.position,14,80,.3,2,0xffcf84);for(const be of beasts)if(beastOK(be)&&be.pos.distanceTo(s.g.position)<be.L*.3+s.r+16)hitBeast(be,1+s.k*3,be.pos);return}const p=s.g.position,r=s.r,k=s.k;F.react?.shock(p,Math.min(170,60+r*1.4),.7+.3*k,sp0,1.2,true);F.smash(p,r*1.4+110,200);burst(p,80+k*60,420+r,1.2,10+k*30,0xffd070,1.1);burst(p,40,300+r,.9,7+k*20,0xffffff,1.2);SFX.boom&&SFX.boom(.9+k);
  for(const be of beasts)if(beastOK(be)&&p.distanceTo(be.pos)<be.L*.3+230+r*1.2)hitBeast(be,4+k*20,be.pos);
  for(const e of tgtsShips())if(e.m.visible&&p.distanceTo(e.m.position)<230+r*1.2+FS.rad(e)*.5)hitShip(e,3+k*10,null,'blast');
  for(let i=0;i<40;i++){const a=rnd(0,6.283),u=rnd(-1,1),q=Math.sqrt(1-u*u);emit(p.x,p.y,p.z,Math.cos(a)*q*(300+r),u*(300+r),Math.sin(a)*q*(300+r),rnd(.5,1),3.4+k*6,0xffe08a,.9)}}
// statki i wraki: obrażenia / pochłanianie
const ships=[],derel=[];
const tgtsShips=()=>ships.concat(derel);
const FS=shipSystem(G,F,{ships,derel,defs,bhs,keep:(p,r,n)=>keepShell(p,r,n),undock:()=>undock(),qProg:()=>qProg()});F.fleet=FS;
const available=e=>FS.available(e);
function hitShip(e,dmg,p,kind,src){return !!F.damage.apply(e,{amount:dmg,hp:true,point:p||null,type:kind||'energy',source:src||'player'})}
F.kills=0;F.quest=null;F.killShip=(e)=>FS.kill(e,false);
function grantTitan(b){TITAN_PK();S.stk=Math.min(3,(S.stk||0)+1);S.buffs.titan=60;S.buffs.light=Math.max(S.buffs.light||0,60);S.hp=100;F.sl=100;
  SFX.win&&SFX.win()}
const _asv=V(),_aM=new THREE.Matrix4(),_aT=new THREE.Matrix4(),_aMi=new THREE.Matrix4(),_aq=new THREE.Quaternion(),_az=V(0,0,1),_ad1=V(),_ad2=V(),_ad3=V(),_ac=V();
function absorbFlare(b,s,pt){const col=b.atm||0xffd070;burst(pt,160,1100,1.5,24,0xffd070);burst(pt,90,700,1.2,16,0xffffff);burst(pt,80,600,1.3,14,col);SFX.boom&&SFX.boom(2);
  const ax=s?s.g.getWorldDirection(_ad1).clone():V(0,1,0);const rc=(s&&s.rc)||600;
  for(let i=0;i<120;i++){const a=rnd(0,6.283);_ad2.set(Math.cos(a),0,Math.sin(a));_ad2.applyQuaternion(s?s.g.quaternion:_aq);emit(pt.x,pt.y,pt.z,_ad2.x*rnd(500,1500),_ad2.y*rnd(500,1500),_ad2.z*rnd(500,1500),rnd(.8,1.6),rnd(8,20)+rc*.02,i%3?0xffb040:0xffffff,.4)}
  for(let i=0;i<70;i++){const sg=i%2?1:-1;emit(pt.x,pt.y,pt.z,ax.x*sg*rnd(900,2200)+rnd(-80,80),ax.y*sg*rnd(900,2200)+rnd(-80,80),ax.z*sg*rnd(900,2200)+rnd(-80,80),rnd(.8,1.6),rnd(6,16)+rc*.015,0x9fd8ff,.3)}
  if(s){s.flare=.9}}
function absorbUpdate(dt){for(let bi=defs.length-1;bi>=0;bi--){const b=defs[bi];if(!(b.absT>0))continue;const s=b.absS,m=b.mesh;
  if(b.absPh===0){const alive=s&&(s.fixed||sparks.includes(s))&&s.ph===0;if(alive){b.absK=Math.min(1,b.absK+dt/1.8);if(b.absK>=1){b.absPh=2;b.absWait=60;m.visible=false;b.grp.visible=false;grantTitan(b);if(s.life!==undefined){s.life=Math.max(s.life,s.t+10)}absorbFlare(b,s,s.g.position);if(b.mesh2){healCut(b,true);b.cutT=1e-6;b.absP=null;m.quaternion.identity();m.scale.setScalar(1);b.grp.quaternion.identity();b.grp.scale.setScalar(1);m.visible=false;b.grp.visible=false}F.res+=Math.round(b.R/8);chronPlanetGone(b,'absorb');if(F.unl&&!F.unl.includes(b.n))F.unl.push(b.n);
        if(b.made){scene.remove(m,b.grp);const ix=propGroups.indexOf(b.grp);if(ix>=0)propGroups.splice(ix,1);defs.splice(bi,1);continue}}}else b.absPh=1}
  else if(b.absPh===2){b.absWait-=dt;if(b.absWait<=0){b.absPh=1;m.visible=true;b.grp.visible=true}}
  else if(b.absPh===1){b.absK=Math.max(0,b.absK-dt/5)}
  const k=b.absK;
  if(s&&b.absPh===0)b.absTo=s.g.position;
  const pt=b.absTo||b.ctr;
  _ad1.copy(pt).sub(b.ctr);const dist=_ad1.length()||1;_ad1.multiplyScalar(1/dist);
  const f=Math.pow(k,1.7),cr=Math.max(.0008,Math.pow(1-k,.85)),al=cr;
  _ad2.crossVectors(_ad1,Math.abs(_ad1.y)<.9?up:right).normalize();_ad3.crossVectors(_ad1,_ad2);
  const ang=0,spr=0;
  _ac.copy(b.ctr).addScaledVector(_ad1,dist*f).addScaledVector(_ad2,Math.cos(ang)*spr).addScaledVector(_ad3,Math.sin(ang)*spr);
  _aq.identity();
  if(!b.absP){b.absP=[b.mesh,b.grp].concat(b.mesh2?[b.mesh2,b.grp2,b.capA,b.capB]:[]).map(o=>({o,p0:o.position.clone(),q0:o.quaternion.clone(),cap:o===b.capA||o===b.capB}));
    b.absPl=b.mesh2?[[b.cutU,b.cutU.value.clone()],[b.cutU2,b.cutU2.value.clone()]]:[]}
  _asv.set(cr,cr,al);
  for(const pc of b.absP){const o=pc.o;T3.copy(pc.p0).sub(b.ctr).multiply(_asv).applyQuaternion(_aq);o.position.copy(_ac).add(T3);o.quaternion.copy(_aq).multiply(pc.q0);if(pc.cap)o.scale.setScalar(cr);else o.scale.copy(_asv)}
  if(b.absPl.length){_aM.compose(_ac,_aq,_asv).multiply(_aT.makeTranslation(-b.ctr.x,-b.ctr.y,-b.ctr.z));_aMi.copy(_aM).invert().transpose();for(const [u,v0] of b.absPl){u.value.copy(v0).applyMatrix4(_aMi)}}
  const g=b.grp;
  if(b.absPh===0&&k>.04&&k<1){const N=Math.floor((300+k*1100)*dt+Math.random());for(let q=0;q<N;q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=b.R*cr*rnd(.7,1.05);T2.set(Math.cos(a)*qq,u,Math.sin(a)*qq);
    T1.copy(_ac).addScaledVector(T2,R).addScaledVector(_ad1,T2.dot(_ad1)*b.R*al*.5);const sp=300+k*2400;emit(T1.x,T1.y,T1.z,(pt.x-T1.x)*(1.8+k*2.6),(pt.y-T1.y)*(1.8+k*2.6),(pt.z-T1.z)*(1.8+k*2.6),rnd(.5,1.1),8+b.R*.006+k*8,q%3===0?0xffffff:(q%3===1?0xffb040:b.atm||0x9fd8ff),.2)}}
  if(b.absPh===1&&k<=0){b.absT=0;if(b.mesh2){for(const pc of b.absP){pc.o.position.copy(pc.p0);pc.o.quaternion.copy(pc.q0);pc.o.scale.setScalar(1)}for(const [u,v0] of b.absPl)u.value.copy(v0);if(b.atmM)b.atmM.visible=false}else{b.cutT=0;m.scale.setScalar(1);m.quaternion.identity();m.position.copy(b.ctr);g.scale.setScalar(1);g.quaternion.identity();grpHome(b,g);if(b.atmM)b.atmM.visible=true}b.absP=null;b.absS=null}}}

function fixedBHAbsorb(){for(const bh of bhs){if(!bh.fs){const g=new THREE.Object3D();g.position.copy(bh.ctr);bh.fs={fixed:true,ph:0,g,rc:bh.Rs*2.4,flare:0}}
  for(const b of defs){if(!b.made||b.absT>0||F.landed===b)continue;if(b.ctr.distanceTo(bh.ctr)<bh.Rs*9+b.R){b.absT=1;b.absS=bh.fs;b.absPh=0;b.absK=0;b.absTo=null;b.absP=null;if(!(b.cutT>0))b.cutT=1e-6;if(b.atmM)b.atmM.visible=false}}}}
function sparksUpdate(dt){fixedBHAbsorb();absorbUpdate(dt);F.lens=bhP&&bhP.g.visible&&F.lens&&W.ch?F.lens:null;
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;const p=s.g.position,r=s.r;s.r1.material.rotation+=dt*5;s.r2.material.rotation-=dt*2;
  if(s.ph===0){s.g.scale.setScalar(.105+.895*sm(0,s.big?.46:.12,s.t));const prev=p.clone(),spent=F.shot.fly(s,dt);const gr=s.big?1-Math.pow(1-Math.min(1,s.t/2.6),3):1,rc=s.big?s.rS+(r-s.rS)*gr:r;if(s.flare>0){s.flare=Math.max(0,s.flare-dt);}/* mały pocisk: kula na ekranie ma promień kolizji (32 j. w offer niżej); s.rc zostaje dla zasad odbicia i rozcięcia */const wid=s.big?rc:Math.min(32,r);setBH(s,wid*(1+(s.flare||0)*.18),1+(s.flare||0)*1.4);s.r1.material.opacity=.32+.22*sm(.15,1,s.t)+(s.flare||0);s.r2.material.opacity=.09+.10*sm(.15,1,s.t);
    if(s.big&&defs.some(b=>b.absT>0&&b.absS===s&&b.absPh===0))s.v.multiplyScalar(Math.pow(.04,dt));
    const clearance=sm(1.05,3.8,camera.position.distanceTo(p)/Math.max(.01,wid*s.g.scale.x));
    s.r1.material.opacity*=clearance;s.r2.material.opacity*=clearance;s.disk.material.uniforms.uA.value*=clearance;
    if(camera.position.distanceTo(p)>wid*2.7)F.lens={pos:p,r:wid*s.g.scale.x,k:.55*sm(.09,.55,s.t)};s.rc=rc;
    s.embers=(s.embers||0)+(s.t<.15?0:dt*(s.big?110:48));const emitCount=Math.floor(s.embers);s.embers-=emitCount;for(let q=0;q<emitCount;q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=wid*rnd(1.7,3.2);emit(p.x+Math.cos(a)*qq*R,p.y+u*R,p.z+Math.sin(a)*qq*R,-Math.cos(a)*qq*R*3.2-s.v.x*.25+Math.sin(a)*R*.9,-u*R*3.2-s.v.y*.25,-Math.sin(a)*qq*R*3.2-s.v.z*.25-Math.cos(a)*R*.9,.38,2.4+(s.big?Math.min(rc*.02,14):0),q%2?0xffc040:0xffffff,.5)}
    let hit=s.t>s.life||spent;
    if(!hit&&!s.captured){
      const boss=F.boss;
      if(abyssHit(prev,p,rc*s.g.scale.x)){
        dropSpk(s);sparks.splice(i,1);F.lens=null;continue
      }
      if(boss?.encounter?.open&&F.shot.near(prev,p,boss.pos)<boss.L*.34+rc*s.g.scale.x){
        F.damage.apply(boss,{amount:s.big?7:F.damage.POWER.arrow+s.k*4,hp:true,type:'arrow',point:p});dropSpk(s);sparks.splice(i,1);F.lens=null;continue
      }
    }
    if(s.big){
      if(F.life.zone?.root.visible)for(const o of F.life.zone.sky.actors)if(o.hostile&&o.hp>0&&p.distanceTo(o.world)<rc*s.g.scale.x*1.4)F.life.zone.sky.harm(o,9);
      for(const be of beasts)if(!be.encounter&&beastOK(be)&&F.shot.near(prev,p,be.pos)<rc*1.5+be.L*.3&&F.damage.apply(be,{amount:99,hp:true,type:'arrow',point:be.pos,id:s.id??=F.damage.newId()}))s.absorbed+=.5
      if(!s.captured){ // także w ostatnim kroku lotu
        const d=p.clone().sub(prev),L=d.length();d.normalize();
        let best=Infinity,b=null,grounded=0;
        for(const q of defs){
          if(unfinished(q)||q.cutT>0||q.absT>0)continue;
          const own=q===s.launch||q===F.landed; // planeta pod stopami nie jest pochłaniana: pocisk wybucha na jej gruncie
          const t=F.shot.surface(prev,d,L,q,own?0:.9*rc*s.g.scale.x);
          if(t<=L&&t<best){best=t;b=own?null:q;if(own)grounded=t}
        }
        if(!b&&best<Infinity){p.copy(prev).addScaledVector(d,grounded);hit=true}
        if(b){hit=false;
          p.copy(prev).addScaledVector(d,best);s.captured=true;s.v.setScalar(0);s.life=s.t+1.9;
          b.absT=1;b.absS=s;b.absPh=0;b.absK=0;b.absTo=null;b.absP=null;b.cutT=1e-6;
          if(b.atmM)b.atmM.visible=false
        }
      }
      F.solids.area(p,rc*s.g.scale.x,99);
      for(const e of tgtsShips()){if(!e.m.visible||e.dying>0||e.dead>0||e===F.dock)continue;const d=p.distanceTo(e.m.position),zone=rc*s.g.scale.x*4+300;
        if(d<zone)FS.attract(e,p,(rc*s.g.scale.x*.7+FS.rad(e)*.5)/1.04,5,s)}
      F.combat?.pull(p,rc*s.g.scale.x,dt);
      if(G.A)for(let k2=0;k2<G.AN;k2++){const o=G.A[k2];if(o.alive&&p.distanceTo(o.p)<rc*1.6+60)G.astBreak(k2,0)}
    }else{
      if(!hit&&!s.boss){for(const g of sparks){if(g.big&&g.ph===0&&!g.boss&&g!==s&&g.t>1.2&&p.distanceTo(g.g.position)<(g.rc||g.r)*1.05){g.boss=true;g.life=0;summonBoss(g.g.position,g.rc||g.r);hit=true;break}}
        }
      if(!hit)for(const b of defs){if(unfinished(b)||b.cutT>0)continue;T1.copy(p).sub(b.ctr);const L=T1.length();if(L<b.R*1.06&&L<heightAt(b,T1.normalize())+4){hit=true;break}}
            if(!hit){
        const d=p.clone().sub(prev),L=d.length();d.normalize();
        let best=L+1,consume=null,source=null;
        const strike=(o,q)=>{p.copy(prev).addScaledVector(d,best);const at=p.clone(),k=F.damage.kindOf(o);if(k==='ship'||k==='beast')F.combat?.surface(k,o,at,d,p);/* błysk na kadłubie, obrażenia liczone z punktu na kuli trafień */F.damage.apply(o,{amount:F.damage.POWER.arrow+s.k*F.damage.POWER.arrowK,type:'arrow',point:at,dir:d})}; // GODLIKE/COMBAT: strzała rani przez F.damage, już nie kasuje celu
        const offer=(c,R,fn)=>{const t=entry(prev,d,c,R+Math.min(32,r));if(t<=L&&t<best){consume=fn;source=c;best=t}};
        F.solids.each((o,c,R)=>offer(c,R,()=>strike(o,c)));
        for(const e of tgtsShips())if(e.m.visible&&e!==F.dock&&!(e.dying>0)&&!(e.suck>0))offer(e.m.position,FS.rad(e)*1.1,()=>strike(e));
        for(const be of beasts)if(!be.encounter&&beastOK(be))offer(be.pos,be.L*.3,()=>strike(be)); // rana w chwili trafienia: dawny wybuch po 0,8 s chybiał bestię, która zdążyła odlecieć
        {const sky=F.life.zone?.sky;if(F.life.zone?.root.visible)for(const o of sky.actors)if(o.hostile&&o.hp>0)offer(o.world,7,()=>strike(o));if(F.life.zone?.root.visible)for(const o of F.life.zone.people)if(!o.person&&o.hp>0&&o.world)offer(o.world,4.5*(o.sc||1),()=>strike(o));const w=F.aim.cast(prev,d,L+.01,0,null,false);if(w&&w.t<best&&w.kind!=='solid')offer(w.point.clone(),.01,()=>{})}
        if(G.A)for(let k2=0;k2<G.AN;k2++){const a=G.A[k2];if(a.alive)offer(a.p,a.s,()=>{a.alive=false})}
        if(consume){p.copy(prev).addScaledVector(d,best);consume();for(let j=0;j<20;j++){
           const v=source.clone().add(V(rnd(-12,12),rnd(-12,12),rnd(-12,12))),dv=p.clone().sub(v).multiplyScalar(5);
           emit(v.x,v.y,v.z,dv.x,dv.y,dv.z,.2,1.3,j%3?0x9d62ff:0xffe6be,0)}
          s.absorbed=1;hit=true;s.micro=true;burst(p,16,75,.25,2,0xac74ff)}
      }}
    if(hit){s.ph=1;s.t=0;s.v.set(0,0,0);for(const b of defs)if(b.absT>0&&b.absS===s&&b.absPh===0&&b.absK<1)b.absPh=1}}
  else{const k=s.t/.8,rc=s.rc||r;const w0=Math.min(32,r),sc=s.big?rc*(1-k*.85):s.micro?w0+k*11:w0+(r-w0)*Math.min(1,k)+k*11;/* wybuch rośnie do promienia, w którym rani */setBH(s,Math.max(.1,sc),1-k*.5);const clearance=sm(1.05,3.8,camera.position.distanceTo(p)/Math.max(.01,sc));
    s.r1.material.opacity=clearance*.5;s.r2.material.opacity=clearance*.18;s.disk.material.uniforms.uA.value*=clearance;
    if(camera.position.distanceTo(p)>sc*2.7)F.lens={pos:p,r:Math.max(.1,sc),k:Math.max(0,1-k)*.9};
    for(let q=0;q<(s.big?16:9);q++){const a=rnd(0,6.283),u=rnd(-1,1),qq=Math.sqrt(1-u*u),R=(s.big?rc*rnd(1.4,2.2):rnd(90,130));emit(p.x+Math.cos(a)*qq*R,p.y+u*R,p.z+Math.sin(a)*qq*R,-Math.cos(a)*qq*R*2.4+Math.sin(a)*40,-u*R*2.4,-Math.sin(a)*qq*R*2.4-Math.cos(a)*40,.5,3.2+(s.big?Math.min(rc*.01,10):0),q%2?0xffd070:0xffffff,.3)}
    if(s.micro)s.g.scale.setScalar(Math.max(.01,1-s.t/.29));if(s.t>(s.micro?.29:.8)){if(!s.micro)sparkBoom(s);dropSpk(s);sparks.splice(i,1)}}}
  F.shot.update(dt,sparks);
  if(!sparks.length&&!(bhP&&bhP.g.visible))F.lens=null}

/* ===== STWÓRCA: tworzenie planet i budowanie ===== */
const KND=[['tree','Drzewo',20],['crystal','Kryształ',30],['mushroom','Grzyb',15],['boulder','Głaz',10],['pillar','Filar',25],['X','Rozbiórka',0]];
F.kind=0;F.pt=0;F.tip='';F.tipT=0;const PCOST=150,MADE_R=4600;let madeN=0;
addEventListener('keydown',e=>{if(S.mode!=='free'||e.repeat)return;const vb=e.code==='KeyB'&&W.wpn===3&&!F.talk&&!paused; // B = wariant bieżącej broni: moc (miecz), rekwizyt / Shift+B planeta (Stwórca)
  if((e.code==='KeyC'&&(!F.hover?.on||W.wpn===3)||vb&&!e.shiftKey)&&!F.jcOn)F.kind=(F.kind+1)%KND.length;if(e.code==='KeyV'&&W.wpn===3||vb&&e.shiftKey)F.pt=(F.pt+1)%F.unl.length});
const tip=t=>{F.tip=t;F.tipT=2.6};
function creatorRay(to){texInit();const d=T3.copy(to).sub(_mz),L=d.length();d.multiplyScalar(1/L);
  for(let i=0;i<46;i++){const t=Math.random()*L;emit(_mz.x+d.x*t+rnd(-3,3),_mz.y+d.y*t+rnd(-3,3),_mz.z+d.z*t+rnd(-3,3),d.x*rnd(200,900),d.y*rnd(200,900),d.z*rnd(200,900),rnd(.3,.6),rnd(2.5,5),i%2?0x7affc8:0xffffff,.5)}
  burst(to,26,200,.7,6,0x7affc8);SFX.create&&SFX.create()}
F.mk=(p,t)=>makePlanet(p,t);F.dbgL=()=>({land,defs});
function makePlanet(pos,type){const src=defs.find(d=>d.n===type&&!d.made)||defs[0];madeN++;
  const b={n:src.n,R:MADE_R,c:[pos.x,pos.y,pos.z],pal:src.pal,seed:40+madeN*13,g:src.g*MADE_R/src.R,atm:src.atm,seaQ:src.seaQ,cloud:src.cloud,water:src.water,deep:src.deep,rock:src.rock,snow:src.snow,made:true,seg:[200,120],birth:0,built:[]};
  mkP(b);defs.push(b);const grp=new THREE.Group();grp.userData.b=b;scene.add(grp);propGroups.push(grp);b.col=[];b.grp=grp;
  startGrowth(b,G);return b}
function madeUpdate(dt){for(const b of defs)if(b.evolve)b.evolve(dt)}
function creatorFire(){F.evCreate=S.t+1e-6;aimDir(_ad,_mz);camera.getWorldDirection(_cd);W.cd=.4;W.castT=.3;W.rec=3;
  let hb=null,ht=1e9;for(const b of defs){if(!b.made||b.absT>0||b.birth<1)continue;T1.copy(b.ctr).sub(camera.position);const tc=T1.dot(_cd),d2=T1.lengthSq()-tc*tc,RR=b.R*1.06;if(tc>0&&d2<RR*RR){const t=tc-Math.sqrt(RR*RR-d2);if(t>0&&t<ht&&t<9000){ht=t;hb=b}}}
  if(hb){const kd=KND[F.kind],hp=V().copy(camera.position).addScaledVector(_cd,ht);creatorRay(hp);
    if(kd[0]==='X'){let bi=-1,bd=120;hb.built.forEach((q,i)=>{const d=q.mesh.getWorldPosition(T2).distanceTo(hp);if(d<bd){bd=d;bi=i}});
      if(bi<0){tip('Nic tu nie stoi');return}const q=hb.built.splice(bi,1)[0];hb.grp.remove(q.mesh);q.mesh.material.dispose();hb.col=[].concat(...hb.built.map(z=>z.c));F.res+=Math.round(q.cost*.5);burst(hp,20,160,.6,6,0xffd070);return}
    if(F.res<kd[2]){tip('Za mało materii: '+kd[2]);return}
    const d=V().copy(hp).sub(hb.ctr).normalize(),m=F.mkProp&&F.mkProp(hb,kd[0],d);
    if(m){F.res-=kd[2];m.cost=kd[2]}else tip('Tu nie da się budować');return}
  if(F.res<PCOST){tip('Za mało materii: '+PCOST+' — zdobywaj ją czarną dziurą, pochłaniając planety');return}
  const pos=V().copy(camera.position).addScaledVector(_cd,MADE_R*3.1);
  for(const b of defs){if(b.absT>0)continue;if(pos.distanceTo(b.ctr)<b.R+MADE_R+500){tip('Za blisko innej planety');return}}
  if(F.sanct?.blocks(pos,MADE_R)){tip('Sanktuarium odpycha nowy świat');return}
  F.res-=PCOST;creatorRay(pos);const ty=F.unl[F.pt%F.unl.length];const nb=makePlanet(pos,ty);
  nb.memId='M'+nb.seed+'_'+Math.round(F.memory.time);F.memory.record('planet_created',{id:nb.memId,planet:nb.memId,x:{pos:pos.toArray().map(Math.round),type:ty}});nb.legacyApplied=0}
// Cosmic Bolt — Solar Ray (motion/helios.js)
W.tier=0;
F.solar=solar(G,F,{ships:tgtsShips,beasts,ok:beastOK,ship:hitShip,beast:hitBeast});
// odrzut broni dystansowej: impuls kamery przeciwnie do strzału (suwak „Wstrząsy kamery"), bez wpływu na lot
const recoil=(dir,k)=>F.combat?.kick(V().copy(dir).negate(),k);
function fireLaser(){recoil(camera.getWorldDirection(V()),1.25);W.lz={t:0,dur:1.4,acc:0,tier:W.tier};W.cd=1.7;W.rec=4;W.castT=.5;SFX.bolt?.()}
function laserSmash(dt){const z=W.lz;if(!z||!z.len||!F.solar.beam.visible)return;z.sm=(z.sm||0)+dt;if(z.sm<.2)return;z.sm=0;const bm=F.solar.beam;T2.set(1,0,0).applyQuaternion(bm.quaternion);const len=z.len;
  const push=()=>F.breakage?.from(T2,.3,'beam');for(let tt=0;tt<=len;tt+=300)push(),F.smash(T3.copy(bm.position).addScaledVector(T2,tt-len/2),70,40);push();F.smash(T3.copy(bm.position).addScaledVector(T2,len/2),110,60)}

// ===== niszczenie surowców (drzewa, kryształy, grzyby, głazy, filary) =====
const _zm=new THREE.Matrix4().makeScale(0,0,0);const PCOL={tree:0x7ad060,crystal:0x9fe8ff,mushroom:0xd080ff,boulder:0xb8a890,pillar:0xe0c090};
F.breakage=new URLSearchParams(location.search).get('lamanie')==='0'?null:breakage(G,F); // ?lamanie=0: dawne znikanie rekwizytów (porównania)
F.smash=function(pos,rad,maxN=60,onHit){let n=0;
  for(const b of defs){if(!b.ci||!b.pcol)continue;if(pos.distanceToSquared(b.ctr)>(b.R*1.25)*(b.R*1.25))continue;
    // baza kolizji rekwizytów (indeksy jak b.ci); strefa (habitat) trzyma w b.col kopię z doklejonymi kolizjami przyrody i do bazy wraca po odlocie
    const c=b.pcol,cur=b.col!==c&&b.col?.length>=c.length?b.col:null;
    for(let j=0;j<c.length&&n<maxN;j+=5){const r=c[j+3];if(r<=0)continue;const dx=c[j]-pos.x,dy=c[j+1]-pos.y,dz=c[j+2]-pos.z;const rr=rad+r+c[j+4]*.4;if(dx*dx+dy*dy+dz*dz>rr*rr)continue;
      const q=j/5,im=b.ci[q*3],ix=b.ci[q*3+1],kind=b.ci[q*3+2];if(!im)continue;F.breakage?.take(b,im,ix,kind,pos,rad);im.setMatrixAt(ix,_zm);im.instanceMatrix.needsUpdate=true;
      T2.set(c[j],c[j+1],c[j+2]);const h=c[j+4];if(cur&&cur[j]===c[j]&&cur[j+1]===c[j+1]){cur[j]=cur[j+1]=cur[j+2]=1e9;cur[j+3]=0}c[j]=c[j+1]=c[j+2]=1e9;c[j+3]=0;n++;
      burst(T2,6+Math.min(10,Math.round(h*.12)),70+h*1.2,.7,3+h*.03,PCOL[kind]||0xb8a890);if(onHit)onHit(kind,T2);F.res=(F.res||0)+(kind==='crystal'?3:1)}}
  F.breakage?.fell(pos,rad,Math.min(6,maxN-n));F.breakage?.done();
  if(n>0){S.shake=Math.max(S.shake,Math.min(.5,.1+n*.02));SFX.boom&&n>3&&SFX.boom(.3)}return n};
// rekwizyty w zasięgu widocznej fali ciosu (motion/blade-contact.js)
function smashAhead(c,r,dir){let first=null;F.breakage?.from(dir,.25+.12*(F.contact.cur?.k||1),'blade');F.smash(c,r,60,(kind,p)=>{if(!first)first=[PROP_MATERIAL[kind]||'rock',p.clone()]},undefined,'cut');if(first)nova.contact(first[0],first[1],dir,{stop:!F.contact.cur?.stopped,sec:.03})}
function shellFade(){for(const b of defs){const d=camera.position.distanceTo(b.ctr);const f=clamp((d-b.R*1.0)/(b.R*.2),0,1);const u=b.atmM&&b.atmM.material.uniforms.uF;if(u)u.value=f;const v=b.cl&&b.cl.material.uniforms.uF;if(v)v.value=clamp((d-b.R*1.02)/(b.R*.16),0,1)}}
F.duel=duel(G,F,{strike:slashHit,nova:solarCutFx,salvo:sunSalvo});
F.rupture=solarRupture(G,F);F.style=style(G,F,{beasts,beastOK,ships:tgtsShips,FS,hitBeast,hitShip,bladeParts,excavate});
function combat(dt){shellFade();findHand();
  if(W.cmbT>0)W.cmbT-=dt;if(W.sc&&!(W.pq&&W.pq.length))W.sc=0;if(W.pq&&W.pq.length){for(const p of W.pq)p.t-=dt;while(W.pq.length&&W.pq[0].t<=0){const f=W.pq.shift().fn;if(!S.over)f()}}W.cd-=dt;W.rec=Math.max(0,W.rec-dt);W.swing=Math.max(0,W.swing-dt);W.castT=Math.max(0,(W.castT||0)-dt);muzzle(_mz);S.muzzle=_mz;
  rayUpdate(dt);wavesUpdate(dt);nova.update(dt);F.rupture.update(dt);F.shock.update(dt);sparksUpdate(dt);laserSmash(dt);bladeUpdate(dt);poseUpdate();bowFxEnd(dt);
  F.duel.tick(dt);F.style.tick(dt);if(S.over){W.lz=null;W.ch=false;S.lmbDown=S.lmbUp=false;return}
  if(S.lmbDown&&F.style.lmb()){S.lmbDown=false;W.ch=false}
  if(S.lmbDown){
    S.lmbDown=false;W.hold=0;W.lzK=0;W.mode=S.aim?1:0;
    const wasOpen=W.cd<=.0001,stage=F.duel.stage;
    const taken=F.duel.down();
    W.ch=!taken||(!S.aim&&wasOpen&&stage===0&&F.duel.owner);
    if(!taken){
      W.cK=0;
      if(S.aim&&W.wpn===0&&W.cd<=0){shoot();W.cd=.15}
      if(W.wpn===3&&W.cd<=0)creatorFire()
    }
  }
  if(S.lmbUp||(!S.lmb&&F.duel.owner))F.duel.up();
  if(W.ch&&S.lmb){W.hold+=dt;
    if(W.mode===1&&S.aim){if(W.wpn===0&&W.cd<=0){shoot();W.cd=.15/(S.multi>0?1.6:1)}
      if(W.wpn===2&&!W.lz&&W.cd<=0){W.lzK=clamp(W.hold+1e-8,0,1)}
      if(W.wpn===1&&W.cd<=0&&W.hold>.22){W.bhK=clamp((W.hold-.22)/2.6,0,1);bhChargeFx(W.bhK)}}
    else if(W.mode===0&&W.wpn!==3){const k=clamp((W.hold-.4)/1.1,0,1);if(k>0&&W.cd<=.9){const was=W.cK;W.cK=k;if(k>=1&&was<1){burst(H.pos,24,160,.5,5,0xffffff);SFX.seal&&SFX.seal();}}}}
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
  P.tu=tu;P.tf=tf;P.tb=tb;P.ty=y;P.tw=((W.swing>0||W.cK>0)&&!S.clip&&!F.stance)?1:0}
function shoot(){F.evPulse=S.t+1e-6;W.pending=true;W.rec=3.5;W.castT=.18}
const cast=casting();
F.restoreCast=cast.reset;
F.finishCast=dt=>{
 if(W.wpn!==0||S.over){W.pending=false;return}
 if(!W.pending&&!(W.castT>0&&S.aim))return;
 findHand();camera.getWorldDirection(_ad);
 if(hand)cast.pose(hand,_ad,W.castT,_mz);
 if(W.pending){W.pending=false;S.muzzle=_mz;{const d=aimDir(V(),_mz);G.fire(d);recoil(d,.2)}}
}
function chargeFx(k,melee){texInit();const p=melee?T3.copy(H.pos).addScaledVector(up,4):_mz;
  for(let i=0,N=2+Math.round(k*5);i<N;i++){const a=rnd(0,6.283),u=rnd(-1,1),r=Math.sqrt(1-u*u),R=rnd(30,56)*(1.2-k*.5);emit(p.x+Math.cos(a)*r*R,p.y+u*R,p.z+Math.sin(a)*r*R,-Math.cos(a)*r*R*2.6,-u*R*2.6,-Math.sin(a)*r*R*2.6,.45,1.2+k*1.4,i%3?0xffd070:0xffffff,.3)}
}
// ===== rozpołowienie planety =====
function dupeMat(m,U){const c=m.clone();if(m.isShaderMaterial){c.uniforms.uCut=U;return c}if(m.__key){c.__key=m.__key;c.customProgramCacheKey=()=>m.__key}return cutify(c,U,m.__base)}
const CUT_HOLD=5.5,CUT_BACK=1.4;
// Druga polowa grupy rekwizytow: instancje (z kolorami), zwykle siatki (budowle F.mkProp) i grupy zagniezdzone.
// Klon zachowuje lokalne transformacje, widocznosc i kolejnosc; geometria wspolna, materialy wlasne (uCut drugiej polowy).
function cutClone(o,U,mm){const c=o.clone(false);const dm=m=>{let d=mm.get(m);if(!d)mm.set(m,d=dupeMat(m,U));return d};
  if(o.material)c.material=Array.isArray(o.material)?o.material.map(dm):dm(o.material);
  if(o.isInstancedMesh)c.instanceMatrix.needsUpdate=true;
  for(const ch of o.children)c.add(cutClone(ch,U,mm));return c}
function cutDispose(root){root?.traverse(o=>{if(o===root&&!o.material)return;for(const m of [].concat(o.material||[]))m.dispose?.();if(o.isInstancedMesh)o.dispose()})}
// NOVA: off = przesunięcie płaszczyzny cięcia od środka wzdłuż n (z miejsca trafienia fali); 0 = przez środek jak dotąd
F.cleave=function(b,n,axis,off=0){if(unfinished(b)||b.cutT>0||F.landed===b)return;
  off=clamp(off||0,-b.R*.72,b.R*.72);
  // Transakcja: rozlam powstaje w calosci poza stanem planety i dopiero wtedy jest przypinany.
  // Przy bledzie znika wszystko, co zdazylo trafic do sceny (takze czesciowy rift), planeta zostaje cala, blad idzie do diagnostyki.
  const before=new Set(scene.children);let cut=null;
  try{b.cutOff=off;cut=cleaveBuild(b,n,axis)}catch(e){b.cutOff=0;
    // nie wycofujemy b.cutN/cutBasis tutaj: cleaveBuild robi to sam przed rzuceniem
    for(const o of scene.children.slice())if(!before.has(o)){scene.remove(o);cutDispose(o)}
    e.capG?.dispose();window.__diag?.fail('cleave',e,{planet:b.n,made:!!b.made,kids:b.grp.children.map(o=>o.type)});return}
  b.cutN=cut.n;b.cutU2=cut.U2;b.mesh2=cut.m2;b.wm2=cut.w2;b.cl2=cut.c2;b.grp2=cut.g2;b.capA=cut.capA;b.capB=cut.capB;b.cutBasis=cut.basis;b.shards=cut.shards;
  propGroups.push(cut.g2);if(b.atmM)b.atmM.visible=false;b.cutT=.001};
// czapka przekroju planety (cleaveBuild); osobna funkcja, żeby prekompilacja (motion/warmup.js) użyła tego samego shadera
function capMat(b){return new THREE.ShaderMaterial({uniforms:{core:{value:new THREE.Color(b.core||0xffcf83)},inner:{value:b.inner||.21},mantle:{value:b.crust||.38},uT:{value:0},capR:{value:1},capO:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT,inner,mantle,capR,capO;uniform vec3 core;varying vec2 vU;${NOISE_GLSL}
void main(){
 float r=sqrt(pow(length(vU)*1.015*capR,2.)+capO*capO),n=vn(vec3(vU*12.,uT*.18))-.5;
 float t=r+.023*n;
 vec3 c=mix(core*1.7,vec3(1.22,.45,.065),smoothstep(inner-.02,inner,t));
 c=mix(c,vec3(.71,.118,.028)*(1.+n*.5),smoothstep(inner+mantle-.015,inner+mantle,t));
 c=mix(c,vec3(.26,.061,.019),smoothstep(.72,.975,t));
 c=mix(c,vec3(.055,.027,.02),smoothstep(.968,.99,t));
 gl_FragColor=vec4(c,1.);}`})}
function cleaveBuild(b,n,axis){
  const U2={value:new THREE.Vector4(0,0,0,1)},cutN=n.clone().normalize();
  const m2=new THREE.Mesh(b.mesh.geometry,dupeMat(b.mesh.material,U2));m2.position.copy(b.mesh.position);
  let w2=null,c2=null;
  if(b.wm){w2=new THREE.Mesh(b.wm.geometry,dupeMat(b.wm.material,U2));w2.renderOrder=.5;m2.add(w2)}
  if(b.cl){c2=new THREE.Mesh(b.cl.geometry,dupeMat(b.cl.material,U2));c2.renderOrder=1;m2.add(c2)}
  scene.add(m2);
  const g2=new THREE.Group();const mm=new Map();for(const o of b.grp.children)g2.add(cutClone(o,U2,mm));
  g2.userData.b=b;g2.position.copy(b.grp.position);scene.add(g2);
  const cm=()=>capMat(b);
  const capG=new THREE.CircleGeometry(b.R*1.015,128),capA=new THREE.Mesh(capG,cm()),capB=new THREE.Mesh(capG,cm());scene.add(capA,capB);
  capA.quaternion.setFromUnitVectors(V(0,0,1),V().copy(cutN).negate());capB.quaternion.setFromUnitVectors(V(0,0,1),cutN);
  const basis=(()=>{const u=V().crossVectors(cutN,Math.abs(cutN.y)<.9?V(0,1,0):V(1,0,0)).normalize();return [u,V().crossVectors(cutN,u).normalize()]})();
  // rift czyta b.cutN, b.cutBasis i czapki: ustawione przed wywolaniem, przy bledzie przywracane
  const keep=[b.cutN,b.cutBasis,b.capA,b.capB];b.cutN=cutN;b.cutBasis=basis;b.capA=capA;b.capB=capB;
  let shards;try{shards=rift(scene,b,axis,NOISE_GLSL,k=>SFX.boom?.(k))}catch(e){[b.cutN,b.cutBasis,b.capA,b.capB]=keep;e.capG=capG;throw e}
  return {n:cutN,U2,m2,w2,c2,g2,capA,capB,capG,basis,shards}}
// PERF: próbka rozłamu do prekompilacji programów (motion/warmup.js): te same materiały co cleaveBuild + rift, nigdy nierysowana
F.warmCut=()=>{const b={R:1,ctr:V(),seed:1,cutOff:0,core:0xffcf83,cutN:V(0,0,1),cutBasis:[V(1,0,0),V(0,1,0)]},g=new THREE.CircleGeometry(1,8);
  b.capA=new THREE.Mesh(g,capMat(b));b.capB=new THREE.Mesh(g,capMat(b));const sc=new THREE.Group();rift(sc,b,null,NOISE_GLSL,()=>{});sc.add(b.capA,b.capB);return sc};
// rekwizyty mają macierze w układzie świata z chwili budowy; planeta przesunięta chwytem (F.grav, motion/celestial-grip.js) trzyma różnicę w b.off
function grpHome(b,g){return b.off?g.position.copy(b.off):g.position.set(0,0,0)}
function healCut(b,quiet){b.cutOff=0;b.shards?.dispose();b.shards=null;b.capA.geometry.dispose();b.capA.material.dispose();b.capB.material.dispose();b.cutT=0;b.cutU.value.set(0,0,0,1);b.mesh.position.copy(b.ctr);grpHome(b,b.grp);
    scene.remove(b.mesh2,b.capA,b.capB,b.grp2);cutDispose(b.grp2);const ix=propGroups.indexOf(b.grp2);if(ix>=0)propGroups.splice(ix,1);
    b.mesh2.traverse(o=>{if(o.material&&o!==b.mesh)o.material.dispose&&o.material.dispose()});b.mesh2=null;b.wm2=b.cl2=null;b.grp2=null;b.capA=b.capB=null;if(b.atmM)b.atmM.visible=true;
    if(!quiet){flash(.3,'#ffe9a0');burst(b.ctr,1,1,1,1,0xffffff)}}
function cleaveUpdate(dt){for(const b of defs){if(!(b.cutT>0)||b.absT>0)continue;b.cutT+=dt;const t=b.cutT;
  const crumble=sm(3.66,5.08,t),k=.32*sm(.32,.68,t)+.87*sm(.53,3.54,t)-.15*sm(3.36,3.7,t)+.74*sm(3.7,4.96,t);
  const tr=0,off=b.R*.36*k,n=b.cutN;b.shards?.update(t,off,crumble);
  const jx=tr?rnd(-tr,tr):0;
  b.mesh.position.copy(b.ctr).addScaledVector(n,off).x+=jx;b.mesh2.position.copy(b.ctr).addScaledVector(n,-off).x-=jx;
  grpHome(b,b.grp).addScaledVector(n,off).x+=jx;grpHome(b,b.grp2).addScaledVector(n,-off).x-=jx;
  const pA=T1.copy(b.ctr).addScaledVector(n,off),pB=T2.copy(b.ctr).addScaledVector(n,-off);
  // płaszczyzna przesunięta o d0 od środka: każda połowa ma własną odległość czapki od środka (dA, dB) i własny promień przekroju
  const d0=b.cutOff||0,dA=d0+(b.R-d0)*crumble,dB=d0-(b.R+d0)*crumble;
  pA.addScaledVector(n,d0+(b.R-d0)*crumble);pB.addScaledVector(n,d0-(b.R+d0)*crumble);
  const radA=Math.sqrt(Math.max(.000001,1-(dA/b.R)**2)),radB=Math.sqrt(Math.max(.000001,1-(dB/b.R)**2));b.capA.scale.setScalar(radA);b.capB.scale.setScalar(radB);
  for(const [c,r,o] of [[b.capA,radA,dA/b.R],[b.capB,radB,dB/b.R]]){const u=c.material.uniforms;if(u.capR){u.capR.value=r;u.capO.value=o}}
  b.cutU.value.set(n.x,n.y,n.z,-n.dot(pA));b.cutU2.value.set(-n.x,-n.y,-n.z,n.dot(pB));
  b.capA.position.copy(pA);b.capB.position.copy(pB);b.capA.material.uniforms.uT.value=S.t;b.capB.material.uniforms.uT.value=S.t;
  if(crumble>=1){b.mesh.visible=b.mesh2.visible=b.grp.visible=b.grp2.visible=b.capA.visible=b.capB.visible=false}
  if(t>=CUT_HOLD+CUT_BACK){const m=b.mesh;
    b.absT=1;b.absS=null;b.absPh=2;b.absK=1;b.absWait=75;b.absTo=null;b.absP=null;healCut(b,true);b.cutT=1e-6;m.quaternion.identity();m.scale.setScalar(1);b.grp.quaternion.identity();b.grp.scale.setScalar(1);m.visible=false;b.grp.visible=false;F.res+=Math.round(b.R/10);chronPlanetGone(b,'cleave');
    if(b.made){scene.remove(m,b.grp);const ix=propGroups.indexOf(b.grp);if(ix>=0)propGroups.splice(ix,1);const di=defs.indexOf(b);if(di>=0)defs.splice(di,1)}}}}
F.spWant=false;
addEventListener('keydown',e=>{if(S.mode==='free'&&!e.repeat&&e.code==='KeyQ'&&!F.aureola?.claims('KeyQ'))F.spWant=!F.spWant});
function stellar(dt){if(F.sl<=3)F.slLock=true;else if(F.sl>=30)F.slLock=false;
  if(F.slLock||S.over)F.spWant=false;
  const want=!!F.spWant&&F.sl>3&&!S.over;F.slOn=want;
  F.sl=clamp(F.sl+(want?(S.buffs&&S.buffs.light?0:-5):11)*dt,0,100);
  sunUpdate(dt,want);
  if(!beasts.some(b=>b.state==='tamed'))lanternLight.intensity=lerp(lanternLight.intensity,0,dt*3)}
const _ga=[0,0,0],_orb=new Float64Array(6),_last=V(),_seg=V();
// Pole działające na lot gracza (celestial.js woła je w każdym podkroku ≤ 1/120 s): planety do 3,3 R, wsparcie startu, czarne dziury.
const CUSH=[.12,.3,.6];let _hold=false,_climb=0,_soar=0,_soarB=null;
const _on=new Float64Array(8);
// udział orbity w bieżącym ruchu (0..1): zawis nie hamuje kogoś, kto świadomie dryfuje po orbicie
function orbitNow(){if(H.gv.lengthSq()<900)return 0;flightField(H.pos.x,H.pos.y,H.pos.z,_on);if(!(_on[7]>0))return 0;
  const x=H.pos.x-_on[4],y=H.pos.y-_on[5],z=H.pos.z-_on[6],r=Math.hypot(x,y,z)||1,vr=(H.gv.x*x+H.gv.y*y+H.gv.z*z)/r;
  return orbitShare(Math.sqrt(Math.max(0,H.gv.lengthSq()-vr*vr)),circularSpeed(_on[7],r),_on[3])}
function flightField(x,y,z,o){
  o.fill(0);let nd=1e9,near=null,top=0;
  for(const b of defs){
   if(b.cutT>0||b.absT>0)continue;
   const dx=b.ctr.x-x,dy=b.ctr.y-y,dz=b.ctr.z-z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1,alt=d-b.R*(b.size??1);
   if(alt<nd){nd=alt;near=b}
   if(_hold||d>=3.3*b.R)continue;
   const g=gravity(b,d),a=b===F.depart?g*(1-Math.max(_climb,b===_soarB?_soar:0)):b===_soarB?g*(1-_soar):g;o[0]+=dx/d*a;o[1]+=dy/d*a;o[2]+=dz/d*a;
   if(g>top){top=g;o[4]=b.ctr.x;o[5]=b.ctr.y;o[6]=b.ctr.z;o[7]=g}
  }
  for(const b of bhs){const g=bhAccel(b,x,y,z,_ga);if(g){o[0]+=_ga[0];o[1]+=_ga[1];o[2]+=_ga[2];if(g>top){top=g;o[4]=b.ctr.x;o[5]=b.ctr.y;o[6]=b.ctr.z;o[7]=g}}}
  o[3]=near&&!unfinished(near)?air(near,nd):0;
  F.sanct?.field(x,y,z,o,_hold);
}
F.post=function(dt){chronFrame(dt);for(const b of bhs)b.swarm?.update(dt*S.slow);F.dominion.update(dt);F.osady.update(dt);F.life.update(dt);F.armada.update(dt);F.orbits.update(dt);F.cosmos?.update(dt);for(const b of defs){if(b.cl)b.cl.material.uniforms.uT.value=S.t;if(b.wm)b.wm.material.uniforms.uT.value=S.t;if(b.cl2)b.cl2.material.uniforms.uT.value=S.t;if(b.wm2)b.wm2.material.uniforms.uT.value=S.t}stellar(dt);madeUpdate(dt);pkUpdate(dt);FS.showSeen();combat(dt);FS.hideSeen();F.boss?.encounter?.update(dt);F.hitView?.();cleaveUpdate(dt);if(F.sec)F.sec(dt);F.eco?.update(dt);FS.update(dt);F.echoes.update(dt);F.blink?.update(dt);F.sea?.update(dt);if(F.vd)F.vd(dt);
  // wygaszenie efektów
  let nearBH=null,dBH=1e9;
  for(const b of bhs){const d=H.pos.distanceTo(b.ctr);if(d<dBH){dBH=d;nearBH=b}}
  F.dBH=dBH;F.nearBH=nearBH;
  if(F.sweepOk&&(F.landed||F.dock||F.life.trip)){F.sweepOk=false;F.sling?.reset()}
  if(F.life.trip&&F.life.descend(dt))return;
  if(F.dock){S.slow=1;dockUpdate(dt);return}
  if(F.landed){S.slow=1;
   F.settle=Math.max(0,(F.settle||0)-dt);
   if(F.eBuf>0){F.eBuf-=dt;if(F.ja<.2&&!F.jcOn&&!F.windup){F.eBuf=0;F.windup=.28}}
   if(F.windup>0){F.windup=Math.max(0,F.windup-dt);if(F.windup<1e-6)F.windup=0;F.jcOn=false;F.jc=0;if(F.windup<=0){F.windup=0;takeoff()}return}
   walk(dt);return}
  F.windup=F.eBuf=0;
  // odcinek przebyty od poprzedniej klatki (przelot + pęd); teleport (mapa, mrugnięcie, odrodzenie) nie jest ruchem
  let near=null,nd=1e9;
  for(const b of defs){
   if(b.cutT>0||b.absT>0)continue;
   T1.copy(b.ctr).sub(H.pos);const d=T1.length(),R=b.R*(b.size??1);
   if(d-R<nd){nd=d-R;near=b}
  }
  F.near=near;F.alt=nd;F.sanct?.nearest();
  if(F.megaFly){if(near&&nd>near.R*.125+60){F.megaFly=false;flash(.25,'#ffe9a0');burst(H.pos,40,200,.8,7,0xffffff);S.shake=Math.max(S.shake,.5)}else if(F.megaT<=0&&H.gv.length()<60)F.megaFly=false}
  // A settled solar ring holds position against planetary gravity.
  // Leave jumps, descent, existing momentum and black-hole forces intact.
  // SAGA2: w obrębie siedziby istoty i przy rdzeniach Echa zawis (spacja) wyhamowuje także spadanie: Orion wisi w polu ciążenia ZIELONEJ,
  // bez tego bohater spadał z prędkością dolotu i nie mógł porozmawiać (skrypt grający test/chronicle/granie.cjs krążył 300 s)
  // RING: zawis i hamowanie trzymają bohatera w każdym miejscu nad 350 j. (motion/hover.js); orbita, skok, start i czarne dziury bez zmian
  _hold=false;_hold=F.hover.steady(dt,{alt:F.hover.clear(near,nd,heightAt),hole:nearBH&&dBH<nearBH.Rs*12,share:F.hover.on?orbitNow():0});
  const slow=nearBH?lerp(.16,1,sm(nearBH.Rs*1.1,nearBH.Rs*4.5,dBH)):1;S.slow=slow;
  // The solar disc supplies lift on a powered ascent. Dive or hover cuts assistance.
  _climb=0;
  if(F.depart){
    const b=F.depart,n=V().subVectors(H.pos,b.ctr),d=n.length();n.normalize();
    const climb=n.dot(fwd);
    if(S.hover||climb<-.05||b.cutT>0||d>3.3*b.R)F.depart=null;
    else _climb=sm(.02,.38,climb)
  }
  // Dopalacz nisko nad ziemią: pierścień niesie bohatera, więc nos w poziomie to lot w poziomie (bez tego spadał ok. 200 j./s i musiał lecieć z nosem 22° w górę).
  // Nurkowanie oddaje ciężar, powyżej 800 j. nic się nie zmienia: orbity i asysta grawitacyjna liczą się jak dotąd. F.noSoar: testy porównujące tor z zapisem sprzed niskiego lotu.
  {const up=near?T1.subVectors(H.pos,near.ctr).normalize():null,go=near&&!F.noSoar&&!F.dock&&!S.hover&&F.megaT<=0&&(H.boost>.2||_soar>0)&&nd<near.R*.12+800,
    clr=go?H.pos.distanceTo(near.ctr)-Math.max(stand(near,up),near.sea!==undefined?near.R*(1+near.sea):0):1e9,low=1-sm(300,800,clr); // nad terenem, nie nad promieniem planety: wzgórza LODOWEJ mają kilkaset jednostek
   const want=low>0?.96*sm(.2,.8,H.boost)*low*sm(-.62,-.3,fwd.dot(up)):0;
   if(_soarB!==near){_soarB=near;_soar=0}
   _soar+=(want-_soar)*(1-Math.exp(-dt*3.2));if(_soar<.001)_soar=0;F.soar=_soar;
   // opadanie sprzed dopalacza gaśnie razem z ciężarem
   if(_soar>.02&&up){const v=H.gv.dot(up);if(v<0)H.gv.addScaledVector(up,-v*(1-Math.exp(-dt*2.4*_soar)));
    // Poduszka: pierścień odpycha się od zbocza przed bohaterem (do 0,6 s lotu), więc niski lot idzie po terenie zamiast w niego wbijać. Lądowanie: nos w dół, zawis albo puszczony dopalacz.
    if(clr<420){const r=H.pos.distanceTo(near.ctr),vr=fwd.dot(up)*H.spd+H.gv.dot(up);let need=-1e9;
     for(const s of CUSH){T3.copy(H.pos).addScaledVector(fwd,H.spd*s).addScaledVector(H.gv,s).sub(near.ctr).normalize();const g=Math.max(near.dolina?F.vales.bed(near,T3,heightAt(near,T3)):heightAt(near,T3),near.sea!==undefined?near.R*(1+near.sea):0);need=Math.max(need,(g+11-r)/s)}
     const k=sm(.3,.7,_soar),was=F.cushion||0;need=Math.min(need,430);
     if(need>vr&&need>-60)H.gv.addScaledVector(up,(need-vr)*(1-Math.exp(-dt*11))*k);else if(v>0&&was>0)H.gv.addScaledVector(up,-v*(1-Math.exp(-dt*(need<0?5:2.2)))); // za grzbietem (teren opada) rozpęd w górę gaśnie szybciej, inaczej wydma wyrzucała na 700 j.
     F.cushion=need>vr?1:Math.max(0,was-dt*.5)}}}
  // orbitę podtrzymuje tylko swobodny dryf (zawis = silniki stop); dopalacz i przelot hamują jak dotąd
  const h=dt*slow;H.pos.toArray(_orb,0);H.gv.toArray(_orb,3);
  F.orbitK=integrate(_orb,flightField,h,F.megaT>0?DRAG_MEGA:DRAG,S.hover&&F.megaT<=0&&!(F.sling?.budget>20));
  H.pos.fromArray(_orb,0);H.gv.fromArray(_orb,3);
  if(F.megaT>0){
   F.megaT-=dt;
   if(F.depart&&F.risePower>0&&F.riseAge<.74&&!S.hover){
    F.riseAge+=dt;
    const radial=V().subVectors(H.pos,F.depart.ctr).normalize();
    H.gv.addScaledVector(radial,dt*(420+F.risePower*600)*Math.sin(Math.PI*Math.min(1,F.riseAge/.74)))
   }
  }
  F.sling?.update(dt);
  const moved=_seg.subVectors(H.pos,_last).length(),swept=F.sweepOk&&moved<Math.max(500,dt*(H.spd+H.gv.length()+300)*2);
  F.sweepOk=true;
  F.lift=Math.max(0,(F.lift||0)-dt);
  if(F.sanct?.flight(dt,_last,swept))return;
  if(F.vales.flight(dt,_last,swept))_seg.subVectors(H.pos,_last);
  for(const b of defs){
   if(b.cutT>0||b.absT>0)continue;
   // szybki lot: jeśli odcinek ruchu przeciął planetę, wracamy do punktu wejścia i tam następuje kontakt
   if(swept&&moved>40&&!(b===F.depart&&F.lift>0)){
    const m=sweep(_last.x,_last.y,_last.z,H.pos.x,H.pos.y,H.pos.z,b.ctr.x,b.ctr.y,b.ctr.z);
    if(m<b.R*1.1&&sweepHit.t>0){
     const r=unfinished(b)?b.R*b.size*1.09+12:heightAt(b,T1.copy(_last).addScaledVector(_seg,sweepHit.t).sub(b.ctr).normalize())+1.2;
     const u=m<r?enterBall(_last.x,_last.y,_last.z,H.pos.x,H.pos.y,H.pos.z,b.ctr.x,b.ctr.y,b.ctr.z,r):-1;
     if(u>0)H.pos.copy(_last).addScaledVector(_seg,u)
    }
   }
   const n=V().subVectors(H.pos,b.ctr),d=n.length();if(d>b.R*1.16)continue;
   if(d<.0001)n.copy(up);else n.divideScalar(d);
   if(unfinished(b)){
    const shell=b.R*b.size*1.09+12;
    if(d<shell){H.pos.copy(b.ctr).addScaledVector(n,shell);H.gv.addScaledVector(n,Math.max(0,-H.gv.dot(n)))}
    continue
   }
   const surface=stand(b,n),alt=d-surface;
   if(b===near)F.alt=alt;
   const vin=-H.gv.dot(n)-fwd.dot(n)*H.spd;
   if(b===F.depart&&F.lift>0&&vin<0)continue;
   if(alt<230&&alt>1.5&&vin>0&&H.boost<.15&&F.megaT<=0){
     const cap=Math.sqrt(26*26+2*130*alt);
     H.gv.addScaledVector(n,Math.max(0,vin-cap)*(1-Math.exp(-h*12)))
   }
   if(alt<=1.5){H.pos.copy(b.ctr).addScaledVector(n,surface+1.1);land(b,n);return}
  }
  // horyzont zdarzeń
  let caught=nearBH&&dBH<nearBH.Rcap;
  if(swept&&!caught)for(const b of bhs)if(sweep(_last.x,_last.y,_last.z,H.pos.x,H.pos.y,H.pos.z,b.ctr.x,b.ctr.y,b.ctr.z)<b.Rcap){caught=true;break}
  _last.copy(H.pos);
  if(caught&&!S.over){H.inv=0;burst(H.pos,40,200,.8,6,0xffe0a0);hurt(999)}
  // spaghettyfikacja
  const k=nearBH?lerp(.3,1,sm(nearBH.Rs*1.0,nearBH.Rs*2.6,dBH)):1;heroRoot.scale.setScalar(G.hscale*k);
  for(const be of beasts)beastUpdate(be,dt);
  LUNGE.step();
};
const _bs=()=>{for(const be of beasts)if(F.landed)beastUpdate(be,.016)};
// GODLIKE/COMBAT: pocisk sprawdza cały odcinek lotu w tym samym rozwiązaniu co celownik (F.aim.cast); amount w punktach (motion/damage.js)
const _shD=V();
F.shotHit=(p,r,prev=p,amount=F.damage.POWER.bolt,type='bolt',id=0)=>{
 _shD.subVectors(p,prev);const len=_shD.length();if(len)_shD.divideScalar(len);else _shD.set(0,0,1);
 const h=F.aim.cast(prev,_shD,Math.max(len,.01),r);const q=h?h.point.clone():p;
 if(F.sanct?.strike(prev,q,r))return true; // osłona sanktuarium zatrzymuje pocisk tylko wtedy, gdy stoi przed trafionym celem
 if(!h)return false;const o=h.o,k=h.kind;if(p!==prev)p.copy(q);
 if(k==='rock')G.astBreak(h.i,0);
 else if(k==='hole');
 else if(k==='planet'||k==='wall'||k==='structure'){burst(q,16,120,.6,5,k==='planet'&&o?o.atm:0xffc48a);if(k==='structure')F.structure.hit(q,6,.8*amount,{core:6})}
 else F.damage.apply(o,{amount,type,point:q,dir:_shD,id});
 return true};
F.lockT=test=>{
  for(const e of tgtsShips())if(available(e)&&!e.noLock)test(e.m.position,FS.rad(e)*.9,'ship',e);
  for(const o of F.life?.zone?.sky.actors||[])if(o.hostile&&o.hp>0&&o.m.visible&&F.life.zone.root.visible)test(o.world,8,'hunter',o);
  for(const be of beasts)if(be.state!=='hidden'&&be.state!=='dead'&&be.state!=='tamed'&&be.sc>.5)test(be.pos,be.L*.3,be.angry||be.boss?'head':'peace',be)};

/* --- HUD: markery, podpowiedzi --- */
const hud=$('hud'),box=document.createElement('div');box.style.cssText='position:absolute;inset:0;pointer-events:none';hud.appendChild(box);
const mk=(t,col)=>{const d=document.createElement('div');d.className='ink';d.style.cssText='position:absolute;left:0;top:0;font-size:10.5px;letter-spacing:.06em;color:'+col+';text-align:center;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none';d.innerHTML='<div style="font-size:12px;line-height:1">◆</div><div class="n" style="opacity:.85"></div>';box.appendChild(d);return d};
const targets=[...defs.map(b=>({o:b,el:mk(0,'#8fe6ff'),pos:b.ctr,name:b.n})),...bhs.map(b=>({o:b,el:mk(0,'#ff8ad8'),pos:b.ctr,name:'CZARNA DZIURA · '+b.n}))];
const pr=document.createElement('div');pr.className='ink';pr.style.cssText='position:absolute;left:50%;bottom:96px;transform:translateX(-50%);text-align:center;font-size:13px;color:#ffe08a;line-height:1.7;white-space:nowrap';box.appendChild(pr);F.prompt=pr;
const warn=document.createElement('div');warn.className='ink';warn.style.cssText='position:absolute;left:50%;top:150px;transform:translateX(-50%);font-size:22px;color:#ff4a6a;opacity:0;transition:opacity .2s';box.appendChild(warn);
$('help').innerHTML='<b>MYSZ</b> kamera · <b>WASD</b> ruch · <b>PPM</b> celuj · <b>LPM</b> cięcie / strzał (przytrzymaj: Solar Cut) · <b>KÓŁKO</b> broń · <b>H</b> pomoc · <b>SPACJA</b> skok (przytrzymaj: mega skok; w locie zawis) · <b>SHIFT</b> dopalacz · <b>Q</b> Stellar Light · <b>E</b> start · <b>M</b> mapa · <b>TAB</b> mrugnięcie na orbitę (celuj w planetę) · <b>F8</b> wyciszenie';
const _p=V(),hint=hints(G,F,{nearChief,nearRefugee});F.hint=hint;
F.hud=function(dt){
  bendU.uT.value=S.t;lens.uniforms.uR.value.fill(0);
  for(const b of bhs){b.disk.material.uniforms.uT.value=S.t;b.halo.material.uniforms.uT.value=S.t;b.halo.lookAt(camera.position);b.pr.rotation.set(Math.PI/2,0,0)}
  // soczewka
  const asp=innerWidth/innerHeight,th=Math.tan(camera.fov*Math.PI/360);let i=0;
  lens.uniforms.uS.value.fill(0);
  for(const b of bhs){if(i>1)break;_p.copy(b.ctr).project(camera);const d=camera.position.distanceTo(b.ctr);let R=0;
    // promień Einsteina 1.15 Rs: wnętrze pierścienia próbkuje czarną kulę (cień), dysk owija się wokół cienia
    if(_p.z<1&&d>b.Rs*1.2&&d<b.Rs*40&&b.g.visible){R=Math.min(.3,(b.Rs*1.15)/(2*th*d)*clamp(1.6-d/(b.Rs*40),0,1));lens.uniforms.uC.value[i].set(_p.x*.5+.5,_p.y*.5+.5)}
    lens.uniforms.uR.value[i]=R;i++}
  {const r=F.rift;let R=0;if(r){_p.copy(r.pos).project(camera);const d=camera.position.distanceTo(r.pos);if(_p.z<1&&d>r.r*.3){R=Math.min(.3,r.r*.5/(2*th*d))*r.k;lens.uniforms.uC.value[2].set(_p.x*.5+.5,_p.y*.5+.5);lens.uniforms.uS.value[2]=r.swirl}}lens.uniforms.uR.value[2]=R}
  lens.uniforms.uAsp.value=asp;lens.enabled=!lens.off&&lens.uniforms.uR.value.some(r=>r>0); // bez czarnej dziury w kadrze przebieg nic nie zmienia, więc go nie ma
  // markery
  const camP=camera.position;
  for(const t of targets){if(t.o?.consumed){t.el.style.opacity=0;continue}const d=H.pos.distanceTo(t.pos);_p.copy(t.pos).project(camera);let x=_p.x,y=_p.y;const behind=_p.z>1;if(behind){x=-x;y=-y}
    const m=.8;let off=false;if(Math.abs(x)>m||Math.abs(y)>m||behind){off=true;const k=Math.max(Math.abs(x),Math.abs(y))||1;x=x/k*m;y=y/k*m*.88}
    t.el.style.transform='translate('+((x*.5+.5)*innerWidth)+'px,'+((-y*.5+.5)*innerHeight)+'px) translate(-50%,-50%)';
    const far=d>(t.o.Rs?t.o.Rs*14:t.o.R*4);{const fade=clamp(1.15-d/45000,.35,.85),mine=F.landed&&F.gb===t.o,nearOnly=t.sec&&d>11000,hid=(!off||F.landed)&&mkHidden(t,camP);const op=((off||far)&&!mine&&!nearOnly&&!hid&&!F.boss)?(off?fade*.8:fade):0;t.el.style.opacity=op;t._sx=(x*.5+.5)*innerWidth;t._sy=(-y*.5+.5)*innerHeight;t._d=d;t._on=op>0&&!off;if(t._off!==off){t._off=off;t.el.dataset.off=off?1:''}}setText(t.nEl??=t.el.querySelector('.n'),t.name+' · '+Math.round(d/10)+' km')}
  for(const t of targets)if(t.sec&&!t.keep)t.el.style.opacity=0;
  mkDeclutter(targets);
  // podpowiedzi: tylko to, co można teraz zrobić (motion/hints.js)
  let txt=hint.text(dt||0);
  const tb=beasts.find(b=>b.trust>0&&b.state!=='tamed'&&!b.angry);if(tb&&!F.landed)txt+=(txt?'<br>':'')+'<span style="color:#e8d0ff">Zaufanie bestii: '+Math.round(tb.trust*100)+'%</span>';
  if(hint.stellar()&&!F.talk)txt+=(txt?'<br>':'')+'<span style="color:#fff;opacity:.8">'+hint.key('KeyQ')+' · Duch Słońca</span> <span style="display:inline-block;width:90px;height:7px;background:#000;border:1px solid #000;box-shadow:0 0 0 1px #ffe08a;vertical-align:middle"><i style="display:block;height:100%;width:'+Math.round(F.sl)+'%;background:#ffe9a0"></i></span>';
  if(pr._html!==txt){pr._html=txt;pr.innerHTML=txt;pr._h=txt?pr.offsetHeight:0}
  let w=0;if(F.nearBH){const r=F.dBH/F.nearBH.Rs;if(r<9)w=r<3.2?1:.6;setText(warn,r<3.2?'POLE GRAWITACYJNE · ZAWRÓĆ ALBO ODPAL SHIFT':'CZARNA DZIURA W ZASIĘGU');warn.style.opacity=w}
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
{const A=defs[0].ctr,B=defs[1].ctr,C=defs[2].ctr;const edge=(from,b)=>{const d=from.clone().sub(b.ctr).normalize();return b.ctr.clone().addScaledVector(d,b.R*1.35)};
  /* szlak przyspieszaczy: od startu na skraj atmosfery planety, potem między planetami (punkty poza bryłami planet) */
  for(const [p,q] of [[V(0,150,300),edge(V(0,150,300),defs[0])],[edge(B,defs[0]),edge(A,defs[1])],[edge(C,defs[0]),edge(A,defs[2])]]){for(let i=1;i<=5;i++){const t=i/6;const pos=p.clone().lerp(q,t);pos.y+=Math.sin(t*3.14)*260;addPK(pos,i%2?'speed':'qi')}}}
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
  if(buffEl._html!==h){buffEl._html=h;buffEl.innerHTML=h}
  TITAN_PK();S.spdMul=(S.buffs.speed?1.5:1)*(S.buffs.titan?1.5:1);if(!S.buffs.titan)S.stk=0;S.growT=S.buffs.titan?1+.45*(S.stk||1):1;if(S.buffs.titan)S.hp=Math.min(100,S.hp+4*dt);S.multi=S.buffs.multi?1:0;if(S.buffs.shield)H.inv=Math.max(H.inv,.3);}
F.pk=pkUpdate;

/* --- SEKTORY: prawdziwe gwiazdozbiory w ich prawdziwych kierunkach, statki żeglują po liniach, dryfujące wraki do zacumowania --- */
if(window.__skyCon)window.__skyCon.forEach(o=>o.visible=false);
const SR=24000,DEG=Math.PI/180;
const dirRA=(ra,dec)=>{const a=ra*15*DEG,d=dec*DEG;return V(Math.cos(d)*Math.cos(a),Math.sin(d),-Math.cos(d)*Math.sin(a)).multiplyScalar(SR)};
const gtex=(()=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);
  let g=x.createRadialGradient(0,0,0,0,0,N/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.035,'rgba(255,255,255,1)');g.addColorStop(.09,'rgba(255,255,255,.55)');g.addColorStop(.22,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-N/2,-N/2,N,N);
  const spike=(ang,L,w,al)=>{x.save();x.rotate(ang);const gg=x.createLinearGradient(-L,0,L,0);gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(.5,'rgba(255,255,255,'+al+')');gg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gg;x.beginPath();x.moveTo(-L,0);x.lineTo(0,-w);x.lineTo(L,0);x.lineTo(0,w);x.closePath();x.fill();x.restore()};
  spike(0,N*.48,2.6,.95);spike(Math.PI/2,N*.48,2.6,.95);spike(Math.PI/4,N*.26,1.6,.5);spike(-Math.PI/4,N*.26,1.6,.5);
  return new THREE.CanvasTexture(c)})();
const conG=new THREE.Group();scene.add(conG);
const stime={value:0};
const YA=V(0,0,1);
for(const c of CON){
  c.pts=c.s.map(s=>dirRA(s[0],s[1]));c.ctr=V();c.pts.forEach(p=>c.ctr.add(p));c.ctr.multiplyScalar(1/c.pts.length);
  constellation(conG,c,stime);
  // polilinia dla statków
  c.path=c.p.map(i=>c.pts[i]);{const np=[c.path[0].clone()];for(let i=1;i<c.path.length;i++){const a=c.path[i-1],b=c.path[i],n=Math.max(1,Math.ceil(a.distanceTo(b)/500));for(let k=1;k<=n;k++)np.push(a.clone().lerp(b,k/n))}for(const p of np)for(const d of defs){if(d.made)continue;const cc=V(d.c[0],d.c[1],d.c[2]),r=d.R*1.12+300,v=p.clone().sub(cc),l=v.length();if(l<r)p.copy(cc).addScaledVector(v.multiplyScalar(1/(l||1)),r)}c.path=np}c.len=[0];for(let i=1;i<c.path.length;i++)c.len.push(c.len[i-1]+c.path[i].distanceTo(c.path[i-1]));c.L=c.len[c.len.length-1];
}
function pathAt(c,u,out,tan){let d=u;const L=c.L,k=d%(2*L);d=k<L?k:2*L-k;const fw=k<L?1:-1;let i=1;while(i<c.len.length-1&&c.len[i]<d)i++;const t=(d-c.len[i-1])/(c.len[i]-c.len[i-1]||1);out.copy(c.path[i-1]).lerp(c.path[i],t);tan.copy(c.path[i]).sub(c.path[i-1]).normalize().multiplyScalar(fw)}
let shipSrc=null;
function mkShip(sc){const c=shipSrc.clone(true);c.rotation.y=-Math.PI/2;c.traverse(o=>{if(o.isMesh)o.frustumCulled=false});const m=new THREE.Group();m.add(c);m.scale.setScalar(sc);m.userData.hull=c;scene.add(m);return m}
gl.load('assets/skyjunk.glb',g=>{shipSrc=g.scene;shipSrc.traverse(o=>{if(o.isMesh)relief(o.material,{amp:.003})});
  for(const c of CON){const n=c.L>5000?3:2;for(let k=0;k<n;k++)ships.push({c,m:mkShip(rnd(170,230)),u:rnd(0,2*c.L),v:rnd(230,330)})}
  [[1900,250,-1500],[-2300,400,900],[900,-600,-2900],[3500,900,1300],[-4200,-300,3000],[3080,2100,-6300],[-1740,1020,-4715],[600,500,2600]].forEach(p=>{const m=mkShip(105);m.position.set(...p);derel.push({m,home:m.position.clone(),vel:V(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).normalize().multiplyScalar(rnd(7,13)),spin:rnd(.03,.07)*(Math.random()<.5?-1:1)})})},undefined,e=>console.error('skyjunk',e));
const _tn=V(),_pp=V(),_so=new THREE.Object3D(),_sa=V(),_sb=V(),_sc=V(),_sv=V(),_sf=V(),_sf0=V(),_upw=V(0,1,0);
const DOCKH=.55;
// trasa statku mija strażnika łukiem: nie przecina go i nie spycha bohatera, który przy nim stoi (sanktuaria mają własny F.sanct.detour)
function passKeepers(p,fw,hr){for(const b of F.beings){if(b.sanct)continue;const R0=b.d.h*1.4+160+hr,A=R0*3;T1.copy(p).sub(b.g.position);const a=T1.dot(fw);if(Math.abs(a)>=A)continue;
  T1.addScaledVector(fw,-a);const l=T1.length();if(l>=R0)continue;if(l<1)T1.set(-fw.z,.6,fw.x);const w=1-(a/A)**2;p.addScaledVector(T1,(R0*1.05-l)*w*w/T1.length())}}
// na zakrętach i końcach trasy statek ścina róg: burta ślizga się po kuli wokół strażnika
function keepShell(p,hr,n){for(const b of F.beings){if(b.sanct)continue;const R=b.d.h*1.25+80+hr;n.copy(p).sub(b.g.position);const l=n.length();if(l>=R||l<1)continue;n.multiplyScalar(1/l);p.addScaledVector(n,R-l);return true}return false}
function keepOut(s){if(keepShell(s.pos,s.hr||230,T1)){const vn=s.vel.dot(T1);if(vn<0)s.vel.addScaledVector(T1,-vn)}}

function nearDerel(){let best=null,bd=1e9;for(const d of tgtsShips()){if(!d.m.visible||d.dying>0||d.dead>0||d.suck>0)continue;const q=d.m.position.distanceTo(H.pos)-FS.rad(d)*.9;if(q<bd){bd=q;best=d}}return bd<130&&H.spd<(ships.includes(best)?420:260)?best:null}
function tryDock(){const d=nearDerel();if(!d)return;F.dock=d;F.act='Walking';F.ts=.05;ring.visible=false;H.gv.set(0,0,0);H.spd=0;ships.includes(d)?msg('Zacumowano na statku','Płyniesz po konstelacji — odpocznij'):msg('Zacumowano','Wrak dryfuje przez galaktykę — odpocznij');SFX.win()}
function undock(){const d=F.dock;if(!d)return;F.dock=null;ring.visible=true;T1.set(0,1,0).applyQuaternion(H.q);H.pos.addScaledVector(T1,60);H.spd=160;H.gv.set(0,0,0);burst(H.pos,20,80,.8,6,0xffe08a)}
function dockUpdate(dt){const d=F.dock;H.pos.copy(d.m.position);H.pos.y+=d.m.scale.y*DOCKH;
  _tn.set(0,0,1).applyQuaternion(H.q);H.q.setFromAxisAngle(YA.set(0,1,0),Math.atan2(_tn.x,_tn.z));YA.set(0,0,1);H.spd=0;H.gv.set(0,0,0);
  S.hp=Math.min(100,S.hp+7*dt);F.sl=Math.min(100,F.sl+10*dt)}
F.sector=null;F.derel=derel;F.ships=ships;F.mkShip=mkShip;F.shipSrc=()=>shipSrc;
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
  be.R=R;const own=LAYOUTS[d.id];if(!own){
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
  Q.traverse(o=>{if(o.isMesh)o.frustumCulled=true})}
  const sg=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:tint,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.35}));sg.material.opacity=own?.05:.14;sg.scale.setScalar(R*2.4);sg.position.y=h*.3;Q.add(sg);const ssp=be.c.sps&&be.c.sps[d.star];if(ssp){ssp.scale.setScalar(R*1.5);ssp.material.opacity=own?0:.35}}
const beingG=new THREE.Group();scene.add(beingG);F.beings=[];
for(const c of CON){const d=BEINGS[c.en];if(!d)continue;
  const g=new THREE.Group();g.position.copy(c.pts[d.star]);scene.add(g);
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:new THREE.Color(d.tint),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));aura.scale.setScalar(d.h*2.6);g.add(aura);
  const be={c,d,g,aura,m:null,line:0,quests:[],shop:d.shopSlot?[]:null,rep:0,ally:false,met:false};
  F.beings.push(be);
  const pv=new THREE.Group();g.add(pv);be.pv=pv;buildQuarters(be);
  // siedziba nie może leżeć w planecie (po powiększeniu planet punkt gwiazdy Oriona wypadł 4268 j. pod powierzchnią ZIELONEJ): wypchnij radialnie nad atmosferę
  for(const pl of defs){const dv=g.position.clone().sub(pl.ctr),dd=dv.length(),need=pl.R*1.1+be.R*2;if(dd<need){if(dd<1e-3)dv.set(0,1,0);g.position.copy(pl.ctr).addScaledVector(dv.normalize(),need);be.lifted={from:pl.n,by:Math.round(need-dd),up:dv.clone()}}}
  gl.load('assets/forge/guardians/'+d.id+'.glb',gt=>{const m=gt.scene;be.actor=guardian(gt,d.id);m.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.frustumCulled=false;if(o.material){o.material.emissive=new THREE.Color(d.tint);o.material.emissiveMap=o.material.map||null;o.material.emissiveIntensity=.22;relief(o.material)}}});
    const w=new THREE.Group();w.add(m);be.actor.mount(w,m);pv.add(w);be.m=w;aura.scale.setScalar(d.h*1.5);aura.material.opacity=.25},undefined,e=>console.error(d.id,e));
  if(be.lifted)g.quaternion.setFromUnitVectors(V(0,1,0),be.lifted.up);else g.lookAt(0,g.position.y,0)}
// SANKTUARIUM (motion/sanctuary.js): miejsce strażnika, po którym się chodzi
F.sanct=sanctuaries(G,F,{land,sparks:()=>sparks,fizzle:s=>{sparkBoom(s);dropSpk(s);const i=sparks.indexOf(s);if(i>=0)sparks.splice(i,1)},
  beam:()=>{const z=W.lz,m=F.solar?.beam;if(!z?.len||!m?.visible)return null;const d=V(1,0,0).applyQuaternion(m.quaternion).multiplyScalar(z.len/2);return [m.position.clone().sub(d),m.position.clone().add(d)]},bark:(b,t)=>{if(b.bub&&!F.talk){b.bub.innerHTML='<span class="n">'+b.d.name.split(',')[0]+'</span>'+t;b.bubT=5}},
  mark:(name,pos,s)=>{const o={R:260,consumed:false},m={o,el:mk(0,'#ffe08a'),pos,name};targets.push(m);return m}});

// ===== ROZMOWY: dymki, głosy, drzewka dialogowe =====
(()=>{const st=document.createElement('style');st.textContent=`
/* RING: napis filmowy przy dolnej krawędzi; kadr (motion/talk.js) liczy wolną część ekranu z wysokości .box */
#dlg{position:fixed;left:0;right:0;bottom:0;z-index:25;display:none;font-family:inherit;color:#fff}
#dlg.on{display:block}
#dlg .box{--m:max(28px,calc((100vw - 1160px)/2));position:relative;background:linear-gradient(180deg,#0c082000,#0c0820c8 20px,#0c0820ee 60%,#0c0820f7);padding:20px var(--m) calc(14px + env(safe-area-inset-bottom,0px))}
#dlg .hd{display:flex;align-items:baseline;gap:14px;white-space:nowrap}
#dlg .nm{font-size:20px;color:#ffc928;-webkit-text-stroke:3px #000;paint-order:stroke fill;letter-spacing:.03em}
#dlg .ti{font-size:12px;color:#c6b8ff;letter-spacing:.12em;text-transform:uppercase}
#dlg .hq{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;font-size:14px;color:#9fe6ff;font-style:italic}
#dlg .tx{font-size:20px;line-height:1.36;margin-top:3px;text-shadow:0 1px 3px #000,1px 1px 0 #000}
#dlg .op{display:grid;grid-template-columns:repeat(var(--c,1),minmax(0,1fr));gap:8px 10px;margin-top:9px}
#dlg .op div{cursor:pointer;display:flex;align-items:center;background:#ffc928;color:#000;border:2px solid #000;box-shadow:3px 3px 0 #000;padding:6px 10px;font-size:15px;line-height:1.2}
#dlg .op div:hover{background:#fff1a8}
#dlg .op b{flex:none;background:#000;color:#ffc928;width:22px;line-height:20px;text-align:center;margin-right:9px}
#dlg .hint{position:absolute;right:var(--m);bottom:100%;font-size:11px;color:#d5ccff;text-shadow:0 1px 2px #000,0 0 4px #000}
/* w rozmowie zostają cel zadania i komunikaty (małe, w rogu, nie na twarzy); reszta HUD wraca po niej */
body.talking #hud>*:not(#msg){opacity:0!important;transition:opacity .25s}
body.talking #msg{left:max(20px,2.2vw);right:auto;top:9%;max-width:30vw;text-align:left;font-size:clamp(13px,1.5vw,22px);-webkit-text-stroke:2px #000;transform:none}body.talking #msg small{font-size:.62em;margin-top:3px;letter-spacing:.08em}
.bub{position:fixed;z-index:20;max-width:300px;padding:9px 14px;background:#fffbe8;color:#111;border:3px solid #000;border-radius:14px;font-size:15px;line-height:1.3;box-shadow:4px 4px 0 #000;pointer-events:none;opacity:0;transition:opacity .25s;transform:translate(-50%,-100%)}
.bub::after{content:'';position:absolute;left:50%;bottom:-14px;margin-left:-8px;border:8px solid transparent;border-top:12px solid #000}
.bub.h{background:#d6f4ff}
.bub .n{display:block;font-size:11px;letter-spacing:.12em;color:#8a5a00;margin-bottom:2px;text-transform:uppercase}
.bub.on{opacity:1}
@media (max-width:760px),(max-height:520px){#dlg .box{--m:max(16px,env(safe-area-inset-left,0px));padding-top:12px;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}#dlg .hd{gap:9px}#dlg .nm{font-size:15px}#dlg .ti{font-size:10px}#dlg .hq{font-size:12px}#dlg .tx{font-size:14px;line-height:1.28;margin-top:1px}#dlg .op{gap:6px 7px;margin-top:6px}#dlg .op div{padding:6px 8px;font-size:12.5px;line-height:1.15;min-height:36px;box-sizing:border-box}#dlg .op b{width:19px;line-height:18px;margin-right:7px}#dlg .hint{display:none}.bub{max-width:210px;font-size:13px;padding:7px 10px}}
`;document.head.appendChild(st)})();
const dlgEl=document.createElement('div');dlgEl.id='dlg';dlgEl.innerHTML='<div class="box"><div class="hd"><div class="nm"></div><div class="ti"></div><div class="hq"></div></div><div class="tx"></div><div class="op"></div><div class="hint">klawisze 1–5 wybór · spacja pomija pisanie · Esc / T kończy</div></div>';document.body.appendChild(dlgEl);
const dq=s=>dlgEl.querySelector(s);
// RING: okno od razu ma docelową wysokość (pełny tekst i odpowiedzi), więc kadr i napis nie skaczą w trakcie pisania
function dlgCols(n){return innerWidth<620?1:n<=3?Math.max(1,n):n===4?2:3}
function dlgOps(n,pick){const op=dq('.op');op.innerHTML='';op.style.setProperty('--c',dlgCols(n.o.length));n.o.forEach((o,k)=>{const d=document.createElement('div');d.innerHTML='<b>'+(k+1)+'</b><span>'+o[0]+'</span>';if(pick)d.onclick=()=>pick(k);op.appendChild(d)})}
function dlgFit(n){const tx=dq('.tx'),op=dq('.op');tx.style.minHeight=op.style.minHeight='';tx.textContent=n.t;dlgOps(n);const a=tx.offsetHeight,b=op.offsetHeight;tx.style.minHeight=a+'px';op.style.minHeight=b+'px';tx.textContent='';op.innerHTML=''}
let dlgTop=null,dlgTopT=0;const dlgBoxTop=()=>{const t=performance.now();if(dlgTop===null||t-dlgTopT>200){dlgTopT=t;dlgTop=dq('.box').getBoundingClientRect().top}return dlgTop};
addEventListener('resize',()=>{dlgTop=null;if(!curNode)return;const live=dq('.tx').textContent;dlgFit(curNode.n);dq('.tx').textContent=live;if(typed)dlgOps(curNode.n,choose)});
const bubLayer=document.createElement('div');document.body.appendChild(bubLayer);
const heroBub=document.createElement('div');heroBub.className='bub h';bubLayer.appendChild(heroBub);let heroBubT=0;
function say(txt,t){heroBub.innerHTML='<span class="n">Meridian</span>'+txt;heroBub.classList.add('on');heroBubT=t||3}
F.talk=null;F.say=say;
const vAud={};function playVoice(id){try{const a=vAud[id]||(vAud[id]=new Audio('assets/voice/'+id+'.mp3'));a.muted=!G.AU.on;a.volume=F.vol.v;{const b=F.beings.find(x=>x.d.id===id);if(b?.g)window.__MS?.spatial?.voice(a,b.g.getWorldPosition(V()))}a.currentTime=0;a.play().catch(()=>{})}catch(e){}}
let typeTm=null,curNode=null,typed=false;
function showNode(b,key,heroLine){const D=DLG[b.d.id];if(!D)return;const n=D.tree[key];curNode={b,key,n,line:heroLine};
  dq('.hq').textContent=heroLine?'„'+heroLine+'”':'';
  dlgFit(n);dlgTop=null;typed=false;const tx=dq('.tx');let i=0;const full=n.t;clearInterval(typeTm);
  typeTm=setInterval(()=>{i+=2;tx.textContent=full.slice(0,i);if(i>=full.length)finishType()},26);
  function finishType(){clearInterval(typeTm);tx.textContent=full;typed=true;dlgOps(n,choose)}
  curNode.finish=finishType;SFX.shot&&0}
function choose(k){if(!curNode||!typed)return;const {b,n}=curNode,o=n.o[k];if(!o)return;
  if(o[2]){b.seen=b.seen||{};const sk=curNode.key+'#'+k;if(!b.seen[sk]){b.seen[sk]=1;b.rep+=o[2];if(b.rep>=3&&!b.ally){b.ally=true;setTimeout(()=>{msg('SOJUSZNIK',b.d.name);SFX.win&&SFX.win();flash(.25,'#ffe7a0')},700)}}}
  updHead(b);F.save();
  if(o[1]&&o[1].startsWith('__story:')){closeTalk();chron(F.story.onEvent('dialogue_choice',{who:b.d.id,choice:o[1].slice(8)}));return}
  if(o[1]&&o[1].startsWith('__saga:')){F.saga.choose(o[1].slice(7));return}
  if(o[1]&&o[1].startsWith('__cons:')){consChoice(b,o[1].slice(7));return}
  if(o[1]==='__a'){startQuest(b);closeTalk();say(o[0],2.6);F.save();return}
  if(o[1]==='__r'){claimQuest(b);closeTalk();return}
  if(o[1]==='__q'){showNode(b,questNode(b),o[0]);return}
  if(o[1]==='__shop'){showNode(b,shopNode(b,''),o[0]);return}
  if(o[1]&&o[1].startsWith('__buy')){const r=buyItem(b,+o[1].slice(5));showNode(b,shopNode(b,r),o[0]);return}
  if(!o[1]){closeTalk();say(o[0],2.6);return}
  showNode(b,o[1],o[0])}
function updHead(b){dq('.nm').textContent=b.d.name+(b.ally?'  ★ sojusznik':'');dq('.ti').textContent=b.d.title+(b.virt?'':'  ·  zażyłość '+'●'.repeat(Math.min(b.rep,5))+'○'.repeat(Math.max(0,5-b.rep)))}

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
const introOff=()=>{if(/POROZMAWIAJ/i.test($('msg').textContent))msg(null)}; // RING: tytuł strażnika nie zostaje na jego twarzy
function openTalk(b){if(F.saga?.being(b))return;if(F.story.wantsTalk(b.d.id)){const c=F.story.onEvent('talk',{who:b.d.id});if(c.length){playVoice(b.d.id);b.greeted=true;if(b.bub)b.bub.classList.remove('on');chron(c);return}}
  if(!DLG[b.d.id])return;introOff();F.talk=b;b.met=true;dlgEl.classList.add('on');updHead(b);showNode(b,b.ally?questNode(b):'start','');b.greeted=true;playVoice(b.d.id);if(b.bub)b.bub.classList.remove('on')}
function closeTalk(){F.talk=null;dlgEl.classList.remove('on');clearInterval(typeTm);curNode=null}
/* --- CHRONICLE: polecenia fabuły, konsekwencje, obserwatory pamięci --- */
function chron(cmds){for(const c of cmds||[])switch(c.type){
  case 'dialog':storyDialog(c);break;
  case 'objective':F.storyObj=c;break;
  case 'clearObjective':F.storyObj=null;break;
  case 'startEcho':if(!F.echoes.active)F.echoes.start(c.i);break;
  case 'forceRaid':{const ri=F.eco.raids.findIndex(r=>r.state==='wait');const r=ri<0?null:F.eco.forceRaid(ri,c.convoy),cv=F.eco.convoys[c.convoy];
    if(r){r.hold=150;r.story=true}F.storyRaid=r&&cv?{r,cv,lost:F.eco.stats.lost,rescued:cv.rescued}:null;
    chron(F.story.onEvent(F.storyRaid?'raid_started':'raid_failed',{convoy:c.convoy}));break}
  case 'reward':if(c.res)F.res+=c.res;
    if(c.rep){const b=F.beings.find(x=>x.d.id===c.rep.who);if(b){b.rep+=c.rep.add;if(b.rep>=3&&!b.ally){b.ally=true;msg('SOJUSZNIK',b.d.name)}}}
    if(c.sl)F.sl=c.sl;if(c.light)S.buffs.light=Math.max(S.buffs.light||0,c.light);F.save();break;
  case 'memory':F.memory.record(c.kind,c.data);break;
  case 'say':say(c.text,c.t);break;
  case 'msg':case 'chapter':msg(c.title,c.sub);break;
}}
function storyDialog(c){
  let b;
  if(c.who==='orion'){b=F.beings.find(x=>x.d.id==='orion');if(!b)return;Object.assign(DLG.orion.tree,c.tree)}
  else{DLG[c.who]={greet:'',barks:[],tree:c.tree};
    b=F.storyNpc[c.who]||(F.storyNpc[c.who]={d:{id:c.who},rep:0,ally:false,met:true,seen:{},virt:true});b.d.name=c.name;b.d.title=c.title}
  introOff();F.talk=b;b.met=true;dlgEl.classList.add('on');updHead(b);showNode(b,c.node,'')}
F.chron=chron;F.storyDialog=storyDialog;F.DLG=DLG;
function nearChief(){const z=F.life.zone,ch=z?.people?.[0];return !!(F.landed&&F.landed.eco&&z?.site&&ch?.world&&ch.world.distanceTo(H.pos)<19)}
function siteKey(){return F.landed.n+'/'+F.life.zone.site.id}
function nearRefugee(){const rf=F.refugee;if(!rf||rf.done)return null;for(const u of rf.cv.units)if(!(u.dead>0)&&u.m.position.distanceTo(H.pos)<600)return rf;return null}
function consChoice(b,act){
  if(act==='seeds'){closeTalk();F.life.interact();return}
  if(act==='defend'){closeTalk();F.life.zone?.defend();return}
  if(act==='refugee_escort'){const rf=F.refugee;closeTalk();if(rf&&!rf.done){F.consObj={id:'cons.escort',text:'Odprowadź konwój ocalałych na '+rf.r.to,target:{kind:'convoy',i:rf.cv.i}};say('Lećcie. Jestem przy was.',2.4)}return}
  if(act.startsWith('buy:')){const g=F.gratNow,sv=g&&g.services.find(s=>s.id===act.slice(4));if(!sv){closeTalk();return}
    let t;if(F.res<sv.cost)t='Brakuje ci materii. Masz '+Math.floor(F.res)+', a trzeba '+sv.cost+'.';
    else{F.res-=sv.cost;if(sv.id==='repair')S.hp=100;else{F.sl=100;S.buffs.light=Math.max(S.buffs.light||0,40)}SFX.seal&&SFX.seal();F.save();t='Zrobione. Zostało ci '+Math.floor(F.res)+' materii.'}
    DLG[b.d.id].tree.__cons={t,o:DLG[b.d.id].tree.start.o};showNode(b,'__cons','');return}
  closeTalk()}
function chronPlanetGone(b,how){
  const id=b.made?b.memId:b.n;if(!id)return;
  const inhabited=b.made?legacyDestroyedKind(F.memory,id).inhabited:!!(b.eco&&b.sites?.length);
  F.memory.record('planet_destroyed',{planet:id,inhabited,x:{how}});F.saga?.gone(b,inhabited)}
function storyTarget(tg){if(!tg)return null;
  if(tg.kind==='being'){const b=F.beings.find(x=>x.d.id===tg.who);return b&&b.g.position}
  if(tg.kind==='convoy'){const cv=F.eco.convoys[tg.i];return cv&&cv.pos}
  if(tg.kind==='planet'){const b=F.life.worlds.find(w=>w.n===tg.name);return b&&b.ctr}
  if(tg.kind==='blackhole'){let best=null,bd=1e18;for(const h of bhs){const d=h.ctr.distanceToSquared(H.pos);if(d<bd){bd=d;best=h.ctr}}return best}
  return null}
function chronSnap(){F._domPrev=F.dominion.save();F._echoPrev=F.echoes.save();F._killPrev=F.kills|0;F._rescPrev=F.eco.convoys.map(c=>c.rescued);F._pdmgPrev=F.eco.convoys.map(pdmgOf);F._echoRun=null;F._nearChief=false}
const pdmgOf=cv=>cv.units.reduce((s,u)=>s+(u.pDmg||0),0);
F.remains=remains(G,F,{bhs,tpl:()=>beastTpl,clone:skClone,msg,mark:(name,pos)=>{let t=targets.find(x=>x.name===name);if(!t){t={o:{R:260},el:mk(0,'#c9a8ff'),pos:pos.clone(),name,sec:true,keep:true};targets.push(t)}t.pos.copy(pos)},unmark:name=>{const i=targets.findIndex(x=>x.name===name);if(i>=0){targets[i].el.remove();targets.splice(i,1)}}});
function chronWatch(){const M=F.memory;F.remains.update(M);
  const d=F.dominion.save();for(const e of diffDominion(F._domPrev,d))M.record(e.kind,e.data);F._domPrev=d;
  const ec=F.echoes.save();for(const x of diffEchoes(F._echoPrev,ec)){M.record(x.kind,x.data);chron(F.story.onEvent('echo_found',{i:x.data.x.echo}))}F._echoPrev=ec;
  const run=F.echoes.active?F.echoes.active.i:null;if(F._echoRun!=null&&run==null&&!(ec[F._echoRun]>0))chron(F.story.onEvent('echo_failed',{i:F._echoRun}));F._echoRun=run;
  F.eco.convoys.forEach((cv,i)=>{if(cv.rescued>(F._rescPrev[i]|0))M.record('convoy_saved',{id:'convoy:'+i});F._rescPrev[i]=cv.rescued;
    const p=pdmgOf(cv);if(p>(F._pdmgPrev[i]||0))M.record('faction_attacked',{faction:'convoy',x:{convoy:i}});F._pdmgPrev[i]=p});
  const sr=F.storyRaid;if(sr){const ev=sr.cv.rescued>sr.rescued?'convoy_saved':F.eco.stats.lost>sr.lost?'convoy_lost':sr.r.resolved?'raid_over':null;if(ev){F.storyRaid=null;chron(F.story.onEvent(ev,{convoy:sr.cv.i}))}}
  for(;F._killPrev<F.kills;F._killPrev++)chron(F.story.onEvent('enemy_killed'));
  const nc=nearChief();if(nc&&!F._nearChief)chron(F.story.onEvent('settlement_visit',{planet:F.landed.n,site:siteKey()}));F._nearChief=nc;
  // UCHODŹCY
  if(!F.refugee||F.refugee.done){const r=refugees(M);if(r){const cv=F.eco.spawnRefugees?.({from:r.planet,to:r.to,units:3,tag:r.key});if(cv){M.mark(r.key);F.refugee={r,cv,done:false};msg(...r.calls[1].args)}}}
  else{const rf=F.refugee;if(rf.cv.u>=1||rf.cv.dir<0){rf.done=true;F.saga?.arrived(rf,F.consObj?.id==='cons.escort');if(F.consObj?.id==='cons.escort'){const a=refugeeArrived(rf.r);M.record(a.kind,a.data);F.consObj=null;msg('OCALENI DOTARLI','Rozbijają obóz przy osadzie · '+rf.r.to+' 1')}}
    else if(!rf.cv.units.some(u=>!(u.dead>0))){rf.done=true;if(F.consObj?.id==='cons.escort')F.consObj=null}}
  // DZIEDZICTWO
  if(F.mkProp)for(const p of legacy(M)){const b=defs.find(x=>x.memId===p.id);if(!b||!(b.birth>=1)||b.absT>0||p.stage<=(b.legacyApplied||0))continue;if(F.saga?.nameOf(p.id))p.name=F.saga.nameOf(p.id);
    const st=legacyStep(p,b.legacyApplied||0);for(const pr of st.props)F.mkProp(b,pr.kind,V(...pr.dir));
    if(st.msg&&!b.legacyQuiet)msg(...st.msg);b.legacyApplied=st.stage;b.legacyQuiet=false}
  if(!F.echoes.active){const o=F.storyObj||F.consObj,p=storyTarget(o?.target);G.echoRoute?.(p?{p,name:o.text.split(' · ')[0]}:null)}}
function chronFrame(dt){F.memory.tick(dt);chron(F.story.update(dt));F.saga?.update(dt);F.chronT=(F.chronT||0)+dt;if(F.chronT>=.5){F.chronT=0;chronWatch()}}
function chronAfterLoad(){chronSnap();
  for(const p of legacyRestore(F.memory)){const pos=F.grav?.sky.madeAt(p.id,V(...p.pos))||V(...p.pos);if(defs.some(b=>b.absT<=0&&pos.distanceTo(b.ctr)<b.R+MADE_R+500)||defs.some(b=>b.memId===p.id))continue;const b=makePlanet(pos,p.type);b.memId=p.id;b.legacyApplied=0;b.legacyQuiet=true;F.grav?.sky.madeOff(b)}
  chron(F.story.resume())}
addEventListener('keydown',e=>{
  if(F.talk){if(e.code==='Escape'||e.code==='KeyT'){closeTalk();e.stopImmediatePropagation();e.preventDefault();return}
    if(/^Digit[1-5]$/.test(e.code)){choose(+e.code[5]-1);e.stopImmediatePropagation();e.preventDefault();return}
    if(e.code==='Space'&&curNode&&!typed){curNode.finish();e.stopImmediatePropagation();e.preventDefault();return}}
  else if(e.code==='KeyT'&&F.nearB){openTalk(F.nearB);e.stopImmediatePropagation()}
  else if(e.code==='KeyT'&&S.mode==='free'&&nearChief()){const site=siteKey(),g=gratitude(F.memory,site);F.gratNow=g;g.dlg.tree.start.o.unshift(...hint.wardenTasks());storyDialog({who:'chronicle_warden_'+site.replace('/','_'),name:g.warden,title:'Straż osady · '+g.planet+' '+(+site.split('/')[1]+1),node:'start',tree:g.dlg.tree});e.stopImmediatePropagation()}
  else if(e.code==='KeyT'&&S.mode==='free'&&nearRefugee()){const r=F.refugee.r;storyDialog({who:'chronicle_refugee',name:r.speaker.name,title:r.speaker.title,node:'start',tree:r.dlg.tree});e.stopImmediatePropagation()}
  else if(e.code==='KeyT'&&S.mode==='free'&&F.saga?.talk())e.stopImmediatePropagation()
  else if(e.code==='KeyT'&&!e.repeat&&S.mode==='free'&&!paused&&!S.over&&F.sanct.use())e.stopImmediatePropagation()
  // T = jeden klawisz interakcji: także cumowanie i odlot (E działa jak dotąd)
  else if(e.code==='KeyT'&&!e.repeat&&S.mode==='free'&&!paused&&!S.over&&(F.dock||F.canDock&&!F.landed)){if(F.dock)undock();else tryDock();e.stopImmediatePropagation()}},true);
const _bp=new THREE.Vector3();
function projTo(el,pos,dy){camera.updateMatrixWorld();_bp.copy(pos);_bp.y+=dy;_bp.project(camera);if(_bp.z>1||_bp.z<-1){el.classList.remove('on');return false}el.style.left=((_bp.x*.5+.5)*innerWidth)+'px';el.style.top=((-_bp.y*.5+.5)*innerHeight)+'px';return true}
function beingsUpdate(dt){let near=null;
  if(heroBubT>0){heroBubT-=dt;if(heroBubT<=0)heroBub.classList.remove('on');else projTo(heroBub,H.pos,22)}

  for(const b of F.beings){const g=b.g,dd=H.pos.distanceTo(g.position);
    b.pv.position.y=b.sanct?b.sanct.foot:b.d.h*.03; // w sanktuarium stopy stoją na posadzce podium
    if(b.m&&b.actor){
      const offset=H.pos.clone().sub(g.position).applyQuaternion(g.quaternion.clone().invert());
      // kierunek do bohatera; odwrócony strażnik (saga) staje plecami, siedzący na tronie tylko odwraca głowę
      const to=Math.atan2(offset.x,offset.z),target=dd<b.d.h*7?b.snub?(b.actor.turns?to+Math.PI:to>0?-.95:.95):to:0,yaw=b.actor.yaw;b.yaw=yaw;
      const pitch=Math.atan2(offset.y-b.d.h*.79,Math.max(1,Math.hypot(offset.x,offset.z)));
      b.actor.npc(dt,dd/b.d.h,F.talk===b||b.bubT>0,Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw)),pitch,F.talk===b?F.stage?.gesture:'talk') // tułów obraca się krokami w aktorze
    }
    b.aura.material.opacity=sm(.38,1.9,camera.position.distanceTo(b.g.position)/b.d.h)*(b.m?.28:.7)*(b.snub?.2:1)*(b.sanct?.2:1)*(.85+.15*Math.sin(S.t*1.3+b.d.h));
    if(dd<(F.sanct.talkR(b)||Math.max(b.d.h*2.2,170))&&(!near||dd<near.dd))near={b,dd}}
  for(const b of F.beings){if(!b.bub){b.bub=document.createElement('div');b.bub.className='bub';bubLayer.appendChild(b.bub);b.bubT=0;b.barkT=6+Math.random()*8}
    const D=DLG[b.d.id],isNear=near&&near.b===b&&!F.talk;
    if(isNear){b.barkT-=dt;if(!b.greeted){b.greeted=true;b.greetNow=1;playVoice(b.d.id);b.bub.innerHTML='<span class="n">'+b.d.name.split(',')[0]+'</span>'+D.greet;b.bubT=5.5}
      else if(b.barkT<=0&&D){b.barkT=14+Math.random()*12;const bk=D.barks;b.bub.innerHTML='<span class="n">'+b.d.name.split(',')[0]+'</span>'+bk[(Math.random()*bk.length)|0];b.bubT=5}}
    if(b.bubT>0){b.bubT-=dt;if(!isNear&&b.bubT>1.2)b.bubT=1.2}
    if(b.bubT>0&&!F.talk){b.bub.classList.add('on');projTo(b.bub,b.g.position,b.d.h*1.25)}else b.bub.classList.remove('on')}
  const nb=near?near.b:null;
  if(nb&&F.nearB!==nb&&!F.talk){if(!nb.met)msg(nb.d.name,nb.d.title+' · [T] porozmawiaj');else msg(nb.d.name,'[T] porozmawiaj')}
  F.nearB=nb}

/* --- cel gry i finał --- */
const goalEl=document.createElement('div');goalEl.style.cssText='position:fixed;top:clamp(4px,1.5vw,12px);left:50%;transform:translateX(-50%);z-index:20;max-width:88vw;overflow:hidden;text-overflow:ellipsis;font:700 clamp(9px,1.5vw,13px) Inter,system-ui,sans-serif;letter-spacing:.1em;color:#ffe7a0;text-shadow:0 2px 0 #000,0 0 10px #000;background:rgba(10,8,30,.55);border:2px solid #000;border-radius:10px;padding:6px 14px;pointer-events:none;display:none;white-space:nowrap';document.body.appendChild(goalEl);
F.finale=0;let finT=0;
F.hitBeast=hitBeast;
function goalUpdate(dt){if(!F.loaded)loadSave();F.posT=(F.posT||0)+dt;if(F.posT>12&&S.running&&!S.over&&!paused){F.posT=0;F.save()}const n=F.beings.filter(b=>b.ally).length,N=F.beings.length;navUpdate();
  if(F.boss&&F.boss.fin&&!F.boss.p2&&F.boss.hp<=F.boss.max*.5&&F.boss.state!=='dead'){const be=F.boss;be.p2=true;be.rest=.7;be.mats.forEach(m=>{m.emissive&&m.emissive.set(0xffa01a);m.emissiveIntensity=1.5});flash(.6,'#ffb060');S.shake=Math.max(S.shake,1.6);SFX.roar&&SFX.roar();msg('SERCE PUSTKI: FAZA II','Pustka pęka — atakuje szybciej!');
    if(F.perkUrsa){F.perkUrsa=false;S.buffs.shield=20;H.inv=Math.max(H.inv,20);setTimeout(()=>{msg('OSŁONA URSY','Lodowy Niedźwiedź osłania cię przez 20 s');say('Ursa trzyma lód nad nami!',3)},1800)}F.save()}
  F.pace=(F.pace||0)+dt;if(F.pace>10){F.pace=0;F.save()}
  let t;if(F.finale===2)t='';else if(F.finale===1)t='★ FINAŁ: POKONAJ SERCE PUSTKI'+(F.boss&&F.boss.p2?' (FAZA II)':'');else if(F.quest&&!F.quest.done){const q=F.quest,c=qCount(q);let extra='';if(q.type==='nav'&&q.n<3)extra=' · '+Math.round(H.pos.distanceTo(navPts()[q.n]))+' m';t='★ ZADANIE: '+c+'/'+q.need+' '+qLabel(q)+extra+' · sojusznicy '+n+'/'+N}else if(F.quest&&F.quest.done)t='★ ZADANIE WYKONANE: wróć do '+F.quest.b.d.name.split(',')[0];else t='★ CEL: zjednocz konstelacje (T przy postaciach) · sojusznicy '+n+'/'+N;
  {const so=F.storyObj||F.consObj;if(so&&F.finale!==1&&!(F.quest&&!F.quest.done))t='★ '+so.text}
  setText(goalEl,t);goalEl.style.display=t&&!F.talk?'block':'none';
  if(!F.finale&&n>=N&&N>0&&!S.over){finT+=dt;if(finT<.05){msg('KONSTELACJE STOJĄ ZA TOBĄ','Pustka wyczuła zjednoczone światło…');SFX.win&&SFX.win();flash(.4,'#ffe7a0')}
    if(finT>5&&beastTpl&&!F.boss){F.finale=1;const fw=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).setY(0).normalize();const p=H.pos.clone().addScaledVector(fw,1100);summonBoss(p,900);if(F.boss){F.boss.fin=true;F.boss.nm='SERCE PUSTKI';F.boss.hp=F.boss.max=320}msg('SERCE PUSTKI','Ostatnia bitwa o światło')}}}
function victory(){F.finale=2;S.won=true;F.save();const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:150;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(120,90,30,.9),rgba(10,8,30,.96));color:#fff6dc;font-family:Playfair Display,Georgia,serif;text-align:center;opacity:0;transition:opacity 2s';
  d.innerHTML='<div style="font-size:15px;letter-spacing:.4em;color:#ffcf5a">ŁAMACZ ŚWIATÓW</div><div style="font-size:64px;font-weight:900;margin:10px 0;text-shadow:0 4px 0 #000">ŚWIATŁO WRÓCIŁO</div><div style="max-width:620px;font-size:20px;line-height:1.5">Serce Pustki pękło, a uwięzione gwiazdy popłynęły z powrotem na swoje miejsca. Dziewięć konstelacji znów świeci, a nad Zmierzchowym Południkiem wstaje słońce, którego imię nosisz.</div><div style="margin-top:26px;font:700 14px Inter,sans-serif;letter-spacing:.2em;color:#ffcf5a;cursor:pointer;border:2px solid #ffcf5a;border-radius:10px;padding:8px 18px">KONTYNUUJ LOT</div>';
  document.body.appendChild(d);requestAnimationFrame(()=>d.style.opacity=1);d.lastChild.onclick=()=>{d.style.opacity=0;setTimeout(()=>d.remove(),2000)};
  burst(H.pos,200,900,2,24,0xffd070);flash(.8,'#fff6dc')}

/* --- zapis, pauza, ustawienia --- */
const SKEY='mer_save_v1';F.vol={m:.8,v:.9,s:.8,a:1,u:1,k:1,f:1};if(G.gfx.vol)Object.assign(F.vol,G.gfx.vol);F.loaded=false;let saveWarned=false;
/* WERSJONOWANIE ZAPISU
   v1: postęp, sojusznicy, zadanie, głośność (bez pozycji gracza)
   v2: + layout (układ planet: 1 = przed x3,5, 2 = obecny), + pos (pozycja gracza względem planety, w jednostkach promienia)
   v4: + memory, story; opcjonalne struct {v:1,razed:[klucze osad]} (zburzone posterunki Dominium, motion/structure.js) – brak pola = nic nie zburzono, bez podbicia wersji;
       opcjonalne saga {v:1,…} (skutki fabuły i spotkania poboczne, motion/saga-state.js) – brak pola = stan początkowy, bez podbicia wersji
       opcjonalne graw {v:1,k:punkty chwytu,pl:{planeta:[dx,dy,dz]}} (motion/gravity-grip.js; pl = przesunięcia planet, motion/celestial-grip.js) – brak pola = poziom I i układ fabularny, bez podbicia wersji
       opcjonalne osady {v:1,s:{klucz:[stan,czas,szkody,ludność]}} (motion/settlement.js) – brak pola = stan wyprowadzony z dominion
   Zapis nowszej wersji niż ta gra rozumie nigdy nie jest nadpisywany. Przed migracją powstaje kopia mer_save_v1_v<N>. */
const SAVE_VERSION=4,LAYOUT=3;F.SAVE_VERSION=SAVE_VERSION;F.LAYOUT=LAYOUT;
const OLD_LAYOUT={ZIELONA:{R:4200,c:[0,-600,-9000]},LODOWA:{R:3100,c:[11000,1500,-12000]},PIASKOWA:{R:4800,c:[-13000,-400,-5000]}};
const clearPlanets=p=>{for(const b of defs){if(b.made||b.absT>0)continue;T1.copy(p).sub(b.ctr);const L=T1.length(),lim=b.R*1.03+60;if(L<lim)p.copy(b.ctr).addScaledVector(T1.multiplyScalar(1/Math.max(L,1)),lim)}return p};
/* pozycja bezwzględna zapisana w starszym układzie -> bieżący. Blisko planety: zachowaj położenie względne w jednostkach promienia. Reszta przestrzeni bez zmian, ale nie w bryle planety. */
/* stary uklad -> {ctr,R} swiata b: v1 = oryginalne promienie, v2 = x3.5 (fabularne) i Frontier przed +50% */
function oldGeo(b,layout){if(layout===1){const o=OLD_LAYOUT[b.n];return o?{c:V(...o.c),R:o.R}:{c:b.ctr.clone(),R:b.R}}
  if(layout===2){const k=b.eco?1/1.5:3.5/STORY_K;return {c:b.ctr.clone().multiplyScalar(k),R:b.R*k}}
  return {c:b.ctr.clone(),R:b.R}}
function remapAbs(a,layout){const v=V(...a);if(layout===LAYOUT)return clearPlanets(v);
  let best=null,bd=1e18,bo=null;for(const b of defs){if(b.made||b.absT>0)continue;const o=oldGeo(b,layout),d=v.distanceTo(o.c)/o.R;if(d<bd){bd=d;best=b;bo=o}}
  if(best&&bd<4)v.sub(bo.c).multiplyScalar(best.R/bo.R).add(best.ctr);
  return clearPlanets(v)}
const MIGRATE={1:o=>{o.v=2;o.layout=1;o.pos=null;return o},2:o=>{o.v=3;return o},3:o=>{o.v=4;o.memory=null;o.story=null;return o}};
function migrateSave(o){const from=o.v;while(o.v<SAVE_VERSION){const f=MIGRATE[o.v];if(!f)throw Error('brak migracji z v'+o.v);o=f(o)}return {o,from}}
function capturePos(){
  if(S.over||F.life?.trip)return null;
  let best=null,bd=1e18;for(const b of defs){if(b.made||b.absT>0)continue;const d=H.pos.distanceTo(b.ctr)/b.R;if(d<bd){bd=d;best=b}}
  const q=H.q.toArray();
  if(best&&bd<6){const rel=H.pos.clone().sub(best.ctr).divideScalar(best.R).toArray();const pos={layout:LAYOUT,pl:best.n,rel,q};
    if(F.landed===best){T1.copy(H.pos).sub(best.ctr);const L=T1.length();pos.h=L-heightAt(best,T1.multiplyScalar(1/L));pos.landed=true}return pos}
  return {layout:LAYOUT,abs:H.pos.toArray(),q}}
F.capturePos=()=>{const p=capturePos();return p&&F.sanct?F.sanct.capture(p):p};
F.restorePos=function(pos){
  if(!pos||pos.layout===undefined&&!pos.abs&&!pos.rel)return false;let p,feet=null;
  if(pos.pl){const b=defs.find(x=>x.n===pos.pl&&!x.made);if(!b)return false;p=b.ctr.clone().add(V(...pos.rel).multiplyScalar(b.R));
    if(pos.landed){T1.copy(p).sub(b.ctr);const L=T1.length();T1.multiplyScalar(1/L);p.copy(b.ctr).addScaledVector(T1,heightAt(b,T1)+Math.max(2.5,pos.h||0)+1);feet=p.clone()}}
  else if(pos.abs)p=remapAbs(pos.abs,pos.layout||1);else return false;
  if(!p.toArray().every(Number.isFinite))return false;
  // zapis z ziemi wraca na ziemię: wypychanie z bryły planety wynosiło go 3% promienia w górę (na PIASKOWEJ i LODOWEJ odlatywał, zamiast wylądować)
  clearPlanets(p);if(feet)p.copy(feet);const sb=F.sanct?.settle(p,pos);H.pos.copy(p);H.gv.set(0,0,0);H.spd=0;H.boost=0;F.landed=null;
  if(Array.isArray(pos.q)&&pos.q.length===4&&pos.q.every(Number.isFinite))H.q.fromArray(pos.q).normalize();
  if(sb){fwd.set(0,0,1).applyQuaternion(H.q);land(sb,V().subVectors(p,sb.ctr).normalize())}return true};
F.save=function(){if(!F.loaded||F.saveLocked)return;try{const o={v:SAVE_VERSION,layout:LAYOUT,t:Date.now(),fin:F.finale===2?2:0,res:Math.floor(F.res),unl:F.unl,perk:!!F.perkUrsa,vol:F.vol,b:{},pos:F.capturePos()};
  for(const b of F.beings)o.b[b.d.id]={rep:b.rep,ally:b.ally,met:b.met,qd:b.qd||0,seen:b.seen||{}};
  const q=F.quest;if(q)o.q={id:q.b.d.id,type:q.type,need:q.need,n:q.type==='kill'?Math.min(F.kills-q.k0,q.need):q.n,got:q.got||[],done:q.done};
  o.dominion=F.dominion.save();o.echoes=F.echoes.save();o.memory=F.memory.save();o.story=F.story.save();if(F.structure?.save)o.struct=F.structure.save();if(F.saga)o.saga=F.saga.save();o.osady=F.osady.save();if(F.grav)o.graw=F.grav.save();localStorage.setItem(SKEY,JSON.stringify(o))}catch(e){if(!saveWarned){saveWarned=true;msg('ZAPIS NIEDOSTĘPNY','Postęp nie zostanie zachowany po odświeżeniu')}}};
function loadSave(){loadSave0();chronAfterLoad()}
function loadSave0(){F.loaded=true;let raw=null;try{raw=localStorage.getItem(SKEY)}catch(e){msg('ZAPIS NIEDOSTĘPNY','Postęp nie zostanie zachowany po odświeżeniu');return}
  if(!raw)return;let o,mig=0;
  try{o=JSON.parse(raw);if(!o||!Number.isInteger(o.v)||o.v<1||typeof o.b!=='object')throw 0}catch(e){try{localStorage.setItem(SKEY+'_bad',raw);localStorage.removeItem(SKEY)}catch(_){}msg('ZAPIS USZKODZONY','Zaczynasz od nowa (kopia zachowana)');return}
  if(o.v>SAVE_VERSION){F.saveLocked=true;msg('ZAPIS Z NOWSZEJ WERSJI','Gra nie nadpisze go. Zaczynasz od nowa w tej sesji');return}
  if(o.v<SAVE_VERSION){try{localStorage.setItem(SKEY+'_v'+o.v,raw)}catch(_){}try{o=migrateSave(o).o;mig=1}catch(e){try{localStorage.setItem(SKEY+'_bad',raw)}catch(_){}msg('ZAPIS NIE DA SIĘ PRZENIEŚĆ','Zaczynasz od nowa (kopia zachowana)');return}}
  for(const b of F.beings){const d=o.b[b.d.id];if(!d)continue;b.rep=d.rep|0;b.ally=!!d.ally;b.met=!!d.met;b.qd=d.qd|0;b.seen=d.seen||{}}
  F.dominion.load(o.dominion);F.echoes.load(o.echoes);F.structure?.load?.(o.struct);F.osady.load(o.osady);F.grav?.load(o.graw); // struct: opcjonalne (stary v4 bez pola = nic nie zburzono)
  {const mr=F.memory.load(o.memory);if(!mr.ok&&mr.reason==='future')F.saveLocked=true;else if(!mr.ok)msg('PAMIĘĆ ŚWIATA','Uszkodzona, zaczyna od nowa');F.story.load(o.story);F.saga?.load(o.saga)}
  if(typeof o.res==='number')F.res=o.res;if(Array.isArray(o.unl))F.unl=o.unl;F.perkUrsa=!!o.perk;if(o.vol)Object.assign(F.vol,o.vol);
  if(o.fin===2){F.finale=2;S.won=true}
  if(o.q){const b=F.beings.find(x=>x.d.id===o.q.id);if(b){F.quest={b,type:o.q.type,need:o.q.need,k0:F.kills-(o.q.n|0),n:o.q.n|0,got:o.q.got||[],done:!!o.q.done};if(!F.quest.done)setupQMarks(F.quest)}}
  applyVol();F.migrated=mig;F.restored=o.pos?F.restorePos(o.pos):false;msg('ZAPIS WCZYTANY','Sojusznicy '+F.beings.filter(b=>b.ally).length+'/'+F.beings.length+(F.restored?' · wracasz w ostatnie miejsce':'')+(mig?' · zapis zaktualizowany do v'+SAVE_VERSION:''));if(mig)F.save()}
F.load=loadSave;
function applyVol(){
 const a=G.AU;
 if(a.fx)a.fx.gain.value=F.vol.s;if(a.wet)a.wet.gain.value=F.vol.s>0?1:0;
 if(a.music)a.music.gain.value=F.vol.m;
 if(a.amb)a.amb.gain.value=F.vol.a??1;if(a.ui)a.ui.gain.value=(F.vol.u??1)*F.vol.s;
 for(const v of Object.values(vAud)){v.muted=!a.on;v.volume=F.vol.v}
 mute.textContent=a.on?'F8   •   Wycisz wszystko':'F8   •   Włącz dźwięk';
}
let paused=false;
const setEl=document.createElement('div');setEl.style.cssText='position:fixed;inset:0;z-index:160;display:none;align-items:center;justify-content:center;background:rgba(5,5,20,.72);font:600 15px Inter,system-ui,sans-serif;color:#fff6dc';
setEl.innerHTML='<div style="background:#1a1440;border:3px solid #000;border-radius:14px;box-shadow:0 0 0 3px #ffcf5a;padding:18px 22px;width:min(440px,92vw);max-height:92vh;overflow:auto"><div style="font:900 26px Playfair Display,Georgia,serif;margin-bottom:14px;color:#ffcf5a">PAUZA</div><div id="sv"></div><div style="margin-top:16px;display:flex;gap:10px"><div id="sr" style="text-shadow:none;font-weight:900;letter-spacing:.06em;flex:1;text-align:center;cursor:pointer;background:#ffcf5a;color:#000;border:2px solid #000;border-radius:8px;padding:8px">WZNÓW [P]</div><div id="sn" style="cursor:pointer;border:2px solid #ff6a6a;color:#ff9a9a;border-radius:8px;padding:8px 12px">NOWA GRA</div></div><div style="margin-top:10px;font-size:11px;opacity:.7">P pauza · O ustawienia · T rozmowa · postęp zapisuje się sam</div></div>';document.body.appendChild(setEl);
const svEl=setEl.querySelector('#sv');
for(const [k,l] of [['m','Muzyka'],['v','Głosy'],['s','Efekty'],['a','Otoczenie'],['u','Interfejs'],['k','Wstrząsy kamery'],['f','Błyski']]){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:10px;margin:6px 0';r.innerHTML='<span style="width:110px">'+l+'</span><input type="range" min="0" max="1" step=".05" style="flex:1;accent-color:#ffc928">';const i=r.querySelector('input');i.oninput=()=>{F.vol[k]=+i.value;applyVol();G.gfx.rememberVol(F.vol);F.save()};r._i=i;r.dataset.k=k;svEl.appendChild(r)}
const mute=document.createElement('button');
mute.style.cssText='background:#11132a;color:#ffda8b;border:1px solid #ffda8b;padding:9px;width:100%;cursor:pointer';
mute.onclick=G.AU.toggle;svEl.after(mute);mute.after(G.gfx.panel());G.AU.refresh=applyVol;applyVol();
F.pauseAtlas=setPause;
function setPause(p){if(p){F.stellar?.reset();F.duel?.cancel();W.ch=false;W.cK=0;S.lmbDown=S.lmbUp=S.lmb=false}paused=p;window.__PAUSE=p;setEl.style.display=p?'flex':'none';if(p){for(const r of svEl.children)r._i.value=F.vol[r.dataset.k];try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}for(const k in G.keys)G.keys[k]=false;G.S.aim=false;G.S.lmb=false}}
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
  for(const s of ships){if(s.route||s.external||s.dead>0||s.suck>0||s.dying>0)continue;
    if(!s.pos){s.pos=V();s.vel=V();pathAt(s.c,s.u,_pp,_tn);s.pos.copy(_pp);s.vel.copy(_tn).multiplyScalar(s.v);s.ph=rnd(0,100);s.ph2=rnd(0,100);s.roll=0;s.fw=_tn.clone()}
    s.u+=s.v*dt*(.9+.25*Math.sin(S.t*.2+s.ph));
    pathAt(s.c,s.u+700,_pp,_tn);_sa.crossVectors(_tn,_upw);if(_sa.lengthSq()<1e-4)_sa.set(1,0,0);_sa.normalize();_sb.crossVectors(_sa,_tn).normalize();
    const w1=Math.sin(S.t*.27+s.ph)*420+Math.sin(S.t*.61+s.ph2)*140,w2=Math.cos(S.t*.21+s.ph2)*300+Math.sin(S.t*.53+s.ph)*110;
    _sc.copy(_pp).addScaledVector(_sa,w1).addScaledVector(_sb,w2);F.sanct?.detour(_sc,_tn,(s.hr||230)+300);passKeepers(_sc,_tn,s.hr||230);
    _sv.copy(_sc).sub(s.pos);const dist=_sv.length();_sv.multiplyScalar(1/Math.max(dist,1));
    _sv.multiplyScalar(s.v*(.95+clamp(dist/1500,0,.6)));s.vel.lerp(_sv,1-Math.exp(-dt*.9));s.pos.addScaledVector(s.vel,dt);keepOut(s);F.sanct?.expel(s.pos,s.hr||230,_sf); // punkt startu na trasie bywał w środku sanktuarium: osłona zatrzymywała pociski i statku nie dało się trafić
    s.m.position.copy(s.pos);s.m.position.y+=Math.sin(S.t*.8+s.ph)*5;
    _sf.copy(s.vel).normalize();_sf0.copy(s.fw);s.fw.lerp(_sf,1-Math.exp(-dt*2.2)).normalize();
    const turn=_sf0.cross(s.fw).y/Math.max(dt,1e-3);s.roll=lerp(s.roll,clamp(turn*3.2,-.65,.65),1-Math.exp(-dt*3));
    _so.position.copy(s.pos);_so.up.set(0,1,0);_so.lookAt(T3.copy(s.pos).add(s.fw));_so.rotateZ(-s.roll);
    if(!s.qi){s.m.quaternion.copy(_so.quaternion);s.qi=1}else s.m.quaternion.slerp(_so.quaternion,clamp(dt*3,0,1));}
  let cd=false;for(const d of derel){if(d.dead>0||d.suck>0||d.dying>0)continue;d.m.position.addScaledVector(d.vel,dt);for(const b of defs){if(b.absT>0)continue;T1.copy(d.m.position).sub(b.ctr);const L=T1.length(),lim=b.R+40;if(L<lim){T1.multiplyScalar(1/Math.max(L,1));d.m.position.copy(b.ctr).addScaledVector(T1,lim);const vn=d.vel.dot(T1);if(vn<0)d.vel.addScaledVector(T1,-2*vn)}}d.m.rotation.y+=d.spin*dt;d.m.rotation.z=Math.sin(S.t*.3+d.spin*40)*.06}
  F.canDock=!F.dock&&!!nearDerel();
}
F.sec=sectorUpdate;

/* --- BOÖTES VOID: za krawędzią mapy ciemność pochłania postać, w mroku czyhają oczy; Stellar Light rozświetla i pali --- */
const VR0=253000,VR1=277000;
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
      if(d<110&&!L){e.hit-=dt;if(e.hit<=0){e.hit=1.1;hurt(8,e.pos);flash(.25,'#400018')}}
      if(d>1500||D<.2)kill(e)}
    e.sp.position.copy(e.pos);e.sp.material.opacity=e.a;{const bl=Math.abs(Math.sin(e.t*1.7+e.t*e.t*.05));const w=e.w+(Math.max(e.w,220)-e.w)*clamp((330-d)/220,0,1);/* atak sięga 110 j.: oczy rosną, gdy podchodzą, i wtedy obraz sięga tak samo */e.sp.scale.set(w,w/2*(bl>.97?.15:1),1)}}
}
function kill(e){e.on=false;e.sp.visible=false;e.sp.material.opacity=0}
F.vd=voidUpdate;

/* --- życie planet: niebo z atmosferą przy powierzchni + rośliny/kryształy/skały --- */
const atmosphere=skyLayer(G,F);
function skyUpdate(){stime.value=S.t;
 for(const o of window.__skyAll||[]){if(!o.userData.off)o.userData.off=o.position.clone();o.position.copy(camera.position).add(o.userData.off)}
 atmosphere()
}
F.sky=skyUpdate;
// RING: kamera i stabilizacja rozmowy w motion/talk.js; tutaj tylko punkt twarzy rozmówcy (wspólny z _tq)
const _tq=new THREE.Quaternion();
function talkFocus(b,_tf,_tu){if(!b)return false;if(F.saga?.focus(b,_tf)){_tu.set(0,1,0);return true}
 if(b.g){b.g.updateMatrixWorld(true);b.g.getWorldPosition(_tf);_tu.set(0,1,0).applyQuaternion(b.g.getWorldQuaternion(_tq));_tf.addScaledVector(_tu,(b.d.h||2)*.55);return true}
 const z=F.life?.zone,ch=z?.people?.[0];if(b.virt&&nearChief()&&ch?.world){_tf.copy(ch.world).addScaledVector(_tu.subVectors(H.pos,F.landed.ctr).normalize(),2.6);return true}
 const rf=b.virt&&nearRefugee();if(rf){let best=null,bd=1e9;for(const u of rf.cv.units){if(u.dead>0)continue;const d=u.m.position.distanceTo(H.pos);if(d<bd){bd=d;best=u}}if(best){_tf.copy(best.m.position);return true}}
 return false}
F.stage=talkStage(G,F,{focus:talkFocus,close:closeTalk,say,info:()=>curNode&&{id:curNode.n,speaking:!typed,line:!!curNode.line},boxTop:dlgBoxTop});
F.talkCamK=()=>F.stage.k;
// kamera walki z bossem: łagodny obrót w stronę głowy Lewiatana, z wagą dobraną tak, by bohater został w kadrze (|NDC|<=.75)
let bossK=0;const _kbl=V(),_kbq=new THREE.Quaternion(),_kbq0=new THREE.Quaternion(),_kbmx=new THREE.Matrix4(),_kbu=V(),_kbh=V();
function bossCam(cam,dt){
 const be=F.boss,on=!window.__NOBOSSCAM&&!!be&&!!be.pos&&be.g?.visible!==false&&!F.landed&&!S.aim&&!F.talk&&be.pos.distanceTo(H.pos)<9000;
 bossK+=((on?1:0)-bossK)*(1-Math.exp(-2.2*Math.min(.1,dt||0)));if(!on&&bossK<.003)bossK=0;if(bossK<.003||!be?.pos)return;const push=be.encounter?.clearCam?.(cam.position,Math.min(.1,dt||0))||0;
 _kbu.set(0,1,0).applyQuaternion(cam.quaternion);_kbq0.copy(cam.quaternion);
 const aim=w=>{_kbl.copy(H.pos).lerp(be.pos,w);_kbmx.lookAt(cam.position,_kbl,_kbu);_kbq.setFromRotationMatrix(_kbmx)};
 const fits=w=>{aim(w);cam.quaternion.copy(_kbq);cam.updateMatrixWorld();_kbh.copy(H.pos).project(cam);cam.quaternion.copy(_kbq0);return _kbh.z<1&&Math.abs(_kbh.x)<=.75&&Math.abs(_kbh.y)<=.75};
 if(!fits(0)){cam.updateMatrixWorld();return}let lo=0,hi=.5;for(let i=0;i<7;i++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m}
 aim(lo);const k=Math.max(bossK*bossK*(3-2*bossK),Math.min(1,push/40));cam.quaternion.copy(_kbq0).slerp(_kbq,k);cam.updateMatrixWorld()}
F.bossCamK=()=>bossK;
// etykiety celów: zasłonięte przez planetę pod bohaterem i nakładające się na bliższe – ukryte
const _mko=new THREE.Vector3(),_mkv=new THREE.Vector3();
function mkHidden(t,camP){const b=F.landed||F.near;if(!b||b===t.o||b.sanct)return false;_mkv.copy(t.pos).sub(camP);const L=_mkv.length();if(L<1)return false;_mkv.divideScalar(L);_mko.copy(b.ctr).sub(camP);const tc=_mko.dot(_mkv);if(tc<0||tc>L)return false;return _mko.lengthSq()-tc*tc<b.R*b.R*.995}
// Rozsuwanie etykiet: najpierw cele widoczne w kadrze (bliższe wygrywają), potem krawędziowe: najwyżej 3 najbliższe,
// bez nakładania na inne etykiety i na stałe elementy HUD (blok broni, podpowiedź, panel osady, pasek celu)
const _mkList=[],_mkBox=[];let _mkWT=0;
const mkHit=(t,x,y,w,h)=>Math.abs(x-t._sx)<(w+t._w)/2+6&&Math.abs(y-t._sy)<(h+t._h)/2+2;
function mkDeclutter(ts){_mkList.length=0;const now=performance.now(),re=now-_mkWT>1000;
 if(re){_mkWT=now;_mkBox.length=0;for(const e of [pr,wpEl,goalEl,F.life?.panel,$('help')]){if(!e||e.style.opacity==='0')continue;const r=e.getBoundingClientRect();if(r.width>4)_mkBox.push([r.x+r.width/2,r.y+r.height/2,r.width,r.height])}}
 for(const t of ts){if(re||t._w===undefined){t._w=t.el.offsetWidth||160;t._h=t.el.offsetHeight||18}t._edge=+t.el.style.opacity>0&&!!t._off;if((t._on||t._edge)&&!(t.sec&&!t.keep))_mkList.push(t)}
 _mkList.sort((a,b)=>(a._edge?1e9:0)+a._d-(b._edge?1e9:0)-b._d);let edge=0;
 for(let i=0;i<_mkList.length;i++){const t=_mkList[i];let hit=false;
  if(t._edge){hit=edge>=3;for(const b of _mkBox)if(!hit&&mkHit(t,b[0],b[1],b[2],b[3]))hit=true}
  for(let j=0;j<i&&!hit;j++){const u=_mkList[j];if((u._on||u._edge)&&mkHit(t,u._sx,u._sy,u._w,u._h))hit=true}
  if(hit){t.el.style.opacity=0;t._on=t._edge=false}else if(t._edge)edge++}}
// kolizje kamery: grunt tutaj; budynki, pnie i sanktuarium w motion/camera-rig.js
F.camRig=cameraRig(G,F);
F.clipCamera=(cam,dt)=>{
 F.stage.view(cam,dt);bossCam(cam,dt);
 const b=F.landed||F.near;if(!b||unfinished(b)||b.cutT>0)return;
 const n=V().subVectors(cam.position,b.ctr),d=n.length();if(d>b.R*1.16)return;
 n.normalize();const low=(b.dolina?F.vales.bed(b,n,heightAt(b,n)):heightAt(b,n))+3;
 if(d<low)cam.position.addScaledVector(n,low-d);
 F.sanct?.wet(cam);
 if(F.landed||d<b.R+400||F.vales.corridor()){F.camRig.solve(cam,b,dt,{talk:!!F.talk||F.stage.k>0,aim:S.aimK||0});
  n.subVectors(cam.position,b.ctr);const e=n.length();n.divideScalar(e);const lo=(b.dolina?F.vales.bed(b,n,heightAt(b,n)):heightAt(b,n))+3;if(e<lo)cam.position.addScaledVector(n,lo-e)}else F.camRig.idle();
 if(!F.landed)F.vales.eye(cam);
 F.sanct?.wet(cam);if(F.landed&&!F.talk)keepHeroInFrame(cam)
};
// kamera podniesiona nad wzniesienie (przycięcie terenu/budynków) bez zmiany orientacji gubiła bohatera pod dolną krawędzią: pochyl w dół o brakujący kąt
const _kf=new THREE.Vector3(),_kq=new THREE.Quaternion(),_kx=new THREE.Vector3(1,0,0);
function keepHeroInFrame(cam){_kf.copy(H.pos).sub(cam.position).applyQuaternion(_kq.copy(cam.quaternion).invert());if(_kf.z>=-1)return;
 const ang=Math.atan2(-_kf.y,-_kf.z),lim=Math.atan(.85*Math.tan(cam.fov*Math.PI/360));if(ang>lim)cam.quaternion.multiply(_kq.setFromAxisAngle(_kx,-(ang-lim)))}

// PERF2: sektory rekwizytów planet (InstancedMesh w b.grp) i postawione rekwizyty nie ruszają się względem grupy planety
// (ruch przy cięciu/pochłanianiu robi sama grupa b.grp), więc macierz lokalna liczona raz (matrixAutoUpdate=false). ?perf2=0 – jak dotąd.
const PERF2=(q=>q.get('perf')!=='0'&&q.get('perf2')!=='0')(new URLSearchParams(location.search));
const propGroups=[];
for(const b of defs){
 const grp=new THREE.Group();grp.userData.b=b;scene.add(grp);propGroups.push(grp);b.col=[];b.grp=grp
}
(async()=>{const dummy=new THREE.Object3D(),up0=V(0,1,0);
 const loadProp=(n,src)=>new Promise(res=>gl.load(src||'assets/p_'+n+'.glb',gt=>{let mesh=null;gt.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(!mesh)return res(null);
   mesh.updateWorldMatrix(true,false);const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const bb=geo.boundingBox,ct=bb.getCenter(V());
   geo.translate(-ct.x,-bb.min.y,-ct.z);geo.scale(1/(bb.max.y-bb.min.y),1/(bb.max.y-bb.min.y),1/(bb.max.y-bb.min.y));
   const sm=mesh.material,map=sm.map;if(map)map.colorSpace=THREE.SRGBColorSpace;
   res({geo,map,no:sm.normalMap,ro:sm.roughnessMap,wid:Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)/(bb.max.y-bb.min.y)})},undefined,()=>res(null)));
 const T={};T.tree=await loadProp('tree');
 F.vistaTree=T.tree;
 await Promise.all(['crystal','boulder','pillar','mushroom'].map(async n=>{T[n]=await loadProp(n)}));
 // ZIELONA2: lekka geometria rekwizytów poza 430 j. (motion/prop-lod.js); ?proplod=0 = pełna wszędzie (porównania)
 if(new URLSearchParams(location.search).get('proplod')!=='0')await Promise.all(Object.keys(T).map(async n=>{const l=await loadProp(n,'assets/forge/prop_lod/'+n+'.glb');if(l&&T[n])T[n].lod=l.geo}));
 const OST={};await Promise.all(['ZIELONA','LODOWA','PIASKOWA'].map(async n=>{OST[n]=await ostance(n,G.renderer)}));
 const CF={tree:.2,mushroom:.42,boulder:.8,crystal:.55,pillar:.7};
 const mk=(n,tint,glow,b,part,solid)=>{const t=T[n];if(!t)return null;
  const o=OST[b.n]?.[n];if(o){const toon=new THREE.MeshToonMaterial({map:o.map,color:o.opis.tint,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:o.map,emissiveIntensity:n==='tree'?o.opis.drzewo:o.opis.glow,alphaTest:n==='tree'?.5:0,side:n==='tree'?THREE.DoubleSide:THREE.FrontSide});if(part!==undefined)split(toon,b.propLod.u,part);relief(toon,{amp:.004,gloss:n==='crystal'&&b.n==='LODOWA'?.9:.3});return {geo:o.geo,lod:o.lod,wid:t.wid,mat:cutify(pokrywa(toon,o.opis.pokrywa,o.H),b.cutU)}}
  const toon=new THREE.MeshToonMaterial({map:t.map,color:tint,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:t.map,emissiveIntensity:glow});if(part!==undefined)split(toon,b.propLod.u,part);relief(toon,{normal:t.no,rough:t.ro,gloss:.9});const mat=cutify(toon,b.cutU);return {geo:t.geo,lod:t.lod,wid:t.wid,mat:!solid&&(n==='tree'||n==='mushroom'||n==='crystal')?clearView(mat,H,1):mat}};
 // [model, tint, glow, wysokość, liczba(x3)]
 const kinds={
  // w pradawnym lesie dawne rekwizyty przygasają do barw kory, mchu i kapeluszy (te same miejsca, rozmiary i kolizje); ?las=0 = dawny blask
  ZIELONA:new URLSearchParams(location.search).get('las')==='0'?[['tree',0xffffff,.55,95,70],['mushroom',0xffffff,.6,46,45],['boulder',0xc8d8c0,.05,30,55],['crystal',0xffffff,.5,40,18]]:[['tree',0xb9c98a,.05,95,70],['mushroom',0xe0a878,.06,46,45],['boulder',0xa9b890,.02,30,55],['crystal',0xd8ffe8,.30,40,18]],
  LODOWA:[['crystal',0xa8e4ff,.55,90,60],['boulder',0xdff2ff,.12,34,50],['pillar',0xcfeaff,.2,70,25],['tree',0x9ad0ff,.5,80,12]],
  PIASKOWA:new URLSearchParams(location.search).get('las')==='0'?[['pillar',0xe8b078,.25,95,45],['boulder',0xe0a070,.05,38,70],['crystal',0xffb060,.45,60,22],['mushroom',0xffa860,.4,40,10]]:[['pillar',0xc98a5c,.02,95,45],['boulder',0xc08458,.01,38,70],['crystal',0xe0a468,.14,60,22],['mushroom',0xb98460,.05,40,10]]};
 for(const b of defs){if(b.made||b.eco)continue;let seed=b.seed*977;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const grp=b.grp;b.ci=[];
  b.propLod=propLod(b,scene);
  for(const [n,tint,glow,hh,cnt] of kinds[b.n]){const k=mk(n,tint,glow,b,T[n]?.lod?false:undefined);if(!k)continue;F.breakage?.register(b,n,{geo:k.geo,mat:()=>mk(n,tint,glow,b,undefined,true).mat});const sectors=[];const N=Math.round(cnt*3.6*STORY_K*STORY_K);const cells=new Map();const cc=[];for(let c=0;c<Math.max(4,N/22);c++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);cc.push(V(r*Math.cos(a),u,r*Math.sin(a)))}
   for(let i=0;i<N;i++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);const d=V(r*Math.cos(a),u,r*Math.sin(a));
    if(i%5<3){const c=cc[Math.floor(R()*cc.length)],sp=.012+R()*.05;d.copy(c).add(V((R()-.5)*sp*2,(R()-.5)*sp*2,(R()-.5)*sp*2)).normalize()}
    if(Math.abs(u)>.985){d.set(Math.cos(a),0,Math.sin(a))}
    if(b.sea!==undefined&&tH(b,d)<=b.sea+AMP*.1){continue}const h=heightAt(b,d);dummy.position.copy(b.ctr).addScaledVector(d,h-hh*.03);
    dummy.quaternion.setFromUnitVectors(up0,d).multiply(new THREE.Quaternion().setFromAxisAngle(up0,R()*6.28));
    const sc=hh*(.6+R()*.9);dummy.scale.set(sc*(.85+R()*.3),sc,sc*(.85+R()*.3));dummy.updateMatrix();if(b.off){const e=dummy.matrix.elements;e[12]-=b.off.x;e[13]-=b.off.y;e[14]-=b.off.z}
    const key=propCell(d);let L=cells.get(key);if(!L)cells.set(key,L=[]);L.push({m:dummy.matrix.clone(),d,top:h+sc,c:[dummy.position.x,dummy.position.y,dummy.position.z,k.wid*.5*CF[n]*sc,sc*.85]})}
   // sektory sfery: każdy ma własne granice (frustum culling) i kierunek (odcinanie za horyzontem w propCull)
   for(const L of cells.values()){const im=new THREE.InstancedMesh(k.lod||k.geo,k.mat,L.length);sectors.push(im);const cd=V();let top=0;
    L.forEach((e,i)=>{im.setMatrixAt(i,e.m);b.col.push(...e.c);b.ci.push(im,i,n);cd.add(e.d);top=Math.max(top,e.top)});cd.normalize();
    let ca=1;for(const e of L)ca=Math.min(ca,e.d.dot(cd));im.userData.hz={x:cd.x,y:cd.y,z:cd.z,a:Math.acos(clamp(ca,-1,1)),top};
    im.computeBoundingSphere();if(PERF2){im.updateMatrix();im.matrixAutoUpdate=false}grp.add(im)}
   if(k.lod)b.propLod.add(k.geo,mk(n,tint,glow,b,true).mat,sectors,n)}
  b.occR=propOccluder(b);b.pcol=b.col;if(F.breakage&&b.propSrc?.tree&&!F.breakage.warmed){F.breakage.warmed=true;F.warm?.add?.(F.breakage.sample(b))}}
const up0b=V(0,1,0);
// sektor kostki-sfery (6 ścian x 3x3) dla kierunku d
function propCell(d){const ax=Math.abs(d.x),ay=Math.abs(d.y),az=Math.abs(d.z);let f,u,v;
  if(ax>=ay&&ax>=az){f=d.x>0?0:1;u=d.y/ax;v=d.z/ax}else if(ay>=az){f=d.y>0?2:3;u=d.x/ay;v=d.z/ay}else{f=d.z>0?4:5;u=d.x/az;v=d.y/az}
  const g=q=>Math.min(2,Math.floor((q+1)*1.5));return f*9+g(u)*3+g(v)}
// promień kuli zawsze pełnej w bryle planety: najniższy surowy teren minus najgłębszy krater (r<=111, głębokość <=.36r)
function propOccluder(b){let m=Infinity;const d=V();for(let i=0;i<4000;i++){const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u);d.set(r*Math.cos(a),u,r*Math.sin(a));m=Math.min(m,b.R*(1+tH(b,d,true)))}
  return m*.985-45}
 F.mkProp=(b,n,d)=>{if(b.sea!==undefined&&tH(b,d)<=b.sea+AMP*.1)return null;
  const row=(kinds[b.n]||[]).find(r=>r[0]===n)||[n,0xffffff,.3,50];const k=mk(n,row[1],row[2],b);if(!k)return null;
  const sc=row[3]*.5*(.9+Math.random()*.3),h=heightAt(b,d);const m=new THREE.Mesh(k.geo,k.mat);
  m.position.copy(b.ctr).addScaledVector(d,h-sc*.03);m.quaternion.setFromUnitVectors(up0b,d).multiply(new THREE.Quaternion().setFromAxisAngle(up0b,Math.random()*6.28));m.scale.set(sc*(.9+Math.random()*.2),sc,sc*(.9+Math.random()*.2));m.frustumCulled=false;const c=[m.position.x,m.position.y,m.position.z,k.wid*.5*CF[n]*sc,sc*.85];if(b.off)m.position.sub(b.off);if(PERF2){m.updateMatrix();m.matrixAutoUpdate=false}
  b.grp.add(m);b.built.push({mesh:m,c,n});b.col=[].concat(...b.built.map(z=>z.c));return m};
 F.props=propGroups})();
// props widoczne tylko w pobliżu planety (oszczędza GPU)
const _pu=F.sky;F.sky=function(){_pu();stime.value=S.t;F.propStat.vis=F.propStat.all=0;for(const g of propGroups){const b=g.userData.b;g.visible=!unfinished(b)&&b.absPh!==2&&camera.position.distanceTo(b.ctr)<b.R*2.6;if(g.visible)propCull(g,b);if(g===b.grp)b.propLod?.update(H.pos,g.visible&&!(b.cutT>0)&&!(b.absT>0)&&!b.absP&&H.pos.distanceTo(b.ctr)<b.R*1.3)}};
// sektor niewidoczny, gdy cały leży za horyzontem kuli zasłaniającej (b.occR); wyłączone przy cięciu i pochłanianiu (bryła nie jest wtedy pełna)
const _hc=V();F.propStat={vis:0,all:0};
// PERF2: przy cięciu planety każda połowa rysowała wszystkie sektory rekwizytów całej planety (shader odrzuca fragmenty po złej
// stronie płaszczyzny, uCut), czyli 2 x 22,8 mln trójkątów na ZIELONEJ. Sektor, którego kula ograniczająca leży w całości po
// odrzucanej stronie płaszczyzny swojej połowy (z zapasem na przesunięcie połowy w klatce), nie jest rysowany – obraz ten sam.
const _cutS=new THREE.Sphere();
function cutAway(o,v,m){if(!o.boundingSphere)o.computeBoundingSphere();const c=_cutS.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);return c.center.x*v.x+c.center.y*v.y+c.center.z*v.z+v.w<-c.radius-m}
function propCull(g,b){const off=!b.occR||b.cutT>0||b.absT>0;_hc.copy(camera.position).sub(b.ctr);const dc=_hc.length();_hc.divideScalar(dc||1);
  const ro=b.occR,hz=off||dc<=ro?9:Math.acos(ro/dc);
  const U=PERF2&&F.cutCull!==false&&b.cutT>0&&!b.absT?(g===b.grp?b.cutU:g===b.grp2?b.cutU2:null):null,mg=b.R*.05;
  for(const o of g.children){const z=o.userData.hz;if(!z)continue;F.propStat.all++;
    if(hz===9){o.visible=!U||!cutAway(o,U.value,mg);if(o.visible)F.propStat.vis++;continue}
    const th=Math.acos(clamp(_hc.x*z.x+_hc.y*z.y+_hc.z*z.z,-1,1));o.visible=th-z.a<hz+Math.acos(Math.min(1,ro/z.top))+.02;if(o.visible)F.propStat.vis++}}

let wpEl=null;
{const wp=document.createElement('div');wpEl=wp;wp.className='ink';wp.style.cssText='position:absolute;right:26px;bottom:128px;text-align:right;font-size:13px;line-height:1.7;color:#ffe08a;white-space:nowrap';box.appendChild(wp);
 const cb=document.createElement('div');cb.style.cssText='position:absolute;left:50%;bottom:158px;transform:translateX(-50%);width:230px;height:9px;border:2px solid #fff;background:rgba(0,0,0,.55);opacity:0;transition:opacity .12s';const ci=document.createElement('i');ci.style.cssText='display:block;height:100%;width:0;background:linear-gradient(90deg,#ff9a1c,#ffe08a)';cb.appendChild(ci);box.appendChild(cb);
 const _h=F.hud;F.hud=function(dt){_h(dt);F.helpT=(F.helpT||0)+dt;{const hp=$('help');if(hp){const ht=hint.help();if(hp._h!==ht){hp._h=ht;hp.innerHTML=ht;hp._oh=null}hp.style.transition='opacity 1.2s';hp.style.opacity=F.helpOn?.95:F.helpT<22?.7:0;const up=F.helpOn?70+(hp._oh??=hp.offsetHeight):96;if(pr._up!==up){pr._up=up;pr.style.bottom=up+'px'}}const sp=$('spd');if(sp)sp.style.opacity=F.landed||F.dock?0:1}
  const nW=WN.length,pv=WN[(W.wpn+nW-1)%nW],nx=WN[(W.wpn+1)%nW];
  if(W.wpn!==F._wpH){F._wpH=W.wpn;F._wpT=S.t}const side=hint.start()||S.t-F._wpT<3; // sąsiednie bronie tylko przy zmianie i na początku
  const names=(side?'<span style="opacity:.5;font-size:11px">◂ '+pv+'</span>&nbsp;&nbsp;':'')+'<b style="color:#fff;font-size:17px;padding:2px 8px;border:2px solid #ffc928;background:#0008;letter-spacing:.06em">'+WN[W.wpn]+'</b>'+(side?'&nbsp;&nbsp;<span style="opacity:.5;font-size:11px">'+nx+' ▸</span>':'');
  F.tipT=Math.max(0,F.tipT-dt);const kd=KND[F.kind];
  {const wh=(S.aim?'<span style="color:#9fe8ff">CELOWANIE</span> · ':'')+names+(hint.start()?'<div style="opacity:.55;font-size:10px;margin-top:2px">'+(window.__PAD?'':'kółko myszy · ')+hint.key('KeyR')+'</div>':'<br>')+'<span style="color:#7affc8">MATERIA <b style="color:#fff">'+Math.floor(F.res)+'</b></span>'+(W.wpn===3?'<br><span style="opacity:.85">['+hint.key('KeyB')+'] '+kd[1]+(kd[2]?' (−'+kd[2]+')':'')+' · [Shift+'+hint.key('KeyB')+'] planeta: '+F.unl[F.pt%F.unl.length]+' (−'+PCOST+')</span>':'')+(F.tipT>0?'<br><span style="color:#ff9a8a">'+F.tip+'</span>':'');if(wp._html!==wh){wp._html=wh;wp.innerHTML=wh}};
  if(F.boss&&F.boss.state!=='dead'){$('boss').style.display='block';$('bn').textContent=F.boss.nm||'WŁADCA OTCHŁANI';$('bh').style.width=Math.max(0,F.boss.hp/F.boss.max*100)+'%'}
  let k=0,col='';if(F.jcOn&&F.jc>.2)k=clamp((F.jc-.2)/1.3,0,1);else if(W.ch&&W.mode===0&&W.cK>0)k=W.cK;else if(W.ch&&W.mode===1&&W.wpn===2)k=W.lzK;else if(W.ch&&W.mode===1&&W.wpn===1)k=W.bhK||0;
  cb.style.opacity=k>0?1:0;ci.style.width=(k*100)+'%';ci.style.backgroundColor=W.wpn===2&&W.mode===1?['#ff9928','#26dcff','#bf64ff'][W.tier]:'';ci.style.filter=k>=1?'brightness(1.8)':'none';F.shot.hud(W)}}
F.life=frontierLife(G,F,heightAt,land,box);F.stellar=starflight(G,F);F.sling=slingshot(G,F);F.targetsNear=()=>tgtsShips();F.shipRad=e=>FS.rad(e);F.hover=hover(G,F);F.rig=rig(G);F.flow=flightState(G,F);F.flowAir=flightAir(G,F);F.aureola=aureola(G,F);F.echoes=echoes(G,F);F.dominion=dominion(G,F);F.osady=settlements(G,F);F.blink=blink(G,F,{flash,burst,SFX,ring,box});F.sea=sea(G,F,{emit,burst,SFX});F.cast=castMeshy(G);
F.armada=armada(G,F,ships,derel,box);F.eco=ecology(G,F,FS);
// CHRONICLE: pamięć świata i akt I (docs/INTEGRATION-CHRONICLE.md); musi istnieć przed pierwszym loadSave()
F.memory=worldMemory();
F.story=storyAct1({query:{
  echoDone:i=>F.echoes.save()[i]>0,
  ecoReady:()=>!!F.eco.built,
  pickConvoy:()=>{const c=F.eco.convoys.filter(c=>!c.hunted&&!c.lostT&&!c.refugees).sort((a,b)=>a.pos.distanceTo(H.pos)-b.pos.distanceTo(H.pos))[0];return c?c.i:-1}
}});
F.storyNpc={};
/* SAGA: skutki widoczne w świecie i spotkania poboczne (motion/saga.js); znacznik HUD jak dla planet, ukrywany polem consumed */
F.saga=saga(G,F,{msg,say,dialog:storyDialog,close:closeTalk,mark:(name,pos)=>{const o={R:400,consumed:true};targets.push({o,el:mk(0,'#ffd27a'),pos,name});return o}});
const shipBlast=e=>{const p=e.m.position,r=e.m.scale.x;FS.pulse(p,r*1.4,0xffd070);G.burst(p,30,200,.7,6,0xffb050);G.AU.at?G.AU.at(p,()=>SFX.boom(.8),2200):SFX.boom&&SFX.boom(.8)};
F.solids=solids(G,F,tgtsShips,shipBlast);
F.structure=structures(G,F); // STRUCT: destrukcja strukturalna (motion/structure.js), opakowuje F.post, F.smash, F.solids.area
// COMBAT2: reakcje mas, przerwanie ataku, impuls kamery, liczby obrażeń, odłamki i ślady cieplne (motion/combat-feel.js)
F.damage=damageSystem(G,F,{FS,beastOK:be=>be.encounter?be.state!=='dead':beastOK(be),beastRaw,beastDie});F.deaths=deaths(G,F);
F.aerial=aerial(G,F);F.aim=aiming(G,F,{FS,ships:tgtsShips,beasts,beastOK,bhs,unfinished,heightAt,ret:$('ret')});
F.impacts=impactBus(G,F);F.shock=shockLens(G,F);F.impacts.on(F.shock.hit);F.contact=bladeContact(G,F,{FS,ships:tgtsShips,beasts,beastOK,smash:smashAhead}); // KONTAKT: klinga, krawędź i fala ciosu
if(/[?&]bladedebug=1/.test(location.search))F.contact.debug(true);
F.combat=combatFeel(G,F,{beasts,beastOK,ships:tgtsShips,maxHp:FS.maxHp});{const post=F.post;F.post=dt=>{post(dt);F.combat.update(dt)}}
{const post=F.post;F.post=dt=>{post(dt);F.sanct.update(dt);F.vales.update(dt);F.miejsca.update(dt)}}
F.vitals=vitals(G,F,{ships:tgtsShips,beasts,beastOK,FS,panel:mute});{const hud0=F.hud;F.hud=dt=>{hud0(dt);F.aim.update(dt);F.vitals.update(dt)};const post=F.post;F.post=dt=>{post(dt);F.deaths.update(dt)}}
F.grav=gravityGrip(G,F); // GRAWITACJA: chwyt asteroid, Gwiezdny Lariat, Kradzież Pędu (motion/gravity-grip.js), opakowuje F.post i F.aureola
F.wheel=abilityWheel(G,F); // koło zdolności pod klawiszem 5 (motion/ability-wheel.js)
F.clouds=cloudDeck(G,F); // kłęby chmur wokół kamery i tunel za bohaterem (motion/cloud-deck.js)
F.react=groundReact(G,F); // opakowuje F.post; ostatnie w kolejce, po ruchu i walce
if(F.breakage){const post=F.post;F.post=dt=>{post(dt);F.breakage.update(dt)}}
{const post=F.post,sharp=aniso(G);F.post=dt=>{post(dt);sharp(dt)}}
F.warm=warmup(G,F); // PERF: prekompilacja shaderów w tle po starcie (motion/warmup.js, ?warm=0 wyłącza)
{const q=new URLSearchParams(location.search);if(q.get('test')==='1'&&q.get('yard')==='1')import('./motion/drydock.js').then(m=>{F.yard=m.yard(G,F,ring)})}
addEventListener('keydown',e=>{
 if(!['Digit8','KeyL'].includes(e.code)||e.repeat||!S.running||S.mode!=='free'||S.over||F.dock||F.talk||paused||F.life.trip||W.ch||W.swing>0||W.lz)return; 
 if(e.code==='Digit8'){
   if(!bhs.length||F.boss||F.finale===1)return;
   const h=bhs[0],d=V(.42,-.54,-1).normalize();
   F.landed=F.depart=null;F.lift=F.windup=F.ja=F.jv=F.megaT=F.swim=0;F.megaFly=false;
   S.hover=true;ring.visible=true;H.spd=H.boost=0;H.gv.setScalar(0);
   H.pos.copy(h.ctr).addScaledVector(d,2250);H.q.setFromUnitVectors(V(0,0,1),d.negate());
   F.solids?.reset?.();chooseMeridianWeapon(1);msg(h.n,'PPM + LPM · traf w czarną dziurę');return
 }
 const q=F.armada.fleet.find(x=>!x.b&&available(x));if(!q)return;
 F.landed=F.depart=null;F.lift=F.windup=F.ja=F.jv=F.megaT=F.swim=0;F.megaFly=false;
 S.hover=true;ring.visible=true;H.spd=H.boost=0;H.gv.setScalar(0);
 const d=q.m.position.clone().sub(q.ctr).normalize();
 H.pos.copy(q.m.position).addScaledVector(d,625);
 H.q.setFromUnitVectors(V(0,0,1),d.negate());msg('Konwój','PPM + LPM · Błysk lub promień')
});
return F}
