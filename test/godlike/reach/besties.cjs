'use strict';
/* Szarża dawnych bestii (beastUpdate): strażnik dziury L=400 i 560, Władca Otchłani L=1900; 30/60/120 Hz.
   KBT: kontakt głowy (kości 21+) bez trafienia, ciało: kontakt z resztą ciała, TBK: trafienie dalej niż 0,1 L + 10 j. od siatki.
   Gracz stoi / przelatuje w poprzek toru 700, 3000 i 9000 j./s / schodzi z toru. Prawda = zeskinowana siatka z podkrokami (kontakt.cjs).
   node test/godlike/reach/besties.cjs <url> [--pomiar] */
const {open}=require('../../pantheon/lib.cjs'),{runner}=require('./lib.cjs'),{truth}=require('./kontakt.cjs');
const soft=process.argv.includes('--pomiar'),HOW=['stoi','unik','przelot700','przelot3000','przelot9000'];
(async()=>{const {ok,end}=runner(),g=await open(process.argv[2]),{p}=g,rows=[];try{await p.evaluate(truth);
 await p.evaluate(()=>{window.calls=[];const L=F.lunge;if(L){const f=L.info;L.info=(be,q)=>{const i=f(be,q);calls.push({info:i});return i}}});
 for(const who of [0,1,'boss'])for(const hz of [30,60,120])for(const how of HOW)for(let k=0;k<4;k++)rows.push({who,hz,how,...await p.evaluate(([who,hz,how,k])=>{
  const {H,S,THREE:T}=G,dt=1/hz;S.hover=true;H.gv.set(0,0,0);H.spd=0;S.hp=100;H.inv=0;
  if(who==='boss'&&!F.boss){window.bh0=H.pos.clone();F.summonBoss(H.pos.clone().add(new T.Vector3(0,0,-3000)),900)}
  const be=who==='boss'?F.boss:F.beasts[who];for(const q of F.beasts)if(q!==be){q.state='hidden';q.t=0;q.g.visible=false}
  // ustawienie: bestia na torze, daleko od dziury, tuż przed końcem zapowiedzi
  const dir=new T.Vector3(.6,.1,-.8).normalize(),base=who==='boss'?bh0:be.bh.ctr.clone().addScaledVector(be.bh.u,be.bh.Rs*6);
  H.pos.copy(base);be.g.visible=true;be.sc=1;be.hp=be.max;be.stun=0;be.pos.copy(base).addScaledVector(dir,-(who==='boss'?1300:520));be.fwdv.copy(dir);be.vel.set(0,0,0);be.state='tele';be.t=.4;be.tgt.copy(H.pos);
  const lat=new T.Vector3().crossVectors(dir,new T.Vector3(0,1,0)).normalize().applyAxisAngle(dir,k*1.3),spd=+how.slice(8)||0;
  let bone=-1,A=null,old=H.pos.clone(),minG=1e9,hits=0,gapHit=null,dmg=0,n0=calls.length;for(let i=0;i<hz*1.6;i++){H.inv=1e9;if(spd){H.pos.copy(base)}tick(1,hz);H.inv=0;H.gv.set(0,0,0);if(be.state==='lunge')break}
  // dolot głowy do punktu celu; przelot przecina tor w tej chwili (z rozrzutem k)
  const v=who==='boss'?1050:620,head=be.pos.distanceTo(base)-be.L*.32,T0=Math.max(.1,head/v)+k*.013;if(spd)H.pos.copy(base).addScaledVector(lat,-spd*T0);
  old.copy(H.pos);let t=0;for(let i=0;i<hz*1.6&&be.state==='lunge';i++){if(spd)H.pos.addScaledVector(lat,spd*dt);else if(how==='unik'&&t<.4)H.pos.addScaledVector(lat,(be.L*.45+60)/.4*dt);
   const hp=S.hp;H.gv.set(0,0,0);H.spd=0;tick(1,hz);t+=dt;be.g.updateMatrixWorld(true);const B=mesh(be);let gp=1e9;if(A){const n=Math.min(40,Math.max(1,Math.ceil((old.distanceTo(H.pos)+v*dt)/20)));for(let q=1;q<=n;q++)gp=Math.min(gp,gap(A,B,q/n,old.clone().lerp(H.pos,q/n)))}
   A=B;old.copy(H.pos);if(gp<minG){minG=gp;let d=1e9;be.spine.forEach((o,j)=>{const x=o.getWorldPosition(new T.Vector3()).distanceTo(H.pos);if(x<d){d=x;bone=j}})}if(S.hp<hp-.5){hits++;gapHit=gp;dmg+=hp-S.hp;S.hp=100}}
  return {hits,bone,minG:+minG.toFixed(1),gapHit:gapHit===null?null:+gapHit.toFixed(1),dmg:Math.round(dmg),info:calls[n0]?.info&&{...calls[n0].info,dir:calls[n0].info.dir?.length().toFixed(2),point:!!calls[n0].info.point}}},[who,hz,how,k])});
 const ghost=r=>!r.hits&&r.minG<=0&&r.bone>=21,body=r=>!r.hits&&r.minG<=0&&r.bone<21,phantom=r=>r.hits&&r.gapHit>r.lim;
 for(const r of rows)r.lim=({0:400,1:560,boss:1900})[r.who]*.1+10;
 for(const who of [0,1,'boss'])for(const how of HOW)for(const hz of [30,60,120]){const q=rows.filter(r=>r.who===who&&r.how===how&&r.hz===hz);console.log(('L'+({0:400,1:560,boss:1900})[who]).padEnd(7)+how.padEnd(13)+String(hz).padEnd(5)+'pr '+q.length+' traf '+q.filter(r=>r.hits).length+' KBT '+q.filter(ghost).length+' ciało '+q.filter(body).length+' TBK '+q.filter(phantom).length+' gmin(gap) '+q.map(r=>Math.round(r.minG)+(r.hits?'*'+Math.round(r.gapHit):r.minG<=0?'k'+r.bone:'')).join(' '))}
 console.log('RAZEM kontakt bez trafienia',rows.filter(ghost).length,'kontakt z ciałem (tylko przepycha)',rows.filter(body).length,'trafienie bez kontaktu',rows.filter(phantom).length,'z',rows.length);
 if(!soft){ok(!rows.some(ghost),'widoczny kontakt w szarży zawsze trafia');ok(rows.every(r=>r.hits||r.minG>-.05*(r.lim-10)*10),'ciało nie przenika głębiej niż 5% długości');ok(!rows.some(phantom),'trafienie tylko przy ciele bestii');ok(rows.filter(r=>r.how==='stoi').every(r=>r.hits===1),'stojący gracz trafiony raz');ok(rows.filter(r=>r.how==='unik').every(r=>!r.hits),'zejście z toru ratuje');
  ok(rows.every(r=>r.hits<=1),'jedno trafienie na szarżę');ok(rows.filter(r=>r.hits).every(r=>r.dmg===(r.who==='boss'?26:22)),'obrażenia: strażnik 22, Władca 26');const i=rows.find(r=>r.info)?.info;ok(i&&i.kind==='bite'&&i.blockable===true&&i.reflectable===false&&i.dir==='1.00'&&i.point&&/^bestia-/.test(i.id),'info '+JSON.stringify(i))}
 ok(!g.errors.length,'brak błędów strony '+g.errors.slice(0,2))}finally{await g.close()}end()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
