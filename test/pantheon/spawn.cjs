'use strict';
// PANTHEON: sekwencja pojawienia się Lewiatana i sprzątanie po spotkaniu.
// Mierzy fazy: ZAPAŚĆ (destabilizacja, zanik dziury) → rozdarcie i cień stwora → wynurzenie głowy →
// ciało podąża (kolejność przekroczenia płaszczyzny) → opłatanie areny → faza I. Sprawdza brak NaN
// w kościach, brak przenikania głowy przez tułów, zwolnienie zasobów (sceny i GPU) po wygranej.
// node test/pantheon/spawn.cjs http://127.0.0.1:4185/
const {open}=require('./lib.cjs');
(async()=>{const g=await open(process.argv[2]);let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 try{
  for(const hz of [30,60,120]){
   const r=await g.p.evaluate(hz=>{
    const {S,H,THREE:T}=G;S.hp=100;
    shot(hz,hz===60?2.45:.13);for(let i=0;i<20*hz&&!F.boss;i++)tick(1,hz);
    const b=F.boss,e=b.encounter,src=e.source,fx=e.fx,out=H.pos.clone().sub(src.ctr).normalize();
    const m={hz,sink:0,riftSink:0,swell:0,hideAtEmerge:null,ghostMax:0,ghostEnd:null,tearMax:0,headCross:null,order:[],emerge:0,open:null,nan:false,knot:1e9,riftEnd:null,edgeEnd:null};
    const cross=[19,12,6,0].map(()=>-1);
    let t=0,s0=src.g.scale.x;
    while(b.state==='sink'){tick(1,hz);t+=1/hz;m.sink=t;if(F.rift)m.riftSink=Math.max(m.riftSink,F.rift.k);m.swell=Math.max(m.swell,src.g.scale.x)}
    m.hideAtEmerge=!src.g.visible&&!src.halo.visible&&!(src.swarm?.mesh.visible);
    let te=0;
    while(b.state==='emerge'){
     if(te<1.2)m.ghostMax=Math.max(m.ghostMax,fx.ghost.value);
     m.tearMax=Math.max(m.tearMax,fx.tear.fade.value);
     if(e.open)m.open='otwarte w trakcie wynurzenia';
     tick(1,hz);te+=1/hz;
     [19,12,6,0].forEach((ix,k)=>{if(cross[k]<0&&e.rig.joint(ix).clone().sub(src.ctr).dot(out)>0)cross[k]=+te.toFixed(3)});
     b.g.traverse(o=>{if(o.isBone&&!Number.isFinite(o.matrixWorld.elements.reduce((a,x)=>a+x,0)))m.nan=true});
    }
    m.emerge=+te.toFixed(3);m.order=cross;m.ghostEnd=fx.ghost.value;m.edgeEnd=fx.edge.value;m.riftEnd=F.rift;m.open=m.open||e.open;
    // walka: głowa nie przechodzi przez własny tułów (staw 0..13) i kości bez NaN
    for(let i=0;i<14*hz&&F.boss;i++){
     H.q.setFromUnitVectors(new T.Vector3(0,0,1),b.pos.clone().sub(H.pos).normalize());S.hp=100;tick(1,hz);
     for(let k=0;k<=13;k++)m.knot=Math.min(m.knot,e.rig.joint(k).distanceTo(b.pos));
     if(!Number.isFinite(e.rig.joint(0).lengthSq()))m.nan=true;
    }
    // wygrana: rozpad, nagroda, sprzątanie
    // świat dokłada własne obiekty w tle (statki, iskry), więc sprawdzamy obiekty spotkania wprost
    const pre=new Set(G.scene.children);
    const mine=[fx.tearMesh,fx.vortex,fx.mark,fx.light,b.g];
    let disposed=0;const res0=[fx.tearMesh,fx.vortex,fx.mark].flatMap(o=>[o.geometry,o.material]);for(const x of res0)x.addEventListener('dispose',()=>disposed++);
    const res=F.res;b.hp=1;F.shotHit(b.pos,2);for(let i=0;i<4*hz&&F.boss;i++)tick(1,hz);
    tick(hz,hz);snap();
    m.won=!F.boss&&F.res===res+700;m.left=mine.filter(o=>G.scene.children.includes(o)).length+G.scene.children.filter(o=>pre.has(o)&&o.isMesh&&o.geometry?.type==='IcosahedronGeometry'&&o.material?.color?.getHex()===0xffd998).length;
    m.disposed=[disposed,res0.length];m.rift=F.rift;
    // przywrócenie dziury dla kolejnego przebiegu (jak po przegranej)
    src.g.visible=src.halo.visible=true;src.g.scale.setScalar(1);src.halo.scale.setScalar(1);if(src.swarm)src.swarm.mesh.visible=true;src.consumed=false;F.bhs.unshift(src);
    return m},hz);
   console.log(JSON.stringify(r));
   ok(Math.abs(r.sink-1.6)<2/hz&&r.swell>1.05&&r.riftSink>.9,`${hz} Hz ZAPAŚĆ ${r.sink.toFixed(2)} s, drżenie do ${r.swell.toFixed(3)}, zniekształcenie ${r.riftSink.toFixed(2)}`);
   ok(r.hideAtEmerge,`${hz} Hz dziura i rój odłamków znikają przed wynurzeniem`);
   ok(r.ghostMax>400&&r.ghostEnd===0&&r.tearMax>.5,`${hz} Hz cień stwora za rozdarciem (${Math.round(r.ghostMax)}), rozdarcie ${r.tearMax.toFixed(2)}`);
   ok(r.order.every((x,k)=>x>0&&(!k||x>r.order[k-1]))&&r.order[0]>.7&&r.order[0]<1.3,`${hz} Hz kolejność wyjścia głowa→ogon ${r.order}`);
   ok(Math.abs(r.emerge-7)<2/hz&&r.open===true&&r.edgeEnd===0&&r.riftEnd===null,`${hz} Hz wynurzenie ${r.emerge} s, potem faza I (otwarte okno obrażeń)`);
   ok(!r.nan,`${hz} Hz brak NaN w kościach`);
   ok(r.knot>150,`${hz} Hz głowa nie przenika tułowia: min. odległość ${Math.round(r.knot)}`);
   ok(r.won&&r.left===0&&r.disposed[0]===r.disposed[1]&&r.rift===null,`${hz} Hz wygrana +700, obiekty spotkania usunięte (zostało ${r.left}), zwolnione zasoby ${r.disposed.join('/')}`);
  }
  ok(!g.errors.length,'0 błędów strony '+g.errors.join(' | '));
 }finally{await g.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');if(fail)process.exitCode=1})();
