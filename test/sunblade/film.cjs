// MERIDIAN SUNBLADE. Nagranie rzeczywistego gameplayu: klatki renderuje sama gra (G.composer), sterowana przez te same wejscia
// (klawisze G.keys, LPM przez F.duel.down/up, klawisz E), bez scen inscenizowanych. Klatki ida strumieniem do FFmpeg (bez zapisu na dysk).
// Przewijanie: kazda klatka wyjsciowa = dtGra sekund gry (1x: 1/24 s, 0.25x: 1/96 s), czyli 0,25x to ta sama rozgrywka policzona drobniej.
// node test/sunblade/film.cjs http://127.0.0.1:4173/ <katalog-wyjsciowy> [--only=nazwa,nazwa] [--frames=N (limit klatek na segment, do prob)] [--size=960x540]
'use strict';
const path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process');
const {chromium}=require('playwright');
const address=process.argv[2]||'http://127.0.0.1:4173/',outDir=path.resolve(process.argv[3]||'film');
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d};
const only=(arg('only','')||'').split(',').filter(Boolean),limit=+arg('frames',0),[W,H]=arg('size','960x540').split('x').map(Number);
const FFMPEG=process.env.FFMPEG||'ffmpeg',FPS=24;
fs.mkdirSync(outDir,{recursive:true});
// ---------- segmenty: {name, caption, speed(1|.25), frames, setup(), frame(i)} wykonywane w stronie ----------
const SEG=[];
const seg=(name,caption,speed,seconds,setup,frame)=>SEG.push({name,caption,speed,frames:Math.round(seconds*FPS),setup,frame});
const PRE=`
 const {S,H,keys,THREE:T,camera:c}=G,W=F.W;
 const tick=(dt)=>{S.hp=100;H.inv=9;__M.update(dt);G.camera.updateMatrixWorld(true)};
 const clearKeys=()=>{keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=keys.ShiftLeft=keys.ControlLeft=keys.Space=false;S.aim=false};
 const tap=()=>{S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;F.duel.up()};
 const press=()=>{S.lmbDown=S.lmb=true;F.duel.down()},release=()=>{S.lmb=false;F.duel.up()};
 const sideCam=(d=10,h=4,front=0)=>{const target=H.pos.clone().addScaledVector(G.up,h);c.position.copy(target).addScaledVector(front===2?G.fwd:G.right,front===1?d:front===2?-d:d);if(front===1)c.position.copy(target).addScaledVector(G.fwd,d);c.up.copy(G.up);c.lookAt(target);c.updateMatrixWorld();F.sky()};
`;
const ground=`F.life.travel(0);for(let i=0;i<440;i++)__M.update(1/60);W.wpn=0;W.cd=0;`;
for(const [name,keysSet,label] of [['chod',{ControlLeft:1,KeyW:1},'CHOD'],['bieg',{KeyW:1},'BIEG'],['sprint',{KeyW:1,ShiftLeft:1},'SPRINT']])
 for(const [view,vi] of [['przod',1],['bok',0],['tyl',2]])
  seg(`gait-${name}-${view}`,`${label} / widok: ${view}  (1x)`,1,2,`${PRE}${ground}clearKeys();Object.assign(keys,${JSON.stringify(keysSet)});for(let i=0;i<40;i++)tick(1/60);`,
   `${PRE}const vi=${vi};tick(1/24);if(vi===0)sideCam(11,4,0);else if(vi===1)sideCam(12,4,1);else{const target=H.pos.clone().addScaledVector(G.up,4);c.position.copy(target).addScaledVector(G.fwd,-12);c.up.copy(G.up);c.lookAt(target);c.updateMatrixWorld();F.sky()}`);
