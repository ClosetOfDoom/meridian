'use strict';
// MERIDIAN – sonda klatek przy wejściu w strefę planety (habitat) w locie gwiezdnym (scena 2 benchmarku), z podziałem klatki.
//
//   node tools/bench/zone-probe.cjs [--url=http://127.0.0.1:4193/] [--seconds=14] [--runs=1] [--out=plik.json] [--headless]
//
// Każdy przebieg: świeża przeglądarka (Chrome z systemu, okno 1920x1080 jak run.cjs), start gry, czekanie na koniec
// prekompilacji (F.warm.ready), kurs od ZIELONEJ z W+Shift. Na klatkę: odstęp rAF, CPU całego callbacku, w tym F.life.update
// (budowa strefy + kompilacja jej programów) i G.composer.render (pierwsze użycie programów, upload geometrii/tekstur),
// nowe programy (renderer.info.programs) i zmiana strefy. Wypisuje klatki > 30 ms z podziałem i maks. klatkę w oknie strefy
// (od 0,3 s przed do 2 s po wejściu w strefę) oraz poza nim. --profile=ścieżka: profil CPU przebiegu (.cpuprofile, poza repo).
// Kod gry nie jest zmieniany.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const argv=process.argv.slice(2),arg=(k,d)=>{const a=argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):(argv.includes('--'+k)?true:d)};
const base=new URL(arg('url','http://127.0.0.1:4193/'));base.searchParams.set('test','1');
const seconds=+arg('seconds',14),runs=+arg('runs',1),headless=!!arg('headless',false),out=arg('out',null);

function install(){
 const r=G.renderer,info=r.info,comp=G.composer,P={on:false,fr:[],zones:[]};window.__probe=P;
 let lifeMs=0,compMs=0,compileMs=0,zone=null;
 const cr=comp.render;comp.render=function(...a){const s=performance.now();try{return cr.apply(this,a)}finally{compMs+=performance.now()-s}};
 for(const k of ['compile','compileAsync']){const f=r[k];r[k]=function(...a){const s=performance.now();try{return f.apply(this,a)}finally{compileMs+=performance.now()-s}}}
 const lu=F.life.update;F.life.update=function(dt){const s=performance.now();try{return lu.call(this,dt)}finally{lifeMs+=performance.now()-s}};
 const ob=G.THREE.Material.prototype.onBuild;P.builds=[];P.firstUse=[];
 G.THREE.Material.prototype.onBuild=function(o,par,...a){if(P.on)P.builds.push([+((performance.now()-P.t0)/1000).toFixed(3),this.type,[o.name||o.type,o.parent?.name||o.parent?.type,o.parent?.parent?.name].join('<')+(this.uniforms?' u:'+Object.keys(this.uniforms).slice(0,4).join(','):''),par?['D'+par.numDirLights,'P'+par.numPointLights,'H'+par.numHemiLights,par.fog?'fog':'',par.skinning?'skin':'',par.instancing?'inst':'',par.toneMapping,par.outputColorSpace].join(' '):'']);return ob.call(this,o,par,...a)};
 let prev=0;
 r.setAnimationLoop(t=>{
  lifeMs=compMs=compileMs=0;const p0=info.programs?.length??0,t0=info.memory.textures,g0=info.memory.geometries,s=performance.now();
  for(const pr of info.programs||[])if(!pr.__probe){pr.__probe=1;const gu=pr.getUniforms;let first=true;pr.getUniforms=function(){if(!first)return gu.call(this);first=false;const a=performance.now(),u=gu.call(this),d=performance.now()-a;if(P.on&&d>2)P.firstUse.push([+((a-P.t0)/1000).toFixed(3),+d.toFixed(1),pr.name,pr.cacheKey.slice(0,40).replace(/,/g,' ')]);return u}}
  __M.frame(t);
  const e=performance.now(),z=F.life.zone;
  if(P.on){
   const at=+((t-P.t0)/1000).toFixed(3);
   if(z!==zone){P.zones.push({at,planet:F.near?.n||null,zone:!!z});zone=z}
   const nb=F.near,alt=nb?Math.round(G.H.pos.distanceTo(nb.ctr)-nb.R):null;
   P.fr.push([at,prev?+(t-prev).toFixed(1):0,+(e-s).toFixed(1),+lifeMs.toFixed(1),+compileMs.toFixed(1),+compMs.toFixed(1),(info.programs?.length??0)-p0,(nb?.n||'-')+' alt '+alt+' tex+'+(info.memory.textures-t0)+' geo+'+(info.memory.geometries-g0)+(z?.root.visible?' strefa widoczna':'')+(F.landed?' ląd':'')+' v '+Math.round(G.H.spd)])
  }else zone=z;
  prev=t});
 P.begin=()=>{P.t0=performance.now();P.on=true;P.long=[];
  try{new PerformanceObserver(l=>{for(const x of l.getEntries())if(P.on)P.long.push([+x.duration.toFixed(0),+((x.startTime-P.t0)/1000).toFixed(2)])}).observe({type:'longtask'})}catch(_){}};
}

