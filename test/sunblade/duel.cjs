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
  const p=await browser.newPage({viewport:{width:704,height:396}});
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
 const {S,H,keys}=G;S.hover=true;tick(90,60);H.pos.set(-18000,26000,-63000);tick(60,60);
 window.press=(aim=false)=>{S.aim=aim;S.lmbDown=S.lmb=true};
 window.release=()=>{S.lmb=false;S.lmbUp=true};
 window.tap=(aim=false)=>{press(aim);release()};
 window.test=(mode,hz)=>{
  const W=F.W,start=W.hits||0,prev=W.sunNova||0,shots=W.sunSalvo||0;
  const wait=t=>tick(Math.round(t*hz),hz);
  const check=(v,desc)=>{if(!v)throw Error([mode,hz,desc,W.sunMove,W.hits,W.sunNova,W.sunSalvo,W.cd])};
  S.aim=false;wait(1.7);
  tap();wait(.39);tap();wait(.5);
  check(W.hits===start+2,'pair');
  if(mode==='single'){wait(1.7);press();wait(1.64);release()}
  else if(mode==='Nova'||mode==='swap'||mode==='pause'){
   press();wait(.96);check(W.hits===start+2&&F.duel.held,'pre-release');
   if(mode==='swap'){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));wait(.1);release();wait(.3);check(W.wpn===1&&!F.duel.held&&prev===(W.sunNova||0),'switch');for(let i=0;i<3;i++)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));return mode}
   if(mode==='pause'){for(let i=0;i<2;i++)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'}));release();wait(.4);check(!F.duel.held&&prev===(W.sunNova||0),'pause');return mode}
   release()
  }else{
   keys.KeyA=mode==='West';keys.KeyD=mode==='East';keys.KeyW=mode==='Fall';tap(mode==='Arc')
  }
  wait(.55);
  keys.KeyA=keys.KeyD=keys.KeyW=S.aim=false;
  check(W.sunMove===(mode==='single'?'Nova':mode),'direction');
  if(mode==='Nova'||mode==='single')check(W.sunNova===prev+1,'wave');
  else if(mode==='Arc')check(W.sunSalvo===shots+1&&W.hits===start+2,'salvo');
  else check(W.hits===start+3,'exact hits');
  return mode
 };
 return G.acts.Slash_2.getClip().duration
 });
 for(const hz of [30,60,120])for(const mode of ['Crown','West','East','Fall','Arc','Nova','swap','pause','single'])console.log(hz,await p.evaluate(([m,h])=>test(m,h),[mode,hz]));
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
