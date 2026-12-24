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
 await p.waitForFunction(()=>F.beasts.length>1);
 await run(()=>{
 window.key=code=>dispatchEvent(new KeyboardEvent('keydown',{code}));
 window.shot=(hz,sec)=>{key('Digit8');tick(hz,hz);G.S.aim=true;G.S.lmbDown=G.S.lmb=true;tick(Math.round(sec*hz),hz);G.S.lmb=false;G.S.lmbUp=true;tick(1,hz);G.S.aim=false};
 window.info=()=>[F.bhs.length,F.sparks.length,F.boss?.state,F.boss?.hp,G.S.hp,G.H.pos.toArray().map(Math.round),F.boss?.pos.toArray().map(Math.round)];
 return info()
 });
 for(const hz of [30,60,120])console.log(await p.evaluate(hz=>{
 const {H,S}=G;
 function check(c,k){if(!c)throw Error(k+' '+hz+' '+JSON.stringify(info()))}
 function until(fn,seconds=15){for(let i=0;i<seconds*hz;i++){if(fn())return;tick(1,hz)}check(false,'Timeout '+fn)}
 // Każdy przebieg (30/60/120 Hz) startuje z pełnym zdrowiem: pasywny gracz z poprzedniego przebiegu
 // nie może zginąć od trafień, które ten test sam wymusza (PANTHEON: szarże fazy III trafiają stojący cel).
 S.hp=100;
 const n=F.bhs.length,src=F.bhs[0];
 shot(hz,hz===60?2.45:.13);
 check(F.sparks.some(x=>x.big===(hz===60)),'shot');
 until(()=>F.boss);
 const b=F.boss;
 check(b.encounter.source===src&&F.bhs.length===n-1&&!F.sparks.length,'impact');
 until(()=>b.state==='emerge');check(!src.g.visible&&!src.halo.visible,'visible');
 F.shotHit(b.pos,1);check(b.hp===84,'spawn shield');
 const bones=Array.from({length:26},(_,i)=>b.g.getObjectByName('Spine'+String(i).padStart(2,'0')));
 check(bones.every(Boolean),'bones');
 const frame=()=>bones.map(x=>x.getWorldPosition(new G.THREE.Vector3()));
 const zero=frame(),lens=zero.slice(1).map((x,i)=>x.distanceTo(zero[i]));
 const normal=H.pos.clone().sub(src.ctr).normalize(),cross=[19,12,6,0].map(()=>-1);
 let err=0,maxAngle=0,steps=0,prev=null;
 while(b.state!=='tele'&&steps++<hz*9){
  tick(1,hz);const now=frame();
  check(now[19].distanceTo(b.pos)<.01,'head anchor');
  for(let i=0;i<25;i++)err=Math.max(err,Math.abs(now[i].distanceTo(now[i+1])-lens[i]));
  const q=bones.map(x=>x.getWorldQuaternion(new G.THREE.Quaternion()));
  if(prev)for(let i=0;i<20;i++)maxAngle=Math.max(maxAngle,prev[i].angleTo(q[i])*hz);
  prev=q;
  [19,12,6,0].forEach((ix,k)=>{if(cross[k]<0&&now[ix].clone().sub(src.ctr).dot(normal)>0)cross[k]=steps/hz})
 }
 check(b.state==='tele'&&cross.every((t,k)=>t>0&&(!k||t>cross[k-1])),'emergence '+cross);
 check(err<.01&&maxAngle<8.01,'bone length or velocity '+err+' '+maxAngle);
 const metrics={cross,err,maxAngle};
 
 const hp=S.hp;
 if(hz===60){G.keys.KeyY=true;tick(2,hz);G.keys.KeyY=false}
 until(()=>b.state==='recover');
 check(hz===60?S.hp===hp:S.hp<hp,'avoid');
 function shoot(){F.shotHit(b.pos,2)}
 const hp0=b.hp;shoot();check(Math.abs(hp0-b.hp-2*F.damage.POWER.bolt)<1e-6,'double '+hp0);
 if(hz===30){F.respawn();check(!F.boss&&F.bhs.includes(src)&&src.g.visible,'reset');return [30,metrics,'small / dash / reset']}
 for(let i=0;i<17;i++)shoot();
 until(()=>b.state==='volley');check(b.encounter.phase===2,'phase2');
 until(()=>b.state==='circle');
 for(let i=0;i<24;i++)shoot();
 until(()=>b.encounter.phase===3);
 const hp3=S.hp;
 until(()=>b.state==='lunge');until(()=>b.state==='tele');check(S.hp<hp3,'phase 3 lunge hits a static target');until(()=>b.state==='lunge');
 for(let i=0;i<40;i++)shoot();
 check(b.state==='fall','fall');
 const res=F.res;until(()=>!F.boss);
 tick(hz,hz);check(F.res===res+700&&F.bhs.length===n-1&&!F.beasts.includes(b),'reward');
 snap();return [hz,metrics,info(),'all phases, reward OK']
 },hz));
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
