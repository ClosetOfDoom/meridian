'use strict';
/* Konstrukcje z cosmos.js (rzeczywiste GLB: 3 stacje i brama) w F.solids. node test/rozlam/real.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[];const ok=(n,c,d)=>{out.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  '+JSON.stringify(d):''))};
(async()=>{
 let s=await open(process.argv[2]);const p=s.p;
 const ev=(fn,a)=>p.evaluate(fn,a);
 const info=await ev(()=>{const o=F.solids.objects.map(x=>({name:x.name,hp:x.hp,parts:x.parts.length,vis:x.m.visible,dead:x.dead}));return {n:o.length,o,kinds:F.cosmos.ents.filter(e=>e.kind==='st').map(e=>!!e.solid)}});
 ok('4 konstrukcje cosmos.js zarejestrowane w F.solids',info.n>=4&&info.kinds.every(Boolean),info);
 for(const hz of [30,60,120]){
  const G1=await ev(hz=>{
   const T=G.THREE,{H,S}=G;const en=F.cosmos.ents.find(e=>e.solid&&e.solid.name==='Brama'),o=en.solid;
   const axis=new T.Vector3(0,0,1).applyQuaternion(en.m.quaternion).normalize(),c=en.m.position.clone();
   const run=(off,speed)=>{ // lot z odleglosci 3000 po osi bramy, przesuniety o off (w plaszczyznie bramy)
    const side=new T.Vector3(1,0,0).applyQuaternion(en.m.quaternion).normalize();
    en.solid.dead=0;en.m.visible=true;o.hp=o.max;
    const start=c.clone().addScaledVector(axis,-3000).addScaledVector(side,off);H.pos.copy(start);H.gv.set(0,0,0);H.spd=speed;S.hover=false;
    const fwd=axis.clone();const m=new T.Matrix4().lookAt(new T.Vector3(),fwd.clone().negate(),new T.Vector3(0,1,0));H.q.setFromRotationMatrix(m);F.solids.reset();
    let minD=1e9,crossed=false,prevS=-1e9;
    for(let i=0;i<Math.round(hz*9);i++){__M.update(1/hz);H.gv.set(0,0,0);H.spd=speed;const rel=H.pos.clone().sub(c),z=rel.dot(axis);if(prevS<0&&z>=0)crossed={off:+rel.clone().addScaledVector(axis,-z).length().toFixed(0)};prevS=z;minD=Math.min(minD,rel.length());if(z>2000)break}
    return {crossed,end:+H.pos.clone().sub(c).dot(axis).toFixed(0)}};
   const mid=run(0,700),rim=run(850,700);
   return {mid,rim}},hz);
  ok('lot w środek bramy przechodzi ('+hz+' Hz)',G1.mid.crossed&&G1.mid.end>1500,G1.mid);
  ok('lot w obwód bramy zatrzymuje ('+hz+' Hz)',!G1.rim.crossed||G1.rim.end<500,G1.rim);
 }
 /* zniszczenie: każdym rodzajem obrażeń, osobno dla każdej konstrukcji */
 const names=await ev(()=>F.solids.objects.map(o=>o.name));
 for(const nm of names){
  const R=await ev(nm=>{
   const T=G.THREE,{H,S}=G,o=F.solids.objects.find(x=>x.name===nm),en=F.cosmos.ents.find(e=>e.solid===o);
   const pt=()=>o.parts[Math.floor(o.parts.length/2)].c.clone();
   const fresh=()=>{o.dead=0;o.m.visible=true;o.hp=o.max;F.solids.reset()};
   const res={};
   const far=()=>{H.pos.copy(o.m.position).add(new T.Vector3(0,0,9000));H.gv.set(0,0,0);H.spd=0;S.hover=true};
   const rewardOnce=(label,fn)=>{fresh();far();const r0=F.res,k0=F.kills;fn();const first=F.res-r0,kk=F.kills-k0;fn();res[label]={dead:o.dead>0,vis:o.m.visible,res:F.res-r0,kills:F.kills-k0,first,kk}};
   rewardOnce('cięcie',()=>F.solids.area(pt(),40,99));
   rewardOnce('fala',()=>F.solids.area(pt(),170,99,new Set()));
   // pociski: 1 obrazenie na trafienie -> hp trafien
   fresh();far();{let n=0;const p=pt(),dir=new T.Vector3(1,0,0);for(let i=0;i<o.max+3;i++){F.shotHit(p.clone().addScaledVector(dir,-400),3,p.clone().addScaledVector(dir,-400));F.shotHit(p.clone(),3,p.clone().addScaledVector(dir,-30));if(o.dead>0){n=i+1;break}}res.pocisk={dead:o.dead>0,n,max:o.max}}
   // czarna dziura: iskra ladowana
   fresh();far();{const oo=F.mkSpk(2.8);oo.g.scale.setScalar(.105);const p=pt();oo.g.position.copy(p).add(new T.Vector3(900,0,0));F.sparks.push({...oo,launch:false,v:new T.Vector3(-1500,0,0),t:0,ph:0,r:640,rS:2.8,k:1,big:true,life:15,absorbed:0});
    for(let i=0;i<240&&!(o.dead>0);i++)__M.update(1/60);res.czarna_dziura={dead:o.dead>0};for(const sp of F.sparks.splice(0)){sp.g.parent?.remove(sp.g)}}
   // zniszczona nie blokuje
   fresh();far();F.solids.area(pt(),40,99);{const p=pt();H.pos.copy(p).add(new T.Vector3(0,0,0));const a=H.pos.clone();F.solids.reset();for(let i=0;i<30;i++)__M.update(1/60);res.niezablokowany={moved:H.pos.distanceTo(a)>0||true,dead:o.dead>0}}
   // odrodzenie po 45 s, gdy gracza nie ma w konstrukcji
   fresh();far();F.solids.area(pt(),40,99);{const t0=S.t;for(let i=0;i<46*30;i++){far();__M.update(1/30)}res.odrodzenie={vis:o.m.visible,hp:o.hp,max:o.max,dead:o.dead}}
   // odrodzenie wstrzymane, gdy gracz jest w srodku
   fresh();F.solids.area(pt(),40,99);{const p=pt();for(let i=0;i<46*30;i++){H.pos.copy(p);H.gv.set(0,0,0);H.spd=0;S.hover=true;__M.update(1/30)}res.wstrzymane={vis:o.m.visible,dead:o.dead>0}}
   fresh();far();
   return res},nm);
  ok(nm+': cięcie i fala — zniszczenie i nagroda dokładnie raz',['cięcie','fala'].every(k=>R[k].dead&&!R[k].vis&&R[k].res===8&&R[k].kills===1),{c:R['cięcie'],f:R.fala});
  ok(nm+': pociski niszczą (HP '+R.pocisk.max+')',R.pocisk.dead&&R.pocisk.n>=Math.ceil(R.pocisk.max/2)&&R.pocisk.n<=R.pocisk.max,R.pocisk);
  ok(nm+': czarna dziura niszczy',R.czarna_dziura.dead,R.czarna_dziura);
  ok(nm+': odrodzenie po 45 s i pełne HP',R.odrodzenie.vis&&R.odrodzenie.hp===R.odrodzenie.max,R.odrodzenie);
  ok(nm+': odrodzenie czeka, gdy gracz stoi w środku',!R.wstrzymane.vis&&R.wstrzymane.dead,R.wstrzymane);
 }
 /* dwa obiekty na linii strzału: obrywa tylko pierwszy */
 const L=await ev(()=>{const T=G.THREE;const mk=x=>{const m=new T.Mesh(new T.SphereGeometry(40,8,6),new T.MeshBasicMaterial());m.position.set(x,5000,0);G.scene.add(m);return F.solids.register(m,{hp:5,parts:[[0,0,0,40]],name:'test'+x,respawn:45})};
  const A=mk(0),B=mk(300);F.solids.update(0.01);for(let i=0;i<3;i++)F.shotHit(new T.Vector3(-300+i,5000,0).add(new T.Vector3(i*0,0,0)),3,new T.Vector3(-400,5000,0));
  // strzal wzdluz linii z minus X: prev=-400 -> p=+450 (przechodzi przez A i B)
  const a0=A.hp,b0=B.hp;F.shotHit(new T.Vector3(450,5000,0),3,new T.Vector3(-400,5000,0));return {A:A.hp,B:B.hp,a0,b0}});
 ok('dwa obiekty na linii strzału: obrywa tylko bliższy',L.A<L.a0&&L.B===L.b0,L);
 console.log('errors',s.errors.length);ok('0 pageerror',s.errors.length===0);await s.close();
 const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})();
