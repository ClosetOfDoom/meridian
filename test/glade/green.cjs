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
 // Lokalnie treeMeshy na ZIELONEJ to drzewa Meshy (F.cast); bez nich zostaje p_tree.
 await p.waitForFunction(()=>F.vistaTree?.map&&(!F.cast||F.cast.ready));
 console.log(await ev(()=>{
 const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a),b=F.planets.find(b=>b.n==='ZIELONA');
 const n=V(0,0,1);
 F.landed=b;F.gy=undefined;F.lb=1;F.hd=V(1,0,0);H.pos.copy(b.ctr).addScaledVector(n,b.R);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;
 const step=()=>__M.update(1/30);
 for(let j=0;j<10;j++)step();
 // las na kaflach (motion/forest.js): drzewa z planu kafli, bo listy rysowania mają tylko to, co widzi kamera; dawny las: siatka treeMeshy
 const zone=F.life.zone,las=zone.las,old=zone.root.getObjectByName('treeMeshy'),miejsca=[];
 if(las)for(const e of las.items(90,false)){if(las.bio.K[e[0]]<las.bio.mlode)miejsca.push(V(e[1],e[2],e[3]).add(b.ctr))}
 else{const mat=new T.Matrix4();for(let i=0;i<(old?.count||0);i++){old.getMatrixAt(i,mat);miejsca.push(V().setFromMatrixPosition(mat).applyMatrix4(zone.frame))}}
 const trees={count:miejsca.length};if(!trees.count)throw Error('Missing GLB or dry land');
 let closest=null,error=Infinity;
 for(const p of miejsca){const a=Math.abs(p.distanceTo(H.pos)-32);if(a<error){closest=p;error=a}}
 F.hd.copy(H.pos).sub(closest).projectOnPlane(n).normalize();
 for(let j=0;j<50;j++)step();
 __M.frame(performance.now());
 if(las&&!las.LO.slice(0,las.bio.mlode).some(l=>l.some(o=>o.count)))throw Error('no tree meshes drawn');
 const hero=H.pos.clone().project(G.camera);
 if(Math.abs(hero.x)>.85||Math.abs(hero.y)>.94||!Number.isFinite(hero.x))throw Error('offscreen');
 console.log('framing',hero.x,hero.y);
 return [F.landed.n,trees.count,closest.distanceTo(H.pos),hero.toArray(),F.swim]
 }));
 const img=await ev(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.96)});
 require('fs').writeFileSync(process.argv[3]||'green.jpg',Buffer.from(img.split(',')[1],'base64'));
 assert.deepEqual(errors,[]);console.log('ZIELONA PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
