'use strict';
/* STANY LOTU: motion/flight-state.js, motion/flight-air.js, motion/flight.js. Wejście: klawisze i mysz z test/wild/lot-wspolne.cjs przy 30/60/120 Hz.
   node test/wild/stany-lotu.cjs URL [--report] [--only hamowanie,start]
   1. każdy z 14 stanów (przechył osobno w lewo i w prawo) pojawia się przy zwykłym sterowaniu i trwa w swoim oknie co najmniej 0,2 s, przy każdym Hz;
   2. żadna kość nie skacze: odejście od ekstrapolacji dwóch poprzednich klatek mieści się w progu, biodra też;
   3. tor lotu (pozycja i prędkość co 0,1 s) jest taki sam jak przed wprowadzeniem stanów: wzorzec stany-lotu-wzor.json zapisano z commitu cebb1e5;
   4. powietrze: F.air jest krzywą oporu z fizyki, maleje z wysokością, 0 w próżni; smugi, stożek, poświata, wiatr i drgania istnieją w atmosferze, a w próżni ani jeden;
   5. F.flightState ma ustalony kształt i skończone liczby w każdej klatce; warstwa lotu kosztuje mniej niż 1 ms na klatkę. */
const {open}=require('../chronicle/gracz.cjs'),W=require('./lot-wspolne.cjs'),REF=require('./stany-lotu-wzor.json'),report=process.argv.includes('--report');
const POP={30:30,60:14,120:7},HIP={30:12,60:4,120:1.5},TOR=.05;
let fail=0;const ok=(c,m,x='')=>{if(!c)fail++;if(!c||report||x!=='')console.log((c?'PASS ':'FAIL ')+m,x)};
(async()=>{const s=await open(process.argv[2]);
 try{
  await s.p.evaluate('('+W.STRONA+')()');
  await s.p.evaluate(()=>{F.noSoar=true}); // wzorzec toru jest sprzed niskiego lotu na dopalaczu (ma własny test: wild/niski-lot); tu sprawdzamy, że pozy i efekty nie ruszają toru
  await s.p.evaluate(()=>{const {H,S,THREE:T}=G,deg=r=>r*180/Math.PI,V=()=>new T.Vector3(),skip=/Hand|ToeBase|Toe_End|HeadTop/,B={};G.heroModel.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig:?/,'')]??=o});const list=Object.entries(B).filter(([n])=>!skip.test(n));
   window.RUN=(r,hz,{vac=false,ctr='LODOWA'}={})=>{L.setup(r,ctr,hz,vac);const b=F.planets.find(b=>b.n===ctr).ctr,o={tor:[],st:{},pop:0,popB:'',popT:0,hip:0,hipT:0,nan:0,vapor:0,cone:0,heat:0,wind:0,here:0,vis:0,cones:-F.flowAir.state.cones,shape:true};
    const prev=list.map(([,b])=>b.quaternion.clone()),del=list.map(()=>new T.Quaternion()),d=new T.Quaternion(),q=new T.Quaternion();let seen=0,h0,h1,gnd=!!F.landed,since=0;
    L.play(r.ev,r.s,hz,(t,i)=>{
     if((i+1)%(hz/10)===0)o.tor.push(...H.pos.clone().sub(b).toArray().map(x=>+x.toFixed(2)),+H.spd.toFixed(1));
     const f=F.flightState,a=F.flowAir.state,M=F.flowAir.meshes;if(!r.okno||t>=r.okno[0]&&t<=r.okno[1])o.st[f.state]=(o.st[f.state]||0)+1/hz;
     for(const k of ['k','g','bank','air','low'])if(!Number.isFinite(f[k]))o.shape=k;if(f.k<0||f.k>1||f.air<0||f.air>1||f.low<0||f.low>1||f.g<0||Math.abs(f.bank)>1)o.shape='zakres';
     o.vapor=Math.max(o.vapor,a.vapor);o.cone=Math.max(o.cone,a.cone);o.heat=Math.max(o.heat,a.heat);o.wind=Math.max(o.wind,F.air.wind);o.here=Math.max(o.here,F.air.here);if(M.trail.visible||M.cone.visible||M.heat.visible)o.vis++;
     // kontakt z ziemią i oderwanie mają własne testy (kinetic/flight, kinetic/transitions): tu pomijamy 3 klatki wokół zmiany
     if(!!F.landed!==gnd){gnd=!!F.landed;since=0;h0=h1=null}since++;
     G.heroRoot.updateMatrixWorld(true);list.forEach(([n,b],k)=>{const Q=b.quaternion;if(!Number.isFinite(Q.x+Q.w))o.nan++;d.copy(prev[k]).invert().multiply(Q);if(seen>1&&since>3&&!gnd){const e=deg(q.copy(prev[k]).multiply(del[k]).angleTo(Q));if(e>o.pop){o.pop=e;o.popB=n;o.popT=t}}del[k].copy(d);prev[k].copy(Q)});
     const h=B.Hips.getWorldPosition(V()).sub(H.pos).divideScalar(4.6).applyQuaternion(G.heroRoot.quaternion.clone().invert());if(h0&&h1&&!gnd&&since>3){const e=h1.clone().multiplyScalar(2).sub(h0).distanceTo(h)*100;if(e>o.hip){o.hip=e;o.hipT=t}}h0=h1;h1=h;seen++});
    o.cones+=F.flowAir.state.cones;return o}});
  const P=W.PRZEPISY,top={pop:{},hip:{}};let tor=0,torN='';
  const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1].split(','):null;for(const n in P)if(!only||only.includes(n))for(const hz of [30,60,120]){const r=await s.p.evaluate(([r,hz])=>RUN(r,hz),[P[n],hz]),t=r.st[n]||0;
   ok(t>=.2,`${n} ${hz} Hz: stan osiągnięty zwykłym sterowaniem`,t>=.2?(report?t.toFixed(2)+' s':''):JSON.stringify(r.st));
   ok(r.nan===0&&r.pop<=POP[hz]&&r.hip<=HIP[hz],`${n} ${hz} Hz: bez skoku kości`,r.pop>POP[hz]||r.hip>HIP[hz]||report?`pop ${r.pop.toFixed(1)}° ${r.popB}@${r.popT.toFixed(2)} biodra ${r.hip.toFixed(1)} cm@${r.hipT.toFixed(2)}`:'');
   if(!(top.pop[hz]?.[0]>r.pop))top.pop[hz]=[+r.pop.toFixed(1),n,r.popB];if(!(top.hip[hz]?.[0]>r.hip))top.hip[hz]=[+r.hip.toFixed(2),n];
   ok(r.shape===true,`${n} ${hz} Hz: F.flightState kompletny`,r.shape===true?'':r.shape);
   const w=REF[n+hz];let e=w.length===r.tor.length?0:1e9;if(only)e=0;/* tor zależy od kolejności przebiegów (kratery po startach): wzorzec porównujemy tylko w pełnym zestawie */else if(!e)w.forEach((x,i)=>e=Math.max(e,Math.abs(x-r.tor[i])));if(e>tor){tor=e;torN=n+hz}ok(e<=TOR,`${n} ${hz} Hz: tor jak przed zmianą (±${TOR} j.)`,e>TOR?'odchyłka '+e.toFixed(2):'')}
  console.log('największy skok kości',JSON.stringify(top.pop),'bioder',JSON.stringify(top.hip));ok(tor<=TOR,'tor lotu bez zmian we wszystkich przebiegach',tor.toFixed(3)+' j. '+torN);
  // próżnia: te same sterowania z dala od planet
  for(const n of ['dopalacz','hamowanie','przechyl-l','nawrot']){const r=await s.p.evaluate(r=>RUN(r,60,{vac:true}),P[n]);
   ok(!r.vapor&&!r.cone&&!r.heat&&!r.wind&&!r.here&&!r.vis&&!r.cones,`próżnia, ${n}: brak smug, stożka, poświaty i wiatru`,[r.vapor,r.cone,r.heat,r.wind,r.here,r.vis,r.cones].join(' '));ok((r.st[n]||0)>=.2,`próżnia, ${n}: stan rozpoznany`,JSON.stringify(r.st))}
  const e={};for(const n in W.EFEKTY)e[n]=await s.p.evaluate(r=>RUN(r,60,{ctr:'ZIELONA'}),W.EFEKTY[n]);
  ok(e.para.vapor>.25,'ciasny skręt w powietrzu: smugi pary',e.para.vapor.toFixed(2));ok(e.stozek.cones===1&&e.stozek.cone>.2,'przekroczenie progu prędkości: jeden stożek',e.stozek.cones+' / '+e.stozek.cone.toFixed(2));ok(e.wejscie.heat>.2,'szybkie wejście w atmosferę: poświata',e.wejscie.heat.toFixed(2));
  const a=await s.p.evaluate(async()=>{const {air}=await import('/motion/terra.js'),o={mono:true,same:0,out:0,top:{}};for(const b of F.planets){let p=9;for(let u=-.01;u<.5;u+=.005){const x=F.air(b,u*b.R);if(x>p+1e-9||x<0||x>1)o.mono=false;p=x;o.same=Math.max(o.same,Math.abs(x-Math.min(1,air(b,u*b.R))));if(u>=.29)o.out=Math.max(o.out,x)}o.top[b.n]=[+F.air(b,0).toFixed(2),+F.air.temp(b).toFixed(2)]}
   o.name=F.air('ZIELONA',100)===F.air(F.planets.find(b=>b.n==='ZIELONA'),100);o.none=F.air(null,0)+F.air('NIE MA',0);F.air=null;o.kept=typeof F.air==='function'&&F.air.layer==='';return o});
  ok(a.mono&&a.same<1e-9&&a.out===0&&a.name&&a.none===0&&a.kept,'F.air: krzywa oporu z fizyki, maleje z wysokością, próżnia = 0',JSON.stringify(a.top));
  const c=await s.p.evaluate(()=>{L.setup({od:'przelot',alt:500},'ZIELONA');const A=[],p=F.flow.pose,u=F.flowAir.update;let x=0;F.flow.pose=dt=>{const t=performance.now();p(dt);x=performance.now()-t};F.flowAir.update=dt=>{const t=performance.now();u(dt);A.push(x+performance.now()-t)};
   L.play([[0,'+KeyW'],[0,'+ShiftLeft'],[.2,3,1.2,.1]],3,60);F.flow.pose=p;F.flowAir.update=u;A.sort((a,b)=>a-b);return [A[A.length>>1],A[Math.floor(A.length*.95)]]});
  ok(c[0]<1,'koszt warstwy lotu na klatkę (mediana / p95)',c.map(x=>x.toFixed(3)+' ms').join(' / '));
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3).join(' | '));
  console.log(fail?'FAILED '+fail:'STANY LOTU PASS');process.exitCode=fail?1:0;
 }finally{await s.close()}
})().catch(e=>{console.error(e);process.exit(1)});
