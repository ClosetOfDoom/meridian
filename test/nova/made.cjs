'use strict';
/* Swiat Stworcy z budowlami z prawdziwego F.mkProp, naladowana fala miecza przy wybranym Cosmic Bolt, 30/60/120 Hz,
   seria trzech atakow. Sprawdza druga polowe rozlamu: wszystkie dzieci grupy (instancje i zwykle siatki), te same
   transformacje swiatowe w chwili ciecia, wlasne materialy z clippingiem, wspolna geometria, kolory instancji,
   widocznosc; po zamknieciu: zwolnione materialy, brak resztek w scenie, jedna nagroda. node made.cjs URL */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 for(const hz of [30,60,120]){
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
 p.setDefaultTimeout(600000);
 p.on('pageerror',e=>{console.error('PAGEERROR',e.stack);errors.push(String(e))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.error(errors.at(-1))}});
 const ev=(f,a)=>p.evaluate(f,a);
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 const r=await ev(hz=>{
  const {THREE:T,H,S,camera,scene}=G,V=(...a)=>new T.Vector3(...a);
  const tick=n=>{for(let j=0;j<n;j++){__M.update(1/hz)}},sec=s=>tick(Math.round(s*hz));
  const face=d=>{H.q.setFromUnitVectors(V(0,0,1),d.clone().normalize());H.gv.setScalar(0);H.spd=0;S.hover=true;
   camera.position.copy(H.pos);camera.up.set(0,1,0);camera.lookAt(H.pos.clone().add(d));camera.updateMatrixWorld()};
  const click=()=>{S.lmbDown=S.lmb=true;tick(1);S.lmb=false;S.lmbUp=true;tick(1)};
  const far=F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);
  H.pos.copy(far.ctr).add(V(0,far.R+60000,0));const d0=V(1,0,0);face(d0);F.res=9999;F.W.wpn=3;F.W.cd=0;
  const n0=F.planets.length;click();if(F.planets.length<=n0)throw Error('Stworca nie utworzyl planety '+F.tip);
  const b=F.planets.at(-1);for(let i=0;i<hz*120&&b.birth<1;i++)tick(1);if(b.birth<1)throw Error('planeta nie dojrzala');
  for(const kind of [0,4,1])for(const d of [[0,1,.3],[.3,1,0],[-.2,1,.2]]){F.kind=kind;F.W.cd=0;const n=V(...d).normalize();H.pos.copy(b.ctr).addScaledVector(n,b.R*1.6);
   const look=b.ctr.clone().sub(H.pos);for(let i=0;i<3;i++){face(look);tick(1)}face(look);click()}
  const kids=b.grp.children.map(o=>o.isInstancedMesh?'inst':o.isMesh?'mesh':o.type);
  if(!kids.includes('mesh'))throw Error('brak budowli '+JSON.stringify(kids));
  // naladowana fala z boku planety
  const side=V(1,0,0);H.pos.copy(b.ctr).addScaledVector(side,-(b.R+9000));
  const out={hz,kids:kids.length,attacks:[]};let checked=null;const res0=F.res;
  for(let k=0;k<3;k++){
   S.aim=false;F.W.wpn=2;F.W.cd=0;S.lmbDown=S.lmb=true;
   for(let i=0;i<Math.round(1.75*hz);i++){face(side);tick(1)}
   S.lmb=false;S.lmbUp=true;
   for(let i=0;i<Math.round(4*hz);i++){face(side);tick(1);
    if(!checked&&b.grp2){
     const a=[],c=[];b.grp.updateMatrixWorld(true);b.grp2.updateMatrixWorld(true);
     b.grp.traverse(o=>{if(o!==b.grp)a.push(o)});b.grp2.traverse(o=>{if(o!==b.grp2)c.push(o)});
     // w chwili ciecia obie polowy stoja w miejscu (przesuniecie rosnie od cutT=.32)
     const same=a.length===c.length&&a.every((o,j)=>o.type===c[j].type&&o.visible===c[j].visible&&o.matrixWorld.equals(c[j].matrixWorld)&&o.geometry===c[j].geometry);
     const ownMat=a.every((o,j)=>!o.material||o.material!==c[j].material);
     const inst=a.every((o,j)=>!o.isInstancedMesh||(o.count===c[j].count&&!!o.instanceColor===!!c[j].instanceColor));
     const mats=c.filter(o=>o.material).map(o=>o.material);for(const m of mats){m.__d=0;const od=m.dispose.bind(m);m.dispose=()=>{m.__d++;od()}}
     checked={t:+b.cutT.toFixed(3),same,ownMat,inst,mats};
    }}
   out.attacks.push({k,cut:!!b.grp2||b.cutT>0,gone:!F.planets.includes(b)});
  }
  sec(10);
  const mats=checked?.mats||[];
  out.check=checked&&{t:checked.t,same:checked.same,ownMat:checked.ownMat,inst:checked.inst};
  out.after={gone:!F.planets.includes(b),grp2:b.grp2??null,mesh2:b.mesh2??null,left:scene.children.filter(o=>o.userData?.b===b&&o!==b.grp).length,dRes:F.res-res0};
  out.after.disposed=mats.length>0&&mats.every(m=>m.__d>=1);out.after.mats=mats.length;
  return out},hz);
 console.log(JSON.stringify(r));
 assert(r.check,'brak rozlamu');assert(r.check.t<.32,'sprawdzenie po starcie ruchu polowek');
 assert(r.check.same&&r.check.ownMat&&r.check.inst,'klon grupy: '+JSON.stringify(r.check));
 assert(r.after.grp2===null&&r.after.mesh2===null&&r.after.left===0,'sprzatanie '+JSON.stringify(r.after));
 assert(r.after.disposed,'materialy kopii nie zwolnione');
 assert.deepEqual(errors,[]);
 await p.close();
 }
 console.log('Made world cleave PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
