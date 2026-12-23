'use strict';
// FORGE2: kolizja pni drzew szczegolowych na ZIELONEJ. Bohater biegnie (W+Shift) prosto w pien z 16 j.;
// musi zatrzymac sie lub obsunac przed widocznym pniem: najmniejsza odleglosc od osi >= promien pnia na wysokosci kolan
// (80. percentyl wierzcholkow siatki instancji) + 0.4 j. Sprawdza 6 najblizszych drzew (oba gatunki).
// node test/forge/trunk.cjs http://127.0.0.1:4181/
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4181/');
 if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
 p.setDefaultTimeout(180000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error'&&!/404|accounts.google/.test(m.text()))errors.push(m.text().slice(0,300))});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
 const res=await p.evaluate(()=>{
  const {THREE:T,H,keys}=G,V=(...a)=>new T.Vector3(...a),b=F.planets.find(b=>b.n==='ZIELONA'),n0=V(0,0,1);
  const put=(pos)=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(pos);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0};
  put(b.ctr.clone().addScaledVector(n0,b.R));F.hd=V(1,0,0);
  for(let j=0;j<12;j++)__M.update(1/30);
  const zone=F.life.zone,m=new T.Matrix4(),list=[];
  // widoczny promien pnia liczony w tescie z siatki (niezaleznie od userData gry)
  const knee=g=>{const P=g.attributes.position,r=[];for(let i=0;i<P.count;i++){const y=P.getY(i);if(y<.8||y>2.4)continue;const d=Math.hypot(P.getX(i),P.getZ(i));if(d<7)r.push(d)}r.sort((a,b)=>a-b);return r[Math.floor(r.length*.8)]};
  for(const nm of ['treeMeshy','treeMeshyB']){const tr=zone.root.getObjectByName(nm);if(!tr)continue;const kr=knee(tr.geometry);
   for(let i=0;i<tr.count;i++){tr.getMatrixAt(i,m);const s=new T.Vector3().setFromMatrixScale(m).x,q=V().setFromMatrixPosition(m).applyMatrix4(zone.frame);list.push({nm,q,vis:kr*s,d:q.distanceTo(H.pos)})}}
  list.sort((a,b)=>a.d-b.d);const out=[];
  for(const t of list.slice(0,6)){
   const up=t.q.clone().sub(b.ctr).normalize(),side=V(1,0,0).projectOnPlane(up).normalize();
   const start=t.q.clone().addScaledVector(side,16);
   // pozycja startowa na powierzchni
   put(start);F.hd=t.q.clone().sub(start).projectOnPlane(up).normalize();
   for(let j=0;j<3;j++)__M.update(1/30);
   F.hd=t.q.clone().sub(H.pos).projectOnPlane(up).normalize();
   keys.KeyW=true;keys.ShiftLeft=true;let min=1e9;
   for(let j=0;j<90;j++){__M.update(1/30);const d=H.pos.clone().sub(t.q).projectOnPlane(up).length();min=Math.min(min,d)}
   keys.KeyW=false;keys.ShiftLeft=false;for(let j=0;j<3;j++)__M.update(1/30);
   out.push({nm:t.nm,vis:+t.vis.toFixed(2),min:+min.toFixed(2)})
  }
  return out
 });
 for(const r of res)console.log(r.nm,'pien',r.vis,'najblizej',r.min,r.min>=r.vis+.4?'OK':'PRZENIKA');
 assert.ok(res.length>=4,'za malo drzew');
 assert.deepEqual(res.filter(r=>r.min<r.vis+.4),[]);
 assert.deepEqual(errors,[]);console.log('TRUNK PASS',res.length)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
