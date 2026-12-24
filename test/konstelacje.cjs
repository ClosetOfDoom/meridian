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
  p.on('console',m=>{if(m.type()==='error'&&!/404|403|accounts.google/.test(m.text())){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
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
 const p=await launch(browser);
 await p.waitForFunction(()=>F.beings.length===9&&F.beings.every(b=>b.actor)&&__M.fen.actor&&__M.apep.actor);
 console.log('status',await p.evaluate(()=>{
 const {rocks,comets,junk}=F.orbits;const {H,S,THREE:T}=G;
 const step=meridianProbe.step;
 const b=F.beings.find(b=>b.d.id==='orion');H.pos.copy(b.g.position).add(new T.Vector3(0,b.d.h*.6,b.d.h*1.6).applyQuaternion(b.g.quaternion));H.spd=0;S.hover=true;
 const bone=b.m.getObjectByName('Grip'),q=bone.quaternion.clone();step(62,60);let angle=q.angleTo(bone.quaternion);F.talk=b;step(35,60);const speech=b.actor.actions.Speak.getEffectiveWeight();F.talk=null;
 const first=rocks[0].p.clone();step(30,60);const moved=first.distanceTo(rocks[0].p);G.astBreak(F.orbits.initial,0);step(1,60);
 const counts=[rocks.length,comets.length,junk.length,G.AN];const gone=!rocks[0].alive;
 const check=[];
 for(const a of [__M.fen,__M.apep]){
 const jaw=a.model.getObjectByName('Mandible');
 a.actor.boss(1/60,'tele',.01,1);const initial=jaw.quaternion.clone();a.actor.boss(1/60,'idle',0,1);
 for(let i=0;i<11;i++)a.actor.boss(1/60,'idle',0,1);check.push(initial.angleTo(jaw.quaternion))
 }
 if(!(gone&&moved>0&&angle>.1&&speech>.8&&check.every(k=>k>.15)))throw Error(JSON.stringify({gone,moved,angle,speech,check}));
 return {counts,moved,gone,angle,speech,check}
 }));
 console.log('combat',await p.evaluate(()=>{
 const {step}=meridianProbe,{apep,fen}=__M;const times=[];
 const beast=F.beasts[0];if(!beast?.mx)throw Error('Missing leviathan');
 F.landed=null;G.H.pos.copy(beast.bh.ctr).addScaledVector(beast.bh.v,beast.bh.Rs*9);G.H.gv.set(0,0,0);G.H.spd=0;beast.state='tele';beast.t=0;beast.angry=true;beast.sc=1;beast.pos.copy(beast.bh.ctr).addScaledVector(beast.bh.u,beast.bh.Rs*3);beast.tgt.copy(G.H.pos);step(1,60);
 if(beast.cur!=='Rage')throw Error('windup '+beast.cur);
 beast.t=1.249;step(2,60);if(beast.cur!=='Lunge')throw Error('lunge '+beast.cur);
 for(const hz of [30,60,120]){
 G.H.inv=20;
 __M.fenWake();fen.vol=.001;step(Math.round(.8*hz),hz);
 const f1=fen.actor.actions.Threat.getEffectiveWeight();step(Math.round(.33*hz),hz);
 const f2=fen.actor.actions.Bite.getEffectiveWeight();fen.active=false;
 __M.apepWake();apep.state='orbit';apep.t=6;apep.tele=.001;apep.spit=6;step(Math.round(.8*hz),hz);
 const a1=apep.actor.actions.Threat.getEffectiveWeight();step(Math.round(.47*hz),hz);
 const a2=apep.actor.actions.Bite.getEffectiveWeight();apep.active=false;
 if(Math.min(f1,f2,a1,a2)<.8)throw Error([hz,f1,f2,a1,a2].join());
 times.push({hz,f1,f2,a1,a2})
 }
 return times
 }));
 if(errors.length)throw Error(errors.join());
console.log('KONSTELACJE PASS (Orion porusza się i mówi, rozbicie asteroidy, szczęki Fenrira i Apepa, zapowiedź i atak Lewiatana, wagi ataków ≥ 0,8 przy 30/60/120 Hz)');
}finally{await browser.close()}
})().catch(e=>{console.error('KONSTELACJE FAIL',e);process.exit(1)})
