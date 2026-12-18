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
 window.grow=()=>{
 F.landed=null;F.windup=0;F.W.cd=0;F.W.wpn=3;S.lmbDown=S.lmb=true;S.aim=true;S.hover=true;
 H.pos.set(4200,14000,2300);H.q.identity();H.spd=0;H.gv.set(0,0,0);c.position.copy(H.pos);c.quaternion.identity();step(1,60);S.lmb=false;S.lmbUp=true;
 const b=F.planets.at(-1);if(!b.made)throw Error('no birth');
 window.newborn=b;window.look=()=>{H.pos.copy(b.ctr).add(V(0,900,3520));H.gv.set(0,0,0);H.spd=0;S.hover=true;
 c.position.copy(H.pos);c.up.set(0,1,0);c.lookAt(b.ctr);c.updateMatrixWorld();F.sky();G.heroRoot.visible=false;G.ring.visible=false};
 }
 });
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 console.log(await p.evaluate(()=>{
 const {step}=meridianProbe,b=F.planets[0],{H,keys,S,THREE:T}=G;
 let water;
 for(let a=-2.2;a<=3;a+=.4){const n=new T.Vector3(Math.sin(a),.8,-Math.cos(a)).normalize();if(F.tH(b,n,true)<b.sea-.003){water=a;break}}
 if(water===undefined)throw Error('sea');
 const wet=landAt(0,60,water);e();step(33,60);
 if(F.landed||b.pits?.length||!wet.wet)throw Error('water launch');
 F.depart=null;landAt(2,60,.55);keys.Space=true;step(100,60);keys.Space=false;step(8,60);
 const pit=F.planets[2].pits.at(-1);
 if(F.landed||pit.r<78)throw Error('megaJump');
 return {wet,r:pit.r,mega:F.megaFly}
 }));
 await p.evaluate(()=>{const b=F.planets[0];G.H.pos.copy(b.ctr).add(new G.THREE.Vector3(0,0,11000));G.H.gv.set(0,0,0);G.H.spd=0;G.S.hover=true;F.megaT=0;F.megaFly=false;F.depart=null;F.cleave(b,new G.THREE.Vector3(.82,.22,.52).normalize());meridianProbe.step(110,60);
 const c=G.camera;c.position.copy(b.ctr).add(new G.THREE.Vector3(0,0,10600));c.lookAt(b.ctr);c.updateMatrixWorld();F.sky();G.heroRoot.visible=false;G.ring.visible=false;});
 await save('cut');
 if(errors.length)throw Error(errors.join());
}finally{await browser.close()}
})()
