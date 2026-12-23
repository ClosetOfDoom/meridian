'use strict';
/* Dostępność: suwaki „Wstrząsy kamery" i „Błyski" w pauzie, błysk skalowany ustawieniem, wstrząs kamery 0 = brak drgań,
   ustawienia zapisane i wczytane. node test/focus/dostepnosc.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{let s=await open(process.argv[2]);let p=s.p;const errs=[];
 const A=await p.evaluate(()=>{const labels=[...document.querySelectorAll('#sv > div span')].map(e=>e.textContent);
   F.vol.f=.25;G.flash(.8);const op=+document.getElementById('flash').style.opacity;
   // wstrząs: ta sama klatka logiki z S.shake=1 przy k=0 i k=1; mierzymy odchylenie kamery od pozycji bez wstrząsu (ta sama klatka powtórzona przez zapis stanu kamery)
   const cam=G.camera,{S}=G;const dev=k=>{F.vol.k=k;let m=0;for(let i=0;i<20;i++){S.shake=0;step(1);const a=cam.position.clone();S.shake=1;step(1);const b=cam.position.clone();S.shake=0;step(1);const c=cam.position.clone();m=Math.max(m,b.distanceTo(a.clone().lerp(c,.5)))}return m};
   const d0=dev(0),d1=dev(1);F.vol.k=.3;F.vol.f=.5;F.save();return {labels,op,d0:+d0.toFixed(2),d1:+d1.toFixed(2)}});
 ok('pauza ma suwaki Wstrząsy kamery i Błyski',A.labels.includes('Wstrząsy kamery')&&A.labels.includes('Błyski'),A.labels);
 ok('błysk 0.8 przy ustawieniu 0.25 ma krycie 0.2',Math.abs(A.op-.2)<1e-6,A.op);
 ok('wstrząs kamery 0 nie drga, 1 drga',A.d0<A.d1*.25&&A.d1>.5,{k0:A.d0,k1:A.d1});
 const storage=await s.ctx.storageState();errs.push(...s.errors);await s.close();
 s=await open(process.argv[2],{storage});p=s.p;
 const B=await p.evaluate(()=>{step(3);return {k:F.vol.k,f:F.vol.f}});
 ok('ustawienia zapisane i wczytane',B.k===.3&&B.f===.5,B);errs.push(...s.errors);await s.close();
 ok('0 pageerror',errs.length===0,errs.slice(0,3));
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
