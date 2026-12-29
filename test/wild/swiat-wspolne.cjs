'use strict';
/* Wspólny test świata z opisem biomu i odkrywalnymi miejscami (motion/miejsca.js). Nie jest testem: uruchamiają go las-lodowa.cjs itd.
   swiat({planeta,biom,opis,rodzaje(m,N) -> {nazwa: pole(d) 0..1},ocena(ok,charakter),dodatki?(ok,p)})
   Cztery niezależne części (SWIAT_CZESC), każda z własną przeglądarką; bez zmiennej wszystkie po kolei:
   staly: determinizm, skład krajobrazów, kolizje; biegi: 24 biegi, bez wyskakiwania; obraz: LOD, koszt, krater, ścinanie (las-wspolne.cjs).
   MIEJSCA: co najmniej trzy, daleko od siebie, na równym i suchym gruncie, bez roślin w bryle; ściana zatrzymuje, wnętrze jest przechodnie,
   na wierzchu można stanąć, cave() rośnie w głąb groty, komunikat pojawia się raz, znacznik gaśnie przy bliskim podejściu. */
const L=require('./las-wspolne.cjs');
exports.swiat=async o=>{let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++},czesc=process.env.SWIAT_CZESC||'',LAS=['staly','biegi','obraz'],robi=k=>!czesc||czesc===k||czesc==='las'&&LAS.includes(k);
 if(czesc&&czesc!=='las'&&czesc!=='miejsca'&&!LAS.includes(czesc))throw Error('SWIAT_CZESC: staly | biegi | obraz | las | miejsca');
 const {p,errors,browser}=await L.start(process.argv[2]);
 try{
  await L.pomoc(p,{planeta:o.planeta,biom:o.biom,opis:o.opis});
  const M=await p.evaluate(async({biom,rodzaje})=>{const m=await import(new URL('motion/'+biom,document.baseURI).href),R=(0,eval)('('+rodzaje+')')(m,N,VD),best={},s=G.sunDir,tide=N.sea===undefined?-1e9:N.R*(1+N.sea);
   for(let i=0;i<14000;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),n=V(q*Math.cos(a),y,q*Math.sin(a)),h=F.heightAt(N,n);if(Math.abs(y)>.92||h-tide<18||F.miejsca.blocked(N,n,620)||N.dolina&&n.dot(N.dolina.n)>N.dolina.near-.05||(N.sites||[]).some(s=>s.axis&&s.axis.distanceTo(n)*N.R<900))continue;
    let st=0;const P=[[0,0],[70,0],[-70,0],[0,70],[0,-70]].map(([x,z])=>dokad(n,x,z));for(const d of P)st=Math.max(st,Math.abs(F.heightAt(N,d)-h));for(const k in R){const v=P.reduce((a,d)=>a+R[k](d)/5,0)-st*.012;if(!best[k]||v>best[k][0])best[k]=[v,n]}}
   const u={};for(const k in best)u[k]=best[k][1].toArray();return u},{biom:o.biom,rodzaje:o.rodzaje.toString()});
  const nazwy=Object.keys(M);
  const las=nazwy.slice(0,2).map(k=>M[k]);
  if(robi('staly')){
   for(const k of nazwy){const r=await L.determinizm(p,M[k]);console.log(k,JSON.stringify(r));ok(r.away&&r.n>(o.minRoslin??150)&&r.plan===0&&r.powrot===0&&r.pieszo===0,k+': '+r.n+' roślin; różnic wobec planu '+r.plan+', po powrocie '+r.powrot+', z innej strony '+r.pieszo)}
   const ch=await p.evaluate(M=>{const o={};for(const k in M){const q=o[k]={};for(const e of scratch(V(...M[k]),300)){if(e[5]>(BIO.K[e[0]]<BIO.runo?300:110))continue;const n=e[0].replace(/\d+$/,'');q[n]=(q[n]||0)+1}}return o},M);console.log('charakter',JSON.stringify(ch));o.ocena(ok,ch);await o.dodatki?.(ok,p);
   const kol=await L.kolizje(p,las);console.log('kolizje',JSON.stringify(kol));
   ok(kol.pnie>(o.minPni??40)&&kol.bez===0,kol.pnie+' pni, kłód i głazów: bez koła w b.col '+kol.bez);ok(kol.wystaje===0,'koła obejmują widoczne drewno (wystaje '+kol.wystaje+')');ok(kol.widmo===0&&kol.zlyR===0,'kół bez przedmiotu '+kol.widmo+' z '+kol.kola+', ścian '+kol.zlyR);
   }
  if(robi('biegi')){
   const bieg=await L.biegi(p,las);console.log('biegi',JSON.stringify(bieg));ok(bieg.stoi.length<=1&&bieg.droga>200,bieg.biegi+' biegów, średnio '+bieg.droga+' j.: utknął '+bieg.stoi.length+' razy (granica 1)');ok(bieg.kloda<=6&&bieg.skok===bieg.kloda,'zatrzymań przed kłodą '+bieg.kloda+', skok przeniósł '+bieg.skok);
   for(const [k,q] of Object.entries(await L.wyskakiwanie(p,las[0]))){console.log(k,JSON.stringify(q));ok(q.n>(o.minKadr??300)&&q.brak===0,k+': '+q.n+' roślin w kadrze, brakujących w swoim poziomie '+q.brak)}
   }
  if(robi('obraz')){
   const lod=await L.lod(p,las[0]);console.log('lod',JSON.stringify(lod));ok(lod.med>0&&lod.skok<2,'najazd 400 → 30 j.: największa zmiana obrazu ×'+lod.skok+' (próg ×2)');
   const koszt=await L.koszt(p,nazwy.map(k=>[k,M[k]]));console.log('koszt',JSON.stringify(koszt));for(const [n,q] of Object.entries(koszt))ok(q.siatek<=58&&q.trojkatow<2.6e6&&q.cien<6e5,n+': '+q.siatek+' wywołań lasu (≤ 58), '+(q.trojkatow/1e6).toFixed(2)+' mln trójkątów (< 2,6), cień '+(q.cien/1e6).toFixed(2)+' mln (< 0,6)');
   const kr=await L.krater(p,[[las[0],.18],[las[0],1]]);console.log('krater',JSON.stringify(kr));ok(kr.o.every(q=>q.roznic===0)&&kr.zasypane===0,'krater: różnic wobec planu '+kr.o.map(q=>q.roznic).join(' i ')+', po zasypaniu '+kr.zasypane);
   const sc=await L.scinanie(p,las[0]);console.log('ścinanie',JSON.stringify(sc));L.ocenScinanie(ok,sc)}
  if(robi('miejsca')){
   const m=await p.evaluate(()=>{const {H,S}=G,o=[],msgs=[],old=G.msg;G.msg=(a,b)=>{msgs.push(a);return old?.(a,b)};const Q=F.miejsca,l=V();
    for(const m of Q.of(N)){const w=(x,z)=>m.n.clone().multiplyScalar(N.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize(),q={geo:m.geo,name:m.name},g=m.dane.siatka,J=m.dane.jaskinia||[],inn=Q.of(N).filter(x=>x!==m).map(x=>x.n.distanceTo(m.n)*N.R);if(N.dolina)inn.push(N.dolina.n.distanceTo(m.n)*N.R);q.dal=Math.round(Math.min(...inn));
     q.sucho=+(F.heightAt(N,m.n)-(N.sea===undefined?0:N.R*(1+N.sea))).toFixed(1);q.grunt=+((F.tH(N,m.n,true)-(N.sea??0))*N.R).toFixed(2); // grunt: dno w środku względem lustra wody, bez samej bryły
     // przyjście z daleka: znacznik widoczny, komunikat raz
     land(N,w(0,m.r+900));m.told=false;fr(12);q.znacznik=!m.mark.o.consumed;msgs.length=0;const przod=w(0,m.r+4);land(N,przod);fr(20);land(N,w(0,m.r+90));fr(10);land(N,przod);fr(10);q.komunikat=msgs.filter(x=>x===m.name).length;q.zgaszony=m.mark.o.consumed;
     // rośliny w bryle: żaden pień ani głaz nie stoi w komórce zajętej przez bryłę
     const zaj=(x,z)=>{const i=Math.round((x-g.x0)/g.krok),j=Math.round((z-g.z0)/g.krok);return i<0||j<0||i>=g.nx||j>=g.nz?0:g.top[i*g.nz+j]>2};q.wBryle=scratch(m.n,m.r+30).filter(e=>BIO.K[e[0]]<BIO.runo&&(Q.local(m,V(e[1],e[2],e[3]).normalize(),l),zaj(l.x,l.z))).length;
     // promienie z zewnątrz do środka: bohater biegnie prosto, nie wolno mu wejść w pełną bryłę (top bez stropu) głębiej niż 4 j.
     q.biegi=0;q.wScianie=0;q.maxCave=0;for(let k=0;k<12;k++){const a=k/12*6.283,x0=Math.sin(a)*(m.r-2),z0=Math.cos(a)*(m.r-2),cel=N.ctr.clone().addScaledVector(m.n,Q.base(m));land(N,w(x0,z0),cel.clone().sub(N.ctr.clone().addScaledVector(w(x0,z0),N.R)));fr(6);for(const e of F.life.zone?.people||[])if(e.hostile)e.hp=0;q.biegi++;let zle=0;
      for(let i=0;i<200;i++){F.hd.copy(cel).sub(H.pos).projectOnPlane(H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=true;fr(1,1/60);Q.local(m,H.pos.clone().sub(N.ctr).normalize(),l);q.maxCave=Math.max(q.maxCave,Q.cave(H.pos));
       const i0=Math.round((l.x-g.x0)/g.krok),j0=Math.round((l.z-g.z0)/g.krok);let gl=0;if(i0>0&&j0>0&&i0<g.nx-1&&j0<g.nz-1){gl=1;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const c=(i0+u)*g.nz+j0+v;if(!(g.top[c]>7&&!g.strop[c]))gl=0}}const st=H.pos.distanceTo(N.ctr)-Q.base(m);if(gl&&st<g.top[i0*g.nz+j0]-6)zle++}
      G.keys.KeyW=false;if(zle>6){q.wScianie++;(q.ex||=[]).push([k,Math.round(l.x),Math.round(l.z),zle])}}
     // dojście ze środka najdalszej kuli wnętrza do wyjścia: korytarz przechodni
     if(J.length){const b=J[0],e=J[J.length-1];land(N,w(b[0],b[2]));fr(6);q.caveSrodek=+Q.cave(H.pos).toFixed(2);q.strefa=+(F.life.zone.cave(H.pos)).toFixed(2);q.podStropem=+(H.pos.distanceTo(N.ctr)-Q.base(m)).toFixed(1);for(let c=1;c<J.length;c++){for(let i=0;i<240;i++){const t=N.ctr.clone().addScaledVector(w(J[c][0],J[c][2]),N.R);Q.local(m,H.pos.clone().sub(N.ctr).normalize(),l);if(Math.hypot(l.x-J[c][0],l.z-J[c][2])<4)break;F.hd.copy(t).sub(H.pos).projectOnPlane(H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=true;fr(1,1/60)}}G.keys.KeyW=false;Q.local(m,H.pos.clone().sub(N.ctr).normalize(),l);q.wyjscie=+Math.hypot(l.x-e[0],l.z-e[2]).toFixed(1);land(N,w(0,m.r+60));fr(4);q.caveZewn=+Q.cave(H.pos).toFixed(2)}
     // wierzch: opuszczony z góry staje na najwyższej płaskiej części, a nie w środku
     let bi=-1,bv=0;for(let i=2;i<g.nx-2;i++)for(let j=2;j<g.nz-2;j++){const c=i*g.nz+j,t=g.top[c];if(t<8)continue;let r=0;for(const [u,v] of [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1],[1,-1],[-1,1]])r=Math.max(r,Math.abs(g.top[(i+u)*g.nz+j+v]-t));const v=t-r*6;if(v>bv){bv=v;bi=c}}
     if(bi>=0){const x=g.x0+Math.floor(bi/g.nz)*g.krok,z=g.z0+bi%g.nz*g.krok,d=w(x,z);land(N,d);H.pos.copy(N.ctr).addScaledVector(d,Q.base(m)+g.top[bi]+6);F.gy=undefined;F.ja=5;fr(40);q.wierzch=[g.top[bi],+(H.pos.distanceTo(N.ctr)-Q.base(m)).toFixed(1)]}
     o.push(q)}
    G.msg=old;return o});
   for(const q of m)console.log('miejsce',JSON.stringify(q));
   ok(m.length>=3&&m.every(q=>q.dal>=2000),m.length+' miejsc, najbliższe sobie '+Math.min(...m.map(q=>q.dal))+' j. (≥ 2000)');
   for(const q of m){ok(q.znacznik&&q.zgaszony&&q.komunikat===1,q.name+': znacznik z daleka, przy miejscu gaśnie, komunikat raz ('+q.komunikat+')');const mokre=o.mokre?.includes(q.geo);ok((mokre?q.grunt<0&&q.grunt>-2.2:q.sucho>1.5)&&q.wBryle===0,q.name+': '+(mokre?'dno '+q.grunt+' j. względem wody (z założenia stoi w wodzie do brodzenia)':q.sucho+' j. nad wodą')+', pni i głazów w bryle '+q.wBryle);ok(q.wScianie===0,q.name+': z '+q.biegi+' biegów prosto w bryłę przez ścianę przeszło '+q.wScianie);
    if(q.caveSrodek!==undefined)ok(q.caveSrodek>.8&&q.strefa===q.caveSrodek&&q.caveZewn===0&&q.wyjscie<6&&q.podStropem<9,q.name+': cave() w środku '+q.caveSrodek+', na zewnątrz '+q.caveZewn+'; z komory do wyjścia zabrakło '+q.wyjscie+' j. (< 6)');
    if(q.wierzch)ok(Math.abs(q.wierzch[1]-q.wierzch[0])<4,q.name+': na wierzchu '+q.wierzch[0]+' j. bohater stoi na '+q.wierzch[1])}}
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '))
 }finally{await browser.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)};
