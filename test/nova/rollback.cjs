'use strict';
/* Wycofanie rozlamu: dziecko grupy z materialem, ktorego klon rzuca wyjatek. Planeta zostaje cala (cutT 0,
   bez polowek, czapek i odlamkow w scenie), blad trafia do __diag z kontekstem, gra liczy dalej i kolejny
   atak po usunieciu wadliwego dziecka tnie normalnie. node rollback.cjs URL */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[],diag=[];
 p.setDefaultTimeout(600000);
 p.on('pageerror',e=>{console.error('PAGEERROR',e.stack);errors.push(String(e))});
 p.on('console',m=>{if(m.type()==='error'){const t=m.text();if(t.startsWith('[diag]'))diag.push(t.slice(0,200));else{errors.push(t.slice(0,550));console.error(t)}}});
 const ev=(f,a)=>p.evaluate(f,a);
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 const r=await ev(()=>{
  const {THREE:T,H,S,camera,scene}=G,V=(...a)=>new T.Vector3(...a),d=V(0,0,-1);
  const b=F.planets[0];F.W.wpn=2;H.pos.copy(b.ctr).add(V(0,0,b.R+6859));H.gv.setScalar(0);H.spd=130;H.q.setFromAxisAngle(V(0,1,0),Math.PI);
  const bad=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial());bad.material.clone=()=>{throw Error('test: klon materialu')};b.grp.add(bad);
  const tick=n=>{for(let j=0;j<n;j++){camera.position.copy(H.pos);camera.up.set(0,1,0);camera.lookAt(H.pos.clone().add(d));camera.updateMatrixWorld();__M.update(1/60)}};
  const charge=n=>{S.lmbDown=S.lmb=true;tick(n);S.lmb=false;S.lmbUp=true;tick(1)};
  const kids0=scene.children.length;
  S.aim=false;charge(103);let cutSeen=false;for(let i=0;i<240;i++){tick(1);if(b.cutT>0)cutSeen=true}
  const first={cutSeen,cutT:b.cutT,mesh2:b.mesh2??null,grp2:b.grp2??null,capA:b.capA??null,shards:b.shards??null,sceneDelta:scene.children.length-kids0,
   diag:__diag.errors.filter(e=>e.tag==='cleave').map(e=>({msg:e.msg,planet:e.ctx?.planet,kids:e.ctx?.kids?.slice(-1)}))};
  b.grp.remove(bad);F.W.cd=0;
  // druga proba: fala z tej samej pozycji, juz bez wadliwego dziecka
  const t0=S.t;charge(103);for(let i=0;i<240;i++)tick(1);
  return {first,second:{cut:b.cutT>0||!!b.absT,clock:+(S.t-t0).toFixed(2)}}});
 console.log(JSON.stringify(r));
 assert(!r.first.cutSeen&&!r.first.cutT,'planeta pozostaje cala');
 assert(r.first.mesh2===null&&r.first.grp2===null&&r.first.capA===null&&r.first.shards===null,'brak polowek po wycofaniu');
 assert(r.first.diag.length>=1&&r.first.diag[0].msg.includes('klon materialu'),'blad w diagnostyce');
 assert(r.second.cut,'kolejny atak tnie');assert(r.second.clock>3,'gra liczy dalej');
 assert.deepEqual(errors,[]);console.log('Cleave rollback PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
