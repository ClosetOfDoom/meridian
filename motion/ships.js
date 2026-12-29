/* Wspólny system jednostek: typy, HP, AI, etapy zniszczenia, rozpad kadłuba, sekwencja czarnej dziury.
   Każdy statek (kuter, transportowiec, wrak, jednostki cosmos i ekosystemu) to wpis `e` na liście ships/derel.
   Kontrolery ruchu (armada, cosmos, sektory, ekologia) ustawiają pozycję "nominalną". Ten moduł dodaje na końcu klatki:
   przesunięcie AI (off/ov), albo przejmuje ruch w trybie bezwładnym (e.free). */
import * as T from 'three';
import {gfx} from './gfx.js';
import {eclipsed} from './foe-mind.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),rnd=(a,b)=>a+Math.random()*(b-a),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const TYPES={
 fighter:{n:'MYŚLIWIEC',hp:4,res:8,mat:2,chunks:8,beh:'dodge'},
 cutter:{n:'KUTER',hp:5,res:8,mat:2,chunks:9,beh:'patrol'},
 transport:{n:'TRANSPORTOWIEC',hp:8,res:8,mat:3,chunks:12,beh:'flee'},
 miner:{n:'GÓRNICZY',hp:12,res:10,mat:5,chunks:16,beh:'mine'},
 freighter:{n:'FRACHTOWIEC',hp:20,res:14,mat:9,chunks:24,beh:'escort'},
 mother:{n:'OKRĘT-MATKA',hp:100,res:60,mat:36,chunks:46,beh:'defend'},
 wreck:{n:'WRAK',hp:6,res:8,mat:1,chunks:10,beh:'drift'}};
/* odporność na rodzaj obrażeń (1 = pełne). Wszystkie rodzaje działają na wszystkie typy. */
const RESIST={mother:{arrow:.6,ram:.3,collision:.3},freighter:{ram:.5,collision:.5},miner:{ram:.6}};
const LOD_FULL=14000,LOD_SIM=90000,BHK=2080,STAGE=['',' USZKODZONY',' USZKODZENIA SILNIKÓW',' PĘKNIĘTY KADŁUB',' AWARIA NAPĘDU'];
// odłamek kadłuba: poszarpany, wygięty płat poszycia (dawniej gładkie pudełko, z bliska czarny wielokąt na pół ekranu)
const torn=(seed,n,w,d,th,bend)=>{let q=seed;const r=()=>(q=(q*16807)%2147483647)/2147483647,sh=new T.Shape();
 for(let k=0;k<n;k++){const a=(k+r()*.55)/n*Math.PI*2,l=.5*(k%2?.55+.25*r():.8+.3*r());sh[k?'lineTo':'moveTo'](Math.cos(a)*l*w,Math.sin(a)*l*d)}
 const g=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:true,bevelThickness:th*.4,bevelSize:th*.5,bevelSegments:1,steps:1});g.translate(0,0,-th/2);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);p.setY(k,p.getY(k)+bend*(x*x-.08)+bend*.5*x*z)}g.computeVertexNormals();return g};
