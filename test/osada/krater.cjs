'use strict';
/* Krater w osadzie: bruk, latarnie, domy i scalony wystrój NEMEI osiadają razem z gruntem (motion/habitat.js sink).
   Krater robi prawdziwe twarde lądowanie (bieg, skok w górę, opadnięcie na plac); dalsze przez motion/terra.js excavate (jak w grze).
   Miara: zmiana odstępu obiektu od gruntu ground() przed i po. node test/osada/krater.cjs http://127.0.0.1:4173/ */
const {open}=require('../chronicle/gracz.cjs');
(async()=>{const s=await open(process.argv[2]||'http://127.0.0.1:4173/',{render:false,inv:true,w:640,h:360,rng:7});let bad=0;
 const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+'  '+JSON.stringify(x))};
 for(const w of ['NEMEA','SARGA','VELIN']){
  const r=await s.p.evaluate(async w=>{const T=G.THREE,{ground,excavate}=await import('./motion/terra.js'),{H}=G,V=(...a)=>new T.Vector3(...a);
   B.travel(w,0);B.step(60);const b=F.landed,z=F.life.zone,m=new T.Matrix4(),d=V();
   const gap=(x,y,zz)=>{const p=V(x,y,zz).applyMatrix4(F.life.zone.frame);d.copy(p).sub(b.ctr);const L=d.length();return L-ground(b,d.normalize(),F.tH)};
   /* bez 'lantern': wisi na bramie i straganach, pochyla się z nimi */const names=['paver','lamp','house','villa1','villa2','roof0','roof1','roof2','beacon','tower'];
   const snap=()=>{const o={};for(const c of F.life.zone.root.children/* po wysokim skoku gra buduje strefę od nowa */){if(!c.isInstancedMesh||!names.includes(c.name)&&!c.geometry.userData.merged)continue;const L=[];
     if(c.geometry.userData.merged){const a=c.geometry.attributes.position;for(let i=0;i<a.count;i+=7)L.push([a.getX(i),a.getY(i),a.getZ(i)])}
     else for(let i=0;i<c.count;i++){c.getMatrixAt(i,m);L.push([m.elements[12],m.elements[13],m.elements[14]])}
     o[c.name]=L.map(q=>gap(...q))}return o};
   const people=z.people.length,a=snap(),g0=ground(b,d.copy(H.pos).sub(b.ctr).normalize(),F.tH);
   // twarde lądowanie na placu
   for(let i=0;i<200&&H.pos.distanceTo(V(0,0,14).applyMatrix4(F.life.zone.frame))>6;i++){B.down('KeyW');B.turn(V(0,0,14).applyMatrix4(F.life.zone.frame),.4);B.step()}B.up('KeyW');B.step(10);
   const n0=b.pits?.length||0;B.down('ShiftLeft');B.down('KeyW');B.step(20);B.down('Space');B.step(8);B.up('Space');B.step(150);B.up('KeyW');B.up('ShiftLeft');B.step(60);
   const real=(b.pits?.length||0)-n0;
   const cmp=()=>{const c=snap(),o={};let worst=0,low=0;for(const k in a){let q=0;a[k].forEach((v,i)=>{const e=Math.abs((c[k]?.[i]??NaN)-v);if(!(e<=q))q=e});o[k]=+q.toFixed(2);worst=Math.max(worst,q);if(a[k].length!==c[k]?.length)low++}return {o,worst:+worst.toFixed(2),low}};
   const at=(x,zz)=>V(x,b.R*1.013,zz).transformDirection(F.life.zone.frame);const c0=V();const dig=(x,zz,p)=>{const n=at(x,zz);excavate(b,n,p,{...G,H:{...H,pos:n.clone().multiplyScalar(b.R).add(b.ctr)}},false);B.step(12)};
   if(F.landed!==b){B.travel(w,0)}B.step(30);const one=cmp();
   dig(0,0,.9);const depth=Math.min(...[0].map(()=>gap(0,0,0)));const two=cmp();
   for(let i=0;i<10;i++)dig(-20+i*18,60+(i%3)*40,.3);const many=cmp();
   return {real,one,two,many,pits:b.pits.length,people:[people,F.life.zone.people.length]}},w);
  // odstęp obiektów pochylonych na zboczu zmienia się o ułamek jednostki; wiszący bruk miał 8–26 j.
  ok(w+': po kraterach nic nie wisi ani nie tonie (≤0,6 j.; 12 kraterów, także ponad limit 8)',r.one.worst<=.6&&r.two.worst<=.6&&r.many.worst<=.6&&r.one.low+r.two.low+r.many.low===0&&r.pits===8,r)}
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));await s.close();console.log(bad?'FAIL':'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
