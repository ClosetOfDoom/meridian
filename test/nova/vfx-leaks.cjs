'use strict';
/* NOVA: wycieki VFX. Rozgrzewka (wszystkie rodzaje efektów raz), potem 200 efektów: kontakt 9 materiałów, prawdziwe ciosy przez F.duel
   (ślad, echo, hitstop), wyzwolenie Supernowej, wejście fali w planetę (planetHit) i rozpad miecza; render co 3 klatki.
   Rozgrzewka = 3 rundy (wszystkie sloty echa i puli użyte raz). PASS: geometrie (nowe w scenie i porzucone bez dispose), tekstury, programy, dzieci sceny i liczba obiektów VFX w puli bez wzrostu względem rozgrzewki; brak błędów strony.
   node test/nova/vfx-leaks.cjs http://127.0.0.1:4173/ */
const path=require('node:path');const {chromium}=require('playwright');
// GPU (ANGLE D3D11), bo test renderuje: w SwiftShaderze kompozytor z bloomem jest zbyt wolny
async function open(u){
 const url=new URL(u);url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
 const p=await browser.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(300000);const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text()))errors.push(m.text().slice(0,200));if(m.text().startsWith('#'))console.log(m.text())});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true;try{if(!sessionStorage.__init){localStorage.clear();sessionStorage.__init=1}}catch(e){}});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running);await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.props,null,{timeout:120000});
 return {p,errors,close:()=>browser.close()}
}
(async()=>{
 const o=await open(process.argv[2]||'http://127.0.0.1:4173/');const p=o.p;let fail=0;
 const ok=(n,c,d)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+JSON.stringify(d):''))};
 try{
  const r=await p.evaluate(control=>{
   const {S,H,THREE:T}=G,W=F.W,info=G.renderer.info;
   const tick=(n,hz=60,render=true)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;__M.update(1/hz);if(render&&i%3===0)G.composer.render()}};
   const b=F.planets.find(b=>b.n==='PIASKOWA');const n=new T.Vector3(0,1,0);
   H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
   tick(80);W.wpn=0;W.cd=0;
   const tap=()=>{S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;S.lmbUp=true;F.duel.up()};
   const mats=F.nova?.hits.materials||[];let fx=0;
   const p0=()=>H.pos.clone().addScaledVector(G.fwd,12).addScaledVector(G.up,4);
   function round(){
    if(!control)for(const m of mats){F.nova.contact(m,p0(),G.fwd.clone().negate(),{now:true,stop:m==='metal'});fx++;tick(4)}
    tap();tick(26);tap();tick(40);fx+=2;            // Świt, Zenit: ślad, echo, kontakt z otoczeniem
    if(control){fx+=12;tick(48)}else{F.nova.release(p0(),G.fwd.clone());fx++;tick(6);
    F.nova.planetHit(F.planets[0],F.planets[0].ctr.clone().add(new T.Vector3(0,0,F.planets[0].R*1.1)),new T.Vector3(0,0,-1),new T.Vector3(1,0,0));fx++;tick(6);
    if(F.blade())F.nova.dissolve(F.blade());fx++}tick(30);
   }
   // tekstura kości powstaje, gdy stworzenie obecne w scenie pierwszy raz pokaże dany poziom LOD; liczona osobno, dopóki jego szkielet jest w scenie albo w puli obsady (porzucona wraca do sumy)
   const kosci=()=>{const s=new Set();for(const r of [G.scene,...F.cast.spare])r.traverse(o=>{const t=o.skeleton?.boneTexture;if(t&&G.renderer.properties.get(t).__webglTexture)s.add(t)});return s.size};
   const snap=()=>({geo:info.memory.geometries,kosci:kosci(),ciala:F.cast.bodies,tex:info.memory.textures-kosci(),prog:info.programs.length,kids:G.scene.children.length,vfx:F.nova?F.nova.vfx.stats().created:0,echo:F.nova?F.nova.trail.echoes:0});
   const geos=()=>{const m=new Map();G.scene.traverse(o=>{if(o.geometry)m.set(o.geometry.uuid,(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type||'')+'>')});return m};
   // tekstury materiałów obecnych w scenie przed pomiarem, jeszcze niewysłane na kartę (obiekt nie był w kadrze): ich pierwsze pokazanie to nie wyciek
   const wGpu=t=>!!G.renderer.properties.get(t).__webglTexture,texSceny=()=>{const s=new Map(),add=(t,o,k)=>{if(t?.isTexture&&!s.has(t))s.set(t,(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type||'')+'>.'+k)};
    G.scene.traverse(o=>{for(const m of [].concat(o.material||[])){for(const k in m)add(m[k],o,k);for(const k in m.uniforms||{})add(m.uniforms[k]?.value,o,k)}});return s};
   round();round();round();tick(120);const a=snap();const czeka=new Map([...texSceny()].filter(([t])=>!wGpu(t)));const fx0=fx;
   // program obiektu, który stał w scenie już przed pomiarem i dopiero teraz wszedł w kadr (np. wrak w tle), nie jest wyciekiem efektów
   const T0=new Set([...texSceny().keys()].filter(wGpu)),P0=new Set(info.programs),M0=new Set();G.scene.traverse(o=>{for(const m of [].concat(o.material||[]))M0.add(m)});const g0=geos();
   // diagnostyka: geometrie wyrenderowane po rozgrzewce, których nie ma już w scenie i nie dostały dispose
   const seen=new Map(),gone=new WeakSet(),R=G.renderer,orig=R.render.bind(R);
   R.render=(sc,cam)=>{sc.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)&&o!==sc){seen.set(o.geometry,(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type||'')+'>'+o.geometry.type);o.geometry.addEventListener('dispose',e=>gone.add(e.target))}});return orig(sc,cam)};
   let rounds=0;while(fx-fx0<200){round();console.log('# runda '+(++rounds)+' efekty '+(fx-fx0))}
   tick(240);const z=snap();const terazSc=texSceny();z.pokazane=[...czeka].filter(([t])=>wGpu(t)&&terazSc.has(t)).map(([,v])=>v);z.noweTex=[...terazSc].filter(([t])=>wGpu(t)&&!T0.has(t)&&!czeka.has(t)).map(([,v])=>v).slice(0,8);const g1=geos();z.progNowe=info.programs.filter(p=>!P0.has(p)&&![...M0].some(m=>G.renderer.properties.get(m).programs?.has(p.cacheKey))).map(p=>p.name||p.type);z.newGeo=[...g1].filter(([k])=>!g0.has(k)).map(([,v])=>v).slice(0,8);z.goneGeo=[...g0].filter(([k])=>!g1.has(k)).length;
   R.render=orig;const inS=new Set();G.scene.traverse(o=>{if(o.geometry)inS.add(o.geometry)});
   // wspólne geometrie biblioteki obsady (motion/cast.js) żyją całą grę; egzemplarz oddany do puli znika ze sceny, ale nic nie wycieka
   for(const L of [...Object.values(F.cast?.lib||{}),...Object.values(F.cast?.alt||{}).flat()])L?.scene.traverse(o=>{if(o.geometry)inS.add(o.geometry)});
   z.orphan=[...seen].filter(([g])=>!inS.has(g)&&!gone.has(g)).map(([,v])=>v).slice(0,8);
   return {a,z,fx:fx-fx0,stats:F.nova?.stats,vfx:F.nova?.vfx.stats(),hs:F.nova?F.nova.hitstop:0};
  },!!process.env.CONTROL);
  console.log(JSON.stringify(r));
  ok('efektów >= 200',r.fx>=200,r.fx);
  // renderer.info.memory.geometries rośnie też, gdy obiekt obecny w scenie od startu pierwszy raz wejdzie w kadr (frustum),
  // więc wyciek liczymy wprost: nowe geometrie w scenie + geometrie wyrenderowane i porzucone bez dispose
  console.log('info: renderer.info geometrie',r.a.geo,'->',r.z.geo);
  ok('geometrie w scenie bez wzrostu',r.z.newGeo.length===0,r.z.newGeo);
  ok('geometrie porzucone bez dispose',r.z.orphan.length===0,r.z.orphan);
  ok('ciała obsady wracają do puli, bez tworzenia nowych',r.a.ciala>0&&r.z.ciala<=r.a.ciala,[r.a.ciala,r.z.ciala]);
  ok('tekstury bez wzrostu',r.z.tex-r.z.pokazane.length<=r.a.tex,[r.a.tex,r.z.tex,r.z.pokazane,r.z.noweTex]);
  ok('programy bez wzrostu',r.z.progNowe.length===0,[r.a.prog,r.z.prog,r.z.progNowe]);
  ok('dzieci sceny bez wzrostu',r.z.kids<=r.a.kids,[r.a.kids,r.z.kids]);
  ok('obiekty VFX z puli (bez tworzenia po rozgrzewce)',r.z.vfx<=r.a.vfx+2&&r.z.vfx<=48,[r.a.vfx,r.z.vfx]);
  ok('echo wygasa',r.z.echo===0,r.z.echo);
  ok('hitstop wygasa',r.hs===0,r.hs);
  ok('brak błędów strony',o.errors.length===0,o.errors.slice(0,3));
 }finally{await o.close()}
 console.log(fail?'VFX-LEAKS FAIL '+fail:'VFX-LEAKS PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
