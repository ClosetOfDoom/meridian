'use strict';
/* Wędrówka stada na PIASKOWEJ (motion/karawana.js): rząd idzie stałą trasą między STUDNIĄ NIEBA a równiną.
   node test/walka/karawana.cjs http://127.0.0.1:4173/
   1. trasa: ta sama z tego samego ziarna, zaczyna się przy stawie, nie wchodzi w masywy   2. ciała są tylko w zasięgu widzenia i wracają do puli
   3. marsz: kolejność, odstępy, przewodnik na czele, młode w środku, ruch naprzód   4. pełny obieg: picie przy brzegu, postój w drodze, wypas, powrót
   5. spłoszenie rozprasza, potem rząd odbudowuje się w tej samej kolejności   6. przebudowa strefy nie przesuwa zwierząt   7. zapis gry bez śladu */
const {open}=require('../flota/lib.cjs'),{przybycie}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  const A=await p.evaluate(async()=>{const {wytycz}=await import('/motion/karawana.js');przybadz('PIASKOWA');const H=G.H,bd=F.planets.find(q=>q.n==='PIASKOWA'),m=F.miejsca.of(bd).find(m=>m.dane?.tafla),K=()=>F.life.zone.rzad,R=K().trasa();
   window.K=K;window.ile=()=>F.life.zone.people.filter(o=>o.rzad).length;window.bd=bd;
   window.przy=(i,bok)=>{const d=R.dirs[i],e=R.dirs[i+1].clone().sub(d).normalize(),n=d.clone().addScaledVector(e.cross(d).normalize(),bok/bd.R).normalize();window.stan=()=>{H.pos.copy(bd.ctr).addScaledVector(n,F.heightAt(bd,n)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};F.landed=null;stan();F.landed=bd;F.lb=1;F.lp=H.pos.clone();F.lq=H.q.clone();F.jcOn=false;F.swim=0;H.inv=1e9;stoj(4)};
   window.stoj=sek=>{for(let i=0;i<sek*30;i++){stan();G.S.hp=100;for(const o of F.life.zone.people)if(o.hostile)o.hp=0;step(1,30)}};
   window.rzad=()=>{const D=R.dirs,z=F.life.zone,I=z.frame.clone().invert(),v=D[0].clone(),P=D.map(d=>{v.copy(d).transformDirection(I);return [v.x/v.y*bd.R,v.z/v.y*bd.R]});return K().pack.m.map(o=>{let b=1e9,s=0;P.forEach((q,i)=>{const e=Math.hypot(q[0]-o.x,q[1]-o.z);if(e<b){b=e;s=i*4}});return {s,bok:b,wiek:o.wiek}})};
   const drugi=()=>{const w=wytycz(m,bd.R,bd.seed,d=>F.heightAt(bd,d),d=>{const c=F.miejsca.blocked(bd,d,12);return !!c&&c!==m});let k;while(!(k=w.next()).done);return k.value};const a=drugi(),b=drugi();
   const daleko=ile();return {L:R.L,zle:R.zle,takaSama:a.dirs.every((d,i)=>d.distanceTo(b.dirs[i])===0),oazaOd:R.dirs[0].distanceTo(m.n)*bd.R,kres:R.dirs.at(-1).distanceTo(m.n)*bd.R,masyw:R.dirs.filter(d=>{const c=F.miejsca.blocked(bd,d,0);return c&&c!==m}).length,ms:K().stats.maxMs,daleko}});
  ok(A.takaSama&&A.L>400&&A.zle===0&&A.masyw===0&&A.oazaOd<30&&A.kres>300,'trasa z ziarna: stała, od stawu na równinę, poza masywami',A);
  ok(A.daleko===0,'z dala od trasy nie ma żadnego ciała karawany');
  const zapis=()=>p.evaluate(()=>{F.save?.();return Object.keys(localStorage).sort().map(k=>k+'='+localStorage[k]).join('\n')});
  const B=await p.evaluate(()=>{przy(70,62);K().ustaw(G.S.t,'tam',.62);stoj(6);const a=rzad(),s0=K().s;stoj(5);const b=rzad();return {a,b,ds:K().s-s0,ile:ile(),stany:K().pack.m.map(o=>o.rig?.st),hp:K().pack.m.every(o=>o.hp===3)}});
  const kol=r=>r.slice(1).map((q,i)=>r[i].s-q.s);
  ok(B.ile===11&&kol(B.b).every(d=>d>=4&&d<=16),'marsz: jedenaście zwierząt jedno za drugim, odstępy 4–16 j.',kol(B.b));
  ok(B.b.every(q=>q.bok<14)&&B.b.every((q,i)=>q.s-B.a[i].s>12&&q.s-B.a[i].s<32),'marsz: cały rząd idzie naprzód wzdłuż trasy',B.b.map((q,i)=>[q.s-B.a[i].s,+q.bok.toFixed(1)]));
  ok(B.b[0].wiek==='lead'&&B.b.every((q,i)=>q.wiek!=='young'||i>2&&i<9)&&B.b.filter(q=>q.wiek==='young').length===3,'przewodnik na czele, trzy młode w środku',B.b.map(q=>q.wiek));
  ok(B.hp&&B.stany.every(x=>/walk|trot|alert/.test(x)),'chód i kłus, bez cwału; HP jak u stada',B.stany);
  const C=await p.evaluate(()=>{const m=K().pack.m,w=m.map(o=>o.world.clone()),z0=F.life.zone.frame.clone();przy(82,-190);const r=!z0.equals(F.life.zone.frame),e=m.map((o,i)=>o.world.distanceTo(w[i]));return {przebudowa:r,max:Math.max(...e),ile:ile()}});
  ok(C.przebudowa&&C.max<60&&C.ile===11,'przebudowa strefy: te same zwierzęta w tym samym miejscu świata (przeszły najwyżej drogę marszu)',C);
  const D=await p.evaluate(()=>{przy(70,62);K().ustaw(G.S.t,'tam',.62);stoj(3);const c=K().pack.m[5],o0=K().stats.odbudowy;const roz=()=>Math.max(...K().pack.m.map(o=>{const q=K().cel(o);return Math.hypot(q.x-o.x,q.z-o.z)}));const przed=roz();F.life.zone.scare(c.world,40,true);let max=0,t=0;for(;t<8;t+=.5){stoj(.5);max=Math.max(max,roz())}const stany=K().pack.m.map(o=>o.rig?.st);for(;t<70&&K().stats.odbudowy===o0;t+=.5)stoj(.5);stoj(3);return {przed,max,t,odbudowa:K().stats.odbudowy-o0,po:roz(),r:rzad(),stany}});
  ok(D.przed<6&&D.max>30,'spłoszenie rozprasza rząd',{przed:D.przed,max:D.max});
  ok(D.odbudowa===1&&D.t<60&&D.po<9&&kol(D.r).every(d=>d>=4&&d<=16),'rząd odbudowuje się w tej samej kolejności w mniej niż 60 s',{s:D.t,po:D.po,odstepy:kol(D.r)});
  const E=await p.evaluate(()=>{const out={};const m=()=>K().pack.m;
   przy(12,50);K().ustaw(G.S.t,'picie',.2);stoj(12);const tf=F.miejsca.of(bd).find(m=>m.dane?.tafla),mid=tf.n.clone(),t=tf.dane.tafla;mid.multiplyScalar(bd.R).addScaledVector(tf.X,t[0]).addScaledVector(tf.Z,t[2]).normalize();
   out.brzeg=m().map(o=>+(o.world.clone().sub(bd.ctr).normalize().distanceTo(mid)*bd.R-t[3]).toFixed(1));out.pije=m().filter(o=>o.sip&&o.rig?.st==='drink'||o.sip).length;
   przy(60,62);K().ustaw(G.S.t,'tam',.44);stoj(4);out.postoj=[K().stoi,m().filter(o=>o.pose==='graze'||o.pose==='look').length];
   przy(112,62);K().ustaw(G.S.t,'wypas',.2);stoj(14);out.wypas=m().filter(o=>o.pose).length;
   const f=new Set();przy(100,62);K().ustaw(G.S.t,'tam',.97);for(let i=0;i<110;i++){stoj(1);f.add(K().faza)}out.fazy=[...f];out.s=K().s;return out});
  ok(E.brzeg.every(d=>d>0&&d<5)&&E.pije>=4,'picie: wszystkie przy brzegu stawu, nie w wodzie',{brzeg:E.brzeg,pije:E.pije});
  ok(E.postoj[0]&&E.postoj[1]>=9&&E.wypas>=9,'postój w drodze i wypas na równinie',{postoj:E.postoj,wypas:E.wypas});
  ok(E.fazy.join()==='tam,wypas,powrot','obieg idzie sam: tam, wypas, powrót',E.fazy);
  const przed=await zapis(),X=await p.evaluate(()=>{const n=ile(),r=K().pack.m.map(o=>o.rig);przybadz('PIASKOWA');step(60,30);return {n,po:ile(),rig:r.filter(i=>i?.obj.parent&&F.life.zone.people.every(o=>o.rig!==i)).length}});
  ok(X.n===11&&X.po===0&&X.rig===0,'po odejściu znikają wszystkie ciała i wracają do puli',X);
  ok(!/karawan|rzad|"30\d"/.test(przed)&&przed.length>0,'zapis gry bez śladu wędrówki',{znakow:przed.length});
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
