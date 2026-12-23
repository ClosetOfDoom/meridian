// Scenariusz dla tools/watchdog.cjs (ścieżka gracza z prawdziwą myszą i prawdziwą pętlą klatek):
// 1. Stwórca tworzy planetę w pustce, 2. po uformowaniu gracz stawia na niej budowle (F.mkProp: zwykłe siatki obok instancji roślinności),
// 3. naładowane cięcie mieczem w tę planetę. Na produkcji 96d48a7 ta ścieżka kończyła się wyjątkiem w F.cleave.
module.exports=async page=>{
 await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G,null,{timeout:180000});
 await page.evaluate(()=>window.__M.startFree());
 await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.planets?.length,null,{timeout:180000});
 await page.waitForTimeout(3000);
 const box=await page.locator('canvas').first().boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 const click=async()=>{await page.mouse.down();await page.waitForTimeout(120);await page.mouse.up()};
 const n0=await page.evaluate(()=>{const {THREE:T,H,S}=G,far=F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);
  H.pos.copy(far.ctr).add(new T.Vector3(0,far.R+60000,0));H.gv?.setScalar(0);H.spd=0;H.q.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(1,0,0));S.hover=true;
  F.res=99999;F.W.wpn=3;F.W.mode=0;F.W.cd=0;return F.planets.length});
 for(let i=0;i<10;i++){await page.evaluate(()=>{F.W.cd=0});await click();await page.waitForTimeout(1500);if(await page.evaluate(n=>F.planets.length>n,n0))break}
 const made=await page.evaluate(n=>F.planets.length>n,n0);console.log('[scenariusz] planeta stworzona',made);
 await page.waitForFunction(()=>{const b=F.planets.at(-1);return b.made&&b.birth>=1},null,{timeout:120000,polling:500});
 // podejście na 3000 j. nad powierzchnię, przodem do planety (Stwórca buduje do 9000 j. od kamery)
 await page.evaluate(()=>{const {THREE:T,H}=G,b=F.planets.at(-1),dir=new T.Vector3(1,0,0);H.pos.copy(b.ctr).addScaledVector(dir,-(b.R+3000));H.q.setFromUnitVectors(new T.Vector3(0,0,1),dir);H.spd=0});
 await page.waitForTimeout(1500);
 for(let i=0;i<6;i++){await page.evaluate(()=>{F.W.cd=0;F.res=99999});await click();await page.waitForTimeout(700)}
 // gdy klik nie trafi w miejsce budowy (wybór rodzaju w interfejsie), ta sama funkcja, której używa budowa Stwórcy
 await page.evaluate(()=>{const {THREE:T}=G,b=F.planets.at(-1);if(b.built.length)return;for(const k of ['tree','rock','hut','house','tower','crystal']){for(let i=0;i<3;i++){const d=new T.Vector3(-1,Math.random()*.4-.2,Math.random()*.4-.2).normalize();F.mkProp(b,k,d)}if(b.built.length)break}});
 const st=await page.evaluate(()=>{const b=F.planets.at(-1);return {n:b.n,R:b.R,budowle:b.built.length,dzieci:b.grp.children.length,zwykle:b.grp.children.filter(c=>c.isMesh&&!c.isInstancedMesh).length,instancje:b.grp.children.filter(c=>c.isInstancedMesh).length}});
 console.log('[scenariusz] po budowie',JSON.stringify(st));
 await page.evaluate(()=>{F.W.wpn=2;F.W.mode=0;F.W.cd=0});await page.waitForTimeout(600);
 for(let i=0;i<2;i++){await page.mouse.down();await page.waitForTimeout(2200);await page.mouse.up();
  const r=await page.evaluate(()=>{const b=F.planets.at(-1);return {t:+G.S.t.toFixed(1),nova:!!F.W.sunNova,cut:b.cutT>0||b.absT>0}}).catch(e=>({blad:e.message}));
  console.log('[scenariusz] cięcie',i+1,JSON.stringify(r));await page.waitForTimeout(3500)}
};
