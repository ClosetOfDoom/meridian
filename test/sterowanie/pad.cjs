'use strict';
/* PAD z PODSTAWIONYM navigator.getGamepads (układ „standard”): prawdziwego pada maszyna testowa nie ma, więc wygoda drążków, martwa strefa
   zużytego pada i układ konkretnych modeli wymagają sprawdzenia przez człowieka. Test sprawdza całą drogę od stanu pada do skutku w grze:
   ruch, kamera, atak, celowanie, unik, parada i tarcza, skok, zawis, bieg, chwyt, koło, menu, mapa, rozmowa, odłączenie i powrót.
   Wskaźnik myszy NIE jest przechwycony (na padzie nikt nie klika w grę). node test/sterowanie/pad.cjs http://127.0.0.1:4173/ */
const {start,report}=require('../godlike/grawitacja/lib.cjs');
const B={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,VIEW:8,MENU:9,L3:10,R3:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
(async()=>{const s=await start(process.argv[2],{w:1280,h:720}),{ok,end}=report('pad'),p=s.p;
 const run=sec=>p.evaluate(async n=>{for(let i=0;i<n;i++){await new Promise(requestAnimationFrame);window.B.step(1)}},Math.max(2,Math.ceil(sec*30)));
 const btn=(b,on)=>p.evaluate(([b,on])=>{PAD.buttons[b]={pressed:on,touched:on,value:on?1:0}},[b,on]);
 const push=async(b,t=.1)=>{await btn(b,true);await run(t);await btn(b,false);await run(.12)};
 const stick=(i,x,y)=>p.evaluate(([i,x,y])=>{PAD.axes[i*2]=x;PAD.axes[i*2+1]=y},[i,x,y]);
 const get=f=>p.evaluate(f),setup=(pts=0)=>p.evaluate(k=>{F.aureola.reset();F.style.reset();F.spWant=false;Q.setup(30,k);G.H.inv=1e9},pts);
 await p.evaluate(()=>{Object.defineProperty(document,'pointerLockElement',{get:()=>null,configurable:true});window.calls=0;window.pads=[null,null,null,null];
  window.PAD={id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))};
  navigator.getGamepads=()=>{calls++;return pads};window.plug=on=>{pads[0]=on?PAD:null;PAD.connected=on;dispatchEvent(new Event(on?'gamepadconnected':'gamepaddisconnected'))}});
 const mod=()=>get(()=>performance.getEntriesByType('resource').some(r=>/motion\/gamepad\.js/.test(r.name)));
 await setup();await run(1);const z=[await get(()=>calls),await mod()];ok(z[0]===0&&!z[1],'bez pada: zero odpytywania, moduł nie wczytany',z);
 // ————— podłączenie w trakcie gry —————
 await get(()=>plug(true));await p.waitForFunction(()=>window.__PADAPI?.on);await run(.2);ok(await get(()=>__CTL.mode)==='kb','sam podłączony pad niczego nie przełącza');
 await stick(0,.1,.08);await stick(1,-.1,.1);const q0=await get(()=>{window.q0=G.H.q.clone();return 1});await run(.5);ok(await get(()=>__CTL.mode==='kb'&&!G.keys.KeyW&&G.H.q.angleTo(q0)<1e-4),'martwa strefa: luz drążków nie rusza ani bohatera, ani kamery');
 // ————— ruch i kamera —————
 await get(()=>{G.S.hover=false});await stick(1,0,0);await stick(0,0,-1);await run(.8);let e=await get(()=>({m:__CTL.mode,k:!!G.keys.KeyW,s:!!G.keys.KeyS,v:Math.round(G.H.spd),l:__CTL.label('KeyF'),h:F.hint.help().replace(/<[^>]+>/g,'').slice(0,32)}));
 ok(e.m==='pad'&&e.k&&!e.s&&e.v>10,'lewy drążek do przodu: lot',e);ok(e.l==='RB'&&/^LEWY DRĄŻEK ruch · PRAWY DRĄŻEK/.test(e.h),'podpowiedzi pokazują przyciski pada',[e.l,e.h]);
 await stick(0,.7,-.7);await run(.2);e=await get(()=>['W','A','S','D'].map(k=>!!G.keys['Key'+k]).join());ok(e==='true,false,false,true','skos: dwa kierunki naraz',e);
 await push(B.L3);const sp1=await get(()=>!!G.keys.ShiftLeft);await stick(0,0,0);await run(.2);const sp2=await get(()=>[!!G.keys.ShiftLeft,!!G.keys.KeyW]);ok(sp1&&!sp2[0]&&!sp2[1],'L3: dopalacz bez trzymania, kończy się z puszczeniem drążka',[sp1,sp2]);
 await setup();const turn=async x=>{await get(()=>{window.f0=G.fwd.clone();window.r0=new G.THREE.Vector3(1,0,0).applyQuaternion(G.camera.quaternion)});const t0=Date.now();await stick(1,x,0);await run(.5);await stick(1,0,0);await run(.1);return get(()=>[+G.fwd.angleTo(f0).toFixed(3),Math.sign(G.fwd.dot(r0))])};
 const tr=await turn(.7),tl=await turn(-.7);ok(tr[0]>.05&&tr[1]===1&&tl[1]===-1,'prawy drążek obraca kamerę w stronę wychylenia (bez przechwyconej myszy)',[tr,tl]);
 const sh=await p.evaluate(async()=>{const {shape}=await import('/motion/gamepad.js');return [shape(.15,0,.16)[0],shape(.5,0,.16)[0],shape(1,0,.16)[0],Math.hypot(...shape(.7,.7,.16).slice(0,2))].map(x=>+x.toFixed(3))});ok(sh[0]===0&&sh[1]>.1&&sh[1]<.35&&sh[2]===1&&sh[3]<=1.01,'krzywa: 0 w martwej strefie, precyzja w połowie, pełnia na końcu',sh);
 // ————— walka —————
 await setup();const h0=await get(()=>F.W.cnt||0);await btn(B.RT,true);await run(.1);await btn(B.RT,false);await run(.1);e=await get(()=>[F.W.cnt||0,F.W.swing]);ok(e[0]>h0||e[1]>0,'RT: cios mieczem',e);
 await run(1);await btn(B.LT,true);await run(.3);const a1=await get(()=>G.S.aim);await btn(B.LT,false);await run(.2);ok(a1&&!await get(()=>G.S.aim),'LT: celowanie, dopóki trzymane');
 await setup();let c=await get(()=>F.style.st.count.step);await push(B.B);ok(await get(()=>F.style.st.count.step)===c+1,'B: krok słoneczny');
 await setup();await btn(B.RB,true);await run(.1);const pc=await get(()=>F.style.st.parryCd>0);await run(.9);const sd=await get(()=>F.aureola.st.active);await btn(B.RB,false);await run(.7);const su=await get(()=>F.aureola.st.active);ok(pc&&sd&&!su,'RB: parada, przytrzymany: tarcza, puszczony: opuszcza',[pc,sd,su]);
 await push(B.RIGHT);const w1=await get(()=>F.W.wpn);await push(B.LEFT);const w2=await get(()=>F.W.wpn);ok(w1===1&&w2===0,'krzyżak w bok: następna i poprzednia broń',[w1,w2]);
 await push(B.UP);e=await get(()=>F.spWant);await push(B.UP);ok(e&&!await get(()=>F.spWant),'krzyżak w górę: Duch Słońca');
 // chwyt: naciśnięcie bierze, drugie puszcza
 await setup();await get(()=>{window.rk=Q.rock(20,24,360);for(let i=0;i<20;i++){const v=rk.p.clone().applyMatrix4(G.camera.matrixWorldInverse);G.S.dx+=Math.max(-40,Math.min(40,Math.atan2(v.x,-v.z)*150));G.S.dy-=Math.max(-40,Math.min(40,Math.atan2(v.y,Math.hypot(v.x,v.z))*150));B.step(1)}});
 await push(B.Y,.15);await run(.6);const g1=await get(()=>F.grav.live().slots);await push(B.Y);await run(.8);const g2=await get(()=>F.grav.live().slots);ok(g1===1&&g2===0,'Y: skała w ręku bez trzymania, drugie Y puszcza',[g1,g2]);
 // ————— koło —————
 await setup();await btn(B.LB,true);await p.waitForFunction(()=>F.wheel.isOpen);await run(.1);const o1=await get(()=>{window.q0=G.H.q.clone();return [F.wheel.isOpen,document.querySelector('#wheel [data-id=krok] kbd').textContent,document.querySelector('#wheel [data-id=mrug] kbd').textContent]});await stick(1,1,0);await run(.3);
 const o2=await get(()=>[F.wheel.st.items[F.wheel.st.sel]?.id,+G.H.q.angleTo(q0).toFixed(4)]);await stick(1,0,0);await run(.1);const o3=await get(()=>F.wheel.st.items[F.wheel.st.sel]?.id);c=await get(()=>F.style.st.count.step);await btn(B.LB,false);await run(.4);e=await get(()=>[F.wheel.isOpen,F.style.st.count.step]);
 ok(o1[0]&&o1[1]==='B'&&o1[2]==='','LB otwiera koło z przyciskami pada; pozycje tylko w kole bez napisu klawisza',o1);ok(o2[0]==='krok'&&o2[1]<.002&&o3==='krok'&&!e[0]&&e[1]===c+1,'prawy drążek wybiera, kamera stoi, puszczenie LB uruchamia',[o2,o3,e]);
 await btn(B.LB,true);await p.waitForFunction(()=>F.wheel.isOpen);await run(.1);await stick(1,0,-1);await run(.2);await push(B.B);await stick(1,0,0);await btn(B.LB,false);await run(.3);e=await get(()=>[F.wheel.isOpen,F.spWant,F.style.st.count.step]);ok(!e[0]&&!e[1]&&e[2]===c+1,'B zamyka koło bez użycia i bez uniku',e);
 // ————— na planecie —————
 const land=await get(()=>window.B.travel('NEMEA',0));await get(()=>{F.style.reset()});await run(.3);const j0=await get(()=>F.ja||0);await push(B.A,.08);let jm=0;for(let i=0;i<8;i++){await run(.07);jm=Math.max(jm,await get(()=>F.ja||0))}ok(land.n==='NEMEA'&&jm>j0+1,'A: skok na planecie',[land.n,+jm.toFixed(1)]);await run(2);
 await stick(0,0,-.38);await run(.4);const sl=await get(()=>[!!G.keys.KeyW,!!G.keys.ControlLeft]);await stick(0,0,-1);await run(.4);const fs=await get(()=>[!!G.keys.KeyW,!!G.keys.ControlLeft]);await stick(0,0,0);await run(.2);ok(sl[0]&&sl[1]&&fs[0]&&!fs[1],'lekko wychylony drążek: wolny chód, pełny: zwykły',[sl,fs]);
 // ————— menu, mapa, rozmowa —————
 await push(B.MENU);const m1=await get(()=>[!!window.__PAUSE,document.activeElement?.id]);await push(B.UP);const m2=await get(()=>document.activeElement?.dataset?.sterowanie);await push(B.A);const m3=await get(()=>__CTL.isOpen);await push(B.B);const m4=await get(()=>[__CTL.isOpen,!!window.__PAUSE]);
 ok(m1[0]&&m1[1]==='sr'&&m2==='otworz'&&m3&&!m4[0]&&m4[1],'Menu: pauza, krzyżak i A otwierają ekran sterowania, B wraca',[m1,m2,m3,m4]);
 await push(B.DOWN);await push(B.A);await run(.3);e=await get(()=>[!!window.__PAUSE,G.S.running,F.ja||0]);ok(!e[0]&&e[1]&&e[2]<1,'A na WZNÓW wraca do gry i nie wywołuje skoku',e);
 await push(B.VIEW);const a0=await get(()=>!!window.__atlasOpen);await push(B.DOWN);const tr0=await get(()=>document.activeElement?.dataset?.trip);await push(B.B);await run(.2);e=await get(()=>[!!window.__atlasOpen,!!window.__PAUSE,F.style.st.count.step]);ok(a0&&tr0!==undefined&&!e[0]&&!e[1]&&e[2]===c+1,'View otwiera mapę, krzyżak chodzi po celach podróży, B zamyka bez uniku',[a0,tr0,e]);
 await push(B.X,.1);await run(.5);const x0=await get(()=>[!!F.windup,!!F.landed]);await btn(B.X,true);let x1=false;for(let i=0;i<30&&!x1;i++){await run(.1);x1=await get(()=>F.windup>0||F.jcOn||F.ja>5)}await btn(B.X,false);await run(3);x1=x1&&await get(()=>!F.landed||F.jcOn||F.ja>5);ok(!x0[0]&&x0[1]&&x1,'X na planecie: krótkie nic, przytrzymane startuje',[x0,x1]);await get(()=>window.B.travel('NEMEA',0));await run(.3);
 await get(()=>{G.H.pos.copy(F.life.zone.people[0].world);window.B.step(6)});await push(B.X);const d1=await get(()=>[!!F.talk,document.querySelectorAll('#dlg .op div').length]);await push(B.A);await run(.2);await push(B.B);await run(.2);const d2=await get(()=>!!F.talk);ok(d1[0]&&!d2,'X zaczyna rozmowę, B ją kończy',[d1,d2]);
 // ————— odłączenie —————
 await stick(0,0,-1);await btn(B.RB,true);await run(.3);const u0=await get(()=>[!!G.keys.KeyW,!!window.__PAUSE]);await get(()=>plug(false));const u1=await get(()=>[!!G.keys.KeyW,!!G.keys.KeyF,!!window.__PAUSE,__CTL.mode,window.__PADAPI.on]);const n0=await get(()=>calls);await run(.5);const n1=await get(()=>calls);
 ok(u0[0]&&!u0[1]&&!u1[0]&&!u1[1]&&u1[2]&&u1[3]==='kb'&&!u1[4]&&n1===n0,'odłączenie: klawisze puszczone, pauza, pętla stoi',[u0,u1,n1-n0]);
 await stick(0,0,0);await btn(B.RB,false);await get(()=>plug(true));await run(.2);await push(B.MENU);const r1=await get(()=>!!window.__PAUSE);await stick(0,0,-1);await run(.3);const r2=await get(()=>[__CTL.mode,!!G.keys.KeyW]);ok(!r1&&r2[0]==='pad'&&r2[1],'ponowne podłączenie działa bez odświeżania',[r1,r2]);
 await stick(0,0,0);await run(.3);await p.keyboard.down('KeyD');await run(.2);const kd=await get(()=>[__CTL.mode,!!G.keys.KeyD,__CTL.label('KeyF')]);await p.keyboard.up('KeyD');ok(kd[0]==='kb'&&kd[1]&&kd[2]==='F','naciśnięcie klawisza oddaje sterowanie klawiaturze i zmienia napisy',kd);
 // ————— nazwy przycisków —————
 const nm=[];for(const id of ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)','Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)']){await p.evaluate(id=>{PAD.id=id;__CTL.setMode('kb')},id);await push(B.DOWN);nm.push(await get(()=>__CTL.label('Space')+__CTL.label('Mouse0')))}ok(nm[0]==='✕R2'&&nm[1]==='BZR','nazwy przycisków PlayStation i Nintendo',nm);
 await end(s)})().catch(e=>{console.error(e);process.exit(1)});