const geos=[torn(11,11,1.15,1,.07,.7),torn(23,9,1.7,.9,.16,-.8),torn(37,13,1.8,1.5,.34,.45),torn(53,8,.34,1.9,.1,.9)];
const gem=new T.IcosahedronGeometry(1,0);const matCache=new Map(),lamb=c=>{let m=matCache.get(c);if(!m){m=new T.MeshLambertMaterial({color:c,flatShading:true,emissive:new T.Color(c).lerp(new T.Color(0x5f7090),.35).multiplyScalar(.2)});
 // panele i nity w układzie odłamka, jaśniejszy przełom na krawędzi; tuż przy kamerze płat rozprasza się zamiast zasłaniać kadr
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDeb;varying float vDebN;varying float vDebZ;').replace('#include <project_vertex>','#include <project_vertex>\nvDeb=position;vDebN=abs(normal.y);vDebZ=-mvPosition.z;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDeb;varying float vDebN;varying float vDebZ;').replace('#include <color_fragment>',`#include <color_fragment>
   {float near=smoothstep(26.,95.,vDebZ);if(near<1.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>near)discard;
   vec2 q=vDeb.xz*vec2(3.1,4.3);vec2 c=abs(fract(q)-.5);float px=clamp(fwidth(q.x)+fwidth(q.y),.001,1.),seam=1.-smoothstep(.0,.05+px,.5-max(c.x,c.y));
   float id=fract(sin(dot(floor(q),vec2(12.99,78.23)))*43758.5),face=smoothstep(.45,.8,vDebN);
   diffuseColor.rgb*=mix(1.,mix(.72,1.28,id)*(1.-.55*seam*(1.-px)),face);
   diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.62,.6,.58),.55),diffuseColor.rgb,face);}`)};
 m.customProgramCacheKey=()=>'odlamek';matCache.set(c,m)}return m};
let glowTex;
function glow(){if(glowTex)return glowTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 for(const [t,a] of [[0,1],[.25,.7],[.6,.15],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');x.fillStyle=g;x.fillRect(0,0,64,64);return glowTex=new T.CanvasTexture(c)}
const sprite=(col,size,op=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow(),color:col,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(size);return s};
// PERF: próbka odłamka kadłuba (Lambert, flat) do prekompilacji (motion/warmup.js); materiał z tej samej pamięci podręcznej
export function debrisSample(){return new T.Mesh(geos[0],lamb(0x2a2d36))}
export function shipSystem(G,F,env){
 const {ships,derel}=env,{H,S,scene}=G,burst=(...a)=>G.burst(...a),emit=(...a)=>G.emit(...a);
 const t1=V(),t2=V(),t3=V(),t4=V(),qa=new T.Quaternion(),qb=new T.Quaternion(),mx=new T.Matrix4(),UP=V(0,1,0),eu=new T.Euler();
 const DEB=[],PKM=[],TRC=[];let hudT=0;
 const stats={hits:0,kills:0,rewards:0,debris:0,pickups:0,crashes:0,collisions:0,sucked:0};
 const all=()=>ships.concat(derel);
 const classify=e=>e.type||(derel.includes(e)?'wreck':e.external?'cutter':e.route?'cutter':'transport');
 function ensure(e){
  if(e.tp)return e;
  e.type=classify(e);e.tp=TYPES[e.type]||TYPES.transport;
  if(!e.maxSet)e.max=e.tp.hp;
  e.hr??=e.m.scale.x;e.sc0??=e.m.scale.x;e.off=V();e.ov=V();e.vl=V();e.pp=e.m.position.clone();e.fp=e.m.position.clone();e.nom=e.m.position.clone();e.w=V();e.free=false;
  e.ai={s:'idle',t:0,hurtT:-1e9,aggT:-1e9,plT:-1e9,att:V(),plAt:V(),n:0};e.stg=0;e.hitL=null;e.wob=0;e.tick=Math.random();
  return e}
 const rad=e=>e.hr??e.m.scale.x;
 const maxHp=e=>e.max||e.tp?.hp||4;
 const available=e=>e.m.visible&&!(e.dead>0||e.suck>0||e.dying>0)&&e!==F.dock;
 const hpFrac=e=>e.hp===undefined?1:clamp(e.hp/maxHp(e),0,1);
 const stageOf=e=>{const f=hpFrac(e);return f>=1?0:f>=.75?1:f>=.5?2:f>=.25?3:f>0?4:5};
 /* ——— obrażenia ——— */
 function hit(e,dmg,p,kind='energy',src='player',sim=false){
  ensure(e);if(!sim&&!available(e))return false;if(sim&&(e.dead>0||e.dying>0))return false;
  if(e.hp===undefined)e.hp=e.m.userData.dm=maxHp(e);
  dmg*=(RESIST[e.type]?.[kind]??1);e.hp-=dmg;e.lastSrc=src;stats.hits++;
  const a=e.ai;a.hurtT=S.t;
  /* kto zaatakował: otarcie o jednostkę z formacji albo skałę (env) nie kasuje pamięci o napastniku. Wcześniej myśliwiec trafiony przez
     gracza, który w uniku zderzył się z sąsiadem, „zapominał” o ataku i zamiast kontrataku wracał do szyku (kampania: ziarno 11 @30 Hz) */
  if(src!=='env'||!(S.t-a.aggT<20)){a.att.copy(src==='player'?H.pos:(p||e.m.position));a.src=src}
  if(src!=='env')a.aggT=S.t;
  if(src==='player'){a.plT=S.t;a.plAt.copy(H.pos);e.pDmg=(e.pDmg||0)+dmg}
  const near=e.m.visible&&e.m.position.distanceTo(H.pos)<LOD_FULL;
  if(near){const q=p||e.m.position;e.hitL=e.m.worldToLocal(q.clone());G.burst(q,10,rad(e)*2,.35,Math.max(2,rad(e)*.05),0xffa030);const p0=q.clone();G.AU?.at?G.AU.at(p0,()=>G.SFX.hit()):G.SFX.hit&&G.SFX.hit()}
  if(e.hp<=0){if(src!=='player')e.natural=true;kill(e,false);return true}
  const st=stageOf(e);if(st>e.stg){e.stg=st;onStage(e,st,near)}
  react(e,src);return true}
 function onStage(e,st,near){
  if(st===4)cripple(e);
  if(near&&st>=2){const q=e.m.position;burst(q,12,rad(e)*3,.5,Math.max(3,rad(e)*.06),st>=3?0xffd070:0xffa030);}}
 /* awaria napędu: statek traci sterowność, leci dalej z odziedziczoną prędkością i wiruje */
 function cripple(e){
  if(e.free||e.type==='wreck')return;toFree(e);
  e.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(.35,1.1));e.crip=true;if(e.lastSrc==='player')F.combat?.spin(e)}
 function toFree(e){if(e.free)return;e.free=true;e.fp.copy(e.pp);e.m.position.copy(e.pp);(e.fq||=new T.Quaternion()).copy(e.m.quaternion)}
 /* ——— zniszczenie ——— */
 function kill(e,sucked){
  ensure(e);if((!e.m.visible&&!e.sim)||e.dead>0||e.dying>0||e.rew)return;
  e.rew=true;
  if(!e.natural){F.kills++;env.qProg?.();const r=e.tp.res*(sucked?1.9:1);F.res+=r;stats.rewards++;e.pKill=true}
  stats.kills++;e.natural=false;
  if(F.dock===e)env.undock();
  if(sucked){finishSucked(e);return}
  e.dying=.4;e.dyT=0;e.hp=-1;e.stg=5;G.AU?.at?G.AU.at(e.m.position,()=>G.SFX.boom(.5),2200):G.SFX.boom&&G.SFX.boom(.5);e.onDeath?.(e)}
 function resetHull(e){const h=e.m.userData.hull||e.m.children[0];if(h&&e.hq0){h.quaternion.copy(e.hq0)}if(e.sc0)e.m.scale.setScalar(e.sc0)}
 function finishSucked(e){
  const q=e.m.position;burst(q,24,rad(e)*3,.7,Math.max(3,rad(e)*.06),0xffd070);G.AU?.at?G.AU.at(q,()=>G.SFX.boom(.5),2200):G.SFX.boom&&G.SFX.boom(.5);stats.sucked++;
  vanish(e);e.onDeath?.(e);if(e.eph)dispose(e)}
 function vanish(e){e.m.visible=false;e.dead=e.respawn??45;e.suck=0;e.dying=0;e.free=false;e.pulled=0;e.thr=1;for(const s of e.eng||[])s.visible=true;e.crip=false;e.bh=null;e.off.set(0,0,0);e.ov.set(0,0,0);e.w.set(0,0,0);resetHull(e);if(e.home)e.m.position.copy(e.home);e.qi=0;e.dis=0}
 function respawn(e){e.dead=0;e.free=false;e.crip=false;e.bh=null;e.wob=0;e.hp=undefined;e.rew=false;e.stg=0;e.pDmg=0;e.pKill=false;e.hitL=null;e.callT=undefined;e.escorts=undefined;e.m.visible=!e.hideOnRespawn;e.m.scale.setScalar(e.sc0||e.m.scale.x);if(e.home)e.m.position.copy(e.home);e.pp.copy(e.m.position);e.fp.copy(e.m.position);e.vl.set(0,0,0);e.ai.s='idle';e.ai.hurtT=e.ai.aggT=e.ai.plT=-1e9;e.task=null;e.onRespawn?.(e)}
 /* ——— rozpad kadłuba ——— */
 function hullColors(e){
  if(e.hc)return e.hc;const out=[];e.m.traverse(o=>{if(o.isMesh&&out.length<4){const c=o.material?.color;if(c){const h=c.getHex();out.push(h>0xe8e8e8?0x7f8998:h)}}});
  if(!out.length)out.push(0x7f8998);out.push(0x2a2d36);return e.hc=out}
 function breakup(e){
  if(e.m.position.distanceTo(H.pos)>LOD_SIM)return;
  F.combat?.explode(e);
  const q=e.m.position.clone(),r=rad(e),n=Math.min(e.tp.chunks,onScreenBudget()),cols=hullColors(e),vin=e.vl;
  /* błysk i powłoka iskier: kulista, bez dymu i słupów ognia */
  burst(q,26,r*2.4,.55,Math.max(3,r*.05),0xffc070);burst(q,14,r*3.2,.4,Math.max(2,r*.04),0xffffff);
  for(let i=0;i<Math.min(60,10+n*2);i++){const d=t1.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),s=r*rnd(.6,2.4);emit(q.x+d.x*r*.3,q.y+d.y*r*.3,q.z+d.z*r*.3,vin.x+d.x*s,vin.y+d.y*s,vin.z+d.z*s,rnd(.5,1.3),Math.max(1.6,r*.03),i%3?0xffb060:0xfff0d0,.15)}
  const ring=sprite(0xffd090,r*(F.combat?.6:1.2),F.combat?.45:.8);ring.position.copy(q);scene.add(ring);DEB.push({m:ring,sp:1,t:0,life:F.combat?.35:.7,r:r*(F.combat?.6:1.2),v:V(),w:V()});
  for(let i=0;i<n;i++){
   const g=geos[i%geos.length],m=new T.Mesh(g,lamb(cols[i%cols.length]));const s=r*rnd(.07,.2);
   m.scale.set(s*rnd(.6,1.6),s*rnd(.5,1.2),s*rnd(.6,1.6));
   const d=V(rnd(-1,1),rnd(-.8,.8),rnd(-1,1)).normalize();m.position.copy(q).addScaledVector(d,r*rnd(.1,.55));m.quaternion.setFromUnitVectors(UP,d);
   scene.add(m);if(i>=n*gfx.debris)m.visible=false;const sp=r*rnd(.15,.7)+12; // limit odłamków: tylko rysowanie, losowania bez zmian
   DEB.push({m,v:vin.clone().addScaledVector(d,sp),w:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(rnd(.6,4.5)),t:0,life:rnd(5,9),r:s,hot:rnd(.6,1.4),cold:i%4===0});stats.debris++}
  /* wrak: duży, ciemny odłamek dryfuje dłużej */
  if(e.tp!==TYPES.wreck||true){const m=new T.Mesh(geos[2],lamb(0x2a2d36)),s=r*.34;m.scale.set(s*1.4,s*.7,s);m.position.copy(q);scene.add(m);
   DEB.push({m,v:vin.clone().multiplyScalar(.55).addScaledVector(t2.set(rnd(-1,1),rnd(-.4,.4),rnd(-1,1)),r*.08),w:V(rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4)),t:0,life:rnd(150,220),r:s,hulk:1})}
  /* surowce do zebrania */
  const mats=e.tp.mat;for(let i=0;i<mats;i++)addMat(q.clone().addScaledVector(t3.set(rnd(-1,1),rnd(-.5,.5),rnd(-1,1)),r*.4),vin.clone().multiplyScalar(.8).addScaledVector(t4.set(rnd(-1,1),rnd(-.6,.6),rnd(-1,1)),rnd(8,26)+r*.1),e.type==='mother'?5:e.type==='freighter'?3:2)}
 const onScreenBudget=()=>Math.max(6,70-DEB.length);
 function dropPk(p){scene.remove(p.m);p.m.material.dispose();p.g.material.dispose()}
 function addMat(p,v,val){
  if(PKM.length>90)return;const m=new T.Mesh(gem,new T.MeshBasicMaterial({color:0x7affc8}));m.scale.setScalar(5);m.position.copy(p);scene.add(m);
  const g=sprite(0x7affc8,26,.7);m.add(g);PKM.push({m,g,v,t:0,life:130,val});stats.pickups++}
 /* ——— odłamki, surowce, pociski ——— */
 function debrisUpdate(dt){
  for(let i=DEB.length-1;i>=0;i--){const d=DEB[i];d.t+=dt;const k=d.t/d.life;
   if(d.sp){d.m.scale.setScalar(d.r*(1+k*3.2));d.m.material.opacity=.7*(1-k)*(1-k)} // COMBAT2: poświata nie zalewa kadru
   else{if(d.bh){t1.copy(d.bh.c).sub(d.m.position);const L=t1.length();if(L<d.bh.Rs*1.02)d.t=d.life;else d.v.addScaledVector(t1.multiplyScalar(1/L),BHK*Math.pow(d.bh.Rs/L,2)*dt)}
    d.m.position.addScaledVector(d.v,dt);angStep(d.m.quaternion,d.w,dt);
    if(d.hulk){d.m.visible=d.m.position.distanceTo(H.pos)<LOD_SIM}
    else{
     if(k>.7)d.m.scale.multiplyScalar(1-dt*1.2*(k-.7));
     if(d.hot>0&&k<.5&&Math.random()<dt*7&&d.m.position.distanceToSquared(H.pos)<4e7){const p=d.m.position;emit(p.x,p.y,p.z,d.v.x*.2+rnd(-4,4),d.v.y*.2+rnd(-4,4),d.v.z*.2+rnd(-4,4),rnd(.3,.6),Math.max(1.5,d.r*.18),d.cold?0x7fd8ff:0xff9a40,1)}}}
   if(k>=1){scene.remove(d.m);if(d.sp)d.m.material.dispose();DEB.splice(i,1)}}
  for(let i=PKM.length-1;i>=0;i--){const p=PKM[i];p.t+=dt;p.m.position.addScaledVector(p.v,dt);p.v.multiplyScalar(1-dt*.4);p.m.rotation.x+=dt*2;p.m.rotation.y+=dt*1.3;
   t1.copy(H.pos).sub(p.m.position);const d=t1.length();
   if(d<420&&!F.dock){p.v.addScaledVector(t1.normalize(),(1-d/420)*dt*900)}
   p.g.material.opacity=.45+.3*Math.sin(S.t*6+i)+(p.t>p.life-12?-.3:0);
   if(d<70){F.res+=p.val;stats.pickups--;F.matGot=(F.matGot||0)+p.val;G.msg('+'+p.val+' MATERII','z wraku statku');G.burst(p.m.position,6,60,.3,3,0x7affc8);dropPk(p);PKM.splice(i,1);continue}
   if(p.t>p.life){dropPk(p);PKM.splice(i,1)}}
  for(let i=TRC.length-1;i>=0;i--){const s=TRC[i];s.t+=dt;const end=s.trafi?homing(s,dt):s.t>s.life;if(!end){s.s.position.addScaledVector(s.v,dt);s.s.material.opacity=s.solid?Math.min(1,(s.life-s.t)*4+(s.trafi?1:0)):1-s.t/s.life}if(end){scene.remove(s.s);s.s.material.dispose();TRC.splice(i,1)}}}
 function angStep(q,w,dt){const a=w.length()*dt;if(a<1e-6)return;qa.setFromAxisAngle(t4.copy(w).normalize(),a);q.premultiply(qa)}
 function pulse(p,r,col=0xffd070){const s=sprite(col,r,.8);s.position.copy(p);scene.add(s);DEB.push({m:s,sp:1,t:0,life:1.1,r,v:V(),w:V()})}
 /* pocisk kosmetyczny (wrogi ogień nie rani bohatera: bez zmian balansu) */
 function tracer(from,to,col=0xff7a50,spread=40){
  if(TRC.length>40)return null;stats.tracers=(stats.tracers||0)+1;const s=sprite(col,16,1);s.position.copy(from);scene.add(s);
  const v=t1.copy(to).sub(from).normalize().multiplyScalar(1100);v.x+=rnd(-spread,spread);v.y+=rnd(-spread,spread);v.z+=rnd(-spread,spread);const q={s,v:v.clone(),t:0,life:1.6};TRC.push(q);return q}
 /* strzał statku w statek: celny pocisk dolatuje do kadłuba i dopiero wtedy zabiera HP, chybiony mija cel. Poza zasięgiem widzenia gracza
    (near=false) i przy pełnej puli pocisków obrażenia od razu. O trafieniu decyduje ten sam rzut co dawniej, w tej samej kolejności losowań */
 const VOLLEY=2600;
 function volley(e,tgt,col,dmg,chance,near){
  const q=near?tracer(e.m.position,tgt.m.position,col,40):null,on=Math.random()<chance,from=e.m.position.clone();
  if(!q){if(on)hit(tgt,dmg,from,'laser','npc',true);return}
  const d=tgt.m.position.distanceTo(from);q.life=d/VOLLEY+.35;q.cel=tgt;q.solid=true;
  if(on)q.trafi=()=>{if(!hit(tgt,dmg,from,'laser','npc',true)||!tgt.m.visible)return;tgt.hitL=tgt.m.worldToLocal(q.s.position.clone());G.burst(q.s.position,8,rad(tgt),.25,Math.max(2,rad(tgt)*.05),col)};
  else{t2.copy(q.v).addScaledVector(t1.copy(tgt.m.position).sub(from).normalize(),-q.v.dot(t1));if(t2.lengthSq()<1)t2.set(0,1,0).cross(t1);t2.normalize();q.v.copy(tgt.m.position).addScaledVector(t2,rad(tgt)*1.7).sub(from).setLength(VOLLEY)}}
 /* prowadzi celny pocisk do kadłuba celu; true = doleciał */
 function homing(s,dt){if(!s.cel.m.visible){s.trafi();return true}const c=s.cel.pp||s.cel.m.position/* miejsce widoczne, nie punkt trasy */,r=rad(s.cel)*.8,d=t1.copy(c).sub(s.s.position).length(),step=VOLLEY*dt;
  if(d-r<=step){if(d>r)s.s.position.addScaledVector(t1.divideScalar(d),d-r);s.trafi();return true}
  s.v.copy(t1).multiplyScalar(VOLLEY/d);return false}
 /* ——— sterowanie przesunięciem AI ——— */
 /* telemetria testowa: F.fleet.logOn=true -> F.fleet.log (zdarzenia zmian stanu AI, zadan eskorty); bez wplywu na symulacje */
 const LOG=[];function lg(e,ev,x){if(!api.logOn)return;if(LOG.length>6000)LOG.shift();LOG.push({t:+S.t.toFixed(2),id:e.tick??e.id,type:e.type,ev,...x})}
 function go(e,s,why,t){const a=e.ai;if(a.s!==s&&api.logOn)lg(e,'state',{from:a.s,to:s,why,pos:e.m.position.toArray().map(Math.round),d:Math.round(e.m.position.distanceTo(H.pos)),dt:e.task?.tgt?Math.round(e.m.position.distanceTo(e.task.tgt.m.position)):null});a.s=s;if(t!==undefined)a.t=t}
 function endTask(e,why){if(e.task){lg(e,'task-end',{why,tgt:e.task.tgt?.tick??e.task.tgt?.id,dt:e.task.tgt?Math.round(e.m.position.distanceTo(e.task.tgt.m.position)):null});e.task=null}}
 function seek(e,tgt,maxV,acc,dt){
  t1.copy(tgt).sub(e.off);const d=t1.length();const want=d>1e-3?t1.multiplyScalar(Math.min(maxV,d*1.6)/d):t1.set(0,0,0);
  if(e.held>S.t)return; // statek przytrzymany mieczem nie ma ciągu (motion/combat-feel.js)
  t2.copy(want).sub(e.ov);const l=t2.length(),lim=acc*dt;if(l>lim)t2.multiplyScalar(lim/l);e.ov.add(t2)}
 function faceVel(e,dt,dir,w=4){
  if(dir.lengthSq()<1e-4)return;mx.lookAt(t4.set(0,0,0),t3.copy(dir).negate().normalize(),UP);qb.setFromRotationMatrix(mx);e.m.quaternion.slerp(qb,1-Math.exp(-w*dt))}
 /* src 'env' = kolizja z jednostką lub skałą, nie atak: statek odskakuje, ale nie wzywa eskorty ani nie wypuszcza myśliwców. Wcześniej
    dwa frachtowce, które się otarły, odbierały eskortę temu, którego naprawdę zaatakował gracz */
 function react(e,src){
  const a=e.ai,T0=e.type,attacked=src!=='env';
  if(e.free||e.ctlLocked)return;
  if((T0==='fighter'||T0==='cutter')&&hpFrac(e)<.35&&a.s!=='flee'){go(e,'flee','hp<35%',20)}
  else if(T0==='fighter'&&a.s==='idle'){go(e,'dodge','trafiony',.9);jink(e,rad(e)*7)}
  else if(T0==='cutter'&&a.s==='idle'){go(e,'dodge','trafiony',1.2);jink(e,rad(e)*3)}
  else if(T0==='transport'&&a.s!=='flee'){go(e,'flee','trafiony',25)}
  else if(T0==='miner'&&a.s!=='flee'){go(e,'flee','trafiony',20);e.mining=false}
  else if(T0==='freighter'){if(a.s==='idle'||a.s==='dodge'){go(e,'dodge','trafiony',1)}if(attacked)callEscort(e)}
  else if(T0==='mother'&&attacked){callEscort(e);launch(e)}
  if(e.convoy&&attacked)e.convoy.alarm?.(e)}
 function jink(e,mag){t1.copy(e.ai.att).sub(e.m.position).normalize();t2.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));t3.crossVectors(t1,t2).normalize();e.ov.addScaledVector(t3,mag)}
 /* ——— eskorta, okręt-matka ——— */
 /* Wybuch (i najazd piratów) obejmuje kilka frachtowców naraz; każdy woła eskortę i odbierał sobie nawzajem tych samych myśliwców
    (ostatni wołający wygrywał, pierwszy zostawał bez eskorty). Wolni myśliwcy mają pierwszeństwo; zajęty ochroną innego żywego
    celu jest brany dopiero, gdy wolnych w zasięgu brakuje. */
 function defending(x,e,now){return busyElsewhere(x,e,now)&&now-(x.task.tgt.ai?.hurtT??-1e9)<30}
 function busyElsewhere(x,e,now){const k=x.task;return !!(k&&k.k==='guard'&&k.tgt!==e&&now<k.until&&k.tgt&&!(k.tgt.dead>0)&&!(k.tgt.dying>0))}
 /* pierwszeństwo: wolny → zajęty ochroną kogoś, komu już nic nie grozi → uciekający (ciężko uszkodzony ruszy dopiero po ucieczce) */
 const escRank=(x,e,now)=>(busyElsewhere(x,e,now)?1e5:0)+(x.ai?.s==='flee'?2e5:0)+x.m.position.distanceTo(e.m.position);
 function callEscort(e,retry=false){
  const now=S.t;if(now-(e.callT??-1e9)<(retry?8:30))return;e.callT=now;
  const pool=all().filter(x=>x!==e&&x.type==='fighter'&&x.faction!=='pirate'&&!x.free&&!x.eph&&x.m.visible&&!(x.dead>0)&&x.m.position.distanceTo(e.m.position)<30000&&!defending(x,e,now)).sort((a,b)=>escRank(a,e,now)-escRank(b,e,now)).slice(0,e.type==='mother'?4:3);
  lg(e,'escort-call',{fr:e.m.position.toArray().map(Math.round),pool:pool.map(x=>({id:x.tick??x.id,d:Math.round(x.m.position.distanceTo(e.m.position)),s:x.ai.s}))});
  pool.forEach((x,i)=>{ensure(x);if(busyElsewhere(x,e,now))lg(x,'task-steal',{from:x.task.tgt.tick??x.task.tgt.id});x.task={k:'guard',tgt:e,until:now+60,i};lg(x,'task-start',{tgt:e.tick??e.id,i,d:Math.round(x.m.position.distanceTo(e.m.position)),s:x.ai.s})});
  if((!retry||pool.length)&&e.m.position.distanceTo(H.pos)<30000){G.msg(e.tp.n+' WZYWA ESKORTĘ',pool.length?pool.length+' myśliwców w drodze':'brak wolnej eskorty');pulse(e.m.position,rad(e)*1.6,0xffd070)}
  e.escorts=pool.length}
 function launch(e){
  const now=S.t;if(now-(e.launchT??-1e9)<8||!F.cosmos?.spawn)return;e.launchT=now;e.kids=(e.kids||[]).filter(k=>!k.gone);
  const want=Math.min(6,(e.launchN=(e.launchN||0)+2));
  while(e.kids.length<want){const k=F.cosmos.spawn('fighter',e);if(!k)break;e.kids.push(k);k.mother=e}
  if(e.m.position.distanceTo(H.pos)<30000)G.msg('OKRĘT-MATKA WYPUSZCZA MYŚLIWCE',e.kids.length+' w powietrzu')}
 /* ——— AI jednostek ——— */
 /* w think() e.m.position to punkt trasy; widoczne miejsce statku to e.pp (stąd leci strzał i liczy się dystans)
    czysta linia ognia: planeta ani inny statek nie stoi między strzelcem a bohaterem */
 function lineOfFire(e,from){const hp=H.pos;for(const b of env.defs)if(!(b.absT>0)&&b.R&&eclipsed(from,hp,b.ctr,b.R*1.02))return false;
  for(const x of ships){if(x===e||x===e.mother||x.mother===e||!x.m.visible||x.dead>0||x.dying>0)continue;const p=x.pp||x.m.position;if(p.distanceToSquared(hp)<from.distanceToSquared(hp)&&eclipsed(from,hp,p,rad(x)*.7))return false}
  return true}
 /* widoczne ładowanie ataku i wrogi statek przed bohaterem: po chwili reakcji część pilotów robi unik (raz na ładowanie) */
 function wary(e,dt){const a=e.ai,W=F.W,c=!!W&&(W.cK>.05||W.ch&&(W.bhK>.05||W.lzK>.05));if(!c){a.saw=0;a.rt=0;return}
  if(!a.saw){a.saw=1;t1.copy(e.pp).sub(H.pos);const d=t1.length();a.rt=d<2600&&t1.dot(G.fwd)>d*.96&&Math.random()<.55?rnd(.35,.6):0}
  if(a.rt>0&&(a.rt-=dt)<=0){a.att.copy(H.pos);jink(e,Math.max(260,rad(e)*5))}}
 /* ciężkie jednostki: ładowanie działa widoczne przed salwą, potem długa przerwa */
 function battery(e,dt,wind,shots,pause,col,spread){const a=e.ai;
  if(a.wind>0){a.wind-=dt;if(a.wind<=0){(a.gun||=V()).copy(e.pp).addScaledVector(t1.copy(H.pos).sub(e.pp).normalize(),rad(e)*.55);for(let i=0;i<shots;i++){t2.set(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).multiplyScalar(rad(e)*.25).add(a.gun);tracer(t2,H.pos,col,spread)}a.n=pause}return}
  if((a.n-=dt)>0)return;(a.gun||=V()).copy(e.pp).addScaledVector(t1.copy(H.pos).sub(e.pp).normalize(),rad(e)*.55);
  if(!lineOfFire(e,a.gun)){a.n=.4;return}a.wind=wind;pulse(a.gun,rad(e)*.35,col)}
 function flee(e,dt,spd){
  t1.copy(e.nom).add(e.off).sub(e.ai.att);t1.y*=.3; /* od statku (trasa + odchylenie), nie od samego punktu trasy: gdy trasa mijała napastnika, kierunek się odwracał i statek wracał na niego */if(t1.lengthSq()<1)t1.set(1,0,0);t1.normalize();
  const wv=Math.sin(S.t*1.3+e.tick*9)*rad(e)*3;t2.crossVectors(t1,UP).normalize().multiplyScalar(wv);
  t3.copy(t1).multiplyScalar(7000).add(t2);seek(e,t3,spd,spd*.9,dt);faceVel(e,dt,e.ov.lengthSq()>30?e.ov:t1,3)}
 function think(e,dt,near){
  const a=e.ai,hp=H.pos,now=S.t;if(e.free)return;
  const hurtAgo=now-a.hurtT;
  if(a.t>0)a.t-=dt;
  const wants=e.task;
  if(wants&&now>wants.until){endTask(e,'wygasło (60 s)')}
  switch(e.type){
   case 'fighter':case 'cutter':{
    if(a.s==='flee'){flee(e,dt,e.type==='fighter'?640:480);if(a.t<=0&&hurtAgo>12)go(e,'idle','koniec ucieczki');break}
    if(a.s==='dodge'&&a.t<=0){go(e,e.type==='fighter'&&hpFrac(e)>.25&&now-a.plT<8?'counter':'idle','koniec uniku',4.5)} // kontratak i pościg celują w gracza, więc tylko po trafieniu przez gracza
    else if(a.s==='counter'){e.ov.multiplyScalar(Math.exp(-dt*2.5));wary(e,dt);faceVel(e,dt,t1.copy(hp).sub(e.pp),5);
     if(near&&(a.n-=dt)<=0){if(lineOfFire(e,e.pp)){a.n=.55;tracer(e.pp,hp)}else{a.n=.3;a.t=Math.min(a.t,.6)}}
     if(a.t<=0){go(e,'chase','koniec kontrataku',22)}}
    else if(a.s==='chase'){
     // dystans ok. 700 j.; gdy bohater podchodzi, myśliwiec odskakuje dalej i szybciej okrąża; bez czystej linii ognia zmienia miejsce na okręgu
     const d0=e.pp.distanceTo(hp);wary(e,dt);a.wide=clamp((a.wide||0)+(d0<430?dt*1.6:-dt*.35),0,1);a.turn=(a.turn||0)+a.wide*dt*.9;
     const ang=now*.6+e.tick*6.28+a.turn,rr=700+520*a.wide;t2.set(Math.cos(ang)*rr,rnd(-1,1)*20+Math.sin(ang*1.7)*160,Math.sin(ang)*rr);
     t3.copy(hp).add(t2).sub(e.nom);seek(e,t3,620,900,dt);faceVel(e,dt,e.ov,5);
     if(near&&(a.n-=dt)<=0){if(lineOfFire(e,e.pp)){a.n=1.1;tracer(e.pp,hp,0xff7a50,70)}else{a.n=.3;a.turn+=.25}}
     if(a.t<=0||F.landed||e.m.position.distanceTo(hp)>12000||e.hp/maxHp(e)<.25){go(e,'idle',a.t<=0?'koniec pościgu (czas)':F.landed?'gracz wylądował':e.m.position.distanceTo(hp)>12000?'cel dalej niż 12000':'hp<25%')}}
    else if(a.s==='dodge'){faceVel(e,dt,e.ov,5)}
    if(a.s==='idle'&&wants?.k==='guard'){
     const g=wants.tgt;if(!g||g.dead>0||g.dying>0||!g.m.visible){endTask(e,!g?'brak celu':(g.dead>0||g.dying>0)?'cel zniszczony':'cel niewidoczny (LOD)')}
     else{const ang=now*.25+wants.i*2.1,rr=rad(g)*1.9+250;t2.set(Math.cos(ang)*rr,Math.sin(ang*1.3)*rr*.25,Math.sin(ang)*rr);
      t3.copy(g.m.position).add(t2).sub(e.nom);seek(e,t3,700,700,dt);faceVel(e,dt,e.ov,3);
      if(now-g.ai.plT<8&&g.ai.plAt.distanceTo(g.m.position)<4000){go(e,'chase','obrona celu: gracz trafil frachtowiec',14);e.ai.att.copy(g.ai.plAt)}}}
    else if(a.s==='idle'&&(e.off.lengthSq()>4||e.ov.lengthSq()>4)){seek(e,t3.set(0,0,0),500,500,dt)}
    break}
   case 'transport':case 'miner':{
    const spd=e.type==='miner'?260:520;
    if(a.s==='flee'){flee(e,dt,spd);if(a.t<=0&&hurtAgo>15)go(e,'idle','koniec ucieczki')}
    else if(e.off.lengthSq()>4||e.ov.lengthSq()>4)seek(e,t3.set(0,0,0),380,260,dt);
    break}
   case 'freighter':{
    if(a.s==='dodge'&&a.t<=0)go(e,'idle','koniec uniku');
    if(e.escorts===0&&now-a.aggT<45)callEscort(e,true); // nikt nie był wolny: wezwanie ponawiane co 8 s, aż ktoś się zwolni
    if(hpFrac(e)<.5&&hurtAgo<30){t1.copy(e.nom).sub(a.att).normalize().multiplyScalar(5000);seek(e,t1,150,60,dt);faceVel(e,dt,e.ov,2)}
    else if(e.off.lengthSq()>4||e.ov.lengthSq()>4)seek(e,t3.set(0,0,0),160,60,dt);
    if(near&&(now-a.plT<6||a.wind>0))battery(e,dt,.9,3,3.2,0xffd070,90)
    break}
   case 'mother':{
    if(hurtAgo<30){if(near&&now-a.plT<30)battery(e,dt,1.1,5,2.6,0xff8860,120)
     if(hurtAgo<6&&now-(e.launchT??-1e9)>8)launch(e)}
    if(e.off.lengthSq()>4||e.ov.lengthSq()>4)seek(e,t3.set(0,0,0),120,40,dt);
    break}}
  /* eskortowane myśliwce z okrętu-matki: po czasie wracają */
  if(e.mother&&!(e.mother.dead>0||e.mother.dying>0||e.mother.free)){if(a.s==='idle'||now-(e.born||0)>70){t3.set(0,0,0);seek(e,t3,650,800,dt);faceVel(e,dt,e.ov,4);if(e.off.length()<rad(e)*3&&now-(e.born||0)>70)dispose(e)}}
  else if(e.mother&&!e.free){
   /* myśliwiec zadokowany w kadłubie matki (wrócił) znika razem z nią, jak przy zwykłym powrocie; reszta leci dalej sama */
   if(e.pp.distanceTo(e.mother.m.position)<rad(e.mother)){dispose(e);return}
   toFree(e);e.vl.copy(e.ov);e.mother=null}}
 function dispose(e){e.gone=true;e.m.visible=false;const i=ships.indexOf(e);if(i>=0)ships.splice(i,1);F.cosmos?.drop?.(e)}
 /* ——— czarna dziura: zakrzywienie, przyspieszenie, rozciąganie, dezintegracja ——— */
 function bhStep(e,dt,c,Rs,k,fixed,src){
  t1.copy(c).sub(e.m.position);const d=t1.length(),dn=Math.max(d,Rs*.2);t1.multiplyScalar(1/dn);
  if(!e.bh){e.bh={t:0};if(F.dock===e)env.undock();if(!e.free){e.vl.copy(e.vl);toFree(e)}if(!e.crip)e.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(.25);e.ai.s='bh'}
  const B=e.bh;B.t+=dt;B.d=d;if(src)B.src=src;
  const acc=BHK*Math.pow(Rs/dn,2)*k;e.vl.addScaledVector(t1,acc*dt);
  /* dysk akrecyjny: wirowanie i hamowanie ruchu stycznego prowadzą do spirali */
  t2.crossVectors(UP,t1).normalize();e.vl.addScaledVector(t2,acc*.32*dt);
  const vr=e.vl.dot(t1);e.vl.addScaledVector(t3.copy(e.vl).addScaledVector(t1,-vr),-dt*.18*Math.min(3,Rs/dn));
  const q=sm(5*Rs,1.2*Rs,d);B.q=q;e.suck=Math.max(.001,clamp(Math.max(e.suck||0,q*.9),0,1));e._s=S.t+1e6;
  /* rozciąganie wzdłuż osi do dziury */
  t3.copy(t1).negate();mx.lookAt(t4.set(0,0,0),t3,UP);qb.setFromRotationMatrix(mx);e.m.quaternion.slerp(qb,1-Math.exp(-dt*(1.5+q*7)));
  const s0=e.sc0,st=1+q*q*3.2,th=1-q*.6;e.m.scale.set(s0*th,s0*th,s0*st);
  /* dezintegracja: odrywają się kawałki kadłuba i spadają do dziury */
  if(d<2.2*Rs){B.dis=(B.dis||0)+dt;const rate=(1-d/(2.2*Rs))*60;B.acc=(B.acc||0)+dt*rate;
   while(B.acc>=1&&DEB.length<110){B.acc--;shed(e,c,Rs)}}
  const fin=d<Rs*1.04||B.t>16||(B.dis||0)>4.5;
  if(fin){e.natural=fixed?true:e.natural;e.dis=1;if(B.src)B.src.absorbed=(B.src.absorbed||0)+1;kill(e,true)}
 }
 function shed(e,c,Rs){
  stats.shed=(stats.shed||0)+1;
  const cols=hullColors(e),m=new T.Mesh(geos[(Math.random()*4)|0],lamb(cols[(Math.random()*cols.length)|0])),s=rad(e)*rnd(.05,.14);
  m.scale.set(s*rnd(.6,1.5),s*rnd(.5,1.1),s*rnd(.6,1.6));m.position.copy(e.m.position).addScaledVector(t2.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)),rad(e)*.35);scene.add(m);
  t1.copy(c).sub(m.position).normalize();DEB.push({m,v:e.vl.clone().multiplyScalar(.9).addScaledVector(t1,rnd(60,200)),w:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(rnd(1,5)),t:0,life:rnd(1.6,3),r:s,hot:.8,bh:{c:c.clone(),Rs}})}
 /* ——— kolizje ——— */
 // daleko od gracza: tylko wypchnięcie z planety, bez rozbijania (inaczej górnik w pościgu za skałą przelatuje przez wnętrze)
 function planetOut(e){const pos=e.m.position,r=rad(e);for(const b of env.defs){if(b.absT>0||b.made&&!b.R)continue;t1.copy(pos).sub(b.ctr);const L=t1.length(),R=b.R+5+r*.6;if(L>=R)continue;
  t1.multiplyScalar(1/Math.max(L,1));pos.copy(b.ctr).addScaledVector(t1,R);e.off.copy(pos).sub(e.nom||pos);const vn=e.ov.dot(t1);if(vn<0)e.ov.addScaledVector(t1,-vn)}}
 function collide(e,dt,near){
  if(!near||e.dying>0)return;const r=rad(e),pos=e.m.position;
  /* planety */
  for(const b of env.defs){if(b.absT>0||b.made&&!b.R)continue;t1.copy(pos).sub(b.ctr);const L=t1.length(),surf=b.R*1.0+5;
   if(L<surf+r*.6){t1.multiplyScalar(1/Math.max(L,1));
    if(e.free&&e.vl.length()>25&&!e.bh){stats.crashes++;pos.copy(b.ctr).addScaledVector(t1,surf+r*.6);e.hp=Math.min(e.hp??1,0);e.vl.reflect(t1).multiplyScalar(.3);if(e.m.position.distanceTo(H.pos)<LOD_FULL)burst(pos,18,r*2,.5,Math.max(3,r*.05),0xffa860);e.natural=true;kill(e,false)}
    else{pos.copy(b.ctr).addScaledVector(t1,surf+r*.6);const vn=e.vl.dot(t1);if(vn<0)e.vl.addScaledVector(t1,-vn);e.off.copy(pos).sub(e.nom||pos);e.ov.addScaledVector(t1,Math.max(0,-e.ov.dot(t1)))}}}
  /* sanktuarium; statek na trasie konstelacji także przy strażniku bez sanktuarium (unik i odrzut dochodzą po trasie) */
  if(!e.bh&&(F.sanct?.expel(pos,r,t1)||e.c&&env.keep(pos,e.hr||230,t1))){if(e.free){const vn=e.vl.dot(t1);if(vn<0)e.vl.addScaledVector(t1,-vn)}else{e.off.copy(pos).sub(e.nom||pos);const vn=e.ov.dot(t1);if(vn<0)e.ov.addScaledVector(t1,-vn)}}
  /* asteroidy */
  const A=G.A;if(A&&e.m.position.lengthSq()<4e7){for(let i=0;i<A.length;i++){const o=A[i];if(!o.alive||o.mine)continue;const dd=pos.distanceTo(o.p);if(dd<o.s+r*.55){
    t1.copy(pos).sub(o.p).normalize();pos.copy(o.p).addScaledVector(t1,o.s+r*.55);
    if(e.free){const vn=e.vl.dot(t1);if(vn<0)e.vl.addScaledVector(t1,-vn*1.6)}else e.ov.addScaledVector(t1,rad(e)*2);
    if(S.t-(e.rockT||0)>1){e.rockT=S.t;stats.collisions++;hit(e,e.free?Math.min(2,e.vl.length()/80):.5,pos,'collision','env')}
    break}}}
  /* bohater: taran przy dużej prędkości */
  if(!F.landed&&!F.dock&&H.spd>260&&S.t-(e.ramT||0)>.8){const d=pos.distanceTo(H.pos);if(d<r*.7+10){e.ramT=S.t;stats.collisions++;t1.copy(pos).sub(H.pos).normalize();if(e.free)e.vl.addScaledVector(t1,H.spd*.4);else e.ov.addScaledVector(t1,H.spd*.5);
    e.ai.att.copy(H.pos);hit(e,H.spd>480?4:2,pos,'ram','player')}}}
 const pairT=[];
 function pairs(list,dt=1/60){
  const kq=Math.min(3,dt*60); // impuls rozpychania na klatkę 60 Hz przeliczony na krok (ta sama sztywność przy 30/60/120 Hz)
  /* kolizje jednostka–jednostka tylko w pobliżu gracza; impuls zależy od mas, jest ograniczony; matka i jej myśliwce się nie zderzają */
  for(let i=0;i<list.length;i++){const a=list[i];for(let j=i+1;j<list.length;j++){const b=list[j];
   if(a.mother===b||b.mother===a||(a.mother&&a.mother===b.mother))continue;
   const ra=rad(a),rb=rad(b),R=ra*.6+rb*.6;t1.copy(a.m.position).sub(b.m.position);const d2=t1.lengthSq();if(d2>R*R||d2<1e-6)continue;
   const d=Math.sqrt(d2);t1.multiplyScalar(1/d);const push=Math.min(R-d,R*.5);
   for(const [u,sg,w] of [[a,1,rb/(ra+rb)],[b,-1,ra/(ra+rb)]]){const dv=Math.min(380,push*2.2)*w*kq;if(u.free)u.vl.addScaledVector(t1,sg*dv*1.4);else u.ov.addScaledVector(t1,sg*dv)}
   if(S.t-(a.colT||0)>1.2&&S.t-(b.colT||0)>1.2){a.colT=b.colT=S.t;stats.collisions++;const rel=a.vl.distanceTo(b.vl);if(rel>30||a.free||b.free){hit(a,1,null,'collision','env');hit(b,1,null,'collision','env')}}}}}
 /* ——— główna aktualizacja ——— */
 /* COMBAT2: trafienia liczone na pozycji widocznej. combat() biegnie po kontrolerach tras (cosmos, life, armada), a przed update(),
    więc e.m.position to wtedy punkt trasy bez uniku/odrzutu (off) albo bez dryfu (fp). showSeen() podstawia pozycję widoczną na czas
    combat(), hideSeen() oddaje kontrolerowi jego punkt. Statek bez zapisu z kontrolera w tej klatce stoi już na swoim miejscu (pp). */
 const seen=[];let seenN=0;
 function showSeen(){seenN=0;const put=e=>{
   if(!e.tp||e.gone||!e.m.visible||e.dead>0||e.dying>0||e.m.position.equals(e.pp))return;
   if(!e.free&&(e.type==='wreck'||e.off.lengthSq()<1e-6))return;
   const r=seen[seenN]||(seen[seenN]={e:null,nom:V(),at:V()});seenN++;r.e=e;r.nom.copy(e.m.position);
   if(e.free)e.m.position.copy(e.fp);else e.m.position.add(e.off);r.at.copy(e.m.position)};
  for(const e of ships)put(e);for(const e of derel)put(e)}
 function hideSeen(){for(let i=0;i<seenN;i++){const r=seen[i];if(r.e.m.position.equals(r.at)&&!(r.e.dead>0))r.e.m.position.copy(r.nom);r.e=null}seenN=0}
 const attractors=[];
 function attract(e,c,Rs,k=1,src){ensure(e);attractors.push([e,c.clone?c.clone():c,Rs,k,src])}
 function update(dt){
  dt=Math.min(dt,.1);debrisUpdate(dt);
  const list=all(),near=[];
  for(const e of list){
   ensure(e);
   if(e.dead>0){e.dead-=dt;if(e.dead<=0)respawn(e);continue}
   if(e.dying>0){e.dying-=dt;e.dyT+=dt;dyingFx(e,dt);if(e.dying<=0){e.dying=0;breakup(e);vanish(e);e.dead=e.respawn??45;if(e.eph)dispose(e)}continue}
   if(!e.m.visible&&!e.sim){e.pp.copy(e.m.position);continue}
   const d0=e.m.position.distanceTo(H.pos),isNear=d0<LOD_FULL;
   if(e.ctl)e.ctl(dt);
   /* pozycja nominalna = to, co ustawił kontroler w tej klatce */
   e.nom.copy(e.m.position);
   if(e.free){e.m.position.copy(e.fp);if(e.crip&&e.fq)e.m.quaternion.copy(e.fq)} // COMBAT2: kontroler trasy nie prostuje obrotu statku bez napędu
   /* grawitacja czarnych dziur */
   let bhDone=false;
   {const at=attractors.find(x=>x[0]===e);if(at){bhStep(e,dt,at[1],at[2],at[3],false,at[4]);bhDone=true}}
   if(!bhDone)for(const h of env.bhs){const d=e.m.position.distanceTo(h.ctr);if(d<h.Rs*7){
     if(d<h.Rs*3.3||e.bh){bhStep(e,dt,h.ctr,h.Rs,1,true);bhDone=true}
     else if(!e.free){t1.copy(h.ctr).sub(e.m.position).normalize();e.ov.addScaledVector(t1,BHK*Math.pow(h.Rs/d,2)*dt*.8);e.pulled=S.t}
     break}}
   if(e.dying>0||e.dead>0)continue;
   if(!bhDone&&e.bh)releaseBH(e);
   if(!e.bh)stageFx(e,dt,isNear);
   if(e.eph&&e.free&&S.t-e.born>150){dispose(e);continue}
   if(e.free){integrate(e,dt);if(!e.bh)driftBack(e,dt,d0);e.fp.copy(e.m.position);e.fq?.copy(e.m.quaternion)}
   else if(e.type!=='wreck'){think(e,dt,isNear);if(!e.free){if(e.ov.lengthSq()>2.25e6)e.ov.setLength(1500);e.off.addScaledVector(e.ov,dt);e.m.position.copy(e.nom).add(e.off)}}
   if(e.gone)continue;
   if(isNear){near.push(e);collide(e,dt,true)}else if(!e.free&&!e.bh&&!e.ctl&&e.type!=='wreck'&&!(e.dying>0))planetOut(e)
   if(!e.free&&e.type!=='wreck'&&e.off.lengthSq()>25)faceFromMotion(e,dt);
   // statek bez napędu ma własną prędkość (integrate, odbicia, taran); pozostałe: prędkość z przesunięcia
   if(!(e.free&&!e.bh)){e.vl.copy(e.m.position).sub(e.pp).multiplyScalar(1/Math.max(dt,1e-3));if(e.vl.lengthSq()>4e6)e.vl.set(0,0,0)}
   e.pp.copy(e.m.position);
   if(e.m.visible)wobble(e,dt)}
  if(near.length>1&&near.length<80)pairs(near,dt);
  attractors.length=0}
 function releaseBH(e){e.bh=null;e.suck=0;e.m.scale.setScalar(e.sc0);resetHull(e);if(!e.crip){e.free=false;e.off.copy(e.m.position).sub(e.nom);e.ov.copy(e.vl).multiplyScalar(.2);e.ai.s='idle'}}
 function faceFromMotion(e,dt){if(e.ai.s==='counter')return;if(e.vl.lengthSq()>100)faceVel(e,dt,e.vl,3)}
 /* ruch bezwładny: odziedziczona prędkość, moment obrotowy, grawitacja, brak sterowania */
 function integrate(e,dt){
  e.m.position.addScaledVector(e.vl,dt);angStep(e.m.quaternion,e.w,dt);
  for(const b of env.defs){if(b.absT>0||!b.g)continue;t1.copy(b.ctr).sub(e.m.position);const d=t1.length();if(d<b.R*2.5&&d>b.R*.5){e.vl.addScaledVector(t1.multiplyScalar(1/d),b.g*.25*Math.pow(b.R/d,2)*dt)}}
  e.vl.multiplyScalar(1-dt*.002)}
 /* uszkodzony, ale sprawny statek odlatuje; uszkodzony bez napędu dryfuje i po czasie jest naprawiany poza zasięgiem gracza */
 function driftBack(e,dt,d0){
  if(!e.crip)return;e.freeT=(e.freeT||0)+dt;
  if(e.freeT>150&&d0>LOD_FULL*1.5){e.freeT=0;e.crip=false;e.free=false;e.hp=undefined;e.stg=0;e.rew=false;e.w.set(0,0,0);e.off.set(0,0,0);e.ov.set(0,0,0);resetHull(e);e.m.scale.setScalar(e.sc0||e.m.scale.x);
   // naprawiony statek wraca do zwykłego AI (stan bh po czarnej dziurze), bez chybotania i z działającymi silnikami
   e.ai.s='idle';e.ai.t=0;e.wob=0;e.thr=1;for(const s of e.eng||[])s.visible=true}}
 function dyingFx(e,dt){
  const k=e.dyT/.4,r=rad(e);
  if(Math.random()<dt*40&&e.m.position.distanceTo(H.pos)<LOD_FULL){t1.set(rnd(-1,1),rnd(-.4,.6),rnd(-1,1)).multiplyScalar(r*.8).add(e.m.position);burst(t1,8,r,.3,Math.max(2,r*.04),k>.6?0xffffff:0xffa030)}
  if(e.free)e.m.position.addScaledVector(e.vl,dt)}
 /* ——— efekty etapów (próżnia: iskry, błyski, wycieki energii, bez dymu) ——— */
 function stageFx(e,dt,near){
  const st=e.stg;if(!st||!near||!e.m.visible)return;const r=rad(e),now=S.t;
  const hullPt=()=>{if(e.hitL&&Math.random()<.6)return e.m.localToWorld(t1.copy(e.hitL));return e.m.localToWorld(t1.set(rnd(-1,1),rnd(-.4,.4),rnd(-1,1)).multiplyScalar(r*.8))};
  /* 1: iskry w miejscu trafienia (przez kilka sekund po trafieniu) */
  if(st>=1&&now-e.ai.hurtT<4&&Math.random()<dt*14){const p=hullPt();emit(p.x,p.y,p.z,rnd(-30,30),rnd(-30,30),rnd(-30,30),rnd(.15,.4),Math.max(1.5,r*.025),0xffe0a0,1.5);if(Math.random()<.15)burst(p,6,r*.5,.18,Math.max(2,r*.03),0xffffff)}
  /* 2: nieregularna praca silników, drobne odłamki */
  if(st>=2){
   const f=Math.sin(now*17+e.tick*40)*Math.sin(now*5.3+e.tick*9);const out=f>.55;e.thr=out?.15:1;
   for(const j of e.jets||[])j.scale.y=out?.1:(.4+.6*Math.random());
   for(const s of e.eng||[])s.visible=!out||Math.random()<.4;
   if(Math.random()<dt*1.4)chip(e,r)}
  /* 3: pęknięcia poszycia, wycieki energii, utrata stabilności */
  if(st>=3){
   if(Math.random()<dt*9){const p=hullPt();const c=Math.random()<.5?0x7fd8ff:0xffa040;t2.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(r*.6);emit(p.x,p.y,p.z,e.vl.x*.9+t2.x,e.vl.y*.9+t2.y,e.vl.z*.9+t2.z,rnd(.9,1.6),Math.max(1.5,r*.02),c,.3)}
   if(Math.random()<dt*5){const p=hullPt();burst(p,6,r*.6,.2,Math.max(2,r*.03),0xffb050)}
   e.wob=clamp((e.wob||0)+dt*.6,0,1)}
  /* 4: awaria napędu — lokalne wybuchy */
  if(st>=4){for(const j of e.jets||[])j.scale.y=.05;for(const s of e.eng||[])s.visible=false;
   if(Math.random()<dt*2.2){const p=hullPt();burst(p,12,r*1.1,.4,Math.max(3,r*.05),0xffc070);chip(e,r,2)}}}
 function chip(e,r,n=1){
  if(DEB.length>110)return;for(let i=0;i<n;i++){const cols=hullColors(e),m=new T.Mesh(geos[(Math.random()*4)|0],lamb(cols[(Math.random()*cols.length)|0])),s=r*rnd(.03,.07);
   m.scale.setScalar(s);e.m.localToWorld(m.position.set(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).multiplyScalar(r*.6));scene.add(m);
   DEB.push({m,v:e.vl.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(rnd(8,30))),w:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(rnd(1,6)),t:0,life:rnd(3,5),r:s,hot:.3})}}
 /* utrata stabilności: chybotanie kadłuba (dziecka), nie rodzica, bo kontrolery nadpisują rotację rodzica */
 function wobble(e,dt){
  const h=e.m.userData.hull||e.m.children[0];if(!h)return;
  if(!e.hq0)e.hq0=h.quaternion.clone();
  if(e.wob>0&&!e.free&&!e.bh){const a=e.wob,t=S.t*2.3+e.tick*20;qa.setFromEuler(eu.set(Math.sin(t*1.7)*.12*a,Math.sin(t*1.1)*.08*a,Math.sin(t*2.9)*.22*a));h.quaternion.copy(e.hq0).multiply(qa)}
  else if(e.wobbled){h.quaternion.copy(e.hq0)}
  e.wobbled=e.wob>0&&!e.free&&!e.bh}
 /* ——— rejestracja zewnętrznych modeli ——— */
 function register(m,hp,opts={}){
  const ok=m.parent===G.scene||opts.root;if(!ok)throw Error('Use a scene-level ship root');
  const existing=all().find(e=>e.m===m);if(existing)return existing;
  const e={m,external:true,route:!opts.type||opts.type==='cutter',home:opts.home===false?undefined:m.position.clone(),type:opts.type,hr:opts.rad,ctl:opts.ctl,respawn:opts.respawn,sim:opts.sim,faction:opts.faction};
  if(hp!==undefined&&(opts.hpExplicit||!opts.type)){e.max=hp;e.maxSet=true}
  Object.assign(e,opts.extra||{});ensure(e);ships.push(e);return e}
 function hudLine(e){ensure(e);const mh=maxHp(e);return e.tp.n+(e.faction==='pirate'?' · PIRAT':'')+'   ·   '+Math.max(0,Math.ceil(e.hp??mh))+' / '+mh+'   ·   '+Math.round(H.pos.distanceTo(e.m.position))+' m'+(STAGE[Math.min(e.stg||0,4)]||'')}
 const api={TYPES,showSeen,hideSeen,log:LOG,logOn:false,dispose,pulse,releaseBH,ensure,available,hit,kill,update,attract,register,rad,stageOf,hpFrac,breakup,tracer,volley,addMat,bhStep,callEscort,launch,hudLine,stats,debris:DEB,pickups:PKM,tracers:TRC,toFree,cripple,maxHp,LOD_FULL,LOD_SIM,all,respawn,vanish};
 return api
}
