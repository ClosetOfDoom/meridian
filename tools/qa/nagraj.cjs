'use strict';
/* Nagranie odbiorcze w CZASIE RZECZYWISTYM: gra chodzi własną pętlą requestAnimationFrame, a przeglądarka nagrywa swoją kartę (getDisplayMedia + MediaRecorder,
   HUD i efekty dźwiękowe razem). Przycięcia zostają na filmie; jedno ciągłe ujęcie na scenę, bez montażu. Bohaterem steruje bot zdarzeniami klawiszy i myszy.
   Każde ułatwienie sceny (teleport startowy, punkty poziomu, nietykalność) jest wypisane w dzienniku jako USTAWIENIE.
   node tools/qa/nagraj.cjs <url> <scena> <plik.mp4> [--w 1920 --h 1080] [--mbps 24] [--bez-filmu]   sceny: tools/qa/sceny-odbior.cjs
   Obok filmu powstaje <plik>.json: dziennik zdarzeń, czasy klatek (p50/p95/p99/max), klatki > 50 ms z chwilą na filmie, błędy strony. */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');const {open}=require('../../test/chronicle/gracz.cjs');
const SC=require(process.env.SCENY||'./sceny-odbior.cjs');
const [url,name,out]=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},film=!process.argv.includes('--bez-filmu');
const sc=SC[name];if(!sc){console.error('sceny: '+Object.keys(SC).join(', '));process.exit(1)}
const limit=setTimeout(()=>{console.error('LIMIT CZASU');process.exit(3)},(+opt('limit',420))*1000);
(async()=>{const W=+opt('w',1920),h=+opt('h',1080),log=[];
 const s=await open(url,{render:true,rt:true,inv:false,w:W,h,rng:+opt('rng',7),args:['--auto-accept-this-tab-capture','--autoplay-policy=no-user-gesture-required','--disable-renderer-backgrounding','--disable-background-timer-throttling'],seed:sc.zapis}),p=s.p;p.setDefaultTimeout(180000);
 await p.exposeFunction('__say',(t,x)=>{const r={t:+t.toFixed(2),...x};log.push(r);console.log(r.t.toFixed(1).padStart(6)+' s  '+(r.m||'')+(r.d!==undefined?'  '+JSON.stringify(r.d):''))});
 let raw=null,tmp=null;const shots=path.join(path.dirname(path.resolve(out)),'kadry');
 await p.exposeFunction('__chunk',b=>{raw.write(Buffer.from(b,'base64'))});
 const mom=[];await p.exposeFunction('__kadr',async(n,t)=>{if(film){mom.push([n,t]);return}/* zrzut ekranu zatrzymuje grę na 0,1–0,8 s: podczas filmu kadry wycina z niego ffmpeg */fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,n+'.jpg'),type:'jpeg',quality:92})});
 await p.evaluate(()=>{const {H,S,THREE:T,camera}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const R=window.R={t0:0,on:false,iv:[],long:[],V,speed:1};let prev=0;
  // zegar gry: przy speed=1 dokładnie czas przeglądarki; mniejszy = zwolnione tempo (tylko sceny, które to ogłaszają)
  let vt=performance.now(),pt=vt;const gf=__M.frame;R.loop=t=>{vt+=(t-pt)*R.speed;pt=t;gf(vt)};
  const cr=G.composer.render;R.cam=null;G.composer.render=function(...a){if(R.cam){const p0=camera.position.clone(),q0=camera.quaternion.clone(),f0=camera.fov;R.cam(camera);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);try{return cr.apply(this,a)}finally{camera.position.copy(p0);camera.quaternion.copy(q0);camera.fov=f0;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)}}return cr.apply(this,a)};
  G.renderer.setAnimationLoop(t=>{if(prev&&R.on){const d=t-prev;R.iv.push(d);if(d>50)R.long.push([+((t-R.t0)/1000).toFixed(2),Math.round(d)])}prev=t;R.loop(t)});
  const now=()=>R.on?(performance.now()-R.t0)/1000:0;R.now=now;
  R.say=(m,d)=>__say(now(),{m,d});R.kadr=n=>__kadr(n,(performance.now()-(window.__f0||0))/1000);
  R.step=(k=1)=>new Promise(r=>{const f=()=>--k<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)});
  let ft=0;const hz=()=>{const n=performance.now(),d=ft?Math.min(3,(n-ft)/(1000/60)):1;ft=n;return d};
  // f(ułamek 60 Hz) co klatkę: siła ruchu myszy nie zależy od liczby klatek
  R.sec=async(t,f)=>{const e=performance.now()+t*1000;ft=0;while(performance.now()<e){const k=hz();f?.(k);await R.step()}};
  R.until=async(c,t,f)=>{const e=performance.now()+t*1000;ft=0;while(performance.now()<e){if(c())return true;const k=hz();f?.(k);await R.step()}return !!c()};
  const held=new Set();R.hold=(...k)=>{for(const c of held)if(!k.includes(c)){B.up(c);held.delete(c)}for(const c of k)if(!held.has(c)){B.down(c);held.add(c)}};
  R.dist=q=>H.pos.distanceTo(q);
  R.aim=(get,k=.12,m=.05)=>{const v=get().clone().applyMatrix4(camera.matrixWorldInverse),s=.0021*(S.aim?.55:1),c=x=>Math.max(-m,Math.min(m,x*k))/s;B.mouse(c(Math.atan2(v.x,-v.z)),-c(Math.atan2(v.y,Math.hypot(v.x,v.z))))};
  R.turn=(to,k=.08)=>B.turn(to,k);R.wheel=k=>document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:k*100,bubbles:true,cancelable:true}));
  R.click=async(b=0,ms=50)=>{B.btn(b,true);await R.sec(ms/1000);B.btn(b,false)};R.tap=async(k,ms=60)=>{B.down(k);await R.sec(ms/1000);B.up(k)};
  R.at=(b,d,k=1)=>b.ctr.clone().addScaledVector(d.clone().normalize(),b.R*k);
  R.place=(pos,look,hover=true)=>{F.landed=null;H.pos.copy(pos);H.gv.setScalar(0);H.spd=0;S.hover=hover;H.q.setFromUnitVectors(V(0,0,1),look.clone().sub(pos).normalize())};
  R.world=async n=>{for(let k=0;k<6&&F.landed?.n!==n;k++){await R.until(()=>!F.life.trip,20);B.key('KeyJ');await R.sec(.3);await R.until(()=>!F.life.trip&&F.landed,25)}await R.until(()=>F.life.zone?.people?.length,30);return F.landed?.n};
  // dojście jak u gracza: gdy coś blokuje drogę (płot, murek), krótki skok, a potem obejście bokiem
  R.go=async(get,stop,t,run=40)=>{let p=H.pos.clone(),pt=performance.now(),n=0,side=0;const ok=await R.until(()=>R.dist(get())<stop,t,k=>{const now=performance.now();if(now-pt>450){if(H.pos.distanceTo(p)<4&&now>side){n++;if(n%3)B.key('Space');else side=now+900}p=H.pos.clone();pt=now}R.hold('KeyW',...(R.dist(get())>run?['ShiftLeft']:[]),...(now<side?['KeyD']:[]));B.turn(get(),.06*k)});R.hold();return ok};
  R.foes=()=>(F.life.zone?.people||[]).filter(o=>o.hostile&&!o.person&&o.hp>0&&o.world).sort((a,b)=>R.dist(a.world)-R.dist(b.world));
  R.P=n=>F.planets.find(b=>b.n===n&&!b.made)});
 await p.waitForFunction(()=>!F.warm||F.warm.ready!=null,null,{timeout:60000}).catch(()=>{});await p.waitForTimeout(4000);
 await p.evaluate('('+sc.przygotuj.toString()+')()');await p.waitForTimeout(1200);
 if(film){fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});tmp=path.resolve(out).replace(/\.mp4$/,'.surowe.webm');raw=fs.createWriteStream(tmp);
  const c=await p.context().newCDPSession(p);const r=await c.send('Runtime.evaluate',{userGesture:true,awaitPromise:true,expression:`(async()=>{const st=await navigator.mediaDevices.getDisplayMedia({video:{width:${W},height:${h},frameRate:60},audio:true,preferCurrentTab:true});
   const mt=['video/mp4;codecs=avc1.640033,mp4a.40.2','video/webm;codecs=h264,opus','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));const mr=window.__mr=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:${+opt('mbps',24)*1e6}});const cz=[];
   /* w trakcie filmu dane tylko zbierają się w pamięci; przesyłanie do Node w trakcie gry dawało przycięcia po ok. 200 ms */mr.ondataavailable=e=>cz.push(e.data);window.__stop=()=>new Promise(r=>{mr.onstop=async()=>{const all=new Blob(cz),N=3<<20;for(let i=0;i<all.size;i+=N)await new Promise(k=>{const f=new FileReader();f.onload=()=>__chunk(f.result.split(';base64,')[1]||'').then(k);f.readAsDataURL(all.slice(i,i+N))});r()};mr.stop()});await new Promise(r=>{mr.onstart=()=>{window.__f0=performance.now();r()};mr.start(1000)});const v=st.getVideoTracks()[0].getSettings();return mt+' '+v.width+'x'+v.height+'@'+v.frameRate+' dzwiek '+st.getAudioTracks().length})()`});
  console.log('nagrywanie:',r.result.value||JSON.stringify(r.exceptionDetails).slice(0,400));if(!r.result.value)throw Error('brak nagrywania')}
 const w=await p.evaluate('(async()=>{R.t0=performance.now();R.on=true;try{return await ('+sc.graj.toString()+')()}finally{R.on=false;R.hold();for(const k of [0,1,2])B.btn(k,false)}})()').catch(e=>{console.error('SCENA: '+e.message);return {blad:e.message}});
 const m=await p.evaluate(()=>{const a=[...R.iv].sort((x,y)=>x-y),q=k=>+(a[Math.min(a.length-1,Math.ceil(k*a.length)-1)]||0).toFixed(1);return {klatek:a.length,fps:+(1000*a.length/a.reduce((s,x)=>s+x,0)).toFixed(1),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),powyzej50ms:R.long,gpu:(()=>{const g=G.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()}});
 if(film){await p.evaluate(()=>__stop());await new Promise(r=>raw.end(r));await new Promise((ok,no)=>{const f=spawn('ffmpeg',['-y','-loglevel','error','-i',tmp,'-map','0:v','-map','0:a?','-r','60','-c:v','libx264','-preset','medium','-crf','20','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',out],{stdio:'inherit'});f.on('close',c=>c?no(Error('ffmpeg '+c)):ok())});fs.unlinkSync(tmp);fs.mkdirSync(shots,{recursive:true});for(const [n,t] of mom)await new Promise(ok=>spawn('ffmpeg',['-y','-loglevel','error','-ss',t.toFixed(2),'-i',out,'-frames:v','1','-q:v','2',path.join(shots,n+'.jpg')],{stdio:'inherit'}).on('close',ok))}
 console.log(JSON.stringify({wynik:w,...m}),s.errors.length?'BŁĘDY '+s.errors.slice(0,5).join(' | '):'0 błędów strony');
 fs.writeFileSync(path.resolve(out).replace(/\.mp4$/,'.json'),JSON.stringify({scena:name,opis:sc.opis,ulatwienia:sc.ulatwienia,wynik:w,...m,dziennik:log,bledy:s.errors},null,1));clearTimeout(limit);await s.close();process.exit(s.errors.length||w?.blad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
