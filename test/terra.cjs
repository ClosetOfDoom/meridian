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
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.error('console',m.text().slice(0,250))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
    const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
    return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}});
  });
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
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
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);p.on('console',m=>{if(m.text().includes('ERROR'))console.log(m.text().slice(-440))});
 await p.evaluate(async()=>{
 const {H,S,THREE:T,camera:c,keys}=G,V=(...a)=>new T.Vector3(...a),{step}=meridianProbe;
 const {ground}=await import('./motion/terra.js');
 window.landAt=(i,hz,angle=.5,alt=.15)=>{
 const b=F.planets[i],n=V(Math.sin(angle),.8,-Math.cos(angle)).normalize();
 H.pos.copy(b.ctr).addScaledVector(n,ground(b,n,F.tH)+alt);H.spd=0;H.gv.set(0,0,0);H.boost=0;S.hover=true;F.landed=null;F.lift=0;F.windup=0;
 H.q.setFromUnitVectors(V(0,0,1),n.clone().negate());step(hz,hz);
 if(F.landed!==b)throw Error('landing failed '+i+' '+F.alt);
 return {world:b.n,wet:F.swim,a:F.air?.opacity};
 };
 window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.92)};
 window.e=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));
 window.grow=(k=0)=>{
 F.landed=null;F.windup=0;F.W.cd=0;F.W.wpn=3;S.lmbDown=S.lmb=true;S.aim=true;S.hover=true;
 H.pos.set(4200+k*40000,14000,2300);H.q.identity();H.spd=0;H.gv.set(0,0,0);c.position.copy(H.pos);c.quaternion.identity();step(1,60);S.lmb=false;S.lmbUp=true;
 const b=F.planets.at(-1);if(!b.made)throw Error('no birth');
 window.newborn=b;window.look=()=>{H.pos.copy(b.ctr).add(V(0,900,3520));H.gv.set(0,0,0);H.spd=0;S.hover=true;
 c.position.copy(H.pos);c.up.set(0,1,0);c.lookAt(b.ctr);c.updateMatrixWorld();F.sky();G.heroRoot.visible=false;G.ring.visible=false};
 }
 });
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 for(const hz of [30,60,120])console.log('flight',await p.evaluate(async hz=>{
 const {ground}=await import('./motion/terra.js'),{H,S,THREE:T}=G,{step}=meridianProbe,b=F.planets[2],V=(...a)=>new T.Vector3(...a);
 const n=V(Math.sin(.61),.9,-Math.cos(.61)).normalize(),t=V().crossVectors(n,V(0,0,1)).normalize(),rt=V().crossVectors(n,t).normalize();
 if(b.reference){b.mesh.geometry.dispose();b.mesh.geometry=b.reference;b.reference=null} b.pits=[];F.depart=null;const rad=ground(b,n,F.tH);
 H.pos.copy(b.ctr).addScaledVector(n,rad+150);H.spd=0;H.gv.copy(n).multiplyScalar(-102);H.boost=0;S.hover=true;F.landed=null;F.lift=0;F.windup=0;F.megaT=0;
 H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(rt,n,t));
 let i=0;while(i<5*hz&&!F.landed){step(1,hz);i++}
 if(F.landed!==b)throw Error('landing failed');step(hz,hz);
 const impact=F.impact,sky=F.air?.opacity;e();step(Math.round(hz*.18),hz);
 if(!F.windup||!F.landed)throw Error('start timing');step(Math.round(hz*.82),hz);
 const depth=rad-ground(b,n,F.tH),height=F.alt;
 if(!(depth>4&&height>70&&!F.landed))throw Error('start failed '+[depth,height]);
 step(hz*9,hz);if(F.landed||F.alt<550)throw Error("departure failed "+F.alt);
 return {hz,impact,sky,seconds:i/hz,depth,height,after10:F.alt,landed:F.landed?.n}
 },hz));
 for(const [hz,k] of [[30,0],[120,1]])console.log('accretion',await p.evaluate(([hz,k])=>{
 const {step}=meridianProbe;
 G.S.hover=true;F.megaT=0;F.res=1000;const n0=F.planets.length;grow(k);const b=newborn;
 if(F.planets.length!==n0+1||b.birth>=1)throw Error('no fresh planet');
 const order=['dust','planetesimals','accretion','magma','crust'];
 let prev=0,prevPhase=0,prevMass=0,prevObj=1e9,tDone=null,max=0;
 for(let i=1;i<=hz*8;i++){step(1,hz);look();const t=i/hz,k=b.birth;
 if(!(k>=prev&&k<=1))throw Error('birth not monotone '+[t,prev,k]);
 if(k===1&&tDone===null){tDone=t}
 if(b.stats){const ph=order.indexOf(b.stats.phase);if(ph<prevPhase)throw Error('phase order '+b.stats.phase);prevPhase=ph;
 if(b.stats.objects>prevObj)throw Error('objects grew');prevObj=b.stats.objects;
 if(b.mass<prevMass-1e-6)throw Error('mass fell '+[prevMass,b.mass]);prevMass=b.mass}
 max=Math.max(max,k-prev);prev=k}
 if(tDone===null)throw Error('never finished');
 if(Math.abs(tDone-5)>.15)throw Error('accretion should take 5 s, took '+tDone);
 if(!b.made||b.evolve||b.birth!==1||b.mass!==1||b.size!==1||!b.grp.visible)throw Error('formation incomplete');
 return {hz,r:b.R,seconds:tDone,max,mass:b.mass}
 },[hz,k]));
 if(errors.length)throw Error(errors.join());
}finally{await browser.close()}
})()
