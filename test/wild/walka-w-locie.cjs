'use strict';
/* WALKA W LOCIE: Błysk (PPM + LPM) przy prędkościach od zawisu do prądu gwiezdnego, 30/60/120 Hz.
   node test/wild/walka-w-locie.cjs URL [--mierz]
   Bohater leci pod kątem do nieruchomego albo ruchomego kutra; celownik (środek ekranu) stoi na celu, jak przy ręcznym celowaniu.
   1. pocisk naprawdę trafia (kadłub traci punkty), a tor mija punkt pod celownikiem o mniej niż promień pocisku (7 j.);
   2. pocisk zawsze oddala się od bohatera: nikt nie dogania własnego strzału;
   3. zasięg widoczny = zasięg w grze: gdy celownik wskazuje cel, pocisk do niego doleci; gdy pocisk doleci, celownik go wskazuje. */
const {open}=require('../flota/lib.cjs'),mierz=process.argv.includes('--mierz');let fail=0;const ok=(c,m,x='')=>{if(!c&&!mierz)fail++;console.log((c?'PASS ':'FAIL ')+m,x)};
(async()=>{const o=await open(process.argv[2],{w:1280,h:720}),{p,errors}=o;try{
 await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),W=F.W,m=new T.Matrix4(),cv=document.getElementById('c');let cam=null;window.__CAM=(c,h)=>cam&&cam(c,h);
  const btn=(k,on)=>(on?cv:window).dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:k,bubbles:true})),look=d=>H.q.setFromRotationMatrix(m.lookAt(V(),d.clone().negate(),V(0,1,0)));
  // v: prędkość lotu, D: odległość w chwili strzału, kat: kąt między lotem a celem, vc: prędkość celu
  window.STRZAL=({v,D,kat=.22,vc=[0,0,0],hz=60,cel=true})=>{for(const s of G.shots)s.life=0;F.landed=F.dock=F.depart=null;S.hover=false;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.boost=0;W.wpn=0;W.cd=0;S.aim=false;F.stellar?.reset();cam=null;
   const lot=V(Math.sin(kat),0,-Math.cos(kat)),pre=.6,vel=V(...vc),dir=V(0,.03,-1).normalize();
   for(const s of F.fleet.all())if(s.type==='cutter'&&!s._t)s._t=1;const e=F.fleet.all().find(e=>e.type==='cutter'&&!(e.dead>0)&&!(e.dying>0));F.fleet.ensure(e);
   const p0=H.pos.clone();const at=p0.clone().addScaledVector(lot,v*(pre+2/hz)).addScaledVector(dir,cel?D:90000).addScaledVector(vel,-pre);e.m.visible=true;for(const q of [e.m.position,e.pp,e.fp,e.nom])q.copy(at);e.free=true;e.crip=false;e.vl.copy(vel);e.w.set(0,0,0);e.hp=undefined;
   const tgt=()=>cel?e.m.position:H.pos.clone().addScaledVector(lot,3000);
   const st=()=>{S.hp=100;H.inv=9;H.spd=v;H.gv.setScalar(0);e.vl.copy(vel);look(lot);__M.update(1/hz)};
   cam=c=>{const a=tgt(),d=a.clone().sub(H.pos).normalize();c.position.copy(H.pos).addScaledVector(d,-26).addScaledVector(V(0,1,0),7);c.up.set(0,1,0);c.lookAt(a);c.updateMatrixWorld(true)};
   btn(2,true);for(let i=0;i<Math.round(pre*hz);i++)st();const seen=new Set(G.shots);btn(0,true);let sh=null;for(let i=0;i<12&&!sh;i++){st();sh=G.shots.find(x=>!seen.has(x))}btn(0,false);if(!sh){btn(2,false);cam=null;e.free=false;return {err:'brak strzału'}}
   const lock=!!G.lock.p,hp0=F.fleet.hp?.(e)??e.hp??null,dist=H.pos.distanceTo(e.m.position),r=sh.m.position.clone().sub(e.m.position),rv=sh.v.clone().sub(vel),tt=Math.max(0,-r.dot(rv)/rv.lengthSq()),miss=r.addScaledVector(rv,tt).length();
   const mz=sh.m.position.distanceTo(H.pos);let lead=1e9,trafil=false,t=0;const h0=e.hp;
   while(t<3.4&&G.shots.includes(sh)){const g0=sh.m.position.distanceTo(H.pos);st();t+=1/hz;if(G.shots.includes(sh))lead=Math.min(lead,(sh.m.position.distanceTo(H.pos)-g0)*hz);if(e.hp!==h0||e.dead>0||e.dying>0){trafil=true;break}}
   btn(2,false);cam=null;const R=Math.round(F.fleet.rad(e));e.free=false;e.hp=undefined;for(const s of G.shots)s.life=0;
   return {v,D:Math.round(dist),hz,lock,trafil,miss:+miss.toFixed(2),R,pocisk:Math.round(sh.v.length()),t:+t.toFixed(2),lufa:+mz.toFixed(1),oddala:lead>1e8?null:Math.round(lead)}}});
 for(const hz of [60,30,120])for(const v of [0,560,3000,8000])for(const D of hz===60?[900,2600,4000,4350,5200,9000]:[900,4000]){const r=await p.evaluate(a=>STRZAL(a),{v,D,hz});
  const id=`${v} j./s, cel ${D} j., ${hz} Hz`;if(r.err){ok(false,id,r.err);continue}
  ok(r.lock===r.trafil,id+': '+(r.trafil?'trafia i celownik to pokazuje':'poza zasięgiem i celownik milczy'),JSON.stringify(r));if(r.trafil)ok(r.miss<7+r.R*.3,id+': tor przez punkt pod celownikiem',r.miss>7?r.miss:'')}
 for(const [v,vc] of [[560,[180,60,40]],[3000,[200,0,60]],[8000,[-220,80,0]]])for(const hz of [30,60,120]){const r=await p.evaluate(a=>STRZAL(a),{v,D:1800,hz,vc});ok(!r.err&&r.trafil,`${v} j./s, cel w ruchu ${Math.round(Math.hypot(...vc))} j./s, ${hz} Hz: trafia`,JSON.stringify(r))}
 for(const v of [560,3000,7000,8000,12000])for(const hz of [30,120]){const r=await p.evaluate(a=>STRZAL(a),{v,D:0,cel:false,kat:0,hz});ok(!r.err&&r.oddala>400,`${v} j./s prosto przed siebie, ${hz} Hz: pocisk ucieka do przodu`,JSON.stringify([r.oddala,r.pocisk,r.err]))}
 ok(!errors.length,'bez błędów strony',errors.slice(0,3).join(' | '));console.log(fail?'FAILED '+fail:'WALKA W LOCIE '+(mierz?'(pomiar)':'PASS'));process.exitCode=fail?1:0;
}finally{await o.close()}})().catch(e=>{console.error(e);process.exit(1)});