const comboPlan={ // sekwencje wejsc w sekundach gry od startu segmentu
 combo:[[.0,'tap'],[.39,'tap'],[.95,'tap']],
 West:[[.0,'tap'],[.39,'tap'],[.95,'A+tap']],
 East:[[.0,'tap'],[.39,'tap'],[.95,'D+tap']],
 Fall:[[.0,'tap'],[.39,'tap'],[.95,'W+tap']],
 Nova:[[.0,'tap'],[.39,'tap'],[.95,'press'],[2.2,'release']],
 Arc:[[.0,'tap'],[.39,'tap'],[.95,'aim+tap']]
};
const comboFrame=(plan,len,side)=>`${PRE}const plan=${JSON.stringify(plan)};const dt=window.__dt;window.__t=(window.__t||0);
 for(const [t,a] of plan){if(!window.__done[a+t]&&window.__t>=t){window.__done[a+t]=1;
  keys.KeyA=a.startsWith('A+');keys.KeyD=a.startsWith('D+');keys.KeyW=a.startsWith('W+');if(a.startsWith('aim')){S.aim=true;W.wpn=0}
  if(a.endsWith('tap'))tap();else if(a==='press')press();else if(a==='release')release();
  window.__rel=window.__t+.25}}
 if(window.__rel&&window.__t>window.__rel){keys.KeyA=keys.KeyD=keys.KeyW=false;S.aim=false;window.__rel=0}
 let n=Math.max(1,Math.round(dt/(1/120)));for(let i=0;i<n;i++)tick(dt/n);window.__t+=dt;${side?'sideCam(11,4,0)':''}`;
const desert=`meridianProbe.land(60);W.wpn=0;W.cd=0;`;
const comboSetup=`${PRE}${desert}clearKeys();for(let i=0;i<110;i++)tick(1/60);window.__t=0;window.__done={};window.__rel=0;W.wpn=0;W.cd=0;`;
for(const [name,cap,len] of [['combo','Pelne combo: Swit, Zenit, Korona',2.2],['West','Finisher: Zachod (A + LPM)',2.2],['East','Finisher: Wschod (D + LPM)',2.2],['Fall','Finisher: Przesilenie (W + LPM)',2.2],['Nova','Supernowa: ladowanie i wystrzal',3.8],['Arc','Salwa trzech ostrzy (PPM + LPM)',2.2]])
 for(const sp of [1,.25]){
  const plan=comboPlan[name];
  seg(`${name}-${sp===1?'1x':'025x'}`,`${cap}  (${sp===1?'1x':'0,25x'})`,sp,len/(sp===1?1:.25)*(sp===1?1:1)*1,
   `${comboSetup.replace('const {S','const {S')}window.__dt=${sp===1?'1/24':'1/96'};`,
   comboFrame(plan,len,false));
 }
seg('combo-025x-profil','Pelne combo, widok z boku  (0,25x)',.25,2.2/.25,`${comboSetup}window.__dt=1/96;`,comboFrame(comboPlan.combo,2.2,true));
seg('postawa','Postawa po walce (opuszczona garda)  (1x)',1,4,`${comboSetup}window.__dt=1/24;`,
 `${PRE}const dt=1/24;if(window.__t<1.6){const plan=[[0,'tap'],[.39,'tap'],[.95,'tap']];for(const [t,a] of plan)if(!window.__done[a+t]&&window.__t>=t){window.__done[a+t]=1;tap()}}tick(dt);window.__t+=dt;sideCam(11,4,0)`);
// Lot / planety / konstrukcje: gra sama prowadzi kamere (widok trzeciej osoby)
seg('atmosfera','Start z planety i wyjscie z atmosfery  (1x)',1,9,
 `${PRE}clearKeys();{const b=F.planets.find(x=>x.n==='PIASKOWA');meridianProbe.land(60);for(let i=0;i<30;i++)tick(1/60);window.__go=0;}`,
 `${PRE}const dt=1/24;if(window.__go===0){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));window.__go=1}tick(dt);`);
