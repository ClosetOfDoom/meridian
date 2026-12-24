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
 const p=await launch(browser);p.on('console',m=>{if(/ERROR|TRACE/.test(m.text()))console.log(m.text().slice(-440))});
 await p.evaluate(()=>{
 const {step}=meridianProbe;
 window.tick=step;window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.94)};
 window.state=()=>[F.landed?.n,F.alt,F.air,F.life.zone?.people.length,F.life.zone?.site?.id,G.H.pos.toArray(),G.renderer.info.render.calls]
 });
 const run=async fn=>console.log(await p.evaluate(fn));
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 await p.waitForFunction(()=>F.derel.length>0);
 await run(()=>{
 const {S,H,THREE:T}=G;
 window.key=code=>dispatchEvent(new KeyboardEvent('keydown',{code}));
 window.check=(ok,m)=>{if(!ok)throw Error(m)};
 const fire=G.fire,hit=F.shotHit;let shots=0,hits=0;
 G.fire=(...a)=>{fire(...a);if(!window.target)return;shots++;
 const z=G.shots.at(-1),d=new T.Ray(z.m.position,z.v.clone().normalize()).distanceToPoint(target.m.position);
 console.log('TRACE',shots,'miss',d.toFixed(2),'radius',target.m.scale.x*.93+z.r,'hp',target.hp,'kind',G.lock.kind,'tracking',!!z.tgt)};
 F.shotHit=(...args)=>{const hp=window.target?.hp,v=hit(...args);if(hp!==window.target?.hp)console.log('TRACE hit',++hits,'hp',window.target?.hp);return v};
 window.attack=(i,on)=>{F.W.wpn=i;S.aim=true;S.lmbDown=on;S.lmb=on;S.lmbUp=!on};
 window.prep=()=>{S.aim=false;F.W.cd=0;key('KeyL');const e=F.armada.fleet.find(x=>!x.b&&x.m.visible&&!x.dying);e.v=0;window.target=e;window.tick=(n,hz)=>{for(let i=0;i<n;i++){meridianProbe.step(1,hz);const t=window.target;if(t&&!t.dying){t.ov.set(0,0,0);t.off.set(0,0,0)}}};tick(52,60);window.originPos=H.pos.clone();return [e.max,G.lock.kind,H.pos.distanceTo(e.m.position)]}
 return [F.ships.length,F.derel.length,prep()]
 });if(mode==='movie')await save('convoy');
 await run(()=>{const n=F.kills;attack(0,true);let k=0;while(F.kills===n&&k++<240)tick(1,60);attack(0,false);tick(1,60);check(F.kills===n+1&&k>60,'Blysk '+[target.hp,F.kills,G.lock.kind]);return ['shot',target.hp,target.dying,F.kills]});if(mode==='movie')await save('blast');
 await run(()=>{tick(100,60);check(!target.m.visible,'dead');return prep()});
 await run(()=>{const n=F.kills;attack(2,true);tick(70,60);attack(2,false);tick(28,60);return ["beam",target.hp,F.kills,G.lock.kind,"drift",G.H.pos.distanceTo(window.originPos)]});if(mode==='movie')await save('beam');
 await run(()=>{tick(190,60);check(!target.m.visible,'beam failed '+target.hp);return prep()});
 await run(()=>{/* GODLIKE §2: mała strzała rani (3–6 trafień do zniszczenia), nie kasuje statku jednym strzałem */let k=0;const l0=F.damage.left(target);while(!(target.dying>0||target.dead>0)&&k<8){attack(1,true);tick(6,60);attack(1,false);tick(60,60);k++;if(k===1)check(F.damage.left(target)<l0&&!(target.dying>0),'jedna strzała '+l0+' '+F.damage.left(target))}check(k>=3&&k<=6,'small black hole '+k);tick(100,60);check(!target.m.visible,'small visible');return ['small',k,F.kills,prep()]});
 await run(()=>{attack(1,true);tick(181,60);attack(1,false);tick(55,60);check(!target.m.visible,'large black hole');return ['large',F.kills]});
 await run(()=>{
 const e=F.derel[0],n=F.kills;e.m.position.copy(F.bhs[0].ctr);tick(1,60);check(!e.m.visible&&F.kills===n,'natural hole');
 const q=F.derel[1];const p=q.m.position.clone();const ql=F.damage.left(q);F.shotHit(p.clone().addScalar(300),1,p.clone().addScalar(-300));check(Math.abs(ql-F.damage.left(q)-1.2)<1e-6,'sweep '+ql+' '+F.damage.left(q));
 const tr=F.ships.find(o=>!o.route&&!o.external);check(tr,'missing');F.fleet.ensure(tr);const tl=F.damage.left(tr);F.shotHit(tr.m.position,1);check(Math.abs(tl-F.damage.left(tr)-1.2)<1e-6,'transport '+tl+' '+F.damage.left(tr));
 return ['natural, wreck, transport',q.hp,tr.hp]
 });
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
