'use strict';
/* Wezwanie eskorty: przypadki, które losowo psuły reakcje.cjs, odtworzone wprost. node eskorta.cjs URL [hz] */
const {open}=require('./lib.cjs');const hz=+process.argv[3]||60,out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]);
 const setup=()=>s.ev(h=>{window.HZ=h;window.st=n=>step(Math.round(n*HZ),HZ);const T=window.T=G.THREE,FL=F.fleet;G.S.hover=true;
  /* własne jednostki w pustej przestrzeni, z dala od planet i ruchu z cosmosu */
  const O=new T.Vector3(-90000,60000,90000);window.O=O;window.mk=(type,x,z=0)=>{const m=F.mkShip(type==='freighter'?300:type==='mother'?600:90),P=O.clone().add(new T.Vector3(x,0,z));m.position.copy(P);
    const e=FL.register(m,undefined,{type,home:false,sim:true,respawn:1e9,ctl:()=>m.position.copy(P)});m.visible=true;e.pp.copy(P);e.nom.copy(P);return e};
  window.drop=l=>{for(const e of l){const i=F.ships.indexOf(e);if(i>=0)F.ships.splice(i,1);e.m.removeFromParent()}};
  window.hero=(x,y=300,z=0)=>{G.H.pos.copy(O).add(new T.Vector3(x,y,z));G.H.spd=0;G.H.gv.set(0,0,0)};
  window.guards=e=>FL.all().filter(x=>x.task?.tgt===e)},hz);
 await setup();
 const steal=await s.ev(()=>{hero(3000,300);const A=mk('freighter',0),fs=[mk('fighter',0,-6000),mk('fighter',300,-6300),mk('fighter',-300,-6300)],B=mk('freighter',9000,9000),C=mk('freighter',9100,9000);st(.2);
  F.fleet.hit(A,1,A.m.position,'blast','player');const g0=guards(A).length;hero(60000);st(33);const near=guards(A).filter(x=>x.m.position.distanceTo(A.m.position)<1600).length;
  /* otarcie dwóch innych frachtowców (kolizja, nie atak) po 33 s */
  F.fleet.hit(B,1,B.m.position,'collision','env');F.fleet.hit(C,1,C.m.position,'collision','env');st(4);
  const r={g0,near,po:guards(A).length,B:guards(B).length,C:guards(C).length};drop([A,B,C,...fs]);return r});
 ok('eskorta dolatuje do zaatakowanego frachtowca',steal.g0===3&&steal.near===3,steal);
 ok('stłuczka innych frachtowców nie odbiera eskorty',steal.po===3&&steal.B===0&&steal.C===0,steal);
 const retry=await s.ev(()=>{hero(3000,300);const A=mk('freighter',0);st(.2);F.fleet.hit(A,1,A.m.position,'blast','player');const przy=A.escorts;st(5);
  const f=mk('fighter',0,-5000);st(9);const g=guards(A).length;st(14);const d=Math.round(f.m.position.distanceTo(A.m.position));const r={przy,g,d};drop([A,f]);return r});
 ok('brak wolnych: wezwanie ponowione, gdy ktoś się zwolni',retry.przy===0&&retry.g===1&&retry.d<1600,retry);
 const pick=await s.ev(()=>{hero(3000,300);const A=mk('freighter',0),hurt=[0,1,2].map(i=>mk('fighter',i*300,-2000)),fit=[0,1,2].map(i=>mk('fighter',i*300,-7000));st(.2);for(const x of hurt){x.ai.s='flee';x.ai.t=20;x.ai.hurtT=G.S.t}
  F.fleet.hit(A,1,A.m.position,'blast','player');const r={zdrowe:fit.filter(x=>x.task?.tgt===A).length,ranne:hurt.filter(x=>x.task?.tgt===A).length};drop([A,...hurt,...fit]);return r});
 ok('sprawne myśliwce przed uciekającymi',pick.zdrowe===3&&pick.ranne===0,pick);
 const memo=await s.ev(()=>{hero(2500,300);const f=mk('fighter',0);st(.2);F.fleet.hit(f,1,f.m.position,'arrow','player');st(.3);F.fleet.hit(f,.2,null,'collision','env');const seq=[];for(let i=0;i<60;i++){st(.1);if(seq.at(-1)!==f.ai.s)seq.push(f.ai.s)}drop([f]);return seq});
 ok('kolizja w uniku nie kasuje pamięci o ataku gracza',memo.join()==='dodge,counter,chase',memo);
 const env=await s.ev(()=>{hero(2500,300);const f=mk('fighter',0);st(.2);F.fleet.hit(f,.2,null,'collision','env');const seq=[];for(let i=0;i<60;i++){st(.1);if(seq.at(-1)!==f.ai.s)seq.push(f.ai.s)}drop([f]);return seq});
 ok('sama kolizja nie wywołuje kontrataku na gracza',!env.includes('counter')&&!env.includes('chase'),env);
 ok('0 pageerror',s.errors.length===0,s.errors);
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
