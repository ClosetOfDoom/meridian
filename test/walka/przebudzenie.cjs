'use strict';
/* Klatka przebudzenia Apepa w kampanii (motion/boss-forms.js rozgrzej, game.js apepWake), 1920×1080, prawdziwy rysunek i kamera gry.
   node test/walka/przebudzenie.cjs http://127.0.0.1:4173/
   Gra startuje normalnie, bohater leci od pieczęci do pieczęci i je zrywa, ostatnia budzi bossa; potem patrzy na niego.
   1. przebudzenie nie buduje programów, nie wysyła siatek ani tekstur na kartę (to były dawne 230–320 ms)
   2. żadna klatka od ostatniej pieczęci do spojrzenia na bossa nie przekracza 50 ms (krok gry + rysunek + czekanie na kartę).
      Trzy świeże strony: zacięcie z przyczyny w grze wraca w każdej, obciążenie komputera nie; liczy się najlepsza
   3. próba odwrotna: bez przygotowania ta sama klatka buduje programy i siatki, czyli pomiar widzi to, czego pilnuje
   Kamera musi być kamerą gry: przestawiona skokiem pokazuje po raz pierwszy także bohatera i mierzy jego shadery, nie bossa. */
const path=require('node:path'),{chromium}=require('playwright'),LIMIT=50;
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('test','1');
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist',...(process.platform==='win32'?['--use-angle=d3d11']:[])]}),bledy=[];
 const bieg=async grzac=>{const p=await b.newPage({viewport:{width:1920,height:1080}});p.setDefaultTimeout(120000);p.on('pageerror',e=>bledy.push(e.message));
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;localStorage.clear()});await p.goto(u.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.waitForFunction(()=>__M.apep.forma.ready&&__M.apep.model);await p.evaluate(g=>{if(!g)__M.apep.forma.grzane=1;__M.startCamp()},grzac);await p.waitForFunction(()=>G.S.running);
  const R=await p.evaluate(async grzac=>{const T=G.THREE,r=G.renderer,gl=r.getContext(),px=new Uint8Array(4),S=G.S,H=G.H,B=__M.apep,I=r.info,ext=gl.getExtension('WEBGL_debug_renderer_info');
   const kl=()=>{S.hp=100;H.inv=9;H.spd=0;const a=I.programs.length,g=I.memory.geometries,x=I.memory.textures,t=performance.now();__M.update(1/60);G.composer.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return {ms:performance.now()-t,prog:I.programs.length-a,siatki:I.memory.geometries-g,tekstury:I.memory.textures-x}};
   const seria=async(n,f)=>{const s={ms:0,prog:0,siatki:0,tekstury:0};for(let i=0;i<n;i++){f?.(i);const k=kl();s.ms=Math.max(s.ms,k.ms);for(const q of ['prog','siatki','tekstury'])s[q]+=Math.max(0,k[q]);await new Promise(f=>setTimeout(f,4))}s.ms=+s.ms.toFixed(1);return s};
   for(let i=0;i<900&&(i<120||grzac&&B.forma.grzane!==2);i++){kl();await new Promise(f=>setTimeout(f,8))}
   const o={karta:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',grzane:B.forma.grzane,pieczecie:{prog:0}},doPieczeci=s=>H.pos.copy(s.wpos).multiplyScalar(1+130/s.wpos.length());
   const L=__M.seals.filter(s=>s.alive);for(const s of L.slice(0,-1)){doPieczeci(s);await seria(8);__M.sealBreak(s);const k=await seria(30);o.pieczecie.prog+=k.prog;o.pieczecie.ms=Math.max(o.pieczecie.ms||0,k.ms)}
   doPieczeci(L.at(-1));await seria(12);o.przed=S.phase;__M.sealBreak(L.at(-1));o.budzi=await seria(1);o.po=S.phase;o.widac=B.forma.G.visible;
   const m=new T.Matrix4();o.dalej=await seria(120,()=>{m.lookAt(B.pos[2],H.pos,new T.Vector3(0,1,0));H.q.setFromRotationMatrix(m)});
   const v=B.pos[2].clone().project(G.camera);o.kadr=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;return o},grzac);await p.close();return R};
 try{
  const P=[];for(let i=0;i<3;i++)P.push(await bieg(true));console.log('karta: '+P[0].karta);
  ok(P.every(o=>o.grzane===2&&o.przed==='fly'&&o.po==='boss'&&o.widac&&o.kadr),'ostatnia pieczęć budzi Apepa, ciało jest w scenie i w kadrze');
  ok(P.every(o=>!o.budzi.prog&&!o.budzi.siatki&&!o.budzi.tekstury),'klatka przebudzenia: zero nowych programów, siatek i tekstur',P.map(o=>o.budzi));
  ok(P.every(o=>!o.dalej.prog&&!o.pieczecie.prog),'pieczęcie i spojrzenie na bossa: zero nowych programów',P.map(o=>[o.pieczecie.prog,o.dalej.prog]));
  const best=Math.min(...P.map(o=>Math.max(o.budzi.ms,o.dalej.ms)));ok(best<=LIMIT,'żadna klatka przebudzenia nie przekracza '+LIMIT+' ms',{najlepsza:best,strony:P.map(o=>[o.budzi.ms,o.dalej.ms])});
  const Z=await bieg(false);ok(Z.budzi.prog>0&&Z.budzi.siatki>0,'próba odwrotna: bez przygotowania klatka przebudzenia buduje programy i siatki',Z.budzi);
  ok(!bledy.length,'bez błędów strony',bledy.slice(0,3));
 }finally{await b.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
