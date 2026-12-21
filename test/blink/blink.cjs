// MERIDIAN. Cosmic Blink (Tab): celowanie w planete przenosi na jej orbite nad atmosfera, gdy linia wzroku jest wolna;
// zasloniety cel i odnowienie blokuja skok; po skoku bohater wisi na orbicie (zawis), mozna od razu lecic.
// node test/blink/blink.cjs http://127.0.0.1:4173/
'use strict';
const {open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
const {p,close}=await open(process.argv[2]);
try{
 for(const hz of [30,60,120]){
 const R=await p.evaluate(hz=>{
  const {S,H,THREE:T}=G,cam=G.camera,out={hz};
  const tab=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Tab'}));
  const aim=b=>{cam.lookAt(b.ctr);cam.updateMatrixWorld(true)};
  F.blink.reset();F.landed=null;S.hover=true;H.gv.set(0,0,0);H.spd=0;
  // start: w przestrzeni, z dala od planet
  const P=F.planets.filter(b=>!(b.made&&b.birth<1)&&!(b.cutT>0));
  const a=P.find(b=>b.n==='SARGA')||P[0];
  H.pos.copy(a.ctr).add(new T.Vector3(a.R*4,a.R*.5,0));step(2,hz);
  // celuj i skacz: znajdz cel bez zaslony
  let tgt=null;for(const b of P){aim(b);const c=F.blink.find();if(c&&c.b===b&&!c.wall){tgt=b;break}}
  out.tgt=tgt?.n;if(!tgt)return out;
  aim(tgt);const before=H.pos.clone();tab();
  const R=tgt.R*(tgt.size??1),d=H.pos.distanceTo(tgt.ctr);
  out.moved=+before.distanceTo(H.pos).toFixed(0);out.alt=+(d/R).toFixed(3);out.landed=!!F.landed;
  // orbita stabilna przez 2 s (zawis nad atmosfera)
  const p0=H.pos.clone();step(2*hz,hz);out.drift=+H.pos.distanceTo(p0).toFixed(2);out.layer=F.air?.layer||'';
  // odnowienie: drugi skok od razu jest blokowany
  const other=P.find(b=>b!==tgt);aim(other);const p1=H.pos.clone();tab();out.coolBlocks=H.pos.distanceTo(p1)<1;
  // zaslona: cel za inna planeta
  F.blink.reset();
  const front=P.find(b=>b.n==='SARGA'),back=P.find(b=>b.n==='NEMEA');let wallOK=null;
  if(front&&back){const u=front.ctr.clone().sub(back.ctr).normalize(),Rf=front.R*(front.size??1);// a) z daleka: SARGA zaslania NEMEE, wiec celownik wskazuje SARGE i skok idzie na nia
   H.pos.copy(front.ctr).addScaledVector(u,Rf*2.2);step(1,hz);aim(back);const c1=F.blink.find();tab();
   const vis={b:c1?.b?.n,at:+(H.pos.distanceTo(front.ctr)/Rf).toFixed(3)};F.blink.reset();
   // b) tuz przy SARDZE (1.4 R): NEMEA za nia jest zaslonieta, skok zablokowany
   H.pos.copy(front.ctr).addScaledVector(u,Rf*1.4);step(1,hz);aim(back);
   const c=F.blink.find();const q=H.pos.clone();tab();wallOK={vis,b:c?.b?.n,wall:c?.wall,stayed:H.pos.distanceTo(q)<1}}
  out.wall=wallOK;
  // lot po skoku: W rusza z orbity
  F.blink.reset();aim(tgt);
  return out},hz);
  console.log(JSON.stringify(R));
  ok(hz+' Hz: jest cel z wolna linia wzroku',!!R.tgt,R);
  ok(hz+' Hz: skok na orbite nad atmosfera (1.30-1.36 R)',R.alt>=1.3&&R.alt<=1.36&&R.moved>1000&&!R.landed,R);
  ok(hz+' Hz: orbita stabilna (zawis)',R.drift<1,R);
  ok(hz+' Hz: odnowienie blokuje drugi skok',R.coolBlocks,R);
  ok(hz+' Hz: celownik przez SARGE na NEMEE wybiera widoczna SARGE',R.wall&&R.wall.vis.b==='SARGA'&&R.wall.vis.at>1.3&&R.wall.vis.at<1.36,R);
  ok(hz+' Hz: tuz przy SARDZE NEMEA zaslonieta, skok zablokowany',R.wall&&R.wall.b==='NEMEA'&&R.wall.wall==='SARGA'&&R.wall.stayed,R);
 }
}finally{await close()}
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0)})();
