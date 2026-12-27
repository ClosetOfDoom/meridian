'use strict';
/* Audyt zasobow WebGL: N cykli (naladowana fala miecza z rozlamem planety, promien Cosmic Bolt, czarna dziura),
   renderowanie co kilka klatek. Porownuje renderer.info.memory, liczbe programow, dzieci sceny i czastek
   po cyklu 1 i po cyklu N. Stabilne liczniki = brak wycieku. node leaks.cjs URL [cykle] */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
// Na jednej planecie (ONE, domyslnie NEMEA) po cyklu rozgrzewki liczniki musza stac; lista 'leaked' wskazuje zrodlo wycieku
// (geometrie widziane w scenie, ktore z niej zniknely bez dispose; fsQuad postprocesu jest poza scena gry i jest pomijany).
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/'),N=+process.argv[3]||4;
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:480,height:270}}),errors=[];
 p.setDefaultTimeout(1800000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
 const ev=(f,a)=>p.evaluate(f,a);
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 await p.addInitScript(one=>{window.__NORAF=true;window.ONE=one},process.env.ONE||'NEMEA');
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 const r=await ev(N=>{
  const {THREE:T,H,S,camera,scene,renderer}=G,V=(...a)=>new T.Vector3(...a),d=V(0,0,-1);let now=performance.now();
  const tick=(n,render=6)=>{for(let j=0;j<n;j++){camera.position.copy(H.pos);camera.up.set(0,1,0);camera.lookAt(H.pos.clone().add(d));camera.updateMatrixWorld();
   if(j%render===0){now+=1000/60;__M.frame(now)}else __M.update(1/60)}};
  const charge=n=>{S.lmbDown=S.lmb=true;tick(n);S.lmb=false;S.lmbUp=true;tick(1)};
  // obiekty puli VFX (NOVA, userData.vfxPool) rosną leniwie do szczytowej liczby jednoczesnych efektów i są ponownie używane – liczone osobno, z limitem
  const count=()=>{let objs=0,pool=0;scene.traverse(o=>{if(o.userData.vfxPool){pool++;return}let p=o.parent;while(p){if(p.userData.vfxPool)return;p=p.parent}objs++});const m=renderer.info.memory;return {geo:m.geometries,tex:m.textures,prog:renderer.info.programs.length,kids:scene.children.filter(c=>!c.userData.vfxPool).length,objs,pool}};
  const snaps=[],seen=new Map(),disposed=new WeakSet();
  const orig=renderer.render.bind(renderer);renderer.render=(sc,cam)=>{sc.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.set(o.geometry,{type:o.geometry.type,obj:o.type,name:o.name||o.parent?.name||'',mat:o.material?.type,frag:(o.material?.fragmentShader||'').slice(0,60),p:JSON.stringify(o.geometry.parameters||{}).slice(0,80)});o.geometry.addEventListener('dispose',function(){disposed.add(this)})}});return orig(sc,cam)};
  for(let c=0;c<N;c++){
   const b=window.ONE?F.planets.find(q=>q.n===ONE):F.planets[c%F.planets.length];
   H.pos.copy(b.ctr).add(V(0,0,b.R+6859));H.gv.setScalar(0);H.spd=130;H.q.setFromAxisAngle(V(0,1,0),Math.PI);
   F.W.wpn=2;S.aim=true;charge(70);tick(125);S.aim=false;   // promien Bolt
   charge(103);tick(600);                                      // fala, rozlam, zamkniecie (CUT_HOLD+powrot)
   F.W.wpn=1;S.aim=true;F.W.cd=0;charge(40);tick(120);S.aim=false; // luk: naladowany strzal
   tick(300);
   snaps.push({c,planet:b.n,cut:b.cutT,...count()});
  }
  const inScene=new Set();scene.traverse(o=>{if(o.geometry)inScene.add(o.geometry)});
  // jeden wspólny trójkąt pełnoekranowy (FullScreenQuad z three.js dzieli geometrię między wszystkie przebiegi composera) żyje przez całą grę; rozpoznawany po obiekcie, nie po nazwie
  const wspolne=new Set(G.composer.passes.map(q=>q.fsQuad?._mesh?.geometry).filter(Boolean));if(wspolne.size!==1)throw Error('przebiegi composera mają '+wspolne.size+' geometrie pełnoekranowe zamiast jednej');
  const leaked=[];for(const [g,info] of seen)if(!inScene.has(g)&&!disposed.has(g)&&!wspolne.has(g))leaked.push(info);
  const agg={};for(const l of leaked){const k=l.type+' | '+l.obj+' | '+l.mat+' | '+l.name+' | '+l.p+' | '+l.frag;agg[k]=(agg[k]||0)+1}
  return {snaps,leaked:agg}},N);
 console.log(JSON.stringify(r.leaked,null,1));const a=r.snaps[1],z=r.snaps.at(-1);
 console.log('delta od cyklu 2:',JSON.stringify({geo:z.geo-a.geo,tex:z.tex-a.tex,prog:z.prog-a.prog,kids:z.kids-a.kids,objs:z.objs-a.objs,pool:[a.pool,z.pool]}));
 const own=Object.keys(r.leaked).filter(k=>!k.includes('tDiffuse'));
 assert.equal(z.geo-a.geo,0,'geometrie rosna co cykl');assert.equal(z.tex-a.tex,0,'tekstury rosna');assert.equal(z.prog-a.prog,0,'programy rosna');assert.equal(z.objs-a.objs,0,'obiekty sceny rosna');assert.equal(z.kids-a.kids,0,'dzieci sceny rosna');assert(z.pool<=48,'pula VFX ponad limit: '+z.pool);
 assert.deepEqual(own,[],'geometrie bez dispose');assert.deepEqual(errors,[]);console.log('Resource cycles PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
