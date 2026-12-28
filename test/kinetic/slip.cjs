'use strict';
/* KINETIC: poślizg stóp w fazie podparcia (test regresji).
   node test/kinetic/slip.cjs URL [--json plik] [--report]   (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH)
   Dla każdej stopy punkt podeszwy = środek między kostką (Foot) a podstawą palców (ToeBase), rzutowany na teren.
   Podparcie: wysokość punktu nad terenem < minimum przebiegu + 3 cm i prędkość pionowa mała.
   Poślizg = przesunięcie styczne (w płaszczyźnie prostopadłej do radialnego "up", względem środka planety) między
   kolejnymi klatkami, gdy stopa jest w podparciu w obu. Wynik w cm modelu (1 m = 4,6 jednostki gry * skala).
   Raport: średnia cm/klatkę, p95 cm/klatkę, prędkość poślizgu cm/s, udział klatek z podparciem, prędkość bohatera. */
const L=require('./lib.cjs'),fs=require('node:fs');
const LIMIT={walk:1,run:1.2,sprint:1.8,aim:1}; // maks. średni poślizg cm/klatkę przy 60 Hz (przed KINETIC: 2.6/1.7/8.6/3.9); 30 Hz x2, 120 Hz x0.5
const args=process.argv.slice(3),jsonOut=args.includes('--json')?args[args.indexOf('--json')+1]:null,report=args.includes('--report');
(async()=>{
 const g=await L.open(process.argv[2]);await g.p.evaluate(()=>K.golyGrunt('PIASKOWA'));
 const rows=[];
 try{
  await g.p.evaluate(()=>{
   const {THREE:T}=G;
   K.slope=()=>{const b=K.planet('PIASKOWA'),h=d=>F.tH(b,d,true),e=4/b.R,d=new T.Vector3();let best=null,gm=0,up=null;
    for(let i=0;i<3000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();
     const t=new T.Vector3(0,1,0).projectOnPlane(d).normalize(),s=new T.Vector3().crossVectors(d,t);
     const gx=(h(d.clone().addScaledVector(t,e).normalize())-h(d.clone().addScaledVector(t,-e).normalize()))/(2*e),gy=(h(d.clone().addScaledVector(s,e).normalize())-h(d.clone().addScaledVector(s,-e).normalize()))/(2*e);
     const m=Math.hypot(gx,gy);if(m>gm&&m<.45){gm=m;best=d.clone();up=t.clone().multiplyScalar(gx).addScaledVector(s,gy).normalize()}}
    return {d:best.toArray(),up:up.toArray(),g:+gm.toFixed(2)}};
   K.flat=()=>{const d=G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).normalize();return {d:d.toArray(),up:[1,0,0],g:0}};
   K.slip=(gait,where,hz)=>{
    const {H,S,keys}=G,b=K.planet('PIASKOWA');const site=where==='slope'?K.slope():K.flat();
    K.land('PIASKOWA',site.d,site.up);
    keys.KeyW=true;keys.ControlLeft=gait==='walk';keys.ShiftLeft=gait==='sprint';S.aim=gait==='aim';
    K.step(Math.round(1.5*hz),hz);
    const N=Math.round(2*hz),feet=['Left','Right'].map(s=>({f:K.B[s+'Foot'],t:K.B[s+'ToeBase']}));
    const rec=feet.map(()=>[]),A=new T.Vector3(),B=new T.Vector3();let dist=0;const p0=H.pos.clone().sub(b.ctr);
    for(let i=0;i<N;i++){
     K.step(1,hz);G.heroModel.updateWorldMatrix(true,true);
     feet.forEach((o,k)=>{o.f.getWorldPosition(A);o.t.getWorldPosition(B);const P=A.add(B).multiplyScalar(.5);
      const rel=P.clone().sub(b.ctr),n=rel.clone().normalize();rec[k].push({rel,n,alt:K.cm(K.alt(b,P))})});
    }
    dist=H.pos.clone().sub(b.ctr).distanceTo(p0);
    const slips=[];let contact=0,total=0;
    for(const r of rec){
     const mn=Math.min(...r.map(x=>x.alt));
     for(let i=1;i<r.length;i++){total++;
      const c0=r[i-1].alt<mn+3,c1=r[i].alt<mn+3;if(!(c0&&c1))continue;contact++;
      const d=r[i].rel.clone().sub(r[i-1].rel);d.projectOnPlane(r[i].n);slips.push(K.cm(d.length()))}
    }
    slips.sort((a,b)=>a-b);const mean=slips.reduce((a,b)=>a+b,0)/Math.max(1,slips.length);
    const minAlt=Math.min(...rec.flat().map(x=>x.alt));
    K.clearKeys();
    return {gait,where,hz,grad:site.g,v:+(F.stepInfo?.v||0).toFixed(1),moved:+(K.cm(dist)/2).toFixed(0),contact:+(contact/total).toFixed(2),
     mean:+mean.toFixed(2),p95:+(slips[Math.floor(slips.length*.95)]||0).toFixed(2),cms:+(mean*hz).toFixed(1),minAlt:+minAlt.toFixed(1)};
   };
  });
  for(const where of ['flat','slope'])for(const gait of ['walk','run','sprint','aim'])for(const hz of [30,60,120]){
   const r=await g.p.evaluate(([a,b,c])=>K.slip(a,b,c),[gait,where,hz]);rows.push(r);
   console.log(JSON.stringify(r));
  }
  if(jsonOut)fs.writeFileSync(jsonOut,JSON.stringify(rows,null,1));
  if(g.errors.length)throw Error(g.errors.join('\n'));
  if(!report){
   const bad=rows.filter(r=>r.mean>LIMIT[r.gait]*60/r.hz||r.contact<.05||r.minAlt>14||r.minAlt<-4);
   if(bad.length)throw Error('poślizg/kontakt poza limitem: '+JSON.stringify(bad));
   console.log('KINETIC slip PASS',rows.length);
  }
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
