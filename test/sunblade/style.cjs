// MERIDIAN SUNBLADE. System walki: Solar Step, Perfect Parry, Eclipse Counter, Solar Ascension, Aerial Execution,
// Helios Descent i Solar Resonance, na prawdziwych celach (statek, bestia) w locie i na ziemi (PIASKOWA).
// node test/sunblade/style.cjs http://127.0.0.1:4173/   (uruchamiaj z katalogu roboczego poza repo)
'use strict';
const {launch,errors,chromium}=require('./lib.cjs');
const HZ=(process.env.HZ||'60').split(',').map(Number);
const rows=[],fails=[];const ok=(n,c,d)=>{rows.push([n,!!c]);console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);
 await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.fleet&&F.ships.length>0,null,{timeout:60000});
 await p.evaluate(()=>{for(let i=0;i<6;i++)__M.update(1/60)});
 await p.evaluate(()=>{
  const {S,H,keys,THREE:T}=G,{step}=meridianProbe,W=F.W;
  const key=(c,d=true)=>{window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))};
  const click=hz=>{S.lmbDown=S.lmb=true;S.lmbUp=false;step(1,hz);S.lmb=false;S.lmbUp=true;step(1,hz)};
  window.T$={key,click};
  // statek pinowany w punkcie (po kazdej aktualizacji AI), do czasu release()
  let pin=null;const wrapped=[];
  for(const [o,n] of [[F.fleet,'update'],[F.cosmos,'update'],[F.armada,'update'],[F.eco,'update']]){if(!o||!o[n])continue;const f=o[n];o[n]=function(...a){const r=f.apply(this,a);if(pin){pin.e.m.position.copy(pin.p());pin.e.nom?.copy(pin.p());pin.e.off?.set(0,0,0);pin.e.ov?.set(0,0,0)}return r};wrapped.push([o,n,f])}
  window.T$.pin=(e,pf)=>{pin={e,p:pf}};window.T$.release=()=>{pin=null};
  window.T$.fighter=()=>{const e=F.fleet.all().find(x=>x.type==='fighter'&&x.m);e.dead=0;e.m.visible=true;e.hp=undefined;e.dying=0;e.free=false;return e};
  window.T$.base=(ctx,hz)=>{S.hp=100;S.over=false;H.inv=0;keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=false;S.aim=false;S.lmb=false;F.duel.cancel();F.style.reset();
   W.wpn=0;W.cd=0;S.hover=true;
   if(ctx==='ground')meridianProbe.land(hz);else{F.landed=null;H.pos.set(-18000,26000,-63000);H.spd=0;H.gv.set(0,0,0);step(60,hz)}
   W.wpn=0;W.cd=0;H.inv=0;F.style.st.chain=0;F.style.st.last=-9;F.style.st.counter=0;F.style.st.stepCd=0;F.style.st.parryCd=0;S.hp=100};
  window.T$.dirv=()=>{const d=new T.Vector3();G.camera.getWorldDirection(d);return (S.aim||F.landed?d:G.fwd.clone()).normalize()};
  window.T$.counter=()=>{const e=F.fleet.all().find(x=>x.type==='fighter');const c={n:0};const oh=F.fleet.hit;F.fleet.hit=function(x,...a){if(x===e)c.n++;const r=oh.call(this,x,...a);if(x===e&&c.keep){x.hp=F.fleet.maxHp(x);x.dead=0;x.dying=0;x.m.visible=true}return r};c.stop=()=>{F.fleet.hit=oh};return c};
 });
 for(const hz of HZ)for(const ctx of ['flight','ground']){
  const tag=`[${ctx} ${hz}Hz] `;
  // ---------- Rezonans ----------
  let r=await p.evaluate(([ctx,hz])=>{
   T$.base(ctx,hz);const st=F.style.st,P=G.THREE;const out={};
   for(let i=0;i<9;i++){F.style.strike();}
   out.lvl=F.style.lvl();out.mul=F.style.mul();
   // kolor po kilku klatkach (poziom 3 = niebiesko-bialy)
   F.W.swing=.5;F.W.blade=1;for(let i=0;i<30;i++)meridianProbe.step(1,hz);
   const col=F.style.st&&G.heroModel?null:null;
   out.idleLvl=(()=>{st.last=G.S.t-3;return F.style.lvl()})();
   // trzy ciosy w oknie dają poziom 1
   F.style.st.chain=0;F.style.st.last=-9;F.style.strike();F.style.strike();F.style.strike();out.l1=F.style.lvl();
   // prawdziwy cios LPM podnosi lancuch
   F.style.st.chain=0;F.style.st.last=-9;const c0=F.style.chain;F.duel.start('Dawn');meridianProbe.step(Math.round(.5*hz),hz);out.real=F.style.chain-c0;
   return out},[ctx,hz]);
  ok(tag+'rezonans: 9 ciosow -> poziom 3, x1.75',r.lvl===3&&Math.abs(r.mul-1.75)<1e-6,r);
  ok(tag+'rezonans wygasa po 2.2 s',r.idleLvl===0,r);
  ok(tag+'rezonans: 3 ciosy -> poziom 1',r.l1===1,r);
  ok(tag+'zwykly cios LPM zlicza dokladnie jedno trafienie w lancuchu',r.real===1,r);
  // kolor klingi
  r=await p.evaluate(([ctx,hz])=>{
   T$.base(ctx,hz);G.H.inv=9;const out={};const hexes=[];const tk0=F.style.st.ticks;
   for(const L of [0,3]){F.style.st.chain=L*3;F.style.st.last=G.S.t;F.W.swing=.5;for(let i=0;i<40;i++){F.style.st.last=G.S.t;F.W.swing=.5;F.W.blade=1;meridianProbe.step(1,hz)}
    out['c'+L]=F.sampleBlade?F.blade().children.length:0}
   out.ticks=F.style.st.ticks-tk0;out.lvl=F.style.lvl();out.hex=F.style.bladeColor().toString(16).padStart(6,'0');return out},[ctx,hz]);
  const bl=parseInt(r.hex,16)&255,rd=parseInt(r.hex,16)>>16;
  ok(tag+'klinga na poziomie 3 jest niebiesko-biala (B>R)',bl>rd,r);

  // ---------- Solar Step ----------
  r=await p.evaluate(([ctx,hz])=>{
   T$.base(ctx,hz);const out={};const p0=G.H.pos.clone();
   T$.key('KeyX');meridianProbe.step(Math.round(.2*hz),hz);
   out.dist=G.H.pos.distanceTo(p0);out.inv=G.H.inv;out.cd=F.style.st.stepCd;
   // drugi krok w cooldownie nic nie robi
   const p1=G.H.pos.clone();T$.key('KeyX');out.again=G.H.pos.distanceTo(p1);
   // idealny unik: obrazenia w trakcie kroku nie ranią i otwierają kontre
   F.style.st.stepCd=0;F.style.st.stepInv=.4;G.H.inv=0;const hp=G.S.hp;window.hurt?.(20);G.hurt?.(20);
   out.hpAfter=G.S.hp-hp;out.counter=F.style.st.counter>0&&F.style.st.counterKind==='dodge';
   // po kroku, poza oknem, obrazenia ranią
   F.style.st.stepInv=0;F.style.st.counter=0;G.H.inv=0;const hp2=G.S.hp;G.hurt(10);out.hurtLater=hp2-G.S.hp;
   return out},[ctx,hz]);
  ok(tag+'Solar Step: przesuniecie ok. 22 j.',r.dist>14&&r.dist<60,r);
  ok(tag+'Solar Step: cooldown blokuje drugi krok',r.again<1&&r.cd>0,r);
  ok(tag+'Solar Step: obrazenia w kroku pochloniete + okno kontry',r.hpAfter===0&&r.counter,r);
  ok(tag+'Solar Step: po oknie obrazenia ranią',r.hurtLater>0,r);

  // ---------- Perfect Parry + Eclipse Counter ----------
  r=await p.evaluate(([ctx,hz])=>{
   T$.base(ctx,hz);const out={};const e=T$.fighter();
   const P=G.H.pos.clone(),d=T$.dirv();const tp=P.clone().addScaledVector(d,260);
   T$.pin(e,()=>tp);meridianProbe.step(3,hz);
   const c=T$.counter();
   // parada za pozno (po oknie) nie dziala
   T$.key('KeyF');T$.key('KeyF',false); /* krótkie naciśnięcie: przytrzymane F podnosi tarczę Aureoli (test/godlike/ring/tarcza.cjs) */ meridianProbe.step(Math.round(.5*hz),hz);G.H.inv=0;const hpL=G.S.hp;G.hurt(15);out.late=hpL-G.S.hp;
   // przed parada: czekamy cooldown
   G.H.inv=0;F.style.st.parryCd=0;F.style.st.chain=0;
   T$.key('KeyF');T$.key('KeyF',false);meridianProbe.step(Math.round(.08*hz),hz);
   const hp=G.S.hp,n0=c.n;G.hurt(30);
   out.parryDmg=hp-G.S.hp;out.counter=F.style.st.counterKind;out.reflect=c.n-n0;out.chain=F.style.chain;
   // kontra: LPM w oknie przenosi za cel i trafia dokladnie raz
   T$.release();e.hp=undefined;e.dying=0;e.dead=0;e.rew=false;/* odbicie parady niszczy myśliwiec; do kontry potrzebny jest żywy cel */const hpE=F.fleet.hp?F.fleet.hp(e):null;T$.pin(e,()=>tp);
   F.W.cd=0;const before=G.H.pos.clone(),n1=c.n,ec0=F.style.st.count.eclipse;
   T$.click(hz);meridianProbe.step(Math.round(.7*hz),hz);
   const toT=tp.clone().sub(before).normalize(),rel=G.H.pos.clone().sub(tp);
   const le=F.style.st.lastEclipse;out.behind=le.land.clone().sub(le.target).dot(le.target.clone().sub(le.from).normalize());out.near=le.land.distanceTo(le.target);out.eclipseHits=c.n-n1;out.countEclipse=F.style.st.count.eclipse-ec0;
   T$.release();c.stop();return out},[ctx,hz]);
  ok(tag+'Parry: po oknie (0.5 s) nie chroni',r.late>0,r);
  ok(tag+'Parry: idealna parada pochlania obrazenia',r.parryDmg===0,r);
  ok(tag+'Parry: odbicie rani najblizszy cel dokladnie raz, +2 rezonansu',r.reflect===1&&r.chain>=2&&r.counter==='parry',r);
  ok(tag+'Eclipse: bohater laduje ZA celem (dalej niz cel wzgledem startu) blisko niego',r.behind>0&&r.near<100+40,r);
  ok(tag+'Eclipse: dokladnie jedno trafienie w cel',r.eclipseHits===1&&r.countEclipse===1,r);

  // ---------- Ascension + Aerial Execution ----------
  r=await p.evaluate(([ctx,hz])=>{
   T$.base(ctx,hz);const out={};const e=T$.fighter();
   const P=G.H.pos.clone(),d=T$.dirv();const tp=P.clone().addScaledVector(d,34);
   let free=false;T$.pin(e,()=>free?e.m.position.clone():tp);meridianProbe.step(3,hz);
   const c=T$.counter();c.keep=true;
   F.W.cd=0;const a0=F.style.st.count.ascend;T$.key('KeyG');T$.key('KeyG',false);let k=0; // stuknięcie: przytrzymane G to osobny atak (walka/pekniecie)
   for(;k<Math.round(.6*hz)&&F.style.st.count.ascend===a0;k++){meridianProbe.step(1,hz)}
   // pin jest zerowany po kazdej aktualizacji; impuls mierzymy zaraz po klatce trafienia przez zapamietany ov
   out.hitsAsc=c.n;out.air=!!F.style.airTarget();out.launched=F.style.st.count.ascend-a0;out.ovUp=F.style.st.lastLaunch||0;
   // aerial: pin na pozycji wyrzuconego celu (60 j. nad miejscem startu)
   const up=ctx==='ground'?G.H.pos.clone().sub(F.landed.ctr).normalize():new G.THREE.Vector3(0,1,0).applyQuaternion(G.camera.quaternion);
   const hi=tp.clone().addScaledVector(up,60);T$.release();T$.pin(e,()=>hi);meridianProbe.step(2,hz);
   const n0=c.n,w0=F.W.hits||0,a1=F.style.st.count.aerial;F.W.cd=0;
   T$.click(hz);meridianProbe.step(Math.round(1.5*hz),hz);
   out.aerialHits=c.n-n0;out.aerialSwings=(F.W.hits||0)-w0;out.near=G.H.pos.distanceTo(hi);out.rad=F.fleet.rad(e);out.cnt=F.style.st.count.aerial-a1;
   T$.release();c.stop();return out},[ctx,hz]);
  ok(tag+'Ascension: trafia cel raz i otwiera okno powietrzne',r.hitsAsc===1&&r.air&&r.launched===1,r);
  ok(tag+'Ascension: impuls w gore na celu',r.ovUp>200,r);
  ok(tag+'Aerial: 3 ciosy, kazdy trafia cel raz',r.aerialHits===3&&r.aerialSwings===3&&r.cnt===1,r);
  ok(tag+'Aerial: bohater przy celu',r.near<r.rad+40,r);
 }
 // ---------- Helios Descent (ziemia) ----------
 for(const hz of HZ){
  const r=await p.evaluate(hz=>{
   T$.base('ground',hz);const out={};const b=F.landed;out.landed=!!b;if(!b)return out;
   const n0=G.H.pos.clone().sub(b.ctr).normalize(),cnt0=F.style.st.count.descent;
   // bestia pod miejscem uderzenia
   const be=F.beasts.find(x=>x);let hp0=null,ho=null;
   T$.key('KeyZ');let t=0,maxJa=0,ph=[];
   for(let i=0;i<Math.round(5*hz);i++){meridianProbe.step(1,hz);maxJa=Math.max(maxJa,F.ja);if(!F.style.active&&i>5)break;t=i/hz}
   out.maxJa=maxJa;out.pits=(b.pits||[]).filter(c=>n0.distanceTo(c.n)*b.R<c.r*.55+8).length;out.active=F.style.active;out.ja=F.ja;out.count=F.style.st.count.descent-cnt0;out.chain=F.style.chain;out.t=t;
   return out},hz);
  ok(`[ground ${hz}Hz] Descent: wzbicie, uderzenie, krater, stan wyczyszczony`,r.landed&&r.maxJa>30&&r.pits>=1&&!r.active&&r.ja<2&&r.count===1&&r.chain>=3,r);
 }
}catch(e){ok('wyjatek '+e.message,false,e.stack)}
finally{await browser.close()}
console.log('bledy strony:',errors.length);errors.forEach(e=>console.log(' ',e.slice(0,200)));
console.log(`\n${rows.length-fails.length}/${rows.length} ok`);
process.exit(fails.length||errors.length?1:0);
})();
