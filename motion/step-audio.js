// Dźwięk ciała i broni bohatera, sterowany tym, co widać w tej samej klatce (wywołanie po finalnej pozie ostrza, przed HUD):
//  krok      = chwila, w której rysowana podeszwa dotyka gruntu (motion/foot-ik.js: feet[i].gap, zapasowo blokada stopy feet[i].on),
//              lewa i prawa osobno, próbka z materiału pod tą stopą;
//  ostrze    = ciągły szum, głośność i wysokość z prędkości czubka względem bohatera, niżej i mocniej przy ciężkim ciosie; pudło to sam świst;
//  trafienie = F.combat.on (realnie zadany cios), barwa z materiału celu; dawne SFX.hit/swordHit grają tylko tam, gdzie takiego zdarzenia nie ma;
//  tarcza, parada, unik, skok, lądowanie, start, przyspieszenie, przyzwanie i odwołanie miecza, tkanina, okucia.
// Próbki: motion/body-synth.js (Worker, bez plików). Wszystko przez AU.fx (suwak „Efekty") i AU.m (F8), głosy liczą się do limitu AU.take.
// Nigdy ta sama próbka z tą samą wysokością dwa razy z rzędu. Grupy głosów mają limity (CAP); nadmiar przepada, nie kolejkuje się.
import * as T from 'three';
import {render,NAMES,variantsOf} from './body-synth.js';
import {surfaceMaterial} from './nova-blade.js';
import {clearing} from './verdure.js';
import {lawa} from './biome-sarga.js';
import {moves} from './duel.js';
import {materialOf} from './matter.js';
export const CAP={step:6,hit:8,misc:8,clink:3,swiat:6,moc:5};
/* posadzki sanktuariów: '' = reszta podłóg danego sanktuarium */
const FLOOR={orion:{'':'stone'},polaris:{'':'ice',p1:'stone',p2:'stone',p3:'stone',p4:'stone',grand:'stone',lower:'stone',gang:'wood',gangLip:'wood'},
 leo:{'':'stone',arena:'sand',blade:'metal'},cassio:{'':'stone',sea:'water'},cygnus:{'':'foliage',landing:'sand'},ursa:{'':'wood'},
 rider:{'':'stone',oats:'foliage',hoof0:'metal',hoof1:'metal',hoof2:'metal',hoof3:'metal',hoof4:'metal'},lyra:{'':'wood'},crux:{'':'stone'}};
