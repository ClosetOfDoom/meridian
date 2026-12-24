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
 window.newborn=b;window.look=()=>{H.pos.copy(b.ctr).add(V(0,1350,5120));H.gv.set(0,0,0);H.spd=0;S.hover=true;
 c.position.copy(H.pos);c.up.set(0,1,0);c.lookAt(b.ctr);c.updateMatrixWorld();F.sky();G.heroRoot.visible=false;G.ring.visible=false};
 }
 });
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 const run=async fn=>console.log(await p.evaluate(fn));
 await run(()=>{
 const {S,H,THREE:T,camera:c}=G, {step}=meridianProbe,V=(...a)=>new T.Vector3(...a),W=F.W;
 window.tick=step;window.check=(v,m)=>{if(!v)throw Error(m)};
 H.pos.set(4200,14000,2300);H.q.identity();H.spd=0;H.gv.set(0,0,0);S.hover=true;F.landed=null;F.spWant=true;
 step(50,60);window.view=(pt,x,y,z)=>{c.position.copy(pt).add(V(x,y,z));c.up.set(0,1,0);c.lookAt(pt);c.updateMatrixWorld();F.sky()};
 window.report=()=>[S.hp,H.punch,S.shake,W.blade,F.blade()?.visible,G.shots.length];
 const pos=F.spirit.root.position;view(pos,6,6,14);return [F.spirit.root.visible,pos.toArray(),report()]
 });await save('bird');
 await run(()=>{const {S}=G;F.spWant=false;tick(90,60);S.aim=true;F.W.wpn=0;F.W.cd=0;S.lmbDown=S.lmb=true;tick(1,60);check(G.S.hp===100&&!G.S.shake&&!G.H.punch&&!F.blade().visible&&G.shots.length,'shot');return report()});await save('shot');
 await run(()=>{const {S}=G;S.lmb=false;S.lmbUp=true;tick(60,60);S.aim=false;S.lmbDown=S.lmb=true;tick(9,60);check(F.blade().visible,'sword');return report()});await save('slash');
 await run(()=>{const {S}=G;S.lmb=false;S.lmbUp=true;tick(200,60);check(!F.blade().visible,'sheathe');return report()});
 await run(()=>{const {S}=G;F.W.wpn=1;S.aim=true;S.lmbDown=S.lmb=true;tick(177,60);S.lmb=false;S.lmbUp=true;tick(1,60);
 const s=F.sparks.at(-1),v=s.v.clone(),p=s.g.position.clone();tick(48,60);const err=p.addScaledVector(v,.8).distanceTo(s.g.position);check(err<.01,'trajectory '+err);return [s.big,err]});
 await run(()=>{
 const s=F.sparks.at(-1),q=F.planets[1],other=F.planets[2],axis=other.ctr.clone().sub(q.ctr).normalize();
 s.g.position.copy(q.ctr).addScaledVector(axis,-q.R-s.rc-135);s.v.copy(axis).multiplyScalar(2600);
 tick(12,60);check(s.captured&&q.absS===s,'contact');const p=s.g.position.clone();
 window.follow=()=>view(p,0,q.R*.35,2.4*q.R);follow();
 tick(39,60);check(s.g.position.distanceTo(p)<.001,'moving target');follow();return [q.n,q.absK,s.v.length()]
 });await save('capture');
 await run(()=>{tick(87,60);follow();check(F.planets.filter(q=>q.absT>0).length===1&&G.S.buffs.titan>0,'Titan');return [G.S.buffs.titan,G.S.buffs.light,G.S.shake]});await save('reward');
 await run(()=>{const s=F.sparks.at(-1);view(s.g.position,0,0,s.rc*1.14);tick(1,60);view(s.g.position,0,0,s.rc*1.14);return ['proximity',s.r2.material.opacity]});await save('near');
 await run(()=>{F.spWant=true;tick(810,60);return ['after',G.S.buffs.titan,G.S.buffs.light,G.S.shake,F.air,document.getElementById('flash').style.opacity]});await save('after');
 await run(()=>{F.spWant=false;tick(60,60);return report()});
 await run(()=>{const b=window.b=F.planets[0];F.cleave(b,new G.THREE.Vector3(.82,.2,.6).normalize());tick(60,60);view(b.ctr,0,0,b.R*3.2);return [b.n,b.cutT]});await save('cut');
 await run(()=>{tick(320,60);view(b.ctr,0,0,b.R*3.2);return b.cutT});await save('cut2');
 await run(()=>{tick(60,60);check(!b.shards&&!b.mesh.visible,'end');return b.absPh});
 await run(()=>{
 const stats=[];
 for(const hz of [30,60,120]){
 const {H,S}=G;H.pos.set(4200,14000,2300);H.spd=0;H.gv.set(0,0,0);
 F.W.wpn=1;F.W.cd=0;S.aim=true;S.lmbDown=S.lmb=true;tick(3*hz,hz);S.lmb=false;S.lmbUp=true;tick(1,hz);
 const s=F.sparks.at(-1);check(s?.big&&s.t<.1,'launch');const p=s.g.position.clone(),v=s.v.clone();
 H.gv.x+=60;const n=Math.floor(.8*hz),dir=v.clone().normalize();tick(n,hz);const e=p.addScaledVector(v,n/hz).distanceTo(s.g.position);tick(hz,hz);check(s.v.clone().normalize().distanceTo(dir)<1e-4&&s.v.length()>v.length()*1.05,'acceleration');/* po 1 s strzała przyspiesza po tej samej prostej (GODLIKE §12) */check(e<.01,'trajectory');stats.push([hz,e]);
 s.life=0;tick(hz,hz)
 }
 return stats
 });
 if(errors.length)throw Error(errors.join(','));
}finally{await browser.close()}
})()
