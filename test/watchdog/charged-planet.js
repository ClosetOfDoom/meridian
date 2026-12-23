// Scenariusz dla tools/watchdog.cjs: naładowane cięcie mieczem w planetę (ZIELONA) w prawdziwej pętli klatek,
// prawdziwą myszą (przytrzymany LPM bez celowania). Bez sztucznych obiektów w scenie i bez haków testowych w pętli.
module.exports=async page=>{
 await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G,null,{timeout:180000});
 await page.evaluate(()=>window.__M.startFree());
 await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.planets?.length,null,{timeout:180000});
 await page.waitForTimeout(3000);
 const info=await page.evaluate(()=>{const {THREE:T,H,S}=G,b=F.planets.find(p=>p.n==='ZIELONA')||F.planets[0];
  H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+6859));H.gv?.setScalar(0);H.spd=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);S.hover=true;F.W.mode=0;F.W.cd=0;
  return {planeta:b.n,R:b.R,grp:b.grp.children.length,typy:[...new Set(b.grp.children.map(c=>c.isInstancedMesh?'Instanced':c.type))]}});
 console.log('[scenariusz] cel',JSON.stringify(info));
 await page.waitForTimeout(1500);
 const box=await page.locator('canvas').first().boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 for(let i=0;i<3;i++){
  await page.mouse.down();await page.waitForTimeout(2200);await page.mouse.up();
  const r=await page.evaluate(()=>({t:+G.S.t.toFixed(1),nova:!!F.W.sunNova,cut:F.planets.some(p=>p.cutT>0||p.absT>0)})).catch(e=>({blad:e.message}));
  console.log('[scenariusz] cięcie',i+1,JSON.stringify(r));
  await page.waitForTimeout(3500);
 }
};
