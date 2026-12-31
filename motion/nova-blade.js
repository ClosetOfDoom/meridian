import * as T from 'three';
import {vfxManager} from './vfx/core.js';
import {slashTrail} from './vfx/trail.js';
import {impacts} from './vfx/impacts.js';
import {waveVeil} from './sunsteel.js';
import {stopClock,stopOf} from './impact.js';
// NOVA: warstwa wizualna miecza słońca. Logika walki (trafienia, obrażenia, okna combo) zostaje w free.js / duel.js.
// - ślad cięcia z kości (vfx/trail.js) z kompensacją lotu,
// - faza ładowania: energia zbiera się do ostrza (cząstki do środka, lokalne światło), gotowość,
// - wyzwolenie: krótki błysk, pierścień, fala plazmy,
// - kontakt: materiał (vfx/impacts.js), hitstop (zamrożenie klipu bohatera na kilkadziesiąt ms),
// - rozpad miecza w cząstki po bezczynności.
const V=()=>new T.Vector3();
// materiał powierzchni planety w punkcie (kierunek n od środka): woda poniżej poziomu morza, potem typ planety
export function surfaceMaterial(b,n,F){
 const h=F?.tH?F.tH(b,n,true):0; // narysowany grunt, ten sam co pod stopą
 if(b.sea!==undefined&&(h-b.sea)*b.R<=.3&&b.seaQ)return 'water';
 const name=b.n||'';
 // światy z klimatem (motion/frontier.js): dżungla, pustynia, śnieg; przy zamarzniętym brzegu lód (ten sam próg co kroki)
 if(b.eco===3||/LOD|ICE/.test(name)||b.water&&b.rock)return b.sea!==undefined&&(h-b.sea)*b.R>=5?'snow':'ice';
 if(b.eco===2||/PIASK|DESERT/.test(name))return 'sand';
 if(b.eco===1||/ZIEL|GREEN/.test(name))return 'foliage';
 return 'rock'
}
export const PROP_MATERIAL={tree:'wood',crystal:'ice',mushroom:'flesh',boulder:'rock',pillar:'rock'};
export function novaBlade(G,F,{quality='high'}={}){
 const {scene,S,H}=G,W=F.W;
 const vfx=vfxManager(G,{quality});
 const trail=slashTrail(scene,{samples:36,sub:3,name:'NovaSlashTrail'});
 const hits=impacts(vfx);
 // zasłony fali naładowanej: stała pula, jedna prowadzona przy fali + powidoki
 const veils=Array.from({length:9},()=>{const m=waveVeil();scene.add(m);return {m,w:null,t:0,life:0,on:false,v:V()}});
 try{vfx.prewarm([trail.mesh,...trail.echoMeshes,veils[0].m])}catch(e){console.warn('NOVA prewarm',e)}
 const hv=V(),hp0=V(),a=V(),b=V(),m=V(),t1=V(),t2=V(),dir=V(),upv=V(),prevTip=V();
 let hvOn=false,since=9,hasPrev=false,wasVisible=false,lastBlade=0,ready=0,hsClip=null,hsTs=1,hsQ=1,chargeT=0,strikeBoost=0;
 const stats={trailFrames:0,resets:0,impacts:0,hitstops:0,releases:0,dissolves:0,chargeEmits:0};
 function bladePoints(blade){
  blade.updateWorldMatrix(true,false);const L=blade.userData.L||9.5;
  a.set(0,blade.userData.root??3.6,0).applyMatrix4(blade.matrixWorld);b.set(0,2.9+L,0).applyMatrix4(blade.matrixWorld);return L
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
  // (SOL INVICTUS: od 85 ms przed trafieniem do 130 ms po nim, bo klinga przecina kierunek ciosu w chwili trafienia)
  since+=dt;
  // prędkość bohatera: cząstki zbierane do ostrza lecą razem z nim (w locie nie zostają z tyłu)
  hv.subVectors(H.pos,hp0);if(!hvOn||hv.lengthSq()>160000)hv.setScalar(0);else hv.divideScalar(dt);hp0.copy(H.pos);hvOn=true;
  const swinging=!!blade&&!S.over&&!F.duel?.held&&W.swing>0&&W.blade>.82&&!(W.cK>0)&&(blade.userData.fixed?since<.13||W.pq?.some(q=>q.duel&&q.t<.085):since<.22);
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
    vfx.add.emit(sx,sy,sz,hv.x-t1.x/life,hv.y-t1.y/life,hv.z-t1.z/life,life,(hot?.07:.05)*L,.2,1,hot?.85:.45,hot?.5:.06,.9,1,1.15,0,0,0,0);
    stats.chargeEmits++
   }
   // wir żaru wokół ostrza (krótkie iskry styczne)
   if(Math.random()<.5+charge*.5){const k=Math.random();m.lerpVectors(a,b,k);t1.subVectors(b,a).normalize();t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(t1).normalize().multiplyScalar(L*(1.5+2*charge));
    vfx.add.emit(m.x,m.y,m.z,hv.x+t2.x,hv.y+t2.y,hv.z+t2.z,.25,.05*L,.2,1,.45,.06,1,1,1.3,t1.x*L*2,t1.y*L*2,t1.z*L*2,0)}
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
  // SOL INVICTUS gaśnie od czubka, a iskry wracają wzdłuż klingi do dłoni (bez błysku zasłaniającego postać)
  if(blade.userData.fixed){for(let i=0,n=vfx.count(34,a,8);i<n;i++){const k=.25+.75*Math.random(),life=.22+.3*k;m.lerpVectors(a,b,k);t1.subVectors(a,m).divideScalar(life*1.1).addScaledVector(hv,1);
    t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(L*.7);vfx.add.emit(m.x,m.y,m.z,t1.x+t2.x,t1.y+t2.y,t1.z+t2.z,life,.035*L,.2,1,.6,.14,.9,1,1.1,-t2.x*1.6,-t2.y*1.6,-t2.z*1.6,.2)}
   return}
  for(let i=0,n=vfx.count(90,a,16);i<n;i++){
   const k=Math.pow(Math.random(),.7);m.lerpVectors(a,b,k);
   t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.2*L).addScaledVector(upv,(1.2+Math.random()*2)*L);
   const hot=Math.random()<.35;
   vfx.add.emit(m.x,m.y,m.z,t1.x,t1.y,t1.z,.5+Math.random()*.8,(hot?.1:.07)*L,.15,1,hot?.8:.5,hot?.42:.08,1,0,1,upv.x*L,upv.y*L,upv.z*L,2.2)
  }
  vfx.flash(m.lerpVectors(a,b,.5),{size:.8*L,life:.12,color:0xffc060,prio:1})
 }
 // naładowane wyzwolenie: krótki kontrolowany błysk + pierścień + fala plazmy z ostrza
 function release(p,d,axis=null){
  stats.releases++;localUp(upv);
  // COMBAT2: zamiast kuli światła zasłaniającej bohatera: mały błysk w ostrzu i wachlarz iskier w płaszczyźnie cięcia
  vfx.flash(p,{size:5,life:.09,color:0xffc870,prio:3});
  vfx.ring(p,d,{size:26,life:.34,color:0xff8a28,prio:3});
  vfx.pulse(p,{intensity:9,distance:220,color:0xffa850,life:.24});
  for(let i=0,n=vfx.count(120,p,24);i<n;i++){
   const u=(Math.random()*2-1);t1.copy(d).multiplyScalar(1.1-.55*Math.abs(u)).addScaledVector(axis||G.right,u*1.25).addScaledVector(upv,(Math.random()-.5)*.16).normalize();
   const s=160+Math.random()*460,hot=Math.random()<.4;
   vfx.add.emit(p.x+t1.x*3,p.y+t1.y*3,p.z+t1.z*3,hv.x*.5+t1.x*s,hv.y*.5+t1.y*s,hv.z*.5+t1.z*s,.25+Math.random()*.4,hot?.5:.35,.3,1,hot?.9:.5,hot?.6:.08,1,1,2.6,0,0,0,2.2)
  }
  strikeBoost=1;since=0
 }
 // kontakt: materiał + hitstop (jeden na cios)
 function contact(material,p,d,o={}){const pp=p.clone(),dd=d.clone();later(o.now?0:LAG(),()=>contactNow(material,pp,dd,o))}
 function contactNow(material,p,d,{power=1,stop=true,scale=1,sec=0}={}){
  stats.impacts++;
  hits.impact(material,p,d,localUp(upv),{power,scale:scale*Math.max(1,S.grow||1)});
  if(stop)hitStop(sec||stopOf(power>1.2?'finisher':'heavy'))
 }
 // fala naładowanego cięcia wchodzi w planetę: punkt kontaktu na powierzchni, błysk, pierścień wzdłuż powierzchni,
 // roztopiony gruz wyrzucany z punktu wejścia (skala z promienia planety)
 function planetHit(b,p,d,n){
  stats.planetHits=(stats.planetHits||0)+1;
  const e=m.copy(p).sub(b.ctr);if(e.lengthSq()<1)e.copy(d).negate();e.normalize();
  const pt=t1.copy(b.ctr).addScaledVector(e,b.R*1.002),k=b.R/400;
  vfx.flash(pt,{size:b.R*.05,life:.3,color:0xffa850,prio:3});
  vfx.ring(pt,e,{size:b.R*.32,life:.9,color:0xff9a30,prio:3});
  vfx.pulse(pt,{intensity:30,distance:b.R*1.2,color:0xffb060,life:.6});
  for(let i=0,c=vfx.count(140,null,40);i<c;i++){
   t2.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.4).addScaledVector(e,1.2).normalize();
   const sp=(60+Math.random()*260)*k,hot=Math.random()<.55,big=Math.random()<.25;
   if(hot)vfx.add.emit(pt.x,pt.y,pt.z,t2.x*sp,t2.y*sp,t2.z*sp,1.2+Math.random()*1.6,(big?1.6:.8)*k,.4,1,.4+Math.random()*.4,.06,1,big?3:1,big?1.2:2.4,-e.x*20*k,-e.y*20*k,-e.z*20*k,.4);
   else vfx.dust.emit(pt.x,pt.y,pt.z,t2.x*sp*.6,t2.y*sp*.6,t2.z*sp*.6,2+Math.random()*2,(1.2+Math.random()*2.4)*k,2.2,.32,.24,.2,.85,big?3:0,1.1,-e.x*12*k,-e.y*12*k,-e.z*12*k,.5)
  }
 }
 // fala naładowana w locie: zasłona przy krawędzi, powidoki na trasie, bruzda i pył przy gruncie
 function wave(w,dt){
  let v=w.veil;
  if(!v){v=w.veil=veil(w,true);w.vt=.03;w.vd=0}
  if(v?.w===w){copy(v.m,w.m);v.m.material.uniforms.uA.value=w.m.material.uniforms.uA.value*(F.landed?1.5:.6)}
  w.vt-=dt;if(w.vt<=0&&w.t<2.6){w.vt=.075+.05*w.t;veil(w,false)}
  const b=F.landed;if(!b)return;
  // bruzda: co kilkadziesiąt jednostek ślad cieplny na rzeźbie, dopóki fala idzie nisko
  if(w.dist-w.vd<42||w.dist>2600)return;w.vd=w.dist;
  t1.copy(w.m.position).sub(b.ctr);const r=t1.length();t1.divideScalar(r);const hh=F.heightAt(b,t1);
  if(r-hh>40+26*w.m.scale.x||r<hh-30)return;
  const mat=surfaceMaterial(b,t1,F),pt=m.copy(b.ctr).addScaledVector(t1,Math.max(hh,b.R*(1+(b.sea??-1)))+.4),g=Math.min(4,.8+w.m.scale.x*.7);stats.furrow=(stats.furrow||0)+1;
  if(mat!=='water')F.combat?.heat.onPlanet(b,pt,4.2*g,{along:w.dir,len:27,life:9,power:1.15});
  vfx.pulse(pt.clone().addScaledVector(t1,5),{intensity:8,distance:90*g,color:0xffa850,life:.34});F.react?.shock(pt,26*g,.5,w.dir,.4); // światło na gruncie, fala w trawie
  const c=GROUND[mat]||GROUND.rock;
  for(let i=0,n=vfx.count(9,pt,3);i<n;i++){const s=Math.random()*2-1,k=.75+Math.random()*.5;
   vfx.dust.emit(pt.x+w.axis.x*s*9*g,pt.y+w.axis.y*s*9*g,pt.z+w.axis.z*s*9*g,t1.x*(10+Math.random()*26)*g+w.dir.x*30+w.axis.x*s*16,t1.y*(10+Math.random()*26)*g+w.dir.y*30+w.axis.y*s*16,t1.z*(10+Math.random()*26)*g+w.dir.z*30+w.axis.z*s*16,.9+Math.random()*.9,(1.1+Math.random()*1.3)*g,2.8,c[0]*k,c[1]*k,c[2]*k,.42,0,1,0,0,0,1.8)}
  for(let i=0,n=vfx.count(7,pt,2);i<n;i++){const s=Math.random()*2-1,v0=(30+Math.random()*60)*Math.sqrt(g);
   if(i&1)vfx.dust.emit(pt.x,pt.y,pt.z,t1.x*v0+w.axis.x*s*40,t1.y*v0+w.axis.y*s*40,t1.z*v0+w.axis.z*s*40,.8+Math.random()*.6,(.3+Math.random()*.5)*g,.8,c[0]*.5,c[1]*.45,c[2]*.42,1,3,1,-t1.x*95,-t1.y*95,-t1.z*95,.3);
   else vfx.add.emit(pt.x,pt.y,pt.z,t1.x*v0+w.axis.x*s*50+w.dir.x*60,t1.y*v0+w.axis.y*s*50+w.dir.y*60,t1.z*v0+w.axis.z*s*50+w.dir.z*60,.45+Math.random()*.6,.22*g,.3,1,.5,.1,1,1,2.2,-t1.x*80,-t1.y*80,-t1.z*80,.8)}
 }
 const GROUND={sand:[.72,.5,.28],rock:[.45,.4,.36],ice:[.8,.9,.96],foliage:[.42,.36,.22],water:[.82,.92,.96]};
 function copy(o,s){o.position.copy(s.position);o.quaternion.copy(s.quaternion);o.scale.copy(s.scale)}
 function veil(w,lead){let e=veils.find(v=>!v.on);if(!e){e=veils.filter(v=>!v.w).sort((x,y)=>y.t/y.life-x.t/x.life)[0];if(!e)return null}
  e.on=true;e.w=lead?w:null;e.t=0;e.life=lead?9:.34+.08*w.t;e.v.copy(w.dir).multiplyScalar(lead?0:2300*(1+w.t*1.1)*.86);copy(e.m,w.m);const u=e.m.material.uniforms;u.signX.value=w.vert?-1:1;u.k.value=lead?.06:.12;u.age.value=1;u.uA.value=lead?1:.75;u.hot.value=lead?.12:.35;e.m.visible=true;return e}
 function veilsUpdate(dt){for(const e of veils){if(!e.on)continue;e.t+=dt;const u=e.m.material.uniforms;u.uT.value+=dt;
  if(e.w){if(e.w.done){e.on=false;e.w=null;e.m.visible=false}continue}
  const k=e.t/e.life;if(k>=1){e.on=false;e.m.visible=false;continue}e.m.position.addScaledVector(e.v,dt);u.k.value=.12+.88*k}}
 // zatrzymanie klipu bohatera (zegar w motion/impact.js): dłuższe z dwóch, bez sumowania, wspólny budżet na serie i wiele celów
 const clock=stopClock();
 function hitStop(sec){
  if(!S.clip)return 0;const was=clock.left,s=clock.add(sec);if(!s)return 0;
  if(was<=0||hsClip!==S.clip){hsClip=S.clip;hsTs=S.clip.ts;S.clip.ts=hsTs*.02;stats.hitstops++}return s
 }
 // raz na klatkę, tuż przed przesunięciem klipu (game.js): tempo klipu w tej klatce
 function tempo(dt){
  hsQ=clock.tempo(dt);if(hsClip){if(S.clip!==hsClip){hsClip=null;clock.clear();hsQ=1}else{S.clip.ts=hsTs*hsQ;if(hsQ>=1){S.clip.ts=hsTs;hsClip=null}}}return hsQ
 }
 // cios bez względu na trafienie: wzmocnienie śladu i fala plazmy zrzucana z czubka w kierunku cięcia
 // Chwila trafienia w duel.js przypada na początek szybkiej fazy zamachu (ostrze jeszcze za barkiem), więc echo,
 // błysk kontaktu i hitstop są opóźnione o LAG s, żeby zgrały się z przejściem ostrza w kadrze (logika trafień bez zmian).
 // Klipy SOL INVICTUS mijają cel dokładnie w chwili trafienia, więc nic nie czeka.
 const LAG=()=>F.stance?.st.ready?0:.07,queue=[];
 function later(t,fn){queue.push({t,fn})}
 function strike(d,k=1){const dd=d.clone();since=0;later(LAG(),()=>strikeNow(dd,k))}
 // echo wymaga >=3 próbek śladu; przy niskim FPS (30 Hz) w chwili LAG bywa ich mniej, więc ponawiamy co 30 ms (do 4 razy)
 function echoTry(k,tries){
  const tip=trail.tip(t1);
  if(tip){const r0=Math.max(1,tip.distanceTo(H.pos)*1.4);const sc=Math.min(5,Math.max(2,.5*58*k*Math.max(1,S.grow||1)/r0));
   G.camera.getWorldDirection(t2).negate();if(trail.echo(sc,{life:.2+.04*k,intensity:1.25,charge:k>1.2?.6:0,face:t2})){stats.echoes=(stats.echoes||0)+1;return}}
  if(tries>0)later(.03,()=>echoTry(k,tries-1))
 }
 // fala ciosu: geometria (środek, skala, przesunięcie, czas) z motion/blade-contact.js, więc widać dokładnie to, co trafia
 function crescent(o,tries=3){const c={rel:o.pivot,life:o.life,travel:o.travel,intensity:1.25+(o.k>1.2?.25:0),charge:o.k>1.2?.45:0};
  if(trail.echo(o.scale,c)){stats.echoes=(stats.echoes||0)+1;
   // powidok cięcia: ten sam tor, niewiele większy od zamachu i zwrócony ku kamerze, bo prawdziwą płaszczyznę cięcia widać z gry często od krawędzi. Sam obraz: niczego nie trafia.
   G.camera.getWorldDirection(t2).negate();trail.echo(Math.min(1.9,o.scale),{rel:o.pivot,life:.17,intensity:1.15+(o.k>1.2?.35:0),charge:c.charge,face:t2,faceK:.62});return true}
  if(tries>0)later(.017,()=>crescent(o,tries-1));return false}
 function strikeNow(d,k=1){strikeBoost=Math.max(strikeBoost,.7);
  if(!F.contact)echoTry(k,4);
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
  contact(mat,m,d,{power:1.2,stop:false});
  // ślad ostrza w gruncie: wydłużony wzdłuż cięcia, stygnie, woda go nie trzyma (stała pula 72 śladów)
  F.combat?.heat?.onPlanet(b,m,1.15*Math.max(1,S.grow||1),{along:t2.copy(d),len:7*Math.max(1,S.grow||1),life:13,power:.85});return mat
 }
 function update(dt){
  for(let i=queue.length-1;i>=0;i--){const q=queue[i];q.t-=dt;if(q.t<=0){queue.splice(i,1);q.fn()}}
  vfx.vacuum=!F.landed&&!(F.near&&H.pos.distanceTo(F.near.ctr)<F.near.R*1.25);veilsUpdate(dt);vfx.update(dt)
 }
 function reset(){queue.length=0;for(const e of veils){e.on=false;e.w=null;e.m.visible=false}trail.reset();vfx.clear();hasPrev=false}
 function dispose(){for(const e of veils){e.m.removeFromParent();e.m.geometry.dispose();e.m.material.dispose()}trail.dispose();vfx.dispose()}
 return {sample,update,release,wave,contact,strike,crescent,ground,planetHit,dissolve,reset,dispose,vfx,trail,hits,stats,freeze:hitStop,tempo,get pace(){return hsQ},get hitstop(){return clock.left}}
}