const PLAIN={rock:'stone',ice:'ice',snow:'snow',sand:'sand',foliage:'foliage',water:'water'};
const GREENERY=/^(grass|fern|leaves|bush|bluet|tuft)/;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function bodyAudio(G){
 const {AU,SFX,S,H,camera}=G,MS=window.__MS,V=()=>new T.Vector3();
 const bank=new Map(),lastV={},lastR={},live={moc:0,swiat:0,step:0,hit:0,misc:0,clink:0,flow:0},stats={steps:0,played:0,dropped:0,peak:0};
 const p1=V(),p2=V(),p3=V(),dir=V(),up=V(),hero=V(),tip=V(),tip0=V(),hero0=V(),inv=new T.Matrix4();
 let worker=null,hooked=null,frame=0;
 // ——— próbki ———
 function store(n,v,d){const b=AU.ctx.createBuffer(1,d.length,AU.ctx.sampleRate);b.copyToChannel(d,0);let L=bank.get(n);if(!L)bank.set(n,L=[]);L[v]=b;return b}
 function warm(){worker=true;try{const w=new Worker(new URL('./body-synth.js',import.meta.url),{type:'module'});worker=w;
  w.onmessage=e=>{const {n,v,d,end}=e.data;if(end)w.terminate();else if(!bank.get(n)?.[v])store(n,v,d)};w.onerror=()=>w.terminate();w.postMessage({sr:AU.ctx.sampleRate})}catch(_){/* bez Workera próbki powstają przy pierwszym użyciu */}}
 const buffer=(n,v)=>bank.get(n)?.[v]||store(n,v,render(n,v,AU.ctx.sampleRate));
 // ——— tory: stała pula na grupę (filtr -> wzmocnienie -> panorama -> AU.fx), na głos powstaje tylko źródło i po końcu jest odłączane ———
 const lanes={};
 function free(group){
  const c=AU.ctx,L=lanes[group]??=[];
  for(const q of L)if(!q.s)return q;
  if(L.length>=CAP[group])return null;
  const q={s:null,end:0,lp:c.createBiquadFilter(),a:c.createGain(),p:c.createStereoPanner()};q.lp.type='lowpass';q.lp.connect(q.a).connect(q.p).connect(AU.fx);L.push(q);return q}
 // przeglądarka pod dużym obciążeniem gubi czasem „ended": źródło, które powinno było się skończyć ponad sekundę temu, zwalnia tor
 function sweep(){const t=AU.ctx?.currentTime;if(!t)return;for(const g in lanes)for(const q of lanes[g])if(q.s&&t>q.end+1)q.s.dispatchEvent(new Event('ended'))}
 function play(group,name,vol,{p=null,ref=110,rate=1,cut=17000,pan=0}={}){
  const near=p?MS.spatial.place(p,ref):null,n=variantsOf(name),lv=lastV[name]??-1;
  const v=n>1?(lv<0?Math.floor(Math.random()*n):(lv+1+Math.floor(Math.random()*(n-1)))%n):0;
  // wysokość inna niż w poprzednim głosie: porównanie z tym, co naprawdę zabrzmi (rate*j); kroki razem, bo stopa zmienia materiał w biegu
  const kto=group==='step'?group:name;let j=.955+Math.random()*.09;if(Math.abs(rate*j-(lastR[kto]??0))<.012)j+=j>1?-.03:.03;
  lastV[name]=v;lastR[kto]=rate*j;
  const g=vol*(near?near.gain:1)*(.86+Math.random()*.28),f=Math.min(near?near.cut:2e4,cut*(.82+Math.random()*.36)),pn=clamp((near?near.pan:0)+pan,-1,1);
  const c=AU.ctx,rec=api.trace?{name,group,v,rate:+(rate*j).toFixed(4),vol:+g.toFixed(4),cut:Math.round(f),pan:+pn.toFixed(3),gain:near?near.gain:1,t:S.t,frame,on:false}:null;if(rec)api.trace.push(rec);
  if(!c||!AU.on||near&&near.gain<.012)return rec;
  const q=free(group);if(!q){stats.dropped++;return rec}
  const s=c.createBufferSource();if(AU.take&&!AU.take(s)){stats.dropped++;return rec}
  const b=buffer(name,v),t=c.currentTime;s.buffer=b;s.playbackRate.value=rate*j;q.lp.frequency.value=f;q.a.gain.value=g;q.p.pan.value=pn;
  q.s=s;q.end=t+b.duration/(rate*j);s.connect(q.lp);live[group]++;stats.played++;stats.peak=Math.max(stats.peak,live.step+live.hit+live.misc+live.clink+live.flow);
  s.addEventListener('ended',()=>{q.s=null;live[group]--},{once:true});s.start(t);if(rec)rec.on=true;return rec}
 // ——— głos ciągły (ostrze, tkanina): dwa pasma szumu; sam gaśnie, gdy gra przestaje go odświeżać (pauza, atlas) ———
 const glide=(q,v,t,k)=>{q.cancelScheduledValues(t);q.setTargetAtTime(v,t,k)};
 function flow(){
  let n=null,m=null,idle=0;const old=[];const par=[0,0,0,0];
  function chain(){const c=AU.ctx,q=c.createStereoPanner();m={q};for(const k of ['h','l']){const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.Q.value=k==='h'?1.1:.8;g.gain.value=0;f.connect(g).connect(q);m[k+'f']=f;m[k+'g']=g}q.connect(AU.fx)}
  function stop(){if(!n)return;const end=AU.ctx.currentTime+.25;n.stop(end);old.push([n,end]);n=null}
  return {par,get on(){return !!n},stop,
   set(dt,hi,fh,lo,fl,pan){par[0]=hi;par[1]=fh;par[2]=lo;par[3]=fl;
    const c=AU.ctx;if(!c||!AU.on||!AU.nb){stop();return}
    while(old.length&&c.currentTime>old[0][1]+1)old.shift()[0].dispatchEvent(new Event('ended')); // zgubione „ended" jak w sweep(); lista, bo głos bywa gaszony dwa razy w ciągu sekundy
    if(Math.max(hi,lo)<.002){if(n&&(idle+=dt)>.35)stop();return}idle=0;
    if(!n){const s=c.createBufferSource();if(AU.take&&!AU.take(s))return;if(!m)chain();s.buffer=AU.nb;s.loop=true;s.connect(m.hf);s.connect(m.lf);live.flow++;s.addEventListener('ended',()=>live.flow--,{once:true});s.start(c.currentTime,Math.random());n=s}
    const t=c.currentTime;glide(m.hf.frequency,fh,t,.012);glide(m.lf.frequency,fl,t,.012);glide(m.q.pan,pan,t,.03);
    glide(m.hg.gain,hi,t,.010);m.hg.gain.setTargetAtTime(0,t+.11,.05);glide(m.lg.gain,lo,t,.010);m.lg.gain.setTargetAtTime(0,t+.11,.05)}}}
 // ——— materiał pod punktem p (świat) na planecie b, n = normalna gruntu ———
 function near(z,re,p,rx,rz){ // czy egzemplarz grupy leży pod punktem (układ osady; elipsa rx, rz × skala)
  inv.copy(z.root.matrixWorld).invert();const q=p3.copy(p).applyMatrix4(inv);
  for(const k in z.groups){if(!re.test(k))continue;const o=z.groups[k];if(!o.visible)continue;const m=o.instanceMatrix.array;
   for(let i=0,j=0;i<o.count;i++,j+=16){const x=q.x-m[j+12],w=q.z-m[j+14];if(x>9||x<-9||w>9||w<-9)continue;
    const s2=m[j]*m[j]+m[j+1]*m[j+1]+m[j+2]*m[j+2];if(s2<1e-6||Math.abs(q.y-m[j+13])>4)continue;
    const a=(x*m[j]+w*m[j+2])/s2,c=(x*m[j+8]+w*m[j+10])/s2;if(a*a/(rx*rx)+c*c/(rz*rz)<1)return true}}
  return re===GREENERY&&z.las?.near(q,1.7)>0} // podszyt lasu NEMEI (motion/nemea-forest.js)
 function material(b,p,n=null){
  const F=window.F;dir.copy(p).sub(b.ctr).normalize();
  if(b.sanct){const s=b.be.sanct,l=s.local(p,p3),t=FLOOR[b.id]||FLOOR.orion;let y=-1e9,id='';for(const f of s.P.floors){const h=s.P.level(f,l.x,l.z,true);if(h!==undefined&&h>y){y=h;id=f.id}}return t[id]||t['']}
  const h=b.sea===undefined?1e9:(F.tH(b,dir,true)-b.sea)*b.R,z=F.life?.zone;
  if(h<-.15)return 'water';
  const site=z?.root?.visible&&F.landed===b;
  if(site&&z.stream?.(p))return 'water';
  if(site&&near(z,/^paver$/,p,3.5,2.9))return 'stone';
  const slope=n?1-n.dot(dir):0;
  if(b.n==='VELIN')return slope>.14||h<9?'stone':site&&near(z,GREENERY,p,1.7,1.7)?'foliage':'soil'; // bazalt i żwir, wyżej torf i mech
  if(b.eco===1||b.eco===3){if(slope>.14)return 'stone';if(site&&near(z,GREENERY,p,1.7,1.7))return 'foliage';return b.eco===1?'soil':h<5?'ice':'snow'} // brzeg zamarzniętej wody to lód, wyżej śnieg
  if(b.n==='SARGA')return slope>.14||lawa(b,dir)>.4?'stone':'soil'; // skrzepła lawa i popiół, nie piasek
  if(b.eco===2||b.n==='PIASKOWA')return slope>.2?'stone':'sand';
  // ZIELONA: te same progi co skóra gruntu w motion/verdure.js (piasek przy brzegu, skała na stoku, polana albo ściółka lasu)
  if(b.n==='ZIELONA')return h<10?'sand':slope>.08?'stone':site&&near(z,GREENERY,p,1.7,1.7)||clearing(b,dir)>.5?'foliage':'soil';
  return PLAIN[surfaceMaterial(b,dir,F)]||'stone'}
 // ——— kroki ———
 const foot=[0,1].map(()=>({on:true,off:0})),run=V(),pos0=V();let mute=0;
 function steps(dt,F){
  const ik=MS.ik,b=F.landed,ok=ik&&b&&!F.swim&&!(F.ja>.2)&&ik.weight>.5;mute=Math.max(0,mute-dt);
  const hs=4.6*(S.grow||1),v=F.stepInfo?.v||0;run.subVectors(H.pos,pos0);pos0.copy(H.pos);const L=run.length();run.multiplyScalar(L>1e-4?1/L:0);
  for(let i=0;i<2;i++){const q=foot[i],s=ik?.feet[i];
   if(!ok||!s){q.on=true;q.off=0;continue}
   // styk podeszwy wyprzedza blokadę stopy o 1-3 klatki; stopa musi być przed biodrami (za nimi tylko muska grunt w zamachu)
   const hit=s.on||v>2&&s.disp&&s.gap<=.0065*hs&&p1.copy(s.disp).add(b.ctr).sub(H.pos).dot(run)>.1*hs;
   if(!hit){q.on=false;q.off+=dt;continue}
   if(q.on)continue;const off=q.off;q.on=true;q.off=0;
   if(off<.06||mute>0||s.pivot)continue; // drgnięcie blokady, zlew z lądowaniem, oś zawrotu (stopa cały czas stoi)
   step(i,b,s,v)}}
 function step(i,b,s,v){
  p1.copy(s.disp||s.lock).add(b.ctr);const mat=material(b,p1,s.nt),grow=Math.max(1,S.grow||1),k=clamp(v/50,0,1);
  const r=play('step','step:'+mat,(.13+.24*Math.sqrt(k))*Math.min(1.5,Math.sqrt(grow)),{p:p1,ref:120*grow,rate:(1.05-.10*k)/Math.pow(grow,.35),cut:5200+11800*k,pan:i?.10:-.10});
  // mokry grunt po deszczu: na zwykły krok nakłada się plusk
  const wet=mat!=='water'&&window.F?.weather?.on(b)?.wet||0;if(wet>.35)play('step','step:water',(.05+.13*Math.sqrt(k))*wet,{p:p1,ref:90*grow,rate:1.18,cut:7000,pan:i?.10:-.10});
  stats.steps++;if(r){r.foot=i?'R':'L';r.mat=mat;r.speed=v}
  // okucia zbroi odzywają się przy obciążeniu nogi, głośniej w biegu
  if(v>4)play('clink','clink',.05+.12*k,{p:p1,ref:80*grow,rate:.94+.12*Math.random(),pan:i?.08:-.08,cut:14000})}
 // ——— lądowanie, skok, start, przyspieszenie, woda ———
 let was=null,pend=0,ja=0,jv=0,swim=0,splashes=0,boostArm=true,docked=null;
 function land(b,vin,F){const k=clamp(vin/230,.12,1),g=Math.max(1,S.grow||1);p1.copy(H.pos);const mat=material(b,p1);if(F.swim)return;
  const r=play('misc','thud',.15+.50*k,{rate:(1.12-.28*k)/Math.pow(g,.3)});if(r)r.mat=mat;
  play('step','step:'+mat,.28+.22*k,{rate:.86-.10*k,pan:-.05});play('clink','clink',.12+.22*k,{rate:.86});if(k>.3)play('misc','flap',.25+.4*k);mute=.13}
 function moves_(dt,F){
  const b=F.landed;
  if(b!==was){
   if(b&&F.lb<.2){pend=1}
   else if(!b&&was&&(F.depart===was||F.megaFly))play('misc','takeoff',F.megaFly?.5:.38,{rate:F.megaFly?.9:1.04});
   was=b;ja=0;jv=0}
  // przyziemienie: ciało dojeżdża do gruntu przez ułamek sekundy, dźwięk dopiero przy styku
  if(b&&pend){p1.copy(H.pos).sub(b.ctr);const r=p1.length();const alt=r-F.floorAt(b,p1.divideScalar(r))-1.1;if(alt<.7||F.lb>=1){pend=0;land(b,F.impact||0,F)}}
  if(!b)pend=0;
  const a=F.ja||0;
  if(b&&!pend){if(ja<.05&&a>.05&&(F.jv||0)>25)play('misc','jump',.3);
   else if(ja>.6&&a<=.05)land(b,Math.max(0,-jv),F)}
  ja=a;jv=F.jv||0;
  if(F.swim>0&&!swim&&b&&(F.splashes||0)===splashes)play('misc','splash',.35);swim=F.swim||0;splashes=F.splashes||0;
  if(F.dock&&!docked)play('misc','thud',.3),play('step','step:metal',.4,{rate:.82});docked=F.dock||null}
 function boost(F){const g=F&&S.mode==='free'&&(F.landed||F.dock),x=g?0:H.boost;
  if(boostArm&&x>.015){boostArm=false;play('misc','boost',.22)}else if(x<.01)boostArm=true}
 // ——— ostrze ———
 const air=flow(),silk=flow();let seen=false,vTip=0,swing=0,since=9,sw0=0,blade0=0,capeE=0;const cp=[V(),V(),V()];let capeOn=false;
 function sword(dt,F){
  const W=F.W,B=F.blade?.(),sw=F.bladeSweep;
  if(!W)return;
  // zamach (do .15 s przed chwilą trafienia z motion/duel.js) jest ciszej niż samo cięcie
  since=W.swing>sw0+.01?0:since+dt;sw0=W.swing;const wind=W.swing>0&&since<(moves[W.sunMove]?.[1]||0)-.15?.3:1;
  // przyzwanie i odwołanie: ten sam licznik, którym rośnie i gaśnie klinga
  if(W.blade>0&&blade0<=0)play('misc','summon',W.swing>0?.22:.5,{rate:W.swing>0?1.18:1});
  else if(W.blade<blade0&&blade0>=.98&&!S.over)play('misc','dismiss',.3);blade0=W.blade;
  if(!B||!B.visible||!(W.blade>.05)||!(dt>0)){if(seen){seen=false;vTip=0}if(dt>0)air.set(dt,0,900,0,300,0);return}
  hero.copy(H.pos);
  if(sw?.active&&sw.b&&sw.pb){tip.copy(sw.b);tip0.copy(sw.pb);if(!seen)hero0.copy(hero);seen=true}
  else{const y=2.9+(B.userData.L||9.5);p2.copy(tip);tip.set(0,y,0).applyMatrix4(B.matrixWorld);if(!seen){tip0.copy(tip);hero0.copy(hero);seen=true}else tip0.copy(p2)}
  // prędkość czubka bez ruchu całego bohatera, w metrach modelu na sekundę
  const v=p1.subVectors(tip,tip0).sub(p2.subVectors(hero,hero0)).length()/dt/(4.6*(S.grow||1));hero0.copy(hero);vTip=v>400?0:v;
  const w=moves[W.sunMove]?.[4]||1,x=clamp((vTip-7)/38,0,1),on=(W.swing>0||W.cK>0?1:.45)*wind;
  if(x>.12&&W.swing>0&&wind===1)swing=S.t;
  const heavy=clamp((w-1)/.6,0,1),e=Math.pow(x,1.35)*on;
  const pan=clamp(p1.subVectors(tip,hero).dot(p2.set(1,0,0).applyQuaternion(camera.quaternion))/(16*(S.grow||1)),-1,1)*.45;
  air.set(dt,e*(.34-.06*heavy),(620+38*Math.min(60,vTip))*(1-.30*heavy),e*(.10+.30*heavy),(210+9*Math.min(60,vTip))*(1-.25*heavy),pan)}
 // ——— tkanina: ruch dołu peleryny względem jej zawieszenia (motion/kinetic-cape.js) ———
 function fabric(dt,F){
  const C=window.__CAPE,P=C?.nodes;if(!P||!(dt>0))return;let v=0;
  for(let c=0;c<3;c++){const L=P[c];p1.subVectors(L[L.length-1],L[0]);if(capeOn)v+=p2.subVectors(p1,cp[c]).length();cp[c].copy(p1)}
  v=capeOn?v/3/dt/(4.6*(S.grow||1)):0;capeOn=true;if(v>60)v=0;
  capeE+=(v-capeE)*Math.min(1,dt*14);const x=F.swim?0:clamp((capeE-1.1)/7,0,1);
  silk.set(dt,x*x*.055,1500+900*x,x*.05,430+240*x,0)}
 // ——— trafienia ———
 const struck=[],owed=[];let nStruck=0,beamT=-9;
 function impact(mat,p,vol,rate,ref=460){if(nStruck>=3)return null;struck[nStruck]=(struck[nStruck]||V()).copy(p);nStruck++;return play('hit','hit:'+mat,vol,{p,ref,rate})}
 const matOf=r=>materialOf(r.kind,r.o,r); // ten sam materiał, z którego lecą iskry (motion/matter.js)
 function onHit(r){
  if(!r.p)return;const W=window.F.W;
  if(W.lz){if(S.t-beamT<.11){struck[nStruck]=(struck[nStruck]||V()).copy(r.p);nStruck=Math.min(3,nStruck+1);return}beamT=S.t}
  const heavy=r.cls==='heavy'||r.cls==='boss',k=(W.lz?.45:1)*(r.type==='immune'?.5:1);
  const e=impact(matOf(r),r.p,clamp(.42+.34*r.power+(r.killed?.12:0),0,1)*k,heavy?.84:r.cls==='light'?1.08:1);if(e)e.kind=r.kind}
 // moc ciosu nakładana na barwę materiału: raz na cios (pierwszy cel), proporcjonalnie do klasy i masy celu
 const MOC={light:[0,.17,0],heavy:[.34,.26,.10],finisher:[.55,.36,.24],charged:[.75,.5,.4],parry:[.30,.22,0]};
 function onImpact(e){if(e.n>1)return;const m=MOC[e.cls]||MOC.light,q=clamp(.7+.2*e.mass,.7,1.2),near=!!(window.F?.landed||window.F?.dock);
  if(m[0])play('moc','bas',m[0]*q,{p:e.p,ref:420,rate:1.06-.09*e.mass});if(m[1])play('moc','plazma',m[1],{p:e.p,ref:320,rate:e.cls==='light'?1.16:1});
  if(m[2]&&near)play('moc','poglos',m[2]*q,{p:e.p,ref:520})}
 function hook(F){const C=F.combat;if(!C||hooked===C)return;hooked=C;C.on(onHit);F.impacts?.on(onImpact);F.sfxBreak=(n,p,v=.7,rate=1)=>play('swiat',n,v,{p,ref:300,rate}); // łamanie drzew i skał (motion/breakage.js)
  const mob=C.mobHit;C.mobHit=function(o,dmg,h0){mob.apply(C,arguments);if(o?.world&&h0>0){const e=impact('flesh',o.world,.62+(o.hp<=0?.15:0),1.05,220);if(e)e.kind='mob'}};
  // asteroida rozbita klingą (wszystkie cięcia skały przechodzą przez G.astBreak)
  const br=G.astBreak;G.astBreak=function(i){const a=G.A[i];if(a?.alive&&F.W.swing>0&&a.p.distanceTo(H.pos)<400+a.s){const e=impact('rock',a.p,.85,.95);if(e)e.kind='rock'}return br.apply(this,arguments)}}
 // dawne dźwięki trafienia czekają do końca klatki: gdy w pobliżu zagrał materiał, przepadają
 function later(old){return function(...a){if(S.mode!=='free'||!hooked)return old(...a);if(owed.length<6)owed.push({old,a,out:AU.out,p:AU.pos?AU.pos.clone():null})}}
 function settle(){
  for(const o of owed){let near=false;for(let i=0;i<nStruck;i++)if(!o.p||o.p.distanceTo(struck[i])<600)near=true;
   if(near)continue;const s=AU.out;AU.out=o.out;try{o.old(...o.a)}finally{AU.out=s}if(api.trace)api.trace.push({name:'dawny',group:'old',t:S.t,frame,on:true})}
  owed.length=0;nStruck=0}
 SFX.hit=later(SFX.hit);SFX.swordHit=later(SFX.swordHit);
 // SFX.sword wołają też: krok słoneczny, parada (motion/style.js) i chwyt grawitacyjny; świst ciosu daje ostrze
 let nStep=0,nParry=0;const oldSword=SFX.sword;
 SFX.sword=function(...a){const F=window.F,st=F?.style?.st;if(S.mode!=='free'||!st)return oldSword(...a);
  if(st.count.step!==nStep){nStep=st.count.step;play('misc','dodge',.62);play('misc','flap',.4);play('clink','clink',.16);return}
  if(st.count.parry!==nParry){nParry=st.count.parry;play('misc','parry',.85);return}
  if(F.W?.swing>0||S.t-swing<.25)return;
  if(api.trace)api.trace.push({name:'dawny',group:'old',t:S.t,frame,on:true});return oldSword(...a)};
 function shield(kind,p=null){return play('misc',kind,kind==='raise'?.5:kind==='perfect'?.8:.72,p?{p,ref:220}:{})}
 function update(dt){
  frame++;const F=window.F;if(AU.ctx&&!worker)warm();if(frame%30===0)sweep();
  if(!(dt>0)){if(owed.length)settle();return}
  boost(F);if(S.mode!=='free'||!F){settle();return}
  hook(F);const c=F.style?.st.count;if(c){if(c.step<nStep)nStep=c.step;if(c.parry<nParry)nParry=c.parry}
  if(S.over){air.stop();silk.stop();settle();return}
  moves_(dt,F);steps(dt,F);sword(dt,F);fabric(dt,F);settle()}
 const api={update,shield,play,material,live,stats,CAP,trace:null,get steps(){return stats.steps},get tip(){return vTip},get cape(){return capeE},get swish(){return Math.max(air.par[0],air.par[2])},air,silk,get ready(){let n=0;for(const L of bank.values())for(const b of L)if(b)n++;return n},get total(){return NAMES.reduce((a,n)=>a+variantsOf(n),0)}};
 return api}
