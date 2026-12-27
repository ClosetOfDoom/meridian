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
 await p.evaluate(()=>{
 const {step}=meridianProbe;
 window.tick=step;window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.94)};
 window.state=()=>[F.landed?.n,F.alt,F.air,F.life.zone?.people.length,F.life.zone?.site?.id,G.H.pos.toArray(),G.renderer.info.render.calls]
 });
 const run=async fn=>console.log(await p.evaluate(fn));
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 await run(()=>{
 const {S,H,THREE:T}=G;
 window.key=code=>{for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code}))};
 window.check=(ok,what)=>{if(!ok)throw Error(what);console.log('PASS '+what)}
 key('KeyJ');tick(218,30);check(F.landed?.n==='NEMEA','first landing');
 const zone=F.life.zone;window.zone=zone;
 window.move=p=>{H.pos.copy(p);F.ja=F.jv=0;F.gy=undefined;tick(2,60)};
 window.chief=()=>move(zone.people[0].world);
 chief();key('Digit6');tick(2,60);
 check(zone.site.quest===1,'accepted');
 const before=F.res;
 for(const v of zone.tokens)move(v.clone().applyMatrix4(zone.frame));
 check(zone.site.taken===7,'collected');
 chief();key('Digit6');tick(2,60);key('Digit6');tick(2,60);
 check(zone.site.quest===2&&F.res===before+55,'one reward');
 const foe=zone.people.find(o=>o.hostile);
 H.inv=0;const hp=S.hp;
 // drapieżnik najpierw zauważa, potem zapowiada cios (0,95 s): atak ma nadejść w ciągu 4 s, nie wcześniej niż po pół sekundy
 move(foe.world);let wait=0;while(S.hp>=hp&&wait<240){tick(1,60);wait++}check(S.hp<hp,'enemy attack');check(wait>=30,'enemy attack telegraphed');
 // GODLIKE §2: drapieżnik wytrzymuje 5 trafień Błyskiem (dawniej 3)
 let shots=0;while(foe.hp>0&&shots<20){check(F.shotHit(foe.world,1),'projectile hits');shots++}
 check(foe.hp<=0&&shots>=4&&shots<=8,'projectile hits '+shots);
 key('KeyK');tick(430,60);
 check(F.landed?.n==='NEMEA'&&zone.site.id===1,'regional landing');
 check(F.life.travel(0,0),'return');
 tick(430,60);check(zone.site.quest===2&&zone.site.defeated.has(foe.id),'state retained');
 return ['quest',zone.site.taken,zone.site.quest,'hp',hp,S.hp,'res',F.res-before]
 });await save('return');
 for(const [i,hz] of [[1,60],[2,120]]){
 console.log(await p.evaluate(([i,hz])=>{
 key('KeyJ');tick(hz*7,hz);check(F.landed===F.life.worlds[i],'arrival '+hz);
 const b=F.landed;G.S.t=b.period*.65;tick(2,60);check(b.sun.z<-.8,'night');return state()
 },[i,hz]));await save('night'+i)
 }
 await run(()=>{const q=F.life.worlds[0];F.cleave(q,new G.THREE.Vector3(.84,.12,.48));tick(50,60);G.camera.position.copy(q.ctr).add(new G.THREE.Vector3(0,0,3*q.R));G.camera.up.set(0,1,0);G.camera.lookAt(q.ctr);G.camera.updateMatrixWorld();F.sky();check(q.mesh2&&q.capA,'core');return [q.n,q.cutT]});await save('core');
 await run(()=>{tick(400,60);check(!F.life.travel(0)&&!F.life.worlds[0].mesh.visible,'destroyed world locked');return F.life.worlds[0].absPh});
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
