// MERIDIAN. Node 20+ i Playwright, test na osobnej, czystej sesji lokalnej gry.
// node test.cjs http://127.0.0.1:4173/
'use strict';
const path=require('node:path');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('Podaj lokalny URL gry');
const mode=process.argv[3]||'all';
if(!['all','lock','fast','movie','--clips'].includes(mode))throw Error('Użyj all, lock, fast albo --clips');
const summary=[],errors=[];
async function launch(browser,normal=false){
  const u=new URL(address);
  if(!normal)u.searchParams.set('test','1');else u.searchParams.delete('test');
  const p=await browser.newPage({viewport:{width:800,height:450}});
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
    const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
    return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}});
  });
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.evaluate(()=>{
    const {S,H,THREE:T}=G;
    const c=G.renderer.domElement;
    if(c!==document.getElementById('c'))throw Error('Nie rozpoznano canvas gry');
    const qa=window.meridianProbe={};
    qa.step=(n,hz)=>{
      for(let j=0;j<n;j++){
        __M.update(1/hz);
        G.camera.updateMatrixWorld(true);
        if(!Number.isFinite(H.pos.lengthSq()+H.q.lengthSq()+S.t))throw Error('NaN');
      }
    };
    qa.land=(hz)=>{
      const b=F.planets.find(b=>b.n==='PIASKOWA');
      if(!b)throw Error('Brak planety PIASKOWA');
      // Stan początkowy tuż nad powierzchnią. Kontakt i przejście wykonuje gra.
      const n=new T.Vector3(0,1,0);
      H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);
      H.gv.set(0,0,0);H.spd=0;H.boost=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
      qa.step(1,hz);
      if(F.landed!==b)throw Error('Nie doszło do kontaktu');
      qa.landPeak=0;
      for(let i=0;i<hz;i++){
        for(const a of G.mixer._actions){
          if(a.isScheduled()&&a.enabled&&a.getClip().name.startsWith('MS_Land'))qa.landPeak=Math.max(qa.landPeak,a.getEffectiveWeight());
        }
        qa.step(1,hz);
      }
      if(F.swim||F.lb<.99||F.landed!==b)throw Error('Brak suchego podłoża po lądowaniu');
    };
    qa.move=(seconds,hz)=>{
      const b=F.landed,prev=H.pos.clone(),delta=new T.Vector3(),n=new T.Vector3();
      let dist=0,height=0,pre=0;
      const post=F.post;
      F.post=function(dt){
        n.copy(prev).sub(b.ctr).normalize();
        pre+=delta.subVectors(H.pos,prev).projectOnPlane(n).length();
        return post.call(this,dt);
      };
      try{
        for(let i=0;i<seconds*hz;i++){
          qa.step(1,hz);
          if(F.landed!==b||S.over||window.__PAUSE)throw Error('Pomiar przerwany');
          delta.subVectors(H.pos,prev);
          height+=Math.abs(delta.dot(n));
          dist+=delta.projectOnPlane(n).length();
          prev.copy(H.pos);
        }
      }finally{F.post=post}
      return {tangent:+(dist/seconds).toFixed(4),beforePost:+(pre/seconds).toFixed(4),radial:+(height/seconds).toFixed(4)};
    };
    qa.events=[];
    for (const type of ['mousedown','mouseup']) window.addEventListener(type,e=>qa.events.push({target:e.target.id,type,button:e.button,trusted:e.isTrusted}),true);
    qa.read=()=>({lmb:S.lmb,down:!!S.lmbDown,up:!!S.lmbUp,aim:S.aim,charge:F.W.ch,hold:F.W.hold,mode:F.W.mode,wpn:F.W.wpn,cd:F.W.cd,bh:F.W.bhK||0,hits:F.W.hits||0,clip:S.clip?.n,laser:!!F.W.lz,sparks:F.sparks.length,shots:G.shots.length});
  });
  return p;
}
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);p.on('console',m=>{if(m.text().includes('ERROR'))console.log(m.text().slice(-440))});
 await p.evaluate(()=>{
 const {step}=meridianProbe;
 window.tick=step;window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.94)};
 window.state=()=>[F.landed?.n,F.alt,F.air,F.life.zone?.people.length,F.life.zone?.site?.id,G.H.pos.toArray(),G.renderer.info.render.calls]
 });
 const run=async fn=>console.log(await p.evaluate(fn));
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 await p.waitForFunction(()=>F.derel.length>0&&F.cosmos?.protos?._ready&&F.cosmos.ents.length>20,null,{timeout:60000});
 await run(()=>{
 tick(4,60);const all=[...F.ships,...F.derel].filter(e=>{F.fleet.ensure(e);return e.m.visible&&!(e.dead>0)&&!(e.type==='wreck'&&e.external)/* olbrzym i Arka: własne zasady, test chronicle/saga */}),n=F.kills;
 const check=(v,m)=>{if(!v)throw Error(m)};
 const start=G.H.pos.clone(),row=[];
 for(const e of all)check(!F.sanct?.strike(e.m.position,e.m.position,1),'statek w osłonie sanktuarium: '+e.type);
 for(const [i,e] of all.entries()){
   const q=e.m.position.clone(),hp=F.fleet.maxHp(e);e.m.position.set(12300,22000,800);
   // GODLIKE §2: liczba trafień Błyskiem z punktów siły (kadłub + pancerz + tarcza), a nie z HP
   const need=Math.ceil(F.damage.left(e)/F.damage.POWER.bolt-1e-6);/* eskorta przywołana na pomoc potrafi stanąć w tym samym punkcie i przejąć pocisk: schodzi z pola */const miss=[];let j=0;for(;j<60&&!(e.dying>0);j++){for(const k of F.ships.filter(x=>x.eph&&x!==e))F.fleet.dispose(k);for(const k of [...F.ships,...F.derel])if(k!==e&&k.m.position.distanceTo(e.m.position)<F.fleet.rad(k)*1.2+5)k.m.position.x+=9000;const l=F.damage.left(e);check(F.shotHit(e.m.position,1),'ship hit '+i+'/'+j);if(!(e.dying>0)&&F.damage.left(e)>=l)miss.push(F.aim.hit.kind+' '+(F.aim.hit.o===e?'CEL':F.aim.hit.o?.type||F.aim.hit.o?.name||F.aim.hit.i)+' hp'+(+(F.aim.hit.o?.hp??-1).toFixed(2))+(F.aim.hit.o?.invuln?' nietykalny':'')+(F.aim.hit.o?.eph?' eph':'')+(F.sanct?.strike(e.m.position,e.m.position,1)?' osłona sanktuarium':''))}
   check(j>=Math.min(5,need*.6)&&j<=need+2,'liczba trafień '+e.type+' '+j+'/'+need+' '+miss);
   check(e.dying>0,'hull '+i+' '+e.type+' hp'+e.hp+'/'+e.max+' near:'+[...F.ships,...F.derel].filter(x=>x!==e&&F.fleet.available(x)&&x.m.position.distanceTo(e.m.position)<F.fleet.rad(x)*1.1).map(x=>[x.type,x.faction,x.eph,all.indexOf(x),x.hp,x.dying,x.dead,x.m.position.toArray().map(Math.round)].join('|')));F.killShip(e);check(F.kills===n+i+1,'double reward');
   e.m.position.copy(q);row.push(e.type);for(const k of F.ships.filter(x=>x.eph))F.fleet.dispose(k)
 }
 tick(91,60);check(all.every(e=>!e.m.visible),'visible');
 for(const e of all)e.dead=.02;
 tick(4,60);
 /* Konwoje płyną dalej: po klatkach testu część bywa za LOD_SIM i słusznie się nie rysuje (zmierzone 90 656 j. przy granicy 90 000).
    Taki statek musi być wskrzeszony i widoczny z bliska, więc bohater do niego dolatuje; statek w zasięgu ma być widoczny od razu. */
 /* Odległość od bohatera (leci dalej, więc nie od punktu startu), zebrana przed dolotami, bo dolot przelicza widoczność wszystkich statków.
    Zapas 500 j.: widoczność policzono przed ruchem bohatera i uskokami statku w tej samej klatce. */
 let flown=0;const far=[];for(const e of all){e.near=e.m.visible;if(e.near)continue;const d=e.m.position.distanceTo(G.H.pos);check(d>F.fleet.LOD_SIM-500,'niewidoczny w zasięgu po odrodzeniu: '+e.type+' '+Math.round(d)+' j., od startu '+Math.round(e.m.position.distanceTo(start)));far.push(Math.round(d)+'/'+Math.round(e.m.position.distanceTo(start)));flown++}
 for(const e of all){if(e.near)continue;G.H.pos.copy(e.m.position).add({x:0,y:F.fleet.rad(e)*3+900,z:0});G.H.gv.set(0,0,0);tick(1,60);e.near=e.m.visible;G.H.pos.copy(start);G.H.gv.set(0,0,0);check(e.near,'niewidoczny z bliska po odrodzeniu: '+e.type)}
 check(all.every(e=>e.near&&!e.dying&&!e.suck&&!(e.dead>0)&&e.hp===undefined),'restore '+JSON.stringify(all.filter(e=>!(e.m.visible&&!e.dying&&!e.suck&&e.hp===undefined)).map(e=>[e.type,e.m.visible,e.dying,e.suck,e.hp,e.lastSrc,e.dead,e.cos?.kind])));
 const cnt={};for(const t of row)cnt[t]=(cnt[t]||0)+1;return [all.length,cnt,F.kills-n,'sprawdzone z dolotu',flown,'odległość od bohatera/od startu: '+far]
 });
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
