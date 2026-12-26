'use strict';
/* SOL INVICTUS: miecz i warstwa postawy (motion/sol-invictus.js, motion/sword-stance.js).
   Sztywne osadzenie w dłoni, zaciśnięte palce, klinga przed bohaterem w chwili trafienia, brak obrażeń przed kontaktem, brak przeskoku
   klingi na końcu ciosu (zmierzone przed poprawką 50-93° w jednej klatce), siedem stanów energii, odwołanie po bezczynności, zapas ?miecz=stary.
   node test/sunblade/sol.cjs http://127.0.0.1:4173/ [30,60,120] */
const L=require('../kinetic/lib.cjs'),hz=(process.argv[3]||'30,60,120').split(',').map(Number);let bad=0,all=0;
const ok=(n,c,x)=>{all++;if(!c)bad++;if(!c||x)console.log(`${c?'PASS':'FAIL'} ${n}${x!==undefined?' :: '+x:''}`)};
const body=()=>{
 const {S,H,keys,THREE:T}=G,W=F.W,Q=()=>new T.Quaternion(),V=()=>new T.Vector3();
 const tap=()=>{S.lmbDown=S.lmb=true;S.lmb=false;S.lmbUp=true},press=()=>{S.lmbDown=S.lmb=true},rel=()=>{S.lmb=false;S.lmbUp=true},dirKey=k=>()=>{keys[k]=true;tap()};
 const c3=(f,k)=>[[0,tap],[.5,tap],[1.05,f],[1.12,()=>{if(k)keys[k]=false}]];
 const SCN={Dawn:[[[0,tap]],4.2],Crown:[c3(tap),2.4],Fall:[c3(dirKey('KeyW'),'KeyW'),2.4],East:[c3(dirKey('KeyD'),'KeyD'),2.4],West:[c3(dirKey('KeyA'),'KeyA'),2.4],Nova:[[[0,tap],[.5,tap],[1.05,press],[2.7,rel]],4],Parry:[[[0,()=>F.style.parry()]],1.4],Przerwany:[[[0,tap],[.24,()=>F.duel.cancel()]],1.4],Resonance:[[[0,()=>{F.style.st.res=100}],[.05,tap]],1.6]};
 window.solRun=(name,hz)=>{
  const [ev0,span]=SCN[name],ev=[...ev0];K.clearKeys();F.style.reset();F.duel.cancel();const pl=K.land('PIASKOWA',[0,1,.2],[0,0,1]);W.wpn=0;W.cd=0;W.guard=0;S.hp=100;K.step(200);
  const b=F.blade(),q0=b.quaternion.clone(),p0=b.position.clone(),o={rot:0,pos:0,states:{},modes:{},jump:0,jumpAt:'',hits:[],early:0,grip:0,hidden:0,leg:9,gnd:9,name},d=V(),pd=V(),iq=Q();let have=false,h0=W.hits||0,clip=null,pc=null;
  const mv=window.__moves;
  for(let i=1;i<=span*hz;i++){const t=i/hz;while(ev.length&&ev[0][0]<=t-1/hz+1e-6)ev.shift()[1]();S.hp=100;K.step(1,hz);
   o.states[F.sol.state]=1;if(F.stance.st.mode)o.modes[F.stance.st.mode]=1;clip=S.clip?.n||null;
   if(!b.visible){have=false;if(!o.hidden&&t>1)o.hidden=t;pc=clip;continue}
   o.rot=Math.max(o.rot,b.quaternion.angleTo(q0)*57.3);o.pos=Math.max(o.pos,b.position.distanceTo(p0));
   b.updateWorldMatrix(true,true);G.heroModel.getWorldQuaternion(iq).invert();d.set(0,1,0).transformDirection(b.matrixWorld).applyQuaternion(iq);
   // przejście cios -> postawa: prędkość kątowa klingi względem ciała
   if(have&&!clip&&W.blade>.9){const a=pd.angleTo(d)*57.3;if(a*hz>o.jump){o.jump=a*hz;o.jumpAt=t.toFixed(2)+(pc?' po '+pc:'')}}
   pd.copy(d);have=true;pc=clip;
   // koniec środkowego palca od osi rękojeści (cm); otwarta dłoń ma ponad 8 cm
   if(W.blade>.9){const g=b.worldToLocal(K.B.RightHandMiddle3.getWorldPosition(V()));o.grip=Math.max(o.grip,Math.hypot(g.x,g.z)/9.2*100)}
   // cała klinga: odstęp od nóg (kapsuły uda 8,5 cm i łydki 5,5 cm) i wysokość czubka nad terenem, w metrach modelu
   if(W.blade>.95){G.heroModel.updateWorldMatrix(true,true);const a=b.localToWorld(V().set(0,1.5,0)),c=b.localToWorld(V().set(0,2.9+b.userData.L,0)),B=n=>K.B[n].getWorldPosition(V());
    for(const s of ['Left','Right'])for(const [x,y,r] of [['UpLeg','Leg',.085],['Leg','Foot',.055]]){const l=new T.Line3(B(s+x),B(s+y));for(let j=0;j<=12;j++){const p=a.clone().lerp(c,j/12);o.leg=Math.min(o.leg,l.closestPointToPoint(p,true,V()).distanceTo(p)/4.6-r)}}
    o.gnd=Math.min(o.gnd,K.alt(pl,c)/4.6)}
   const h=W.hits||0;if(h>h0){const m=W.sunMove;o.hits.push([m,+(S.clip?S.clip.t:-1).toFixed(3),+d.z.toFixed(2),+W.blade.toFixed(2),mv[m][1]]);h0=h}}
  o.states=Object.keys(o.states);o.modes=Object.keys(o.modes);o.jump=Math.round(o.jump);K.clearKeys();return o};
};
(async()=>{
 const g=await L.open(process.argv[2]);
 try{
  await g.p.evaluate(async()=>{window.__moves=(await import('./motion/duel.js')).moves});await g.p.evaluate(body);const seen=new Set();
  ok('model i klipy wczytane',await g.p.evaluate(()=>!!F.sol?.mesh&&F.blade().userData.sol===true&&F.stance?.st.ready===true));
  for(const f of hz){for(const n of ['Dawn','Crown','Fall','East','West','Nova','Parry','Przerwany','Resonance']){
    const r=await g.p.evaluate(([n,f])=>solRun(n,f),[n,f]),t=`${f} Hz ${n}`;r.states.forEach(s=>seen.add(s));
    ok(t+' klinga nie obraca się niezależnie od dłoni',r.rot<.1&&r.pos<1e-4,r.rot<.1?undefined:r.rot);
    ok(t+' dłoń zaciśnięta',r.grip>0&&r.grip<6,r.grip>0&&r.grip<6?undefined:r.grip.toFixed(1)+' cm');
    ok(t+' klinga nie wchodzi w nogi ani w teren (cm)',r.leg>0&&r.gnd>0,r.leg>0&&r.gnd>0?undefined:`noga ${(r.leg*100).toFixed(1)}, teren ${(r.gnd*100).toFixed(1)}`);
    ok(t+' przejście bez przeskoku (°/s)',r.jump<1500,r.jump<1500?undefined:r.jump+' w '+r.jumpAt);
    if(['Dawn','Crown','Fall','East','West'].includes(n)){const h=r.hits;ok(t+' trafienia',h.length===(n==='Dawn'?1:3),h.map(x=>x[0]+' '+x[1]+' z='+x[2]).join(', '));
     ok(t+' klinga cała i przed bohaterem przy trafieniu',h.every(x=>x[2]>.2&&x[3]===1),undefined);
     ok(t+' brak obrażeń przed kontaktem',h.every(x=>x[4]>0&&x[1]>=x[4]-1.6/f),undefined)}
    if(n==='Dawn'){ok(t+' odwołanie zagrane, miecz znika',r.modes.includes('Guard')&&r.modes.includes('Dismiss')&&r.hidden>2.5&&r.hidden<3.6,'ukryty po '+r.hidden.toFixed(2)+' s')}}}
  const STATES=['DORMANT','SUMMONING','ACTIVE','CHARGING','FULLY CHARGED','SOLAR RESONANCE','DISMISSING'];
  ok('siedem stanów energii',STATES.every(s=>seen.has(s)),[...seen].join(', '));
  // przyzwanie klawiszem broni
  const s=await g.p.evaluate(()=>{const key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}));F.style.reset();F.duel.cancel();F.W.guard=0;K.step(200);key('Digit2');K.step(20);key('Digit1');K.step(4);const a=F.stance.st.mode,h=F.W.hits||0;K.step(60);return {a,b:F.W.blade,h:(F.W.hits||0)-h}});
  ok('przyzwanie po wyborze miecza, bez obrażeń',s.a==='Summon'&&s.b===1&&s.h===0,JSON.stringify(s));
  ok('konsola bez błędów',!g.errors.length,g.errors.join(' | ')||undefined);
 }finally{await g.close()}
 const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('miecz','stary');const o=await L.open(u.href);
 try{const r=await o.p.evaluate(()=>{const {S}=G;K.land('PIASKOWA',[0,1,.2],[0,0,1]);F.W.wpn=0;F.W.cd=0;K.step(120);const h=F.W.hits||0;S.lmbDown=S.lmb=true;S.lmb=false;S.lmbUp=true;K.step(15);const v=F.blade().visible;K.step(30);return {sol:!!F.blade().userData.sol,st:!!F.stance,v,h:(F.W.hits||0)-h}});
  ok('zapas ?miecz=stary: stary miecz tnie',!r.sol&&!r.st&&r.v&&r.h===1&&!o.errors.length,JSON.stringify(r))}finally{await o.close()}
 console.log(`${bad?'FAIL':'PASS'} SOL INVICTUS ${all-bad}/${all}`);process.exitCode=bad?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
