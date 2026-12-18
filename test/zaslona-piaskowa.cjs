'use strict';
const {chromium}=require('playwright');const path=require('node:path');const fs=require('fs');
const tag=process.argv[3]||'';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:800,height:450}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
await p.goto(process.argv[2]+'?test=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
await p.evaluate(()=>window.__M.startFree());
await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
await p.waitForFunction(()=>(F.cosmos?.ents||[]).length>0,null,{timeout:60000}).catch(()=>{});
const process_mode=process.argv[4]||'tan';const res=await p.evaluate(async(process_mode)=>{
  const {S,H,THREE:T}=G;const V=(x,y,z)=>new T.Vector3(x,y,z);
  const step=(n,hz)=>{for(let j=0;j<n;j++){__M.update(1/hz);G.camera.updateMatrixWorld(true)}};
  const b=F.planets.find(b=>b.n==='PIASKOWA');
  const n=G.sunDir.clone().add(V(.2,.3,.1)).normalize();
  H.pos.copy(b.ctr).addScaledVector(n,b.R+7687);H.gv.set(0,0,0);H.boost=0;
  const tang=V(0,1,0).cross(n).normalize();H.q.setFromUnitVectors(V(0,0,1),tang);H.spd=585;
  step(1,30);S.buffs.titan=60;S.buffs.light=60;S.stk=3;F.sl=100;F.spWant=true;
  const ax=n.clone().cross(tang).normalize();const w=585/(b.R+7687);let ang=0;const hold=()=>{ang+=w/30;const nn=n.clone().applyAxisAngle(ax,ang);const tt=tang.clone().applyAxisAngle(ax,ang);H.pos.copy(b.ctr).addScaledVector(nn,b.R+7687);H.gv.set(0,0,0);H.spd=585;H.q.setFromUnitVectors(V(0,0,1),process_mode==='down'?nn.clone().negate().multiplyScalar(.5).addScaledVector(tt,.866).normalize():process_mode==='sun'?G.sunDir.clone():tt);F.landed=null};for(let i=0;i<46*30+2;i++){hold();__M.update(1/30);G.camera.updateMatrixWorld(true)}
  const lum=()=>{G.composer.render();const c=G.renderer.domElement,o=document.createElement('canvas');o.width=200;o.height=112;const x=o.getContext('2d');x.drawImage(c,0,0,200,112);const d=x.getImageData(0,0,200,112).data;let s=0,mx=0,hi=0;for(let i=0;i<d.length;i+=4){const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];s+=l;mx=Math.max(mx,l);if(l>200)hi++}return {mean:+(s/(d.length/4)).toFixed(1),max:Math.round(mx),over200pct:+(100*hi/(d.length/4)).toFixed(1)}};
  const info={alt:F.alt,spd:H.spd,air:F.air,shake:S.shake,grow:S.grow,buffs:{...S.buffs},slOn:F.slOn,camPos:G.camera.position.toArray().map(Math.round),camQ:G.camera.quaternion.toArray().map(v=>+v.toFixed(3)),distToCtr:Math.round(G.camera.position.distanceTo(b.ctr)),R:b.R,fov:G.camera.fov};
  const out={info,base:lum(),toggles:{}};
  const tog=(name,objs,fn)=>{const saved=objs.map(o=>[o,o.visible]);objs.forEach(o=>o.visible=false);if(fn)fn(true);out.toggles[name]=lum();saved.forEach(([o,v])=>o.visible=v);if(fn)fn(false)};
  const sc=G.scene;const all=[];sc.traverse(o=>all.push(o));
  const skyMesh=all.filter(o=>o.isMesh&&o.material&&o.material.side===T.BackSide&&o.material.uniforms&&o.material.uniforms.horizon);
  tog('skyLayer',skyMesh);
  tog('oblokiGlobu',F.planets.map(q=>q.cl).filter(Boolean));
  tog('atmosferaGlobu',F.planets.map(q=>q.atmM).filter(Boolean));
  tog('feniks/slonce',F.spirit?[F.spirit.root]:[]);
  const add=all.filter(o=>o.material&&o.material.blending===T.AdditiveBlending&&o.visible);
  out.addCount=add.length;tog('wszystkieAddytywne',add);
  const passes=G.composer.passes;out.passes=passes.map(q=>q.constructor.name+(q.enabled?'':'(off)'));
  for(const q of passes){if(q.constructor.name!=='RenderPass'&&q.constructor.name!=='OutputPass'){const e=q.enabled;q.enabled=false;out.toggles['pass:'+q.constructor.name+':'+passes.indexOf(q)]=lum();q.enabled=e}}
  // najwieksze obiekty ekranowe: sfery/sprite wokol kamery
  const cam=G.camera.position;const big=[];sc.traverse(o=>{if(!o.visible||!(o.isMesh||o.isSprite||o.isPoints))return;const bs=o.geometry?.boundingSphere||(o.geometry&&(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));const wp=o.getWorldPosition(V(0,0,0));const sc2=o.getWorldScale(V(0,0,0)).x;const r=(bs?bs.radius:.5)*sc2;const d=wp.distanceTo(cam);const ang=2*Math.atan(r/Math.max(d,1e-3))*180/Math.PI;if(ang>20)big.push({t:o.type,name:o.name||o.material?.type,d:Math.round(d),r:Math.round(r),angDeg:Math.round(ang),add:o.material?.blending===T.AdditiveBlending,op:o.material?.opacity})});
  out.big=big.sort((a,b)=>b.angDeg-a.angDeg).slice(0,14);
  out.flashCSS=(()=>{const f=document.getElementById('flash');return f?{op:getComputedStyle(f).opacity,bg:getComputedStyle(f).backgroundColor}:null})();
  out.lens=F.lens?{r:F.lens.r,k:F.lens.k}:null;
  return out;},process_mode);
console.log(JSON.stringify(res,null,1));
fs.writeFileSync('veil'+tag+'.json',JSON.stringify(res));
const url=await p.evaluate(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.85)});fs.writeFileSync('veil'+tag+'.jpg',Buffer.from(url.split(',')[1],'base64'));
console.log('pageerrors',errs.length,errs.slice(0,3));
await browser.close();})();
