// WALKA W POWIETRZU (motion/aerial.js, F.aim.focus): pęd, doskok, cięcia kierunkowe, uniki, mrugnięcie, szarża, wybór celu.
// Prawdziwa gra bez rysowania, prawdziwe statki floty; ruch liczony z klatek 30/60/120 Hz.
// node test/walka/powietrze.cjs http://127.0.0.1:4173/      HZ=60 = jedna częstość
'use strict';
const {launch,errors,chromium}=require('../sunblade/lib.cjs');
const HZ=(process.env.HZ||'30,60,120').split(',').map(Number),fails=[];let n=0;
const ok=(name,c,d)=>{n++;console.log((c?'PASS ':'FAIL ')+name+'  '+JSON.stringify(d));if(!c)fails.push(name)};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);
 await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0,null,{timeout:60000});
 await p.evaluate(async()=>{await F.solReady;meridianProbe.step(30,60);if(!F.stance?.st.ready)throw Error("miecz niezamontowany");
  const {S,H,keys,THREE:T}=G,W=F.W,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),P0=V(-18000,26000,-63000);
  const pins=new Map();
  for(const [o,k] of [[F.fleet,'update'],[F.cosmos,'update'],[F.armada,'update'],[F.eco,'update']]){if(!o?.[k])continue;const f=o[k];o[k]=function(...a){const r=f.apply(this,a);for(const [e,g] of pins){if(e.dead>0||e.dying>0)continue;const q=g();e.m.position.copy(q);e.nom?.copy(q);e.off?.set(0,0,0);e.ov?.set(0,0,0)}return r}}
  const A=window.A$={V,P0,pins,t:0,hz:60,
   step(n=1,each){for(let i=0;i<n;i++){A.t+=1/A.hz;meridianProbe.step(1,A.hz);each?.(i)}},
   sec(s,each){A.step(Math.round(s*A.hz),each)},
   key(c,d=true){window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}))},
   hold(c,d=true){keys[c]=d},
   click(){S.lmbDown=S.lmb=true;S.lmbUp=false;A.step(1);S.lmb=false;S.lmbUp=true},
   base(hz,{spd=0,hover=true}={}){A.hz=hz;pins.clear();for(const k in keys)keys[k]=false;F.aim.release();F.aerial.reset();F.duel.cancel();F.style.reset();F.hover.reset();F.landed=null;S.hp=100;S.over=false;S.aim=false;S.lmb=S.lmbDown=false;S.hover=true;
    for(const e of F.fleet.all())if(e.m.position.distanceTo(P0)<9000&&!A.mine.has(e))e.m.position.add(V(0,60000,0));
    H.pos.copy(P0);H.spd=0;H.gv.set(0,0,0);H.q.setFromAxisAngle(V(0,1,0),0);A.step(20);H.pos.copy(P0);H.gv.set(0,0,0);S.hover=hover;H.spd=spd;H.inv=0;W.wpn=0;W.cd=0;W.swing=0;S.clip=null;A.t=0},
   mine:new Set(),
   fighters(k){const l=F.fleet.all().filter(e=>e.type==='fighter'&&!e.eph&&!e.convoy).slice(0,k);for(const e of l){A.mine.add(e);A.fresh(e)}return l},
   fresh(e){F.fleet.ensure(e);e.dead=0;e.dying=0;e.m.visible=true;e.hp=undefined;e.free=false;e.crip=false;e.rew=false;e.stg=0;F.damage.reset(e)},
   // cel leci po prostej: p(t)=a+v t; świat ma tylko te statki
   fly(e,a,v){const t0=A.t;pins.set(e,()=>a.clone().addScaledVector(v,A.t-t0));e.m.position.copy(a)},
   ahead(d,x=0,y=0){return H.pos.clone().addScaledVector(G.fwd,d).addScaledVector(G.right,-x).addScaledVector(G.up,y)}};
 });
 const track={};
 for(const hz of HZ){const tag='['+hz+' Hz] ';
  // 1. pęd: seria trzech cięć bez celu nie rusza przelotu
  let r=await p.evaluate(hz=>{A$.base(hz,{spd:130,hover:false});const {H}=G,s0=H.spd,p0=H.pos.clone();let lo=1e9,hi=0;for(let i=0;i<3;i++){A$.click();A$.sec(.5,()=>{lo=Math.min(lo,H.spd);hi=Math.max(hi,H.spd)})}return {s0,lo:+lo.toFixed(1),hi:+hi.toFixed(1),dist:+H.pos.distanceTo(p0).toFixed(1)}},hz);
  ok(tag+'cios bez celu zachowuje pęd przelotu',r.lo>125&&r.hi<136,r);
  // 2. doskok do ruchomego celu i 3 cięcia serii w ten sam statek
  r=await p.evaluate(hz=>{A$.base(hz);const {H}=G,[e]=A$.fighters(1);A$.hold('KeyW');A$.fly(e,A$.ahead(300),G.right.clone().multiplyScalar(-160).addScaledVector(G.fwd,40));A$.sec(4/30);
   const o={focus:F.aim.focus()?.o===e,g0:+(e.m.position.distanceTo(H.pos)-F.fleet.rad(e)).toFixed(0)},v=[],pr=H.pos.clone();const n0=F.contact.log.length,c0={...F.aerial.st.count};A$.hold('KeyW',false);
   A$.click();const kinds=new Set();let gap=1e9;const rec=()=>{const s=H.pos.distanceTo(pr)*A$.hz;pr.copy(H.pos);v.push(s);kinds.add(F.aerial.kind);gap=e.m.position.distanceTo(H.pos)-F.fleet.rad(e)};pr.copy(H.pos);A$.sec(.3-1/A$.hz,rec);o.gapHit=+gap.toFixed(1);o.at=H.pos.clone().sub(A$.P0).toArray().map(x=>+x.toFixed(1));A$.sec(.2,rec);
   A$.fresh(e);A$.click();A$.sec(17/30-1/A$.hz,rec);A$.fresh(e);A$.click();A$.sec(20/30,rec);o.vmax=Math.round(Math.max(...v));let j=0;for(let i=1;i<v.length;i++)j=Math.max(j,Math.abs(v[i]-v[i-1])/Math.max(300,o.vmax));o.jump=+j.toFixed(2);
   const hits=F.contact.log.slice(n0).filter(x=>x.o===e);o.hits=hits.map(x=>x.move+':'+x.how);o.kinds=[...kinds];o.gapEnd=+gap.toFixed(1);o.lunge=F.aerial.st.count.lunge-c0.lunge;o.icpt=F.aerial.st.count.intercept-c0.intercept;return o},hz);
  ok(tag+'doskok: hero przy celu w chwili trafienia, przechwycenie z wyprzedzeniem',r.focus&&r.gapHit<20&&r.gapHit>0&&r.icpt>=1,r);
  ok(tag+'seria trzech cięć trafia ten sam ruchomy statek',new Set(r.hits.map(x=>x.split(':')[0])).size===3,r.hits);
  track[hz]=r.at;
  // 3. cięcia kierunkowe: klip, kierunek odrzutu i trafienie klingą albo falą
  r=await p.evaluate(hz=>{const o={};for(const [k,want] of [['KeyA','Left'],['KeyD','Right'],['KeyC','Down'],['KeyS','Up'],['KeyW','Thrust']]){A$.base(hz);const [e]=A$.fighters(1);A$.fly(e,A$.ahead(k==='KeyW'?220:F.fleet.rad(e)+22),A$.V());A$.step(6);A$.hold(k);const n0=F.contact.log.length;A$.click();const cl=G.S.clip&&F.W.airDir;let src='';for(const n in G.acts)if(G.acts[n].isRunning?.()&&/^Air_/.test(n)&&G.acts[n].getEffectiveWeight()>0)src=n;A$.sec(.5);A$.hold(k,false);o[want]=[cl===want,src,F.contact.log.slice(n0).filter(x=>x.o===e).length]}return o},hz);
  ok(tag+'pięć cięć kierunkowych: właściwy klip i jedno trafienie',Object.entries(r).every(([k,v])=>v[0]&&v[1]==='Air_'+k&&v[2]===1),r);
  // 4. beczka: przesunięcie w bok, pełny obrót, pęd zostaje
  r=await p.evaluate(hz=>{A$.base(hz,{spd:130,hover:false});const {H}=G,p0=H.pos.clone(),f=G.fwd.clone(),rt=G.right.clone();let tot=0,last=0,mx=0;A$.hold('KeyA');A$.key('KeyX');A$.hold('KeyA',false);const k=F.aerial.kind;A$.sec(.5,()=>{const x=F.aerial.roll;mx=Math.max(mx,Math.abs(x))});const d=H.pos.clone().sub(p0);return {k,side:+d.dot(rt).toFixed(1),fw:+d.dot(f).toFixed(1),spd:+H.spd.toFixed(1),mx:+mx.toFixed(2),end:F.aerial.roll,inv:H.inv>=0}},hz);
  ok(tag+'beczka: w bok, pełny obrót 2π, prędkość do przodu zostaje',r.k==='roll'&&r.side>50&&r.side<150&&r.fw>50&&r.spd>115&&r.mx>5.6&&r.end===0,r);
  // 5. mrugnięcie bojowe: do celu 700 j., droga ciągła (żadna klatka nie przeskakuje więcej niż fizyka ruchu)
  r=await p.evaluate(hz=>{A$.base(hz);const {H}=G,[e]=A$.fighters(1);A$.fly(e,A$.ahead(700),G.right.clone().multiplyScalar(120));A$.step(8);const pr=H.pos.clone();let big=0,n=0,g=0,tm=-1;A$.hold('KeyW');A$.key('KeyX');A$.hold('KeyW',false);const k=F.aerial.kind;A$.sec(.4,i=>{const d=H.pos.distanceTo(pr);pr.copy(H.pos);big=Math.max(big,d);if(d>2)n++;g=e.m.position.distanceTo(H.pos)-F.fleet.rad(e);if(tm<0&&g<40)tm=(i+1)/A$.hz});return {k,big:+big.toFixed(0),n,g:+g.toFixed(1),tm,ghosts:F.style.shades.pool.length}},hz);
  ok(tag+'mrugnięcie bojowe: przy celu w ≤0,2 s ruchem ciągłym',r.k==='blink'&&r.tm>0&&r.tm<=.2&&r.g<40&&r.n>=4,r);
  // 6. szarża: jedno trafienie, pęd po minięciu celu
  r=await p.evaluate(hz=>{A$.base(hz);const {H}=G,[e]=A$.fighters(1);A$.fly(e,A$.ahead(1500,60),G.right.clone().multiplyScalar(-180));A$.step(8);let hits=0;const h=F.fleet.hit;F.fleet.hit=function(x,...a){if(x===e)hits++;return h.call(this,x,...a)};const f=F.damage.left(e);A$.key('KeyZ');const k=F.aerial.kind;let vm=0,after=0,t=0;const pr=H.pos.clone();A$.sec(2.6,i=>{const s=H.pos.distanceTo(pr)*A$.hz;pr.copy(H.pos);vm=Math.max(vm,s);if(F.aerial.kind==='pass'){after=s;t=t||(i+1)/A$.hz}});F.fleet.hit=h;return {k,hits,vm:Math.round(vm),after:Math.round(after),t,left:e.dying>0||e.dead>0?0:+F.damage.left(e).toFixed(1),f:+f.toFixed(1),kind:F.aerial.kind}},hz);
  ok(tag+'szarża trafia raz i zachowuje ponad połowę pędu',r.k==='charge'&&r.hits===1&&r.left<r.f&&r.after>r.vm*.5&&r.kind==='',r);
 }
 {const a=track[HZ[0]],b=track[HZ[HZ.length-1]],d=Math.hypot(...a.map((x,i)=>x-b[i]));ok('tor doskoku nie zależy od liczby klatek',d<12,{d:+d.toFixed(2),track})}
 // 7. wybór celu
 let r=await p.evaluate(()=>{A$.base(60);const [a,b,c]=A$.fighters(3),o={};A$.fly(a,A$.ahead(600,40),A$.V());A$.fly(b,A$.ahead(600,-70),A$.V());A$.fly(c,A$.ahead(2600,0),A$.V());A$.sec(.3);o.first=F.aim.focus()?.o===a;
  // drżenie: b staje się minimalnie bliżej środka, wybór zostaje przy a
  let sw=0,last=F.aim.focus()?.o;A$.fly(b,A$.ahead(600,-36),A$.V());A$.sec(.6,()=>{const x=F.aim.focus()?.o;if(x!==last){sw++;last=x}});o.sticky=sw;
  // wyraźna przewaga: a odchodzi z kadru
  A$.fly(a,A$.ahead(600,420),A$.V());A$.sec(.3);o.moved=F.aim.focus()?.o===b;
  // lock-on ma pierwszeństwo
  F.aim.lock.o=c;F.aim.lock.kind='ship';A$.step(3);o.lock=F.aim.focus()?.o===c&&F.aim.focus().locked;F.aim.release();
  // zasłonięty planetą
  return o});
 ok('cel: bliżej środka, bez skakania, zmiana przy wyraźnej przewadze, lock-on pierwszy',r.first&&r.sticky===0&&r.moved&&r.lock,r);
 r=await p.evaluate(()=>{A$.base(60);const [a,b,c]=A$.fighters(3),o={};for(const e of [a,b,c])if(e.ai){e.ai.plT=-1e9;e.ai.s='idle'}
  A$.fly(a,A$.ahead(700),A$.V());A$.fly(b,A$.ahead(3600,200),A$.V());A$.fly(c,A$.ahead(60000),A$.V());A$.step(4);F.aim.lock.o=a;F.aim.lock.kind='ship';A$.step(4);F.killShip(a);A$.sec(.8);o.far=F.aim.lock.o===null;
  A$.fresh(a);A$.fly(a,A$.ahead(700),A$.V());A$.fly(b,A$.ahead(760,120),A$.V());A$.step(4);F.aim.lock.o=a;F.aim.lock.kind='ship';b.ai.s='counter';b.ai.aggT=G.S.t;const keep=F.fleet.update;A$.step(2,()=>{b.ai.s='counter'});F.killShip(a);A$.step(3,()=>{b.ai.s='counter'});o.near=F.aim.lock.o===b;F.aim.release();return o});
 ok('po śmierci celu lock-on nie skacze na przypadkowy odległy statek, przechodzi na napastnika obok',r.far&&r.near,r);
 // 8. szarża w ziemię
 r=await p.evaluate(()=>{A$.base(60);const {H,S}=G,b=F.planets.find(b=>b.n==='PIASKOWA'),n=A$.V(0,1,0),T=G.THREE;H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+900);H.q.setFromUnitVectors(A$.V(0,0,1),A$.V(.55,-.83,0).normalize());H.gv.set(0,0,0);S.hover=true;A$.step(12);H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+900);H.gv.set(0,0,0);A$.step(2);
  const pits=(b.pits||[]).length,hp=S.hp;for(const e of F.fleet.all())if(e.m.position.distanceTo(H.pos)<4000)e.m.position.add(A$.V(0,90000,0));A$.key('KeyZ');const k=F.aerial.kind;let t=0;A$.sec(3,i=>{if(!t&&F.landed)t=(i+1)/60});return {k,t:+t.toFixed(2),landed:F.landed===b,pits:(b.pits||[]).length-pits,hp:S.hp-hp,act:F.style.active,cnt:F.style.st.count.descent}});
 ok('szarża w ziemię: lądowanie z kraterem, bez obrażeń od własnego uderzenia',r.k==='charge'&&r.landed&&r.t>0&&r.t<2&&r.pits>=1&&r.hp===0&&!r.act,r);
}catch(e){ok('wyjątek '+e.message.slice(0,600),false,'')}
finally{await browser.close()}
ok('0 błędów strony',!errors.length,errors.slice(0,3));
console.log('WYNIK powietrze: '+(n-fails.length)+'/'+n+(fails.length?' FAIL':' PASS'));process.exit(fails.length?1:0)})();