async function once(i){
 const browser=await chromium.launch({channel:arg('chromium')?undefined:'chrome',executablePath:arg('chromium')||undefined,headless,
  args:['--autoplay-policy=no-user-gesture-required','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=CalculateNativeWinOcclusion',...(headless?['--use-angle=d3d11']:[]),'--window-size=1920,1220','--window-position=0,0']});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});page.setDefaultTimeout(180000);const errors=[];
  page.on('pageerror',e=>errors.push(String(e.message).slice(0,200)));
  if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
  await page.goto(base.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await page.evaluate(()=>window.__M.startFree());
  await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0&&F.life);
  await page.waitForFunction(()=>!F.warm?.on||F.warm.ready!=null,null,{timeout:60000}).catch(()=>{});
  await page.waitForTimeout(1500);
  await page.evaluate(install);
  await page.evaluate(()=>{F.respawn();G.S.hover=false;const {THREE:T,H}=G,z=F.planets.find(p=>p.n==='ZIELONA');H.q.setFromUnitVectors(new T.Vector3(0,0,1),H.pos.clone().sub(z.ctr).normalize())});
  const prof=arg('profile',null),cdp=prof?await page.context().newCDPSession(page):null;
  if(cdp){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start')}
  await page.evaluate(()=>__probe.begin());
  await page.keyboard.down('KeyW');await page.keyboard.down('ShiftLeft');
  await page.waitForTimeout(seconds*1000);
  await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW');
  if(cdp){const {profile}=await cdp.send('Profiler.stop');fs.writeFileSync(`${prof}-${i}.cpuprofile`,JSON.stringify(profile))} // --profile=ścieżka: profil CPU (poza repo)
  const P=await page.evaluate(()=>({firstUse:__probe.firstUse,builds:__probe.builds,fr:__probe.fr,zones:__probe.zones,long:__probe.long,warm:F.warm?{ready:F.warm.ready,programs1:F.warm.programs1}:null,programs:G.renderer.info.programs.length}));
  const win=P.zones.filter(z=>z.zone).map(z=>[z.at-.3,z.at+2]),inZ=t=>win.some(([a,b])=>t>=a&&t<=b);
  const fr=P.fr.slice(3),max=f=>f.reduce((m,x)=>Math.max(m,x[1]),0);
  const res={run:i,zones:P.zones,maxZone:max(fr.filter(x=>inZ(x[0]))),maxOther:max(fr.filter(x=>!inZ(x[0]))),
   slow:fr.filter(x=>x[1]>30||x[2]>30).map(([at,iv,cpu,life,compile,render,np,st])=>({at,iv,cpu,life,compile,render,np,st})),
   newPrograms:fr.reduce((s,x)=>s+x[6],0),builds:P.builds,firstUse:P.firstUse,long:P.long,programs:P.programs,warm:P.warm,errors};
  console.log(`[${i}] strefy ${P.zones.map(z=>z.at+'s '+(z.zone?'+':'-')+(z.planet||'')).join(', ')} | max klatka w oknie strefy ${res.maxZone} ms, poza ${res.maxOther} ms | nowe programy ${res.newPrograms} | błędy ${errors.length}`);
  for(const s of res.slow)console.log(`   @${s.at}s odstęp ${s.iv} cpu ${s.cpu} (life ${s.life}, compile ${s.compile}, render ${s.render}) +prog ${s.np} | ${s.st}`);
  return res
 }finally{await browser.close()}
}
(async()=>{const all=[];for(let i=1;i<=runs;i++)all.push(await once(i));if(out)fs.writeFileSync(out,JSON.stringify({url:base.href,when:new Date().toISOString(),runs:all},null,1))})().catch(e=>{console.error(e);process.exit(1)});