seg('skok','Skok z impetem i powstaly krater  (1x)',1,11,
 `${PRE}clearKeys();return (async()=>{const {ground}=await import('./motion/terra.js');const b=F.planets.find(x=>x.n==='PIASKOWA');
  const n=new T.Vector3(Math.sin(.61),.9,-Math.cos(.61)).normalize(),t=new T.Vector3().crossVectors(n,new T.Vector3(0,0,1)).normalize(),rt=new T.Vector3().crossVectors(n,t).normalize();
  if(b.reference){b.mesh.geometry.dispose();b.mesh.geometry=b.reference;b.reference=null}b.pits=[];F.depart=null;const rad=ground(b,n,F.tH);
  H.pos.copy(b.ctr).addScaledVector(n,rad+150);H.spd=0;H.gv.copy(n).multiplyScalar(-102);H.boost=0;S.hover=true;F.landed=null;F.lift=0;F.windup=0;F.megaT=0;
  H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(rt,n,t));window.__go=0;window.__w=0;window.__n=n;window.__b=b;window.__rad=rad;window.__T=0})()`,
 `${PRE}const dt=1/24;tick(dt);window.__T+=dt;if(F.landed&&window.__go===0){window.__w+=dt;if(window.__w>1.3){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));window.__go=1;window.__crater=H.pos.clone();window.__launchT=window.__T}}
  if(window.__go===1&&window.__T-window.__launchT>3.4){const k=Math.min(1,(window.__T-window.__launchT-3.4)/1.2),e=k*k*(3-2*k),base=window.__crater;
   const side=new T.Vector3().crossVectors(window.__n,new T.Vector3(0,0,1)).normalize();const from=c.position.clone(),to=base.clone().addScaledVector(window.__n,70).addScaledVector(side,90);
   c.position.lerpVectors(from,to,e);c.up.copy(window.__n);c.lookAt(base);c.updateMatrixWorld();F.sky()}`);
seg('planeta','Rozciecie planety falą Supernowej  (1x)',1,11,
 `${PRE}clearKeys();{const b=F.planets.find(x=>x.n==='LODOWA');b.cutT=0;const n=new T.Vector3(0,1,0);H.pos.copy(b.ctr).addScaledVector(n,b.R*1.02+150);H.gv.set(0,0,0);H.spd=0;S.hover=true;F.landed=null;H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),n.clone(),new T.Vector3(0,0,1)));W.wpn=0;W.cd=0;for(let i=0;i<60;i++)tick(1/60);window.__go=0;window.__P=H.pos.clone();window.__b=b}`,
 `${PRE}const dt=1/24;if(window.__go===0){F.duel.start('Nova');window.__go=1}H.pos.copy(window.__P);H.gv.set(0,0,0);H.spd=0;tick(dt);if(window.__go===1){c.position.copy(window.__b.ctr).add(new T.Vector3(window.__b.R*.9,window.__b.R*1.3,window.__b.R*1.9));c.up.set(0,1,0);c.lookAt(window.__b.ctr);c.updateMatrixWorld();F.sky()}`);
for(const nm of ['Stacja pierscieniowa','Brama'])
 seg(nm==='Brama'?'brama':'stacja',nm==='Brama'?'Zniszczenie prawdziwej bramy (miecz)  (1x)':'Zniszczenie prawdziwej stacji (miecz)  (1x)',1,11,
  `${PRE}clearKeys();{const o=F.solids.objects.find(x=>x.name===${JSON.stringify(nm)});window.__o=o;o.dead=0;o.m.visible=true;o.hp=o.max;const en=F.cosmos.ents.find(e=>e.solid===o);const pt=o.parts[Math.floor(o.parts.length/2)].c.clone();
   const axis=new T.Vector3(0,0,1).applyQuaternion(o.m.quaternion);H.pos.copy(pt).addScaledVector(axis,-120);H.gv.set(0,0,0);H.spd=0;S.hover=true;F.landed=null;
   H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),axis.clone().negate(),new T.Vector3(0,1,0)));W.wpn=0;W.cd=0;for(let i=0;i<90;i++)tick(1/60);window.__P=H.pos.clone();window.__pt=pt;window.__axis=axis.clone().normalize();window.__side=new T.Vector3().crossVectors(window.__axis,new T.Vector3(0,1,0)).normalize();window.__t=0;window.__n=0;window.__dT=undefined}`,
  `${PRE}const dt=1/24;H.pos.copy(window.__P);H.gv.set(0,0,0);H.spd=0;if(window.__o.dead<=0&&window.__t>=window.__n*.52){window.__n++;W.cd=0;tap()}tick(dt);window.__t+=dt;{if(window.__o.dead>0&&window.__dT===undefined)window.__dT=window.__t;const k=window.__dT===undefined?0:Math.min(1,(window.__t-window.__dT)/3.2),e=k*k*(3-2*k),R=window.__o.name==='Brama'?2600:1900;
   const hp=window.__P.clone().addScaledVector(window.__axis,30),tgt=hp.clone().lerp(window.__pt,e),dist=50+(R-50)*e;
   c.position.copy(tgt).addScaledVector(window.__side,dist*.85).addScaledVector(window.__axis,-dist*.35).add(new T.Vector3(0,dist*.22,0));c.up.set(0,1,0);c.lookAt(tgt);c.updateMatrixWorld();F.sky()}`);
