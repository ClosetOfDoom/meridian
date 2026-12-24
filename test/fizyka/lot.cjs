'use strict';
// Fizyka lotu w grze: orbita w zawisie, brak pola poza zasięgiem, przelot z maksymalną prędkością w planety i czarne dziury
// (wiele kierunków, 20/30/60/120 Hz), lądowanie, asysta grawitacyjna (zysk, limit, brak zysku bez umiejętności).
// node test/fizyka/lot.cjs <url>
const {open}=require('../pantheon/lib.cjs');
(async()=>{const g=await open(process.argv[2]);let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};
 try{
  await g.p.evaluate(()=>{const {H,S,THREE:T}=G;
   window.V=(...a)=>new T.Vector3(...a);
   let seed=11;window.rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;window.reseed=()=>{seed=11};
   window.rdir=()=>{const z=rnd()*2-1,a=rnd()*6.283,q=Math.sqrt(1-z*z);return V(q*Math.cos(a),z,q*Math.sin(a))};
   window.place=(p,look,hover=true)=>{F.landed=F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;S.over=false;S.hp=100;H.inv=0;S.hover=hover;H.spd=H.boost=0;H.gv.set(0,0,0);for(const k in G.keys)G.keys[k]=false;
    H.pos.copy(p);if(look)H.q.setFromUnitVectors(V(0,0,1),look.clone().normalize());F.stellar.reset();F.sling.reset();F.sweepOk=false;G.fwd.set(0,0,1).applyQuaternion(H.q)}});
  const orb=await g.p.evaluate(()=>{const {H}=G,out=[];const b=F.planets.find(b=>b.n==='ZIELONA'),h=F.bhs.find(b=>b.n==='PASZCZA');
   for(const [n,c,r0] of [['ZIELONA',b.ctr,b.R*1.6],['PASZCZA',h.ctr,h.Rs*3.2]])for(const hz of [30,60,120]){
    // kierunek od reszty ciał, prędkość kołowa z przyspieszenia zmierzonego w grze
    const d=V(0,1,0);place(c.clone().addScaledVector(d,r0),null,false);H.gv.set(2,0,0); /* pomiar w przelocie: zawis trzyma teraz także resztkowy pęd (motion/hover.js), więc nie pokazałby przyspieszenia */ const v0=H.gv.clone();tick(1,120);const a=H.gv.clone().sub(v0).length()*120/(G.S.slow||1);
    place(c.clone().addScaledVector(d,r0));H.gv.set(Math.sqrt(a*r0),0,0);let lo=1e9,hi=0,ang=0,p=d.clone();
    for(let i=0;i<60*hz;i++){tick(1,hz);const q=H.pos.clone().sub(c),r=q.length();lo=Math.min(lo,r);hi=Math.max(hi,r);q.normalize();ang+=q.angleTo(p);p.copy(q)}
    out.push({n,hz,vc:Math.sqrt(a*r0),lo:lo/r0,hi:hi/r0,obr:ang/6.283,over:G.S.over})}
   return out});
  // sąsiednie planety zaburzają orbitę (pole wielu ciał), więc sprawdzamy, że jest związana i nie spada po spirali
  for(const o of orb)ok(!o.over&&o.lo>.75&&o.hi<1.3,`${o.n} ${o.hz} Hz: swobodna orbita 60 s, vc=${o.vc.toFixed(0)}, r ${o.lo.toFixed(3)}–${o.hi.toFixed(3)} r0, ${o.obr.toFixed(2)} obrotu`);
  for(const n of ['ZIELONA','PASZCZA']){const l=orb.filter(o=>o.n===n),q=l.map(o=>o.obr);ok((Math.max(...q)-Math.min(...q))/q[0]<.01&&Math.max(...l.map(o=>o.lo))-Math.min(...l.map(o=>o.lo))<.01,n+': ten sam tor przy 30/60/120 Hz')}
  const far=await g.p.evaluate(()=>{const out=[];for(const b of F.planets.filter(b=>b.ctr&&!b.made)){let d=null;
    for(let k=0;k<400&&!d;k++){const q=rdir(),p=b.ctr.clone().addScaledVector(q,b.R*3.4);if(F.planets.every(x=>p.distanceTo(x.ctr)>3.35*x.R)&&F.bhs.every(x=>p.distanceTo(x.ctr)>10*x.Rs))d=p}
    if(!d){out.push([b.n,null]);continue}place(d);G.S.hover=false;G.keys.KeyS=true;tick(60,60);out.push([b.n,G.H.gv.length()])}return out});
  ok(far.some(x=>x[1]!==null)&&far.every(x=>x[1]===null||x[1]===0),'poza 3,3 R planeta nie przyciąga: '+JSON.stringify(far));
  const tun=await g.p.evaluate(()=>{const {H,S}=G,res=[];const real=G.F?.stellar;
   const targets=[...F.planets.filter(b=>b.ctr&&!(b.absT>0)&&!(b.cutT>0)).map(b=>({b,r:b.R,k:'planeta'})),...F.bhs.map(b=>({b,r:b.Rs,k:'dziura'}))];
   for(const {b,r,k} of targets)for(const hz of [20,30,60,120]){reseed();let miss=0,hitN=0,n=k==='dziura'?40:12,through=0;
    for(let i=0;i<n;i++){const d=rdir(),e=V().crossVectors(d,Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).normalize(),off=k==='dziura'?rnd()*.8*r:rnd()*.6*r;
     const start=b.ctr.clone().addScaledVector(d,-(r+900+rnd()*600)).addScaledVector(e,off);place(start,d,false);H.inv=0;let ok=false,prev=H.pos.clone();
     // pęd 12 000 j./s: górna granica Prądu Gwiezdnego, wymuszona bez jego hamowania przed ciałem
     for(let j=0;j<hz&&!ok;j++){H.gv.copy(d).multiplyScalar(12000);tick(1,hz);if(F.landed===b||S.over)ok=true;
      // twardy obiekt na powierzchni (budowla, rekwizyt) też zatrzymuje: gracz stoi mimo pędu 12 000 j./s
      const at=H.pos.clone();if(!ok&&j>2&&Math.abs(at.distanceTo(b.ctr)-r)<r*.05&&at.distanceTo(prev)<5)ok=true;prev=at;
      if(H.pos.clone().sub(b.ctr).dot(d)>r)break}
     if(ok)hitN++;else miss++}
    res.push({n:b.n,k,hz,hit:hitN,of:n})}
   place(V(0,150,300));return res});
  for(const k of ['planeta','dziura']){const l=tun.filter(x=>x.k===k),bad=l.filter(x=>x.hit<x.of);ok(!bad.length,`12 000 j./s w ${k==='planeta'?'planety':'czarne dziury'}: ${l.reduce((s,x)=>s+x.hit,0)}/${l.reduce((s,x)=>s+x.of,0)} kontaktów `+JSON.stringify(bad.slice(0,6)))}
  // lądowanie: planety w grze się nie obracają (zmienia się tylko kierunek słońca), więc prędkość względem gruntu = prędkość gracza;
  // test pilnuje tego założenia: gdy ktoś doda obrót, trzeba odjąć prędkość powierzchni w land()
  const ld=await g.p.evaluate(()=>{const {H}=G,b=F.planets.find(b=>b.n==='PIASKOWA'),out=[];
   for(const hz of [30,60,120]){const q0=b.mesh.getWorldQuaternion(new G.THREE.Quaternion()),c0=b.ctr.clone(),n=V(.2,1,.1).normalize(),t=V(1,-.2,0).normalize();
    place(b.ctr.clone().addScaledVector(n,b.R*(1+F.tH(b,n))+6),null);tick(1,hz);H.gv.copy(n).multiplyScalar(-150).addScaledVector(t,240);H.spd=0;for(let i=0;i<hz&&!F.landed;i++)tick(1,hz);
    const hit=F.impact,hp=G.S.hp;tick(20*hz,hz);const q1=b.mesh.getWorldQuaternion(new G.THREE.Quaternion());out.push({hz,landed:F.landed?.n,impact:+hit.toFixed(0),hp,obrot:+q0.angleTo(q1).toFixed(6),ruch:c0.distanceTo(b.ctr)})}
   place(V(0,150,300));return out});
  ok(ld.every(x=>x.landed==='PIASKOWA'&&x.impact>20&&x.impact<=160&&x.hp===100&&x.obrot===0&&x.ruch===0)&&Math.max(...ld.map(x=>x.impact))-Math.min(...ld.map(x=>x.impact))<=25,'lądowanie ukośne: uderzenie liczone z prędkości względem gruntu '+JSON.stringify(ld));
  // asysta: przelot po łuku z dopalaczem; ten sam lot bez łuku i bez dopalacza nic nie daje
  const sl=await g.p.evaluate(()=>{const {H,S}=G,b=F.planets.find(b=>b.n==='ZIELONA'),out=[];
   const fly=(hz,alt,arc,boost)=>{const r=b.R*(1+alt),c=b.ctr,up=V(0,1,0),t=V(1,0,0);place(c.clone().addScaledVector(up,r),t,false);
    F.sling.state(b)&&(F.sling.state(b).cool=0,F.sling.state(b).paid=false);const n0=F.sling.count;let ang=0,max=0,lab='',gv=0;
    G.keys.KeyW=true;G.keys.ShiftLeft=boost;
    for(let i=0;i<45*hz;i++){ // pilot: trzyma wysokość do kąta arc, potem wychodzi po stycznej w górę
     const q=H.pos.clone().sub(c).normalize(),tan=t.clone().addScaledVector(q,-t.dot(q));if(tan.lengthSq()<1e-6)tan.set(0,-1,0);tan.normalize();
     const fwdT=V(q.y,-q.x,0).normalize();const a=Math.atan2(q.x,q.y);ang=a<0?a+6.283:a;const err=(H.pos.distanceTo(c)-r)/(b.R*.05);
     const dir=ang<arc?fwdT.clone().addScaledVector(q,-Math.max(-.6,Math.min(.6,err))):fwdT.clone().multiplyScalar(.6).addScaledVector(q,.8);
     H.q.setFromUnitVectors(V(0,0,1),dir.normalize());H.inv=1e9;S.hp=100;const v0=H.gv.length();
     // prędkość wejścia jak po Prądzie Gwiezdnym
     if(boost)H.spd=Math.max(H.spd,3000);tick(1,hz);
     if(F.sling.label.startsWith('OBLOT'))lab=F.sling.label;gv=Math.max(gv,H.gv.length());if(F.landed)return {hz,alt,arc,boost,landed:true};
     if(F.sling.count>n0&&!F.sling.left0){F.sling.left0=1}if(F.sling.count>n0){max=F.sling.last;for(let k=0;k<hz*.6;k++){tick(1,hz);gv=Math.max(gv,H.gv.length())}break}
     if(ang>=arc&&H.pos.distanceTo(c)>b.R*2.1)break}
    const gain=F.sling.count-n0?max:0;const g1=H.gv.length();S.hover=true;G.keys.KeyW=G.keys.ShiftLeft=false;tick(3*hz,hz);
    return {hz,alt,arc:+(arc*57.3).toFixed(0),boost,gain:Math.round(gain),gv:Math.round(gv),po3s:Math.round(H.gv.length()),przed:Math.round(g1),lab}};
   for(const hz of [30,60,120])out.push(fly(hz,.3,1.9,true));
   out.push(fly(60,.3,.25,true),fly(60,.3,1.9,false),fly(60,.98,1.9,true));return out});
  for(const s of sl)console.log('  ',JSON.stringify(s));
  const good=sl.slice(0,3);ok(good.every(s=>s.gain>400&&s.gain<=2200&&s.gv<=2601),'wprawny oblot daje zysk z limitem: '+good.map(s=>s.gain));
  ok(Math.max(...good.map(s=>s.gain))/Math.min(...good.map(s=>s.gain))<1.05,'zysk zgodny między Hz');
  ok(good.every(s=>s.lab),'sygnał przed wyjściem: '+good[0].lab);
  ok(sl[3].gain===0,'krótki łuk bez zysku');ok(sl[4].gain===0,'bez dopalacza bez zysku');ok(sl[5].gain===0,'za wysoki przelot bez zysku');
  ok(good.every(s=>s.po3s<s.przed*.1),'zawis wyhamowuje pęd z asysty w 3 s: '+good.map(s=>s.przed+'→'+s.po3s));
  ok(!g.errors.length,'0 błędów strony '+g.errors.slice(0,2));
 }finally{await g.close()}
 console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
