// MERIDIAN. Node 20+ i Playwright, test na osobnej, czystej sesji lokalnej gry.
// node test-luk.cjs http://127.0.0.1:4173/
'use strict';
const path=require('node:path');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('Podaj lokalny URL gry');
const summary=[],errors=[];
async function launch(browser,normal=false){
  const u=new URL(address);
  if(!normal)u.searchParams.set('test','1');else u.searchParams.delete('test');
  const p=await browser.newPage({viewport:{width:960,height:540}});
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
    qa.events=[];
    for (const type of ['mousedown','mouseup']) window.addEventListener(type,e=>qa.events.push({target:e.target.id,type,button:e.button,trusted:e.isTrusted}),true);
    qa.read=()=>({lmb:S.lmb,down:!!S.lmbDown,up:!!S.lmbUp,aim:S.aim,charge:F.W.ch,hold:F.W.hold,mode:F.W.mode,wpn:F.W.wpn,cd:F.W.cd,bh:F.W.bhK||0,hits:F.W.hits||0,clip:S.clip?.n,laser:!!F.W.lz,sparks:F.sparks.length,shots:G.shots.length});
  });
  return p;
}
async function aimCanvas(p){
 await p.waitForFunction(()=>getComputedStyle(document.getElementById('load')).display==='none'||getComputedStyle(document.getElementById('load')).pointerEvents==='none');
 const point=await p.evaluate(()=>{
   const c=G.renderer.domElement;
   for(const u of [.5,.4,.6,.35,.65])for(const v of [.55,.4,.6,.25]){
     const x=Math.floor(innerWidth*u),y=Math.floor(innerHeight*v);
     if(document.elementFromPoint(x,y)===c)return {x,y};
   }
   throw Error('Element interfejsu zasłania #c. '+document.elementsFromPoint(innerWidth/2,innerHeight/2).map(o=>o.tagName+'#'+o.id+'.'+o.className).join(' '));
 });
 await p.mouse.move(point.x,point.y);
}
async function check(browser,hz){
 const p=await launch(browser);
 try{
  await p.evaluate(async fps=>{
    if(!await F.archerReady)throw Error('Nie załadowano modułu łuku.');
    meridianProbe.land(fps);
    meridianProbe.sample=()=>{
     const {THREE:T,heroModel:hero}=G,{bow,status}=F.archer;
     const V=(...a)=>new T.Vector3(...a);
     const pos=key=>(hero.getObjectByName('mixamorig'+key)||hero.getObjectByName('mixamorig:'+key)).getWorldPosition(V());
     const left=pos('LeftHand').lerp(pos('LeftHandMiddle1'),.82);
     const right=pos('RightHand').lerp(pos('RightHandMiddle1'),.87);
     const socket=bow.g.getWorldPosition(V());
     const cord=bow.strings.map(o=>o.localToWorld(V(0,-.5,0)));
     const unit=hero.getWorldScale(V()).y;
     const axis=G.camera.getWorldDirection(V());
     const old=F.sparks.at(-1);
     return {name:status.clip,weight:status.weight,stance:status.full,visible:bow.g.visible,arrow:bow.g.visible&&bow.head.visible,
       hold:F.W.hold,power:F.W.bhK||0,n:F.sparks.length,big:old?.big,
       grip:socket.distanceTo(left)/unit,nock:Math.max(...cord.map(x=>x.distanceTo(right)))/unit,
       angle:axis.angleTo(left.clone().sub(right))*180/Math.PI,draw:bow.limb.morphTargetInfluences[0],
       rear:pos('RightFoot').sub(pos('LeftFoot')).dot(axis)/unit,
       tip:status.tip.toArray(),spawn:old?.g.position.toArray(),v:old?.v.toArray(),scale:unit};
    }
  },hz);
  await aimCanvas(p);
  const step=async t=>p.evaluate(([n,f])=>{meridianProbe.step(n,f);return meridianProbe.sample()},[Math.max(1,Math.round(hz*t)),hz]);
  const expect=(ok,what)=>{if(!ok)throw Error(hz+' '+what)};
  await p.keyboard.press('2');await p.mouse.down({button:'right'});await step(.4);
  await p.mouse.down();let cancel=await step(.50);
  expect(cancel.visible&&cancel.arrow&&cancel.name==='MS_Draw','naciąg');
  await p.keyboard.press('1');await step(.06);await p.keyboard.press('2');await p.mouse.up();
  const back=await step(.15);
  expect(!back.visible&&back.n===cancel.n,'duch po zmianie broni');
  await step(.8);
  const row={hz,swap:true};
  for(const [which,duration] of [['quick',.10],['mid',.60],['full',2.92]]){
   await p.mouse.down();
   const before=await step(duration);
   if(which==='mid')expect(before.arrow&&before.name==='MS_Draw','strzała przy małym naciągu');
   if(which==='full'){
    expect(before.visible&&before.arrow&&before.name==='MS_Anchor'&&before.draw>.99&&before.power>.99,'pełen naciąg');
    expect(before.stance>.98&&before.rear<-.48,'pozycja tylnej stopy');
    expect(before.grip<.0001&&before.nock<.0001,'kontakt rąk');
    expect(before.angle<2.5,'błąd kąta w stosunku do kamery '+before.angle);
    row.grip=before.grip.toExponential(2);row.nock=before.nock.toExponential(2);row.angle=+before.angle.toFixed(3);
    const paused=await p.evaluate(()=>{for(let i=0;i<5;i++)__M.update(0);return meridianProbe.sample()});
    expect(paused.n===before.n&&paused.hold===before.hold&&paused.draw===before.draw,'zmiana w czasie dt=0');
   }
   await p.mouse.up();
   const shot=await step(0);row[which]=shot.n-before.n;
   expect(row[which]===1&&shot.big===(which==='full'),'liczba lub klasa pocisku '+which);
   expect(!shot.arrow&&shot.name==='MS_Loose','zwolnienie '+which);
   if(which==='full'){
    const d=Math.hypot(...shot.spawn.map((x,i)=>x-before.tip[i]));
    row.spawnOffset=+d.toFixed(4);
    expect(Math.abs(d-2.8*1.05)<.06,'punkt wylotu');
    const end=await step(.117);expect(Math.abs(end.draw)<.06,'powrót cięciwy');
   }
   const end=await step(which==='full'?1.0:1.55);
   expect(!end.visible&&!end.name,'pozostałość broni '+which);
  }
  await p.mouse.up({button:'right'});console.log(JSON.stringify(row));
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   for(const hz of [30,60,120])await check(browser,hz);
   if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=2});
