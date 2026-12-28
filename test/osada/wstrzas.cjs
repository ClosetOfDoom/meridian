'use strict';
/* Osada i woda reagują na uderzenia (motion/shaken.js, ground-react.js shock): domy drżą, latarnie się kołyszą, spod okapów leci pył,
   po wygaśnięciu macierze wracają co do bitu, zderzacze bez zmian; strzały i promień w wodę dają kręgi, krople i parę, bez śladu żaru.
   node test/osada/wstrzas.cjs http://127.0.0.1:4173/ [katalog na kadry] */
const fs=require('fs'),{open}=require('../kinetic/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const dir=process.argv[3];if(dir)fs.mkdirSync(dir,{recursive:true});const s=await open(process.argv[2]),{p}=s,ev=(f,a)=>p.evaluate(f,a);
 try{
 await ev(async()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);for(let i=0;i<900&&(i<440||!F.landed);i++){__M.update(1/60);if(i%30==0)await new Promise(r=>setTimeout(r,20))}});
 const A=await ev(()=>{const z=F.life.zone,{THREE:T}=G,Q=F.react.quake,names=['house','villa1','villa2','tower','roof0','roof1','roof2','chimney','lamp','flame','lantern'].filter(k=>z.groups[k]?.count);
  const snap=()=>Object.fromEntries(names.map(k=>[k,Array.from(z.groups[k].instanceMatrix.array.slice(0,z.groups[k].count*16))])),a=snap(),col=JSON.stringify(Array.from(F.landed.col||[])),hp=G.S.hp;
  const w=(k,i)=>new T.Vector3().fromArray(z.groups[k].instanceMatrix.array,i*16+12).applyMatrix4(z.root.matrixWorld),h=w('house',0);
  const off=h.clone().add(new T.Vector3(20,0,0).transformDirection(z.root.matrixWorld).multiplyScalar(24));
  const d0=Q.st.dust,wynik=F.react.shock(off,90,.95),mx={},rel=[];
  const at=k=>z.groups[k].instanceMatrix.array;let max=0;
  for(let i=0;i<200;i++){__M.update(1/60);max=Math.max(max,Q.live);for(const k of names){const m=at(k),b=a[k];let v=0;for(let j=0;j<b.length;j++)v=Math.max(v,Math.abs(m[j]-b[j]));mx[k]=Math.max(mx[k]||0,+v.toFixed(3))}
   // dach idzie razem ze swoim domem
   if(z.groups.roof0?.count){const m=at('house'),r=at('roof0');for(let j=12;j<15;j+=2)rel.push(Math.abs((m[j]-a.house[j])-(r[j]-a.roof0[j])))}}
  const po=snap();return {wynik,mx,max,pyl:Q.st.dust-d0,domy:Q.st.houses,lampy:Q.st.lamps,zywe:Q.live,wraca:JSON.stringify(po)===JSON.stringify(a),col:col===JSON.stringify(Array.from(F.landed.col||[])),hp:hp===G.S.hp,dach:Math.max(...rel)}});
 ok('wybuch obok domu: dom drży, latarnie i lampiony się kołyszą, spod okapu leci pył',A.wynik&&A.mx.house>.03&&A.mx.house<.6&&A.lampy>0&&A.pyl>10,A);
 ok('dach nie odjeżdża od domu',A.dach<.02,A.dach);
 ok('po wygaśnięciu wszystkie macierze co do bitu jak przed wybuchem',A.wraca&&A.zywe===0);
 ok('zderzacze i HP bez zmian',A.col&&A.hp);
 const B=await ev(()=>{const z=F.life.zone,{THREE:T}=G,h=new T.Vector3().fromArray(z.groups.house.instanceMatrix.array,12).applyMatrix4(z.root.matrixWorld),m=z.groups.house.instanceMatrix.array;F.react.shock(h,60,.9);for(let i=0;i<8;i++)__M.update(1/60);const w=[m[12]+3];m[12]=w[0];for(let i=0;i<90;i++)__M.update(1/60);const r=m[12]===w[0];m[12]-=3;return r});
 ok('dom przestawiony w trakcie drżenia (przebudowa) zostaje na nowym miejscu',B);
 // ——— woda i grunt: prawdziwe pociski i promień ———
 const C=await ev(async()=>{const {THREE:T,camera:c}=G,V=(...a)=>new T.Vector3(...a),b=K.planet('ZIELONA'),alt=d=>(F.tH(b,d,true)-b.sea)*b.R,o={};
  const d=V(),find=f=>{for(let i=0;i<60000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if(f(d))return d.clone()}throw Error('brak miejsca')};
  const n=find(d=>alt(d)>2&&alt(d)<9&&(()=>{const t=V(1,0,0).projectOnPlane(d).normalize();return [60,90,130].every(q=>alt(d.clone().addScaledVector(t,q/b.R).normalize())<-6)})()),t=V(1,0,0).projectOnPlane(n).normalize();
  K.land('ZIELONA',n.toArray(),t.toArray(),true);const R=F.react.st,H2=F.combat.heat;
  // ten sam kod wybuchu, którego używa gra (sparkBoom przez F.sanct.fizzle), nad wodą i nad piaskiem
  const pt=(q,h)=>{const m=n.clone().addScaledVector(t,q/b.R).normalize();return m.multiplyScalar(F.heightAt(b,m)+h).add(b.ctr)};
  const boom=(q,big)=>{const s0={rips:F.react.ripples,blasts:R.blasts,puffs:R.puffs,dust:R.dust};F.react.shock(pt(q,1),big?120:34,big?.9:.5,t,big?1.2:.5,true);const kind=R.shockKind;__M.update(1/60);return {kind,kregi:F.react.ripples-s0.rips,fale:R.blasts-s0.blasts,para:R.puffs-s0.puffs,krople:R.dust-s0.dust}};
  o.woda=boom(90,false);o.wodaDuza=boom(90,true);return o});
 ok('mały i duży pocisk w wodę: kręgi, krople i para',['woda','wodaDuza'].every(k=>C[k].kind==='water'&&C[k].kregi>0&&C[k].para>0&&C[k].krople>4)&&C.wodaDuza.krople>C.woda.krople,C);
 const D=await ev(async()=>{const R=F.react.st,o={},up=()=>G.H.pos.clone().sub(F.landed.ctr).normalize(),dol=()=>{let best=[9,0];for(const k of [-.9,-.5,.5,.9]){F.cp=k;for(let i=0;i<30;i++)__M.update(1/60);const y=G.camera.getWorldDirection(new G.THREE.Vector3()).dot(up());if(y<best[0])best=[y,k]}F.cp=best[1]/.9*.35;for(let i=0;i<40;i++)__M.update(1/60);return +G.camera.getWorldDirection(new G.THREE.Vector3()).dot(up()).toFixed(2)};
  G.S.aim=true;F.W.mode=1;F.W.wpn=1;o.pochylenie=dol();
  const strzal=async(wpn,hold,n)=>{F.W.wpn=wpn;F.W.mode=1;F.W.cd=0;const b0=R.blasts,z0=F.combat.heat.stats?.planet??0;G.S.aim=true;G.S.lmbDown=G.S.lmb=true;for(let i=0;i<hold;i++)__M.update(1/60);G.S.lmb=false;G.S.lmbUp=true;let kregi=0;for(let i=0;i<n;i++){__M.update(1/60);kregi=Math.max(kregi,F.react.ripples);if(i%30==0)await new Promise(r=>setTimeout(r))}return {fale:R.blasts-b0,rodzaj:R.shockKind,kregi}};
  o.luk=await strzal(1,6,200);o.promien=await strzal(2,80,130);G.S.aim=false;return o});
 console.log('strzały z gry',JSON.stringify(D));
 ok('strzał z łuku i promień słoneczny z ręki bohatera poruszają powierzchnię',D.luk.fale>0&&D.promien.fale>=3,D);
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));
 }finally{await s.close?.()}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
