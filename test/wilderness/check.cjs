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
 await key('u');
 await ev(()=>{window.landTest=()=>{F.life.descend(6.6);for(let i=0;i<5;i++)__M.update(.033);F.life.hour(12);__M.update(.03)};landTest()});
 for(let i=0;i<3;i++){
 console.log(await ev(()=>{__M.frame(performance.now());return [F.landed?.n,F.life.zone?.root.children.filter(c=>c.count&&/tree|skyline|leaves/.test(c.name)).map(c=>c.name+' '+c.count)]}));
 const img=await ev(()=>{const {camera,THREE:T,H}=G,zone=F.life.zone,weather=zone.root.getObjectByName('weather');
 if(!weather||!zone.root.getObjectByName('skyline').material.map)throw Error('Missing layer');
 const v=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(zone.frame);
 const hero=H.pos.clone().applyMatrix4(zone.frame.clone().invert());
 camera.position.copy(v(hero.x+9,hero.y+14,hero.z+28));camera.up.set(0,1,0).transformDirection(zone.frame);
 camera.lookAt(v(hero.x,hero.y+5,hero.z-10));camera.updateMatrixWorld(true);
 weather.visible=true;weather.material.uniforms.strength.value=.95;
 G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.91)});
 require('fs').writeFileSync((process.argv[3]||'biome-')+i+'.jpg',Buffer.from(img.split(',')[1],'base64'));
 if(i<2)await p.evaluate(index=>{F.life.travel(index,0);landTest()},i+1)
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
