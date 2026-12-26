'use strict';
/* Promień słoneczny w teren: szybkie trafienie (motion/strike.js) daje ten sam wynik co pełne sprawdzenie wszystkich trójkątów przez three,
   także na globie z kraterami, i mieści się w klatce. node strzal.cjs URL */
const {open}=require('../../flota/lib.cjs');
(async()=>{const s=await open(process.argv[2]||'http://127.0.0.1:4173/',{w:320,h:180});let bad=0;const ck=(c,m,x)=>{bad+=!c;console.log((c?'PASS ':'FAIL ')+m,JSON.stringify(x))};
 const R=await s.p.evaluate(async()=>{const {strike}=await import(new URL('motion/strike.js',location.href).href),{excavate}=await import(new URL('motion/terra.js',location.href).href),T=G.THREE;
  let seed=5;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},v=()=>new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),rc=new T.Raycaster(),out=[];
  const run=(b,name,near)=>{b.mesh.updateWorldMatrix(true,false);let hits=0,diff=0,mx=0,tf=0,ts=0;
   for(let i=0;i<120;i++){const n=near?near.clone().addScaledVector(v(),.004).normalize():v(),h=[4,30,400,b.R*.3][i%4],o=b.ctr.clone().addScaledVector(n,F.heightAt(b,n)+h),t=new T.Vector3().crossVectors(n,v()).normalize(),d=t.addScaledVector(n,-[.02,.1,.5,.9][i>>2&3]).normalize(),far=[4200,4200,4200,b.R*3][i%4];
    rc.set(o,d);rc.near=.04;rc.far=far;let q=performance.now();const w=rc.intersectObject(b.mesh,false)[0]?.distance??Infinity;tf+=performance.now()-q;q=performance.now();const m=strike(b.mesh,o,d,.04,far);if(i)ts+=performance.now()-q;
    if(w<Infinity)hits++;if((w<Infinity)!==(m<Infinity))diff++;else if(w<Infinity)mx=Math.max(mx,Math.abs(w-m))}
   out.push({n:name,trafien:hits,rozne:diff,maks:+mx.toFixed(4),pelne:+(tf/120).toFixed(1),szybkie:+(ts/119).toFixed(2)})};
  for(const b of F.planets)if(b.mesh&&!b.made)run(b,b.n);
  const b=F.planets.find(b=>b.n==='SARGA'),n=new T.Vector3(.4,.5,.7).normalize();excavate(b,n,1,G,false);run(b,'SARGA z kraterem',n);out.at(-1).krater=b.mesh.geometry!==b.reference;return out});
 for(const r of R){ck(r.rozne===0&&r.maks<.01&&r.trafien>20,r.n+': to samo trafienie co pełne sprawdzenie',r);ck(r.szybkie<4&&r.szybkie<r.pelne/5,r.n+': koszt mieści się w klatce',{ms:r.szybkie,dawniej:r.pelne})}
 ck(R.length===7&&R.at(-1).krater,'sześć planet i glob z kraterem',R.length);ck(!s.errors?.length,'bez błędów strony',s.errors?.slice(0,3));
 console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
