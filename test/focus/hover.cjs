// MERIDIAN. Zawis (S.hover) nad 350 j. nad powierzchnia: granice i brak regresji grawitacji. node hover.cjs http://127.0.0.1:4173/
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
  p.setDefaultTimeout(120000);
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
 const p=await launch(browser);p.on('console',m=>{if(/TRACE/.test(m.text()))console.log(m.text())});
 const out=[];
 for(const hz of [30,60,120]){
  const r=await p.evaluate(hz=>{
   const {S,H,THREE:T}=G,step=meridianProbe.step,b=F.planets.find(b=>b.n==='PIASKOWA'),R=b.R*(b.size??1);
   const n=new T.Vector3(0,0,1),res={};
   const put=(nd,hover,gv)=>{F.landed=null;F.depart=null;F.lift=0;F.megaT=0;F.megaFly=false;S.hover=hover;H.pos.copy(b.ctr).addScaledVector(n,R+nd);H.gv.set(0,0,0);if(gv)H.gv.set(gv,0,0);H.spd=0;H.boost=0;return H.pos.clone()};
   const drift=(alt,hover,gv,sec=1.5)=>{const p0=put(alt,hover,gv);step(Math.round(sec*hz),hz);return +H.pos.distanceTo(p0).toFixed(3)};
   res.far=drift(1200,true);          // zawis daleko od planety: 0
   res.free=drift(1200,false);        // bez zawisu spadanie dziala
   res.at351=drift(356,true,0,.1);       // tuz nad granica: zawis
   res.at349=drift(344,true,0,.1);         // ponizej: grawitacja dziala
   res.mom=drift(1200,true,40);       // zawis z pedem: nie zatrzymuje
   res.alt=F.alt;
   // czarna dziura: przyciaganie dziala w zawisie
   const bh=F.bhs[0];S.hover=true;F.landed=null;H.pos.copy(bh.ctr).add(new T.Vector3(bh.Rs*6,0,0));H.gv.set(0,0,0);H.spd=0;const q=H.pos.clone();step(Math.round(hz*.5),hz);res.bh=+H.pos.distanceTo(q).toFixed(3);
   // ladowanie: spadanie bez zawisu konczy sie kontaktem
   S.hover=false;F.depart=null;n.set(0,1,0);H.pos.copy(b.ctr).addScaledVector(n,R*(1+F.tH(b,n))+6);H.gv.set(0,0,0);H.spd=0;H.boost=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);step(2*hz,hz);res.landed=F.landed===b;
   return res},hz);
  out.push([hz,r]);console.log(hz,JSON.stringify(r));
  const bad=[r.far!==0&&'far='+r.far,!(r.free>1)&&'free='+r.free,!(r.at351===0)&&'351='+r.at351,!(r.at349>.01)&&'349='+r.at349,!(r.mom>1)&&'mom='+r.mom,!(r.bh>1)&&'bh='+r.bh,!r.landed&&'landed'].filter(Boolean);
  if(bad.length)throw Error('hz '+hz+': '+bad.join(' '));
 }
 if(errors.length)throw Error(errors.join(','));console.log('PASS');
}finally{await browser.close()}})()
