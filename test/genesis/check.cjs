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
  p.setDefaultTimeout(90000);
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
 for(let i=0;i<3;i++){
  console.log(await p.evaluate(i=>{
   F.life.travel(i);tick(225,30);
   const z=F.life.zone;F.life.hour(12);tick(10,60);F.sky();
   if(F.landed!==F.life.worlds[i])throw Error('arrival');
   const count=k=>z.root.children.filter(o=>o.name.startsWith(k)).reduce((sum,o)=>sum+o.count,0);
   for(const o of z.root.children){if(o.geometry&&!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('NaN '+o.name)}
   if(count('roof')!==10||count('leaves')<1||count('treeFar')<1)throw Error('LOD '+[count('roof'),count('leaves'),count('treeFar')]);
   if(!z.people.some(x=>x.activity==='trade'))throw Error('market');
   return [F.landed.n,count('roof'),count('leaves'),count('treeFar')];
  },i));
  if(mode==='movie')await save('gen/result-settlement'+i);else await p.evaluate(()=>snap().length);
  await run(()=>{F.life.hour(0);tick(5,60);F.sky();const z=F.life.zone;
  if(!z.people.some(x=>x.activity==='home'))throw Error('night');return 'home OK'});
  if(i===0&&mode==='movie')await save('gen/result-night');
  await run(()=>{
    const z=F.life.zone,call=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Digit7'})),wave=()=>z.people.filter(x=>x.raid);
    call();if(wave().length)throw Error('remote');
    G.H.pos.copy(z.people[0].world);tick(2,60);call();call();tick(2,60);
    if(wave().length!==3)throw Error('spawn');
    const before=F.res;
    for(const a of wave())if(!z.hit(a.world,.5,4))throw Error('hit');
    tick(2,60);call();tick(2,60);
    if(wave().length||!z.site.safe||F.res!==before+90)throw Error('reward');
    return 'defense OK'
  });
 }
 await run(()=>{F.life.travel(0,0,true);tick(224,30);F.life.hour(16.05);tick(4,60);F.sky();G.heroRoot.visible=false;return state()});
 for(let i=0;i<3;i++){
 await p.evaluate(i=>{const {camera:c,THREE:T,H}=G;const s=F.life.zone.site;
 const dir=i===0?s.north.clone():s.east.clone();
 c.up.copy(s.axis);c.position.copy(H.pos).addScaledVector(s.axis,8);
 if(i===2){const m=F.life.zone.frame;c.position.set(-49,8,66).applyMatrix4(m);c.lookAt(new T.Vector3(-53,2,38).applyMatrix4(m))}
 else c.lookAt(c.position.clone().addScaledVector(dir,20).addScaledVector(s.axis,i===0?4:8));
 c.updateMatrixWorld();F.sky()},i);
 if(mode==='movie')await save('gen/result-wild'+i);else await p.evaluate(()=>snap().length)
 }
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
