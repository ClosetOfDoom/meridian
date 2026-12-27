'use strict';
/* USTAWIENIA KLAWISZY prawdziwą klawiaturą i myszą Playwright: ekran w pauzie, zmiana przypisania ze skutkiem w grze, konflikt (zostaw albo
   zamień), klawisze zajęte przez przeglądarkę, przywracanie, zapis i zepsuty zapis, AZERTY (napisy z układu, pozycje bez zmian), przełączanie
   zamiast trzymania, utrata okna, Ctrl przy przechwyconej myszy, rozmowa, podpowiedzi przy okazji. Układ klawiatury AZERTY jest podstawiony
   (navigator.keyboard.getLayoutMap), bo maszyna testowa go nie ma. node test/sterowanie/klawisze.cjs http://127.0.0.1:4173/ */
const {open}=require('../chronicle/gracz.cjs');
let bad=0,n=0;const ok=(c,m,x)=>{n++;if(!c)bad++;console.log((c?'PASS ':'FAIL ')+m+(x===undefined?'':'  '+JSON.stringify(x)))};
(async()=>{const s=await open(process.argv[2],{w:1280,h:720}),p=s.p,step=k=>p.evaluate(k=>B.step(k),k),K=c=>p.keyboard.press(c);
 const ready=()=>p.evaluate(()=>{F.style.reset();F.aureola.reset();F.W.wpn=0;F.W.cd=0;G.S.hover=true;F.landed=null;const b=F.planets[0];G.H.pos.copy(b.ctr).add(new G.THREE.Vector3(b.R*.4,b.R*2.4,b.R*1.4));G.H.gv.set(0,0,0);G.H.spd=0;B.step(5)});
 const cnt=()=>p.evaluate(()=>F.style.st.count.step),box=()=>p.evaluate(()=>{const b=document.getElementById('ctlBox');return !!b&&!b.hidden}),msg=()=>p.textContent('#ctlBox .m'),btn=a=>p.textContent('[data-akcja='+a+']');
 const panel=async()=>{await K('KeyO');await p.click('[data-sterowanie=otworz]')},done=async()=>{await p.click('[data-sterowanie=gotowe]');await K('KeyP');await step(2)};
 const set=async(a,k)=>{await p.click('[data-akcja='+a+']');await K(k)};
 await ready();
 // ————— domyślnie nic nie jest tłumaczone —————
 const raw=await p.evaluate(()=>{window.ev=[];addEventListener('keydown',e=>ev.push([e.code,e.isTrusted]));return !!performance.getEntriesByType('resource').find(r=>/gamepad\.js/.test(r.name))});
 let c0=await cnt();await K('KeyX');await step(3);const e0=await p.evaluate(()=>ev.splice(0));ok(await cnt()===c0+1&&e0.length===1&&e0[0][1],'domyślne klawisze: zdarzenie przechodzi nietknięte',e0);ok(!raw,'bez pada jego moduł nie jest wczytany');
 // ————— przypisanie —————
 await panel();ok(await box(),'ekran sterowania otwiera się z panelu ustawień');
 const rows=await p.evaluate(()=>({n:document.querySelectorAll('#ctlBox [data-akcja]').length,l:document.querySelector('#ctlBox [data-akcja=KeyX]').getAttribute('aria-label'),r:document.getElementById('ctlBox').getAttribute('role')}));ok(rows.n>=38&&rows.l==='Krok słoneczny: X, zmień'&&rows.r==='dialog','wszystkie akcje z opisem',rows);
 await set('KeyX','KeyL');ok(await btn('KeyX')==='L'&&/dawny skrót/.test(await msg()),'X na L, ekran mówi o zajętym dawnym skrócie',await msg());
 await done();await ready();c0=await cnt();await K('KeyX');await step(3);const c1=await cnt();await K('KeyL');await step(3);ok(c1===c0&&await cnt()===c0+1,'L robi krok, X już nie',[c1-c0,await cnt()-c0]);
 ok(await p.evaluate(()=>!F.life.trip&&F.hint.key('KeyX')==='L'),'podpowiedzi pokazują nowy klawisz');
 // ————— konflikt —————
 await panel();await set('KeyG','KeyF');const m1=await msg();ok(/ma już: Parada/.test(m1)&&await btn('KeyG')==='G','konflikt jest wykryty, nic nie zmienia się samo',m1);
 await p.click('#ctlBox .m button:has-text("Zostaw")');ok(await btn('KeyF')==='F'&&await btn('KeyG')==='G','Zostaw: bez zmian');
 await set('KeyG','KeyF');await p.click('#ctlBox .m button:has-text("Zamień")');ok(await btn('KeyF')==='G'&&await btn('KeyG')==='F','Zamień: obie akcje mają klawisz',[await btn('KeyF'),await btn('KeyG')]);
 await set('KeyB','F5');ok(/przeglądarka/.test(await msg())&&await btn('KeyB')==='B','F5 odrzucone, strona stoi',await msg());
 await p.click('[data-akcja=KeyB]');await K('Escape');ok(await btn('KeyB')==='B'&&await box(),'Esc przerywa przypisywanie, nie zamyka ekranu');
 await p.click('[data-akcja=Mouse0]');await p.mouse.click(640,360,{button:'right'});await p.click('#ctlBox .m button:has-text("Zamień")');ok(await btn('Mouse0')==='PPM'&&await btn('Mouse2')==='LPM','przyciski myszy da się zamienić');
 await done();await ready();await K('KeyG');await step(1);const pr=await p.evaluate(()=>F.style.st.parryCd>0);ok(pr,'po zamianie G paruje');
 await p.evaluate(()=>{F.style.reset();F.W.cd=0;B.step(30)});await p.mouse.move(640,360);await p.mouse.down({button:'right'});await step(2);const rt=await p.evaluate(()=>({l:G.S.lmb,a:G.S.aim}));await p.mouse.up({button:'right'});await step(2);const r2=await p.evaluate(()=>G.S.lmb);ok(rt.l&&!rt.a&&!r2,'prawy przycisk atakuje, nie celuje',[rt,r2]);
 // ————— zapis —————
 const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('mer_klawisze_v1')));ok(sv.v===1&&sv.bind.KeyX==='KeyL'&&sv.bind.KeyG==='KeyF'&&sv.bind.Mouse0==='Mouse2','zapis w localStorage, osobno od zapisu gry',sv.bind);
 const load=async()=>{await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__CTL&&window.__M?.mixer&&window.G)};
 await load();ok(await p.evaluate(()=>__CTL.phys('KeyX')==='KeyL'&&__CTL.logical('KeyF')==='KeyG'),'przypisania wracają po odświeżeniu');
 await p.evaluate(()=>localStorage.setItem('mer_klawisze_v1','{"v":1,"bind":{"KeyX":"KeyF"},"tog":{"KeyF":"tak"},"pad":{"sens":"x","dead":9}}'));await load();const br=await p.evaluate(()=>[__CTL.phys('KeyX'),__CTL.toggled('KeyF'),__CTL.opts.pad]);ok(br[0]==='KeyX'&&!br[1]&&br[2].sens===1&&br[2].dead<=.4,'zapis z konfliktem i śmieciami: domyślne wartości',br);
 // ————— AZERTY —————
 await p.addInitScript(()=>{Object.defineProperty(navigator,'keyboard',{configurable:true,value:{getLayoutMap:()=>Promise.resolve(new Map([['KeyW','z'],['KeyA','q'],['KeyQ','a'],['KeyZ','w'],['KeyS','s'],['KeyD','d'],['Digit5','(']])),lock:()=>Promise.resolve(),unlock(){}}})});
 await p.evaluate(()=>localStorage.removeItem('mer_klawisze_v1'));await load();
 await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.wheel);
 await p.evaluate(()=>{window.B={step:n=>{for(let i=0;i<n;i++){G.H.inv=1e9;__M.update(1/30)}}};B.step(10)});
 const az=await p.evaluate(()=>({w:__CTL.label('KeyW'),q:__CTL.label('KeyQ'),five:__CTL.label('Digit5'),h:F.hint.help().replace(/<[^>]+>/g,'')}));ok(az.w==='Z'&&az.q==='A'&&az.five==='5'&&/^ZQSD ruch/.test(az.h),'AZERTY: napisy z układu gracza',[az.w,az.q,az.five,az.h.slice(0,12)]);
 await ready();const v0=await p.evaluate(()=>{G.S.hover=false;return G.H.spd});await p.keyboard.down('KeyW');await step(20);const w=await p.evaluate(()=>({k:!!G.keys.KeyW,v:G.H.spd}));ok(w.k&&w.v>v0,'AZERTY: ta sama pozycja klawisza dalej daje ruch',w);
 // ————— utrata okna —————
 await p.keyboard.down('ShiftLeft');await p.evaluate(()=>dispatchEvent(new Event('blur')));const bl=await p.evaluate(()=>[!!G.keys.KeyW,!!G.keys.ShiftLeft]);ok(!bl[0]&&!bl[1],'utrata okna puszcza trzymane klawisze',bl);await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');
 // ————— przełączanie —————
 await panel();for(const t of ['ShiftLeft','KeyF','Mouse2'])await p.click('[data-tryb='+t+']');ok(await p.getAttribute('[data-tryb=KeyF]','aria-pressed')==='true'&&await p.textContent('[data-tryb=KeyF]')==='przełącz','przełączanie włączane na ekranie');await done();await ready();
 await K('ShiftLeft');const h1=await p.evaluate(()=>!!G.keys.ShiftLeft);await K('ShiftLeft');const h2=await p.evaluate(()=>!!G.keys.ShiftLeft);ok(h1&&!h2,'Shift: jedno naciśnięcie włącza, drugie wyłącza',[h1,h2]);
 await p.mouse.click(640,360,{button:'right'});await step(2);const a1=await p.evaluate(()=>G.S.aim);await p.mouse.click(640,360,{button:'right'});await step(2);const a2=await p.evaluate(()=>G.S.aim);ok(a1&&!a2,'celowanie bez trzymania',[a1,a2]);
 await K('KeyF');await step(1);const f0=await p.evaluate(()=>[F.style.st.parryCd>0,__CTL.latched('KeyF')]);await step(40);await p.keyboard.down('KeyF');await p.waitForTimeout(300);await p.keyboard.up('KeyF');await step(30);const f1=await p.evaluate(()=>[__CTL.latched('KeyF'),F.aureola.st.active,F.hint.text(0).includes('opuść tarczę')]);await K('KeyF');await step(20);const f2=await p.evaluate(()=>[__CTL.latched('KeyF'),F.aureola.st.active]);
 ok(f0[0]&&!f0[1],'krótkie F dalej tylko paruje',f0);ok(f1.every(Boolean)&&!f2[0]&&!f2[1],'dłuższe F zostawia tarczę do następnego F, HUD mówi jak ją opuścić',[f1,f2]);
 // ————— Ctrl przy przechwyconej myszy —————
 await p.evaluate(()=>{window.ev=[];addEventListener('keydown',e=>ev.push([e.code,e.defaultPrevented]))});await p.keyboard.down('ControlLeft');await K('KeyS');await K('KeyD');const leave=await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented});await p.keyboard.up('ControlLeft');const l2=await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented}),ce=await p.evaluate(()=>ev.filter(e=>/Key/.test(e[0])));
 ok(ce.length===2&&ce.every(e=>e[1]),'Ctrl+S i Ctrl+D nie otwierają okien przeglądarki',ce);ok(leave&&!l2,'zamknięcie karty z trzymanym Ctrl (Ctrl+W) wymaga potwierdzenia, bez Ctrl nie',[leave,l2]);
 // ————— rozmowa przy zmienionych cyfrach —————
 await panel();await set('KeyQ','Digit1');await p.click('#ctlBox .m button:has-text("Zamień")');await done();
 const dl=await p.evaluate(()=>{F.nearB=F.beings[0];document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',bubbles:true}));return !!F.talk});await K('Space');const t0=await p.textContent('#dlg .tx');await K('Digit1');await step(2);const t1=await p.evaluate(()=>[document.querySelector('#dlg .tx').textContent,!!F.talk,F.spWant]);ok(dl&&(t1[0]!==t0||!t1[1])&&!t1[2],'w rozmowie 1 wybiera odpowiedź, nawet gdy w grze znaczy co innego',[dl,t1[1],t1[2]]);
 await p.evaluate(()=>{if(F.talk)document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}))});
 // ————— przywracanie i klawiatura w oknie —————
 await panel();await p.click('[data-sterowanie=reset]');const rs=await p.evaluate(()=>[__CTL.opts,document.querySelectorAll('#ctlBox .moved').length]);ok(!Object.keys(rs[0].bind).length&&!Object.keys(rs[0].tog).length&&!rs[1],'Przywróć domyślne',rs[0]);
 await p.focus('[data-sterowanie=reset]');await p.keyboard.press('Shift+Tab');const tr=await p.evaluate(()=>!!document.activeElement.closest('#ctlBox'));await K('Escape');const cl=[await box(),await p.evaluate(()=>document.activeElement?.dataset?.sterowanie),await p.evaluate(()=>!!window.__PAUSE)];ok(tr&&!cl[0]&&cl[1]==='otworz'&&cl[2],'Tab zostaje w oknie, Esc wraca do panelu pauzy',[tr,cl]);await K('KeyP');
 // ————— odkrywanie: podpowiedź przy zamachu wroga, raz na zawsze —————
 const nk=await p.evaluate(async()=>{const {H,S}=G,out={};F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);for(let i=0;i<900&&(F.life.trip||!F.landed);i++)B.step(1);
  F.hint.start=()=>false;const key=c=>{for(const t of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}))},txt=()=>F.hint.text(1/30).replace(/<[^>]+>/g,' ');out.calm=/paruj/.test(txt());
  H.pos.copy(F.life.zone.people[0].world);H.gv.set(0,0,0);for(let i=0;i<6;i++)B.step(1);key('Digit7');F.W.wpn=0;const st=F.style.st;st.count.parry=0;F.aureola.st.count.block=0;
  const foe=()=>F.life.zone.people.find(o=>o.hostile&&!o.person&&o.hp>0&&o.world);
  for(let i=0;i<4000&&st.count.parry===0;i++){const f=foe();if(f&&f.world.distanceTo(H.pos)>14)H.pos.copy(f.world).addScaledVector(H.pos.clone().sub(f.world).normalize(),9);H.inv=0;S.hp=100;__M.update(1/30);const t=F.prompt?.textContent||'';if(f?.warn>0&&/paruj/.test(t))out.shown=t.trim();if(out.shown&&f?.warn>0&&f.warn<.12&&f.world.distanceTo(H.pos)<16)key('KeyF');if(i%200===0)await new Promise(r=>setTimeout(r))}
  out.parry=st.count.parry;for(let i=0;i<30;i++)B.step(1);out.saved=JSON.parse(localStorage.getItem('mer_nauka_v1')||'{}').parada;out.after=0;for(let i=0;i<600;i++){H.inv=0;S.hp=100;__M.update(1/30);if(/paruj/.test(F.prompt?.textContent||''))out.after++}return out});
 ok(!nk.calm&&/paruj/.test(nk.shown||''),'parada: podpowiedź dopiero przy zamachu wroga',nk);ok(nk.parry>0&&nk.saved===-1&&nk.after===0,'po udanej paradzie znika na stałe',[nk.saved,nk.after]);
 ok(!s.errors.length,'0 błędów strony',s.errors.slice(0,3));await s.close();console.log('WYNIK klawisze: '+(n-bad)+'/'+n+' PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
