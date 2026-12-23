'use strict';
// PANTHEON: kontrolne widoki rigu leviathan.glb w three r160 (kolory = dominująca kość / maski).
// node test/pantheon/rig-view.cjs <url serwera> <wyjście.jpg> [skrypt.js z funkcją setup(V)]
const path=require('node:path'),fs=require('fs');const {chromium}=require('playwright');
const [base,out,extra]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:480,height:480}});p.on('pageerror',e=>console.error(e.message));p.on('console',m=>console.log(m.text().slice(0,3000)));
 await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.goto(new URL('test/pantheon/viewer.html',base).href);await p.waitForFunction(()=>window.V?.ready);
 const code=extra?fs.readFileSync(extra,'utf8'):'';
 const shots=await p.evaluate(code=>{(new Function('V',code||'V.colorize(i=>{const s=V.mesh.geometry.attributes.skinIndex,w=V.mesh.geometry.attributes.skinWeight;let b=0,m=-1;for(let k=0;k<4;k++)if(w.getComponent(i,k)>m){m=w.getComponent(i,k);b=s.getComponent(i,k)}const h=(b*.381)%1;const c=new V.THREE.Color().setHSL(h,.8,b%2?.6:.35);return [c.r,c.g,c.b]})'))(V);
  return (V.views||[[[2.2,0,0],[0,0,0]],[[0,0,2.2],[0,0,0]],[[0,2.2,.01],[0,0,0]],[[-2.2,0,0],[0,0,0]]]).map(([e,a,f])=>V.view(e,a,f))},code);
 const imgs=shots.map(s=>s.split(',')[1]);
 fs.writeFileSync(out+'.json',JSON.stringify(imgs));await b.close();
})();
