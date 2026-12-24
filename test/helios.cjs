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
  const p=await browser.newPage({viewport:{width:1152,height:648}});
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
 const r=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await launch(r);p.on('console',m=>{if(m.text().includes('ERROR'))console.log(m.text().slice(-800))});
 await p.evaluate(async()=>{await F.archerReady;meridianProbe.land(60)});
 async function snap(name){
 const data=await p.evaluate(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.91)});
 require('fs').writeFileSync(name+'.jpg',Buffer.from(data.split(',')[1],'base64'))}
 for(const hz of [30,60,120]){
 const measures=await p.evaluate(hz=>{
 const {S,keys}=G,w=F.W,step=n=>meridianProbe.step(Math.round(n*hz),hz);
 keys.KeyW=true;keys.ControlLeft=true;step(.5);const walk=F.stepInfo.v;keys.ControlLeft=false;step(.5);const run=F.stepInfo.v;
 keys.ShiftLeft=true;step(.5);const sprint=F.stepInfo.v;keys.ShiftLeft=false;
 w.wpn=2;S.aim=true;S.lmbDown=S.lmb=true;
 let err=0;
 for(let i=0;i<Math.round(1.15*hz);i++){
 step(1/hz);const T=G.THREE,A=new T.Vector3(),v=new T.Vector3(),h=n=>G.heroModel.getObjectByName('mixamorig'+n);
 for(const side of ['Left','Right'])A.add(h(side+'Hand').getWorldPosition(new T.Vector3()).lerp(h(side+'HandMiddle1').getWorldPosition(v),.78));
 err=Math.max(err,A.multiplyScalar(.5).distanceTo(F.solar.cloud.position))}
 return {walk,run,sprint,err,k:w.lzK,phase:F.stridePhase}},hz);console.log(hz,measures);if(!(measures.err<.001&&measures.k===1&&measures.walk<measures.run&&measures.run<measures.sprint))throw Error('movement or charge');
 if(hz===30){
 await snap('charge');
 await p.evaluate(()=>{const {camera:c,H,up,right,fwd}=G;c.position.copy(H.pos).addScaledVector(right,13).addScaledVector(up,7).addScaledVector(fwd,5);c.lookAt(F.solar.cloud.position.clone().lerp(H.pos.clone().addScaledVector(up,6),.55));c.updateMatrixWorld()});await snap('side');
 }
 console.log(await p.evaluate(hz=>{G.S.lmb=false;G.S.lmbUp=true;meridianProbe.step(Math.round(.4*hz),hz);return F.W.lz},hz));
 if(hz===30)await snap('bolt');
 const contact=await p.evaluate(hz=>{F.cp=-.42;meridianProbe.step(Math.round(hz*.56),hz);return F.W.lz},hz);console.log('impact',contact);if(contact?.hit!=='planet')throw Error('planet impact');
 if(hz===30)await snap('impact');await p.evaluate(()=>F.cp=0);
 await p.evaluate(hz=>{G.keys.KeyW=false;G.S.aim=false;meridianProbe.step(hz*2,hz)},hz);
 }
 await p.evaluate(()=>{F.cp=.22;meridianProbe.step(40,60);F.W.wpn=0;F.solarCut();meridianProbe.step(22,60)});
 console.log('waves',await p.evaluate(()=>G.scene.children.filter(c=>c.material?.uniforms?.cut?.value).map(c=>c.position.clone().project(G.camera).toArray())));await snap('wave');await p.evaluate(()=>meridianProbe.step(6,60));await snap('wave2');
 const tests=await p.evaluate(()=>{
 const {S,H,THREE:T}=G,w=F.W,step=n=>meridianProbe.step(n,60);
 step(150);F.cp=.2;F.ja=90;F.jv=0;S.aim=true;w.wpn=1;step(15);
 function fire(){w.cd=0;S.lmbDown=S.lmb=true;step(6);S.lmb=false;S.lmbUp=true;step(1);
 const s=F.sparks.at(-1);return s}
 const sp=fire(),a=G.A[0];a.alive=true;a.p.copy(sp.g.position).addScaledVector(sp.v,.047);a.s=11;a.rr=Math.hypot(a.p.x,a.p.z);a.a=Math.atan2(a.p.z,a.p.x);a.orb=0;step(6);
 const rock=!a.alive&&sp.micro;step(60);
 const sp2=fire();const e={vel:new T.Vector3(),spin:0,m:new T.Group(),suck:0,dying:0,dead:0};
 e.m.scale.setScalar(13);e.m.position.copy(sp2.g.position).addScaledVector(sp2.v,.042);
 F.derel.push(e);step(6);F.derel.pop();
 // GODLIKE §2: mała strzała rani statek (dawniej kasowała każdy), a dobija dopiero osłabiony
 const left=F.damage.left(e),hurt=sp2.micro&&e.m.visible&&Math.abs(left-7)<1e-6 /* atrapa bez typu = kuter 9 punktów, strzała 2 */;
 step(60);const sp3=fire();e.hp=.2;e.m.position.copy(sp3.g.position).addScaledVector(sp3.v,.042);F.derel.push(e);step(6);F.derel.pop();
 const ship=hurt&&(e.dying>0||e.dead>0||!e.m.visible);
 step(60);w.wpn=2;F.kills=8;const cycle=[];
 for(let i=0;i<3;i++){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}));cycle.push(w.tier)}
 F.cp=.26;step(40);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}));dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}));S.aim=true;S.lmbDown=S.lmb=true;w.cd=0;step(60);S.lmb=false;S.lmbUp=true;step(4);
 const aim=F.solar.beam,from=F.solar.cloud.position;
 const v=new T.Vector3(1,0,0).applyQuaternion(aim.quaternion);
 const install=(a,d)=>{a.alive=true;a.p.copy(from).addScaledVector(v,d);a.s=25;a.rr=Math.hypot(a.p.x,a.p.z);a.a=Math.atan2(a.p.z,a.p.x);a.orb=0};
 install(G.A[2],200);install(G.A[3],420);step(9);
 const first=!G.A[2].alive&&G.A[3].alive;
 step(12);const second=!G.A[3].alive;
 dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}));step(1);
 return {rock,ship,cycle,first,second,cancel:!F.solar.cloud.visible&&!w.lz};
 });
 console.log('targets',tests);
 if(!tests.rock||!tests.ship||tests.cycle.join()!=='1,2,0'||!tests.first||!tests.second||!tests.cancel)throw Error('targets');
 if(errors.length)throw Error(errors.join());
 }finally{await r.close()}
})()
