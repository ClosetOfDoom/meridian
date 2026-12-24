'use strict';
/* Klasy pocisku i zachowanie poza trafieniem: mikroosobliwość / osobliwość / pożeracz planet, brak naprowadzania, pudło = wybuch
   w przestrzeni, strzał w grunt pod nogami, powtórzenia bez wycieku. node test/godlike/reach/luk-klasy.cjs <url> */
const {open,shoot,runner}=require('./lib.cjs');
(async()=>{const {ok,end}=runner(),g=await open(process.argv[2]),{p}=g;
 try{
  const put=(n,h)=>p.evaluate(([n,h])=>{const b=F.planets.find(b=>b.n===n);reach.place(b,b._dir??=reach.clear(b),h)},[n,h]);
  const fly=(hz,T,n)=>p.evaluate(([hz,T,n])=>{const b=F.planets.find(b=>b.n===n);let s=null,t=0,v0=null,bend=0,why='limit',end=null;
    for(let i=0;i<T*hz;i++){reach.hold();step(1,hz);t+=1/hz;s??=F.sparks.at(-1);if(!s)break;v0??=s.v.clone().normalize();if(!s.captured&&s.ph===0&&s.v.lengthSq()>1)bend=Math.max(bend,s.v.clone().normalize().angleTo(v0));
     if(b.absT>0){why='pochłania';if(b.absPh===2){why='pochłonięta';break}}else if(s.ph===1&&why==='limit'){why='wybuch';end=t}else if(why==='wybuch'&&!F.sparks.includes(s))break}
    const r={kind:s?.kind??0,k:s?.k,why,t:+t.toFixed(2),bend,trav:Math.round(s?.trav||0),range:Math.round(s?.range||0),alt:Math.round(s.g.position.distanceTo(b.ctr)-b.R),end};
    if(b.absT>0){b.absWait=0;for(let i=0;i<480&&b.absT>0;i++){reach.hold();step(1,60)}}for(const q of F.sparks)q.life=0;for(let i=0;i<120;i++){reach.hold();step(1,60)}return r},[hz,T,n]);
  const up=()=>p.mouse.up({button:'right'});
  const shot=async(n,h,sec,T=16)=>{await put(n,h);await shoot(p,60,sec,n);const r=await fly(60,T,n);await up();return r};
  // naciąg: 0,22 s martwego czasu + 2,6 s do pełna
  const a=await shot('LODOWA',.05,.8),b=await shot('LODOWA',1,2.1),c=await shot('LODOWA',5,2.1),d=await shot('LODOWA',5,2.95);
  ok(a.kind===0&&!/pochł/.test(a.why),'mikroosobliwość (k '+a.k.toFixed(2)+') nie pochłania planety: '+a.why);
  ok(b.kind===1&&b.why==='pochłonięta','osobliwość (k '+b.k.toFixed(2)+') pochłania z 1 R');
  ok(c.kind===1&&c.why==='wybuch','osobliwość z 5 R nie dolatuje, wybucha w przestrzeni po '+c.trav+' j. ('+c.end?.toFixed(1)+' s)');
  ok(d.kind===2&&d.why==='pochłonięta','pożeracz planet (k '+d.k.toFixed(2)+') pochłania z 5 R');
  ok(Math.max(b.bend,c.bend,d.bend)<1e-6,'lot prosty, bez naprowadzania (największe odchylenie '+Math.max(b.bend,c.bend,d.bend).toExponential(1)+' rad)');
  // pudło: celownik 1,25 R od środka planety, tor mija ją i nie skręca
  await put('LODOWA',1);await p.evaluate(()=>{const b=F.planets.find(b=>b.n==='LODOWA');const o=reach.look,side=new G.THREE.Vector3(0,1,0).cross(b._dir).normalize();
    // strona, po której za planetą nie ma innej planety ani czarnej dziury na linii strzału
    let off=null,best=-1e12;for(let i=0;i<24;i++){const o=side.clone().applyAxisAngle(b._dir,i*Math.PI/12).multiplyScalar(b.R*1.25),d=b.ctr.clone().add(o).sub(G.H.pos).normalize();let m=1e12;for(const [c,r] of [...F.planets.filter(q=>q!==b).map(q=>[q.ctr,q.R]),...F.bhs.map(q=>[q.ctr,q.Rs])]){const v=c.clone().sub(G.H.pos),t=Math.max(0,v.dot(d));m=Math.min(m,v.addScaledVector(d,-t).length()-r)}if(m>best){best=m;off=o}}reach.look=t=>o(t.clone().add(off));reach._off=reach.off;reach.off=()=>0;reach._look=o});
  await shoot(p,60,2.95,'LODOWA');const m=await fly(60,20,'LODOWA');await up();await p.evaluate(()=>{reach.look=reach._look;reach.off=reach._off});
  ok(m.why==='wybuch'&&m.bend<1e-6,'pudło 0,25 R obok planety: tor prosty, wybuch w przestrzeni po '+m.end?.toFixed(1)+' s ('+m.trav+' z '+m.range+' j.)');
  // strzał w grunt planety, na której stoi gracz: wybuch na powierzchni, planeta zostaje
  const gr=await p.evaluate(()=>{const b=F.planets.find(b=>b.n==='PIASKOWA');reach.home=null;const n=new G.THREE.Vector3(0,1,0);G.H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+.2);G.H.gv.set(0,0,0);G.H.spd=0;G.S.hover=false;for(let i=0;i<120&&F.landed!==b;i++)step(1,60);
    if(F.landed!==b)throw Error('brak lądowania');const n0=F.sparks.length;G.camera.getWorldDirection=v=>v.copy(H0).normalize();const H0=n.clone().negate().addScaledVector(new G.THREE.Vector3(1,0,0),.6);F.W.wpn=1;G.S.aim=true;F.W.ch=true;F.W.mode=1;F.W.cd=0;F.W.bhK=1;F.W.hold=3;G.S.lmbUp=true;step(1,60);delete G.camera.getWorldDirection;G.S.aim=false;
    const s=F.sparks.at(-1);let t=0;while(s.ph===0&&t<10){G.H.inv=9;step(1,60);t+=1/60}const v=s.g.position.clone().sub(b.ctr),d=v.length();return {abs:b.absT>0,ph:s.ph,t,alt:d-F.heightAt(b,v.normalize())}});
  ok(gr.ph===1&&!gr.abs&&Math.abs(gr.alt)<60,'strzał w grunt pod nogami: wybuch na powierzchni ('+gr.alt.toFixed(0)+' j.) po '+gr.t.toFixed(2)+' s, planeta zostaje');
  // powtórzenia i zmiana broni w locie
  const leak=await p.evaluate(()=>{// świat dokłada własne obiekty ; szczątki i łupy statku zniszczonego obok żyją do 130 s i należą do floty, nie do łuku, więc są pominięte. Przy różnicy pokazujemy, co przybyło
    const all=()=>{const s=new Set(),own=new Set([...F.fleet.debris,...F.fleet.pickups].map(x=>x.m)),go=o=>{if(own.has(o))return;s.add(o);o.children.forEach(go)};go(G.scene);return s},who=o=>{const r=[];for(let x=o;x&&x!==G.scene;x=x.parent)r.unshift(x.name||x.type);return r.join('/')};const b=F.planets[1];reach.place(b,b._dir,3);const fire=()=>{F.W.wpn=1;G.S.aim=true;F.W.ch=true;F.W.mode=1;F.W.cd=0;F.W.bhK=1;F.W.hold=3;G.S.lmbUp=true;reach.hold();step(1,60)};
    const run=()=>{for(let i=0;i<6;i++){G.H.q.setFromAxisAngle(new G.THREE.Vector3(0,1,0),i);fire();dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}));for(let k=0;k<30;k++){reach.hold();step(1,60)}}for(const s of F.sparks)s.life=0;for(let i=0;i<300;i++){reach.hold();step(1,60)}};
    run();const A=all(),a=A.size,ga=G.renderer.info.memory.geometries;run();run();const B=all(),add=[...B].filter(o=>!A.has(o)).map(who),rem=[...A].filter(o=>!B.has(o)).map(who);return {a,b:B.size,add:add.slice(0,40),rem:rem.slice(0,40),left:F.sparks.length,pool:F.shot.pool.length,on:F.shot.pool.filter(x=>x.on||x.s.visible||x.m.visible).length}});
  ok(leak.left===0&&leak.on===0&&leak.pool<=6&&Math.abs(leak.b-leak.a)<=4,'12 kolejnych strzałów ze zmianą broni w locie: bez pozostałości '+JSON.stringify(leak));
  ok(!g.errors.length,'brak błędów strony '+g.errors.slice(0,2));
 }finally{await g.close()}end()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
