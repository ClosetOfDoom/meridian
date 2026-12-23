'use strict';
/* NOVA: zachowanie warstwy wizualnej miecza (bez renderu, logika i geometria śladu).
   - ślad pojawia się w szybkiej fazie ciosu i gaśnie po czasie życia,
   - w szybkim locie (30/60/120 Hz) ślad leci z bohaterem: wszystkie wierzchołki blisko bohatera (brak długich nitek),
   - teleport (skok kotwicy) czyści historię śladu,
   - kontakt z celem daje jeden hitstop (przed chwilą trafienia Świtu, żeby nie liczyć kontaktu z otoczeniem); tempo klipu wraca po hitstopie,
   - po bezczynności miecz rozpada się w cząstki (raz na zniknięcie),
   - liczba trafień na cios bez zmian (1 tap = 1 trafienie), Supernowa wyzwala falę i efekt wyzwolenia.
   node test/nova/combo-fx.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{
 const o=await open(process.argv[2]||'http://127.0.0.1:4173/');const p=o.p;let fail=0;
 const ok=(n,c,d)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+JSON.stringify(d):''))};
 try{
  const r=await p.evaluate(()=>{
   const {S,H,THREE:T,keys}=G,W=F.W,out={};
   const tick=(n,hz=60)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;__M.update(1/hz)}};
   const tap=()=>{S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;S.lmbUp=true;F.duel.up()};
   const tr=F.nova.trail,st=F.nova.stats;
   // ziemia
   const b=F.planets.find(b=>b.n==='PIASKOWA');const n=new T.Vector3(0,1,0);
   H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
   tick(80);W.wpn=0;W.cd=0;
   const hits0=W.hits||0;let maxCount=0,during=0;
   tap();for(let i=0;i<60;i++){tick(1);maxCount=Math.max(maxCount,tr.count);if(tr.mesh.visible)during++}
   out.ground={hits:(W.hits||0)-hits0,maxCount,during,after:(tick(40),tr.count),echo:st.echoes||0};
   // hitstop: kontakt bezpośredni w trakcie klipu
   tick(60);W.cd=0;tap();tick(6);const clip=S.clip,ts=clip?.ts;const hs0=st.hitstops;
   F.nova.contact('metal',H.pos.clone().addScaledVector(G.fwd,10),G.fwd.clone(),{now:true});tick(1);
   const during2=S.clip===clip?S.clip.ts:null;tick(6);
   out.hitstop={count:st.hitstops-hs0,ts,during:during2,after:S.clip===clip?S.clip.ts:'nowy klip',left:F.nova.hitstop};
   // rozpad po bezczynności (garda ok. 2,65 s)
   const d0=st.dissolves;tick(60*4);out.dissolve={n:st.dissolves-d0,blade:+W.blade.toFixed(2)};
   // teleport czyści historię
   tap();tick(22);const before=tr.count,res0=tr.resets;H.pos.addScaledVector(G.fwd,900);tick(1);
   out.teleport={before,after:tr.count,visible:tr.mesh.visible,resets:tr.resets-res0};
   tick(120);
   // szybki lot: wierzchołki śladu blisko bohatera
   out.flight=[];
   for(const hz of [30,60,120]){
    F.landed=null;const p0=F.planets[0];H.pos.copy(p0.ctr).add(new T.Vector3(0,0,p0.R+5200));H.gv.setScalar(0);H.q.setFromAxisAngle(new T.Vector3(0,1,0),0);
    keys.KeyW=true;keys.ShiftLeft=true;tick(hz*2.5,hz);W.cd=0;
    let maxR=0,frames=0,spd=0;
    for(let k=0;k<3;k++){tap();for(let f=0;f<.5*hz;f++){tick(1,hz);spd=Math.max(spd,H.spd||0);
     if(tr.mesh.visible){frames++;const a=tr.mesh.geometry.attributes.position,c=tr.mesh.geometry.drawRange.count;
      if(tr.mesh.position.distanceTo(H.pos)>.01)maxR=1e9;
      for(let j=0;j<Math.min(a.count,c/2);j++)maxR=Math.max(maxR,Math.hypot(a.getX(j),a.getY(j),a.getZ(j)))}}
     tick(.3*hz,hz)}
    keys.KeyW=keys.ShiftLeft=false;out.flight.push({hz,frames,maxR:+maxR.toFixed(1),spd:Math.round(spd)});
   }
   // Supernowa: wyzwolenie (ładowanie z Korony)
   {const rel0=st.releases,ce0=st.chargeEmits;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);tick(20);W.cd=0;
    tap();tick(24);tap();tick(34);S.lmbDown=S.lmb=true;tick(70);S.lmb=false;S.lmbUp=true;tick(60);
    out.nova={releases:st.releases-rel0,charge:st.chargeEmits-ce0,novaHits:W.sunNova||0,light:F.nova.vfx.light.intensity}}
   return out;
  });
  console.log(JSON.stringify(r));
  ok('cios: dokładnie 1 trafienie',r.ground.hits===1,r.ground.hits);
  ok('ślad widoczny w ciosie',r.ground.during>=6&&r.ground.maxCount>=5,r.ground);
  ok('ślad gaśnie po ciosie',r.ground.after===0,r.ground.after);
  ok('echo zamachu',r.ground.echo>=1,r.ground.echo);
  ok('hitstop raz na kontakt',r.hitstop.count===1,r.hitstop);
  ok('hitstop zwalnia klip i wraca',r.hitstop.during!==null&&r.hitstop.during<r.hitstop.ts*.2&&(r.hitstop.after==='nowy klip'||Math.abs(r.hitstop.after-r.hitstop.ts)<1e-9)&&r.hitstop.left===0,r.hitstop);
  ok('rozpad miecza po bezczynności (raz)',r.dissolve.n===1&&r.dissolve.blade===0,r.dissolve);
  ok('teleport czyści ślad (zostaje najwyżej nowa próbka)',r.teleport.before>1&&r.teleport.after<=1&&!r.teleport.visible&&r.teleport.resets>=1,r.teleport);
  for(const f of r.flight)ok('lot '+f.hz+' Hz: ślad z bohaterem, bez długich nitek (<40 j.)',f.frames>0&&f.maxR<40,f);
  ok('Supernowa: ładowanie i wyzwolenie',r.nova.releases===1&&r.nova.charge>50&&r.nova.novaHits>=1,r.nova);
  ok('brak błędów strony',o.errors.length===0,o.errors.slice(0,3));
 }finally{await o.close()}
 console.log(fail?'COMBO-FX FAIL '+fail:'COMBO-FX PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
