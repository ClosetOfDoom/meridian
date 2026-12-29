'use strict';
/* GAIA2: życie atmosferyczne NEMEI (motion/nemea-atmo.js): mgiełka u podnóża wodospadu, poświata z tęczowym refleksem, dym z kominów.
   node test/nemea/atmo.cjs <url>   (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak w test/README.md; GPU: --use-angle=d3d11)
   Sprawdza: emitery istnieją przy osadzie (komin przy każdej chacie, podnóże wodospadu), emitują i są widoczne;
   cząstki w zasięgu bohatera; 60 s gry przy osadzie: stała liczba obiektów sceny, geometrii, tekstur i programów
   (brak wycieków i kompilacji shaderów w trakcie gry); dodatkowe draw calle ≤ 4; koszt CPU update ≤ 0,3 ms;
   daleko od osady (> 600 j.) i poza planetą: brak emisji, siatki ukryte; brak błędów strony. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');url.searchParams.set('dev','1');
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
 let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 try{
  const ctx=await browser.newContext({viewport:{width:960,height:540}});
  if(process.env.MERIDIAN_THREE)await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await ctx.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(300000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  await p.goto(url.href);await p.waitForFunction(()=>window.__DIR&&window.__M?.mixer&&window.__MS?.ok,null,{timeout:180000});
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.planets?.length);
  await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.mkProp&&(!F.cast||F.cast.ready),null,{timeout:180000});
  await p.evaluate(async()=>{__DIR.hud(false);await __DIR.scenario('14-wildlife');__QA.advance(30)});
  // prekompilacja w tle (motion/warmup.js) musi się skończyć przed liczeniem programów
  await p.waitForFunction(()=>{const w=F.warm;return !w||!w.on||w.ready!=null},null,{timeout:180000}).catch(()=>{});
  // bohater w układzie osady (x,z) + n kroków gry 60 Hz z renderem co 4. klatkę (jak w grze: update + render)
  // planeta osady NEMEA (eco 1); gdy strefa jest inna (np. po locie), najpierw lądowanie przy osadzie i przebudowa strefy
  const goto=(hx,hz,n=150)=>p.evaluate(([hx,hz,n])=>{const T=G.THREE,b=F.planets.find(q=>q.n==='NEMEA');for(const k in G.keys)G.keys[k]=false;
   if(F.life.zone?.atmo==null||!F.life.zone.site||F.landed!==b){const d=b.sites[0].axis.clone();F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);for(let i=0;i<30;i++)__M.update(1/60)}
   const fr=F.life.zone.frame;
   const d=new T.Vector3(hx,b.R,hz).applyMatrix4(fr).sub(b.ctr).normalize();
   F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);G.H.gv.setScalar(0);G.H.spd=0;
   let now=performance.now();for(let i=0;i<n;i++){if(i%4===0){now+=1000/60;__M.frame(now)}else __M.update(1/60)}},[hx,hz,n]);
  const state=()=>p.evaluate(()=>{const z=F.life.zone,a=z.atmo;if(!a)return null;const inv=z.frame.clone().invert(),h=G.H.pos.clone().applyMatrix4(inv);
   return {on:a.on,chimneys:a.chimneys.length,foot:!!a.foot,emitted:a.dust.emitted,dustVis:a.dust.mesh.visible,haloVis:a.halo.visible,inRoot:a.dust.mesh.parent===z.root&&a.halo.parent===z.root,
    hero:[+h.x.toFixed(1),+h.z.toFixed(1)],site:!!z.site,landed:F.landed?.n||null,stats:{...a.stats}}});
  await p.evaluate(()=>__DIR.hour(18));
  await goto(20,60,240);
  let s=await state();console.log('przy osadzie',JSON.stringify(s));
  ok(s&&s.site&&s.landed==='NEMEA','bohater w osadzie NEMEI na planecie');
  ok(s.inRoot,'emitery są dziećmi root strefy (układ osady)');
  ok(s.chimneys>=8,'kominy z dymem: '+s.chimneys+' (≥ 8 z 10 chat)');
  ok(s.foot,'emiter mgły u podnóża wodospadu');
  ok(s.on&&s.dustVis&&s.haloVis,'emitery włączone i widoczne przy osadzie');
  const e0=s.emitted;await goto(20,60,180);s=await state();
  ok(s.emitted>e0+40,'emisja trwa: +'+(s.emitted-e0)+' cząstek w 3 s');
  ok(s.stats.mist>0&&s.stats.plume>0&&s.stats.smoke>0,'emitowane: mgła '+s.stats.mist+', smuga '+s.stats.plume+', dym '+s.stats.smoke);
  // draw calle: ta sama klatka z emiterami i bez (kilka powtórzeń, mediana różnicy)
  const dc=await p.evaluate(()=>{const a=F.life.zone.atmo,r=G.renderer,out=[];r.info.autoReset=false;
   const calls=()=>{r.info.reset();G.composer.render();return r.info.render.calls};
   for(let i=0;i<5;i++){const on=calls();a.dust.mesh.visible=false;a.halo.visible=false;const off=calls();a.dust.mesh.visible=true;a.halo.visible=true;out.push([on,off])}
   r.info.autoReset=true;return out});
  const diffs=dc.map(([a,b])=>a-b).sort((a,b)=>a-b),med=diffs[2];
  console.log('draw calls [z, bez]:',JSON.stringify(dc));
  ok(med<=4,'dodatkowe draw calle (mediana): '+med+' ≤ 4');
  // 60 s przy osadzie: liczniki obiektów, pamięci i programów; koszt CPU update emiterów
  const snap=()=>p.evaluate(()=>{let objs=0,pool=0;G.scene.traverse(o=>{if(o.userData.vfxPool){pool++;return}objs++});const m=G.renderer.info.memory;
   return {objs,pool,geo:m.geometries,tex:m.textures,prog:G.renderer.info.programs.length,progs:G.renderer.info.programs.map(p=>p.id+' '+p.name+' '+p.cacheKey.replace(/\s+/g,' ').slice(-260)),root:F.life.zone.root.children.length}});
  await p.evaluate(()=>{const a=F.life.zone.atmo,u=a.update;a.__cost={n:0,ms:0,max:0};a.update=function(...x){const t=performance.now();const r=u.apply(this,x);const d=performance.now()-t;a.__cost.n++;a.__cost.ms+=d;if(d>a.__cost.max)a.__cost.max=d;return r}});
  // bez polowań: upolowane zwierzę oddaje model do puli (motion/herd.js), liczba obiektów spada o jego kości, a to nie jest wyciek
  await p.evaluate(()=>{for(const o of F.life.zone.people)if(o.hostile&&!o.raid){o.mode='patrol';o.mt=1e9}});
  // renderer liczy geometrię dopiero, gdy obiekt pierwszy raz wejdzie w kadr, więc to samo okrążenie idzie cztery razy: dwa rozgrzewają,
  // dwa następne mierzą; wyciek rośnie w każdym okrążeniu, pierwsze pokazanie nie
  const lap=async()=>{for(let k=0;k<6;k++){await p.evaluate(()=>F.life.hour(11));await goto(20+k*3,60-k*8,600)}}; // stała godzina: wieczorem mieszkańcy wchodzą do domów i oddają modele
  await lap();await lap();
  // próbne rysowanie obsady i wysyłka tekstur (motion/frontier.js) idą po jednym zadaniu setTimeout w przerwach między krokami testu;
  // gra tu stoi (__NORAF), więc czekanie, aż kolejka się opróżni, nie ukryje wycieku z klatek
  await p.evaluate(async()=>{const m=G.renderer.info.memory;let k='',n=0;for(let i=0;i<200&&n<20;i++){await new Promise(r=>setTimeout(r,100));const q=m.geometries+'/'+m.textures;n=q===k?n+1:0;k=q}});
  // Rozliczenie z pochodzenia: przyrost liczników wolno tłumaczyć tylko pierwszym pokazaniem obiektu, który istniał przed pomiarem (stary numer albo
  // tekstura kości starego szkieletu, jedna na szkielet). Geometria lub tekstura utworzona w trakcie i nieoddana do końca pomiaru to wyciek.
  await p.evaluate(()=>{const T=G.THREE,P=T.EventDispatcher.prototype,add=P.addEventListener,K=T.Skeleton.prototype,kosci=K.computeBoneTexture,id={g:new T.BufferGeometry().id,t:new T.Texture().id,o:new T.Object3D().id},nowe=new Map(),znane=new WeakSet(),mialy=new WeakSet(),w=window.__zas={pierwsze:{g:0,t:0},nowe,id};
   G.scene.traverse(o=>{if(o.skeleton?.boneTexture)mialy.add(o.skeleton)});
   K.computeBoneTexture=function(){const r=kosci.apply(this,arguments);if(this.bones[0]?.id<=id.o&&!mialy.has(this)){mialy.add(this);znane.add(this.boneTexture)}return r};
   P.addEventListener=function(t,f){if(t==='dispose'&&(this.isBufferGeometry||this.isTexture)){const k=this.isTexture?'t':'g';if(this.id<=id[k]||znane.has(this))w.pierwsze[k]++;else{const o=this;nowe.set(o,k+':'+(o.name||o.type)+'#'+o.id);add.call(o,'dispose',()=>nowe.delete(o))}}return add.call(this,t,f)}});
  const s0=await snap();await lap();await lap();
  const s1=await snap();
  const zas=await p.evaluate(()=>({...__zas.pierwsze,wyciek:[...__zas.nowe.values()]}));console.log('pierwsze pokazania (geometrie, tekstury)',zas.g,zas.t,'utworzone i nieoddane',JSON.stringify(zas.wyciek));
  const cost=await p.evaluate(()=>{const c=F.life.zone.atmo.__cost;return {n:c.n,avg:c.ms/c.n,max:c.max}});
  console.log('120 s: przed',JSON.stringify(s0),'po',JSON.stringify(s1),'koszt update',JSON.stringify(cost));
  ok(s1.objs===s0.objs&&s1.root===s0.root,'liczba obiektów sceny stała po 60 s ('+s0.objs+' → '+s1.objs+', root strefy '+s0.root+' → '+s1.root+')');
  ok(!zas.wyciek.length&&s1.geo-s0.geo<=zas.g&&s1.tex-s0.tex<=zas.t,'brak wycieku geometrii i tekstur, przyrost to wyłącznie pierwsze pokazania ('+s0.geo+'/'+s0.tex+' → '+s1.geo+'/'+s1.tex+')');
  ok(s1.prog===s0.prog,'brak kompilacji shaderów w trakcie gry (programy '+s0.prog+' → '+s1.prog+')'+s1.progs.filter(x=>!s0.progs.includes(x)).map(x=>'\n   nowy: '+x).join(''));
  // na ostro: pierwsza klatka trybu z emisją bez nowych programów (program cząstek wspólny z NovaDust, poświata w prekompilacji strefy)
  ok(cost.avg<=.3,'koszt CPU update emiterów: średnio '+cost.avg.toFixed(4)+' ms (max '+cost.max.toFixed(3)+' ms) ≤ 0,3 ms');
  // każda godzina: brak NaN, tęcza tylko w dzień przy wysokim słońcu
  for(const h of [7,12,21]){await goto(20,60,2);await p.evaluate(h=>__DIR.hour(h),h);await goto(20,60,120);
   const u=await p.evaluate(()=>{const a=F.life.zone.atmo,un=a.halo.material.uniforms;return {rain:un.uRain.value,haze:un.uHaze.value,sun:a.stats.sun,dense:a.stats.dense}});
   console.log('godzina',h,JSON.stringify(u));
   ok(Number.isFinite(u.rain)&&Number.isFinite(u.haze)&&Number.isFinite(u.dense),'godz. '+h+': parametry skończone');
   if(h===21)ok(u.rain===0,'godz. 21: brak tęczy w nocy');
   if(h===12)ok(u.rain>.5,'godz. 12: tęczowy refleks w południe ('+u.rain.toFixed(2)+')');
   if(h===7)ok(u.dense>1.2,'godz. 7: gęstszy dym rano ('+u.dense+')');
   if(h===12)ok(u.dense<.8,'godz. 12: rzadszy dym w południe ('+u.dense+')');
  }
  // daleko od osady (> 600 j. od wszystkich emiterów): brak emisji, siatki ukryte po wygaśnięciu cząstek
  // planeta jest mała (lokalne x,z osady nie sięgają 600 j.), więc bohater stawiany po łuku: kąt = łuk/R od osi osady
  const away=(arc,n)=>p.evaluate(([arc,n])=>{const T=G.THREE,b=F.planets.find(q=>q.n==='NEMEA'),z=F.life.zone,fr=z.frame;for(const k in G.keys)G.keys[k]=false;
   // pozycja podnóża wodospadu w świecie, zapamiętana póki strefa jest osadą (po odejściu strefa przestawia układ na dziką krainę)
   if(z.site&&z.atmo.foot)window.__footW=z.atmo.foot.clone().applyMatrix4(fr);
   const ax=b.sites[0].axis.clone(),e=new T.Vector3().setFromMatrixColumn(fr,0).normalize(),d=ax.applyAxisAngle(e,arc/b.R).normalize();
   F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);G.H.gv.setScalar(0);G.H.spd=0;
   let now=performance.now();for(let i=0;i<n;i++){if(i%4===0){now+=1000/60;__M.frame(now)}else __M.update(1/60)}
   return {R:b.R,toFoot:+G.H.pos.distanceTo(window.__footW).toFixed(0)}},[arc,n]);
  let f1=null;
  for(const arc of [800,1600]){
  await away(arc,60);const f0=await state();const g1=await away(arc,900);f1=await state();
  console.log('daleko, łuk',arc,JSON.stringify(g1),JSON.stringify(f0),JSON.stringify(f1));
  ok(g1.toFoot>600,'daleko: bohater '+g1.toFoot+' j. od podnóża wodospadu (> 600, R planety '+g1.R+')');
  ok(!f1.on,'daleko (łuk '+arc+'): emitery wyłączone');
  ok(f1.emitted===f0.emitted,'daleko: brak nowych cząstek ('+f0.emitted+' → '+f1.emitted+')');
  ok(!f1.dustVis&&!f1.haloVis,'daleko: siatki ukryte (0 draw calli)');
  }
  // powrót: włącza się znowu
  await goto(20,60,240);const b1=await state();ok(b1.on&&b1.dustVis&&b1.emitted>f1.emitted,'powrót do osady: emitery znów działają');
  // poza planetą: start z powierzchni w kosmos
  await p.evaluate(()=>{const b=F.planets.find(q=>q.n==='NEMEA'),q=b.ctr.clone().addScaledVector(G.H.pos.clone().sub(b.ctr).normalize(),b.R*1.6);F.restorePos({layout:F.LAYOUT,abs:q.toArray()});G.S.hover=true;G.H.spd=0;let now=performance.now();for(let i=0;i<600;i++){if(i%4===0){now+=1000/60;__M.frame(now)}else __M.update(1/60)}});
  const o1=await p.evaluate(()=>{const a=F.life.zone?.atmo;const b=F.planets.find(q=>q.n==='NEMEA'),alt=+(G.H.pos.distanceTo(b.ctr)-b.R).toFixed(0);return a?{on:a.on,dust:a.dust.mesh.visible,halo:a.halo.visible,rootVis:F.life.zone.root.visible,landed:F.landed?.n||null,alt}:{none:true,alt}});
  console.log('poza planetą',JSON.stringify(o1));
  ok(o1.alt>2000,'bohater poza planetą (wysokość '+o1.alt+')');
  ok(o1.none||!o1.rootVis||(!o1.on&&!o1.dust&&!o1.halo),'poza planetą: emitery wyłączone albo cała strefa ukryta');
  ok(errors.length===0,'brak błędów strony'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 }finally{await browser.close()}
 console.log(fail?'WYNIK: FAIL ('+fail+')':'WYNIK: PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
