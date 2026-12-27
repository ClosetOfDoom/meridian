'use strict';
/* KOŁO ZDOLNOŚCI prawdziwą klawiaturą i myszą Playwright (zdarzenia isTrusted): przytrzymane 5, ruch myszy, puszczenie. Każda pozycja koła
   ma się naprawdę uruchomić: sprawdzany jest skutek w grze (licznik stylu, kopuła, pierścień w locie, skała w chwycie, orbita, unik…),
   nie samo wysłanie klawisza. Do tego: powody niedostępności, krótkie naciśnięcie, anulowanie, brak przypadkowego ataku i obrotu kamery,
   ruch WSAD przy otwartym kole, stałe tempo symulacji, tryb przełączania. Scena (planeta, skała, boss) jest ustawiona przez test.
   node test/sterowanie/kolo.cjs http://127.0.0.1:4173/ */
const {start,report}=require('../godlike/grawitacja/lib.cjs');
(async()=>{const s=await start(process.argv[2],{w:1280,h:720}),{ok,end}=report('kolo'),p=s.p,CX=640,CY=360;
 // czas gry stałym krokiem, ale klatka po klatce: sekwencje koła chodzą na requestAnimationFrame i czekają na S.t
 const run=sec=>p.evaluate(async n=>{for(let i=0;i<n;i++){B.step(1);await new Promise(requestAnimationFrame)}},Math.ceil(sec*30));
 const setup=(pts=0)=>p.evaluate(k=>{F.aureola.reset();F.style.reset();F.blink.reset();F.spWant=false;Q.setup(30,k);G.H.inv=1e9},pts);
 const open=async()=>{await p.mouse.move(CX,CY);await p.keyboard.down('Digit5');await p.waitForFunction(()=>F.wheel.isOpen)};
 const aim=async id=>{const i=await p.evaluate(id=>F.wheel.layout().findIndex(a=>a.id===id),id);if(i<0)throw Error('brak pozycji '+id);const a=i*Math.PI/4;await p.mouse.move(CX+Math.round(70*Math.sin(a)),CY-Math.round(70*Math.cos(a)),{steps:5});
  return p.evaluate(()=>{const e=document.querySelector('#wheel .c.sel');return {id:e?.dataset.id,why:e?.querySelector('i').textContent,key:e?.querySelector('kbd').textContent,off:e?.getAttribute('aria-disabled')}})};
 const pick=async id=>{await open();const v=await aim(id);await p.keyboard.up('Digit5');return v};
 const ground=()=>p.evaluate(()=>{const r=B.travel('NEMEA',0);G.H.inv=1e9;return r});

 await setup();
 // ————— otwarcie i stan —————
 await p.evaluate(()=>{addEventListener('keydown',e=>{if(e.code!=='Digit5'||window.tD)return;tD=e.timeStamp;const f=()=>F.wheel.isOpen?window.tO=performance.now():requestAnimationFrame(f);f()},true)});
 await p.keyboard.down('Digit5');await p.waitForFunction(()=>window.tO);const late=await p.evaluate(()=>Math.round(tO-tD));
 const o=await p.evaluate(()=>{const e=document.getElementById('wheel'),r=e.getBoundingClientRect();return {n:e.querySelectorAll('.c').length,vis:getComputedStyle(e).display!=='none',r:[Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),Math.round(r.height)],pe:getComputedStyle(e).pointerEvents,keys:[...e.querySelectorAll('.c')].map(c=>c.dataset.id+':'+c.querySelector('kbd').textContent),z:e.querySelector('[data-id=zejscie] i').textContent}});
 ok(late>=170&&o.n===8&&o.vis&&o.r[0]===CX&&o.r[1]===CY&&o.r[2]<=720*.66&&o.pe==='none','przytrzymane 5 otwiera koło po chwili, na środku, do 66% wysokości',[late,o.r]);
 ok(['duch:Q','wznies:G','krok:X','zejscie:Z','mrug:TAB','chwyt:V','kopula:F + Q','rzut:F + PPM'].every((k,i)=>o.keys[i]===k),'każda pozycja pokazuje swój skrót',o.keys);
 ok(o.z==='tylko na planecie','niedostępne: powód na miejscu',o.z);
 // ————— nic przypadkowego przy otwartym kole —————
 const A=await p.evaluate(()=>{window.q0=G.H.q.clone();return {t:G.S.t}});
 await p.mouse.move(CX+300,CY+120,{steps:6});await p.mouse.move(CX,CY);await run(.2);
 const turned=await p.evaluate(()=>G.H.q.angleTo(q0));await p.mouse.wheel(0,120);await run(.1);
 const K=await p.evaluate(()=>({wpn:F.W.wpn,sel:F.wheel.st.sel}));
 ok(turned<.002,'ruch myszy wybiera pozycję, kamera stoi',+turned.toFixed(5));ok(K.wpn===0&&K.sel>=0,'kółko myszy obraca wybór, nie zmienia broni',K);
 await p.mouse.click(CX,CY,{button:'right'});await run(.2);
 const C1=await p.evaluate(()=>({o:F.wheel.isOpen,aim:G.S.aim,uses:F.wheel.uses}));ok(!C1.o&&!C1.aim&&C1.uses===0,'prawy przycisk zamyka koło bez celowania i bez użycia',C1);await p.keyboard.up('Digit5');
 await p.keyboard.press('Digit5');const T0=await p.evaluate(()=>({u:F.wheel.uses,cap:document.querySelector('#wheel .cap').textContent}));
 ok(T0.u===0&&/Przytrzymaj 5/.test(T0.cap),'krótkie 5 bez historii: podpowiedź zamiast losowej zdolności',T0);
 // ————— w kosmosie —————
 let v=await pick('duch');await run(.3);let e=await p.evaluate(()=>F.spWant);ok(e&&v.id==='duch','Duch Słońca: włączony',[v,e]);
 await p.keyboard.press('Digit5');await run(.3);e=await p.evaluate(()=>F.spWant);ok(!e,'krótkie 5 powtarza ostatnią zdolność (Duch wyłączony)',e);
 v=await pick('zejscie');await run(.3);e=await p.evaluate(()=>({d:F.style.active,cap:document.querySelector('#wheel .cap').textContent,last:F.wheel.st.last}));
 ok(v.off==='true'&&!e.d&&/tylko na planecie/.test(e.cap)&&e.last==='duch','niedostępna pozycja: nic się nie dzieje, widać powód',e);
 await setup();const s0=await p.evaluate(()=>F.style.st.count.step);v=await pick('krok');await run(.4);e=await p.evaluate(()=>({n:F.style.st.count.step,cd:F.style.st.stepCd}));ok(e.n===s0+1&&e.cd>0,'Krok słoneczny: wykonany, liczy się odnowienie',e);
 await open();v=await aim('krok');ok(/odnowienie/.test(v.why)&&v.off==='true','w trakcie odnowienia koło pokazuje sekundy',v.why);await p.keyboard.press('Escape');await p.keyboard.up('Digit5');
 await setup();await p.evaluate(()=>{const b=F.planets[0];Q.aim(()=>b.ctr,2);window.p0=G.H.pos.clone()});v=await pick('mrug');await run(.2);
 e=await p.evaluate(()=>({m:Math.round(G.H.pos.distanceTo(p0)),cool:F.blink.cool}));ok(e.m>500&&e.cool>0,'Mrugnięcie: bohater na orbicie, odnowienie ruszyło',e);
 await setup();v=await pick('kopula');await run(.8);e=await p.evaluate(()=>({d:F.aureola.st.dome,n:F.aureola.st.count.dome,l:__CTL.latched('KeyF')}));ok(e.d&&e.n>0&&e.l,'Kopuła: stoi bez trzymania klawisza',e);
 await p.keyboard.press('KeyF');await run(.4);e=await p.evaluate(()=>({d:F.aureola.st.dome,l:__CTL.latched('KeyF'),k:!!F.aureola.st.key}));ok(!e.d&&!e.l&&!e.k,'F opuszcza zatrzaśniętą kopułę',e);
 await setup();v=await pick('rzut');let thrown=false;for(let i=0;i<40&&!thrown;i++){await run(.034);thrown=await p.evaluate(()=>!!F.aureola.st.blade)}ok(thrown,'Rzut pierścieniem: pierścień w locie',thrown);
 await run(4);e=await p.evaluate(()=>({b:!!F.aureola.st.blade,k:!!F.aureola.st.key,aim:G.S.aim}));ok(!e.b&&!e.k&&!e.aim,'po rzucie nic nie zostaje wciśnięte',e);
 await setup();await p.evaluate(()=>{window.rk=Q.rock(20,24,360);Q.aim(()=>rk.p,.7)});v=await pick('chwyt');await run(.6);e=await p.evaluate(()=>({busy:!!F.grav.busy,slot:F.grav.slots[0]?.b?.o===rk||F.grav.live().slots}));ok(v.off==='false'&&e.busy&&e.slot,'Chwyt: skała w ręku bez trzymania V',e);
 await p.keyboard.press('KeyV');await run(1);e=await p.evaluate(()=>({l:__CTL.latched('KeyV'),s:F.grav.live().slots}));ok(!e.l&&!e.s,'V puszcza skałę wziętą z koła',e);
 // broń zmienia dwa pola, reszta stoi
 await setup();await p.evaluate(()=>{F.kills=9;F.W.wpn=2;F.W.tier=0});v=await pick('moc');await run(.2);e=await p.evaluate(()=>F.W.tier);ok(e===1&&v.key==='B','Cosmic Bolt: moc promienia przełączona',[v,e]);
 await p.evaluate(()=>{F.W.wpn=3;F.unl=['ZIELONA','LODOWA'];window.k0=[F.kind,F.pt]});v=await pick('rekwizyt');await run(.2);const a1=await p.evaluate(()=>[F.kind-k0[0],F.pt===k0[1]]);v=await pick('planeta');await run(.2);const a2=await p.evaluate(()=>[F.kind-k0[0],F.pt===k0[1]]);
 ok(a1[0]===1&&a1[1]&&a2[0]===1&&!a2[1],'Stwórca: rekwizyt i rodzaj planety przełączane osobno',[a1,a2]);
 // sztuka miecza z inną bronią: koło samo wraca do Błysku
 await setup();await p.evaluate(()=>{F.W.wpn=2});const s1=await p.evaluate(()=>F.style.st.count.step);await pick('krok');await run(.5);e=await p.evaluate(()=>[F.W.wpn,F.style.st.count.step]);ok(e[0]===0&&e[1]===s1+1,'zdolność miecza z Boltem w ręku: broń zmienia się na Błysk',e);
 // ————— na planecie —————
 const g=await ground();ok(g.n==='NEMEA','scena: osada na Nemei',g);await p.evaluate(()=>{F.style.reset();F.W.wpn=0;F.W.cd=0});
 await p.keyboard.down('KeyW');await run(.3);await open();const w0=await p.evaluate(()=>({p:G.H.pos.clone(),t:G.S.t}));await run(1);const w1=await p.evaluate(a=>({d:G.H.pos.distanceTo(a.p),t:+(G.S.t-a.t).toFixed(3)}),w0);await p.keyboard.up('KeyW');
 ok(w1.d>3,'WSAD działa przy otwartym kole',+w1.d.toFixed(1));ok(Math.abs(w1.t-1)<.05,'koło nie zmienia tempa symulacji',w1.t);
 v=await aim('wznies');const c0=await p.evaluate(()=>({h:F.W.hits||0,sw:F.W.swing,cd:F.W.cd}));await p.mouse.down();await p.mouse.up();await run(.12);const act=await p.evaluate(()=>({v:Object.keys(G.acts).find(n=>/Rising/.test(n)&&G.acts[n].isRunning()&&G.acts[n].getEffectiveWeight()>.05),sw:F.W.swing,o:F.wheel.isOpen,ch:!!F.W.ch}));await run(1);await p.keyboard.up('Digit5');const c1=await p.evaluate(()=>F.W.hits||0);
 ok(!act.o&&!!act.v&&act.sw>0&&c1===c0.h+1&&!act.ch,'Wzniesienie: lewy przycisk zatwierdza, leci jeden cios, bez zwykłego ataku',[act,c1-c0.h]);
 const d0=await p.evaluate(()=>F.style.st.count.descent);v=await pick('zejscie');await run(.4);const mid=await p.evaluate(()=>F.style.active);await run(4);e=await p.evaluate(()=>F.style.st.count.descent);ok(mid&&e===d0+1,'Zejście Heliosa: wyskok i uderzenie w ziemię',[mid,e-d0]);
 // ————— Lewiatan —————
 const L=await p.evaluate(()=>{B.takeoff();const {H,S}=G,e=F.leviathan.qaFight(1),b=F.boss;if(!e)return 'brak spotkania';S.hover=true;for(let i=0;i<900&&!(e.open&&e.fx.mark.visible&&/^(tele|tail|volley|nova|well)$/.test(b.state)&&!e.dodged);i++){H.inv=1e9;B.step(1)}return {st:b.state,d:e.dodged,ids:F.wheel.layout()[2].id}});
 v=await pick('unik');await run(.15);e=await p.evaluate(()=>F.boss.encounter.dodged);ok(L.ids==='unik'&&v.key==='Y'&&e===true,'Unik przed Lewiatanem: zaliczony w zapowiedzianym ataku',[L,v,e]);
 // ————— tryb przełączania i rozmowa —————
 await setup();await p.evaluate(()=>__CTL.toggle('Digit5',true));await p.keyboard.press('Digit5');const t1=await p.evaluate(()=>F.wheel.isOpen);await p.keyboard.press('ArrowRight');await p.keyboard.press('Digit5');await run(.2);e=await p.evaluate(()=>({o:F.wheel.isOpen,sp:F.spWant}));await p.evaluate(()=>__CTL.toggle('Digit5',false));
 ok(t1&&!e.o&&e.sp,'tryb przełączania: 5 otwiera, strzałka wybiera, 5 zatwierdza',[t1,e]);
 const D=await p.evaluate(()=>{F.nearB=F.beings[0];B.key('KeyT');return !!F.talk});await p.keyboard.down('Digit5');await p.waitForTimeout(260);const dt=await p.evaluate(()=>F.wheel.isOpen);await p.keyboard.up('Digit5');ok(D&&!dt,'w rozmowie 5 zostaje odpowiedzią, koło się nie otwiera',[D,dt]);
 await end(s)})().catch(e=>{console.error(e);process.exit(1)});
