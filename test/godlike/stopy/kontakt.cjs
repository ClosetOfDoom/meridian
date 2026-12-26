'use strict';
/* Kontakt podeszwy z narysowanym gruntem na wszystkich planetach (motion/sole.js: wierzchołki spodu buta, nie kości).
   node kontakt.cjs URL [hz] [--planety A,B] [--raport plik.json] [--tylko-pomiar]
   Postój: najniższy punkt każdej z dwóch stóp po ustaniu ruchu. Chód/bieg/sprint: tylko stopa w podporze (zablokowana przez IK
   i niemal nieruchoma względem planety), osobno pięta/palce; stopa w zamachu nie wchodzi do statystyk. */
const {open}=require('../../chronicle/gracz.cjs'),fs=require('node:fs');
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},hz=+process.argv[3]||60,only=opt('planety','')?.split(',').filter(Boolean),dry=process.argv.includes('--tylko-pomiar');
let bad=0;const ok=(c,n,x)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2],{w:640,h:360}),p=s.p;p.setDefaultTimeout(600000);
 const names=await p.evaluate(async hz=>{const m=await import('./motion/sole.js');window.PR=m.soleProbe(G,F);B.hz=hz;return F.planets.filter(b=>!b.made).map(b=>b.n)},hz);const out={};
 for(const n of names){if(only.length&&!only.includes(n))continue;
  const r=await p.evaluate(async n=>{const {H,S,THREE:T}=G,b=F.planets.find(b=>b.n===n&&!b.made),up=()=>H.pos.clone().sub(b.ctr).normalize(),V=(x,y,z)=>new T.Vector3(x,y,z);
   // miejsca: suchy ląd po dziennej stronie, od płaskiego po stok 25°
   const slope=d=>{const x=V().crossVectors(d,V(0,1,0)).normalize(),y=V().crossVectors(d,x),h=k=>F.heightAt(b,d.clone().addScaledVector(k,5/b.R).normalize());return Math.atan(Math.hypot(h(x)-h(x.clone().negate()),h(y)-h(y.clone().negate()))/10)*57.3};
   const C=[];for(let i=0;i<900;i++){const y=1-2*(i+.5)/900,a=i*2.39996,d=V(Math.sqrt(1-y*y)*Math.cos(a),y,Math.sqrt(1-y*y)*Math.sin(a));if(d.dot(G.sunDir)<.1)continue;if(b.sea!==undefined&&F.tH(b,d,true)<b.sea+.0008)continue;C.push([slope(d),d])}C.sort((x,y)=>x[0]-y[0]);
   const pick=t=>C.reduce((q,c)=>Math.abs(c[0]-t)<Math.abs(q[0]-t)?c:q,C[0]);const res=[];
   for(const t of [0,9,20]){const [sl,d]=pick(t);if(res.some(x=>Math.abs(x.slope-sl)<2))continue;
    F.landed=null;F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1,q:new T.Quaternion().setFromUnitVectors(V(0,0,1),d.clone().negate()).toArray()});S.hover=false;for(let i=0;i<B.hz*25&&!(F.landed===b&&(F.ja||0)<.02);i++)B.step();for(let i=0;i<B.hz*2;i++)B.step();if(F.landed!==b||F.swim){res.push({slope:sl,err:F.swim?'woda':'brak lądowania',ja:F.ja,h:+(H.pos.distanceTo(b.ctr)-F.heightAt(b,up())).toFixed(1),land:F.landed?.n});continue}
    for(const o of F.life?.zone?.people||[])o.hostile=false;for(const o of F.life?.zone?.sky?.actors||[])o.hostile=false;
    const e={slope:+sl.toFixed(1),modes:{}};
    const run=(name,keys,secs,warm)=>{for(const k of keys)B.down(k);const a=[],pen=[];const was={};let sw=0,wet=0,air=0;for(let i=0;i<secs*B.hz;i++){B.step();if(name!=='postoj'&&i%8===0)B.mouse(2,0);const m=PR.measure(1/B.hz);if(!m||i<warm*B.hz)continue;if(F.swim){wet++;continue}if(F.ja>.02){air++;continue}
      for(const q of ['L','R']){const f=m[q];if(f.low===1e9)continue;pen.push(f.low);const planted=name==='postoj'||f.on&&f.lock>.99&&!f.step&&was[q];was[q]=f.on&&!f.step;if(planted)a.push([f.low,f.heel,f.toe,f.fn,f.slope,f.slip]);else sw++}}
     for(const k of keys)B.up(k);e.tall=PR.measure(0)?.tall;const st=(v,f=x=>x)=>{v=v.map(f).filter(x=>x!=null).sort((x,y)=>x-y);const q=k=>+(v[Math.min(v.length-1,Math.floor(k*v.length))]??0).toFixed(3);return {n:v.length,min:q(0),med:q(.5),p95:q(.95),max:q(1)}};
     e.modes[name]={blad:st(a,x=>Math.abs(x[0])),najnizej:st(a,x=>x[0]),pieta:st(a,x=>x[1]),palce:st(a,x=>x[2]),fn:st(a,x=>Math.abs(x[3])),stok:st(a,x=>x[4]).med,poslizg:st(a,x=>x[5]),v:+(PR.measure(0)?.v||0).toFixed(1),zamach:sw,woda:wet,lot:air,glebiej:st(pen).min}};
    run('postoj',[],4,2.5);run('chod',['KeyW','ControlLeft'],6,1);run('bieg',['KeyW'],4,1);run('sprint',['KeyW','ShiftLeft'],3,1);for(let i=0;i<B.hz*1;i++)B.step();run('postoj',[],2.5,1.5);
    res.push(e)}
   return res},n);out[n]=r;
  for(const e of r){if(e.err){console.log('POMIN',n,e);continue}for(const [k,m] of Object.entries(e.modes)){if(!m.blad.n){console.log(`${n} stok ${e.slope}° ${k}: brak podpory`,JSON.stringify(m));continue}const pc=x=>+(x/e.tall*100).toFixed(2);console.log(`${n} stok ${e.slope}° ${k}: |błąd| med ${pc(m.blad.med)}% p95 ${pc(m.blad.p95)}% max ${pc(m.blad.max)}% (n=${m.blad.n}); najniżej med ${m.najnizej.med} pięta ${m.pieta.med} palce ${m.palce.med}; funkcja-siatka max ${m.fn.max}; najgłębiej ${m.glebiej}; poślizg med ${m.poslizg.med} p95 ${m.poslizg.p95} j/s`);
    if(dry)continue;const lim=k==='postoj'?[.5,.5,.5]:k==='chod'?[1,1,1.5]:[1,1.5,3];ok(pc(m.blad.med)<=lim[0]&&pc(m.blad.p95)<=lim[1]&&pc(m.blad.max)<=lim[2],`${n} stok ${e.slope}° ${k}: podeszwa na gruncie (limity ${lim.join('/')}% med/p95/max)`,[pc(m.blad.med),pc(m.blad.p95),pc(m.blad.max)])}}}
 if(opt('raport'))fs.writeFileSync(opt('raport'),JSON.stringify(out,null,1));ok(!s.errors.length,'0 błędów strony',s.errors.slice(0,3));console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
