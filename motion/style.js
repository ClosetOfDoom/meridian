import {setText} from './dom.js';
import * as T from 'three';
import {moves} from './duel.js';
import {afterimage} from './vfx/afterimage.js';
// Styl walki Sunblade: Solar Step (X), Perfect Parry (F), Eclipse Counter, Solar Ascension (G),
// Aerial Execution (LPM po wyrzuceniu celu), Helios Descent (Z), Solar Resonance (poziomy 0..3).
// Moduł nie zna wnętrza free.js: dostaje potrzebne funkcje w X.
const GOLD=[0xff9a1a,0xffc83a,0xfff2c0,0x9fd8ff];
export const RES_WINDOW=2.2,PARRY_WINDOW=.26,STEP_DIST=22,COUNTER_WINDOW=1.7,AIR_WINDOW=2.4;
export function style(G,F,X){
 const {S,H,keys,camera,scene,burst,flash,SFX}=G,W=F.W,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const st={chain:0,last:-9,stepCd:0,stepInv:0,parry:0,parryCd:0,counter:0,counterKind:'',desc:null,
  count:{step:0,parry:0,dodge:0,eclipse:0,ascend:0,aerial:0,descent:0},log:[]};
 const seq=[],kb=[],air=[];
 const hud=document.createElement('div');
 hud.style.cssText='position:absolute;top:13%;left:50%;transform:translateX(-50%);white-space:nowrap;color:#ffe9ac;font:700 clamp(11px,1.1vw,16px) system-ui;letter-spacing:.14em;text-shadow:0 0 10px #ffb21c;pointer-events:none;display:none';
 document.getElementById('hud')?.append(hud);
 let note='',noteT=0;const say=s=>{note=s;noteT=1.1};
 const shades=afterimage(G);

 // ---------- Rezonans ----------
 const lvl=()=>S.t-st.last>RES_WINDOW?0:Math.min(3,Math.floor(st.chain/3));
 const mul=()=>1+.25*lvl();
 function strike(n=1){st.chain=(S.t-st.last>RES_WINDOW?0:st.chain)+n;st.last=S.t}
 function breakChain(){st.chain=0;st.last=-9}

 // ---------- cele i reakcje fizyczne ----------
 const upv=()=>F.landed?V().copy(H.pos).sub(F.landed.ctr).normalize():V(0,1,0).applyQuaternion(camera.quaternion);
 function targets(range=900){
  const out=[];
  for(const be of X.beasts)if(X.beastOK(be)&&be.g.visible!==false){const d=be.pos.distanceTo(H.pos);if(d<range)out.push({kind:'beast',o:be,p:be.pos,d,r:be.L*.2})}
  for(const e of X.ships()){if(!e.m.visible||e.type==='wreck'||e.dead>0)continue;const d=e.m.position.distanceTo(H.pos);if(d<range)out.push({kind:'ship',o:e,p:e.m.position,d,r:X.FS.rad(e)})}
  return out.sort((a,b)=>a.d-b.d)
 }
 function damage(t,dmg){
  // ciosy specjalne: ten sam kontakt i hitstop co zwykłe cięcie, tylko przy trafieniu
  {const p=t.kind==='beast'?t.o.pos:t.o.m.position;if(W.swing>0)F.nova?.contact(t.kind==='beast'?'flesh':'metal',p,V().copy(p).sub(H.pos).normalize(),{sec:F.combat?.stopFor(t.kind,t.o,1.3),power:1.3})}
  if(t.kind==='beast')X.hitBeast(t.o,dmg,t.o.pos);else X.hitShip(t.o,dmg*1.5,t.o.m.position,'blade')
 }
 function aoe(c,radius,dmg){
  F.solids.area(c,radius,dmg);F.life.hit(c,radius,dmg*1.6,null);
  const A=G.A;if(A)for(let i=0;i<A.length;i++){const o=A[i];if(o.alive&&!o.mine&&o.p.distanceTo(c)<radius+o.s*1.05)G.astBreak(i,0)}
  let n=0;for(const t of targets(radius+400))if(t.p.distanceTo(c)<radius+t.r){damage(t,dmg);n++}return n
 }
 function launch(t,vUp,vOut,dir){
  const u=upv();st.lastLaunch=vUp;
  if(t.kind==='ship'){t.o.ov.addScaledVector(u,vUp).addScaledVector(dir,vOut)}
  else{t.o.stun=Math.max(t.o.stun||0,1.1);kb.push({o:t.o,v:V().addScaledVector(u,vUp*.5).addScaledVector(dir,vOut*.4),t:1.1})}
  air.push({t,u:AIR_WINDOW});st.count.ascend++
 }
 const airTarget=()=>{
  for(const a of air){const t=a.t;if(a.u<=0)continue;if(t.kind==='beast'?!X.beastOK(t.o):(!t.o.m.visible||t.o.dead>0))continue;
   t.p=t.kind==='beast'?t.o.pos:t.o.m.position;return t}
  return null
 };

 // ---------- pomocnicze ----------
 function place(p){
  H.pos.copy(p);H.spd=0;H.gv.set(0,0,0);const b=F.landed;
  if(b){const d=V().copy(p).sub(b.ctr).normalize(),hh=F.heightAt(b,d);F.ja=Math.max(0,p.distanceTo(b.ctr)-(hh+1.1));F.jv=0;F.gy=undefined}
 }
 function face(dir){if(F.landed){F.hd.copy(dir).addScaledVector(upv(),-dir.dot(upv()));if(F.hd.lengthSq()>1e-6)F.hd.normalize()}}
 // odbicie: zamrożona poza bohatera ze światła (motion/vfx/afterimage.js); bez argumentów zostaje dokładnie tam, gdzie stoi model
 const ghost=(p,q)=>shades.drop(p,q);
 // Wlasny cios: animacja z duel.js, ale trafienie zastepujemy swoim (bez podwojnego liczenia).
 function attack(id,fn,variant=null){
  W.sunVariant=variant; // odmiana klipu (motion/sword-stance.js), bez wpływu na czasy
  if(!F.duel.start(id))return false;
  W.pq=[{t:moves[id][1],duel:1,fn:()=>{W.sc=0;W.hits=(W.hits||0)+1;W.lastHit=S.t;strike();SFX.sword?.(W.cnt++%3);S.shake=Math.max(S.shake,.18);fn()}}];
  return true
 }
 const free=()=>!S.over&&!F.talk&&!window.__PAUSE&&!F.jcOn&&!F.swim&&!S.aim&&W.wpn===0;

 // ---------- Solar Step ----------
 function solarStep(){
  if(!free()||st.stepCd>0||st.desc)return false;
  const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  // w locie: ruch ciągły z zachowaniem pędu (beczka, mrugnięcie do celu, zryw), ta sama ochrona i to samo odnowienie
  if(!F.landed){const k=F.aerial?.step(f,s);if(!k)return false;ghost();burst(H.pos,20,160,.45,4,0xffc83a);
   st.stepCd=1.1;st.stepInv=.45;if(F.stance)F.stance.st.step=S.t;H.inv=Math.max(H.inv,.45);st.count.step++;SFX.sword?.(1);say(k==='roll'?'◆ BECZKA':k==='blink'?'◆ MRUGNIĘCIE BOJOWE':'◆ KROK SŁONECZNY');return true}
  const fw=F.landed?F.hd:G.fwd,rt=F.landed?V().copy(F.hd).cross(upv()):G.right;
  const dir=V().addScaledVector(fw,f||(s?0:-1)).addScaledVector(rt,s).normalize();
  const from=H.pos.clone(),to=from.clone().addScaledVector(dir,STEP_DIST*Math.pow(Math.max(1,S.grow||1),.6));
  for(let i=0;i<5;i++)ghost(V().lerpVectors(from,to,i/5),H.q);
  burst(from,26,160,.5,5,0xffc83a);burst(to,18,200,.4,4,0xffffff);
  if(F.landed){H.pos.copy(to)}else H.pos.copy(to);
  st.stepCd=1.1;st.stepInv=.45;if(F.stance)F.stance.st.step=S.t;H.inv=Math.max(H.inv,.45);st.count.step++;SFX.sword?.(1);say('◆ KROK SŁONECZNY');
  return true
 }

 // ---------- Perfect Parry ----------
 function parry(){
  if(!free()||st.parryCd>0||st.parry>0||st.desc)return false;
  st.parry=PARRY_WINDOW;st.parryCd=.9;W.swing=Math.max(W.swing,PARRY_WINDOW+.1);W.guard=0;
  W.sunVariant='Parry';F.duel.start('Arc')&&(W.pq=[]);W.sc=0;
  return true
 }
 // Wywolywane z hurt(): true = obrazenia pochloniete.
 function onHurt(n){
  if(n>=900)return false;
  if(st.stepInv>0){st.counter=COUNTER_WINDOW;st.counterKind='dodge';st.count.dodge++;st.stepInv=Math.max(st.stepInv,.2);burst(H.pos,20,200,.5,4,0xffe9a0);say('◆ IDEALNY UNIK');return true}
  if(st.parry>0){
   st.parry=0;st.parryCd=.35;st.counter=COUNTER_WINDOW;st.counterKind='parry';st.count.parry++;strike(2);H.inv=Math.max(H.inv,.5);
   const t=targets(1200)[0];
   if(t){damage(t,4*mul());const dir=V().copy(t.p).sub(H.pos).normalize();launch(t,260,500,dir);reflectFx(t.p)}
   // zatrzymanie i iskry w miejscu, w którym klinga spotkała cios: przed bohaterem, na wysokości piersi
   {const f=V().copy(F.landed?F.hd:G.fwd).normalize(),p=V().copy(H.pos).addScaledVector(upv(),4.6*(S.grow||1)).addScaledVector(f,3.4*(S.grow||1));
    F.nova?.hits.impact('metal',p,f,upv(),{power:1.3});F.impacts?.emit({id:'parada'+st.count.parry,p,dir:f,normal:V().copy(f).negate(),speed:60,power:1.4,weapon:'parry',cls:'parry',material:'metal',kind:t?.kind||'',o:t?.o||null,mass:1.5,k:.6,move:'Parry'});F.combat?.kick(V().copy(f).negate(),1.5,p)}
   burst(H.pos,20,240,.6,6,0xffd070);flash(.14,'#fff2c0');S.shake=Math.max(S.shake,.2);SFX.sword?.(2);say('✦ IDEALNA PARADA');
   return true
  }
  if(H.inv<=0)breakChain();return false
 }
 function reflectFx(to){
  const from=H.pos.clone();for(let i=1;i<=6;i++)burst(V().lerpVectors(from,to,i/6),4,60,.3,3,0xffd070)
 }

 // ---------- Eclipse Counter ----------
 function eclipse(){
  const t=targets(900).find(x=>x.p.distanceTo(H.pos)>6);if(!t)return false;
  const dir=V().copy(t.p).sub(H.pos).normalize(),land=V().copy(t.p).addScaledVector(dir,t.r+16);
  const from0=H.pos.clone();for(let i=0;i<4;i++)ghost(V().lerpVectors(H.pos,land,i/4),H.q);
  burst(H.pos,30,240,.6,5,0xffc83a);if(!F.aerial?.glide(land,.2,{tg:t,face:t.p})){place(land);face(dir.clone().negate())}burst(land,30,260,.5,5,0xffffff);st.lastEclipse={land:land.clone(),target:t.p.clone(),from:from0};
  st.counter=0;st.count.eclipse++;const bonus=F.aureola?.spend()||1;
  if(!attack('East',()=>{const c=V().copy(land).addScaledVector(dir,t.r*.5+10);aoe(c,t.r+60,5*mul()*bonus);burst(c,34,320,.4,4,0xffe9a0);flash(.18,'#ffe7a0')},'Counter'))return false;
  say('☾ ZAĆMIENIE');return true
 }

 // ---------- Solar Ascension + Aerial Execution ----------
 function ascend(){
  if(!free()||W.cd>.0001||st.desc)return false;
  const dir=V().copy(F.landed?F.hd:G.fwd);
  return attack('Zenith',()=>{
   const c=V().copy(H.pos).addScaledVector(dir,34),reach=74;let n=0;
   F.solids.area(c,reach,3);F.life.hit(c,reach,5,dir);
   for(const t of targets(reach+300))if(t.p.distanceTo(c)<reach+t.r){damage(t,2.6*mul());launch(t,t.kind==='ship'?900:520,260,dir);n++}
   burst(c,36,300,.5,5,0xffd070);burst(H.pos,20,160,.6,6,0xffc83a);S.shake=Math.max(S.shake,.3);
   // G nadal wciśnięte w chwili cięcia: ostrze rozcina grunt (motion/solar-rupture.js); stuknięcie działa jak dotąd
   if(G.keys.KeyG&&F.landed&&F.rupture?.cast(dir))say('☀ SŁONECZNE PĘKNIĘCIE');else if(n)say('↑ WZNIESIENIE')
  },'Rising')
 }
 function aerial(){
  const t=airTarget();if(!t||!free())return false;
  const dir=V().copy(t.p).sub(H.pos).normalize(),land=V().copy(t.p).addScaledVector(dir,-(t.r+14));
  for(let i=0;i<4;i++)ghost(V().lerpVectors(H.pos,land,i/4),H.q);
  burst(H.pos,20,200,.5,4,0xffc83a);if(!F.aerial?.glide(land,.2,{tg:t})){place(land);face(dir)}st.count.aerial++;
  st.hang=1.15;
  const hit=(k)=>()=>{const c=V().copy(t.p);aoe(c,t.r+50,k*mul());burst(c,26,300,.4,4,0xffffff);flash(.12,'#ffe7a0')};
  if(!attack('Dawn',hit(2.2)))return false;
  seq.push({t:.33,fn:()=>{t.o.stun=Math.max(t.o.stun||0,.5);attack('Zenith',hit(2.2))}},{t:.68,fn:()=>{attack('Crown',hit(3.4))}});
  say('✧ EGZEKUCJA POWIETRZNA');return true
 }

 // ---------- Helios Descent ----------
 function descent(){
  const b=F.landed;if(!free()||st.desc)return false;
  // z lotu: szarża na cel albo prosto w ziemię (motion/aerial.js); uderzenie w grunt kończy się tym samym kraterem co skok
  if(!b){if(!F.aerial?.charge())return false;st.hang=0;st.slam=F.aerial.slamming;ghost();say(st.slam?'☀ ZEJŚCIE HELIOSA':'☀ SZARŻA');return true}
  if(F.ja<6){F.jv=Math.sqrt(2*b.g*70);st.desc={ph:'rise',t:0}}else st.desc={ph:'dive',t:0};
  H.inv=Math.max(H.inv,.4);st.hang=0;say('☀ ZEJŚCIE HELIOSA');return true
 }
 function descentTick(dt){
  if(st.slam){if(!F.landed)st.slamV=F.aerial?.velocity.length()||0;if(F.landed){st.slam=false;st.desc={ph:'dive',t:0,fall:200,anim:true,v:st.slamV};F.ja=0}else if(!F.aerial?.slamming)st.slam=false}
  const d=st.desc;if(!d)return;const b=F.landed;
  if(!b||S.over||F.swim){st.desc=null;return}
  d.t+=dt;H.inv=Math.max(H.inv,.25);d.top=Math.max(d.top||0,F.ja||0);
  if(d.ph==='rise'&&(F.jv<=2||d.t>2.5)){d.ph='dive';attack('Fall',()=>{},'Dive')}
  if(d.ph==='dive'){
   if(!d.anim){d.anim=true;if(W.cd<=.0001)attack('Fall',()=>{},'Dive')}
   F.jv=-1250;
   if(F.ja<1.2||d.t>6){
    const n=V().copy(H.pos).sub(b.ctr).normalize(),c=H.pos.clone();
    // krater i fala gruntu z pędu uderzenia: krótki skok wybija mały dół, szarża z orbity trzy razy większy; obrażenia bez zmian
    const mom=d.v?T.MathUtils.clamp(.62+.48*(d.v-950)/1450,.62,1.1):T.MathUtils.clamp(.46+.3*d.top/320,.46,.76);st.crater=mom;
    X.excavate(b,n,mom,G,false);aoe(c,190,6*mul()*(1+Math.min(1,(d.fall||0)/200)));
    burst(c,90,520,.9,8,0xffc060);burst(c,50,380,.7,6,0xffffff);flash(.35,'#ffe7a0');S.shake=Math.max(S.shake,1.1);SFX.boom?.(1.2);
    X.shockwave?.(c,n);
    st.desc=null;st.count.descent++;strike(3);F.jv=0;st.counter=0;say('☀ UDERZENIE HELIOSA')
   }
  }
 }

 // ---------- wejscie ----------
 function lmb(){
  if(!free()||st.desc)return false;
  if(st.counter>0&&eclipse())return true;
  if(airTarget()&&aerial())return true;
  return false
 }
 addEventListener('keydown',e=>{
  if(S.mode!=='free'||e.repeat||F.talk||window.__PAUSE||S.over)return;
  if(e.code==='KeyX')solarStep();else if(e.code==='KeyF')parry();else if(e.code==='KeyZ')descent();else if(e.code==='KeyG')ascend()
 });

 // ---------- tick ----------
 const col=new T.Color(),cur=new T.Color(GOLD[0]);
 function tick(dt){
  st.stepCd=Math.max(0,st.stepCd-dt);st.stepInv=Math.max(0,st.stepInv-dt);st.parryCd=Math.max(0,st.parryCd-dt);
  if(st.parry>0){st.parry-=dt;if(st.parry<=0){st.parryCd=Math.max(st.parryCd,.7)}}
  if(st.counter>0)st.counter=Math.max(0,st.counter-dt);
  if(S.over){seq.length=0;st.desc=null}
  for(let i=seq.length-1;i>=0;i--){seq[i].t-=dt}
  while(seq.length&&seq[0].t<=0)seq.shift().fn();
  if(st.hang>0){st.hang-=dt;if(F.landed&&!st.desc){F.jv=Math.max(F.jv,0)}}
  descentTick(dt);
  for(let i=air.length-1;i>=0;i--){air[i].u-=dt;if(air[i].u<=-3)air.splice(i,1)}
  for(let i=kb.length-1;i>=0;i--){const k=kb[i];k.t-=dt;k.o.pos.addScaledVector(k.v,dt);k.v.multiplyScalar(Math.exp(-dt*1.4));if(k.t<=0)kb.splice(i,1)}
  shades.update(dt);
  // kolor klingi wg Rezonansu
  const L=lvl(),P=X.bladeParts;st.ticks=(st.ticks||0)+1;
  if(P?.core){
   col.set(GOLD[L]);cur.lerp(col,Math.min(1,dt*6));
   if(L>0||P._res){
    P.core.material.emissive.copy(cur);P.core.material.emissiveIntensity=.3+.4*L;
    P.fuller.material.color.copy(cur);P.glow.material.color.copy(cur);P.gs.material.color.copy(cur);P._res=L>0
   }
  }
  noteT=Math.max(0,noteT-dt);
  const txt=(L>0?'REZONANS '+'✦'.repeat(L)+'  ×'+mul().toFixed(2)+'   ':'')+(st.counter>0?'KONTRA ◂ LPM':'')+(noteT>0?'   '+note:'');
  // parada ma pierwszenstwo (wczesniej nadpisywal ja tekst rezonansu w tej samej klatce)
  const shown=st.parry>0?'◇ PARADA':txt;
  hud.style.display=shown?'block':'none';setText(hud,shown);hud.style.color=['#ffe9ac','#ffd25a','#fff6d8','#bfe6ff'][L]
 }
 function cancel(){seq.length=0;st.desc=null;st.parry=0;st.slam=false}
 function reset(){cancel();air.length=0;kb.length=0;shades.clear();F.aerial?.reset();st.chain=0;st.last=-9;st.counter=0;st.stepCd=st.stepInv=st.parryCd=0;st.hang=0}
 return {targets,damage,launch,aoe,tick,lmb,onHurt,strike,mul,lvl,solarStep,parry,descent,ascend,aerial,eclipse,airTarget,cancel,reset,st,ghost,shades,
  bladeColor:()=>X.bladeParts.core?.material.emissive.getHex(),get chain(){return st.chain},get counter(){return st.counter},get active(){return !!st.desc}}
}
