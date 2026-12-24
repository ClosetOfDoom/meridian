// MERIDIAN. Run against an isolated local server, with Playwright and Chromium.
// node test-zoom.cjs http://127.0.0.1:4173/ [--baseline] [--frames=local-folder]
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('Use a local game copy');
address.searchParams.set('test','1');
const save=process.argv.find(x=>x.startsWith('--frames='))?.slice(9);
const baseline=process.argv.includes('--baseline'),movie=process.argv.includes('--movie');
const isFree=process.argv.includes('--free');
function init({fps,free}){
 const game=window.__M,{H,S,heroRoot,keys,camera,THREE:T}=game;
 if(!free){game.TESTSTART();S.mode='camp'}
 S.hover=false;
 H.pos.set(2200,3300,4600);H.spd=130;H.boost=H.strV=H.bank=H.yawV=H.pitchV=0;
 H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI+.38);
 const bone=id=>heroRoot.getObjectByName('mixamorig'+id)||heroRoot.getObjectByName('mixamorig:'+id);
 const pos=id=>bone(id).getWorldPosition(new T.Vector3());
 const ndc=id=>pos(id).project(camera);
 const update=dt=>{game.update(dt);heroRoot.updateMatrixWorld(true);camera.updateMatrixWorld(true)};
 const report=()=>{
  const head=ndc('Head'),foot=Math.min(ndc('LeftFoot').y,ndc('RightFoot').y);
  const a=ndc('RightArm'),b=ndc('RightForeArm'),c=ndc('RightHand');
  const rel=camera.worldToLocal(H.pos.clone());
  const span=(head.y-foot)*50;
  // Verify the visible DOM reticle against this tick's world projection.
  const ret=document.getElementById('ret');
  const match=ret.style.transform.match(/translate\(([-.0-9]+)px,\s*([-.0-9]+)px\)/);
  const mark=(G.lock.p?.clone()||H.pos.clone().addScaledVector(G.fwd,700)).project(camera);
  const retPx=match&&ret.style.display!=='none'?Math.hypot(+match[1]-(mark.x+1)*innerWidth/2,+match[2]-(1-mark.y)*innerHeight/2):999;
  const clearance=(mark.y-head.y)/2;
  if(!Number.isFinite(span+rel.z+c.x))throw Error('non-finite projection');
  return {span,retPx,clearance,depth:-rel.z,fov:camera.fov,headY:head.y,footY:foot,side:c.x-a.x,down:b.y-c.y,elbowOut:b.x-a.x,speed:H.spd,boost:H.boost,zenith:window.__MS.flight.weights.Zenith};
 };
 let tick=0;
 window.zi={
   warm(){for(let i=0;i<fps*2;i++)update(1/fps);return report()},
   run(n,render){
    for(let i=0;i<n;i++){
     keys.ShiftLeft=tick>=fps&&tick<fps*4;
     update(1/fps);tick++;
    }
    const stats=report();
    if(render){game.comic.uniforms.uTime.value=S.t;game.composer.render();stats.img=game.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]}
    return stats;
   },
   more(){
    keys.ShiftLeft=true;for(let i=0;i<2*fps;i++)update(1/fps);
    const left=report();
    for(let i=0;i<8;i++)update(0);
    const paused=report();
    H.pos.y+=2400;update(1/fps);const teleport=report();
    let turnMax=0;
    for(const k of ['KeyA','KeyD']){
     keys[k]=true;
     for(let i=0;i<Math.round(fps*.39);i++){update(1/fps);turnMax=Math.max(turnMax,Math.abs(ndc('Head').x))}
     keys[k]=false;
    }
    if(free)S.aim=true;
    for(let i=0;i<fps;i++)update(1/fps);
    const aim=report();S.aim=false;
    for(let i=0;i<fps;i++){keys.ShiftLeft=i%Math.round(fps*.2)<fps*.08;update(1/fps)}
    keys.ShiftLeft=false;
    for(let i=0;i<2*fps;i++)update(1/fps);
    return {pause:Math.abs(left.depth-paused.depth)+Math.abs(left.fov-paused.fov),jump:teleport.depth,turnMax,aim:aim.depth,aimRet:aim.retPx,exit:report().span};
   }
 };
}
(async()=>{
 if(save)fs.mkdirSync(save,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 let failures=0;const rows=[];
 try{
 for(const fps of (save?[30]:[30,60,120])){
  const p=await browser.newPage({viewport:{width:save?1280:960,height:save?720:540}});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text().slice(0,200))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
    const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
    return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}});
  });
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(address.toString(),{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.__MS?.flight,null,{timeout:20000}).catch(e=>{throw Error(errors.join('\n')||e.message)});
  if(isFree){
    await p.evaluate(()=>window.__M.startFree());
    await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  }
  await p.evaluate(init,{fps,free:isFree});
  const base=await p.evaluate(()=>zi.warm());
  const f=n=>+n.toFixed(3);
  const samples=[];let last=0;
  let frames=movie?Array.from({length:fps*6},(_,i)=>i+1):[.8,1.1,1.3,1.55,1.8,2,2.5,3,3.5,4,4.2,4.5,5,6].map(t=>Math.round(t*fps));
  for(const frame of frames){
    const row=await p.evaluate(([n,render])=>zi.run(n,render),[frame-last,!!save]);
    last=frame;
    if(save){fs.writeFileSync(path.join(save,String(frame).padStart(4,'0')+'.jpg'),Buffer.from(row.img,'base64'),{flag:'wx'});delete row.img}
    samples.push({time:frame/fps,...row});
    if(movie&&frame%fps===0)console.log(frame);
  }
  const b=samples.find(r=>r.time===4),after=samples.at(-1),stable=samples.filter(r=>r.time>=2&&r.time<=4);
  const issues=[],check=(x,s)=>{if(!x)issues.push(s)};
  const more=await p.evaluate(()=>zi.more());
  // Kadr przyspieszenia według closeDist=26 w game.js (commit 366ca68; wcześniej 13,6, stąd dawne progi 24–47% i <25).
  // Do 26 dochodzi zryw kamery z motion/camera.js, najwyżej kilka jednostek; dłoń przy tej odległości jest proporcjonalnie bliżej osi.
  check(stable.every(r=>r.zenith>.9&&r.side>.045&&r.down>.025&&r.elbowOut>.022),'right arm or Zenith weight');
  check(stable.every(r=>r.retPx<=1&&r.clearance>.065),'reticle alignment or clearance');
  check(stable.every(r=>r.span>base.span*1.25&&r.span>=11.5&&r.span<=18&&r.depth>25&&r.depth<30),'zoom');
  check(stable.every(r=>r.footY>-.96&&r.headY<0&&r.fov<74),'frame or FOV');
  check(Math.abs(after.span-base.span)<2&&Math.abs(more.exit-base.span)<2,'return');
  check(more.pause<1e-4&&more.jump>25&&more.jump<30&&more.turnMax<.35,'pause, teleport or turn');
  if(isFree)check(more.aim>24&&more.aim<45&&more.aimRet<=1,'free aim');
  if(save){console.table(samples.filter((_,i)=>!movie||i%15===0).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,f(v)]))));console.log(more)}
  if(errors.length)throw Error(errors.join('\n'));
  rows.push({fps,mode:isFree?'free':'camp',cruisePct:f(base.span),boostPct:f(b.span),ratio:f(b.span/base.span),depth:f(b.depth),fov:f(b.fov),retPx:f(Math.max(...stable.map(r=>r.retPx))),afterPct:f(after.span),issues:issues.join(', ')||'OK'});
  if(issues.length)failures++;
  await p.close();
 }
 }finally{await browser.close()}
 console.table(rows);
 if(failures&&!baseline)process.exitCode=1;
})().catch(err=>{console.error(err);process.exitCode=2});
