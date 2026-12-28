'use strict';
/* KINETIC: wspólny launcher testów lokomocji bohatera.
   node test/kinetic/<test>.cjs http://127.0.0.1:4173/   (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak w test/README.md)
   render:true  -> tryb z renderem (zrzuty), inaczej __NOREN (szybki pomiar). */
const {chromium}=require('playwright');
exports.open=async function(address,opt={}){
 const u=new URL(address||'http://127.0.0.1:4173/');
 if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw Error('Podaj lokalny URL gry');
 u.searchParams.set('test','1');
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:opt.render&&process.env.MERIDIAN_SOFT!=='1'?['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu-rasterization']:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const errors=[];
 const p=await browser.newPage({viewport:{width:opt.w||640,height:opt.h||360}});
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!/404|403|accounts.google/.test(m.text())){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
 await require('../krok/offline.cjs')(p,u.href);
 await p.addInitScript(r=>{window.__NORAF=true;if(!r)window.__NOREN=true;window.__MUSOFF=true},!!opt.render);
 await p.goto(u.href,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');await p.evaluate(()=>window.F.solReady);
 await p.evaluate(()=>{for(let i=0;i<6;i++)__M.update(1/60)});
 await p.evaluate(()=>{
  const {THREE:T,H,S,keys}=G,V=(...a)=>new T.Vector3(...a);
  const K=window.K={};
  K.step=(n,hz=60)=>{for(let i=0;i<n;i++){__M.update(1/hz);if(K.each)K.each(1/hz)}};
  K.planet=name=>F.planets.find(b=>b.n===name);
  // Goły grunt: bez drzew i skał w kolizjach planety (świat ma ich setki i przybywa). Bohater ocierający się o skałę naprawdę zmienia kierunek
  // ruchu, więc pomiar pozy, poślizgu i zwrotów byłby pomiarem zderzenia. Zderzenia sprawdzają test/kamera/kolizje.cjs i test/wild/*.
  K.golyGrunt=(...n)=>{for(const x of n)Object.defineProperty(K.planet(x),'col',{configurable:true,get:()=>[],set(){}})};
  K.clearKeys=()=>{for(const k of Object.keys(keys))keys[k]=false;S.aim=false;S.lmbDown=false};
  // postaw bohatera na suchym lądzie planety w kierunku d (lub najbliższym suchym miejscu)
  K.land=(name,d,hd,wet)=>{
   const b=K.planet(name);if(!b)throw Error('brak planety '+name);d=V(...d).normalize();
   if(b.sea!==undefined&&!wet){for(let i=0;i<4000&&F.tH(b,d,true)<b.sea+.004;i++)d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize()}
   K.clearKeys();
   H.inv=1e6;F.landed=b;F.gy=undefined;F.lb=1;F.dock=null;S.hover=false;G.ring.visible=false;F.depart=null;
   H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+1.1);H.gv?.setScalar(0);H.spd=0;H.boost=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;
   F.hd=(hd?V(...hd):V(0,1,0)).projectOnPlane(d);if(F.hd.lengthSq()<1e-6)F.hd=V(1,0,0).projectOnPlane(d);F.hd.normalize();
   K.step(30,60);return b};
  // stopy: pozycje świata kości stóp i palców
  const B={};G.heroModel.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig:?/,'')]=o});K.B=B;
  K.cm=u=>u/(4.6*(S.grow||1))*100; // jednostki gry -> cm modelu
  // wysokość punktu nad terenem (jednostki) i rzut na płaszczyznę styczną
  K.alt=(b,P)=>{const dir=P.clone().sub(b.ctr);const r=dir.length();dir.normalize();return r-(F.floorAt||F.heightAt)(b,dir)};
 });
 return {browser,p,errors,close:()=>browser.close()};
};
// Arkusz klatek: lista dataURL -> jeden jpg (siatka cols), składany w przeglądarce
exports.sheet=async function(p,frames,cols,label){
 return p.evaluate(async([frames,cols,label])=>{
  const imgs=await Promise.all(frames.map(f=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=f.src})));
  const w=imgs[0].width,h=imgs[0].height,rows=Math.ceil(imgs.length/cols);
  const c=document.createElement('canvas');c.width=w*cols;c.height=h*rows+22;const x=c.getContext('2d');
  x.fillStyle='#111';x.fillRect(0,0,c.width,c.height);x.font='12px monospace';
  imgs.forEach((im,i)=>{const cx=(i%cols)*w,cy=22+Math.floor(i/cols)*h;x.drawImage(im,cx,cy);x.fillStyle='#ff0';x.fillText(frames[i].t||'',cx+3,cy+13)});
  x.fillStyle='#fff';x.fillText(label||'',4,15);
  return c.toDataURL('image/jpeg',.8)},[frames,cols,label]);
};
exports.save=function(file,data){require('node:fs').writeFileSync(file,Buffer.from(data.split(',')[1],'base64'))};
