'use strict';
/* Zywa petla (renderer.setAnimationLoop, composer.render) przy naladowanym ataku mieczem z wybranym Cosmic Bolt.
   Cel: swiat Stworcy utworzony bronia Stworcy i zabudowany prawdziwym F.mkProp (zwykle siatki w b.grp).
   Sprawdza: rosnace liczniki klatek i renderow po ataku, rozlam obu planet, powrot sterowania, kolejny strzal,
   seria atakow, sprzatanie (healCut) i brak bledow strony. node live.cjs URL */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
 p.setDefaultTimeout(600000);
 p.on('pageerror',e=>{console.error('PAGEERROR',e.stack);errors.push(String(e))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.error(errors.at(-1))}});
 const ev=(f,a)=>p.evaluate(f,a),wait=ms=>p.waitForTimeout(ms);
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 // ?test=1 wywoluje update juz w menu (przed F), wiec prawdziwa petle wlaczamy po starcie gry
 await p.addInitScript(()=>{window.__NORAF=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 await ev(()=>G.renderer.setAnimationLoop(t=>__M.frame(t)));
 await ev(()=>{
  const {composer}=G,r=composer.render.bind(composer);window.__renders=0;composer.render=(...a)=>{window.__renders++;return r(...a)};
  window.counters=()=>({renders:__renders,t:G.S.t});
  const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a);
  // statyczny cel w pustce, z dala od planet; bohater zawieszony
  window.face=d=>{H.q.setFromUnitVectors(V(0,0,1),d.clone().normalize());H.gv.setScalar(0);H.spd=0;S.hover=true};
  window.click=()=>new Promise(res=>{S.lmbDown=S.lmb=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{S.lmb=false;S.lmbUp=true;requestAnimationFrame(()=>res())}))});
  window.charge=ms=>new Promise(res=>{S.lmbDown=S.lmb=true;setTimeout(()=>{S.lmb=false;S.lmbUp=true;requestAnimationFrame(()=>res())},ms)});
  const far=F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);
  H.pos.copy(far.ctr).add(V(0,far.R+60000,0));face(V(1,0,0));F.res=9999;F.W.wpn=3;F.W.cd=0;
 });
 // 1. Stworca: nowa planeta
 const n0=await ev(()=>F.planets.length);
 // klik w zywej petli trwa dwie klatki; pod obciazeniem ponawiamy, az Stworca odda strzal (do 10 prob)
 const made=await ev(async n=>{for(let i=0;i<10&&F.planets.length<=n;i++){F.W.cd=0;await click();await new Promise(r=>setTimeout(r,1500))}return {ok:F.planets.length>n,tip:F.tip,wpn:F.W.wpn,res:F.res}},n0);
 assert(made.ok,'Stworca nie utworzyl planety '+JSON.stringify(made));
 await p.waitForFunction(()=>F.planets.at(-1).birth>=1,null,{timeout:300000});
 // 2. zabudowa prawdziwym F.mkProp (bron Stworcy, rodzaj Drzewo i Filar)
 const built=await ev(async()=>{
  const {THREE:T,H,camera}=G,b=window.madeB=F.planets.at(-1),tips=[];
  for(const kind of [0,4,1]){
   F.kind=kind;F.W.cd=0;
   const dirs=[[0,1,.3],[.3,1,0],[-.2,1,.2]];
   for(const d of dirs){const n=new T.Vector3(...d).normalize();H.pos.copy(b.ctr).addScaledVector(n,b.R*1.6);face(b.ctr.clone().sub(H.pos));await new Promise(r=>setTimeout(r,1500));F.W.cd=0;await click();tips.push(F.tip)}
  }
  const kinds=b.grp.children.map(o=>o.isInstancedMesh?'inst':o.isMesh?'mesh':o.type);
  return {tips:[...new Set(tips)],made:b.made,built:b.built.length,children:kinds.length,kinds:[...new Set(kinds)],R:b.R}});
 console.log('zabudowa',JSON.stringify(built));
 assert(built.built>0&&built.kinds.includes('mesh'),'brak zabudowy F.mkProp');
 // 3. naladowany miecz z wybranym Cosmic Bolt, fala przez swiat Stworcy; seria trzech atakow
 const series=[];
 for(let k=0;k<3;k++){
  const r=await ev(async k=>{
   const {THREE:T,H,S}=G,b=madeB,V=(...a)=>new T.Vector3(...a);
   if(k===0){const side=V(1,0,0);H.pos.copy(b.ctr).addScaledVector(side,-(b.R+9000));face(side)}
   S.aim=false;F.W.wpn=2;F.W.cd=0;
   const before=counters(),cut0=b.cutT||0,res0=F.res;
   await charge(1900);
   const at=counters();
   await new Promise(r=>setTimeout(r,4000));
   const after=counters();
   return {k,cutStarted:(b.cutT||0)>0||cut0>0,cutT:+(b.cutT||0).toFixed(2),renders:[before.renders,at.renders,after.renders],t:[+before.t.toFixed(2),+after.t.toFixed(2)],dRes:F.res-res0,mesh2:!!b.mesh2,grp2:b.grp2?b.grp2.children.length:null}
  },k);
  console.log('atak',JSON.stringify(r));series.push(r);
  assert(r.renders[2]-r.renders[1]>=5,'petla stoi po ataku '+k+': '+JSON.stringify(r.renders));
  assert(r.t[1]>r.t[0],'czas gry stoi po ataku '+k);
 }
 assert(series[0].cutStarted&&series[0].mesh2,'fala nie rozciela swiata Stworcy: '+JSON.stringify(series[0]));
 assert.equal(series[0].grp2,built.children,'druga polowa ma wszystkie dzieci grupy');
 // 4. sprzatanie: rozlam sie zamyka, zasoby wracaja, sterowanie dziala
 const heal=await ev(async()=>{
  const b=madeB;const t0=performance.now();
  while((b.cutT>0||b.absT>0&&F.planets.includes(b))&&performance.now()-t0<60000)await new Promise(r=>setTimeout(r,250));
  const {H,keys,S,scene}=G;const left=scene.children.filter(o=>o===b.mesh2||o===b.grp2||o===b.capA||o.userData?.b===b&&o!==b.grp).length;
  S.hover=false;const p0=H.pos.clone();keys.KeyW=true;await new Promise(r=>setTimeout(r,800));keys.KeyW=false;
  return {gone:!F.planets.includes(b),left,cutT:b.cutT,mesh2:b.mesh2??null,grp2:b.grp2??null,capA:b.capA??null,moved:+H.pos.distanceTo(p0).toFixed(1),renders:__renders}});
 console.log('sprzatanie',JSON.stringify(heal));
 assert(heal.cutT===0||heal.gone,'rozlam nie zamkniety');assert.equal(heal.left,0,'resztki rozlamu w scenie');
 assert(series.reduce((a,r)=>a+(r.dRes>0),0)<=1,'podwojna nagroda: '+JSON.stringify(series.map(r=>r.dRes)));assert(heal.moved>0,'sterowanie po ataku');assert(heal.mesh2===null&&heal.grp2===null&&heal.capA===null,'zasoby rozlamu zostaly');
 assert.deepEqual(errors,[]);console.log('Live charged PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
