'use strict';
/* Syntetyczne scenariusze ruchu po ziemi (Ensemble): PPM w biegu, ladowanie w ruchu, skok i ladowanie,
   zmiana broni, slizg po scianie, zbocze, woda, pauza, teleport. Kazdy krok sprawdza kosci nog i pozycje.
   To test stanu, nie gra myszą. node scenarios.cjs URL */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 p.setDefaultTimeout(180000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>{
  const {H,heroModel:m}=G;
  F.life.travel(1,0);F.life.descend(6.6);
  const legs=[];m.traverse(o=>{if(o.isBone&&/(UpLeg|Leg|Foot)$/.test(o.name))legs.push(o)});
  window.sane=tag=>{
   if(![H.pos.x,H.pos.y,H.pos.z].every(Number.isFinite))throw Error(tag+': pozycja');
   for(const b of legs)if(!(Math.abs(b.quaternion.length()-1)<.001))throw Error(tag+': kosc '+b.name);
  };
  window.tick=(n,hz=60,tag='tick')=>{for(let i=0;i<n;i++){__M.update(1/hz);sane(tag)}};
  window.hold=s=>{for(const c of ['KeyW','KeyS','KeyA','KeyD','ShiftLeft','Space'])G.keys[c]=s.includes(c)};
  window.normal=()=>H.pos.clone().sub(F.landed.ctr).normalize();
  tick(36);if(legs.length!==6)throw Error('nogi '+legs.length);
 });
 const out={};
 // PPM w biegu: uzbrojony limit predkosci i twarz do kamery, potem powrot do biegu
 out.rmb=await ev(()=>{
  const {S}=G;hold(['KeyW','ShiftLeft']);tick(20);const run=F.stepInfo.v;
  S.aim=true;tick(12,60,'ppm');const a=F.stepInfo,lim=24*(S.spdMul||1)*Math.pow(S.grow||1,.6)+.5;
  const r={run,armed:a.armed,v:a.v,lim,myaw:F.myaw,rot:G.heroModel.rotation.y,ik:!!__MS.ik};
  S.aim=false;tick(14,60,'po ppm');r.back=F.stepInfo.v;hold([]);tick(10);return r});
 assert(out.rmb.run>48,'bieg przed PPM');assert(out.rmb.armed&&out.rmb.v<=out.rmb.lim&&out.rmb.v>5,'PPM: '+JSON.stringify(out.rmb));
 assert.equal(out.rmb.myaw,0);assert.equal(out.rmb.rot,0);assert(out.rmb.back>30,'powrot do biegu');
 // S+A, S+D: ruch po skosie do tylu bez PPM, postac obrocona w strone ruchu
 out.diag=await ev(()=>{const r={};for(const k of [['KeyS','KeyA'],['KeyS','KeyD']]){
  hold(k);tick(24,60,k.join('+'));const n=normal(),v=G.H.pos.clone();tick(1);const d=G.H.pos.clone().sub(v).projectOnPlane(n).normalize();
  const front=new G.THREE.Vector3(0,0,1).applyQuaternion(G.heroModel.getWorldQuaternion(new G.THREE.Quaternion())).projectOnPlane(n).normalize();
  r[k.join('+')]=+front.dot(d).toFixed(4)}hold([]);tick(10);return r});
 for(const k in out.diag)assert(out.diag[k]>.98,'twarz w kierunku ruchu '+k+' '+out.diag[k]);
 // ladowanie skoku w ruchu, skok, lot, ladowanie
 out.jump=await ev(()=>{
  hold(['KeyW','Space']);tick(30,60,'ladowanie');const charging=F.jcOn,still=F.stepInfo.v;
  G.keys.KeyC=true;tick(1);G.keys.KeyC=false;hold(['KeyW']);tick(10,60,'po anulowaniu');const cancelled=!F.jcOn;
  hold(['KeyW','Space']);tick(4,60,'tap');hold(['KeyW']);let air=0;for(let i=0;i<240;i++){tick(1,60,'skok');if(F.ja>.3)air++;if(air&&F.ja<.05&&i>20)break}
  tick(20,60,'ladowanie po skoku');const r={charging,cancelled,still,air,landed:!!F.landed,v:F.stepInfo.v};hold([]);tick(10);return r});
 assert(out.jump.charging&&out.jump.cancelled&&out.jump.still<1,'ladowanie w ruchu stoi: '+JSON.stringify(out.jump));
 assert(out.jump.air>5&&out.jump.landed&&out.jump.v>5,'skok i ladowanie: '+JSON.stringify(out.jump));
 // zmiana broni w ruchu
 out.weapon=await ev(()=>{hold(['KeyW']);const seen=[];for(const w of [1,2,0]){F.chooseWeapon?F.chooseWeapon(w):dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+(w+1)}));tick(10,60,'bron '+w);seen.push([F.W.wpn,+F.stepInfo.v.toFixed(1)])}hold([]);tick(10);return seen});
 assert.deepEqual(out.weapon.map(x=>x[0]),[1,2,0],'zmiana broni '+JSON.stringify(out.weapon));
 assert(out.weapon.every(x=>x[1]>5),'ruch przy zmianie broni');
 // slizg po scianie: najblizszy kolider, wejscie pod katem 40 stopni
 out.wall=await ev(()=>{
  const {H,THREE:T}=G,b=F.landed,c=b.col;if(!c?.length)return {skip:'brak koliderow'};
  let best=-1,bd=1e9;for(let i=0;i<c.length;i+=5){const d=H.pos.distanceTo(new T.Vector3(c[i],c[i+1],c[i+2]));if(d<bd&&c[i+3]>3){bd=d;best=i}}
  const C=new T.Vector3(c[best],c[best+1],c[best+2]),rr=c[best+3]+1.7*(G.S.grow||1);
  const n=C.clone().sub(b.ctr).normalize(),t=new T.Vector3(1,0,0).projectOnPlane(n).normalize(),s=new T.Vector3().crossVectors(n,t);
  H.pos.copy(C).addScaledVector(t,-(rr+6));const r0=H.pos.distanceTo(b.ctr);tick(20,60,'pod scianą');
  F.hd.copy(t).multiplyScalar(Math.cos(.7)).addScaledVector(s,Math.sin(.7)).normalize();
  const start=H.pos.clone();hold(['KeyW']);let minD=1e9;
  for(let i=0;i<90;i++){tick(1,60,'slizg');const q=H.pos.clone().sub(C);minD=Math.min(minD,q.sub(n.clone().multiplyScalar(q.dot(n))).length())}
  hold([]);tick(10);
  return {rr,minD,slide:H.pos.clone().sub(start).dot(s)}});
 if(!out.wall.skip){assert(out.wall.minD>out.wall.rr*.9,'przenikanie kolidera '+JSON.stringify(out.wall));assert(out.wall.slide>8,'brak slizgu '+JSON.stringify(out.wall))}
 // zbocze: najbardziej strome miejsce poza woda, bieg pod gore; nachylenie z promienia trasy
 out.slope=await ev(()=>{
  const {H,THREE:T}=G,b=F.landed,h=d=>F.tH(b,d,true),e=4/b.R,d=new T.Vector3();let best=null,g=0,up=null;
  for(let i=0;i<3000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if(b.sea!==undefined&&h(d)<b.sea+.002)continue;
   const t=new T.Vector3(0,1,0).projectOnPlane(d).normalize(),s=new T.Vector3().crossVectors(d,t);
   const gx=(h(d.clone().addScaledVector(t,e).normalize())-h(d.clone().addScaledVector(t,-e).normalize()))/(2*e),gy=(h(d.clone().addScaledVector(s,e).normalize())-h(d.clone().addScaledVector(s,-e).normalize()))/(2*e);
   const m=Math.hypot(gx,gy);if(m>g&&m<1.2){g=m;best=d.clone();up=t.clone().multiplyScalar(gx).addScaledVector(s,gy).normalize()}}
  H.pos.copy(b.ctr).addScaledVector(best,b.R*(1+h(best))+1);H.gv.setScalar(0);F.hd.copy(up.projectOnPlane(best).normalize());tick(20,60,'na zboczu');
  let steep=0;const path=[];hold(['KeyW']);
  for(let i=0;i<90;i++){tick(1,60,'zbocze');path.push([H.pos.distanceTo(b.ctr),H.pos.clone()]);const k=path.length-1;
   if(k>=10){const [r0,p0]=path[k-10],[r1,p1]=path[k],ds=p1.clone().sub(p0).projectOnPlane(normal()).length();if(ds>1)steep=Math.max(steep,Math.abs(r1-r0)/ds)}}
  const moved=path[path.length-1][1].distanceTo(path[0][1]);hold([]);tick(10);return {grad:+g.toFixed(3),steep:+steep.toFixed(3),moved:+moved.toFixed(1),landed:!!F.landed}});
 assert(out.slope.landed&&out.slope.steep>.1&&out.slope.moved>10,'zbocze: '+JSON.stringify(out.slope));
 // woda: punkt pod poziomem morza, plywanie bez obrotu i bez krokow uzbrojonego
 out.water=await ev(()=>{
  const {H,THREE:T}=G,d=new T.Vector3();let b=null,found=null;
  for(const q of F.planets){if(q.sea===undefined||found)continue;for(let i=0;i<4000&&!found;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if((q.sea-F.tH(q,d,true))*q.R>8){found=d.clone();b=q}}}
  if(!found)return {skip:'brak glebokiej wody na zadnej planecie'};
  H.pos.copy(b.ctr).addScaledVector(found,b.R*(1+F.tH(b,found,true))+1);F.landed=b;F.gy=undefined;F.lb=1;H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.hd.copy(new T.Vector3(0,1,0).projectOnPlane(found).normalize());tick(30,60,'woda');hold(['KeyW']);G.S.aim=true;tick(30,60,'plywanie');
  const r={planet:b.n,swim:F.swim,myaw:F.myaw,rot:G.heroModel.rotation.y,armed:F.stepInfo.armed};G.S.aim=false;hold([]);tick(10);return r});
 if(!out.water.skip){assert(out.water.swim>0,'woda: plywanie');assert.equal(out.water.myaw,0);assert.equal(out.water.rot,0);assert.equal(out.water.armed,false)}
 // pauza: w pauzie nic sie nie rusza
 out.pause=await ev(()=>{
  const {H}=G;const land=F.planets.find(b=>b.n===F.landed.n);hold([]);tick(5);
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',key:'p'}));const on=!!window.__PAUSE;
  const p0=H.pos.clone(),ph=F.stridePhase;hold(['KeyW']);const t0=performance.now();for(let i=1;i<=30;i++){__M.frame(t0+i*16.7);sane('pauza')}const moved=H.pos.distanceTo(p0),dph=F.stridePhase-ph;
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',key:'p'}));const off=!window.__PAUSE;hold([]);tick(5);return {on,moved,dph,off}});
 assert(out.pause.on&&out.pause.off,'przelaczanie pauzy '+JSON.stringify(out.pause));assert(out.pause.moved<.01&&out.pause.dph===0,'pauza: '+JSON.stringify(out.pause));
 // teleport (na planecie z wody): skok pozycji o setki jednostek, steering resetuje stan i ruch dziala dalej
 out.teleport=await ev(()=>{
  const {H,THREE:T}=G,b=F.landed,n=normal(),a=new T.Vector3().crossVectors(n,new T.Vector3(0,1,0)).normalize();
  if(a.lengthSq()<.5)a.set(1,0,0);n.applyAxisAngle(a,400/b.R);H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+1);
  tick(30,60,'teleport');const q0=H.pos.clone();hold(['KeyW']);tick(30,60,'po teleporcie');const r={landed:F.landed?.n,moved:+H.pos.clone().sub(q0).projectOnPlane(normal()).length().toFixed(1),swim:F.swim,yaw:F.myaw};hold([]);tick(5);return r});
 assert(out.teleport.landed&&out.teleport.moved>5,'teleport: '+JSON.stringify(out.teleport));
 console.log(JSON.stringify(out));
 assert.deepEqual(errors,[]);console.log('Ensemble scenarios PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
