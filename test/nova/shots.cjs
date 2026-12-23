// MERIDIAN NOVA: arkusze klatek walki z kamery gry (renderuje sama gra: G.composer), bez zapisu klatek pośrednich.
// Każdy scenariusz składa N klatek w jeden JPG (siatka) w przeglądarce i zapisuje tylko arkusz.
// node test/nova/shots.cjs http://127.0.0.1:4173/ <katalog> [--only=a,b] [--size=960x540] [--tile=320]
'use strict';
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['127.0.0.1','localhost'].includes(address.hostname))throw Error('Local server only');
const outDir=path.resolve(process.argv[3]||'shots');
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d};
const camOverride=arg('cam','');const atOverride=arg('at','');const colsOverride=+arg('cols',0);const nearD=+arg('dist',16);const only=arg('only','').split(',').filter(Boolean),[VW,VH]=arg('size','960x540').split('x').map(Number),TILE=+arg('tile',320);
fs.mkdirSync(outDir,{recursive:true});

// Pomocnicze w stronie: tick, wejścia, kamery, zrzut do siatki
const PRE=`
const {S,H,keys,THREE:T,camera:c}=G,W=F.W;
window.__shot=window.__shot||{};const Z=window.__shot;
Z.tick=(dt)=>{S.hp=100;H.inv=9;__M.update(dt);c.updateMatrixWorld(true)};
Z.run=(sec,hz=120)=>{const n=Math.max(1,Math.round(sec*hz));for(let i=0;i<n;i++)Z.tick(sec/n)};
Z.clear=()=>{for(const k of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ControlLeft','Space'])keys[k]=false;S.aim=false};
Z.tap=()=>{S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;S.lmbUp=true;F.duel.up()};
Z.press=()=>{S.lmbDown=S.lmb=true};Z.release=()=>{S.lmb=false;S.lmbUp=true};
Z.land=(name='PIASKOWA',dir=[0,1,0])=>{const b=F.planets.find(b=>b.n===name);const n=new T.Vector3(...dir).normalize();
 H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;H.boost=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 Z.run(1.2,60);if(F.landed!==b)throw Error('brak ladowania');W.wpn=0;W.cd=0};
Z.side=(d=12,h=4)=>{const tg=H.pos.clone().addScaledVector(G.up,h);c.position.copy(tg).addScaledVector(G.right,d);c.up.copy(G.up);c.lookAt(tg);c.updateMatrixWorld(true)};
Z.near=(d=16,h=5,sd=5)=>{const tg=H.pos.clone().addScaledVector(G.up,h*.6);c.position.copy(H.pos).addScaledVector(G.fwd,-d).addScaledVector(G.up,h).addScaledVector(G.right,sd);c.up.copy(G.up);c.lookAt(tg);c.updateMatrixWorld(true)};
Z.grid=(n,cols)=>{const rows=Math.ceil(n/cols),w=${TILE},h=Math.round(${TILE}*${VH}/${VW});const cv=document.createElement('canvas');cv.width=w*cols;cv.height=h*rows;
 const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height);Z.cv=cv;Z.x=x;Z.i=0;Z.cols=cols;Z.w=w;Z.h=h};
Z.snap=(label)=>{if(window.__NOTRAIL&&F.nova)F.nova.trail.mesh.visible=false;G.composer.render();const i=Z.i++,w=Z.w,h=Z.h,cx=i%Z.cols*w,cy=Math.floor(i/Z.cols)*h;Z.x.drawImage(G.renderer.domElement,cx,cy,w,h);
 Z.x.fillStyle='#000a';Z.x.fillRect(cx,cy,w,15);Z.x.fillStyle='#ffd';Z.x.font='11px monospace';Z.x.fillText(label,cx+3,cy+11)};
Z.out=()=>Z.cv.toDataURL('image/jpeg',.82);
`;
// Scenariusze: setup + plan (czas gry od startu, zdarzenie) + klatki (czasy zrzutów)
const SC={};
const frames=(t0,t1,n)=>Array.from({length:n},(_,i)=>+(t0+(t1-t0)*i/(n-1)).toFixed(4));
function sc(name,setup,plan,shots,cols=4,cam=''){SC[name]={setup,plan,shots,cols,cam}}
// combo naziemne: Świt, Zenit, Korona (1x: co 0,1 s; 0,25x: co 0,025 s w oknie pierwszego cięcia)
sc('combo-1x',`Z.land();Z.clear();Z.run(.6,60);`,[[0,'tap'],[.39,'tap'],[.95,'tap']],frames(0,2.3,16),4);
sc('combo-025x',`Z.land();Z.clear();Z.run(.6,60);`,[[0,'tap']],frames(.12,.5,16),4);
sc('combo-bok',`Z.land();Z.clear();Z.run(.6,60);`,[[0,'tap'],[.39,'tap'],[.95,'tap']],frames(0,2.3,16),4,'side');
sc('postawa',`Z.land();Z.clear();Z.run(.6,60);`,[[0,'tap'],[.39,'tap'],[.95,'tap']],frames(1.6,4.6,12),4,'side');
// szybki lot: cięcie w sprincie (ślady za bohaterem)
sc('lot-1x',`Z.clear();{const b=F.planets[0];H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+5200));H.gv.setScalar(0);H.q.setFromAxisAngle(new T.Vector3(0,1,0),0);keys.KeyW=true;keys.ShiftLeft=true;Z.run(2.5,60)}`,
 [[0,'tap'],[.39,'tap'],[.95,'tap']],frames(0,1.5,12),4);
