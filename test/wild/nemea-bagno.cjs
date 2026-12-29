'use strict';
/* ZALANY LAS NEMEI (motion/bagno.js). node test/wild/nemea-bagno.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. NIECKA: woda płytsza niż granica pływania (3,2 j.) w całym bagnie, są wyspy, płycizny i koryta; siatka gruntu zgadza się z wysokością, po której chodzi bohater.
   2. LAS: drzewa bagienne i trzcina stoją w wodzie, lilie leżą na niej; ten sam zbiór po odlocie i powrocie co z planu policzonego od zera; poza bagnem gatunków bagiennych nie ma.
   3. BRODZENIE: 24 biegi prosto przed siebie i 8 wyjść ze środka na suchy brzeg: bohater nigdzie nie grzęźnie i ani razu nie pływa.
   4. WODA I MGŁA: fale morza w bagnie wygaszone, na otwartym morzu nadal są; mgła leży nad bagnem także w południe. */
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];p.setDefaultTimeout(600000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready&&F.mkProp);
  await p.evaluate(async()=>{
   const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a);window.V=V;window.N=F.planets.find(b=>b.n==='NEMEA');window.PL=await import(new URL('motion/forest-plan.js',document.baseURI).href);window.GR=await import(new URL('motion/grid.js',document.baseURI).href);
   window.fr=(n=1,dt=1/30)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=1e9;__M.update(dt);G.scene.updateMatrixWorld()}};
   const n=N.bagno.n,e=V(0,1,0).cross(n).normalize(),s=e.clone().cross(n);window.tide=N.R*(1+N.sea);
   window.at=(x,z)=>n.clone().multiplyScalar(N.R).addScaledVector(e,x).addScaledVector(s,z).normalize();
   window.land=(b,d,to)=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=(to?to.clone():V(0,1,0)).projectOnPlane(d).normalize()};
   window.scratch=(d,r)=>{const q=PL.forestPlan(N,F.heightAt),out=[],c=V().copy(d).multiplyScalar(F.heightAt(N,d)+1);
    for(const [size,fn] of [[PL.TREE,'trees'],[PL.FLOOR,'floor']]){const M=N.R/size,R=size===PL.TREE?r:Math.min(r,110);for(const f of GR.faces(d,R+size,N.R,M).reverse())for(let y=f.y1;y>=f.y0;y--)for(let x=f.x1;x>=f.x0;x--){const a=q[fn](q.faces[f.ax*2+(f.sign<0?1:0)],x,y);for(let i=0;i<a.length;i+=q.W){const D=Math.hypot(a[i+1]-c.x,a[i+2]-c.y,a[i+3]-c.z);if(D<R)out.push([PL.KINDS[a[i]],a[i+1],a[i+2],a[i+3],a[i+4],D])}}}return out};
   window.drobne=/^(paproc|taro|trzcina|lilia|runo|sciolka|grzyby|korzen)/;window.inGame=r=>{const L=F.life.zone.las;return L.items(r,false).concat(L.items(Math.min(r,110)).filter(e=>drobne.test(e[0])))};
   window.differ=(A,B,r)=>{const key=e=>e[0]+'|'+e.slice(1,5).map(v=>v.toFixed(3)).join('|'),b=new Set(B.map(key)),a=new Set(A.map(key)),edge=e=>Math.abs(e[5]-r)<.3||Math.abs(e[5]-110)<.3;return A.filter(e=>!b.has(key(e))&&!edge(e)).length+B.filter(e=>!a.has(key(e))&&!edge(e)).length};
  });
  // 1. niecka
  const nk=await p.evaluate(()=>{const o={n:0,mokro:0,max:0,wyspa:0,plycizna:0,koryto:0},bag=N.bagno;for(let i=0;i<9000;i++){const a=i*2.399963,r=bag.zas*Math.sqrt(i/9000),d=at(Math.cos(a)*r,Math.sin(a)*r);if(bag.waga(d)<.98)continue;o.n++;const g=(N.sea-F.tH(N,d,true))*N.R;o.max=Math.max(o.max,g);if(g>0)o.mokro++;if(g<-.6)o.wyspa++;else if(g>0&&g<1.6)o.plycizna++;else if(g>=1.6)o.koryto++}
   // siatka gruntu, którą widać, wobec funkcji wysokości (bez zaciśnięcia do poziomu morza)
   const g=N.mesh.geometry.attributes.position,q=V();let bl=0,m=0;for(const i of new Set(N.mesh.geometry.index.array)){q.fromBufferAttribute(g,i);const r=q.length();q.divideScalar(r);if(bag.waga(q)<1)continue;m++;bl=Math.max(bl,Math.abs(r-bag.L-bag.dno(q)))}o.wierzch=m;o.blad=+bl.toFixed(3);return o});
  console.log('niecka',JSON.stringify(nk));ok(nk.max<3.2&&nk.mokro/nk.n>.5&&nk.wyspa>50&&nk.plycizna>200&&nk.koryto>200,'głębokość najwyżej '+nk.max.toFixed(2)+' j. (< 3,2), pod wodą '+Math.round(100*nk.mokro/nk.n)+'% niecki, są wyspy, płycizny i koryta');ok(nk.wierzch>5000&&nk.blad<.02,'grunt widoczny = grunt pod stopami ('+nk.wierzch+' wierzchołków, błąd '+nk.blad+' j.)');
  // 2. las
  const la=await p.evaluate(()=>{const d=at(20,60),L=F.planets.find(b=>b.n==='LODOWA');land(N,d);fr(10);const A=inGame(420),S0=scratch(d,420);land(L,V(0,0,1));fr(8);land(N,d);fr(10);const B=inGame(420),k={};let sucho=0,wisi=0;for(const e of A){const f=e[0].replace(/\d/,'');k[f]=(k[f]||0)+1;const q=V(e[1],e[2],e[3]),r=q.length();if(/^(bagienne|kikut|trzcina)/.test(e[0])&&r>tide+3.5&&N.bagno.waga(q.clone().divideScalar(r))>.95)sucho++;if(/^lilia/.test(e[0])&&Math.abs(r-tide)>.2)wisi++}
   let obce=0;for(const [x,z] of [[1500,0],[-1500,300],[0,2000]])obce+=scratch(at(x,z),300).filter(e=>/^(bagienne|kikut|trzcina|lilia)/.test(e[0])).length;return {n:A.length,k,plan:differ(A,S0,420),powrot:differ(A,B,420),sucho,wisi,obce}});
  console.log('las',JSON.stringify(la));ok(la.plan===0&&la.powrot===0,la.n+' roślin; różnic wobec planu od zera '+la.plan+', po powrocie '+la.powrot);ok(la.k.bagienne>60&&la.k.kikut>5&&la.k.trzcina>20&&la.k.lilia>10&&!la.sucho&&!la.wisi&&!la.obce,'drzewa bagienne '+la.k.bagienne+', kikuty '+la.k.kikut+', trzcina '+la.k.trzcina+', lilie '+la.k.lilia+'; poza wodą '+(la.sucho+la.wisi)+', poza bagnem '+la.obce);
  // 3. brodzenie
  const br=await p.evaluate(()=>{const o={biegi:0,droga:0,stoi:[],plywa:0,morze:0,brod:0,klatek:0,wyjscia:[]},bag=N.bagno;
   const go=(cel,n)=>{for(let i=0;i<n;i++){F.hd.copy(cel).sub(G.H.pos).projectOnPlane(G.H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=G.keys.ShiftLeft=true;fr(1,1/60);o.klatek++;const d=G.H.pos.clone().sub(N.ctr).normalize();if(F.swim>0){if(bag.waga(d)>0){o.plywa++;o.gdzie??=[+bag.waga(d).toFixed(2),+((N.sea-F.tH(N,d,true))*N.R).toFixed(2),+(G.H.pos.distanceTo(N.ctr)-tide).toFixed(2)]}else o.morze++}if((N.sea-F.tH(N,d,true))*N.R>.3)o.brod++}};
   for(let k=0;k<24;k++){const a=k/24*6.283,x=230*Math.cos(a*3+1),z=230*Math.sin(a*5),cel=N.ctr.clone().addScaledVector(at(x+700*Math.cos(a),z+700*Math.sin(a)),N.R);land(N,at(x,z),cel.clone().sub(G.H.pos));fr(15);const w=G.H.pos.clone(),q0=w.clone();o.biegi++;for(let i=0;i<4;i++){go(cel,90);if(G.H.pos.distanceTo(w)<15){o.stoi.push([k,i,Math.round(G.H.pos.distanceTo(w))]);break}w.copy(G.H.pos)}o.droga+=G.H.pos.distanceTo(q0)}
   for(let k=0;k<8;k++){const a=k*.785+.2,cel=N.ctr.clone().addScaledVector(at(1400*Math.cos(a),1400*Math.sin(a)),N.R);land(N,at(0,0),cel.clone().sub(G.H.pos));fr(15);let i=0;for(;i<30;i++){go(cel,60);if(bag.waga(G.H.pos.clone().sub(N.ctr).normalize())===0)break}o.wyjscia.push(i<30?i+1:-1)}
   G.keys.KeyW=G.keys.ShiftLeft=false;o.droga=Math.round(o.droga/24);return o});
  console.log('brodzenie',JSON.stringify(br));ok(br.stoi.length<=1&&br.droga>150,br.biegi+' biegów po 6 s, średnio '+br.droga+' j.: utknął '+br.stoi.length+' razy (granica 1)');ok(br.plywa===0&&br.brod/br.klatek>.3,'w wodzie '+Math.round(100*br.brod/br.klatek)+'% klatek, pływania '+br.plywa+' (poza bagnem, w morzu: '+br.morze+')');ok(br.wyjscia.every(x=>x>0),'wyjście ze środka na suchy brzeg w 8 kierunkach: '+br.wyjscia.join(', ')+' s');
  // 4. woda i mgła
  const wo=await p.evaluate(()=>{const amp=d=>{let lo=1e9,hi=-1e9;land(N,d);fr(4);const S=F.sea,r=G.H.pos.distanceTo(N.ctr);for(let i=0;i<90;i++){fr(1);G.H.pos.sub(N.ctr).setLength(r).add(N.ctr);const h=S.heightAt()-(G.H.pos.distanceTo(N.ctr)-tide);lo=Math.min(lo,h);hi=Math.max(hi,h)}return +(hi-lo).toFixed(3)};
   const o={bagno:amp(at(-120,40))};let m=null;for(let i=0;i<20000&&!m;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),d=V(q*Math.cos(a),y,q*Math.sin(a));if((N.sea-F.tH(N,d,true))*N.R>60)m=d}F.landed=null;G.S.hover=true;G.H.pos.copy(N.ctr).addScaledVector(m,tide+40);{let lo=1e9,hi=-1e9;for(let i=0;i<120;i++){G.H.pos.copy(N.ctr).addScaledVector(m,tide+40);G.H.gv.setScalar(0);fr(1);G.H.pos.copy(N.ctr).addScaledVector(m,tide+40);const h=F.sea.heightAt()-40;lo=Math.min(lo,h);hi=Math.max(hi,h)}o.morze=+(hi-lo).toFixed(3)}
   F.life.hour?.(12);land(N,at(20,60));fr(60);F.life.hour?.(12);fr(3);const g=F.life.zone.root.getObjectByName('mglaDolin');o.mgla={widac:!!g?.visible,ile:g?.count,gest:+(g?.material.uniforms.gest.value||0).toFixed(2)};return o});
  console.log('woda',JSON.stringify(wo));ok(wo.bagno<.25&&wo.morze>1,'fala w bagnie '+wo.bagno+' j., na otwartym morzu '+wo.morze+' j.');ok(wo.mgla.widac&&wo.mgla.ile>10&&wo.mgla.gest>.2,'mgła nad bagnem w południe: '+wo.mgla.ile+' płatów, gęstość '+wo.mgla.gest);
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
 }finally{await browser.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
