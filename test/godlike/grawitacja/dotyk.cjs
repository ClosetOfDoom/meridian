'use strict';
/* DOTYK: przycisk CHWYT (touch.js) prawdziwymi zdarzeniami wskaźnika. Przytrzymanie = V, stuknięcie zatrzaskuje chwyt, ATAK rzuca (bez podnoszenia tarczy),
   CELUJ łapie drugą skałę; przyciski nie nachodzą na siebie na małych ekranach.
   node test/godlike/grawitacja/dotyk.cjs http://127.0.0.1:4173/ */
const {start,report}=require('./lib.cjs');
(async()=>{const s=await start(process.argv[2],{w:844,h:390}),{ok,end}=report('dotyk'),{p}=s;
 const wait=ms=>p.evaluate(ms=>new Promise(r=>setTimeout(r,ms)),ms);
 await p.evaluate(async()=>{window.__TOUCH=true;await import('/touch.js');document.body.classList.add('playing');Q.b=t=>[...document.querySelectorAll('#tc .b')].find(x=>x.textContent===t);
  let id=9;Q.tch=(t,d)=>{const b=Q.b(t);b._p??=++id;b.dispatchEvent(new PointerEvent(d?'pointerdown':'pointerup',{pointerId:b._p,pointerType:'touch',bubbles:true,cancelable:true}))};
  Q.setup(60,12);Q.k=[Q.rock(18,24,330,30),Q.rock(18,24,340,-60)];Q.aim(()=>Q.k[0].p,.6)});
 for(const [w,h] of [[844,390],[667,375],[640,360],[1024,768]]){await p.setViewportSize({width:w,height:h});await wait(60);const hit=await p.evaluate(()=>{for(const t of ['RZUT','KOPUŁA'])Q.b(t)?.classList.remove('hide');const r=[...document.querySelectorAll('#tc .b')].filter(x=>getComputedStyle(x).display!=='none').map(x=>[x.textContent,x.getBoundingClientRect()]),o=[],me=r.find(x=>x[0]==='CHWYT');for(const [n,q] of r)if(n!=='CHWYT'){const d=Math.hypot(q.x+q.width/2-me[1].x-me[1].width/2,q.y+q.height/2-me[1].y-me[1].height/2);if(d<(q.width+me[1].width)/2)o.push([n,d])}return {o,in:me[1].left>=0&&me[1].bottom<=innerHeight}});ok(!hit.o.length&&hit.in,'CHWYT nie nachodzi na inne przyciski '+w+'×'+h,hit.o)}
 await p.setViewportSize({width:844,height:390});
 const a=await p.evaluate(()=>{Q.tch('CHWYT',true);B.step(3);const on=Q.g.live().slots;Q.tch('CHWYT',false);B.step(60);return [on,Q.g.live().slots,Q.b('CHWYT').classList.contains('on')]});ok(a[0]===1&&a[1]===1&&a[2],'stuknięcie zatrzaskuje chwyt',a);
 const b=await p.evaluate(()=>{Q.aim(()=>Q.k[1].p,.8);Q.tch('CELUJ',true);B.step(2);Q.tch('CELUJ',false);B.step(70);return Q.g.live().slots});ok(b===2,'CELUJ łapie drugą skałę',b);
 const c=await p.evaluate(()=>{const n=Q.g.st.count.throw;Q.tch('ATAK',true);B.step(3);Q.tch('ATAK',false);B.step(20);return [Q.g.st.count.throw-n,Q.g.live().slots,F.aureola.st.up]});ok(c[0]===1&&c[1]===1&&!c[2],'ATAK rzuca, tarcza zostaje złożona',c);
 const d=await p.evaluate(()=>{Q.tch('CHWYT',true);Q.tch('CHWYT',false);B.step(10);return [Q.g.live().slots,Q.g.st.key]});ok(d[0]===0&&!d[1],'kolejne stuknięcie odkłada',d);
 await p.evaluate(()=>{Q.setup(60,12);const k=Q.rock(18,24,330);Q.aim(()=>k.p,.6);Q.tch('CHWYT',true);B.step(3);Q.tch('CHWYT',false);B.step(50);Q.tch('ATAK',true);B.step(3);Q.tch('ATAK',false);B.step(30)});await wait(400);
 const e=await p.evaluate(()=>{B.step(600);return [Q.g.st.key,Q.b('CHWYT').classList.contains('on'),Q.idle()]});ok(!e[0]&&!e[1]&&e[2],'po rzucie zatrzask sam puszcza',e);await end(s)})().catch(e=>{console.error(e);process.exit(1)});
