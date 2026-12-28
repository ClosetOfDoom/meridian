'use strict';
/* Kadry zwierząt i drapieżników w prawdziwej grze na dowolnym świecie (composer, światło i pogoda planety).
   node tools/qa/stwory-kadry.cjs http://127.0.0.1:4173/ <katalog> <przedrostek> --swiat LODOWA|ZIELONA|PIASKOWA|NEMEA|SARGA|VELIN [--godz 11] [--pogoda rain] [--only ...] [--wys 1080]
   Drapieżnik: bok, przod, tyl34, 34, glowa, d30, d60, noc, zapowiedz, skok, cios, zblizenie (atak z bliska), seria (klatki walki co 0,1 s), smierc, bieg, lezy.
   Stado: stado (pięć sztuk, kamera na wysokości oczu), staz (widok z góry), pasie, pije, nasluch, ucieczka, lezace, mlode, stadoNoc.
   Najeźdźcy: najzS, najbS i pozostałe o przedrostku naj (z = zbir, b = brutal, g = grupa). Latające: przedrostek lat. Osobniki w rzędzie: rzadStado, rzadWrogi, rzadZbiry, rzadBrutale, rzadLat.
   Każde ujęcie powstaje z zachowania gry (herd.js, foe-mind.js); ustawiane są tylko miejsce, godzina i kamera. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const [url0,out,pre='k']=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]};
const url=new URL(url0);if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('tylko lokalny serwer');url.searchParams.set('test','1');
const only=opt('--only')?.split(','),WORLD=opt('--swiat','LODOWA'),HOUR=+opt('--godz',11),H=+opt('--wys',720);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});let bad=0;
 try{
  const p=await b.newPage({viewport:{width:Math.round(H*16/9),height:H}});p.setDefaultTimeout(240000);
  p.on('pageerror',e=>{bad++;console.error('pageerror',e.stack)});p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text())){bad++;console.error(m.text().slice(0,900))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.cast?.ready&&F.vistaTree?.map);
  console.log(await p.evaluate(([w,hour])=>{
   document.body.insertAdjacentHTML('beforeend','<style>body.nohud>*:not(canvas){visibility:hidden!important}</style>');document.body.classList.add('nohud');
   const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone;window.V3=V;window.Z=Z;
   window.stepG=(n,hz=60)=>{for(let i=0;i<n;i++){G.S.hp=100;H.inv=1e9;__M.update(1/hz)}};
   window.snap=cam=>{const c=G.camera,R=G.renderer,p0=c.position.clone(),q0=c.quaternion.clone(),f0=c.fov,hv=G.heroRoot.visible;if(cam){c.position.copy(cam.p);c.up.copy(cam.up);c.lookAt(cam.t);if(cam.fov){c.fov=cam.fov;c.updateProjectionMatrix()}c.updateMatrixWorld(true);if(cam.solo)G.heroRoot.visible=false;for(const o of Z().people)if(o.rig?.lod&&o.world){const L=o.rig.eng.SP.lods,d=o.world.distanceTo(cam.p),k=d<L[0]?0:d<L[1]?1:2;o.rig.lod.forEach((m,j)=>m.visible=j===k)}}
    G.composer.render();const img=R.domElement.toDataURL('image/jpeg',.92);if(cam){c.position.copy(p0);c.quaternion.copy(q0);c.fov=f0;c.updateProjectionMatrix();G.heroRoot.visible=hv}return img};
   // lądowanie: świat z osadami przez podróż, świat dziki przez zapisane położenie nad lądem
   const k=['NEMEA','SARGA','VELIN'].indexOf(w),W=F.planets;
   if(k>=0)F.life.travel(k);else{const bd=W.find(q=>q.n===w);let n=null;const night=hour>20||hour<5;/* świat bez obrotu: porę wybiera miejsce */for(let i=0;i<6000&&!n;i++){const y=.86-1.2*((i*.618034)%1),a=i*2.4,r=Math.sqrt(1-y*y),v=V(r*Math.cos(a),y,r*Math.sin(a)),sl=v.dot(bd.sun||G.sunDir);if(night?sl>-.35:sl<.55||sl>.85)continue;const h=F.heightAt(bd,v);let flat=true;for(const e of [V(1,0,0),V(0,1,0),V(0,0,1)]){const q=v.clone().addScaledVector(e,34/bd.R).normalize();if(Math.abs(F.heightAt(bd,q)-h)>5)flat=false}if(flat&&h>bd.R*(1.004)&&(!bd.sea||h>bd.sea+12))n=v}
    if(!n)return 'brak miejsca';F.landed=null;H.pos.copy(bd.ctr).addScaledVector(n,F.heightAt(bd,n)+60);H.gv?.setScalar(0);H.spd=0;const q=H.pos.clone().sub(bd.ctr).normalize();H.pos.copy(bd.ctr).addScaledVector(q,F.heightAt(bd,q)+1);F.landed=bd;F.gy=undefined;F.lb=1;F.lp=H.pos.clone();F.lq=H.q.clone();F.hd=V(1,0,0).projectOnPlane(q).normalize();F.ja=F.jv=0;F.jcOn=false;F.swim=0}
   stepG(260,30);F.life.hour?.(hour);stepG(40,30);
   window.put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   window.loc=()=>H.pos.clone().applyMatrix4(Z().frame.clone().invert());const L=loc();window.BX=k>=0?0:L.x;window.BZ=k>=0?100:L.z;window.keep=()=>put(BX,BZ);
   window.hush=()=>{for(const a of Z().sky?.actors||[])a.hostile=false};
   window.only=(q)=>{for(const o of Z().people)if(!o.person&&!q.includes(o)){o.hp=0;o.dth=null}hush()};
   window.foe=(at)=>{const o=Z().people.find(o=>o.hostile&&!o.raid);only([o]);keep();stepG(1);Object.assign(o,{hp:3,x:BX+at[0],z:BZ+at[1],yaw:at[2]??Math.atan2(-at[0],-at[1]),cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0});o.home={x:o.x,z:o.z};o.mind=undefined;return o};
   window.camAt=(o,d,az,el,h=0,fov)=>{const z=Z(),R=new T.Matrix4().extractRotation(z.frame),up=V(0,1,0).applyMatrix4(R),a=o.yaw+az,f=V(Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)).applyMatrix4(R),hb=h>2&&o.rig?.own&&(o.rig.obj.updateMatrixWorld(true),o.rig.obj.getObjectByName('Head').getWorldPosition(V())),c=hb||o.world.clone().addScaledVector(up,h);return {p:c.clone().addScaledVector(f,d),t:c,up,fov,solo:true}};
   // miejsce, kąt: kamera w układzie strefy patrząca na punkt stada
   window.camOn=(x,z,h,d,az,el,fov)=>{const zf=Z().frame,g=Z().people.find(o=>o.gy!==undefined)?.gy||0,b=F.landed,q=V(x,0,z).applyMatrix4(zf).sub(b.ctr).normalize(),t=b.ctr.clone().addScaledVector(q,F.heightAt(b,q)+h),R=new T.Matrix4().extractRotation(zf),up=V(0,1,0).applyMatrix4(R),f=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).applyMatrix4(R);const pos=t.clone().addScaledVector(f,d),n=pos.clone().sub(b.ctr).normalize(),gh=F.heightAt(b,n)+2;if(pos.distanceTo(b.ctr)<gh)pos.copy(b.ctr).addScaledVector(n,gh);return {p:pos,t,up,fov,solo:true}};
   const kinds={};for(const o of Z().people)if(!o.person)kinds[o.rig?.key||'-']=(kinds[o.rig?.key||'-']||0)+1;return JSON.stringify({swiat:F.landed?.n,kinds})
  },[WORLD,HOUR]));
  if(opt('--pogoda'))await p.evaluate(w=>{F.weather.set(w,true);const step=stepG;window.stepG=(n,hz)=>{F.weather.set(w,true);step(n,hz)};stepG(60)},opt('--pogoda')); // clear, rain, storm, blizzard, sandstorm
  if(opt('--sonda'))console.log(JSON.stringify(await p.evaluate(opt('--sonda')),null,1)); // wyrażenie liczone w grze po lądowaniu
  const calm=(n,d,az,el,h,fov)=>p.evaluate(([n,d,az,el,h,fov])=>{const o=foe([24,42,.6]);if(n)Object.defineProperty(o,'pose',{get:()=>null,set(){},configurable:true});for(let i=0;i<90;i++){put(BX,BZ-60);o.fear=0;stepG(1);o.x=BX+24;o.z=BZ+42;o.yaw=.6}stepG(1);const r=snap(camAt(o,d,az,el,h,fov));if(n){delete o.pose;o.pose=null}return r},[n,d,az,el,h,fov]);
  const fight=(want,d=+opt('--d',20),az=1.2,el=.14,at=[4,26])=>p.evaluate(([want,az,el,d,at])=>{const o=foe(at);for(let i=0;i<60*25;i++){keep();if(want==='blisko'&&!o.warn&&o.mind?.act!=='recover'){const l=Math.hypot(o.x-BX,o.z-BZ);if(l>12.5){o.x=BX+(o.x-BX)/l*12;o.z=BZ+(o.z-BZ)/l*12}}stepG(1);const u=o.warn>0?1-o.warn/(o.wind||.95):-1,a=o.mind?.act;if(want==='zapowiedz'?u>.6&&u<.68:want==='skok'?u>.84:want==='cios'?a==='recover':want==='blisko'?u>.93:false)break}return snap(camAt(o,d,az,el))},[want,az,el,d,at]);
  const herd=(act,o={})=>p.evaluate(([act,o])=>{const P=Z().people.filter(q=>!q.person&&!q.hostile&&q.pack),pk=(o.young?P.find(q=>q.id>5&&q.id%4===2):P[0]).pack,m=pk.m;only(m);const cx=BX+(o.x??0),cz=BZ+(o.z??62);pk.x=pk.hx=cx;pk.z=pk.hz=cz;pk.flee=0;m.forEach((q,k)=>Object.assign(q,{hp:3,down:0,fear:0,scare:0,dth:null,x:cx+q.ox*1.1,z:cz+q.oz*1.1,yaw:k*1.9+.5}));
    const far=()=>put(BX,BZ-60);far();if(act==='rest')F.life.hour(o.hour??21);
    const want={graze:'graze',rest:'rest',look:'look'}[act];if(want)for(const q of m)Object.defineProperty(q,'pose',{get:()=>q.stoi?want:null,set(v){q.stoi=v!=null},configurable:true});
    if(act==='drink')for(const q of m)Object.defineProperty(q,'sip',{get:()=>1,set(){},configurable:true}),Object.defineProperty(q,'pose',{get:()=>'graze',set(){},configurable:true});
    for(let i=0;i<(o.n||260);i++){far();if(act==='flee'&&i===200)for(const q of m){q.fear=3;q.fx=cx-30;q.fz=cz-10}pk.x=pk.hx=cx;pk.z=pk.hz=cz;stepG(1)}
    let sx=0,sz=0;for(const q of m){sx+=q.x/m.length;sz+=q.z/m.length}const y=o.young&&m.find(q=>q.id>5&&q.id%4===2);const img=o.solo||y?snap(camAt(y||m[0],o.d||16,o.az||1.1,o.el??.1,0,o.fov)):snap(camOn(sx,sz,2.4,o.d||40,o.az??.4,o.el??.1,o.fov));for(const q of m){delete q.pose;delete q.sip;q.pose=null;q.sip=0}return img},[act,o]);
  const lat=(co,o)=>p.evaluate(([co,o])=>{for(const q of Z().people)if(!q.person){q.hp=0;q.dth=null}const A=Z().sky.actors,a=A.find(q=>q.i===(o.i??3)&&q.hp>0)||A.find(q=>q.hp>0&&q.hostile===(o.i===0));if(!a)return snap(null);
    a.hostile=o.i<2;for(const q of A)if(q!==a)q.hostile=false;put(BX,BZ);let n=co==='siad'?3600:co==='lot'?200:1500,u=0;a.cool=0;if(co==='siad')a.nap=0;
    for(let i=0;i<n;i++){if(i%30===0)keep();stepG(1);
     if(co==='zapowiedz'&&a.mode==='warn'&&a.t>.6)break;if(co==='nur'&&a.mode==='dive'&&a.t>.22)break;if(co==='siad'&&a.sit==='siad'&&++u>90)break;
     if(co==='trafienie'&&i===100)Z().sky.harm(a,1,V3(1,0,0));if(co==='trafienie'&&i===108)break;
     if((co==='upadek'||co==='lezy')&&i===100)Z().sky.harm(a,99,V3(1,0,0));if(co==='upadek'&&i===135)break;if(co==='lezy'&&i===380)break}
    if(o.oczy)return snap(null);const f=V3(0,0,1).applyQuaternion(a.m.quaternion),yaw=Math.atan2(f.x,f.z);console.log(co,a.mode,a.sit);return snap(camAt({world:a.world,yaw},o.d,o.az,o.el,0,o.fov))},[co,o]);
  // strumieniec (motion/serpent.js): bohater staje przy strumieniu w zadanej odległości, kamera względem ciała węża
  const waz=(want,o={})=>p.evaluate(([want,o])=>{const w=F.cast.serpent,s=w.state;let P=w.root.parent;if(!P){const v=Z().vale,b=F.landed;const c=Z().lm?.near(G.H.pos.clone().sub(b.ctr).normalize(),4000).find(c=>c.kind==='fall');if(!c)return snap(null);G.H.pos.copy(b.ctr).addScaledVector(c.n,F.heightAt(b,c.n)+1);F.gy=undefined;stepG(300);P=w.root.parent}
    P.updateWorldMatrix(true,false);const M=P.matrixWorld,b=F.landed,go=(x,z)=>{const q=V3(x,0,z).applyMatrix4(M).sub(b.ctr).normalize();G.H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);G.H.gv.setScalar(0);G.H.spd=0;F.gy=undefined;F.ja=F.jv=0};
    for(const q of Z().people)if(q.hostile)q.hp=0;hush();go(-49+42,96);stepG(200);let k=0;if(want==='zeruje'||want==='patrzy'){s.next=.1;if(want==='patrzy')s.count.patrzy=0,s.count.zeruje=1}
    for(let i=0;i<2400;i++){if(want==='grozi'||want==='nurkuje')go(s.x+22,s.z);else if(i%20===0)go(want==='patrzy'?s.x+38:-49+44,want==='patrzy'?s.z:96);if(want==='wynurza'&&!k){k=1;w.scare(w.root.getWorldPosition(V3()),50)}stepG(1);if(s.mode===want&&s.t>(o.t||.8)&&w.root.visible)break}
    if(o.oczy)return snap(null);const yaw=s.yaw,up=V3(0,1,0).transformDirection(M),c=w.root.getWorldPosition(V3()).addScaledVector(up,o.h||.8),a=yaw+(o.az||1),f=V3(Math.sin(a)*Math.cos(o.el??.2),Math.sin(o.el??.2),Math.cos(a)*Math.cos(o.el??.2)).transformDirection(M);if(o.przod)c.add(V3(Math.sin(yaw)*o.przod,0,Math.cos(yaw)*o.przod).transformDirection(M).multiplyScalar(o.przod));
    return snap({p:c.clone().addScaledVector(f,o.d||16),t:c,up,solo:!o.bohater,fov:o.fov})},[want,o]);
  // najeźdźcy (dwunożni): ten sam wpis co w habitat.js defend(); id 101 zbir, 100 brutal, 102 drugi zbir. Pola po stawie(): co, odległość, kąt kamery
  const naj=(id,co,o={})=>p.evaluate(([id,co,o])=>{const P=Z().people;for(let i=P.length-1;i>=0;i--)if(P[i].raid)P.splice(i,1);only([]);keep();stepG(1);
    const mk=(id,x,z)=>{const q={raid:true,x:BX+x,z:BZ+z,id,home:{x:BX+x,z:BZ+z},hostile:true,phase:id-100,yaw:Math.atan2(-x,-z),sc:1.55,walk:0,hp:4,cool:0,warn:0};P.push(q);return q};
    if(co==='grupa'){const g=[100,101,102,103].map((i,k)=>mk(i,-15+k*10,34+(k%2)*5));for(let i=0;i<70;i++){keep();stepG(1);for(const q of g){q.warn=0;q.cool=2}}return snap(camOn(BX,BZ+(o.z||22),4,o.d||34,Math.PI+(o.az||.25),.1,o.fov))}
    const at=o.at||[4,26],q=mk(id,at[0],at[1]);const y0=q.yaw;
    if(co==='stoi'){for(let i=0;i<70;i++){put(BX,BZ-60);stepG(1);q.x=BX+at[0];q.z=BZ+at[1];q.yaw=y0;q.warn=0}}
    else if(co==='bieg'){for(let i=0;i<46;i++){put(BX,BZ-40);stepG(1)}}
    else if(co==='zapowiedz'||co==='cios'){for(let i=0;i<60*30;i++){keep();stepG(1);const u=q.warn>0?1-q.warn/(q.wind||.74):-1;if(co==='zapowiedz'?u>.6:q.mind?.act==='recover')break}if(co==='cios')stepG(2)}
    else{ // trafienia: kierunek względem postaci (0 z przodu, PI/2 z jej lewej, PI z tyłu)
     q.x=BX;q.z=BZ+11;for(let i=0;i<20;i++){keep();stepG(1);q.warn=0;q.cool=9;q.x=BX;q.z=BZ+11}q.yaw=o.yaw??Math.PI;const g=q.yaw+(o.z0||0),dir=V3(-Math.sin(g),0,-Math.cos(g)).transformDirection(Z().frame);
     F.damage.apply(q,co==='smierc'?{amount:99,type:'blade',dir}:{amount:co==='mocne'?F.damage.POWER.blade*1.6:F.damage.POWER.blade*.4,type:'blade',dir});if(co==='mocne'&&!(q.stun>.3))F.damage.apply(q,{amount:F.damage.POWER.blade*.8,type:'blade',dir});
     const r=[];for(let i=0;i<(o.n||12);i++){if(co!=='smierc'){q.cool=9;q.warn=0}stepG(1)}}
    if(o.oczy)return snap(null);if(q.hp<=0&&q.dth)return snap(camAt({world:q.world,yaw:o.yaw??Math.PI},o.d||17,o.az||1.1,o.el??.2,-1.5,o.fov));return snap(camAt({world:q.world,yaw:co==='stoi'?y0:q.yaw},o.d||15,o.az??.8,o.el??.1,1.5,o.fov))},[id,co,o]);
  // osobniki w rzędzie, bokiem do kamery: stado, dzikie, zbiry, brutale, latacze
  const rzad=(co,o={})=>p.evaluate(([co,o])=>{const P=Z().people,b=F.landed;put(BX,BZ-60);
    if(co==='lat'){const A=Z().sky.actors.filter(q=>q.hp>0);only([]);stepG(30);A.sort((u,v)=>u.i-v.i).forEach((q,k)=>{q.m.position.set(BX+(k-2)*o.dx,F.heightAt(b,V3(0,1,0))*0+(Z().people.find(r=>r.gy!==undefined)?.gy||0)+26+(k%2)*7,BZ+30);q.m.rotation.set(0,Math.PI*.82,0);q.rig.root.rotation.z=0;q.rig.play('glide',0);q.rig.mixer.update(.2*k);q.m.visible=true});return snap(camOn(BX,BZ+30,28,o.d,Math.PI,o.el,o.fov))}
    let m;if(co==='stado'){m=P.filter(q=>!q.person&&!q.hostile&&q.pack).slice(0,o.n||7)}else if(co==='wrogi')m=P.filter(q=>q.hostile&&!q.raid).slice(0,5);else{for(let i=P.length-1;i>=0;i--)if(P[i].raid)P.splice(i,1);m=Array.from({length:40},(_,i)=>100+i).filter(i=>(i%2===0)===(co==='brutale')).slice(0,5).map((id,k)=>{const q={raid:true,x:BX,z:BZ+30,id,home:{x:BX,z:BZ+30},hostile:true,phase:id-100,yaw:Math.PI,sc:1.55,walk:0,hp:4,cool:0,warn:0};P.push(q);return q})}
    only(m);const w=o.dx||9;for(let i=0;i<150;i++){put(BX,BZ-60);m.forEach((q,k)=>Object.assign(q,{hp:Math.max(q.hp,3),dth:null,fear:0,scare:0,warn:0,cool:9,stun:0,x:BX+(k-(m.length-1)/2)*w,z:BZ+30+(k%2)*(o.dz||0),yaw:o.yaw??Math.PI*.72}));stepG(1)}
    console.log(co,m.map(q=>q.id+':'+q.rig?.key).join());return snap(camOn(BX,BZ+30,o.h||3.4,o.d||38,Math.PI,o.el??.1,o.fov))},[co,o]);
  const shots={
   rzadStado:()=>rzad('stado',{d:25,dx:6.6,n:6,h:2.6,dz:3}),rzadWrogi:()=>rzad('wrogi',{d:24,dx:9,h:2.6}),rzadZbiry:()=>rzad('zbiry',{d:26,dx:7,h:5,yaw:Math.PI*.86}),rzadBrutale:()=>rzad('brutale',{d:32,dx:10,h:5,yaw:Math.PI*.86}),rzadLat:()=>rzad('lat',{d:52,dx:17,el:-.25}),
   bok:()=>calm(1,16,Math.PI/2,.06,0),przod:()=>calm(1,14,.32,.05,0),'34':()=>calm(1,15,.8,.12,0),tyl34:()=>calm(1,17,2.5,.3,0),glowa:()=>calm(1,8,.7,.1,2.4),d30:()=>calm(1,30,1.1,.12,0),d60:()=>calm(1,60,1.1,.12,0),lezy:()=>calm(0,16,1.2,.14,0),
   zapowiedz:()=>fight('zapowiedz'),skok:()=>fight('skok'),cios:()=>fight('cios'),zblizenie:()=>fight('blisko'),
   gracz:()=>p.evaluate(()=>{const o=foe([3,24]);for(let i=0;i<60*20;i++){keep();stepG(1);if(o.warn>0&&o.warn<.5)break}return snap(null)}),
   bieg:()=>p.evaluate(()=>{const o=foe([8,30]);for(let i=0;i<50;i++){keep();o.fear=2;o.fx=BX;o.fz=BZ;stepG(1)}return snap(camAt(o,21,1.4,.12,0))}),
   smierc:()=>p.evaluate(()=>{const o=foe([5,15]);keep();stepG(20);F.damage.apply(o,{amount:99,type:'blade',dir:o.world.clone().sub(G.H.pos).normalize()});for(let i=0;i<150;i++){keep();stepG(1)}return snap(camAt(o,16,1.1,.3,-2))}),
   noc:()=>p.evaluate(h=>{F.life.hour(23);stepG(20);const o=foe([24,42,.6]);for(let i=0;i<60;i++){put(BX,BZ-60);stepG(1);o.x=BX+24;o.z=BZ+42;o.yaw=.6}stepG(1);const r=snap(camAt(o,18,1.1,.1,0));F.life.hour(h);stepG(20);return r},HOUR),
   stado:()=>herd('zwykle'),pasie:()=>herd('graze',{d:24,az:.9}),pije:()=>herd('drink',{d:20,az:.9}),nasluch:()=>herd('look',{d:22,az:.7}),ucieczka:()=>herd('flee',{n:236,d:44,az:1.3}),lezace:()=>herd('rest',{d:26,az:.8,hour:18.4}),mlode:()=>herd('zwykle',{young:1,d:16}),jeden:()=>herd('look',{solo:1,d:16}),zdaleka:()=>herd('zwykle',{d:95,el:.2}),stadoNoc:()=>herd('rest',{d:34,hour:23}),
   // najeźdźcy: z/b = zbir/brutal; S stoi 3/4, X bok, Y tył, R bieg, Z zapowiedź, C cios, O z oczu gracza, D daleko, P/L/T lekkie trafienie z przodu/lewej/tyłu, M mocne, U upadek, K leży (śmierć z przodu), J leży (śmierć z tyłu), G grupa
   ...Object.fromEntries([['z',101],['b',100]].flatMap(([k,id])=>[['S',()=>naj(id,'stoi')],['X',()=>naj(id,'stoi',{az:1.57})],['Y',()=>naj(id,'stoi',{az:2.6})],['R',()=>naj(id,'bieg',{az:1.2,d:18})],['Z',()=>naj(id,'zapowiedz',{az:.7,d:17})],['C',()=>naj(id,'cios',{az:1.2,d:17})],['O',()=>naj(id,'zapowiedz',{oczy:1})],['D',()=>naj(id,'stoi',{d:70})],
    ['P',()=>naj(id,'lekkie',{z0:0,n:8})],['L',()=>naj(id,'lekkie',{z0:1.57,n:8})],['T',()=>naj(id,'lekkie',{z0:3.14,n:8})],['M',()=>naj(id,'mocne',{n:14})],['U',()=>naj(id,'smierc',{n:26})],['K',()=>naj(id,'smierc',{n:130})],['J',()=>naj(id,'smierc',{z0:3.14,n:130})]].map(([n,f])=>['naj'+k+n,f]))),najG:()=>naj(0,'grupa'),najGD:()=>naj(0,'grupa',{d:80}),
   // płaszczki (motion/aerie.js, flyer.js): latS spokojna z boku, latG z góry, latD z daleka, latZ zapowiedź, latN nurkowanie, latT trafienie, latU upadek, latL leży, latA siedzi, latK z oczu gracza podczas zapowiedzi
   wazP:()=>waz('plynie',{d:17,az:1.1,el:.3}),wazG:()=>waz('plynie',{d:26,az:2.2,el:.8}),wazL:()=>waz('patrzy',{t:2,d:12,az:.7,el:.12,h:2}),wazW:()=>waz('grozi',{t:.7,d:11,az:.6,el:.12,h:2}),wazN:()=>waz('nurkuje',{t:.75,d:17,az:1.3,el:.25}),wazE:()=>waz('wynurza',{t:.7,d:16,az:.8,el:.2}),wazZ:()=>waz('zeruje',{t:.8,d:13,az:1,el:.2}),wazO:()=>waz('patrzy',{t:2,oczy:1}),wazD:()=>waz('plynie',{d:70,az:1.2,el:.35}),
   latS:()=>lat('lot',{d:15,az:1.35,el:.1}),latP:()=>lat('lot',{d:14,az:.5,el:.05}),latB:()=>lat('lot',{d:15,az:.6,el:-.5}),latG:()=>lat('lot',{d:18,az:2.4,el:.7}),latD:()=>lat('lot',{d:85,az:1.1,el:-.2}),latW:()=>lat('lot',{i:0,d:15,az:.8,el:.12}),latZ:()=>lat('zapowiedz',{i:0,d:17,az:.5,el:.05}),latN:()=>lat('nur',{i:0,d:17,az:1,el:.15}),latK:()=>lat('zapowiedz',{i:0,oczy:1}),latT:()=>lat('trafienie',{i:0,d:16,az:.8,el:.15}),latU:()=>lat('upadek',{i:0,d:18,az:1,el:.2}),latL:()=>lat('lezy',{i:1,d:15,az:.9,el:.35}),latA:()=>lat('siad',{d:14,az:.8,el:.12}),latO:()=>lat('siad',{d:16,az:1.6,el:.05}),
  };
  const serie=async()=>{const imgs=await p.evaluate(()=>{const o=foe([-4,32]),r=[];let go=0;for(let i=0;i<60*30&&r.length<24;i++){keep();stepG(1);if(!go&&o.warn>0)go=i;if(go&&(i-go)%5===0){r.push(snap({...camOn(BX,BZ+11,4,38,-Math.PI/2,.14,40),solo:false}))}}return r});imgs.forEach((s,i)=>fs.writeFileSync(path.join(out,pre+'-seria'+String(i).padStart(2,'0')+'.jpg'),Buffer.from(s.split(',')[1],'base64')));console.log('seria',imgs.length)};
  fs.mkdirSync(out,{recursive:true});if(only?.includes('seria'))await serie();
  for(const [n,f] of Object.entries(shots)){if(only&&!only.includes(n))continue;try{fs.writeFileSync(path.join(out,pre+'-'+n+'.jpg'),Buffer.from((await f()).split(',')[1],'base64'));console.log(n)}catch(e){bad++;console.error('BLAD',n,e.message.slice(0,500))}}
 }finally{await b.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
