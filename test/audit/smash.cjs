'use strict';
// Niszczenie rekwizytów planety (F.smash) przy aktywnej strefie (habitat podmienia b.col na kopię z kolizjami dzikiej przyrody).
// Zniszczony rekwizyt: instancja znika, nagroda raz, jego kolizja znika zarówno w bieżącym b.col, jak i w bazie,
// do której strefa wraca po odlocie (bez niewidzialnej przeszkody i bez drugiej nagrody za to samo drzewo).
const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 let fail=0;const bad=m=>{fail++;console.log('FAIL '+m)};
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}});p.setDefaultTimeout(900000);const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const ev=(f,a)=>p.evaluate(f,a);
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
  await p.addInitScript(()=>{window.__NORAF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.props&&(!F.cast||F.cast.ready));
  for(const name of ['ZIELONA','PIASKOWA']){
   const r=await ev(async name=>{const {THREE:T,H}=G,b=F.planets.find(x=>x.n===name);let t=performance.now();const fr=async k=>{for(let i=0;i<k;i++){t+=16.7;__M.frame(t);await new Promise(r=>setTimeout(r,2))}};
    F.landed=null;F.gy=undefined;const base=b.col;
    // rekwizyt w gęstym miejscu; bohater 30 j. nad gruntem obok niego
    let q=-1;for(let i=0;i<base.length/5;i++){if(base[i*5+3]>0){q=i;break}}
    const P=new T.Vector3(base[q*5],base[q*5+1],base[q*5+2]),n=P.clone().sub(b.ctr).normalize();
    H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+30);H.spd=0;G.S.hover=true;await fr(10);for(let i=0;i<300&&b.col===base;i++)await fr(1);
    const zoneCol=b.col!==base,sameIdx=b.col[q*5]===base[q*5];
    const r0=F.res||0;const n1=F.smash(P,4,1);const d1=(F.res||0)-r0;
    const m=new T.Matrix4();b.ci[q*3].getMatrixAt(b.ci[q*3+1],m);const hidden=m.elements[0]===0&&m.elements[5]===0;
    const inCur=b.col[q*5+3],inBase=base[q*5+3];
    const n2=F.smash(P,4,1);
    // po odlocie strefa przywraca bazę kolizji (habitat: b.col=baseCols); tu bezpośrednio, bez fizyki lotu
    const cur=b.col;b.col=base;const back=true;const r3=F.res||0;const n3=F.smash(P,4,1);const d3=(F.res||0)-r3;b.col=cur;
    return {alt:Math.round(H.pos.distanceTo(b.ctr)-b.R),landed:F.landed?.n||null,zoneAfter:!!F.life.zone,colLen:b.col.length,baseLen:base.length,active:F.life.zone?.root?.visible,q,zoneCol,sameIdx,n1,d1,hidden,inCur,inBase,n2,back,n3,d3}},name);
   console.log(name,JSON.stringify(r));
   if(!r.zoneCol)bad(name+': strefa nie podmieniła b.col (scenariusz nie zachodzi)');
   if(r.n1!==1||r.d1<1||!r.hidden)bad(name+': pierwsze uderzenie nie niszczy rekwizytu');
   if(r.inCur!==0)bad(name+': kolizja zostaje w bieżącym b.col');
   if(r.inBase!==0)bad(name+': kolizja zostaje w bazie (wróci po odlocie jako niewidzialna przeszkoda)');
   if(r.n2!==0||r.n3!==0||r.d3!==0)bad(name+': ten sam rekwizyt zniszczony ponownie (n2 '+r.n2+', po odlocie n3 '+r.n3+', nagroda '+r.d3+')');
  }
  if(errors.length)bad('błędy strony: '+errors.slice(0,3).join(' | '));
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