sc('lot-025x',`Z.clear();{const b=F.planets[0];H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+5200));H.gv.setScalar(0);H.q.setFromAxisAngle(new T.Vector3(0,1,0),0);keys.KeyW=true;keys.ShiftLeft=true;Z.run(2.5,60)}`,
 [[0,'tap']],frames(.14,.5,12),4);
// naładowane cięcie na ziemi: ładowanie i wyzwolenie (combo do Korony, potem trzymanie)
sc('charged-ground',`Z.land();Z.clear();Z.run(.6,60);`,[[0,'tap'],[.39,'tap'],[.95,'press'],[2.1,'release']],frames(1.0,2.9,16),4);
// naładowane cięcie w planetę z kosmosu (jak test/nova/charged)
sc('charged-planet',`Z.clear();{const b=F.planets[0];W.wpn=0;H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+6859));H.gv.setScalar(0);H.spd=130;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);Z.run(.4,60)}`,
 [[0,'tap'],[.39,'tap'],[.95,'press'],[2.1,'release']],[1.2,1.8,2.15,2.3,2.5,2.8,3.2,3.8,4.6,5.6,6.6,8.0],4);
// naładowane cięcie pionowe (W przy puszczeniu) wycelowane obok środka planety: płaszczyzna cięcia z miejsca trafienia
sc('charged-planet-off',`Z.clear();{const b=F.planets[0];W.wpn=0;H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+6859));H.gv.setScalar(0);H.spd=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI+0.95);Z.run(.4,60)}`,
 [[0,'tap'],[.39,'tap'],[.95,'press'],[2.08,'W'],[2.1,'release'],[2.2,'w']],[2.3,3.2,3.9,4.4,5.0,5.6],3);
// rozłam widziany z daleka: bezpośrednie F.cleave z płaszczyzną przesuniętą o 0,45 R (stara wersja ignoruje przesunięcie: przez środek)
sc('cleave-view',`Z.clear();{const b=F.planets.find(b=>b.n==='LODOWA');window.__pb=b;W.wpn=0;H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R*3.5));H.gv.setScalar(0);H.spd=0;Z.run(.3,60);
 F.cleave(b,new T.Vector3(1,0,0),new T.Vector3(0,1,0),b.R*.45)}`,[],[.4,1.2,2.2,3.2,4.0,4.8],3,'planet');
// fala Supernowej w pustej przestrzeni, kamera obok fali
sc('nova-wave',`Z.clear();{W.wpn=0;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;Z.run(.4,60)}`,
 [[0,'tap'],[.39,'tap'],[.95,'press'],[2.1,'release']],[2.2,2.28,2.36,2.5,2.7,3.0],3,'wave');
