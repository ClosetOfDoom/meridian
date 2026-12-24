'use strict';
/* Górnik i czarna dziura: trasa omija dziurę, a połknięty górnik wraca do pracy zamiast ginąć w tym samym miejscu bez końca.
   Wstrzyknięte: pozycja nominalna górnika, wybrana skała, śmierć w dziurze (pozycja statku). node test/flota/gornik.cjs URL */
const {open}=require('./lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]),{ev}=s;
 await ev(()=>{window.st=n=>step(Math.round(n*30),30);window.T=G.THREE;G.S.hover=true;st(1);
  window.M=F.cosmos.ents.find(e=>e.kind==='miner'&&e.reg);window.H0=F.bhs[0];window.rs=p=>+(H0.ctr.distanceTo(p)/H0.Rs).toFixed(2);
  window.watch=()=>{G.H.pos.copy(H0.ctr).add(new T.Vector3(0,H0.Rs*14,0));G.H.spd=0;G.H.gv.set(0,0,0);G.S.hover=true}});
 /* lot między dwiema skałami po prostej przez środek dziury */
 const a=await ev(()=>{const e=M.reg,h=H0.ctr,D=H0.Rs*9;if(e.dead>0)F.fleet.respawn(e);
  M.pos=h.clone().add(new T.Vector3(D,0,0));const p=h.clone().add(new T.Vector3(-D,0,0));M.rock={p,s:40,alive:true};M.mode='travel';e.m.position.copy(M.pos);
  let min=99,died=false,k=0;for(;k<600&&M.mode==='travel';k++){watch();st(.5);min=Math.min(min,rs(e.m.position));died=died||e.dead>0||e.dying>0||!!e.bh}
  return {start:9,min,died,mode:M.mode,t:k/2,Rs:Math.round(H0.Rs)}});
 ok('przelot na drugą stronę dziury: górnik ją omija i dolatuje do skały',a.min>3.3&&!a.died&&a.mode==='mine',a);
 /* śmierć w dziurze, potem zwykłe odrodzenie po czasie */
 const b=await ev(()=>{const e=M.reg;M.pos=H0.ctr.clone().add(new T.Vector3(H0.Rs*3,0,0));e.m.position.copy(H0.ctr).add(new T.Vector3(H0.Rs*2,0,0));
  let k=0;for(;k<80&&!(e.dead>0);k++){watch();st(.5)}const swallowed=e.dead>0;let deaths=0,was=true,back=-1;
  for(let i=0;i<400;i++){watch();st(.5);const d=e.dead>0;if(d&&!was)deaths++;if(!d&&back<0)back=i/2;was=d}
  // spotkany pirat może go na chwilę spłoszyć (flee): ma wrócić do pracy najpóźniej po dwóch minutach
  let calm=0;for(;calm<240&&e.ai.s!=='idle'&&!(e.dead>0);calm++){watch();st(.5)}
  return {swallowed,back,deaths,calm:calm/2,dead:e.dead>0,s:e.ai.s,rs:rs(e.m.position),mode:M.mode}});
 ok('połknięty górnik odradza się raz i pracuje dalej',b.swallowed&&b.back>0&&b.deaths===0&&!b.dead&&b.s==='idle'&&b.rs>3.3,b);
 const err=s.errors||s.errs||[];ok('0 pageerror',err.length===0,err);
 await s.close?.();await s.browser?.close?.();const f=out.filter(x=>!x).length;console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