// ---------- wykonanie ----------
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:W,height:H}});page.setDefaultTimeout(180000);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await page.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;window.__NOREN=true});
 await page.goto(new URL('?test=1',address).href,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await page.evaluate(()=>window.__M.startFree());
 await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await page.waitForFunction(()=>F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0,null,{timeout:120000}).catch(()=>{});
 await page.evaluate(()=>{for(let i=0;i<6;i++)__M.update(1/60);window.meridianProbe=window.meridianProbe||{};
  const {S,H,THREE:T}=G;window.meridianProbe.land=hz=>{const b=F.planets.find(b=>b.n==='PIASKOWA'),n=G.sunDir.clone().normalize(); // punkt poludnia: normalna powierzchni = kierunek slonca
  F.duel.cancel();S.over=false;S.hp=100;F.talk=null;F.swim=false;F.depart=null;F.windup=0;if(F.landed!==b)F.landed=null;S.hover=true;H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;H.boost=0;H.q.setFromUnitVectors(new T.Vector3(0,1,0),n);for(let i=0;i<5*hz&&F.landed!==b;i++)__M.update(1/hz);for(let i=0;i<hz;i++)__M.update(1/hz);if(F.landed!==b)throw Error('ladowanie nie powiodlo sie '+JSON.stringify([F.landed?.n,F.alt,S.over,F.swim,b.cutT,b.absT,H.pos.toArray().map(Math.round),b.ctr.toArray().map(Math.round),b.R,F.tH(b,n)]));}});
 const made=[];
 for(const s of SEG){
  if(only.length&&!only.some(o=>s.name.startsWith(o)))continue;
  const file=path.join(outDir,s.name+'.mp4');
  const ff=spawn(FFMPEG,['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','veryfast',file],{stdio:['pipe','inherit','inherit']});
  const done=new Promise(r=>ff.on('close',r));
  await page.evaluate(new Function(s.setup));
  const n=limit?Math.min(limit,s.frames):s.frames,t0=Date.now();
  for(let i=0;i<n;i++){
   const jpg=await page.evaluate(([frameSrc,caption,speed])=>{
    new Function(frameSrc)();G.composer.render();const src=G.renderer.domElement;
    const cv=window.__cv||(window.__cv=document.createElement('canvas'));cv.width=src.width;cv.height=src.height;const x=cv.getContext('2d');x.drawImage(src,0,0);
    x.font='600 '+Math.round(cv.height/26)+'px system-ui';x.fillStyle='rgba(8,10,20,.62)';const m=x.measureText(caption).width;x.fillRect(14,cv.height-cv.height/12-4,m+28,cv.height/16);x.fillStyle='#ffe9ac';x.fillText(caption,28,cv.height-cv.height/12+cv.height/34);
    return cv.toDataURL('image/jpeg',.88).split(',')[1]},[s.frame,s.caption,s.speed]);
   ff.stdin.write(Buffer.from(jpg,'base64'));
  }
  ff.stdin.end();await done;made.push(file);console.log('gotowe',s.name,n,'klatek',((Date.now()-t0)/1000).toFixed(0)+'s');
 }
 if(errors.length)console.log('bledy strony:',[...new Set(errors)].slice(0,5));
 await browser.close();
 if(!only.length||arg('concat','')){ // sklej w jeden film
  const list=path.join(outDir,'lista.txt');fs.writeFileSync(list,made.map(f=>`file '${f.replace(/\\/g,'/')}'`).join('\n'));
  await new Promise(r=>spawn(FFMPEG,['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',path.join(outDir,'MERIDIAN-Sunblade-gameplay.mp4')],{stdio:'inherit'}).on('close',r));
  console.log('film:',path.join(outDir,'MERIDIAN-Sunblade-gameplay.mp4'));
 }
})().catch(e=>{console.error(e);process.exit(1)});
