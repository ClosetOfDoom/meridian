import * as T from 'three';
import {vfxManager} from './vfx/core.js';
import {slashTrail} from './vfx/trail.js';
import {impacts} from './vfx/impacts.js';
// NOVA: warstwa wizualna miecza słońca. Logika walki (trafienia, obrażenia, okna combo) zostaje w free.js / duel.js.
// - ślad cięcia z kości (vfx/trail.js) z kompensacją lotu,
// - faza ładowania: energia zbiera się do ostrza (cząstki do środka, lokalne światło), gotowość,
// - wyzwolenie: krótki błysk, pierścień, fala plazmy,
// - kontakt: materiał (vfx/impacts.js), hitstop (zamrożenie klipu bohatera na kilkadziesiąt ms),
// - rozpad miecza w cząstki po bezczynności.
const V=()=>new T.Vector3();
// materiał powierzchni planety w punkcie (kierunek n od środka): woda poniżej poziomu morza, potem typ planety
export function surfaceMaterial(b,n,F){
 const h=F?.tH?F.tH(b,n):0;
 if(b.sea!==undefined&&h<=b.sea+.0005&&b.seaQ)return 'water';
 const name=b.n||'';
 if(/LOD|ICE/.test(name)||b.water&&b.rock)return 'ice';
 if(/PIASK|DESERT/.test(name))return 'sand';
 if(/ZIEL|GREEN/.test(name))return 'foliage';
 return 'rock'
}
export const PROP_MATERIAL={tree:'foliage',crystal:'ice',mushroom:'flesh',boulder:'rock',pillar:'rock'};
export function novaBlade(G,F,{quality='high'}={}){
 const {scene,S,H}=G,W=F.W;
 const vfx=vfxManager(G,{quality});
 const trail=slashTrail(scene,{samples:36,sub:3,name:'NovaSlashTrail'});
 const hits=impacts(vfx);
 try{vfx.prewarm([trail.mesh,...trail.echoMeshes])}catch(e){console.warn('NOVA prewarm',e)}
 const a=V(),b=V(),m=V(),t1=V(),t2=V(),dir=V(),upv=V(),prevTip=V();
 let since=9,hasPrev=false,wasVisible=false,lastBlade=0,ready=0,hitstop=0,hsClip=null,hsTs=1,chargeT=0,strikeBoost=0;
 const stats={trailFrames:0,resets:0,impacts:0,hitstops:0,releases:0,dissolves:0,chargeEmits:0};
 function bladePoints(blade){
  blade.updateWorldMatrix(true,false);const L=blade.userData.L||9.5;
  a.set(0,3.6,0).applyMatrix4(blade.matrixWorld);b.set(0,2.9+L,0).applyMatrix4(blade.matrixWorld);return L
 }
 function localUp(o){
  const p=F.landed||F.near;
  if(p?.ctr)return o.copy(H.pos).sub(p.ctr).normalize();
  return o.set(0,1,0).applyQuaternion(G.camera.quaternion)
 }
 // wywoływane po mikserze i finalnej pozie dłoni (F.sampleBlade)
 function sample(dt,blade){
  if(!(dt>0))return;
  // ślad tylko w szybkiej fazie ciosu: od chwili trafienia (duel.js) przez 0,22 s; zamach i powrót bez śladu
  since+=dt;
  const swinging=!!blade&&!S.over&&!F.duel?.held&&W.swing>0&&W.blade>.82&&!(W.cK>0)&&since<.22;
  const charge=Math.min(1,W.cK||0);
  strikeBoost=Math.max(0,strikeBoost-dt*4);
  trail.sample(dt,blade,H.pos,swinging,{intensity:1+strikeBoost*.8+(W.sunMove==='Nova'?.6:0),charge:W.sunMove==='Nova'&&W.swing>0?1:strikeBoost*.4});
  if(trail.count>1)stats.trailFrames++;
  // iskry z czubka przy szybkim ruchu ostrza
  const vis=!!blade&&blade.visible&&W.blade>.5;
  if(vis){
   bladePoints(blade);
   if(swinging&&hasPrev){
    const sp=t1.subVectors(b,prevTip).length()/dt;
    const n=Math.min(6,Math.floor(sp/260*vfx.Q.mul+Math.random()));
    for(let i=0;i<n;i++){const k=Math.random();m.lerpVectors(prevTip,b,k);t2.subVectors(b,prevTip).normalize().multiplyScalar(30+Math.random()*60);
     vfx.add.emit(m.x,m.y,m.z,t2.x+(Math.random()-.5)*30,t2.y+(Math.random()-.5)*30,t2.z+(Math.random()-.5)*30,.18+Math.random()*.25,.22,.3,1,.78,.35,1,1,2.4,0,0,0,3)}
   }
   prevTip.copy(b);hasPrev=true
  }else hasPrev=false;
  // ładowanie
  if(vis&&charge>0&&(F.duel?.held||W.ch)){
   chargeT+=dt;
   m.lerpVectors(a,b,.55);
   const L=a.distanceTo(b),rad=L*(1.6+1.4*(1-charge)),n=vfx.count(3+charge*8,m,1);
   for(let i=0;i<n;i++){
    t1.set(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize().multiplyScalar(rad*(.7+.5*Math.random()));
    const tgt=t2.lerpVectors(a,b,Math.random());const life=.22+.12*Math.random();
    const sx=tgt.x+t1.x,sy=tgt.y+t1.y,sz=tgt.z+t1.z;
    const hot=Math.random()<.3+.5*charge;
    vfx.add.emit(sx,sy,sz,-t1.x/life,-t1.y/life,-t1.z/life,life,(hot?.07:.05)*L,.2,1,hot?.85:.45,hot?.5:.06,.9,1,1.15,0,0,0,0);
    stats.chargeEmits++
   }
   // wir żaru wokół ostrza (krótkie iskry styczne)
   if(Math.random()<.5+charge*.5){const k=Math.random();m.lerpVectors(a,b,k);t1.subVectors(b,a).normalize();t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(t1).normalize().multiplyScalar(L*(1.5+2*charge));
    vfx.add.emit(m.x,m.y,m.z,t2.x,t2.y,t2.z,.25,.05*L,.2,1,.45,.06,1,1,1.3,t1.x*L*2,t1.y*L*2,t1.z*L*2,1)}
   m.lerpVectors(a,b,.6);
   vfx.hold(m,2+charge*charge*14,60+60*charge,charge>=1?0xfff0c8:0xffa040);
   if(charge>=1&&!ready){ready=1;vfx.flash(b,{size:1.1*L,life:.16,color:0xfff2c0,prio:2});G.camera.getWorldDirection(upv).negate();vfx.ring(m,upv,{size:2.2*L,life:.35,color:0xffd080,prio:2})}
   if(charge>=1&&Math.random()<dt*3)vfx.flash(b,{size:(.25+Math.random()*.2)*L,life:.08,color:0xffe0a0,prio:1});stats.L=+L.toFixed(2)
  }else{if(chargeT>0)vfx.hold(null);chargeT=0;ready=0}
  // rozpad miecza: ostrze zanika (W.blade spada) po bezczynności, bez ataku i ładowania
  if(blade&&wasVisible&&lastBlade>.6&&W.blade<lastBlade&&W.swing<=0&&!(W.cK>0)&&W.blade<.95&&!blade.userData.novaDissolved){
   blade.userData.novaDissolved=true;dissolve(blade)
  }
  if(blade&&W.blade>=.99)blade.userData.novaDissolved=false;
  wasVisible=!!blade?.visible;lastBlade=W.blade;
  stats.resets=trail.resets
 }
 function dissolve(blade){
  if(!blade.visible)return;bladePoints(blade);stats.dissolves++;
  localUp(upv);
  const L=a.distanceTo(b);
  for(let i=0,n=vfx.count(90,a,16);i<n;i++){
   const k=Math.pow(Math.random(),.7);m.lerpVectors(a,b,k);
   t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.2*L).addScaledVector(upv,(1.2+Math.random()*2)*L);
   const hot=Math.random()<.35;
   vfx.add.emit(m.x,m.y,m.z,t1.x,t1.y,t1.z,.5+Math.random()*.8,(hot?.1:.07)*L,.15,1,hot?.8:.5,hot?.42:.08,1,0,1,upv.x*L,upv.y*L,upv.z*L,2.2)
  }
  vfx.flash(m.lerpVectors(a,b,.5),{size:.8*L,life:.12,color:0xffc060,prio:1})
 }
 // naładowane wyzwolenie: krótki kontrolowany błysk + pierścień + fala plazmy z ostrza
 function release(p,d){
  stats.releases++;localUp(upv);
  vfx.flash(p,{size:16,life:.14,color:0xfff0c0,prio:3});
  vfx.ring(p,d,{size:34,life:.42,color:0xffa040,prio:3});
  vfx.ring(p,upv,{size:22,life:.3,color:0xffd080,prio:2});
  vfx.pulse(p,{intensity:22,distance:260,color:0xffc070,life:.3});
  for(let i=0,n=vfx.count(90,p,20);i<n;i++){
   t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();t1.addScaledVector(d,1.6).normalize();
   const s=120+Math.random()*420,hot=Math.random()<.4;
   vfx.add.emit(p.x,p.y,p.z,t1.x*s,t1.y*s,t1.z*s,.25+Math.random()*.4,hot?.5:.35,.3,1,hot?.9:.5,hot?.6:.08,1,1,2.6,0,0,0,2.2)
  }
  strikeBoost=1;since=0
 }
 // kontakt: materiał + hitstop (jeden na cios)
 function contact(material,p,d,o={}){const pp=p.clone(),dd=d.clone();later(o.now?0:LAG,()=>contactNow(material,pp,dd,o))}
 function contactNow(material,p,d,{power=1,stop=true,scale=1}={}){
  stats.impacts++;
  hits.impact(material,p,d,localUp(upv),{power,scale:scale*Math.max(1,S.grow||1)});
  if(stop)hitStop(power>1.2?.085:.06)
 }
 // fala naładowanego cięcia wchodzi w planetę: punkt kontaktu na powierzchni, błysk, pierścień wzdłuż powierzchni,
 // roztopiony gruz wyrzucany z punktu wejścia (skala z promienia planety)
 function planetHit(b,p,d,n){
  stats.planetHits=(stats.planetHits||0)+1;
  const e=m.copy(p).sub(b.ctr);if(e.lengthSq()<1)e.copy(d).negate();e.normalize();
  const pt=t1.copy(b.ctr).addScaledVector(e,b.R*1.002),k=b.R/400;
  vfx.flash(pt,{size:b.R*.09,life:.35,color:0xffd8a0,prio:3});
  vfx.ring(pt,e,{size:b.R*.32,life:.9,color:0xff9a30,prio:3});
  vfx.pulse(pt,{intensity:30,distance:b.R*1.2,color:0xffb060,life:.6});
  for(let i=0,c=vfx.count(140,null,40);i<c;i++){
   t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.4).addScaledVector(e,1.2).normalize();
   const sp=(60+Math.random()*260)*k,hot=Math.random()<.55,big=Math.random()<.25;
   if(hot)vfx.add.emit(pt.x,pt.y,pt.z,t2.x*sp,t2.y*sp,t2.z*sp,1.2+Math.random()*1.6,(big?1.6:.8)*k,.4,1,.4+Math.random()*.4,.06,1,big?3:1,big?1.2:2.4,-e.x*20*k,-e.y*20*k,-e.z*20*k,.4);
   else vfx.dust.emit(pt.x,pt.y,pt.z,t2.x*sp*.6,t2.y*sp*.6,t2.z*sp*.6,2+Math.random()*2,(1.2+Math.random()*2.4)*k,2.2,.32,.24,.2,.85,big?3:0,1.1,-e.x*12*k,-e.y*12*k,-e.z*12*k,.5)
  }
 }
 function hitStop(sec){
  if(hitstop>0||!S.clip)return;
  hitstop=sec;hsClip=S.clip;hsTs=S.clip.ts;S.clip.ts=hsTs*.06;stats.hitstops++;
  S.shake=Math.max(S.shake||0,.16)
 }
 // cios bez względu na trafienie: wzmocnienie śladu i fala plazmy zrzucana z czubka w kierunku cięcia
 // Chwila trafienia w duel.js przypada na początek szybkiej fazy zamachu (ostrze jeszcze za barkiem), więc echo,
 // błysk kontaktu i hitstop są opóźnione o LAG s, żeby zgrały się z przejściem ostrza w kadrze (logika trafień bez zmian).
 const LAG=.07,queue=[];
 function later(t,fn){queue.push({t,fn})}
 function strike(d,k=1){const dd=d.clone();since=0;later(LAG,()=>strikeNow(dd,k))}
 // echo wymaga >=3 próbek śladu; przy niskim FPS (30 Hz) w chwili LAG bywa ich mniej, więc ponawiamy co 30 ms (do 4 razy)
 function echoTry(k,tries){
  const tip=trail.tip(t1);
  if(tip){const r0=Math.max(1,tip.distanceTo(H.pos)*1.4);const sc=Math.min(5,Math.max(2,.5*58*k*Math.max(1,S.grow||1)/r0));
   G.camera.getWorldDirection(t2).negate();if(trail.echo(sc,{life:.2+.04*k,intensity:1.25,charge:k>1.2?.6:0,face:t2})){stats.echoes=(stats.echoes||0)+1;return}}
  if(tries>0)later(.03,()=>echoTry(k,tries-1))
 }
 function strikeNow(d,k=1){strikeBoost=Math.max(strikeBoost,.7);
  // echo śladu na zasięg ciosu (zasięg trafienia 58*k od punktu przed bohaterem; echo sięga ok. 0,55 tego)
  echoTry(k,4);
  const tip=trail.tip(t1);if(!tip)return;
  for(let i=0,n=vfx.count(16*k,tip,4);i<n;i++){
   t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.9).add(d).normalize();const s=60+Math.random()*120;
   vfx.add.emit(tip.x,tip.y,tip.z,t2.x*s,t2.y*s,t2.z*s,.16+Math.random()*.2,.3,.2,1,.7+Math.random()*.25,.3,1,1,2.8,0,0,0,4)}
 }
 // cios w podłoże (finisher w dół): materiał planety pod punktem przed bohaterem
 function ground(b,d){
  t1.copy(H.pos).addScaledVector(d,10).sub(b.ctr).normalize();
  const h=F.tH?F.tH(b,t1):0,mat=surfaceMaterial(b,t1,F);
  m.copy(b.ctr).addScaledVector(t1,b.R*(1+Math.max(h,b.sea??-1))+.3);
  contact(mat,m,d,{power:1.2,stop:false});return mat
 }
 function update(dt){
  for(let i=queue.length-1;i>=0;i--){const q=queue[i];q.t-=dt;if(q.t<=0){queue.splice(i,1);q.fn()}}
  if(hitstop>0){hitstop-=dt;if(hitstop<=0||S.clip!==hsClip){if(hsClip&&S.clip===hsClip)hsClip.ts=hsTs;hitstop=0;hsClip=null}}
  vfx.update(dt)
 }
 function reset(){queue.length=0;trail.reset();vfx.clear();hasPrev=false}
 function dispose(){trail.dispose();vfx.dispose()}
 return {sample,update,release,contact,strike,ground,planetHit,dissolve,reset,dispose,vfx,trail,hits,stats,get hitstop(){return hitstop}}
}
