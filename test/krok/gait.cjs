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
  await require('./offline.cjs')(p,u.href);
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
 const {H,keys,THREE:T,camera:c,heroModel}=G,{step}=meridianProbe,B={};
 heroModel.traverse(o=>{if(o.isBone)B[o.name.replace(/^.*?(Left|Right)/,'$1')]=o});
 F.life.travel(0);step(440,60);
 window.pos=o=>B[o].getWorldPosition(new T.Vector3()).sub(H.pos).applyQuaternion(H.q.clone().invert());
 window.measure=()=>['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot'].map(k=>pos(k).toArray().map(x=>+x.toFixed(2)));
 window.walk=(k,hz=60)=>{keys.KeyW=true;keys.ControlLeft=k===0;keys.ShiftLeft=k===2;step(hz*.6,hz)};
 window.pic=side=>{
 const target=H.pos.clone().addScaledVector(G.up,4);
 c.position.copy(target).addScaledVector(side?G.right:G.fwd,10);c.up.copy(G.up);c.lookAt(target);c.updateMatrixWorld();F.sky();G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.91)
 };
});
for(const hz of [30,60,120])for(let i=0;i<3;i++){
 const result=await p.evaluate(([hz,i])=>{
 const {H,keys}=G;
 keys.KeyW=false;
 if(!F.life.travel(0))throw Error('arrival');
 meridianProbe.step(7*hz,hz);walk(i,hz);
 let knee=0,feet=0,hip=0;
 for(let j=0;j<hz;j++){
  meridianProbe.step(1,hz);const m=measure();
  knee=Math.max(knee,Math.abs(m[2][0]-m[3][0]));
  feet=Math.max(feet,Math.abs(m[4][0]-m[5][0]));
  hip=Math.max(hip,Math.abs(m[0][0]-m[1][0]));
 }
 if(!F.landed||Math.abs(F.stepInfo.v-[8.5,32,50][i])>.3)throw Error('blocked');
 return {hz,i,knee,feet,hip}
 },[hz,i]);
 console.log(result);
 if(!process.env.BASELINE&&(!(result.knee<result.hip*1.4)||!(result.feet<result.hip*1.12)))throw Error('wide stance');
}
if(errors.length)throw Error(errors.join(','));
console.log(process.env.BASELINE?'POMIAR (BASELINE: bez sprawdzania rozstawu)':'KROK gait PASS 9 (rozstaw kolan < 1,4 i stóp < 1,12 rozstawu bioder; chód, bieg, sprint przy 30/60/120 Hz)');
}finally{await browser.close()}})().catch(e=>{console.error('KROK gait FAIL',e);process.exit(1)})
