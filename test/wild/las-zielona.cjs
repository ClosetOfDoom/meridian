'use strict';
/* LAS ZIELONEJ (motion/biome-zielona.js na silniku motion/forest.js). node test/wild/las-zielona.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. DETERMINIZM: starodrzew, gęstwina, polana i dolina wodospadu; zbiór w grze = zbiór policzony od zera z planu, po odlocie, powrocie i dojściu z innej strony.
   2. RÓŻNE MIEJSCA: starodrzew, gęstwina i polana mają wyraźnie inny skład (nie jeden las w trzech odcieniach).
   3. ZAKAZANE MIEJSCA: w korycie strumienia, pod kurtyną wodospadu i w kręgu ruin nie stoi żadne drzewo, kłoda ani głaz.
   4. KOLIZJE i 24 BIEGI, 5. BEZ WYSKAKIWANIA, 6. LOD, 7. KOSZT, 8. KRATER, 9. ŚCINANIE (F.forest): las-wspolne.cjs.
   10. ?las=0: dawny las zostaje do porównania, bez silnika kafli. */
const L=require('./las-wspolne.cjs');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const {p,errors,browser:b1}=await L.start(process.argv[2]);let browser=b1;
 try{
  await L.pomoc(p,{planeta:'ZIELONA',biom:'biome-zielona.js',opis:'ZIELONA'});
  // miejsca o danym charakterze, z dala od punktów orientacyjnych; dwa wodospady i dwa kręgi ruin
  const M=await p.evaluate(async()=>{const m=await import(new URL('motion/biome-zielona.js',document.baseURI).href),lm=noweLm(),best={},tide=N.R*(1+N.sea);
   for(let i=0;i<14000;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),n=V(q*Math.cos(a),y,q*Math.sin(a)),h=F.heightAt(N,n)-tide;if(h<26||h>200||Math.abs(y)>.92)continue;let g=0,w=0,st=0;for(const [x,z] of [[0,0],[70,0],[-70,0],[0,70],[0,-70]]){const d=dokad(n,x,z);g+=VD.clearing(N,d)/5;w+=m.wiek(N,d)/5;st=Math.max(st,Math.abs(F.heightAt(N,d)-tide-h))}
    for(const [k,v] of [['starodrzew',w-g],['gestwina',1-w-g],['polana',g]]){const o=v-st*.012;if((!best[k]||o>best[k][0])&&!lm.near(n,420).length)best[k]=[o,n]}}
   const o={};for(const k in best)o[k]=best[k][1].toArray();window.LMK={fall:[],ruin:[],giant:[]};
   for(let i=0;i<4000&&(LMK.fall.length<2||LMK.ruin.length<2);i++){const y=1-2*(i+.5)/4000,a=i*2.39996,r=Math.sqrt(1-y*y),n=V(r*Math.cos(a),y,r*Math.sin(a));for(const c of lm.near(n,600))if(LMK[c.kind].length<2&&!LMK[c.kind].some(x=>x.key===c.key))LMK[c.kind].push(c)}
   o.wodospad=LMK.fall[0].n.toArray();return o});
  for(const k of ['starodrzew','gestwina','polana','wodospad']){const r=await L.determinizm(p,M[k]);console.log(k,JSON.stringify(r));
   ok(r.away&&r.n>400&&r.plan===0&&r.powrot===0&&r.pieszo===0,k+': '+r.n+' roślin; różnic wobec planu policzonego od zera '+r.plan+', po powrocie '+r.powrot+', z innej strony '+r.pieszo)}
  // 2. charakter: zagęszczenie na hektar (10 000 j.²) w trzech rodzajach miejsc, na kołach r = 560 j. (runo r = 110 j.); rodzaj miejsca z pól wieku i polan
  const ch=await p.evaluate(async M=>{const m=await import(new URL('motion/biome-zielona.js',document.baseURI).href),o={},tide=N.R*(1+N.sea),rodz=d=>{const g=VD.clearing(N,d),w=m.wiek(N,d);return F.heightAt(N,d)-tide<20?null:g>.7?'polana':g>.2?null:w>.85?'starodrzew':w<.15?'gestwina':null};
   for(const k of ['starodrzew','gestwina','polana'])o[k]={pole:0,poleR:0,olb:0,sre:0,krz:0,pap:0,tra:0,kwi:0};
   for(const k of ['starodrzew','gestwina','polana']){const c=V(...M[k]);for(let i=0;i<6000;i++){const r=560*Math.sqrt((i+.5)/6000),q=rodz(dokad(c,r*Math.cos(i*2.399963),r*Math.sin(i*2.399963)));if(q){o[q].pole+=Math.PI*560*560/6000/1e4;if(r<110)o[q].poleR+=Math.PI*560*560/6000/1e4}}
    for(const e of scratch(c,560)){const i=BIO.K[e[0]],q=rodz(V(e[1],e[2],e[3]).normalize());if(!q)continue;const w=i<3?'olb':i<BIO.mlode?'sre':i<BIO.klody?'krz':/^paproc/.test(e[0])?'pap':/^trawa/.test(e[0])?'tra':/^kwiat/.test(e[0])?'kwi':'';if(w)o[q][w]++}}
   for(const q of Object.values(o)){for(const w of ['olb','sre','krz'])q[w]=+(q[w]/q.pole).toFixed(1);for(const w of ['pap','tra','kwi'])q[w]=+(q[w]/q.poleR).toFixed(0);q.pole=Math.round(q.pole);q.poleR=+q.poleR.toFixed(1)}return o},M);
  console.log('charakter',JSON.stringify(ch));const {starodrzew:S,gestwina:Ge,polana:Po}=ch;
  ok(S.olb>=2*Ge.olb&&Ge.sre>=2*S.sre&&Po.olb+Po.sre<=(S.olb+S.sre)/2&&Po.tra>=2*S.tra,'na hektar w starodrzewie / gęstwinie / na polanie: olbrzymów '+[S.olb,Ge.olb,Po.olb].join(' / ')+', drzew średnich '+[S.sre,Ge.sre,Po.sre].join(' / ')+', traw '+[S.tra,Ge.tra,Po.tra].join(' / '));
  // 3. zakazane miejsca: obrys wody i kręgu liczony tu niezależnie od opisu biomu
  const zak=await p.evaluate(()=>{const o={n:0,bad:[]},koryto=z=>{const f=(z+107)/240,e=Math.max(0,(f-.925)/.075);return [-49+9*Math.sin(f*11),(6+3*Math.sin(f*9)**2+7*Math.exp(-f*22)+10*Math.exp(-((Math.min(f,.965)-1)**2)*180))*Math.sqrt(Math.max(1e-5,1-e*e))]};
   for(const c of [...LMK.fall,...LMK.ruin]){const inv=c.frame.clone().invert();for(const e of scratch(c.n,260)){const i=BIO.K[e[0]];if(i>=BIO.runo)continue;o.n++;
     const d=V(e[1],e[2],e[3]).add(N.ctr).applyMatrix4(inv),T0=i<3?5.5*e[4]:i<BIO.klody?1.2*e[4]:i<BIO.glazy?1.5:2*e[4],x=d.x,z=d.z;let why='';
     if(c.kind==='fall'){if(z>-107&&z<133){const [m,w]=koryto(z);if(Math.abs(x-m)<w+T0*.6)why='koryto'}if(Math.abs(x+49)<7&&z>-129&&z<-100)why='kurtyna wody'}
     else if(Math.hypot(x,z)<24+T0*.5)why='krąg ruin';
     if(why)o.bad.push([why,e[0],Math.round(x),Math.round(z),+e[4].toFixed(2)])}}
   o.ile=o.bad.length;o.bad=o.bad.slice(0,8);o.miejsc=LMK.fall.length+LMK.ruin.length;return o});
  console.log('zakazane',JSON.stringify(zak));ok(zak.miejsc===4&&zak.n>400&&zak.ile===0,zak.n+' drzew, kłód i głazów wokół 2 wodospadów i 2 kręgów ruin: w wodzie i w kręgu '+zak.ile);
  // 4. kolizje i biegi
  const kol=await L.kolizje(p,[M.starodrzew,M.gestwina,M.polana]);console.log('kolizje',JSON.stringify(kol));
  ok(kol.pnie>120&&kol.bez===0,kol.pnie+' pni, kłód i głazów: bez koła w b.col '+kol.bez);ok(kol.wystaje===0,'koła obejmują widoczne drewno na wysokości bohatera (wystaje '+kol.wystaje+')');ok(kol.widmo===0&&kol.zlyR===0,'kół bez przedmiotu '+kol.widmo+' z '+kol.kola+', ścian poza pradawnymi dębami '+kol.zlyR);
  const bieg=await L.biegi(p,[M.starodrzew,M.gestwina]);console.log('biegi',JSON.stringify(bieg));
  ok(bieg.stoi.length<=1&&bieg.droga>200,bieg.biegi+' biegów prosto przez las po 7,5 s, średnio '+bieg.droga+' j.: bohater utknął między pniami '+bieg.stoi.length+' razy (granica 1)');
  ok(bieg.kloda<=6&&bieg.skok===bieg.kloda,'zatrzymań przed leżącą kłodą '+bieg.kloda+' (granica 6), krótki skok przeniósł bohatera dalej '+bieg.skok+' razy');
  // 5–9
  for(const [k,o] of Object.entries(await L.wyskakiwanie(p,M.starodrzew))){console.log(k,JSON.stringify(o));ok(o.n>500&&o.brak===0,k+': '+o.n+' sprawdzonych roślin w kadrze, brakujących w swoim poziomie '+o.brak)}
  const lod=await L.lod(p,M.starodrzew);console.log('lod',JSON.stringify(lod));ok(lod.med>0&&lod.skok<2,'najazd 400 → 30 j. przez progi LOD: największa zmiana obrazu względem sąsiednich klatek ×'+lod.skok+' (przy '+lod.gdzie+' j., próg ×2)');
  const koszt=await L.koszt(p,['starodrzew','gestwina','polana','wodospad'].map(k=>[k,M[k]]));console.log('koszt',JSON.stringify(koszt));
  for(const [n,o] of Object.entries(koszt))ok(o.siatek<=58&&o.trojkatow<2.6e6&&o.cien<6e5,n+': '+o.siatek+' wywołań lasu (≤ 58), '+(o.trojkatow/1e6).toFixed(2)+' mln trójkątów (< 2,6), cień '+(o.cien/1e6).toFixed(2)+' mln (< 0,6)');
  const kr=await L.krater(p,[[M.starodrzew,.18],[M.gestwina,1]]);console.log('krater',JSON.stringify(kr));
  ok(kr.o.every(q=>q.roznic===0&&q.zmienione>0)&&kr.zasypane===0,'krater w lesie: różnic wobec planu od zera '+kr.o.map(q=>q.roznic).join(' i ')+', po zasypaniu '+kr.zasypane);
  ok(kr.o.every(q=>q.poza>200&&q.ruszone===0&&q.klatek>1),'kafli poza zasięgiem krateru '+kr.o.map(q=>q.poza).join(' i ')+', z nich zbudowanych niepotrzebnie '+kr.o.map(q=>q.ruszone).join(' i ')+'; nowe powstają w '+kr.o.map(q=>q.klatek).join(' i ')+' klatkach');
  const sc=await L.scinanie(p,M.starodrzew);console.log('ścinanie',JSON.stringify(sc));L.ocenScinanie(ok,sc);
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
  await browser.close();browser=null;
  // 10. dawny las
  const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('las','0');const s0=await L.start(u.href);browser=s0.browser;await L.pomoc(s0.p,{planeta:'ZIELONA',biom:'biome-zielona.js',opis:'ZIELONA'});
  const stary=await s0.p.evaluate(d=>{land(N,V(...d));fr(30);const z=F.life.zone,t=z.root.getObjectByName('treeMeshy');return {las:!!z.las,forest:F.forest,drzew:t?t.count+t.children.reduce((a,k)=>a+(k.count||0),0):0,kol:N.col.length/5}},M.gestwina);
  console.log('?las=0',JSON.stringify(stary));ok(!stary.las&&stary.forest===null&&stary.kol>20&&!s0.errors.length,'?las=0: dawny las bez silnika kafli ('+stary.kol+' kół), F.forest = null, bez błędów');
 }finally{await browser?.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
