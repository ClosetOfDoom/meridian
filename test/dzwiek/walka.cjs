'use strict';
/* Dźwięki broni i ciała (motion/step-audio.js) na prawdziwych ciosach F.duel, prawdziwej paradzie, tarczy, uniku, skoku, lądowaniu i starcie:
   świst idzie za prędkością czubka klingi, pudło to sam świst, trafienie gra w klatce F.combat.on z materiałem celu, stare dźwięki się nie nakładają.
   node test/dzwiek/walka.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]),{p}=s,ev=(f,a)=>p.evaluate(f,a);
 try{
 await p.mouse.click(5,5);await p.waitForFunction(()=>G.AU.ctx?.state==='running');await p.waitForFunction(()=>F.beasts.length&&F.stance?.st.ready,null,{timeout:120000});
 await ev(()=>{__M.update(1/60)});await p.waitForFunction(()=>G.AU.body.ready===G.AU.body.total);
 await ev(()=>{const {S,H,THREE:T}=G,W=F.W,B=G.AU.body,V=(...a)=>new T.Vector3(...a);
  let pin=null;for(const [o,n] of [[F.fleet,'update'],[F.cosmos,'update'],[F.armada,'update'],[F.eco,'update']]){if(!o?.[n])continue;const f=o[n];o[n]=function(...a){const r=f.apply(this,a);pin?.();return r}}
  const key=(c,d)=>document.body.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const C=window.C={V,key,ev:[],fr:0,row:[],pin:f=>pin=f,
   tick(n=1,hz=60){for(let i=0;i<n;i++){S.hp=100;H.inv=C.inv??9;pin?.();C.fr++;__M.update(1/hz);C.row.push([B.tip,B.swish,B.air.par[2]/(B.air.par[0]||1),B.air.par[1]])}},
   space(){pin=null;C.inv=9;for(const k of ['KeyF','KeyX','KeyE','KeyW'])key(k,false);F.duel.cancel();F.style.reset();F.aureola.reset();F.landed=null;F.dock=null;S.aim=false;S.over=false;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;H.boost=0;H.q.setFromAxisAngle(V(0,1,0),Math.PI);S.hover=true;W.wpn=0;W.cd=0;C.tick(70)},
   rec(){B.trace=[];C.ev=[];C.row=[];C.f0=C.fr},end(){const t=B.trace;B.trace=null;return t.map(e=>e.name)},
   dir(){const d=V();G.camera.getWorldDirection(d);return (F.landed?d:G.fwd.clone()).normalize()},
   oddech:()=>new Promise(r=>setTimeout(r,700)), // głosy kończą się w czasie rzeczywistym, a klatki idą szybciej
   cut(){F.duel.down();F.duel.up()}};
  F.combat.on(r=>C.ev.push({t:S.t,kind:r.kind,type:r.type,cls:r.cls,o:r.o?.type||''}))});
 // ——— 1. pudło ———
 const A=await ev(async()=>{const o={};for(const id of ['Dawn','West','Fall','Crown']){await C.oddech();C.space();C.rec();F.duel.start(id);let hit=-1;const h0=F.W.hits||0;for(let i=0;i<48;i++){C.tick(1);if(hit<0&&(F.W.hits||0)>h0)hit=i}
   const r=C.row,top=(k,a,b)=>{let m=a;for(let i=a;i<b;i++)if(r[i][k]>r[m][k])m=i;return m},a=Math.max(0,hit-9),b=Math.min(r.length,hit+8),t=top(0,a,b),w=top(1,a,b);const n=C.end();
   o[id]={hit,czubek:t,swist:w,v:+r[t][0].toFixed(1),glos:+r[w][1].toFixed(3),bas:+r[t][2].toFixed(2),hz:Math.round(r[t][3]),koniec:+r[47][1].toFixed(3),zamach:+Math.max(...r.slice(0,Math.max(1,hit-9)).map(x=>x[1])).toFixed(3),obce:n.filter(x=>/^hit:|dawny/.test(x)),ev:C.ev.length}}return o});
 for(const k in A){const r=A[k];ok(`pudło ${k}: szczyt świstu w klatce największej prędkości czubka (±1), zamach cichszy, bez dźwięku trafienia i bez dawnego świstu`,r.hit>0&&r.glos>.08&&Math.abs(r.swist-r.czubek)<=1&&r.zamach<r.glos*.6&&r.koniec<r.glos*.35&&!r.obce.length&&!r.ev,r)}
 ok('ciężki cios niżej i z większym udziałem basu niż lekki',A.West.bas>A.Dawn.bas*1.8&&A.Crown.bas>A.Dawn.bas*1.8&&A.West.hz/(620+38*A.West.v)<.85*A.Dawn.hz/(620+38*A.Dawn.v),{Dawn:A.Dawn.bas,West:A.West.bas,Crown:A.Crown.bas});
 // ——— 2. trafienia wg materiału ———
 const Hh=await ev(async()=>{const o={},{S,H,THREE:T}=G,W=F.W,B=G.AU.body;
  const one=(name,at,rad)=>{C.rec();C.cut();C.tick(54);const t=B.trace.filter(e=>/^hit:|dawny/.test(e.name));o[name]={mat:t.map(e=>e.name),dt:t.filter(e=>e.on&&e.group==='hit').map(e=>+Math.min(...C.ev.map(x=>Math.abs(x.t-e.t)),9).toFixed(4)),gra:t.every(e=>e.on),ev:C.ev.map(e=>e.kind+':'+e.type+':'+e.o),vol:t.map(e=>e.vol)};C.end()};
  for(const ty of ['fighter','transport','freighter','mother']){await C.oddech();C.space();const e=F.fleet.all().find(x=>x.type===ty&&x.m);if(!e){o[ty]='brak';continue}F.damage.reset(e);e.dead=0;e.dying=0;e.hp=undefined;e.m.visible=true;e.free=false;const P=H.pos.clone();
   C.pin(()=>{H.pos.copy(P);H.gv.setScalar(0);H.spd=0;e.m.position.copy(P).addScaledVector(C.dir(),34);e.nom?.copy(e.m.position);e.off?.set(0,0,0);e.ov?.set(0,0,0)});C.tick(3);one(ty);C.pin(null);F.damage.reset(e);e.dead=0;e.dying=0;e.hp=undefined;e.m.position.copy(P).add(C.V(0,9e3,0))}
  {await C.oddech();C.space();const be=F.beasts.find(b=>!b.boss&&!b.encounter)||F.beasts[0],P=H.pos.clone();be.state='idle';be.sc=1;be.dead=0;be.angry=true;be.g.visible=true;be.hp=be.max;
   C.pin(()=>{H.pos.copy(P);H.gv.setScalar(0);H.spd=0;be.pos.copy(P).addScaledVector(C.dir(),34);be.g.position.copy(be.pos)});C.tick(2);one('bestia');C.pin(null);be.pos.add(C.V(0,9e3,0))}
  {await C.oddech();C.space();const a=G.A.find(a=>a.alive&&!a.mine&&a.s>4&&a.s<16),P=H.pos.clone();C.pin(()=>{H.pos.copy(P);H.gv.setScalar(0);H.spd=0;if(a.alive)a.p.copy(P).addScaledVector(C.dir(),34)});C.tick(2);const z=a.alive;one('asteroida');C.pin(null);o.asteroida.przed=z;o.asteroida.zywa=a.alive}
  {await C.oddech();C.space();const q=F.solids.objects.find(q=>q.dead<=0&&q.m.visible),pt=()=>{q.m.updateMatrixWorld(true);F.solids.reset();return q.parts[Math.floor(q.parts.length/2)].local.clone().applyMatrix4(q.m.matrixWorld)};
   C.pin(()=>{H.pos.copy(pt()).addScaledVector(C.dir(),-34);H.gv.setScalar(0);H.spd=0});C.tick(3);one('stacja');C.pin(null)}
  return o});
 const MAT={fighter:/^hit:metal$/,transport:/^hit:metal$/,freighter:/^hit:armor$/,mother:/^hit:shield$/,bestia:/^hit:flesh$/,asteroida:/^hit:rock$/,stacja:/^hit:metal$/};
 for(const k in MAT){const r=Hh[k];ok(`trafienie ${k}: ${MAT[k].source.slice(1,-1)}, bez dawnego dźwięku${k==='asteroida'?'':', w tej samej klatce co F.combat.on'}`,r?.mat?.length>=1&&r.gra&&(k==='asteroida'?r.przed&&!r.zywa&&r.mat.every(m=>MAT[k].test(m)):r.mat.length===Math.min(3,r.ev.length)&&r.mat.every((m,i)=>MAT[k].test(m)||!!MAT[r.ev[i].split(':')[2]]&&r.ev[i].split(':')[2]!==k&&MAT[r.ev[i].split(':')[2]].test(m))&&r.mat.some(m=>MAT[k].test(m))&&r.dt.every(x=>x<1e-6)),r)}
 const E=await ev(()=>{const B=G.AU.body;C.space();const N=[0,0];B.trace=[];const e=F.fleet.all().find(x=>x.type==='fighter'&&x.m);for(let i=0;i<8;i++)F.combat.hit('ship',e,2,2,e.m.position.clone(),'blade');N[0]=B.trace.filter(x=>x.group==='hit').length;C.tick(1);B.trace=[];G.AU.pos=null;G.SFX.hit();C.tick(1);N[1]=B.trace.map(x=>x.name).join();B.trace=null;return N});
 ok('8 trafień w jednej klatce: 3 dźwięki',E[0]===3,E);ok('trafienie bez zdarzenia walki zachowuje dawny dźwięk',E[1]==='dawny',E);
 // ——— 3. mob (mieszkaniec/najeźdźca) przez F.combat.mobHit ———
 const mob=await ev(()=>{const B=G.AU.body;C.space();F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);for(let i=0;i<900&&!(F.landed?.n==='NEMEA'&&F.life.zone?.people?.some(o=>o.hp>0&&o.world));i++)C.tick(1);const o=F.life.zone.people.filter(o=>o.hp>0&&o.world).sort((a,b)=>a.world.distanceTo(G.H.pos)-b.world.distanceTo(G.H.pos))[0];B.trace=[];F.damage.apply(o,{amount:.1,type:'blade',id:F.damage.newId()});const t=B.trace.map(x=>x.name).filter(x=>/^hit|dawny/.test(x));B.trace=null;C.tick(1);return t});ok('trafienie moba: ciało',mob.join()==='hit:flesh',mob);
 // ——— 4. parada, unik, tarcza ———
 const D=await ev(async()=>{await C.oddech();const {S,H}=G,B=G.AU.body,o={},front=(d=60)=>H.pos.clone().addScaledVector(G.fwd,d);
  C.space();C.rec();F.style.st.stepCd=0;C.key('KeyX',true);C.key('KeyX',false);C.tick(20);o.unik=C.end();o.nUnik=F.style.st.count.step;
  C.space();C.rec();C.key('KeyF',true);C.key('KeyF',false);C.inv=0;C.tick(3);G.hurt(20,front(),{kind:'body'});o.paradaHp=S.hp;const fr=B.trace.length;C.tick(20);o.parada=C.end();
  C.space();C.rec();C.key('KeyF',true);let t=0;while(!B.trace.some(e=>e.name==='raise')&&t<60){C.tick(1);t++}o.podniesienie=t;let u=0;while((!F.aureola.active||F.style.st.parry>0)&&u<60){C.tick(1);u++}o.ochrona=t+u;C.inv=0;H.inv=0;G.hurt(12,front(),{kind:'body',id:1});C.tick(1);const n1=B.trace.map(e=>e.name);
  C.tick(60);H.inv=0;G.hurt(12,front(),{kind:'body',id:2});C.tick(1);o.tarcza=C.end();o.pierwszy=n1;C.key('KeyF',false);C.inv=9;return o});
 ok('Solar Step: jeden odgłos uniku, bez dawnego świstu',D.nUnik===1&&D.unik.filter(x=>x==='dodge').length===1&&!D.unik.includes('dawny'),D.unik);
 ok('idealna parada: jeden dźwięk parady, bez dawnego',D.paradaHp===100&&D.parada.filter(x=>x==='parry').length===1&&!D.parada.includes('dawny'),D.parada);
 ok('tarcza: podniesienie, idealny blok, zwykły blok; bez dawnych dźwięków',D.tarcza.filter(x=>x==='raise').length===1&&D.pierwszy.filter(x=>x==='perfect').length===1&&D.tarcza.filter(x=>x==='block').length===1&&!D.tarcza.includes('dawny'),D);
 // ——— 5. miecz: przyzwanie i odwołanie ———
 const Z=await ev(()=>{const B=G.AU.body,W=F.W;C.space();C.tick(300);const b0=W.blade;C.rec();F.stance.summon();let f=-1;for(let i=0;i<60;i++){C.tick(1);if(f<0&&W.blade>0)f=i}const a=B.trace.filter(e=>e.name==='summon').map(e=>e.frame-B.trace.length*0);const n=B.trace.map(e=>e.name);C.tick(260);const all=C.end();return {b0,f,n,all,blade:W.blade}});
 ok('przyzwanie gra raz, gdy klinga zaczyna się pojawiać; odwołanie raz',Z.b0===0&&Z.f>=0&&Z.n.filter(x=>x==='summon').length===1&&Z.all.filter(x=>x==='dismiss').length===1&&Z.blade===0,Z);
 // ——— 6. ruch: skok, lądowanie, start, przyspieszenie ———
 const Rr=await ev(async()=>{await C.oddech();const {S,H,THREE:T}=G,B=G.AU.body,o={},b=F.planets.find(x=>x.n==='PIASKOWA'),d=C.V(0,1,.3).normalize();
  const put=()=>{C.space();F.landed=b;F.gy=undefined;F.lb=1;S.hover=false;H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+1.1);F.ja=F.jv=0;F.hd=C.V(1,0,0).projectOnPlane(d).normalize();C.tick(40)};
  const track=(n,f)=>{const a=[];for(let i=0;i<n;i++){const k=B.trace.length;C.tick(1);const e=B.trace.slice(k).map(x=>x.name);a.push({i,e,...f()})}return a};
  put();C.rec();G.keys.Space=true;C.tick(3);G.keys.Space=false;let a=track(150,()=>({ja:F.ja}));const k0=a.findIndex(x=>x.ja>.05),k1=a.findIndex((x,i)=>i>k0&&x.ja<=.05);
  o.skok={start:k0,gra:a.findIndex(x=>x.e.includes('jump')),ziemia:k1,lad:a.findIndex(x=>x.e.includes('thud')),n:a.flatMap(x=>x.e).filter(x=>/jump|thud/.test(x)),kroki:a.slice(k1,k1+8).flatMap(x=>x.e).filter(x=>x.startsWith('step')).length};C.end();
  put();C.rec();C.key('KeyE',true);C.key('KeyE',false);a=track(90,()=>({l:!!F.landed}));o.start={odryw:a.findIndex(x=>!x.l),gra:a.findIndex(x=>x.e.includes('takeoff')),n:a.flatMap(x=>x.e).filter(x=>x==='takeoff').length};C.end();
  C.space();const n=C.V(0,1,0);H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+260);H.q.setFromUnitVectors(C.V(0,0,1),d.clone().negate());S.hover=false;H.spd=120;F.depart=null;C.rec();G.keys.KeyW=true;
  const g=()=>{const v=H.pos.clone().sub(b.ctr),r=v.length();return {l:!!F.landed,alt:+(r-F.floorAt(b,v.divideScalar(r))-1.1).toFixed(2)}};a=track(420,g);G.keys.KeyW=false;const t0=a.findIndex(x=>x.l),t1=a.findIndex((x,i)=>i>=t0&&x.l&&x.alt<.7);
  o.ladowanie={land:t0,styk:t1,gra:a.findIndex(x=>x.e.includes('thud')),n:a.flatMap(x=>x.e).filter(x=>x==='thud').length,impact:Math.round(F.impact||0)};C.end();
  C.space();S.hover=false;C.rec();G.keys.KeyW=G.keys.ShiftLeft=true;a=track(60,()=>({b:H.boost}));G.keys.KeyW=G.keys.ShiftLeft=false;o.boost={rusza:a.findIndex(x=>x.b>.015),stary:a.findIndex(x=>x.b>.6),gra:a.findIndex(x=>x.e.includes('boost')),n:a.flatMap(x=>x.e).filter(x=>x==='boost').length};C.end();return o});
 ok('skok i lądowanie po skoku: w klatce oderwania i styku, kroki nie dublują lądowania',Rr.skok.start>=0&&Math.abs(Rr.skok.gra-Rr.skok.start)<=1&&Math.abs(Rr.skok.lad-Rr.skok.ziemia)<=1&&Rr.skok.n.join()==='jump,thud'&&Rr.skok.kroki===1,Rr.skok);
 ok('start: w klatce oderwania od ziemi, raz',Rr.start.odryw>=0&&Math.abs(Rr.start.gra-Rr.start.odryw)<=1&&Rr.start.n===1,Rr.start);
 ok('lądowanie z lotu: w chwili styku, nie na początku dojazdu, raz',Rr.ladowanie.land>=0&&Math.abs(Rr.ladowanie.gra-Rr.ladowanie.styk)<=1&&Rr.ladowanie.n===1,Rr.ladowanie);
 ok('przyspieszenie: od początku zrywu, raz',Rr.boost.rusza>=0&&Math.abs(Rr.boost.gra-Rr.boost.rusza)<=1&&Rr.boost.n===1,Rr.boost);
 // ——— 7. sygnał na wyjściu i sprzątanie (czas rzeczywisty) ———
 const Y=await ev(async()=>{const {AU}=G,B=AU.body,wait=t=>new Promise(r=>setTimeout(r,t)),an=AU.ctx.createAnalyser();an.fftSize=1024;const live=new Set(),AN=AudioNode.prototype,c0=AN.connect,d0=AN.disconnect,o={};
  C.space();for(const k of ['engG','shG','wind','padG'])AU[k]?.disconnect();AU.m.connect(an);
  for(const [g,n] of [['step','step:sand'],['hit','hit:metal'],['misc','thud'],['clink','clink']])for(let i=0;i<9;i++)B.play(g,n,.02);B.air.set(.016,.01,900,.01,300,0);B.silk.set(.016,.01,900,.01,300,0); // pełna pula torów
  for(let i=0;i<90;i++){C.tick(1);await wait(16)}await wait(900);const buf=new Float32Array(1024),lv=()=>{an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;return Math.sqrt(s/1024)};
  AN.connect=function(...a){live.add(this);return c0.apply(this,a)};AN.disconnect=function(...a){live.delete(this);return d0.apply(this,a)};
  // ms czasu rzeczywistego i co najmniej tyle samo czasu gry: obciążona maszyna liczy klatki wolniej, a głosy gasną według obu zegarów
  const run=async(ms,f)=>{let m=0,k=0;const t0=performance.now();while(performance.now()-t0<ms||k<ms*.06){k++;const n=performance.now();C.tick(1);f?.();m=Math.max(m,lv());await wait(Math.max(0,16-(performance.now()-n)))}return +m.toFixed(4)};
  o.cisza=await run(500);o.ciecia=[];for(let i=0;i<3;i++){C.cut();o.ciecia.push(await run(700))}o.ciecie=Math.max(...o.ciecia);o.po=await run(1500)&&await run(400);
  C.cut();await run(250);o.pauza=await(async()=>{await wait(500);return +lv().toFixed(4)})(); // gra przestaje liczyć klatki w środku cięcia: świst sam gaśnie
  for(let i=0;i<14;i++){C.cut();await run(700,()=>{if(i%3===0)B.shield('block')})}await run(3500);AN.connect=c0;AN.disconnect=d0;o.zostalo=live.size;o.glosy={...B.live};o.szczyt=B.stats.peak;return o});
 ok('cięcie słychać na wyjściu, potem cisza; przerwana klatka nie zostawia szumu',Y.ciecie>.01&&Y.ciecie>Y.cisza*5&&Y.po<Y.ciecie*.1&&Y.pauza<Y.ciecie*.1,Y);
 ok('po serii ciosów i bloków wszystkie węzły odłączone, 0 głosów, szczyt w limicie',Y.zostalo===0&&Object.values(Y.glosy).every(x=>!x)&&Y.szczyt<=27,Y);
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));
 }finally{await s.close()}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