// uderzenia materiałowe: ten sam punkt przed bohaterem, kolejno 9 materiałów (klatka 0,14 s po kontakcie)
sc('impacts',`Z.clear();H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;Z.run(.3,60);window.__mats=F.nova.hits.materials;window.__mi=0;`,[],[],3,'imp');
// promień (Cosmic Bolt) z celowaniem
sc('beam',`Z.land();Z.clear();Z.run(.6,60);W.wpn=2;W.cd=0;`,[[0,'aim'],[.1,'press'],[1.3,'release'],[3.2,'unaim']],frames(.2,3.0,12),4);
// łuk
sc('bow',`Z.land();Z.clear();Z.run(.6,60);W.wpn=1;W.cd=0;`,[[0,'aim'],[.1,'press'],[1.6,'release'],[2.6,'unaim']],frames(.2,2.6,12),4);

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
 const errors=[];
 try{
  for(const [name,s0] of Object.entries(SC)){let s=camOverride?{...s0,cam:camOverride}:s0;if(atOverride)s={...s,shots:atOverride.split(',').map(Number)};if(colsOverride)s={...s,cols:colsOverride};
   if(only.length&&!only.includes(name))continue;
   const p=await browser.newPage({viewport:{width:VW,height:VH}});p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(name+': '+e.message);console.error('pageerror',e.message)});
   p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text())){errors.push(name+': '+m.text().slice(0,200));console.error(m.text().slice(0,200))}});
   if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
   await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
   const u=new URL(address);u.searchParams.set('test','1');
   await p.goto(u.href,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
   await p.evaluate(()=>window.__M.startFree());
   await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
   await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.props,null,{timeout:90000});
   const t0=Date.now();if(arg('impT',''))await p.evaluate(v=>{window.__impT=v},+arg('impT',''));if(arg('notrail',''))await p.evaluate(()=>{window.__NOTRAIL=1});if(arg('nohs',''))await p.evaluate(()=>{const f=F.nova.contact;F.nova.contact=(m,p,d,o={})=>f(m,p,d,{...o,stop:false})});
   const res=await p.evaluate(`(()=>{${PRE}
    ${s.setup}
    const plan=${JSON.stringify(s.plan)},shots=${JSON.stringify(s.shots)};
    if(name==='impacts'){const mats=window.__mats;Z.grid(mats.length,3);const up=G.up.clone(),f=G.fwd.clone(),p=H.pos.clone().addScaledVector(f,14).addScaledVector(up,4);
     for(const m of mats){F.nova.vfx.clear();F.nova.contact(m,p,f.clone().negate().addScaledVector(up,-.3).normalize(),{now:true,stop:false});for(let i=0;i<+(window.__impT||22);i++)Z.tick(1/240);
      const tg=p.clone();c.position.copy(tg).addScaledVector(G.right,11).addScaledVector(up,2).addScaledVector(f,-3);c.up.copy(up);c.lookAt(tg);c.updateMatrixWorld(true);Z.snap(m)}
     return {img:Z.out(),cost:0,calls:G.renderer.info.render.calls,tris:0,nova:F.nova.hits.counts}}
    Z.grid(shots.length,${s.cols});let t=0,pi=0,si=0;const dt=1/240;const cost=[];
    const act=a=>{if(a==='tap')Z.tap();else if(a==='press')Z.press();else if(a==='release')Z.release();else if(a==='aim')S.aim=true;else if(a==='unaim')S.aim=false;else if(a==='W')keys.KeyW=true;else if(a==='w')keys.KeyW=false};
    while(si<shots.length){
     while(pi<plan.length&&plan[pi][0]<=t+1e-9){act(plan[pi][1]);pi++}
     if(shots[si]<=t+1e-9){${s.cam==='wave'?'{const w=window.__WV[0];if(w){const d=w.dir,sc=w.m.scale.x;c.position.copy(w.m.position).addScaledVector(d,-260*sc).addScaledVector(G.up,120*sc).addScaledVector(G.right,140*sc);c.up.copy(G.up);c.lookAt(w.m.position);c.updateMatrixWorld(true)}}':s.cam==='planet'?'{const b=window.__pb;c.position.copy(b.ctr).add(new T.Vector3(b.R*2.2,b.R*.8,b.R*2.4));c.up.set(0,1,0);c.lookAt(b.ctr);c.updateMatrixWorld(true)}':s.cam==='side'?'Z.side(12,4);':s.cam==='near'?'Z.near('+nearD+','+(nearD*.3)+','+(nearD*.3)+');':''}const a=performance.now();Z.snap(name+' t='+t.toFixed(3)+(W.cK?' cK='+W.cK.toFixed(2):''));cost.push(performance.now()-a);si++;continue}
     Z.tick(dt);t+=dt}
    return {cut:F.planets[0].cutOff!==undefined?Math.round(F.planets[0].cutOff)+'/'+Math.round(F.planets[0].R):null,nova:F.nova?{...F.nova.stats,vfx:F.nova.vfx.stats(),trail:F.nova.trail.count}:null,img:Z.out(),cost:cost.reduce((a,b)=>a+b,0)/cost.length,calls:G.renderer.info.render.calls,tris:G.renderer.info.render.triangles}})()`.replace('const plan','const name='+JSON.stringify(name)+';const plan'));
   fs.writeFileSync(path.join(outDir,name+(camOverride?'-'+camOverride:'')+(arg('tag','')?'-'+arg('tag',''):'')+'.jpg'),Buffer.from(res.img.split(',')[1],'base64'));
   console.log(name,'ok',((Date.now()-t0)/1000).toFixed(1)+'s','render ms/kl',res.cost.toFixed(1),'calls',res.calls,'tris',res.tris,'cut',res.cut,JSON.stringify(res.nova));
   await p.close();
  }
 }finally{await browser.close()}
 if(errors.length){console.error('BLEDY',errors.length);process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1});
