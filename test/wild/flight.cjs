// MERIDIAN. Node 20+ i Playwright, test na osobnej, czystej sesji lokalnej gry.
// node test.cjs http://127.0.0.1:4173/
'use strict';
const path=require('node:path');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('Podaj lokalny URL gry');
const mode=process.argv[3]||'all';
if(!['all','lock','fast','movie','--clips'].includes(mode))throw Error('Użyj all, lock, fast albo --clips');
const summary=[],errors=[];
async function launch(browser,normal=false){
  const u=new URL(address);
  if(!normal)u.searchParams.set('test','1');else u.searchParams.delete('test');
  const p=await browser.newPage({viewport:{width:800,height:450}});
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
    const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
    return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}});
  });
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.cast?.ready); // modele stada doczytują się w tle: bez tego wynik zależał od szybkości ładowania
  await p.evaluate(()=>{
    const {S,H,THREE:T}=G;
    const c=G.renderer.domElement;
    if(c!==document.getElementById('c'))throw Error('Nie rozpoznano canvas gry');
    const qa=window.meridianProbe={};
    qa.step=(n,hz)=>{
      for(let j=0;j<n;j++){
        __M.update(1/hz);
        G.camera.updateMatrixWorld(true);
        if(!Number.isFinite(H.pos.lengthSq()+H.q.lengthSq()+S.t))throw Error('NaN');
      }
    };
    qa.land=(hz)=>{
      const b=F.planets.find(b=>b.n==='PIASKOWA');
      if(!b)throw Error('Brak planety PIASKOWA');
      // Stan początkowy tuż nad powierzchnią. Kontakt i przejście wykonuje gra.
      const n=new T.Vector3(0,1,0);
      H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);
      H.gv.set(0,0,0);H.spd=0;H.boost=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
      qa.step(1,hz);
      if(F.landed!==b)throw Error('Nie doszło do kontaktu');
      qa.landPeak=0;
      for(let i=0;i<hz;i++){
        for(const a of G.mixer._actions){
          if(a.isScheduled()&&a.enabled&&a.getClip().name.startsWith('MS_Land'))qa.landPeak=Math.max(qa.landPeak,a.getEffectiveWeight());
        }
        qa.step(1,hz);
      }
      if(F.swim||F.lb<.99||F.landed!==b)throw Error('Brak suchego podłoża po lądowaniu');
    };
    qa.move=(seconds,hz)=>{
      const b=F.landed,prev=H.pos.clone(),delta=new T.Vector3(),n=new T.Vector3();
      let dist=0,height=0,pre=0;
      const post=F.post;
      F.post=function(dt){
        n.copy(prev).sub(b.ctr).normalize();
        pre+=delta.subVectors(H.pos,prev).projectOnPlane(n).length();
        return post.call(this,dt);
      };
      try{
        for(let i=0;i<seconds*hz;i++){
          qa.step(1,hz);
          if(F.landed!==b||S.over||window.__PAUSE)throw Error('Pomiar przerwany');
          delta.subVectors(H.pos,prev);
          height+=Math.abs(delta.dot(n));
          dist+=delta.projectOnPlane(n).length();
          prev.copy(H.pos);
        }
      }finally{F.post=post}
      return {tangent:+(dist/seconds).toFixed(4),beforePost:+(pre/seconds).toFixed(4),radial:+(height/seconds).toFixed(4)};
    };
    qa.events=[];
    for (const type of ['mousedown','mouseup']) window.addEventListener(type,e=>qa.events.push({target:e.target.id,type,button:e.button,trusted:e.isTrusted}),true);
    qa.read=()=>({lmb:S.lmb,down:!!S.lmbDown,up:!!S.lmbUp,aim:S.aim,charge:F.W.ch,hold:F.W.hold,mode:F.W.mode,wpn:F.W.wpn,cd:F.W.cd,bh:F.W.bhK||0,hits:F.W.hits||0,clip:S.clip?.n,laser:!!F.W.lz,sparks:F.sparks.length,shots:G.shots.length});
  });
  return p;
}
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);p.on('console',m=>{if(m.text().includes('ERROR'))console.log(m.text().slice(-440))});
 await p.evaluate(()=>{
 const {step}=meridianProbe;
 window.tick=step;window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.94)};
 window.state=()=>[F.landed?.n,F.alt,F.air,F.life.zone?.people.length,F.life.zone?.site?.id,G.H.pos.toArray(),G.renderer.info.render.calls]
 });
 const run=async fn=>console.log(await p.evaluate(fn));
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 await run(()=>{
 const {S,H,scene}=G;S.hover=true;tick(44,60);H.pos.set(-18000,26000,-63000);tick(60,60);
 const stats=[];
 for(const hz of [30,60,120]){
 tick(hz*2,hz);S.aim=false;S.lmbDown=S.lmbUp=true;S.lmb=false;
 let frames=0,waves=0,max=0;
 for(let f=0;f<.64*hz;f++){
  H.pos.x+=950/hz;tick(1,hz);
  // NOVA: ślad z kości to NovaSlashTrail (wierzchołki względem bohatera), fala zamachu to jego echo (NovaSlashTrailEcho) zamiast SolarSlash
  const blade=scene.getObjectByName('NovaSlashTrail'),arcs=[];scene.traverse(o=>{if(o.name==='NovaSlashTrailEcho'&&o.visible)arcs.push(o)}); // 3 sloty echa: sprawdzamy każdy widoczny
  if(blade?.visible){
   frames++;const a=blade.geometry.attributes.position;
   for(let j=0;j<blade.geometry.drawRange.count/3+2;j++)max=Math.max(max,Math.hypot(a.getX(j),a.getY(j),a.getZ(j)));
   if(blade.position.distanceTo(H.pos)>.1)throw Error('anchor')
  }
  if(arcs.length){waves++;for(const arc of arcs)if(new G.THREE.Vector3().setFromMatrixPosition(arc.matrixWorld).distanceTo(H.pos)>50)throw Error('arc')}
 }
 stats.push([hz,frames,waves,max]);if(!waves||!frames||!(max<60))throw Error(JSON.stringify(stats))
 }
 return stats
 });
 await run(()=>{
 const {THREE:T,H}=G,b=F.planets.find(b=>b.n==='PIASKOWA');
 const axis=G.sunDir.clone().normalize();
 for(let i=0;i<80;i++){if(F.tH(b,axis)>(b.sea??-1)+.001)break;axis.applyAxisAngle(new T.Vector3(0,1,0),.15)}
 H.pos.copy(b.ctr).addScaledVector(axis,b.R*(1+F.tH(b,axis))+3);
 F.landed=null;H.spd=0;H.gv.copy(axis).multiplyScalar(-280);tick(38,60);F.sky();
 const z=F.life.zone,trees=z.root.getObjectByName("skyline");
 if(!trees?.count||F.landed!==b)throw Error('tree '+trees?.count);
 window.checkView=(x,y,d)=>{
 const c=G.camera;c.up.copy(axis);c.position.set(x,y,d).applyMatrix4(z.frame);c.lookAt(H.pos);c.updateMatrixWorld(true);F.sky()
 };
 checkView(0,14,34);window.zone=z;
 return [b.n,trees.count,trees.geometry.attributes.position.count,H.pos.toArray()]
 });
 await run(()=>{
 const z=zone,q=z.root.getObjectByName('skyline'),mat=new G.THREE.Matrix4();
 let max=0;for(let i=0;i<q.count;i++){q.getMatrixAt(i,mat);const a=mat.elements;max=Math.max(max,Math.hypot(a[12],a[14]))}
 const alive=z.people.filter(o=>!o.person&&o.hp>0),num=alive.length,rigged=alive.filter(o=>o.rig?.obj.parent===z.root).length; // z modelem (GLB) albo proceduralne (4 łapy)
 if(z.root.getObjectByName('leg').count||z.root.getObjectByName('paw').count!==4*(num-rigged)||!num||max<1350)throw Error('population '+[num,rigged,z.root.getObjectByName('paw').count,max]);
 return [num,rigged,max]
 });
 if(mode==='movie')await save('plain');
 await run(()=>{
 const z=zone,o=z.people.find(o=>!o.hostile&&!o.person);
 const {camera:c,THREE:T}=G,d=new T.Vector3(Math.sin(o.yaw+1.12),0,Math.cos(o.yaw+1.12)).transformDirection(z.frame);
 c.position.copy(o.world).addScaledVector(d,16).addScaledVector(c.up,2);c.lookAt(o.world);c.updateMatrixWorld(true);F.sky();return 'close'
 });
 if(mode==='movie')await save('fox');
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
