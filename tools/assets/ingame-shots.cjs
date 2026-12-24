'use strict';
// ingame-shots: modele w PRAWDZIWEJ grze (composer z bloomem i komiksowym konturem), te same kadry przed i po zmianie.
// node tools/assets/ingame-shots.cjs http://127.0.0.1:4187/ <katalog> <przedrostek> [--only duch,osada,...] [--q "forge3=0"]
// Kadry: duch, luk, osada (tlum przy strazniku), mieszkaniec (portret), stado, dom, frachtowiec, satelita, gornik, stacja, matka, lewiatan. Ziarno stale (MERIDIAN_RNG, domyslnie 7).
// Kamera: obiekty ustawiane z kamery FOV gry w odleglosci podanej w kadrze; wypisuje draw calls i trojkaty kadru.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const [url0,out,pre]=process.argv.slice(2),opt=k=>{const i=process.argv.indexOf(k);return i<0?null:process.argv[i+1]};
const url=new URL(url0);if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('tylko lokalny serwer');
url.searchParams.set('test','1');for(const [k,v] of new URLSearchParams(opt('--q')||''))url.searchParams.set(k,v);
const only=opt('--only')?.split(',');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});const errors=[];
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(180000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.stack)});p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,300))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(sd=>{const gen=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};let g=gen(sd);Math.random=()=>g();window.__reseed=v=>{g=gen(v)};window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}},+(process.env.MERIDIAN_RNG||7));
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.cast?.ready&&F.beasts?.length&&F.vistaTree?.map&&F.beings.every(b=>b.m));
  await p.evaluate(()=>{
   document.body.insertAdjacentHTML('beforeend','<style>body.nohud>*:not(canvas){visibility:hidden!important}</style>');document.body.classList.add('nohud');
   const T=G.THREE,V=(...a)=>new T.Vector3(...a);window.V3=V;
   window.stepG=(n,hz=60)=>{for(let i=0;i<n;i++){G.S.hp=100;G.H.inv=1e9;__M.update(1/hz)}};
   // render bez kroku: kamera reczna albo z gry (null)
   window.snap=cam=>{const c=G.camera,R=G.renderer,p0=c.position.clone(),q0=c.quaternion.clone();if(cam){c.position.copy(cam.p);c.up.copy(cam.up||V(0,1,0));c.lookAt(cam.t);c.updateMatrixWorld(true)}
    R.info.autoReset=false;R.info.reset();G.composer.render();const o={calls:R.info.render.calls,tris:R.info.render.triangles};R.info.autoReset=true;const img=R.domElement.toDataURL('image/jpeg',.92);if(cam){c.position.copy(p0);c.quaternion.copy(q0)}return {...o,img}};
   window.around=(m,dist,az,el)=>{m.updateWorldMatrix(true,true);const c=m.getWorldPosition(V()),sun=G.sunDir?G.sunDir.clone():V(.8,.35,-.5).normalize();const a=Math.atan2(sun.x,sun.z)+az;return {p:c.clone().add(V(Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)).multiplyScalar(dist)),t:c}};
   window.space=()=>{const b=F.planets[0];F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(V(0,b.R*3,0)).toArray()});stepG(4)};
   window.village=(n,site=0)=>{const i=F.life.worlds.findIndex(w=>w.n===n);F.life.travel(i,site);stepG(260,30);F.life.hour?.(11);stepG(30,30)};
  });
  const cosmos=(kind,dist,az=.7,el=.25,sel=0)=>p.evaluate(([kind,dist,az,el,sel])=>{space();const en=F.cosmos.ents.filter(e=>e.kind===kind&&(!e.reg||!(e.reg.dead>0)))[sel],d=en.m.userData.size.length()*(en.m.scale.x||1);
   en.m.visible=true;let c=around(en.m,d*dist,az,el);const at=()=>F.restorePos({layout:F.LAYOUT,abs:c.p.clone().add(c.p.clone().sub(c.t).setLength(900)).toArray()});at();G.S.hover=true;stepG(2);c=around(en.m,d*dist,az,el);return snap(c)},[kind,dist,az,el,sel]);
  const people=(world,o)=>p.evaluate(([world,o])=>{if(window.__vil!==world){village(world);window.__vil=world}
   const z=F.life.zone,b=F.landed||F.planets.find(b=>b.n===world)||F.life.worlds.find(w=>w.n===world),up0=V3();
   const ppl=z.people.filter(q=>q.person&&q.world);let c;
   if(o.crowd){const a=ppl[0].world,up=a.clone().sub(b.ctr).normalize(),T=G.THREE,e=V3(1,0,0).applyMatrix4(new T.Matrix4().extractRotation(z.frame)),s=V3(0,0,1).applyMatrix4(new T.Matrix4().extractRotation(z.frame));
    // ustaw mieszkancow w luku przed straznikiem na czas zdjecia (pozycje w osadzie, prawdziwy ruch gry potem trwa)
    ppl.forEach((q,i)=>{const k=(i-(ppl.length-1)/2);q.x=k*5.2;q.z=24+Math.abs(k)*.9+(i%2)*3});stepG(3);
    c={p:a.clone().addScaledVector(s,24).addScaledVector(up,5),t:a.clone().addScaledVector(up,.2),up}}
   else if(o.one!=null){const q=ppl[o.one],up=q.world.clone().sub(b.ctr).normalize(),R=new G.THREE.Matrix4().extractRotation(z.frame),f=V3(Math.sin(q.yaw+.5),0,Math.cos(q.yaw+.5)).applyMatrix4(R);c={p:q.world.clone().addScaledVector(f,9.5).addScaledVector(up,1.5),t:q.world.clone().addScaledVector(up,-.3),up}}
   return snap(c)},[world,o]);
  const shots={
   frachtowiec:()=>cosmos('lane',1.1),satelita:()=>cosmos('sat',1.4,.9,.2),gornik:()=>cosmos('miner',1.4),stacja:()=>cosmos('st',.85,.6,.35),iglica:()=>cosmos('st',.85,.6,.2,1),matka:()=>cosmos('mother',.95),mysliwiec:()=>cosmos('fight',1.4,.7,.3),
   duch:()=>p.evaluate(()=>{space();for(let i=0;i<90;i++){F.sl=100;F.spWant=true;stepG(1)}return snap(null)}),
   duchBlisko:()=>p.evaluate(()=>{space();for(let i=0;i<90;i++){F.sl=100;F.spWant=true;stepG(1)}const r=F.spirit.root,q=r.position.clone(),k=r.scale.x,f=V3(0,0,1).applyQuaternion(r.quaternion),s=V3(1,0,0).applyQuaternion(r.quaternion),u=V3(0,1,0).applyQuaternion(r.quaternion);return snap({p:q.clone().addScaledVector(f,9*k).addScaledVector(s,8*k).addScaledVector(u,5*k),t:q.clone().addScaledVector(f,-1.5*k),up:u})}),
   duchTyl:()=>p.evaluate(()=>{for(let i=0;i<20;i++){F.sl=100;F.spWant=true;stepG(1)}const r=F.spirit.root,q=r.position.clone(),k=r.scale.x||1,f=V3(0,0,1).applyQuaternion(r.quaternion),s=V3(1,0,0).applyQuaternion(r.quaternion),u=V3(0,1,0).applyQuaternion(r.quaternion);return snap({p:q.clone().addScaledVector(f,-15*k).addScaledVector(s,-3*k).addScaledVector(u,6*k),t:q,up:u})}),
   luk:()=>p.evaluate(()=>{space();G.S.hover=true;F.W.wpn=1;F.spWant=false;G.S.aim=true;stepG(20);G.S.lmbDown=true;G.S.lmb=true;stepG(70);const r=snap(null);return r}),
   lukBlisko:()=>p.evaluate(()=>{const h=G.H,g=G.scene.getObjectByName('MERIDIAN • Ekliptyka');const q=g.getWorldPosition(V3()),s=V3(1,0,0).applyQuaternion(g.quaternion),f=V3(0,0,1).applyQuaternion(g.quaternion),u=V3(0,1,0).applyQuaternion(g.quaternion),k=g.scale.x;const r=snap({p:q.clone().addScaledVector(s,2.1*k).addScaledVector(f,.9*k).addScaledVector(u,.3*k),t:q.clone().addScaledVector(f,.1*k),up:u});G.S.lmb=false;G.S.lmbUp=true;G.S.aim=false;stepG(60);return r}),
   osadaNemea:()=>people('NEMEA',{crowd:1}),osadaSarga:()=>people('SARGA',{crowd:1}),osadaVelin:()=>people('VELIN',{crowd:1}),
   mieszkaniec:()=>people('NEMEA',{one:3}),
   dom:()=>p.evaluate(()=>{if(window.__vil!=='NEMEA'){village('NEMEA');window.__vil='NEMEA'}const z=F.life.zone,b=F.landed,T=G.THREE,h=z.people[3].home,R=new T.Matrix4().extractRotation(z.frame),w=V3(h.x,z.people[3].world.clone().applyMatrix4(z.frame.clone().invert()).y,h.z).applyMatrix4(z.frame),up=w.clone().sub(b.ctr).normalize(),d=V3(-h.x,0,-h.z).normalize().applyMatrix4(R);return snap({p:w.clone().addScaledVector(d,44).addScaledVector(up,14),t:w.clone().addScaledVector(up,9),up})}),
   stado:()=>p.evaluate(()=>{if(!window.__vil){village('NEMEA');window.__vil='NEMEA'}const z=F.life.zone,b=F.landed,T=G.THREE,an=z.people.filter(q=>!q.person&&!q.hostile&&q.hp>0),inv=z.frame.clone().invert(),h=G.H.pos.clone().applyMatrix4(inv);
     an.slice(0,8).forEach((q,i)=>{q.x=h.x+46+(i%4)*7;q.z=h.z+(Math.floor(i/4)*10)-10+i;q.home={x:q.x,z:q.z}});stepG(8);
     const c0=an[1].world,up=c0.clone().sub(b.ctr).normalize(),R=new T.Matrix4().extractRotation(z.frame),s=V3(.25,0,1).normalize().applyMatrix4(R);const m=c0.clone().add(an[2].world).multiplyScalar(.5);return snap({p:m.clone().addScaledVector(s,24).addScaledVector(up,6),t:m,up})}),
   lewiatan:()=>p.evaluate(()=>{space();F.leviathan.qaFight(1);stepG(200);const be=F.beasts.find(x=>x.boss);window.__be=be;return snap(null)}),
   lewiatanBlisko:()=>p.evaluate(()=>{const be=window.__be,f=be.fwdv.clone().normalize(),s=V3().crossVectors(V3(0,1,0),f).normalize();return snap({p:be.pos.clone().addScaledVector(f,be.L*.42).addScaledVector(s,be.L*.42).add(V3(0,be.L*.15,0)),t:be.pos.clone().addScaledVector(f,-be.L*.1)})}),
  };
  fs.mkdirSync(out,{recursive:true});
  for(const [n,f] of Object.entries(shots)){if(only&&!only.includes(n))continue;try{const r=await f(),file=path.join(out,pre+'-'+n+'.jpg');fs.writeFileSync(file,Buffer.from(r.img.split(',')[1],'base64'));console.log(n.padEnd(16),'draw',r.calls,'tri',r.tris)}catch(e){errors.push(n+': '+e.message);console.error('BLAD',n,e.message.slice(0,500))}}
 }finally{await b.close()}
 console.log(errors.length?'BLEDY '+errors.length:'bez bledow');process.exit(errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
