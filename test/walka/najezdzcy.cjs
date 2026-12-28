'use strict';
/* Najeźdźcy Dominium (motion/trooper.js, modele tools/blender/trooper_build.py): zbir i brutal.
   node test/walka/najezdzcy.cjs http://127.0.0.1:4173/
   1. modele: trzy poziomy szczegółu, wagi skóry, komplet klipów   2. reakcja, zachwianie i upadek zgodne z kierunkiem ciosu (pomiar na głowie)
   3. pancerz reaguje inaczej niż ciało: płyty dzwonią, brutal ugina się słabiej i traci naramiennik oraz hełm   4. walka w prawdziwej grze: zapowiedź,
   obrażenia i zasięg jak w foe-mind.js, klip trafia w chwili obrażeń   5. płyty wracają do puli, ciała leżą na gruncie */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
const CLIPS='idle walk run turn wind strike feint block alert evade evadeR hitB hitF hitL hitR stagB stagF stagL stagR fallB fallF fallL fallR'.split(' ');
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  for(const K of ['mob_raider','mob_brute']){const heavy=K==='mob_brute';
   const M=await p.evaluate(K=>{const B=F.cast.beasts[K];if(!B)return null;const i=F.cast.take(K),tri=i.lod.map(m=>m.geometry.index.count/3);let bad=0;for(const m of i.lod){const w=m.geometry.attributes.skinWeight;for(let k=0;k<w.count;k++)if(Math.abs(w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k)-1)>.02)bad++}F.cast.give(i);return {tri,bad,clips:Object.keys(B.clips)}},K);
   ok(M&&M.tri.length===3&&M.tri[1]<M.tri[0]*.55&&M.tri[2]<M.tri[0]*.2&&!M.bad,K+': własny model, trzy poziomy szczegółu, wagi sumują się do 1',M&&{tri:M.tri,zleWagi:M.bad});
   ok(M&&[...CLIPS,...(heavy?[]:['riseB','riseF'])].every(c=>M.clips.includes(c)),K+': komplet klipów walki',M&&M.clips.length);
   // stanowisko pomiarowe: ciało na płaskim gruncie, reakcje takie jak z motion/deaths.js
   const R=await p.evaluate(([K,heavy])=>{const T=G.THREE,root=new T.Group(),out={hit:{},stag:{},fall:{},st:{}},i=F.cast.take(K),V=n=>i.obj.getObjectByName(n).getWorldPosition(new T.Vector3());G.scene.add(root);
    const DIR={B:[-1,0],F:[1,0],L:[0,1],R:[0,-1]},yaw=.6,run=(o,n,act,f)=>{for(let k=0;k<n;k++){F.cast.drive(i,root,0,0,0,yaw,1.55,0,1/60,0,act);root.updateMatrixWorld(true);f?.(k)}};
    // przemieszczenie głowy: [w przód, w lewo] względem ciała
    const rel=(a,b)=>{const x=a.x-b.x,z=a.z-b.z;return [x*Math.sin(yaw)+z*Math.cos(yaw),x*Math.cos(yaw)-z*Math.sin(yaw)]};
    let id=200;const neu=()=>{const o={id:id+=3,phase:0,raid:true,heavy,hp:4,cool:9,warn:0};i.owner=o;i.gnd=()=>0;run(o,30);return o};
    // trzymane bez losowych różnic bezruchu: ten sam osobnik bez ciosu jest odniesieniem
    const wzor=(n)=>{const o=neu(),a=[];run(o,n,null,()=>a.push(V('Head')));id-=3;return a};
    for(const [d,[fx,sx]] of Object.entries(DIR))for(const [co,kind,dur] of [['hit',0,.34],['stag',3,.62]]){const n=40,base=wzor(n),o=neu();o.rx={t:0,kind,fx,sx,amp:(kind?1:.72)*(heavy?.6:1),dur,hold:0,up:0,twist:.6,side:1};let best=[0,0],pl=0,st=new Set();run(o,n,null,k=>{const r=rel(V('Head'),base[k]);if(Math.hypot(...r)>Math.hypot(...best))best=r;st.add(i.st);if(heavy)pl=Math.max(pl,Math.abs(i.spr[i.eng.names.indexOf('Napiersnik')][0])+Math.abs(i.spr[i.eng.names.indexOf('Napiersnik')][4]))});
      out[co][d]={wzdluz:+(best[0]*fx+best[1]*sx).toFixed(2),razem:+Math.hypot(...best).toFixed(2),st:[...st].join(),plyta:+pl.toFixed(3)}}
    for(const [d,[fx,sx]] of Object.entries(DIR)){const o=neu(),h0=V('Head');o.hp=0;o.dth={t:0,x:fx*Math.sin(yaw)+sx*Math.cos(yaw),z:fx*Math.cos(yaw)-sx*Math.sin(yaw)};run(o,150,'down',()=>{o.dth.t+=1/60});const r=rel(V('Head'),h0);let lo=9;for(const b of ['Hips','Head','LeftFoot','RightFoot','LeftHand','RightHand'])lo=Math.min(lo,V(b).y);out.fall[d]={st:i.st,wzdluz:+(r[0]*fx+r[1]*sx).toFixed(1),glowa:+V('Head').y.toFixed(1),biodra:+V('Hips').y.toFixed(1),najnizej:+lo.toFixed(2)}}
    // powalenie finiszerem (tylko lekki): upadek i wstanie
    if(!heavy){const o=neu(),h0=V('Head').y;o.rx={t:0,kind:4,fx:-1,sx:0,amp:1.2,dur:1.25,hold:0,up:0,twist:0,side:1};let lo=99;const st=new Set();run(o,110,null,()=>{lo=Math.min(lo,V('Head').y);st.add(i.st)});out.nokaut={lo:+(lo/h0).toFixed(2),koniec:+(V('Head').y/h0).toFixed(2),st:[...st].join()}}
    i.owner=null;root.removeFromParent();F.cast.debris(true);F.cast.give(i);return out},[K,heavy]);
   ok(Object.values(R.hit).every(h=>h.wzdluz>(heavy?.12:.3)&&h.wzdluz>h.razem*.6),K+': lekki cios odgina głowę w kierunku pchnięcia z czterech stron (j.)',R.hit);
   ok(Object.entries(R.stag).every(([d,h])=>h.st.includes('stag'+d)&&h.wzdluz>.7&&h.wzdluz>h.razem*.6),K+': utrata równowagi to krok w kierunku pchnięcia',R.stag);
   ok(Object.entries(R.fall).every(([d,h])=>h.st==='fall'+d&&h.wzdluz>3&&h.glowa<4.5&&h.biodra<3.4&&h.najnizej>-.6),K+': śmierć przewraca ciało od ciosu, z każdej strony inaczej; ciało leży na ziemi',R.fall);
   if(!heavy)ok(R.nokaut.lo<.45&&R.nokaut.koniec>.9&&/fallB/.test(R.nokaut.st)&&/riseB/.test(R.nokaut.st),K+': finiszer powala, zbir wstaje',R.nokaut);
   M.R=R;(global.W??={})[K]=R}
  const zb=W.mob_raider,br=W.mob_brute,sr=r=>Object.values(r.hit).reduce((a,h)=>a+h.razem,0)/4;
  ok(sr(br)<sr(zb)*.75&&Object.values(br.hit).every(h=>h.plyta>.03),'pancerz reaguje inaczej niż ciało: brutal ugina się słabiej, a płyta drga przy każdym ciosie',{zbir:+sr(zb).toFixed(2),brutal:+sr(br).toFixed(2),plyty:Object.values(br.hit).map(h=>h.plyta)});

  // ————— prawdziwa gra: walka przy osadzie —————
  const Q=await p.evaluate(()=>{const T=G.THREE,H=G.H,V=(...a)=>new T.Vector3(...a);F.life.travel(0);step(225,30);F.life.hour(12);step(40,30);const Z=F.life.zone,put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z.frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   for(const a of Z.sky.actors)a.hostile=false;for(const o of Z.people)if(!o.person&&o.hostile)o.hp=0;
   const mk=(id,x,z)=>{for(let k=Z.people.length-1;k>=0;k--)if(Z.people[k].raid)Z.people.splice(k,1);const q={raid:true,x,z,id,home:{x,z},hostile:true,phase:id-100,yaw:Math.PI,sc:1.55,walk:0,hp:4,cool:0,warn:0};Z.people.push(q);return q},out={};
   const hurt=G.hurt;let ran=[];G.hurt=(n,at,src)=>ran.push(n);
   for(const id of [101,100]){const q=mk(id,3,126);ran=[];const R=out[id]={wind:[],klip:[],dal:[],hp:q.hp,key:''};let t0=0,was=0,g=0;
    for(let k=0;k<60*30&&R.wind.length<4;k++){put(0,100);G.S.hp=100;H.inv=0;const n=ran.length;step(1);g+=1/60;R.key=q.rig?.key;if(q.warn>0){if(!was){t0=g;was=1}}else if(was){was=0;R.wind.push(+(g-t0).toFixed(2));R.klip.push(q.rig.st+':'+(q.rig.t).toFixed(2));if(ran.length>n)R.dal.push(+Math.hypot(q.world.x-H.pos.x,q.world.y-H.pos.y,q.world.z-H.pos.z).toFixed(1))}}
    R.obr=[...new Set(ran)]}
   // utrata pancerza: 4 -> 2,2 -> 1,2 punktu życia; płyty lecą na ziemię i znikają, pula nie rośnie przy powtórkach
   const B=F.cast.beasts.mob_brute.trooper,skala=(q,n)=>q.rig.obj.getObjectByName(n).scale.x;out.plyty=[];
   for(let r=0;r<3;r++){const q=mk(100+r*3,3,126);for(let k=0;k<30;k++){put(0,60);step(1);q.warn=0;q.cool=9}const w={przed:B.shed.length};const cios=hp=>{q.hp=hp;q.rx={t:0,kind:0,fx:-1,sx:-.4,amp:.6,dur:.4,hold:0,up:0,twist:.6,side:1};for(let k=0;k<90;k++){put(0,60);step(1);q.warn=0;q.cool=9}return B.shed.length};
    w.lekko=cios(3.4);w.raz=cios(2.2);w.dwa=cios(1.2);w.lost=q.lost.join();w.kosc=q.lost.map(n=>+skala(q,n).toFixed(3));Z.root.updateMatrixWorld(true);const inv=Z.root.matrixWorld.clone().invert(),box=new T.Box3(),v=V();w.nadGruntem=B.shed.map(p=>{box.makeEmpty();const a=p.m.geometry.attributes.position;for(let k=0;k<a.count;k+=3)box.expandByPoint(v.fromBufferAttribute(a,k).applyMatrix4(p.g.matrixWorld).applyMatrix4(inv));const c=box.getCenter(V());return +(box.min.y-q.rig.gnd(c.x,c.z)).toFixed(2)});
    q.hp=0;q.dth={t:0,x:0,z:1};for(let k=0;k<60*11;k++){put(0,60);step(1)}w.po=B.shed.length;w.zrobione=Object.values(B.pool).reduce((a,x)=>a+x.made,0);w.wolne=Object.values(B.pool).reduce((a,x)=>a+x.free.length,0);out.plyty.push(w)}
   // strefa znika razem z płytami w locie
   {const q=mk(103,3,126);for(let k=0;k<20;k++){put(0,60);step(1)}q.hp=1;q.rx={t:0,kind:0,fx:1,sx:0,amp:.6,dur:.4,hold:0,up:0,twist:0,side:1};step(4);out.wLocie=B.shed.length;F.life.travel(1);step(225,30);out.poPodrozy=B.shed.length}
   G.hurt=hurt;return out});
  for(const [id,n,wind] of [[101,'mob_raider',.74],[100,'mob_brute',1]]){const r=Q[id];
   ok(r.key===n&&r.hp===4&&r.wind.length===4&&r.wind.every(w=>Math.abs(w-wind)<.04)&&r.obr.join()==='7',n+' w grze: zapowiedź '+wind+' s i 7 obrażeń bez zmian',r);
   ok(r.klip.every(k=>k.startsWith('strike')),n+' w grze: w chwili obrażeń trwa klip ciosu',r.klip)}
  ok(Q.plyty.every(w=>w.lekko===w.przed&&w.raz===w.przed+1&&w.dwa===w.przed+2&&/Naram[LR],Helm/.test(w.lost)&&w.kosc.every(k=>k<.01)),'brutal gubi naramiennik przy 60% i hełm przy 35% życia, nie wcześniej',Q.plyty);
  ok(Q.plyty.every(w=>w.nadGruntem.every(h=>Math.abs(h)<.75)),'odłamane płyty leżą na gruncie (dolna krawędź, j.)',Q.plyty.map(w=>w.nadGruntem));
  ok(Q.plyty.every(w=>w.po===0&&w.wolne===w.zrobione)&&Q.plyty[2].zrobione===Q.plyty[0].zrobione,'płyty znikają i wracają do puli, powtórki nie tworzą nowych',Q.plyty.map(w=>[w.po,w.zrobione,w.wolne]));
  ok(Q.wLocie>0&&Q.poPodrozy===0,'zmiana strefy zbiera płyty',[Q.wLocie,Q.poPodrozy]);
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
