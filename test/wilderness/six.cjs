const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.error(errors.at(-1))}});
 const ev=f=>p.evaluate(f),key=k=>p.keyboard.press(k);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>__M.update(.016));assert.equal(await ev(()=>F.beings.length),9);
 await p.waitForFunction(()=>F.vistaTree?.map);
 const rows=await ev(()=>{
  const rows=[];
  for(const name of ['PIASKOWA','ZIELONA','LODOWA','NEMEA','SARGA','VELIN']){
   const b=F.planets.find(x=>x.n===name),n=b.sites?.[0].axis||new G.THREE.Vector3(0,0,1);
   G.H.pos.copy(b.ctr).addScaledVector(n,b.R);
   F.life.update(.016);
   const root=F.life.zone.root;
   const obj=k=>root.getObjectByName(k);
   if(!obj('weather')||!obj('skyline').material.map||!obj('treeFar0').material.map||!obj('leaves0'))throw Error(name);
   const layer=obj('skyline'),mat=new G.THREE.Matrix4();
   let far=0;
   for(let j=0;j<layer.count;j++){
    layer.getMatrixAt(j,mat);const q=new G.THREE.Vector3().setFromMatrixPosition(mat).applyMatrix4(F.life.zone.frame);
    far=Math.max(far,q.distanceTo(G.H.pos))
   }
   rows.push({name,trees:layer.count,far:Math.round(far),mesh:obj('treeMeshy')?.count||0})
  }
  return rows
 });
 console.table(rows);
 assert(rows.filter(r=>r.far>2000).length>=3);assert.deepEqual(errors,[]);
 console.log('Six habitats PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
